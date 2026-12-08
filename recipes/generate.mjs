// Writes one ready-to-deploy project per gem and tool from gems.json:
//   recipes/<gem>/{serverless,sam,cdk,terraform,container}/          build-layer.sh copied into the project
//   recipes/<gem>/{sam,cdk,terraform,container}-cli/                  `npx serverless-ruby-layer build` instead
// Run: node recipes/generate.mjs   (then recipes/test.sh <gem> <tool> to build and invoke one locally)
import { readFileSync, writeFileSync, mkdirSync, rmSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = dirname(new URL(import.meta.url).pathname);
const RUNTIME = "ruby3.4";
const BUILD_IMAGE = "public.ecr.aws/sam/build-ruby3.4:latest-arm64";
const CLI = "serverless-ruby-layer@^1.9.0";
// The same build as the Serverless plugin, as one command (bin/serverless-ruby-layer.js).
const cliArgs = (g, dir, out) => ["build", dir, "--out", out, "--runtime", RUNTIME, "--arch", "arm64",
  ...(g.packages ? ["--packages", g.packages.join(",")] : []), ...(g.libs ? ["--libs", g.libs.join(",")] : [])];
const cliLine = (g, dir, out, indent = "  ") => {
  const a = cliArgs(g, dir, out), lines = [`npx --yes ${CLI} ${a.slice(0, 4).join(" ")}`];
  for (let i = 4; i < a.length; i += 2) lines.push(`${indent}${a[i]} ${a[i + 1]}`);
  return lines.join(" \\\n");
};
const gems = JSON.parse(readFileSync(join(ROOT, "gems.json"), "utf8"));

const gemfile = (g) => `source "https://rubygems.org"\n\n${g.gems.map((n) => `gem "${n}"`).join("\n")}\n`;

const handler = (g) => `${g.requires.map((r) => `require "${r}"`).join("\n")}

def hello(event:, context:)
  ${g.use}
end
`;

// The one build step every layer-based tool runs inside the Lambda build image.
const buildLayer = (g) => `#!/bin/bash
# Builds the Lambda layer for ${g.name} inside ${BUILD_IMAGE}.
# Usage: bash build-layer.sh <output dir>. Lambda reads gems from /opt/ruby/gems/3.4.0${g.libs ? " and libraries from /opt/lib" : ""}.
set -euo pipefail
out=$1
src=$(cd "$(dirname "$0")" && pwd)
${g.packages ? `dnf install -y ${g.packages.join(" ")}\n` : ""}mkdir -p /tmp/gems && cp "$src"/Gemfile* /tmp/gems/ && cd /tmp/gems
# development and test groups stay out of the layer, as with the Serverless plugin
BUNDLE_PATH=/tmp/gems/vendor BUNDLE_WITHOUT=development:test bundle install
mkdir -p "$out/ruby/gems"
cp -r /tmp/gems/vendor/ruby/* "$out/ruby/gems/"
rm -rf "$out"/ruby/gems/*/cache
${g.libs ? `mkdir -p "$out/lib"\ncp -L ${g.libs.join(" ")} "$out/lib/"\n` : ""}`;

const serverless = (g) => `service: ruby-${g.slug.replace(/_/g, "-")}

plugins:
  - serverless-ruby-layer

provider:
  name: aws
  runtime: ${RUNTIME}
  architecture: arm64

custom:
  rubyLayer:
    use_docker: true${g.packages ? `\n    docker_yums:\n${g.packages.map((p) => `      - ${p}`).join("\n")}` : ""}${g.libs ? `\n    native_libs:\n${g.libs.map((l) => `      - ${l}`).join("\n")}` : ""}

functions:
  hello:
    handler: handler.hello
`;

const samTemplate = (g) => `AWSTemplateFormatVersion: "2010-09-09"
Transform: AWS::Serverless-2016-10-31

Resources:
  GemLayer:
    Type: AWS::Serverless::LayerVersion
    Properties:
      ContentUri: layer/
      CompatibleRuntimes: [${RUNTIME}]
      CompatibleArchitectures: [arm64]
      RetentionPolicy: Delete
    Metadata:
      BuildMethod: makefile # SAM's ${RUNTIME} build method puts layer gems where Lambda doesn't look
      BuildArchitecture: arm64

  HelloFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: function/
      Handler: handler.hello
      Runtime: ${RUNTIME}
      Architectures: [arm64]
      Layers: [!Ref GemLayer]
`;

const samMakefile = `build-GemLayer:\n\tbash build-layer.sh "$(ARTIFACTS_DIR)"\n`;

const cdkApp = (g) => `import { App, Stack, DockerImage } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";

const app = new App();
const stack = new Stack(app, "ruby-${g.slug.replace(/_/g, "-")}");

const gems = new lambda.LayerVersion(stack, "Gems", {
  code: lambda.Code.fromAsset("layer", {
    bundling: {
      image: DockerImage.fromRegistry("${BUILD_IMAGE}"),
      platform: "linux/arm64",
      user: "root",
      command: ["bash", "build-layer.sh", "/asset-output"],
    },
  }),
  compatibleRuntimes: [lambda.Runtime.RUBY_3_4],
  compatibleArchitectures: [lambda.Architecture.ARM_64],
});

new lambda.Function(stack, "Hello", {
  runtime: lambda.Runtime.RUBY_3_4,
  architecture: lambda.Architecture.ARM_64,
  handler: "handler.hello",
  code: lambda.Code.fromAsset("function"),
  layers: [gems],
});
`;

const cdkPackage = (g) => JSON.stringify({
  name: `ruby-${g.slug.replace(/_/g, "-")}`, private: true,
  dependencies: { "aws-cdk-lib": "^2.200.0", constructs: "^10.4.0" },
  devDependencies: { "aws-cdk": "^2.1000.0", tsx: "^4.20.0" },
}, null, 2) + "\n";

const tfMain = (g) => {
  const name = `ruby-${g.slug.replace(/_/g, "-")}`;
  return `terraform {
  required_providers {
    aws     = { source = "hashicorp/aws", version = "~> 6.0" }
    archive = { source = "hashicorp/archive", version = "~> 2.7" }
  }
}

provider "aws" {}

# build/layer is made by ./build.sh (run it before terraform apply)
data "archive_file" "layer" {
  type        = "zip"
  source_dir  = "\${path.module}/build/layer"
  output_path = "\${path.module}/build/layer.zip"
}

data "archive_file" "function" {
  type        = "zip"
  source_dir  = "\${path.module}/function"
  output_path = "\${path.module}/build/function.zip"
}

resource "aws_lambda_layer_version" "gems" {
  layer_name               = "${name}-gems"
  filename                 = data.archive_file.layer.output_path
  source_code_hash         = data.archive_file.layer.output_base64sha256
  compatible_runtimes      = ["${RUNTIME}"]
  compatible_architectures = ["arm64"]
}

resource "aws_iam_role" "hello" {
  name_prefix = "${name}-"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "lambda.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy_attachment" "logs" {
  role       = aws_iam_role.hello.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_function" "hello" {
  function_name    = "${name}-hello"
  role             = aws_iam_role.hello.arn
  runtime          = "${RUNTIME}"
  architectures    = ["arm64"]
  handler          = "handler.hello"
  filename         = data.archive_file.function.output_path
  source_code_hash = data.archive_file.function.output_base64sha256
  layers           = [aws_lambda_layer_version.gems.arn]
}
`;
};

const tfBuild = `#!/bin/bash
# Builds build/layer in the Lambda build image. Run before terraform apply.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build/layer
docker run --rm --platform linux/arm64 -v "$PWD/layer:/src" -v "$PWD/build:/build" \\
  ${BUILD_IMAGE} bash /src/build-layer.sh /build/layer
`;

const dockerfile = `# Build the gems in the Lambda build image, then copy them into the Lambda runtime image.
FROM ${BUILD_IMAGE} AS build
COPY Gemfile* build-layer.sh /src/
RUN bash /src/build-layer.sh /layer

FROM public.ecr.aws/lambda/ruby:3.4
COPY --from=build /layer/ /opt/
COPY handler.rb \${LAMBDA_TASK_ROOT}/
CMD ["handler.hello"]
`;

const cliBuild = (g, what) => `#!/bin/bash
# Builds ${what} with serverless-ruby-layer (needs Docker and Node.js).
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build/layer
${cliLine(g, "layer", "build/layer")}
`;

const cdkCliApp = (g) => `import { execFileSync } from "node:child_process";
import { App, Stack, DockerImage } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";

const app = new App();
const stack = new Stack(app, "ruby-${g.slug.replace(/_/g, "-")}");

const gems = new lambda.LayerVersion(stack, "Gems", {
  code: lambda.Code.fromAsset("layer", {
    bundling: {
      // serverless-ruby-layer builds the layer (in the AWS SAM build image); CDK needs an image name anyway
      image: DockerImage.fromRegistry("${BUILD_IMAGE}"),
      local: {
        tryBundle(outputDir) {
          execFileSync("npx", [
            ${JSON.stringify(["--yes", CLI, ...cliArgs(g, "layer", "OUT")]).slice(1, -1).replace('"OUT"', "outputDir").replace(/,/g, ", ").replace(/, (?="--)/g, ",\n            ")},
          ], { stdio: "inherit" });
          return true;
        },
      },
    },
  }),
  compatibleRuntimes: [lambda.Runtime.RUBY_3_4],
  compatibleArchitectures: [lambda.Architecture.ARM_64],
});

new lambda.Function(stack, "Hello", {
  runtime: lambda.Runtime.RUBY_3_4,
  architecture: lambda.Architecture.ARM_64,
  handler: "handler.hello",
  code: lambda.Code.fromAsset("function"),
  layers: [gems],
});
`;

const cliDockerfile = `# build/layer is made by ./build.sh (serverless-ruby-layer, in the AWS SAM build image).
FROM public.ecr.aws/lambda/ruby:3.4
COPY build/layer/ /opt/
COPY handler.rb \${LAMBDA_TASK_ROOT}/
CMD ["handler.hello"]
`;

const write = (path, text, exec = false) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  if (exec) chmodSync(path, 0o755);
};

for (const g of gems) {
  const d = join(ROOT, g.slug);
  rmSync(d, { recursive: true, force: true });
  write(join(d, "serverless/serverless.yml"), serverless(g));
  write(join(d, "serverless/Gemfile"), gemfile(g));
  write(join(d, "serverless/handler.rb"), handler(g));
  write(join(d, "sam/template.yaml"), samTemplate(g));
  write(join(d, "sam/layer/Makefile"), samMakefile);
  write(join(d, "sam/layer/Gemfile"), gemfile(g));
  write(join(d, "sam/layer/build-layer.sh"), buildLayer(g), true);
  write(join(d, "sam/function/handler.rb"), handler(g));
  write(join(d, "cdk/app.ts"), cdkApp(g));
  write(join(d, "cdk/cdk.json"), `{ "app": "npx tsx app.ts" }\n`);
  write(join(d, "cdk/package.json"), cdkPackage(g));
  write(join(d, "cdk/layer/Gemfile"), gemfile(g));
  write(join(d, "cdk/layer/build-layer.sh"), buildLayer(g), true);
  write(join(d, "cdk/function/handler.rb"), handler(g));
  write(join(d, "terraform/main.tf"), tfMain(g));
  write(join(d, "terraform/build.sh"), tfBuild, true);
  write(join(d, "terraform/layer/Gemfile"), gemfile(g));
  write(join(d, "terraform/layer/build-layer.sh"), buildLayer(g), true);
  write(join(d, "terraform/function/handler.rb"), handler(g));
  write(join(d, "container/Dockerfile"), dockerfile);
  write(join(d, "container/Gemfile"), gemfile(g));
  write(join(d, "container/build-layer.sh"), buildLayer(g), true);
  write(join(d, "container/handler.rb"), handler(g));

  write(join(d, "sam-cli/template.yaml"), samTemplate(g));
  write(join(d, "sam-cli/layer/Makefile"), `# sam build runs this (needs Docker and Node.js)\nbuild-GemLayer:\n\t${cliLine(g, ".", '"$(ARTIFACTS_DIR)"', "\t  ")}\n`);
  write(join(d, "sam-cli/layer/Gemfile"), gemfile(g));
  write(join(d, "sam-cli/function/handler.rb"), handler(g));
  write(join(d, "cdk-cli/app.ts"), cdkCliApp(g));
  write(join(d, "cdk-cli/cdk.json"), `{ "app": "npx tsx app.ts" }\n`);
  write(join(d, "cdk-cli/package.json"), cdkPackage(g));
  write(join(d, "cdk-cli/layer/Gemfile"), gemfile(g));
  write(join(d, "cdk-cli/function/handler.rb"), handler(g));
  write(join(d, "terraform-cli/main.tf"), tfMain(g));
  write(join(d, "terraform-cli/build.sh"), cliBuild(g, "build/layer"), true);
  write(join(d, "terraform-cli/layer/Gemfile"), gemfile(g));
  write(join(d, "terraform-cli/function/handler.rb"), handler(g));
  write(join(d, "container-cli/Dockerfile"), cliDockerfile);
  write(join(d, "container-cli/build.sh"), cliBuild(g, "build/layer"), true);
  write(join(d, "container-cli/layer/Gemfile"), gemfile(g));
  write(join(d, "container-cli/handler.rb"), handler(g));
}
console.log(`generated ${gems.length} gems x 5 tools + 4 with the build command`);
