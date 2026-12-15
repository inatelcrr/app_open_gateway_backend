import { Stack, Duration } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as sqs from "aws-cdk-lib/aws-sqs"
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as iam from "aws-cdk-lib/aws-iam";

export interface OpenGatewayLogsConsumerStackProps {
  stack: Stack
  branch: string
  openGatewayLogsConsumerHandler: lambda.Function;
  centralAlarmTopic: sns.ITopic
  openGatewayLayer: lambda.ILayerVersion
  openGatewayLogsQueue: sqs.IQueue
}

export class OpenGatewayLogsConsumerStack {
  constructor(props: OpenGatewayLogsConsumerStackProps) {
    props.openGatewayLogsConsumerHandler.addLayers(props.openGatewayLayer)
    const eventSource = new SqsEventSource(props.openGatewayLogsQueue, {
      batchSize: 1,
      maxConcurrency: 2,
      enabled: true,
    });
    props.openGatewayLogsConsumerHandler.addEventSource(eventSource)

    props.openGatewayLogsQueue.grantConsumeMessages(props.openGatewayLogsConsumerHandler);

    props.openGatewayLogsConsumerHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['cloudwatch:PutMetricData'],
      resources: ['*']
    }));

    /*
    new cloudwatch.Alarm(props.stack, 'OpenGatewayLogsConsumerDurationAlarm', {
      alarmName: "open-gateway-logs-consumer-duration",
      metric: props.openGatewayLogsConsumerHandler.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Open gateway logs consumer handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.stack, 'OpenGatewayLogsConsumerErrorsAlarm', {
      alarmName: "open-gateway-logs-consumer-errors",
      metric: props.openGatewayLogsConsumerHandler.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Open gateway logs consumer handler error`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.stack, 'OpenGatewayLogsConsumerThrottlesAlarm', {
      alarmName: "open-gateway-logs-consumer-throttles",
      metric: props.openGatewayLogsConsumerHandler.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Open gateway logs consumer handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */
  }
}