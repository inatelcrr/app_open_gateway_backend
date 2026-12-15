import * as cdk from "aws-cdk-lib";
import { RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Bucket } from "aws-cdk-lib/aws-s3";
import * as path from "path";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface AssociateNumberApiProps {
  apiStack: cdk.Stack;
  branch: string
  centralAlarmTopic: sns.ITopic
  authorizationCodeTransactionLayer: lambda.ILayerVersion
  throttlingLayer: lambda.ILayerVersion
  throttleEventsQueue: sqs.IQueue
  throttleDdb: dynamodb.ITable
  authorizationCodeTransactionDdb: dynamodb.ITable
  authorizationCodeApiGatewayUrl: string

  openGatewayVivoClientId: string
  openGatewayVivoClientSecret: string
  openGatewayVivoBaseUrl: string
  openGatewayVivoProdApiUrl: string

  openGatewayVivoProdClientId: string
  openGatewayVivoProdClientSecret: string
  openGatewayVivoProdBaseUrl: string

  carrierLookupLayer: lambda.ILayerVersion
}

export class AssociateNumberApiStack {
  readonly associateNumberFunction: lambda.Function;
  readonly shortenerFunction: lambda.Function;
  readonly bucket: Bucket;

  constructor(props: AssociateNumberApiProps) {
    this.bucket = this.createS3Bucket(props.apiStack);
    this.associateNumberFunction = this.createAssociateNumberFunction(props, this.bucket);
    this.shortenerFunction = this.createShortenerFunction(props, this.bucket);

    this.associateNumberFunction.addLayers(props.throttlingLayer);

    this.associateNumberFunction.addEnvironment("USER_THROTTLE_TABLE_NAME", props.throttleDdb.tableName);
    this.associateNumberFunction.addEnvironment("THROTTLE_EVENTS_QUEUE_URL", props.throttleEventsQueue.queueUrl);

    const throttleDdbPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
      resources: [props.throttleDdb.tableArn]
    });

    this.associateNumberFunction.addToRolePolicy(throttleDdbPolicy);

    props.throttleEventsQueue.grantSendMessages(this.associateNumberFunction);
  }

  private createS3Bucket(stack: cdk.Stack): Bucket {
    return new Bucket(stack, "AssociateNumberBucket", {
      bucketName: `associate-number-storage-${stack.account}`,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      lifecycleRules: [{
        id: "DeleteProcessedFiles",
        prefix: "processed/",
        expiration: Duration.days(1)
      }]
    });
  }

  private createAssociateNumberFunction(props: AssociateNumberApiProps, bucket: Bucket): lambda.Function {
    const lambdaFunction = new lambdaNodejs.NodejsFunction(props.apiStack, "AssociateNumberFunction", {
      functionName: "authorization-code-transaction-for-qr-code",
      runtime: lambda.Runtime.NODEJS_22_X,
      entry: path.join(path.dirname(new URL(import.meta.url).pathname), 'handler.ts'),
      handler: "handler",
      tracing: lambda.Tracing.ACTIVE,
      layers: [props.authorizationCodeTransactionLayer, props.carrierLookupLayer],
      environment: {
        AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
        BUCKET_NAME: bucket.bucketName,
        OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${props.authorizationCodeApiGatewayUrl}authorizationcodecallback`,

        OPEN_GATEWAY_VIVO_CLIENT_ID: props.openGatewayVivoClientId,
        OPEN_GATEWAY_VIVO_CLIENT_SECRET: props.openGatewayVivoClientSecret,
        OPEN_GATEWAY_VIVO_BASE_URL: props.openGatewayVivoBaseUrl,

        OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: props.openGatewayVivoProdClientId,
        OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: props.openGatewayVivoProdClientSecret,
        OPEN_GATEWAY_VIVO_PROD_BASE_URL: props.openGatewayVivoProdBaseUrl,
        OPEN_GATEWAY_VIVO_PROD_API_URL: props.openGatewayVivoProdApiUrl,
      },
      bundling: {
        minify: true,
        sourceMap: false,
        externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'carrierlookuplayer'],
        forceDockerBundling: false,
      },
    });

    /*
    new cloudwatch.Alarm(props.apiStack, 'AssociateNumberFunctionDurationAlarm', {
      alarmName: "open-gateway-associate-number-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Associate number duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'AssociateNumberFunctionErrorsAlarm', {
      alarmName: "open-gateway-associate-number-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Associate number errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'AssociateNumberFunctionThrottlesAlarm', {
      alarmName: "open-gateway-associate-number-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Associate number throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */

    lambdaFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['sms-voice:CarrierLookup'],
      resources: ["*"]
    }));

    props.authorizationCodeTransactionDdb.grantReadWriteData(lambdaFunction);
    bucket.grantReadWrite(lambdaFunction);
    return lambdaFunction;
  }

  private createShortenerFunction(props: AssociateNumberApiProps, bucket: Bucket): lambdaNodejs.NodejsFunction {
    const shortenerFunction = new lambdaNodejs.NodejsFunction(props.apiStack, "UrlShortenerFunction", {
      functionName: "url-shortener",
      runtime: lambda.Runtime.NODEJS_22_X,
      entry: path.join(path.dirname(new URL(import.meta.url).pathname), 'shortener.ts'),
      handler: "handler",
      tracing: lambda.Tracing.ACTIVE,
      environment: {
        AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
        BUCKET_NAME: bucket.bucketName
      },
      bundling: {
        minify: true,
        sourceMap: false,
        externalModules: ['@aws-sdk/*', 'authorizationCodeTransactionLayer'],
        forceDockerBundling: false,
      },
      layers: [props.authorizationCodeTransactionLayer]
    });

    /*
    new cloudwatch.Alarm(props.apiStack, 'UrlShortenerFunctionDurationAlarm', {
      alarmName: "open-gateway-url-shortener-duration",
      metric: shortenerFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Url shortener duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'UrlShortenerFunctionErrorsAlarm', {
      alarmName: "open-gateway-url-shortener-errors",
      metric: shortenerFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Url shortener errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'UrlShortenerFunctionThrottlesAlarm', {
      alarmName: "open-gateway-url-shortener-throttles",
      metric: shortenerFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Url shortener throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */

    props.authorizationCodeTransactionDdb.grantReadData(shortenerFunction);
    bucket.grantRead(shortenerFunction);

    return shortenerFunction;
  }
}