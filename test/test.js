const assert = require('assert');
const path = require('path');
const fs = require('fs-extra');
const { runCommand,readZip } = require('./helper');

let test_data = [
  { folder: 'basic', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/'],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'use-docker', gem_zip_dirs: [ '/', '/bin/', '/build_info/', '/doc/', '/extensions/', '/gems/', '/plugins/',
    '/specifications/', '/extensions/x86_64-linux/', '/gems/addressable/', '/gems/domain_name/', '/gems/ffi/',
    '/gems/ffi-compiler/', '/gems/http/', '/gems/http-cookie/', '/gems/http-form_data/', '/gems/llhttp-ffi/', 
    '/gems/nokogiri-linux/', '/gems/racc/' ,'/gems/public_suffix/', '/gems/rake/', '/gems/unf/', '/gems/unf_ext/' ],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'use-docker-with-yums-pg-old', gem_zip_dirs: [ '/', '/build_info/', '/doc/', '/extensions/', '/gems/', '/plugins/',
    '/specifications/', '/gems/pg/', '/extensions/x86_64-linux/', 'lib/', 'lib/libpq.so.5', 'lib/liblber', 'lib/libldap_r',
    'lib/libnss3.so', 'lib/libsasl2.so.3', 'lib/libsmime3.so', 'lib/libssl3.so' ],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'use-docker-file', gem_zip_dirs: [ '/', '/build_info/', '/doc/', '/extensions/', '/gems/', '/plugins/',
    '/specifications/', '/gems/pg/', '/extensions/x86_64-linux/', 'lib/', 'lib/libpq.so.5', 'lib/liblber', 'lib/libldap_r',
    'lib/libsasl2.so.3', 'lib/libcrypt.so.2' ],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'include-functions', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/'],
    function_files: ['handler1.rb', 'handler2.rb', 'handler3.rb'], include_functions: ['Hello1', 'Hello2'],
    exclude_functions: ['Hello3']},

  {folder: 'exclude-functions', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/'],
    function_files: ['handler1.rb', 'handler2.rb', 'handler3.rb'], include_functions: ['Hello1', 'Hello2'],
    exclude_functions: ['Hello3']},

  { folder: 'exclude-dev-test-gems', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/'],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'basic-with-gemfile-lock', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty-0.25.1/', '/gems/csv-3.3.7/', '/gems/multi_xml-0.9.1/', '/gems/mini_mime-1.1.5/'],
    function_files: ['Gemfile', 'Gemfile.lock', 'handler.rb'], include_functions: ['Hello'], exclude_functions:[], check_version: true },

  { folder: 'use-docker-with-gemfile-lock', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/plugins/', '/specifications/','/gems/httparty-0.25.1/', '/gems/csv-3.3.7/', '/gems/multi_xml-0.9.1/', '/gems/mini_mime-1.1.5/'],
    function_files: ['Gemfile', 'Gemfile.lock', 'handler.rb'], include_functions: ['Hello'], exclude_functions:[], check_version: true },

  { folder: 'basic-ignore-gemfile-lock', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/',
    '/specifications/','/gems/httparty-0.18.1/', '/gems/mime-types-data-3.2021.0225/', '/gems/multi_xml-0.6.0/', '/gems/mime-types-3.3.1/'],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[], check_version: false },

  { folder: 'use-docker-ignore-gemfile-lock', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/plugins/',
    '/gems/', '/specifications/','/gems/httparty-0.20.0/', '/gems/mime-types-data-3.2022.0105/', '/gems/multi_xml-0.6.0/', '/gems/mime-types-3.4.1/'],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[], check_version: false },

  { folder: 'bundler-require-all', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/plugins/',
    '/gems/', '/specifications/','/gems/httparty-0.25.1/', '/gems/csv-3.3.7/', '/gems/multi_xml-0.9.1/', '/gems/mini_mime-1.1.5/',
    '/gems/nokogiri-1.19.7-x86_64-linux-gnu/', '/gems/racc-1.8.1/' ],
    function_files: ['Gemfile', 'Gemfile.lock', 'handler.rb'], include_functions: ['Hello'], exclude_functions:[], check_version: true },

  { folder: 'use-docker-with-environment', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/', '/plugins/',
    '/specifications/','/extensions/x86_64-linux/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/',
    '/gems/nokogiri/', '/gems/mini_portile2/'], function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'use-docker-ruby4', gem_zip_dirs: [], function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  { folder: 'use-docker-file-with-environment', gem_zip_dirs: ['/','/bin/','/build_info/','/doc/','/extensions/', '/gems/', '/plugins/',
    '/specifications/','/extensions/x86_64-linux/','/gems/httparty/', '/gems/mime-types-data/', '/gems/multi_xml/', '/gems/mime-types/',
    '/gems/nokogiri/', '/gems/mini_portile2/'], function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },

  // ruby3.4 arm64 with docker_yums: the build image has only dnf
  { folder: 'mysql', gem_zip_dirs: ['lib/libmariadb.so.3'],
    function_files: ['handler.rb'], include_functions: ['Hello'], exclude_functions:[] },
]

describe('serverless package', function () {
  before(function () {
    this.timeout(60000);
    this.plugin_path = runCommand('npm',['link'])
    const homedir = require('os').homedir();
    this.test_path = path.join(homedir,'.serverless-test')
    fs.removeSync(this.test_path)
    fs.copySync('examples',this.test_path)
  })

  test_data.forEach(({folder, gem_zip_dirs,function_files, include_functions, exclude_functions, check_version }) => {
    it (`should bundle gem and configure layer for ${folder} example`, function() { 
      // mysql builds arm64, emulated with qemu on the x86 CI runner (~8 min there, 25 s on arm64)
      this.timeout(folder == 'mysql' ? 900000 : 240000);
      // osls v4 rejects deprecated runtimes like ruby2.7 in serverless.yml
      if (process.env.FRAMEWORK == 'osls' && folder.endsWith('pg-old')) this.skip()
      let context_path = path.join(this.test_path, folder)
      let env = process.env
      if (!['use-docker','basic'].includes(folder)) {
        env.SLS_DEBUG = '*'
      }
      // run serverless without an AWS account: fake keys and a CloudFormation stub (test/stub-aws.js)
      env.AWS_ACCESS_KEY_ID = env.AWS_ACCESS_KEY_ID || 'test'
      env.AWS_SECRET_ACCESS_KEY = env.AWS_SECRET_ACCESS_KEY || 'test'
      env.AWS_REGION = env.AWS_REGION || 'us-east-1'
      env.NODE_OPTIONS = '--require ' + path.resolve(__dirname, 'stub-aws.js')
      options= {cwd: context_path, encoding : 'utf8',env: env }
      runCommand('npm',['link','serverless-ruby-layer'],options)
      runCommand('serverless',['package'],options)
      let dot_serverless_path = path.join(context_path,'.serverless')
      let layer_zip_path = path.join(dot_serverless_path,'ruby_layer','gemLayer.zip')
      let function_zip_path = path.join(dot_serverless_path,`${folder}.zip`)
      const checks = [];
      checks.push(readZip(function_zip_path)
        .then(function(data){
          assert.deepEqual(function_files,data)
        }))
      const yml = fs.readFileSync(path.join(context_path, 'serverless.yml'), 'utf8')
      run_time = yml.match(/runtime: ruby([\d.]+)/)[1]
      const arch = (yml.match(/architecture: (\w+)/) || [, 'x86_64'])[1]
      checks.push(readZip(layer_zip_path)
        .then(function(data){
          // Gems without a Gemfile.lock resolve to whatever is newest, so check the layout and the
          // Gemfile's own gems rather than the exact dependency list
          const names = data.map(d => d.replace(/-\d[^/]*/g, ''))
          const gem_root = 'ruby/gems/'+run_time+'.0'
          assert.ok(names.includes('ruby/gems/'), 'gems are under ruby/gems/')
          for (const dir of ['/gems/', '/specifications/']) assert.ok(names.includes(gem_root+dir), gem_root+dir)
          const gemfile = fs.readFileSync(path.join(context_path, 'Gemfile'), 'utf8')
          for (const [, gem] of gemfile.matchAll(/^gem ['"]([^'"]+)/gm)) {
            assert.ok(names.some(n => n.startsWith(gem_root+'/gems/'+gem)), 'gem '+gem+' in layer')
          }
          for (const lib of gem_zip_dirs.filter(d => d.startsWith('lib'))) {
            assert.ok(data.some(d => d.startsWith(lib)), lib)
          }
          assert.ok(!data.some(d => d.includes('/cache/')), 'no gem cache in layer')
          if (check_version) {
            for (const dir of gem_zip_dirs.filter(d => d.startsWith('/gems/') && /\d/.test(d))) {
              assert.ok(data.includes(gem_root+dir), 'locked '+dir)
            }
          }
        }))
      let serverless_config = JSON.parse(fs.readFileSync(path.join(dot_serverless_path,'serverless-state.json')));
      assert.deepEqual(serverless_config['service']['layers']['gem']['package']['artifact'], path.resolve(layer_zip_path))
      cloud_resource = serverless_config['service']['provider']['compiledCloudFormationTemplate']['Resources']
      const {Content, ...others} = cloud_resource['GemLambdaLayer']['Properties']
      assert.deepEqual(others,{CompatibleRuntimes: ['ruby'+run_time],
        CompatibleArchitectures: [arch],
        Description: 'Ruby gem generated by serverless-ruby-bundler',
        LayerName: `${folder}-dev-ruby-bundle`
      })
      include_functions.forEach((name) => {
        func_properties = cloud_resource[`${name}LambdaFunction`]['Properties']
        assert.deepEqual(func_properties['Layers'],[ { Ref: 'GemLambdaLayer' } ])
        // Lambda's Ruby runtimes already search /opt/ruby/gems/<version>, so no GEM_PATH is set (issue #98)
        assert.equal(func_properties['Environment'],undefined)
      })

      exclude_functions.forEach((name) => {
        console.log(name)
        func_properties = cloud_resource[`${name}LambdaFunction`]['Properties']
        assert.equal(func_properties['Layers'],undefined)
        assert.equal(func_properties['Environment'],undefined)
      })
      return Promise.all(checks)
  });
});
});
