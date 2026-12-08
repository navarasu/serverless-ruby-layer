#!/usr/bin/env node
'use strict';
// Builds the gems layer without the Serverless Framework (AWS SAM, CDK, Terraform, container images).
// Same build as the plugin: lib/bundle.js, in the AWS SAM build image by default.
const os = require('os');
const path = require('path');
const fs = require('fs-extra');
const { parseArgs } = require('util');
const { cleanBuild, bundleInstall, layoutGems, zipDir } = require('../lib/bundle');

const USAGE = `Usage: serverless-ruby-layer build [dir] --out <folder or .zip> [options]

Builds the gems in <dir>/Gemfile (default: current folder) into a Lambda layer:
ruby/gems/<version>/ for the gems, lib/ for native libraries.

  --out <path>            layer folder, or a .zip file (required)
  --runtime <name>        Lambda runtime, picks the build image (default: ruby3.4)
  --arch <arch>           x86_64 or arm64 (default: x86_64)
  --packages <names>      system packages to install before bundling (docker_yums), comma separated or repeated
  --libs <paths>          libraries to copy into lib/ (native_libs), comma separated or repeated
  --env <KEY=VALUE>       build environment variable (environment), repeat for more
  --docker-file <path>    build in your own Dockerfile (docker_file)
  --ignore-gemfile-lock   bundle without Gemfile.lock (ignore_gemfile_lock)
  --no-docker             use the local Ruby and Bundler instead of the build image (use_docker: false)

The development and test groups of the Gemfile are not bundled.`;

const list = (v) => (v || []).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean);

// argv → the same fields the plugin gets from serverless.yml (custom.rubyLayer + provider)
function parse(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      runtime: { type: 'string', default: 'ruby3.4' },
      arch: { type: 'string', default: 'x86_64' },
      packages: { type: 'string', multiple: true },
      libs: { type: 'string', multiple: true },
      env: { type: 'string', multiple: true },
      'docker-file': { type: 'string' },
      'ignore-gemfile-lock': { type: 'boolean', default: false },
      'no-docker': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const [command, dir = '.'] = positionals;
  if (values.help || command !== 'build' || !values.out) return { help: true };
  if (!['x86_64', 'arm64'].includes(values.arch)) throw new Error(`--arch must be x86_64 or arm64, got ${values.arch}`);
  const servicePath = path.resolve(dir);
  const options = { use_docker: !values['no-docker'] };
  if (list(values.packages).length) options.docker_yums = list(values.packages);
  if (list(values.libs).length) options.native_libs = list(values.libs);
  if (values.env && values.env.length) options.environment = values.env;
  if (values['docker-file']) options.docker_file = values['docker-file'];
  return {
    out: path.resolve(values.out),
    servicePath,
    options,
    use_gemfile_lock: !values['ignore-gemfile-lock'] && fs.pathExistsSync(path.join(servicePath, 'Gemfile.lock')),
    serverless: { service: { provider: { runtime: values.runtime, architecture: values.arch } } },
  };
}

async function build(ctx) {
  ctx.cli = { log: (m) => console.error(m) };
  ctx.ruby_layer = fs.mkdtempSync(path.join(os.tmpdir(), 'ruby-layer-'));
  try {
    cleanBuild.call(ctx);
    bundleInstall.call(ctx);
    layoutGems.call(ctx);
    if (ctx.out.endsWith('.zip')) {
      fs.ensureDirSync(path.dirname(ctx.out));
      await zipDir(ctx.build_path, ctx.out, { platform: 'UNIX', compression: 'DEFLATE', compressionOptions: { level: 9 } });
    } else {
      // copies into the folder (SAM's ARTIFACTS_DIR already exists); gem caches stay out, as in the plugin's zip
      fs.copySync(ctx.build_path, ctx.out, { filter: (src) => !/ruby\/gems\/[^/]+\/cache$/.test(src) });
    }
    console.error(`Layer written to ${ctx.out}`);
  } finally {
    fs.removeSync(ctx.ruby_layer);
  }
}

module.exports = { parse, build };

if (require.main === module) {
  let ctx;
  try {
    ctx = parse(process.argv.slice(2));
  } catch (e) {
    console.error(e.message + '\n\n' + USAGE);
    process.exit(2);
  }
  if (ctx.help) {
    console.log(USAGE);
    process.exit(0);
  }
  build(ctx).catch((e) => {
    console.error(String(e && e.message ? e.message : e));
    process.exit(1);
  });
}
