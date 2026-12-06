// Loaded with NODE_OPTIONS=--require in the tests. `serverless package` asks CloudFormation for the last
// deployed stack (aws-sdk v2 in Serverless v3, @aws-sdk v3 in osls v4) to compare layers; answer "does not exist" so the tests need no AWS account.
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
  // osls v4 uses AWS SDK v3
  if (request === '@aws-sdk/client-cloudformation' && mod.CloudFormationClient && !mod.CloudFormationClient.__stubbed) {
    mod.CloudFormationClient.__stubbed = true;
    const send = mod.CloudFormationClient.prototype.send;
    mod.CloudFormationClient.prototype.send = function (command, ...args) {
      if (command && command.constructor.name === 'DescribeStacksCommand') {
        const name = command.input && command.input.StackName;
        return Promise.reject(Object.assign(new Error(`Stack with id ${name} does not exist`),
          { name: 'ValidationError', Code: 'ValidationError', $metadata: { httpStatusCode: 400 } }));
      }
      return send.call(this, command, ...args);
    };
  }
  return mod;
};
