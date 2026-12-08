#!/bin/bash
# Builds recipes/<gem>/<tool> with the real tool, then invokes the function in the Lambda runtime image
# (public.ecr.aws/lambda/ruby:3.4 includes the Lambda Runtime Interface Emulator). No AWS account needed.
# Usage: recipes/test.sh <gem> <tool>     tool: serverless | sam | cdk | terraform | container | sam-cli | cdk-cli | terraform-cli | container-cli
set -uo pipefail
gem=$1 tool=$2
repo=$(cd "$(dirname "$0")/.." && pwd)
work=$HOME/.cache/rol-recipes/$gem-$tool   # under $HOME: Colima only shares the home folder with containers
export DOCKER_HOST=${DOCKER_HOST:-unix://$HOME/.colima/default/docker.sock}
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH" SAM_CLI_TELEMETRY=0 SLS_TELEMETRY_DISABLED=1
# until 1.9.0 is on npm, `npx --yes serverless-ruby-layer@... build` runs this checkout's bin; other npx calls pass through
shim=$HOME/.cache/rol-recipes/shim; mkdir -p "$shim"
cat > "$shim/npx" <<SHIM
#!/bin/bash
if [ "\$1" = --yes ] && [[ "\$2" == serverless-ruby-layer@* ]]; then shift 2; exec node "$repo/bin/serverless-ruby-layer.js" "\$@"; fi
exec "$(command -v npx)" "\$@"
SHIM
chmod +x "$shim/npx"; export PATH="$shim:$PATH"
rm -rf "$work"; mkdir -p "$work"; cp -R "$repo/recipes/$gem/$tool/." "$work/"; cd "$work"
log=$work.log; : > "$log"
image=public.ecr.aws/lambda/ruby:3.4 layer="" func=""
case $tool in
  serverless)
    npm link serverless-ruby-layer >> "$log" 2>&1
    AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_REGION=us-west-2 NODE_OPTIONS="--require $repo/test/stub-aws.js" \
      sls package >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }
    mkdir -p out/layer && unzip -q .serverless/ruby_layer/gemLayer.zip -d out/layer
    layer=$work/out/layer func=$work ;;
  sam-cli)
    sam build >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }
    layer=$work/.aws-sam/build/GemLayer func=$work/.aws-sam/build/HelloFunction ;;
  sam)
    sam build --use-container >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }
    layer=$work/.aws-sam/build/GemLayer func=$work/.aws-sam/build/HelloFunction ;;
  cdk|cdk-cli)
    ln -s "$HOME/.cache/rol-recipes/cdk-deps/node_modules" node_modules
    npx cdk synth -q >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }
    layer=$(dirname "$(find cdk.out -maxdepth 3 -type d -path '*/ruby/gems' | head -1)") layer=$work/${layer%/ruby}
    func=$work/$(dirname "$(find cdk.out -maxdepth 2 -name handler.rb | head -1)") ;;
  terraform|terraform-cli)
    bash build.sh >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }
    TF_PLUGIN_CACHE_DIR=$HOME/.cache/rol-recipes/tf-plugins terraform init -input=false >> "$log" 2>&1 && terraform validate >> "$log" 2>&1 \
      || { echo "$gem $tool validate=FAIL"; tail -5 "$log"; exit 1; }
    layer=$work/build/layer func=$work/function ;;
  container|container-cli)
    image=rol-$gem
    [ "$tool" = container-cli ] && { bash build.sh >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; }; }
    docker build -q --platform linux/arm64 -t "$image" . >> "$log" 2>&1 || { echo "$gem $tool build=FAIL"; tail -5 "$log"; exit 1; } ;;
esac
size=$( [ -n "$layer" ] && du -sh "$layer" | cut -f1 || docker image inspect "$image" --format '{{.Size}}' | awk '{printf "%dMB", $1/1048576}')
mounts=(); [ -n "$layer" ] && mounts+=(-v "$layer:/opt:ro"); [ -n "$func" ] && mounts+=(-v "$func:/var/task:ro")
port=$((9000 + RANDOM % 900))
cid=$(docker run -d --platform linux/arm64 -p $port:8080 ${mounts[@]+"${mounts[@]}"} "$image" handler.hello 2>>"$log")
[ -n "$cid" ] || { echo "$gem $tool run=FAIL"; tail -3 "$log"; exit 1; }
for i in $(seq 1 30); do out=$(curl -s -X POST "localhost:$port/2015-03-31/functions/function/invocations" -d '{}') && [ -n "$out" ] && break; sleep 1; done
docker logs "$cid" >> "$log" 2>&1; docker rm -f "$cid" > /dev/null
[ -z "$layer" ] && docker rmi -f "$image" > /dev/null && docker builder prune -af > /dev/null  # keep disk use flat
if [ -z "$out" ] || echo "$out" | grep -q errorMessage; then echo "$gem $tool invoke=FAIL $out"; exit 1; fi
echo "$gem $tool ok size=$size $out"
# record the pass for the docs (one line per gem and tool, newest wins)
res=$repo/recipes/tested.tsv; touch "$res"
grep -v "^$gem	$tool	" "$res" > "$res.tmp"; printf "%s\t%s\t%s\t%s\n" "$gem" "$tool" "$(date +%F)" "$out" >> "$res.tmp"; sort "$res.tmp" > "$res"; rm "$res.tmp"
