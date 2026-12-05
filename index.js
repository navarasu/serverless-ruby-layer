'use strict';
const { bundleGems, excludePackage } = require('./lib/bundle');

class ServerlessRubyBundler {
  get options() {
    const options = Object.assign(
      {
        use_docker: false,
        ignore_gemfile_lock: false
      },
      (this.serverless.service.custom &&
        this.serverless.service.custom.rubyLayer) ||
        {}
    );
    return options;
  }
  constructor(serverless, cliOptions, utils) {
    this.serverless = serverless;
    // serverless.cli.log is gone in Serverless v4: use the log util it passes in, then cli.log, then console
    const log = utils && utils.log;
    this.cli = {
      log: (msg) => {
        if (log) return log.notice ? log.notice(msg) : log(msg);
        if (serverless.cli && serverless.cli.log) return serverless.cli.log(msg);
        console.log(msg);
      },
    };
    this.servicePath = this.serverless.config.servicePath;
    this.warningLogged = false;

    this.commands = {
      rubylayer: {
        lifecycleEvents: ['pack',],
        },
    };

    this.hooks = {
      'before:package:createDeploymentArtifacts': excludePackage.bind(this),
      'after:package:createDeploymentArtifacts': bundleGems.bind(this),
      'rubylayer:pack': bundleGems.bind(this),
    };

  }

}

module.exports = ServerlessRubyBundler;
