import { execFileSync } from "node:child_process";
import { App, Stack, DockerImage } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";

const app = new App();
const stack = new Stack(app, "ruby-charlock-holmes");

const gems = new lambda.LayerVersion(stack, "Gems", {
  code: lambda.Code.fromAsset("layer", {
    bundling: {
      // serverless-ruby-layer builds the layer (in the AWS SAM build image); CDK needs an image name anyway
      image: DockerImage.fromRegistry("public.ecr.aws/sam/build-ruby3.4:latest-arm64"),
      local: {
        tryBundle(outputDir) {
          execFileSync("npx", [
            "--yes", "serverless-ruby-layer@^1.9.0", "build", "layer",
            "--out", outputDir,
            "--runtime", "ruby3.4",
            "--arch", "arm64",
            "--packages", "libicu-devel, gcc-c++, which",
            "--libs", "/usr/lib64/libicudata.so.67, /usr/lib64/libicui18n.so.67, /usr/lib64/libicuuc.so.67, /usr/lib64/libicuio.so.67",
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
