import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from "aws-cdk-lib/aws-iam";
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as ssm from "aws-cdk-lib/aws-ssm";

interface KYCMatchApiProps {
  apiStack: cdk.Stack;
  branch: string
  kycMatcherHandler: lambda.IFunction;
  centralAlarmTopic: sns.ITopic
  openGatewayLayer: lambda.ILayerVersion
  carrierLookupLayer: lambda.ILayerVersion
  userPhoneInfoLayer: lambda.ILayerVersion
  throttlingLayer: lambda.ILayerVersion
  throttleEventsQueue: sqs.IQueue
  throttleDdb: dynamodb.ITable
  mobileOpenGatewayOperationsDdb: dynamodb.ITable
  userInfoDdb: dynamodb.ITable
  openGatewayLogsQueue: sqs.IQueue
  authorizationCodeApiGatewayUrl: string

  openGatewayVivoClientId: string
  openGatewayVivoClientSecret: string
  openGatewayVivoBaseUrl: string
  openGatewayVivoProdApiUrl: string

  openGatewayVivoProdClientId: string
  openGatewayVivoProdClientSecret: string
  openGatewayVivoProdBaseUrl: string
}

export class KYCMatchApiStack {
  constructor(props: KYCMatchApiProps) {

    const lambdaFunction = props.kycMatcherHandler as lambda.Function;

    lambdaFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['sms-voice:CarrierLookup'],
      resources: ["*"]
    }));

    const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(props.apiStack, '/xg-open-gateway/prod-phone-numbers')
    const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(props.apiStack, '/xg-open-gateway/sandbox-phone-numbers')

    lambdaFunction.addLayers(props.openGatewayLayer);
    lambdaFunction.addLayers(props.carrierLookupLayer);
    lambdaFunction.addLayers(props.throttlingLayer);
    lambdaFunction.addLayers(props.userPhoneInfoLayer);

    lambdaFunction.addEnvironment('OPEN_GATEWAY_LOGS_QUEUE_URL', props.openGatewayLogsQueue.queueUrl);
    lambdaFunction.addEnvironment('OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI', `${props.authorizationCodeApiGatewayUrl}authorizationcodecallback`);
    lambdaFunction.addEnvironment('MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME', props.mobileOpenGatewayOperationsDdb.tableName);
    lambdaFunction.addEnvironment('USER_INFO_TABLE_NAME', props.userInfoDdb.tableName);

    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_BASE_URL', props.openGatewayVivoBaseUrl);
    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_ID', props.openGatewayVivoClientId);
    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_SECRET', props.openGatewayVivoClientSecret);

    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_BASE_URL', props.openGatewayVivoProdBaseUrl)
    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_ID', props.openGatewayVivoProdClientId)
    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET', props.openGatewayVivoProdClientSecret)
    lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_API_URL', props.openGatewayVivoProdApiUrl)

    lambdaFunction.addEnvironment("USER_THROTTLE_TABLE_NAME", props.throttleDdb.tableName);
    lambdaFunction.addEnvironment("THROTTLE_EVENTS_QUEUE_URL", props.throttleEventsQueue.queueUrl);
    lambdaFunction.addEnvironment('OPEN_GATEWAY_PROD_PHONE_NUMBERS', openGatewayProdPhoneNumbers)
    lambdaFunction.addEnvironment('OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS', openGatewaySandboxPhoneNumbers)

    props.openGatewayLogsQueue.grantSendMessages(props.kycMatcherHandler);
    props.mobileOpenGatewayOperationsDdb.grantWriteData(props.kycMatcherHandler);
    props.userInfoDdb.grantReadData(props.kycMatcherHandler);

    props.kycMatcherHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
      resources: [
        `arn:aws:firehose:${props.apiStack.region}:${props.apiStack.account}:deliverystream/open-gateway-analytics-delivery`,
      ]
    }));
    props.openGatewayLogsQueue.grantSendMessages(props.kycMatcherHandler);
    props.mobileOpenGatewayOperationsDdb.grantWriteData(props.kycMatcherHandler);

    const throttleDdbPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
      resources: [props.throttleDdb.tableArn]
    });

    lambdaFunction.addToRolePolicy(throttleDdbPolicy);

    props.throttleEventsQueue.grantSendMessages(lambdaFunction);

    props.kycMatcherHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['cloudwatch:PutMetricData'],
      resources: ['*']
    }));

    /*
    new cloudwatch.Alarm(props.apiStack, 'KycMatcherDurationAlarm', {
      alarmName: "open-gateway-kyc-matcher-handler-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Kyc matcher handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));

    new cloudwatch.Alarm(props.apiStack, 'KycMatcherErrorsAlarm', {
      alarmName: "open-gateway-kyc-matcher-handler-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Kyc matcher handler errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));

    new cloudwatch.Alarm(props.apiStack, 'KycMatcherThrottlesAlarm', {
      alarmName: "open-gateway-kyc-matcher-handler-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Kyc matcher handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));
    */
  }
}