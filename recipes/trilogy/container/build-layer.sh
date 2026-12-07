#!/bin/bash
# Builds the Lambda layer for trilogy inside public.ecr.aws/sam/build-ruby3.4:latest-arm64.
# Usage: bash build-layer.sh <output dir>. Lambda reads gems from /opt/ruby/gems/3.4.0.
set -euo pipefail
out=$1
src=$(cd "$(dirname "$0")" && pwd)
dnf install -y openssl-devel
mkdir -p /tmp/gems && cp "$src"/Gemfile* /tmp/gems/ && cd /tmp/gems
BUNDLE_PATH=/tmp/gems/vendor bundle install
mkdir -p "$out/ruby/gems"
cp -r /tmp/gems/vendor/ruby/* "$out/ruby/gems/"
rm -rf "$out"/ruby/gems/*/cache
