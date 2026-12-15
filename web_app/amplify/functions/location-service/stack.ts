import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as sns from "aws-cdk-lib/aws-sns";

interface LocationServiceProps {
  apiStack: cdk.Stack;
  branch: string
  locationServiceHandler: lambda.Function;
  centralAlarmTopic: sns.ITopic
  carrierLookupLayer: lambda.ILayerVersion
}

export class LocationServiceStack {
  constructor(props: LocationServiceProps) {
    const lambdaFunction = props.locationServiceHandler as lambda.Function;
    lambdaFunction.addLayers(props.carrierLookupLayer);

    lambdaFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['geo-places:Geocode'],
      resources: ['*']
    }));

    /*
    new cloudwatch.Alarm(props.apiStack, 'LocationServiceDurationAlarm', {
      alarmName: "open-gateway-location-service-duration",
      metric: lambdaFunction.metricDuration({
        statistic: 'p90',
        period: Duration.minutes(5),
      }),
      threshold: 5000,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Location service handler duration`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'LocationServiceErrorsAlarm', {
      alarmName: "open-gateway-location-service-errors",
      metric: lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 20,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Location service handler errors`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

    new cloudwatch.Alarm(props.apiStack, 'LocationServiceThrottlesAlarm', {
      alarmName: "open-gateway-location-service-throttles",
      metric: lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      alarmDescription: `${props.branch.toUpperCase()} - Location service handler Throttles`,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
    }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
    */
  }
}
