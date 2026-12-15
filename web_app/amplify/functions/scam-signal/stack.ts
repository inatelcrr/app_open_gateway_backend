import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface ScamSignalApiProps {
  apiStack: cdk.Stack;
  branch: string
  scamSignalHandler: lambda.Function;
  centralAlarmTopic: sns.ITopic
}

export class ScamSignalApiStack {
  constructor(props: ScamSignalApiProps) {
    const lambdaFunction = props.scamSignalHandler as lambda.Function;

    /*
    new cloudwatch.Alarm(props.apiStack, 'ScamSignalDurationAlarm', {
      alarmName: "open-gateway-scam-signal-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Scam signal handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'ScamSignalErrorsAlarm', {
      alarmName: "open-gateway-scam-signal-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Scam signal handler errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'ScamSignalThrottlesAlarm', {
      alarmName: "open-gateway-scam-signal-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Scam signal handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */
  }
}
