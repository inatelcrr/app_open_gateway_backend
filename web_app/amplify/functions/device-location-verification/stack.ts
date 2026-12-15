import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from "aws-cdk-lib/aws-iam";
import * as sqs from "aws-cdk-lib/aws-sqs";

interface DeviceLocationVerificationServiceProps {
    apiStack: cdk.Stack
    branch: string
    deviceLocationVerificationHandler: lambda.Function
    openGatewayLayer: lambda.ILayerVersion
    carrierLookupLayer: lambda.ILayerVersion
    authorizationCodeApiGatewayUrl: string
    openGatewayVivoClientId: string
    openGatewayVivoClientSecret: string
    openGatewayVivoBaseUrl: string
    openGatewayVivoProdApiUrl: string
    mobileOpenGatewayOperationsDdb: dynamodb.ITable

    openGatewayVivoProdClientId: string
    openGatewayVivoProdClientSecret: string
    openGatewayVivoProdBaseUrl: string

    openGatewayLogsQueue: sqs.IQueue
}

export class DeviceLocationVerificationStack {
    constructor (props: DeviceLocationVerificationServiceProps) {
        const lambdaFunction = props.deviceLocationVerificationHandler as lambda.Function;

        lambdaFunction.addLayers(props.openGatewayLayer);
        lambdaFunction.addLayers(props.carrierLookupLayer);

        lambdaFunction.addEnvironment('OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI', `${props.authorizationCodeApiGatewayUrl}authorizationcodecallback`);
        lambdaFunction.addEnvironment('MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME', props.mobileOpenGatewayOperationsDdb.tableName);
        lambdaFunction.addEnvironment('OPEN_GATEWAY_LOGS_QUEUE_URL', props.openGatewayLogsQueue.queueUrl);

        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_BASE_URL', props.openGatewayVivoBaseUrl);
        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_ID', props.openGatewayVivoClientId);
        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_SECRET', props.openGatewayVivoClientSecret);

        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_BASE_URL', props.openGatewayVivoProdBaseUrl)
        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_ID', props.openGatewayVivoProdClientId)
        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET', props.openGatewayVivoProdClientSecret)
        lambdaFunction.addEnvironment('OPEN_GATEWAY_VIVO_PROD_API_URL', props.openGatewayVivoProdApiUrl)

        props.openGatewayLogsQueue.grantSendMessages(props.deviceLocationVerificationHandler);
        props.mobileOpenGatewayOperationsDdb.grantWriteData(props.deviceLocationVerificationHandler);

        props.deviceLocationVerificationHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));
    }
}