import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface CarrierLookupServiceProps {
  apiStack: cdk.Stack;
  branch: string
  carrierLookupServiceHandler: lambda.Function;
  centralAlarmTopic: sns.ITopic
  carrierLookupLayer: lambda.ILayerVersion
  throttlingLayer: lambda.ILayerVersion
  throttleEventsQueue: sqs.IQueue
  throttleDdb: dynamodb.ITable
}

export class CarrierLookupServiceStack {
  constructor(props: CarrierLookupServiceProps) {
    const lambdaFunction = props.carrierLookupServiceHandler as lambda.Function;
    lambdaFunction.addLayers(props.carrierLookupLayer, props.throttlingLayer);

    lambdaFunction.addEnvironment("USER_THROTTLE_TABLE_NAME", props.throttleDdb.tableName);
    lambdaFunction.addEnvironment("THROTTLE_EVENTS_QUEUE_URL", props.throttleEventsQueue.queueUrl);

    const pinpointPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        "sms-voice:CarrierLookup",
      ],
      resources: ["*"],
    });

    lambdaFunction.addToRolePolicy(pinpointPolicy);

    const throttleDdbPolicy = new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
      resources: [props.throttleDdb.tableArn]
    });

    lambdaFunction.addToRolePolicy(throttleDdbPolicy);

    props.throttleEventsQueue.grantSendMessages(lambdaFunction);

    /*
    new cloudwatch.Alarm(props.apiStack, 'CarrierLookupDurationAlarm', {
      alarmName: "open-gateway-carrier-lookup-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Carrier lookup handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'CarrierLookupErrorsAlarm', {
      alarmName: "open-gateway-carrier-lookup-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Carrier lookup handler errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'CarrierLookupThrottlesAlarm', {
      alarmName: "open-gateway-carrier-lookup-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Carrier lookup handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */
  }
}
