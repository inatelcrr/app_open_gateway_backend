import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as cw from "aws-cdk-lib/aws-cloudwatch";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as sns from "aws-cdk-lib/aws-sns";
import * as ssm from "aws-cdk-lib/aws-ssm"

interface AlarmsStackProps extends cdk.StackProps {
  branch: string
}

export class AlarmsStack extends cdk.Stack {
  readonly centralAlarmTopic: sns.ITopic

  constructor(scope: Construct, id: string, props: AlarmsStackProps) {
    super(scope, id, props);

    const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
    this.centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

    this.createOpenGatewayCostAlarm(props)

    this.createUserBlockedAlarm(props)

    this.createCrossDeviceSigninRejectedAlarm(props)
  }

  private createOpenGatewayCostAlarm(props: AlarmsStackProps) {
    const costThreshold = (props.branch.toLocaleLowerCase() === "staging" || props.branch.toLocaleLowerCase() === "prod") ? 50.0 : 10.0
    const periodMinutes = 2

    const costMetric = new cw.Metric({
      namespace: "OpenGateway",
      metricName: "TotalCost",
      dimensionsMap: {
        Service: 'xGOpenGateway',
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(periodMinutes),
    });

    new cw.Alarm(this, "xGOGW1OpenGatewayCostAlarm", {
      alarmName: "open-gateway-cost-threshold",
      metric: costMetric,
      threshold: costThreshold,
      evaluationPeriods: 1,
      comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: `${props.branch.toUpperCase()} - Alert when Open Gateway costs exceed ${costThreshold} in ${periodMinutes} minutes`,
      actionsEnabled: true,
      treatMissingData: cw.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(this.centralAlarmTopic));
  }

  private createUserBlockedAlarm(props: AlarmsStackProps) {
    const threshold = 3
    const periodMinutes = 2

    const userBlockedMetric = new cw.Metric({
      namespace: "OpenGateway",
      metricName: "UserBlocked",
      dimensionsMap: {
        Service: 'xGOpenGateway',
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(periodMinutes),
    });

    new cw.Alarm(this, "xGOGW1UserBlockedAlarm", {
      alarmName: "open-gateway-user-blocked-threshold",
      metric: userBlockedMetric,
      threshold: threshold,
      evaluationPeriods: 1,
      comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: `${props.branch.toUpperCase()} - Alert when ${threshold} users blocked in ${periodMinutes} minutes`,
      actionsEnabled: true,
      treatMissingData: cw.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(this.centralAlarmTopic));
  }

  private createCrossDeviceSigninRejectedAlarm(props: AlarmsStackProps) {
    const threshold = 3
    const periodMinutes = 2

    const userBlockedMetric = new cw.Metric({
      namespace: "OpenGateway",
      metricName: "CrossDeviceSigninRejected",
      dimensionsMap: {
        Service: 'xGOpenGateway',
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(periodMinutes),
    });

    new cw.Alarm(this, "xGOGW1CrossDeviceSigninRejectedAlarm", {
      alarmName: "open-gateway-cross-device-signin-rejected-threshold",
      metric: userBlockedMetric,
      threshold: threshold,
      evaluationPeriods: 1,
      comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: `${props.branch.toUpperCase()} - Alert when ${threshold} users were rejected by the cross device signin within ${periodMinutes} minutes`,
      actionsEnabled: true,
      treatMissingData: cw.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(this.centralAlarmTopic));
  }
}