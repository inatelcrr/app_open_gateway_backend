import { Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as sns from "aws-cdk-lib/aws-sns";
import * as dynamob from "aws-cdk-lib/aws-dynamodb"

interface AmplifyDdbAlarmsStackProps extends cdk.StackProps {
    stack: cdk.Stack;
    branch: string
    centralAlarmTopic: sns.ITopic
    usersTable: dynamob.ITable
    usersAuthTable: dynamob.ITable
    associatedDevicesTable: dynamob.ITable
    operationsTable: dynamob.ITable
    openGatewayTempEventsTable: dynamob.ITable
    userCompleteRegistrationTable: dynamob.ITable
    
}

export class AmplifyDdbAlarmsStack {
    constructor(props: AmplifyDdbAlarmsStackProps) {
        /*
        this.createDdbAlarms(props, {
            table: props.usersTable,
            alarmId: "AmplifyUsersDdb",
            alarmName: "AmplifyUsersDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify Users`
        });

        this.createDdbAlarms(props, {
            table: props.usersAuthTable,
            alarmId: "AmplifyUsersAuthDdb",
            alarmName: "AmplifyUsersAuthDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify Users Auth`
        });

        this.createDdbAlarms(props, {
            table: props.associatedDevicesTable,
            alarmId: "AmplifyAssociatedDevicesDdb",
            alarmName: "AmplifyAssociatedDevicesDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify Associated Devices`
        });

        this.createDdbAlarms(props, {
            table: props.operationsTable,
            alarmId: "AmplifyOperationsDdb",
            alarmName: "AmplifyOperationsDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify Operations`
        });

        this.createDdbAlarms(props, {
            table: props.openGatewayTempEventsTable,
            alarmId: "AmplifyOpenGatewayTempEventsDdb",
            alarmName: "AmplifyOpenGatewayTempEventsDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify Open Gateway Temp Events`
        });

        this.createDdbAlarms(props, {
            table: props.userCompleteRegistrationTable,
            alarmId: "AmplifyUserCompleteRegistrationDdb",
            alarmName: "AmplifyUserCompleteRegistrationDdb",
            alarmDescription: `${props.branch.toUpperCase()} - Amplify User Complete Registration`
        });
        */
    }

    /*
    private createDdbAlarms(props: AmplifyDdbAlarmsStackProps, options: {
        table: dynamob.ITable,
        alarmId: string,
        alarmName: string,
        alarmDescription: string
    }) {
        new cloudwatch.Alarm(props.stack, `${options.alarmId}ConsumedRcuAlarm`, {
            alarmName: `${options.alarmName}-consumed-rcu`,
            metric: options.table.metricConsumedReadCapacityUnits({
                statistic: "Average",
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${options.alarmDescription} Consumed RCU`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.stack, `${options.alarmId}WcuAlarm`, {
            alarmName: `${options.alarmName}-consumed-wcu`,
            metric: options.table.metricConsumedWriteCapacityUnits({
                statistic: "Average",
                period: Duration.minutes(5),
            }),
            threshold: 30,
            evaluationPeriods: 1,
            alarmDescription: `${options.alarmDescription} Consumed WCU`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.stack, `${options.alarmId}ThrottledRequestsAlarm`, {
            alarmName: `${options.alarmName}-throttled-requests`,
            metric: options.table.metricThrottledRequestsForOperations({
                statistic: "Sum",
                period: Duration.minutes(5),
                operations: [dynamob.Operation.GET_ITEM, dynamob.Operation.PUT_ITEM, dynamob.Operation.QUERY, dynamob.Operation.UPDATE_ITEM, dynamob.Operation.DELETE_ITEM]
            }),
            threshold: 5,
            evaluationPeriods: 1,
            alarmDescription: `${options.alarmDescription} Throttled Requests`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    }
    */
}