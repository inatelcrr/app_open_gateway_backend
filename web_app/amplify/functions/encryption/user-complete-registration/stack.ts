import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface UserCompleteRegistrationStackProps {
    apiStack: cdk.Stack;
    branch: string
    handler: lambda.IFunction;
    centralAlarmTopic: sns.ITopic
}

export class UserCompleteRegistrationStack {
    constructor(props: UserCompleteRegistrationStackProps) {
        const lambdaFunction = props.handler as lambda.Function;

        /*
        new cloudwatch.Alarm(props.apiStack, 'UserCompleteRegistrationDurationAlarm', {
            alarmName: "open-gateway-user-complete-registration-duration",
            metric: lambdaFunction.metricDuration({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 5000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - User complete registration handler duration`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.apiStack, 'UserCompleteRegistrationErrorsAlarm', {
            alarmName: "open-gateway-user-complete-registration-errors",
            metric: lambdaFunction.metricErrors({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 20,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - User complete registration handler errors`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.apiStack, 'UserCompleteRegistrationThrottlesAlarm', {
            alarmName: "open-gateway-user-complete-registration-throttles",
            metric: lambdaFunction.metricThrottles({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - User complete registration handler Throttles`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
        */
    }
}