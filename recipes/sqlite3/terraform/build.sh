#!/bin/bash
# Builds build/layer in the Lambda build image. Run before terraform apply.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build/layer
docker run --rm --platform linux/arm64 -v "$PWD/layer:/src" -v "$PWD/build:/build" \
  public.ecr.aws/sam/build-ruby3.4:latest-arm64 bash /src/build-layer.sh /build/layer
