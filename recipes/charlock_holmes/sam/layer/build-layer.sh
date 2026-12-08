#!/bin/bash
# Builds the Lambda layer for charlock_holmes inside public.ecr.aws/sam/build-ruby3.4:latest-arm64.
# Usage: bash build-layer.sh <output dir>. Lambda reads gems from /opt/ruby/gems/3.4.0 and libraries from /opt/lib.
set -euo pipefail
out=$1
src=$(cd "$(dirname "$0")" && pwd)
dnf install -y libicu-devel gcc-c++ which
mkdir -p /tmp/gems && cp "$src"/Gemfile* /tmp/gems/ && cd /tmp/gems
# development and test groups stay out of the layer, as with the Serverless plugin
BUNDLE_PATH=/tmp/gems/vendor BUNDLE_WITHOUT=development:test bundle install
mkdir -p "$out/ruby/gems"
cp -r /tmp/gems/vendor/ruby/* "$out/ruby/gems/"
rm -rf "$out"/ruby/gems/*/cache
mkdir -p "$out/lib"
cp -L /usr/lib64/libicudata.so.67 /usr/lib64/libicui18n.so.67 /usr/lib64/libicuuc.so.67 /usr/lib64/libicuio.so.67 "$out/lib/"
