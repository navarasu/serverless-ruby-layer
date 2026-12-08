<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://navarasu.com/ruby-on-lambda/logo-dark.svg">
  <img height="64" alt="Ruby on Lambda" src="https://navarasu.com/ruby-on-lambda/logo-card.svg">
</picture>
<br>Ruby
</h1>

## on Lambda

[![serverless](https://img.shields.io/badge/serverless-v3%20%7C%20v4-fd5750)](https://www.serverless.com)  [![npm](https://img.shields.io/npm/v/serverless-ruby-layer.svg)](https://www.npmjs.com/package/serverless-ruby-layer) [![Test](https://github.com/navarasu/serverless-ruby-layer/actions/workflows/test.yml/badge.svg)](https://github.com/navarasu/serverless-ruby-layer/actions/workflows/test.yml) [![Coverage Status](https://coveralls.io/repos/github/navarasu/serverless-ruby-layer/badge.svg?branch=master)](https://coveralls.io/github/navarasu/serverless-ruby-layer?branch=master) [![MIT License](https://img.shields.io/npm/l/serverless-ruby-layer)](https://github.com/navarasu/serverless-ruby-layer/blob/master/LICENSE)

**Ruby on Lambda**: Ruby gems and native libraries on AWS Lambda.

`serverless-ruby-layer` is a Serverless plugin which bundles the gems from your `Gemfile` into a Lambda layer while running `serverless deploy`, and attaches the layer to your functions.

It works with Serverless Framework v3 and v4 (and the [osls](https://github.com/oss-serverless/osls) fork), the Lambda Ruby runtimes `ruby3.3`, `ruby3.4` and `ruby4.0`, on x86_64 and arm64. Deprecated runtimes (`ruby2.7`, `ruby3.2`) still build on Serverless v3; osls v4 rejects them.

**Documentation: [navarasu.com/ruby-on-lambda](https://navarasu.com/ruby-on-lambda/)**

## Install

```
sls plugin install -n serverless-ruby-layer
```

## Gemfile

List your gems in a `Gemfile`, next to `serverless.yml`:

```ruby
source "https://rubygems.org"

gem "nokogiri"
gem "pg"
```

Add the plugin and `use_docker: true` to `serverless.yml`:

```yml
service: quickstart

plugins:
  - serverless-ruby-layer

provider:
  name: aws
  runtime: ruby3.4
  architecture: arm64

custom:
  rubyLayer:
    use_docker: true

functions:
  hello:
    handler: handler.hello
```

`use_docker: true` builds the gems in the Lambda build image, so native gems like `nokogiri` and `pg` work. Running `sls deploy` bundles the gems in the `Gemfile` into a layer, attaches it to your functions, and `handler.rb` can `require` them.

## Usage

Options go under `custom.rubyLayer` in `serverless.yml`. Each use case has a tested example in [examples](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples):

| Use case | Option | Example | Docs |
|---|---|---|---|
| Gems without native extensions, built with your local Ruby | none | [basic](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/basic) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/) |
| Native gems (nokogiri, pg, grpc), built in the Lambda build image | `use_docker: true` | [use-docker](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/use-docker) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#use-docker) |
| System packages and libraries (mysql2, rbnacl) | `docker_yums`, `native_libs` | [mysql](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/mysql) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#docker-yums-and-native-libs) |
| Your own Dockerfile | `docker_file` | [use-docker-file](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/use-docker-file) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#docker-file) |
| Environment variables for the build | `environment` | [use-docker-with-environment](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/use-docker-with-environment) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#environment) |
| Layer only on some functions | `include_functions`, `exclude_functions` | [include](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/include-functions), [exclude](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/exclude-functions) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#include-functions-and-exclude-functions) |
| Skip development and test gems | Gemfile groups | [exclude-dev-test-gems](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/exclude-dev-test-gems) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#gemfile-groups) |
| `Bundler.require` with Gemfile.lock | none | [bundler-require-all](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/bundler-require-all) | [Docs](https://navarasu.com/ruby-on-lambda/quickstart/#gemfile-lock) |
| arm64 (Graviton) | `provider.architecture: arm64` | [quickstart](https://github.com/navarasu/serverless-ruby-layer/tree/master/examples/quickstart) | [Docs](https://navarasu.com/ruby-on-lambda/arm64/) |

All options: [Plugin options](https://navarasu.com/ruby-on-lambda/quickstart/#options)

## Bundler

The plugin runs `bundle install` with your `Gemfile` (and `Gemfile.lock`, if there is one), in the Lambda build image when `use_docker` is set, or with your local Ruby and Bundler otherwise. The `development` and `test` groups are skipped. With `use_docker`, the Bundler version from `Gemfile.lock` is installed first.

## Layer

The layer zip holds the gems in `ruby/gems/<version>` (for example `ruby/gems/3.4.0`) and native libraries in `lib`. Lambda unpacks it to `/opt`, and the Ruby runtime already searches `/opt/ruby/gems/<version>` and `/opt/lib`, so no `GEM_PATH` or `LD_LIBRARY_PATH` is needed. The layer is marked with the function's runtime and architecture.

## Without Serverless

For AWS SAM, AWS CDK, Terraform or a container image, one command builds the same layer from the `Gemfile` in the current folder (needs Docker and Node.js):

```sh
npx serverless-ruby-layer build --out build/layer --runtime ruby3.4 --arch arm64
```

The plugin's options are flags: `--packages` (`docker_yums`), `--libs` (`native_libs`), `--env` (`environment`), `--docker-file`, `--ignore-gemfile-lock` and `--no-docker`. `--out` takes a folder or a `.zip` file. The guides show it in a full project: [AWS SAM](https://navarasu.com/ruby-on-lambda/guides/sam/), [AWS CDK](https://navarasu.com/ruby-on-lambda/guides/cdk/), [Terraform](https://navarasu.com/ruby-on-lambda/guides/terraform/) and [container images](https://navarasu.com/ruby-on-lambda/guides/container-image/).

## Gems

Ruby gems that need help on Lambda. Each page has the error you'll see, the fix, and tested examples for the Serverless Framework, AWS SAM, AWS CDK, Terraform and container images:

[pg](https://navarasu.com/ruby-on-lambda/gems/pg/) · [mysql2](https://navarasu.com/ruby-on-lambda/gems/mysql2/) · [trilogy](https://navarasu.com/ruby-on-lambda/gems/trilogy/) · [sqlite3](https://navarasu.com/ruby-on-lambda/gems/sqlite3/) · [nokogiri](https://navarasu.com/ruby-on-lambda/gems/nokogiri/) · [bcrypt](https://navarasu.com/ruby-on-lambda/gems/bcrypt/) · [oj](https://navarasu.com/ruby-on-lambda/gems/oj/) · [grpc](https://navarasu.com/ruby-on-lambda/gems/grpc/) · [rbnacl](https://navarasu.com/ruby-on-lambda/gems/rbnacl/) · [charlock_holmes](https://navarasu.com/ruby-on-lambda/gems/charlock_holmes/) · [hexapdf](https://navarasu.com/ruby-on-lambda/gems/hexapdf/) · [tiktoken_ruby](https://navarasu.com/ruby-on-lambda/gems/tiktoken_ruby/)

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

Please make sure to update the tests as appropriate.

Refer [Guidelines](https://github.com/navarasu/serverless-ruby-layer/blob/master/CONTRIBUTING.md) for more information.

## License

[MIT](https://choosealicense.com/licenses/mit/)
