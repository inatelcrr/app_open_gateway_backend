import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface DeviceStatusRoamingApiProps {
    apiStack: cdk.Stack;
    branch: string;
    deviceStatusRoamingHandler: lambda.IFunction;
    centralAlarmTopic: sns.ITopic
}

export class DeviceStatusRoamingApiStack {
    constructor(props: DeviceStatusRoamingApiProps) {
        const lambdaFunction = props.deviceStatusRoamingHandler as lambda.Function;

        /*
        new cloudwatch.Alarm(props.apiStack, 'DeviceStatusRoamingDurationAlarm', {
            alarmName: "open-gateway-device-status-roaming-duration",
            metric: lambdaFunction.metricDuration({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 5000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Device status roaming duration`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.apiStack, 'DeviceStatusRoamingErrorsAlarm', {
            alarmName: "open-gateway-device-status-roaming-errors",
            metric: lambdaFunction.metricErrors({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 20,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Device status roaming handler errors`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.apiStack, 'DeviceStatusRoamingThrottlesAlarm', {
            alarmName: "open-gateway-device-status-roaming-throttles",
            metric: lambdaFunction.metricThrottles({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Device status roaming handler Throttles`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));
        */
    }
}