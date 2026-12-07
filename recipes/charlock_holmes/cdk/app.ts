import { App, Stack, DockerImage } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";

const app = new App();
const stack = new Stack(app, "ruby-charlock-holmes");

const gems = new lambda.LayerVersion(stack, "Gems", {
  code: lambda.Code.fromAsset("layer", {
    bundling: {
      image: DockerImage.fromRegistry("public.ecr.aws/sam/build-ruby3.4:latest-arm64"),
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
