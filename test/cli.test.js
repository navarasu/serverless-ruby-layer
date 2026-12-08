const assert = require('assert');
const os = require('os');
const path = require('path');
const fs = require('fs-extra');
const JSZip = require('jszip');
const { parse, build } = require('../bin/serverless-ruby-layer');

const example = (name) => path.join(__dirname, '..', 'examples', name);

describe('serverless-ruby-layer build (CLI)', function () {
  it('maps the flags to the same options as custom.rubyLayer', function () {
    const ctx = parse(['build', example('mysql'), '--out', 'layer', '--arch', 'arm64', '--runtime', 'ruby4.0',
      '--packages', 'mariadb-connector-c-devel,openssl-devel', '--libs', '/usr/lib64/libmariadb.so.3',
      '--env', 'A=1', '--env', 'B=2', '--docker-file', 'Dockerfile']);
    assert.deepStrictEqual(ctx.options, {
      use_docker: true,
      docker_yums: ['mariadb-connector-c-devel', 'openssl-devel'],
      native_libs: ['/usr/lib64/libmariadb.so.3'],
      environment: ['A=1', 'B=2'],
      docker_file: 'Dockerfile',
    });
    assert.deepStrictEqual(ctx.serverless.service.provider, { runtime: 'ruby4.0', architecture: 'arm64' });
    assert.strictEqual(ctx.servicePath, example('mysql'));
    assert.strictEqual(ctx.out, path.resolve('layer'));
  });

  it('defaults to the SAM build image for ruby3.4 x86_64, and honours --no-docker and --ignore-gemfile-lock', function () {
    const d = parse(['build', '--out', 'x']);
    assert.deepStrictEqual(d.options, { use_docker: true });
    assert.deepStrictEqual(d.serverless.service.provider, { runtime: 'ruby3.4', architecture: 'x86_64' });
    const lock = parse(['build', example('basic-with-gemfile-lock'), '--out', 'x']);
    assert.strictEqual(lock.use_gemfile_lock, true);
    const nolock = parse(['build', example('basic-with-gemfile-lock'), '--out', 'x', '--ignore-gemfile-lock', '--no-docker']);
    assert.strictEqual(nolock.use_gemfile_lock, false);
    assert.strictEqual(nolock.options.use_docker, false);
  });

  it('shows help without build or --out, and rejects an unknown --arch', function () {
    assert.ok(parse([]).help);
    assert.ok(parse(['build']).help);
    assert.throws(() => parse(['build', '--out', 'x', '--arch', 'amd64']), /x86_64 or arm64/);
  });

  it('builds a layer folder and a zip with gems in ruby/gems/<version>', async function () {
    this.timeout(240000);
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-test-'));
    try {
      await build(parse(['build', example('basic'), '--out', path.join(out, 'layer'), '--no-docker']));
      const versions = fs.readdirSync(path.join(out, 'layer', 'ruby', 'gems'));
      assert.strictEqual(versions.length, 1);
      const gems = fs.readdirSync(path.join(out, 'layer', 'ruby', 'gems', versions[0], 'gems'));
      assert.ok(gems.some((g) => g.startsWith('httparty-')), gems.join(' '));
      assert.ok(!fs.existsSync(path.join(out, 'layer', 'ruby', 'gems', versions[0], 'cache')), 'gem cache left in the layer');

      await build(parse(['build', example('basic'), '--out', path.join(out, 'layer.zip'), '--no-docker']));
      const zip = await JSZip.loadAsync(fs.readFileSync(path.join(out, 'layer.zip')));
      const names = Object.keys(zip.files);
      assert.ok(names.some((n) => new RegExp(`^ruby/gems/${versions[0]}/gems/httparty-`).test(n)));
      assert.ok(!names.some((n) => /\/cache\//.test(n)), 'gem cache in the zip');
    } finally {
      fs.removeSync(out);
    }
  });
});
