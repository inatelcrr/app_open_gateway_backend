import * as cdk from "aws-cdk-lib";
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as sns from "aws-cdk-lib/aws-sns";
import * as ssm from "aws-cdk-lib/aws-ssm";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';

interface AmplifySharedResourcesStackProps {
    stack: cdk.Stack;
}

export class AmplifySharedResourcesStack {
    readonly centralAlarmTopic: sns.ITopic
    readonly authorizationCodeTransactionLayer: lambda.ILayerVersion
    readonly openGatewayLayer: lambda.ILayerVersion
    readonly carrierLookupLayer: lambda.ILayerVersion
    readonly userPhoneInfoLayer: lambda.ILayerVersion
    readonly throttlingLayer: lambda.ILayerVersion
    readonly throttleEventsQueue: sqs.IQueue
    readonly throttleDdb: dynamodb.ITable
    readonly mobileOpenGatewayOperationsDdb: dynamodb.ITable
    readonly userInfoDdb: dynamodb.ITable
    readonly openGatewayLogsQueue: sqs.IQueue
    readonly authorizationCodeApiGatewayUrl: string
    readonly mobileApiUrl: string
    readonly wsMobileApiUrl: string
    readonly mobileApiCognitoWsWebAppClientId: string
    readonly openGatewayVivoClientId: string
    readonly openGatewayVivoClientSecret: string
    readonly openGatewayVivoBaseUrl: string
    readonly openGatewayVivoProdClientId: string
    readonly openGatewayVivoProdClientSecret: string
    readonly openGatewayVivoProdBaseUrl: string
    readonly openGatewayVivoProdApiUrl: string
    readonly authorizationCodeTransactionDdb: dynamodb.ITable
    readonly phoneNumberAssociationQueue: sqs.IQueue

    constructor(props: AmplifySharedResourcesStackProps) {
        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway/central-topic-alarm')
        this.centralAlarmTopic = sns.Topic.fromTopicArn(props.stack, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const authorizationCodeTransactionLayerArn = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-authorization-code/version-arn")
        this.authorizationCodeTransactionLayer = lambda.LayerVersion
            .fromLayerVersionArn(props.stack, "xGOGW1AuthorizationCodeTransactionLayerRef", authorizationCodeTransactionLayerArn)

        const openGatewayLayerArn = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-open-gateway/version-arn");
        this.openGatewayLayer = lambda.LayerVersion
            .fromLayerVersionArn(props.stack, "xGOGW1OpenGatewayLayerRef", openGatewayLayerArn);

        const carrierLookupLayerArn = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-carrier-lookup/version-arn");
        this.carrierLookupLayer = lambda.LayerVersion
            .fromLayerVersionArn(props.stack, "xGOGW1CarrierLookupLayerRef", carrierLookupLayerArn);

        const userPhoneInfoLayerArn = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-user-phone-info/version-arn");
        this.userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(props.stack, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerArn);

        const throttlingLayerArn = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-throttling/version-arn");
        this.throttlingLayer = lambda.LayerVersion
            .fromLayerVersionArn(props.stack, "xGOGW1ThrottlingLayerRef", throttlingLayerArn);

        this.throttleEventsQueue = sqs.Queue.fromQueueArn(props.stack, 'ThrottleEventsQueueRef', `arn:aws:sqs:${props.stack.region}:${props.stack.account}:throttle-events`);
        this.throttleDdb = dynamodb.Table.fromTableArn(props.stack, 'UserThrottle', `arn:aws:dynamodb:${props.stack.region}:${props.stack.account}:table/xGOGW1UserThrottle`);

        this.openGatewayLogsQueue = sqs.Queue.fromQueueArn(props.stack, 'OpenGatewayLogsRef', `arn:aws:sqs:${props.stack.region}:${props.stack.account}:open-gateway-logs`);
        this.authorizationCodeApiGatewayUrl = ssm.StringParameter
            .valueForStringParameter(props.stack, "/lambda/layers/xg-open-gateway/authorization-code-api-gateway-url")

        this.mobileApiUrl = ssm.StringParameter
            .valueForStringParameter(props.stack, "/xg-open-gateway/mobile-api/url")

        this.wsMobileApiUrl = ssm.StringParameter
            .valueForStringParameter(props.stack, "/xg-open-gateway/ws-mobile-api/url")

        this.mobileApiCognitoWsWebAppClientId = ssm.StringParameter
            .valueForStringParameter(props.stack, "/xg-open-gateway/mobile-api/cognito-ws-web-app-client-id")

        this.mobileOpenGatewayOperationsDdb = dynamodb.Table.fromTableArn(props.stack, 'MobileOpenGatewayOperationsDdb', `arn:aws:dynamodb:${props.stack.region}:${props.stack.account}:table/xGOGW1MobileOpenGatewayOperationsDdb2`);
        this.userInfoDdb = dynamodb.Table.fromTableArn(props.stack, 'UserInfoDdb', `arn:aws:dynamodb:${props.stack.region}:${props.stack.account}:table/xGOGW1UserInfoDdb`);

        this.openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo/client-id');
        this.openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo/client-secret');
        this.openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo/base-url');

        this.openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo-prod/client-id');
        this.openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo-prod/client-secret');
        this.openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo-prod/base-url');
        this.openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway-vivo-prod/api-url');

        this.authorizationCodeTransactionDdb = dynamodb.Table.fromTableArn(props.stack, 'xGOGW1AuthorizationCodeTransactionRef', `arn:aws:dynamodb:${props.stack.region}:${props.stack.account}:table/xGOGW1AuthorizationCodeTransactionDdb`);

        this.phoneNumberAssociationQueue = sqs.Queue.fromQueueArn(props.stack, 'xgOgw1PhoneNumberAssociationRef', `arn:aws:sqs:${props.stack.region}:${props.stack.account}:xgogw1-phone-number-association`);

    }
}