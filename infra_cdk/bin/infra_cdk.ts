#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { PipelineStack } from '../lib/pipeline/pipeline-stack';

// All account- and region-specific values come from environment variables.
// See the "Environment variables" section of the README for the full list.
const app = new cdk.App();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const region = required('AWS_REGION');

const environments = [
  { stackId: 'xGOGW1PipelineStackDev', branch: 'dev', prefix: 'DEV', tag: 'DEV' },
  { stackId: 'xGOGW1PipelineStackQa', branch: 'qa', prefix: 'QA', tag: 'QA' },
  { stackId: 'xGOGW1PipelineStackStaging', branch: 'staging', prefix: 'STAGING', tag: 'STAGING' },
  { stackId: 'xGOGW1PipelineStackProd', branch: 'prod', prefix: 'PROD', tag: 'PROD' },
];

for (const { stackId, branch, prefix, tag } of environments) {
  // An environment is only synthesized when its account id is set.
  const accountId = process.env[`${prefix}_ACCOUNT_ID`];
  if (!accountId) {
    continue;
  }
  new PipelineStack(app, stackId, {
    stackName: stackId,
    branch,
    targetRegion: region,
    targetAccountId: accountId,
    targetAmplifyAppId: required(`${prefix}_AMPLIFY_APP_ID`),
    targetAppSyncId: required(`${prefix}_APPSYNC_ID`),
    mobileUserPoolId: required(`${prefix}_MOBILE_USER_POOL_ID`),
    webUserPoolId: required(`${prefix}_WEB_USER_POOL_ID`),
    env: { account: accountId, region },
    tags: {
      Application: 'XGM',
      Environment: tag,
    },
  });
}

if (app.node.children.length === 0) {
  throw new Error(
    'No environment configured. Set at least one of DEV_ACCOUNT_ID, QA_ACCOUNT_ID, STAGING_ACCOUNT_ID or PROD_ACCOUNT_ID.'
  );
}
