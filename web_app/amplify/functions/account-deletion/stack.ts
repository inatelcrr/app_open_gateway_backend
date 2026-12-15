import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface AccountDeletionApiProps {
  apiStack: cdk.Stack;
  branch: string;
  accountDeletionHandler: lambda.IFunction;
  userPoolId: string;
  centralAlarmTopic: sns.ITopic
}

export class AccountDeletionApiStack {
  constructor(props: AccountDeletionApiProps) {
    const lambdaFunction = props.accountDeletionHandler as lambda.Function;

    lambdaFunction.addEnvironment('AMPLIFY_AUTH_USERPOOL_ID', props.userPoolId);

    lambdaFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'cognito-idp:AdminDeleteUser'
      ],
      resources: [`arn:aws:cognito-idp:${props.apiStack.region}:${props.apiStack.account}:userpool/${props.userPoolId}`]
    }));

    /*
    new cloudwatch.Alarm(props.apiStack, 'AccountDeletionDurationAlarm', {
      alarmName: "open-gateway-account-deletion-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Account deletion handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'AccountDeletionErrorsAlarm', {
      alarmName: "open-gateway-account-deletion-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Account deletion handler errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'AccountDeletionThrottlesAlarm', {
      alarmName: "open-gateway-account-deletion-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Account deletion handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */
  }
}