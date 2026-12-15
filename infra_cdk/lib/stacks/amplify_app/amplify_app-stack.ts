import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as cr from "aws-cdk-lib/custom-resources";

interface AmplifyAppStackProps extends cdk.StackProps {
  branch: string;
  targetAccountId: string;
  targetRegion: string;
  targetAmplifyAppId: string;
}

export class AmplifyAppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AmplifyAppStackProps) {
    super(scope, id, props);

    const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
    const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

    new cloudwatch.Alarm(this, "xGOGW1Amplify5xxAlarm", {
      alarmName: "open-gateway-web-5xx",
      metric: new cloudwatch.Metric({
        namespace: "AWS/AmplifyHosting",
        metricName: "5xxErrors",
        dimensionsMap: {
          App: props.targetAmplifyAppId,
        },
        statistic: "Sum",
        period: cdk.Duration.minutes(5),
      }),
      threshold: 10,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      alarmDescription: `${props.branch.toUpperCase()} - Alert when 5xx errors exceed threshold`,
    }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));

    new cloudwatch.Alarm(this, "xGOGW1Amplify4xxAlarm", {
      alarmName: "open-gateway-web-4xx",
      metric: new cloudwatch.Metric({
        namespace: "AWS/AmplifyHosting",
        metricName: "4xxErrors",
        dimensionsMap: {
          App: props.targetAmplifyAppId,
        },
        statistic: "Sum",
        period: cdk.Duration.minutes(5),
      }),
      threshold: 50,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      alarmDescription: `${props.branch.toUpperCase()} - Alert when 4xx errors exceed threshold`,
    }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));

    new cloudwatch.Alarm(this, "xGOGW1AmplifyRequestCountAlarm", {
      alarmName: "open-gateway-web-requests",
      metric: new cloudwatch.Metric({
        namespace: "AWS/AmplifyHosting",
        metricName: "Requests",
        dimensionsMap: {
          App: props.targetAmplifyAppId,
        },
        statistic: "Sum",
        period: cdk.Duration.minutes(5),
      }),
      threshold: 10000,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      alarmDescription: `${props.branch.toUpperCase()} - Alert on unusual traffic spike`,
    }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));

    /*
    const ssrRole = new iam.Role(this, "xGAmplifySSRRole", {
      roleName: "xg-amplify-ssr-role",
      description: "Service role for Amplify SSR XG Mobile",
      assumedBy: new iam.ServicePrincipal("amplify.amazonaws.com"),
      inlinePolicies: {
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ["dynamodb:GetItem"],
              resources: [props.someDdbTable.tableArn],
            }),
          ],
        }),
      },
    });
    */

    const mobileUserPoolId = ssm.StringParameter.valueForStringParameter(this, `/amplify/shared/${props.targetAmplifyAppId}/mobileUserPoolId`)
    const mobileIdentityPoolId = ssm.StringParameter.valueForStringParameter(this, `/amplify/shared/${props.targetAmplifyAppId}/mobileIdentityPoolId`)
    const mobileUserPoolClientId = ssm.StringParameter.valueForStringParameter(this, `/amplify/shared/${props.targetAmplifyAppId}/mobileUserPoolClientId`)
    const authRoleArn = ssm.StringParameter.valueForStringParameter(this, `/amplify/shared/${props.targetAmplifyAppId}/authRoleArn`)
    const unauthRoleArn = ssm.StringParameter.valueForStringParameter(this, `/amplify/shared/${props.targetAmplifyAppId}/unauthRoleArn`)

    //Beside this, it is still necessary to point the Compute Role configuration to the created SSR service role.
    //At least the role is created using IaC and can be updated to have more AWS services access
    new cr.AwsCustomResource(this, "UpdateAmplifyComputeRole", {
      onUpdate: {
        service: "Amplify",
        action: "updateApp",
        parameters: {
          appId: props.targetAmplifyAppId,
          platform: "WEB_COMPUTE",
          environmentVariables: {
            // AMPLIFY_COMPUTE_ROLE_ARN: ssrRole.roleArn,
            AMPLIFY_DIFF_DEPLOY: false,
            AMPLIFY_MONOREPO_APP_ROOT: "web_app",
            MOBILE_USER_POOL_ID: mobileUserPoolId,
            MOBILE_IDENTITY_POOL_ID: mobileIdentityPoolId,
            MOBILE_AUTH_ROLE_ARN: authRoleArn,
            MOBILE_UNAUTH_ROLE_ARN: unauthRoleArn,
            MOBILE_USER_POOL_CLIENT_ID: mobileUserPoolClientId,

            NEXT_PUBLIC_ENV: props.branch,
            NEXT_PUBLIC_COGNITO_REGION: props.targetRegion,
            NEXT_PUBLIC_COGNITO_USER_POOL_ID: mobileUserPoolId,
            NEXT_PUBLIC_COGNITO_CLIENT_ID: mobileUserPoolClientId,

            //TODO: when PROD, add the web app domain
            NEXT_PUBLIC_APP_URL: `https://${props.branch}.${props.targetAmplifyAppId}.amplifyapp.com`
          },
        },
        physicalResourceId: cr.PhysicalResourceId.of(
          "amplify-compute-role-update"
        ),
      },
      policy: cr.AwsCustomResourcePolicy.fromSdkCalls({
        resources: [
          `arn:aws:amplify:${props.targetRegion}:${props.targetAccountId}:apps/${props.targetAmplifyAppId}`,
        ],
      }),
    });
  }
}