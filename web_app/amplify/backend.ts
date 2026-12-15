import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { OpenGatewayLogsConsumerStack } from './custom/open_gateway_logs_consumer/open_gateway_logs_consumer-stack';
import { openGatewayLogsConsumerHandler } from './functions/open-gateway-logs-consumer/resource';
import { phoneNumberAssociationHandler } from './functions/phone-number-association-consumer/resource';
import { PhoneNumberAssociationStack } from './custom/phone-number-association/phone_number_association-stack';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { AssociateNumberApiStack } from './functions/associate-number/stack';
import { UserPool } from 'aws-cdk-lib/aws-cognito';
import { kycMatcherHandler } from './functions/kyc-matcher/resource';
import { ApiGatewayWeb } from './functions/api-gateway/api-gateway-web-stack';
import { KYCMatchApiStack } from './functions/kyc-matcher/stack';
import { locationServiceHandler } from './functions/location-service/resource';
import { LocationServiceStack } from './functions/location-service/stack';
import { carrierLookupHandler } from './functions/carrier-lookup/resource';
import { CarrierLookupServiceStack } from './functions/carrier-lookup/stack';
import { accountDeletionHandler } from './functions/account-deletion/resource';
import { AccountDeletionApiStack } from './functions/account-deletion/stack';
import { deviceStatusRoamingHandler } from './functions/device-status-roaming/resource';
import { DeviceStatusRoamingApiStack } from './functions/device-status-roaming/stack';
import { scamSignalHandler } from './functions/scam-signal/resource';
import { ScamSignalApiStack } from './functions/scam-signal/stack';
import { UserCompleteRegistrationStack } from './functions/encryption/user-complete-registration/stack';
import { AppSyncWafStack } from './custom/amplify_app/app_sync_waf-stack';
import { encryptUserCompleteRegistration } from './functions/encryption/user-complete-registration/resource';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { AmplifyDdbAlarmsStack } from './custom/amplify_app/ddb-alarms-stack';
import { AmplifySharedResourcesStack } from './custom/amplify_app/shared-resources-stack';
import { deviceLocationVerificationHandler } from './functions/device-location-verification/resource';
import { DeviceLocationVerificationStack } from './functions/device-location-verification/stack';

const branchName = process.env.AWS_BRANCH!;
const appId = process.env.AWS_APP_ID!;

const backend = defineBackend({
  auth,
  data,
  openGatewayLogsConsumerHandler,
  phoneNumberAssociationHandler,
  kycMatcherHandler,
  locationServiceHandler,
  carrierLookupHandler,
  accountDeletionHandler,
  deviceStatusRoamingHandler,
  scamSignalHandler,
  encryptUserCompleteRegistration,
  deviceLocationVerificationHandler,
});

const sharedResourcesStack = backend.createStack('AmplifySharedResourcesStack')
const sharedResources = new AmplifySharedResourcesStack({
  stack: sharedResourcesStack,
});

const usersTable = backend.data.resources.tables['Users'];
const usersAuthTable = backend.data.resources.tables['UsersAuth'];
const associatedDevicesTable = backend.data.resources.tables['AssociatedDevices'];
const operationsTable = backend.data.resources.tables['Operations'];
const openGatewayTempEventsTable = backend.data.resources.tables['OpenGatewayTempEvents'];
const userCompleteRegistrationTable = backend.data.resources.tables['UserCompleteRegistration'];

const amplifyDdbAlarmsStack = backend.createStack('AmplifyDdbAlarmsStack');
const amplifyDdbAlarms = new AmplifyDdbAlarmsStack({
  branch: branchName,
  stack: amplifyDdbAlarmsStack,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  usersTable: usersTable,
  usersAuthTable: usersAuthTable,
  associatedDevicesTable: associatedDevicesTable,
  operationsTable: operationsTable,
  openGatewayTempEventsTable: openGatewayTempEventsTable,
  userCompleteRegistrationTable: userCompleteRegistrationTable
});

const userPool = backend.auth.resources.userPool as UserPool;

const associateNumberStack = backend.createStack('AssociateNumberStack');
const associateNumber = new AssociateNumberApiStack({
  branch: branchName,
  apiStack: associateNumberStack,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  authorizationCodeTransactionLayer: sharedResources.authorizationCodeTransactionLayer,
  throttlingLayer: sharedResources.throttlingLayer,
  throttleEventsQueue: sharedResources.throttleEventsQueue,
  throttleDdb: sharedResources.throttleDdb,
  authorizationCodeTransactionDdb: sharedResources.authorizationCodeTransactionDdb,
  authorizationCodeApiGatewayUrl: sharedResources.authorizationCodeApiGatewayUrl,

  openGatewayVivoClientId: sharedResources.openGatewayVivoClientId,
  openGatewayVivoClientSecret: sharedResources.openGatewayVivoClientSecret,
  openGatewayVivoBaseUrl: sharedResources.openGatewayVivoBaseUrl,
  openGatewayVivoProdApiUrl: sharedResources.openGatewayVivoProdApiUrl,

  openGatewayVivoProdClientId: sharedResources.openGatewayVivoProdClientId,
  openGatewayVivoProdClientSecret: sharedResources.openGatewayVivoProdClientSecret,
  openGatewayVivoProdBaseUrl: sharedResources.openGatewayVivoProdBaseUrl,

  carrierLookupLayer: sharedResources.carrierLookupLayer
});

backend.kycMatcherHandler.addEnvironment('AWS_BRANCH', branchName);
backend.kycMatcherHandler.addEnvironment('AWS_APP_ID', appId);

backend.accountDeletionHandler.addEnvironment('AWS_BRANCH', branchName);
backend.accountDeletionHandler.addEnvironment('AWS_APP_ID', appId);

backend.carrierLookupHandler.addEnvironment('AWS_BRANCH', branchName);
backend.carrierLookupHandler.addEnvironment('AWS_APP_ID', appId);

backend.deviceStatusRoamingHandler.addEnvironment('AWS_BRANCH', branchName);
backend.deviceStatusRoamingHandler.addEnvironment('AWS_APP_ID', appId);

backend.locationServiceHandler.addEnvironment('AWS_BRANCH', branchName);
backend.locationServiceHandler.addEnvironment('AWS_APP_ID', appId);

backend.scamSignalHandler.addEnvironment('AWS_BRANCH', branchName);
backend.scamSignalHandler.addEnvironment('AWS_APP_ID', appId);

associateNumber.associateNumberFunction.addEnvironment('AWS_BRANCH', branchName);
associateNumber.shortenerFunction.addEnvironment('AWS_BRANCH', branchName);
associateNumber.associateNumberFunction.addEnvironment('AWS_APP_ID', appId);
associateNumber.shortenerFunction.addEnvironment('AWS_APP_ID', appId);

new KYCMatchApiStack({
  branch: branchName,
  apiStack: backend.kycMatcherHandler.stack,
  kycMatcherHandler: backend.kycMatcherHandler.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  openGatewayLayer: sharedResources.openGatewayLayer,
  carrierLookupLayer: sharedResources.carrierLookupLayer,
  userPhoneInfoLayer: sharedResources.userPhoneInfoLayer,
  throttlingLayer: sharedResources.throttlingLayer,
  throttleEventsQueue: sharedResources.throttleEventsQueue,
  throttleDdb: sharedResources.throttleDdb,
  mobileOpenGatewayOperationsDdb: sharedResources.mobileOpenGatewayOperationsDdb,
  userInfoDdb: sharedResources.userInfoDdb,
  openGatewayLogsQueue: sharedResources.openGatewayLogsQueue,
  authorizationCodeApiGatewayUrl: sharedResources.authorizationCodeApiGatewayUrl,

  openGatewayVivoClientId: sharedResources.openGatewayVivoClientId,
  openGatewayVivoClientSecret: sharedResources.openGatewayVivoClientSecret,
  openGatewayVivoBaseUrl: sharedResources.openGatewayVivoBaseUrl,
  openGatewayVivoProdApiUrl: sharedResources.openGatewayVivoProdApiUrl,

  openGatewayVivoProdClientId: sharedResources.openGatewayVivoProdClientId,
  openGatewayVivoProdClientSecret: sharedResources.openGatewayVivoProdClientSecret,
  openGatewayVivoProdBaseUrl: sharedResources.openGatewayVivoProdBaseUrl,
});

new LocationServiceStack({
  branch: branchName,
  apiStack: backend.locationServiceHandler.stack,
  locationServiceHandler: backend.locationServiceHandler.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  carrierLookupLayer: sharedResources.carrierLookupLayer,
});

new CarrierLookupServiceStack({
  branch: branchName,
  apiStack: backend.carrierLookupHandler.stack,
  carrierLookupServiceHandler: backend.carrierLookupHandler.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  carrierLookupLayer: sharedResources.carrierLookupLayer,
  throttlingLayer: sharedResources.throttlingLayer,
  throttleEventsQueue: sharedResources.throttleEventsQueue,
  throttleDdb: sharedResources.throttleDdb
});

new AccountDeletionApiStack({
  branch: branchName,
  apiStack: backend.accountDeletionHandler.stack,
  accountDeletionHandler: backend.accountDeletionHandler.resources.lambda as lambda.Function,
  userPoolId: userPool.userPoolId,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
});

new DeviceStatusRoamingApiStack({
  branch: branchName,
  apiStack: backend.deviceStatusRoamingHandler.stack,
  deviceStatusRoamingHandler: backend.deviceStatusRoamingHandler.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
});

new UserCompleteRegistrationStack({
  branch: branchName,
  apiStack: backend.encryptUserCompleteRegistration.stack,
  handler: backend.encryptUserCompleteRegistration.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
});

new ScamSignalApiStack({
  branch: branchName,
  apiStack: backend.scamSignalHandler.stack,
  scamSignalHandler: backend.scamSignalHandler.resources.lambda as lambda.Function,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
});

new DeviceLocationVerificationStack({
  branch: branchName,
  apiStack: backend.deviceLocationVerificationHandler.stack,
  deviceLocationVerificationHandler: backend.deviceLocationVerificationHandler.resources.lambda as lambda.Function,
  openGatewayLayer: sharedResources.openGatewayLayer,
  carrierLookupLayer: sharedResources.carrierLookupLayer,
  authorizationCodeApiGatewayUrl: sharedResources.authorizationCodeApiGatewayUrl,
  openGatewayLogsQueue: sharedResources.openGatewayLogsQueue,

  openGatewayVivoClientId: sharedResources.openGatewayVivoClientId,
  openGatewayVivoClientSecret: sharedResources.openGatewayVivoClientSecret,

  openGatewayVivoBaseUrl: sharedResources.openGatewayVivoBaseUrl,
  openGatewayVivoProdApiUrl: sharedResources.openGatewayVivoProdApiUrl,
  mobileOpenGatewayOperationsDdb: sharedResources.mobileOpenGatewayOperationsDdb,

  openGatewayVivoProdClientId: sharedResources.openGatewayVivoProdClientId,
  openGatewayVivoProdClientSecret: sharedResources.openGatewayVivoProdClientSecret,
  openGatewayVivoProdBaseUrl: sharedResources.openGatewayVivoProdBaseUrl,
});

const apiGatewayStack = backend.createStack('WebApiStack');
const apiGateway = new ApiGatewayWeb({
  stack: apiGatewayStack,
  associateNumberHandler: associateNumber.associateNumberFunction,
  shortenerHandler: associateNumber.shortenerFunction,
  kycMatcherHandler: backend.kycMatcherHandler.resources.lambda as lambda.Function,
  locationServiceHandler: backend.locationServiceHandler.resources.lambda as lambda.Function,
  carrierLookupHandler: backend.carrierLookupHandler.resources.lambda as lambda.Function,
  accountDeletionHandler: backend.accountDeletionHandler.resources.lambda as lambda.Function,
  deviceStatusRoamingHandler: backend.deviceStatusRoamingHandler.resources.lambda as lambda.Function,
  scamSignalHandler: backend.scamSignalHandler.resources.lambda as lambda.Function,
  deviceLocationVerificationHandler: backend.deviceLocationVerificationHandler.resources.lambda as lambda.Function,
  userPool: userPool,
  branchName: branchName,
  centralAlarmTopic: sharedResources.centralAlarmTopic,
  targetAmplifyAppId: appId
});

apiGatewayStack.addDependency(associateNumberStack);
apiGatewayStack.addDependency(backend.kycMatcherHandler.stack);
apiGatewayStack.addDependency(backend.locationServiceHandler.stack);
apiGatewayStack.addDependency(backend.carrierLookupHandler.stack);
apiGatewayStack.addDependency(backend.accountDeletionHandler.stack);
apiGatewayStack.addDependency(backend.deviceStatusRoamingHandler.stack);
apiGatewayStack.addDependency(backend.scamSignalHandler.stack);
apiGatewayStack.addDependency(backend.locationServiceHandler.stack);
apiGatewayStack.addDependency(backend.carrierLookupHandler.stack);
apiGatewayStack.addDependency(backend.accountDeletionHandler.stack);
apiGatewayStack.addDependency(backend.deviceStatusRoamingHandler.stack);
apiGatewayStack.addDependency(backend.scamSignalHandler.stack);
apiGatewayStack.addDependency(backend.deviceLocationVerificationHandler.stack);

const { cfnResources } = backend.data.resources
cfnResources.amplifyDynamoDbTables["OpenGatewayTempEvents"].timeToLiveAttribute = {
  attributeName: "ttl",
  enabled: true,
};

const introspectionBranch = process.env.AWS_BRANCH?.toLowerCase();
const introspectionEnabledEnvs = introspectionBranch === undefined || introspectionBranch === 'dev';
if (!introspectionEnabledEnvs) {
  cfnResources.cfnGraphqlApi.introspectionConfig = 'DISABLED';
}

new OpenGatewayLogsConsumerStack(
  {
    branch: branchName,
    stack: backend.openGatewayLogsConsumerHandler.stack,
    openGatewayLogsConsumerHandler: backend.openGatewayLogsConsumerHandler.resources.lambda as lambda.Function,
    centralAlarmTopic: sharedResources.centralAlarmTopic,
    openGatewayLayer: sharedResources.openGatewayLayer,
    openGatewayLogsQueue: sharedResources.openGatewayLogsQueue
  }
);

new PhoneNumberAssociationStack(
  {
    branch: branchName,
    stack: backend.phoneNumberAssociationHandler.stack,
    phoneNumberAssociationConsumerHandler: backend.phoneNumberAssociationHandler.resources.lambda as lambda.Function,
    centralAlarmTopic: sharedResources.centralAlarmTopic,
    openGatewayLayer: sharedResources.openGatewayLayer,
    authorizationCodeTransactionLayer: sharedResources.authorizationCodeTransactionLayer,
    openGatewayLogsQueue: sharedResources.openGatewayLogsQueue,
    authorizationCodeApiGatewayUrl: sharedResources.authorizationCodeApiGatewayUrl,

    openGatewayVivoClientId: sharedResources.openGatewayVivoClientId,
    openGatewayVivoClientSecret: sharedResources.openGatewayVivoClientSecret,
    openGatewayVivoBaseUrl: sharedResources.openGatewayVivoBaseUrl,

    openGatewayVivoProdClientId: sharedResources.openGatewayVivoProdClientId,
    openGatewayVivoProdClientSecret: sharedResources.openGatewayVivoProdClientSecret,
    openGatewayVivoProdBaseUrl: sharedResources.openGatewayVivoProdBaseUrl,
    openGatewayVivoProdApiUrl: sharedResources.openGatewayVivoProdApiUrl,

    mobileOpenGatewayOperationsDdb: sharedResources.mobileOpenGatewayOperationsDdb,
    authorizationCodeTransactionDdb: sharedResources.authorizationCodeTransactionDdb,
    phoneNumberAssociationQueue: sharedResources.phoneNumberAssociationQueue
  }
);

if (process.env.AWS_BRANCH?.toLowerCase() === 'staging' || process.env.AWS_BRANCH?.toLowerCase() === 'prod') {
  new AppSyncWafStack({
    stack: backend.data.stack,
    appSyncApiArn: backend.data.resources.graphqlApi.arn,
  });
}

const kmsKeyAliasArn = `arn:aws:kms:${backend.encryptUserCompleteRegistration.stack.region}:${backend.encryptUserCompleteRegistration.stack.account}:alias/kyc-mobile-match-data-key`;

backend.encryptUserCompleteRegistration.addEnvironment('KMS_KEY_ARN', kmsKeyAliasArn);
backend.encryptUserCompleteRegistration.addEnvironment('KMS_KEY_ID', kmsKeyAliasArn);
backend.encryptUserCompleteRegistration.addEnvironment('TABLE_NAME', backend.data.resources.tables['UserCompleteRegistration'].tableName);

backend.encryptUserCompleteRegistration.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: [
        'kms:GenerateDataKey', 'kms:DescribeKey',
        'kms:Create*', 'kms:Describe*', 'kms:Enable*', 'kms:List*', 'kms:Put*',
        'kms:Update*', 'kms:Revoke*', 'kms:Disable*', 'kms:Get*', 'kms:Delete*',
        'kms:ScheduleKeyDeletion', 'kms:CancelKeyDeletion', 'kms:Encrypt', 'kms:Decrypt'
    ],
    resources: [
      kmsKeyAliasArn,
      `arn:aws:kms:${backend.encryptUserCompleteRegistration.stack.region}:${backend.encryptUserCompleteRegistration.stack.account}:key/*`
    ]
  })
);

backend.encryptUserCompleteRegistration.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:Scan', 'dynamodb:Query', 'dynamodb:DeleteItem'],
    resources: [backend.data.resources.tables['UserCompleteRegistration'].tableArn]
  })
);

backend.addOutput({
  custom: {
    API: {
      webApi: {
        endpoint: apiGateway.apiGatewayWeb.url.replace(/\/$/, ''),
        region: apiGatewayStack.region,
        apiName: 'webApi'
      },
      authorizationCodeApi: {
        endpoint: sharedResources.authorizationCodeApiGatewayUrl.replace(/\/$/, ''),
        region: apiGatewayStack.region,
        apiName: 'authorizationCodeApi',
      },
      wsMobileApi: {
        endpoint: sharedResources.wsMobileApiUrl.replace(/\/$/, ''),
        region: apiGatewayStack.region,
        apiName: 'wsMobileApi'
      },
      mobileApi: {
        endpoint: sharedResources.mobileApiUrl.replace(/\/$/, ''),
        region: apiGatewayStack.region,
        apiName: 'mobileApi',
        mobileApiCognitoWsWebAppClientId: sharedResources.mobileApiCognitoWsWebAppClientId
      }
    },
  }
});