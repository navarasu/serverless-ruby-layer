#!/bin/bash
# Builds build/layer with serverless-ruby-layer, in the AWS SAM build image (needs Docker and Node.js).
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build/layer
npx --yes serverless-ruby-layer@^1.9.0 build layer --out build/layer --runtime ruby3.4 --arch arm64 --packages libicu-devel,gcc-c++,which --libs /usr/lib64/libicudata.so.67,/usr/lib64/libicui18n.so.67,/usr/lib64/libicuuc.so.67,/usr/lib64/libicuio.so.67
