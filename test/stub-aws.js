// Loaded with NODE_OPTIONS=--require in the tests. `serverless package` asks CloudFormation for the last
// deployed stack to compare layers; answer "does not exist" so the tests need no AWS account.
const Module = require('module');
const load = Module._load;
Module._load = function (request, ...rest) {
  const mod = load.call(this, request, ...rest);
  if (request === 'aws-sdk' && mod.CloudFormation && !mod.CloudFormation.__stubbed) {
    mod.CloudFormation.__stubbed = true;
    mod.CloudFormation.prototype.describeStacks = function (params) {
      const err = Object.assign(new Error(`Stack with id ${params && params.StackName} does not exist`),
        { code: 'ValidationError', statusCode: 400 });
      return { promise: () => Promise.reject(err), send: (cb) => cb(err), on() { return this; } };
    };
  }
  return mod;
};
