# Release notes

## [1.9.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.9.0): Build Command Release
* `npx serverless-ruby-layer build`: the plugin's layer build as one command, for AWS SAM, AWS CDK, Terraform and
  container images. It takes the plugin's options as flags (`--packages`, `--libs`, `--env`, `--docker-file`,
  `--ignore-gemfile-lock`, `--no-docker`, `--runtime`, `--arch`) and writes a layer folder or a `.zip`
* The SAM, CDK, Terraform and container examples for all 12 gems use the command; the copy-the-script versions stay
  for builds without Node.js. Both skip the `development` and `test` Gemfile groups, as the plugin does
* Removed two debug lines that printed the build container id and the Bundler version

## [1.8.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.8.0): arm64 and AWS SDK Release
* Gems are packed into `ruby/gems/<version>` in the layer, the path Lambda's Ruby runtimes already search, so
  the plugin no longer sets `GEM_PATH`. The AWS SDK gems that come with the runtime (`aws-sdk-*`) load again on
  Ruby 3.2+ ([#98](https://github.com/navarasu/serverless-ruby-layer/issues/98))
* arm64 (Graviton) support: with `provider.architecture: arm64`, `use_docker` builds with the arm64 AWS SAM image and
  the layer is marked arm64 ([#96](https://github.com/navarasu/serverless-ruby-layer/issues/96))
* The layer lists its compatible architecture
* CI moved from CircleCI to GitHub Actions; releases publish to npm from a `v*` tag
* Works with Serverless Framework v4 and osls: logs through the framework's log utility and uses `package.patterns`
  instead of the deprecated `package.exclude`
* Examples and docs moved to `ruby3.4` (AWS deprecated `ruby3.2`)
* `ruby4.0` support, tested in CI along with osls v4 and Serverless v3
* `docker_yums` installs with `dnf` on the Amazon Linux 2023 build images (ruby3.3 and newer), which have no `yum`

## [1.7.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.7.0): Ruby 3.2 Support Release
* Replace deprecated Docker image with AWS base image for Lambda
* Updated examples to 3.2

## [1.6.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.6.0): Environment Release
* Pass environment variable to docker for bundler/ Gemfile
* Pass environment variable to dockerfile as build args
* Updated examples for ruby2.7 runtime
* Fixed bug in clearing cache folder inside gems folder

## [1.5.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.5.0): Gemfile.lock Release
* Used `Gemfile.lock` is used for bundle install if the file present
* ` ignore_gemfile_lock: true` to ignore `Gemfile.lock` usage for bundle install
* Added pg deploy example for ruby2.7 runtime

## [1.4.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.4.0): Docker Inside Docker Release
* Replaced docker volume mount with docker cp to support CI (Docker inside Docker) environment.
* Handled the bundle flag deprecated for bundler version greater than 2.1
* Added docker related test case to run in circle-ci
* Improved test coverage to 88 %
* Documented exclude test and development gem example

## [1.3.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.3.0): Specify Functions Release
* Option to include / exlude functions from attaching layers
* To reduce layer zip size, the gem cache files are excluded in zipping than removing it from the bundle folder
 (To avoid unnecessary error while removing and also for upcoming reuse gem options)

## [1.2.1](https://www.npmjs.com/package/serverless-ruby-layer/v/1.2.1): Validated Release
* Fixed issue in removing Cache dir #17
* Handled all edge-case errors and thrown user informative message
* Added logs message for future issue debugging
* Added issue template with necessary details

## [1.2.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.2.0): Native Libs Release
* Specify yums to be preinstalled before doing a bundle install for gems with os native extension like pg, mysql.
* Pack and Deploy native library files to the lambda layer along with gems. for e.g to pack /usr/lib64/libpq.so.5 file for pg.
* Use docker file to specify custom installation and configuration
* Added docs and examples

## [1.1.0](https://www.npmjs.com/package/serverless-ruby-layer/v/1.1.0): Use-Docker Release
* Added option to use docker to bundle gem with os specific C extensions
* Auto excluded node_modules and vendor folder, Gemfile and Gemfile.lock from being deployed to function
* Configured test and improved test coverage


## [0.1.0](https://www.npmjs.com/package/serverless-ruby-layer/v/0.1.0): First Release
* Auto deploy the gems to AWS layer while doing serverless deploy
* Also configure the layer to make the gem available to all functions declared in the serverless.yml
* Uses local bundler to install the gem
