import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import * as iam from "aws-cdk-lib/aws-iam"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import * as sns from "aws-cdk-lib/aws-sns";
import { Construct } from "constructs";

export interface SignupTriggerFunctionsStackProps extends StackProps {
    branch: string;
    authorizationCodeTransactionDdb: dynamob.TableV2,
    userPhoneInfoDdb: dynamob.TableV2
    openGatewayLogsQueue: sqs.Queue
    openGatewayAuthorizationRedirectUri: string
    mobileOpenGatewayOperations: dynamob.TableV2
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
}

export class SignupTriggerFunctionsStack extends Stack {
    readonly preSignUpAlias: lambda.Alias
    readonly preSignUpHandler: lambdaNodeJS.NodejsFunction
    readonly postConfirmationAlias: lambda.Alias

    constructor(scope: Construct, id: string, props: SignupTriggerFunctionsStackProps) {
        super(scope, id, props);

        const authorizationCodeTransactionLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-authorization-code/version-arn")
        const authorizationCodeTransactionLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1AuthorizationCodeTransactionLayerRef", authorizationCodeTransactionLayerArn)

        const openGatewayLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-open-gateway/version-arn")
        const openGatewayLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1OpenGatewayLayerRef", openGatewayLayerArn)

        const userPhoneInfoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-user-phone-info/version-arn")
        const userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerArn)

        const throttlingLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-throttling/version-arn")
        const throttlingLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1ThrottlingLayerRef", throttlingLayerArn)

        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
        const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const { preSignUpAlias, preSignUpHandler } = this.createPreSignUpHandler(props, openGatewayLayer, authorizationCodeTransactionLayer, throttlingLayer, centralAlarmTopic);
        this.preSignUpAlias = preSignUpAlias;
        this.preSignUpHandler = preSignUpHandler;

        this.postConfirmationAlias = this.createPostConfirmationHandler(props, userPhoneInfoLayer, centralAlarmTopic);
    }

    private createPreSignUpHandler(props: SignupTriggerFunctionsStackProps, openGatewayLayer: lambda.ILayerVersion, authorizationCodeTransactionLayer: lambda.ILayerVersion, throttlingLayer: lambda.ILayerVersion, centralAlarmTopic: sns.ITopic): {
        preSignUpAlias: lambda.Alias,
        preSignUpHandler: lambdaNodeJS.NodejsFunction
    } {
        const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
        const openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-secret')
        const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

        const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
        const openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-secret')
        const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
        const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')

        const preSignUpHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1PreSignUpHandler', {
            functionName: 'xGOGW1PreSignUpHandler',
            entry: 'mobile_app/lambda/cognito/preSignUpHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'opengatewaylayer', 'throttlinglayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
                OPEN_GATEWAY_LOGS_QUEUE_URL: props.openGatewayLogsQueue.queueUrl,

                OPEN_GATEWAY_VIVO_CLIENT_ID: openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: openGatewayVivoBaseUrl,

                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: openGatewayVivoProdApiUrl,

                OPEN_GATEWAY_PROD_PHONE_NUMBERS: openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: openGatewaySandboxPhoneNumbers,

                CDS_CONNECTION_CONTROL_TABLE_NAME: 'xGOGW1CDSConnectionControlDdb',
                
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: props.mobileOpenGatewayOperations.tableName,
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1PreSignUpHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1PreSignUpHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [authorizationCodeTransactionLayer, openGatewayLayer, throttlingLayer]
        });

        props.openGatewayLogsQueue.grantSendMessages(preSignUpHandler)

        props.throttleEventsQueue.grantSendMessages(preSignUpHandler)

        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem'],
            resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1CDSConnectionControlDdb`]
        }));
        
        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));

        preSignUpHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin-api/url`]
            })
        );

        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        const preSignUpHandlerAlias = preSignUpHandler.addAlias('xGOGW1PreSignUp-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const preSignUpTarget = preSignUpHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        preSignUpTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1PreSignUpHandlerAliasAutoScalingPolicy"
        });
        */

        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [props.mobileOpenGatewayOperations.tableArn]
        }));

        preSignUpHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        return {
            preSignUpAlias: preSignUpHandlerAlias,
            preSignUpHandler: preSignUpHandler
        }
    }

    private createPostConfirmationHandler(props: SignupTriggerFunctionsStackProps, userPhoneInfoLayer: lambda.ILayerVersion, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const carrierLookupLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-carrier-lookup/version-arn");
        const carrierLookupLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1CarrierLookupLayerRef", carrierLookupLayerArn);

        const postConfirmationHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1PostConfirmationHandler', {
            functionName: 'xGOGW1PostConfirmationHandler',
            entry: 'mobile_app/lambda/cognito/postConfirmationHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'userphoneinfolayer', 'carrierlookuplayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                USER_PHONE_INFO_TABLE_NAME: props.userPhoneInfoDdb.tableName,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1PostConfirmationHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1PostConfirmationHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [userPhoneInfoLayer, carrierLookupLayer]
        });

        postConfirmationHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        postConfirmationHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));

        const postConfirmationHandlerAlias = postConfirmationHandler.addAlias('xGOGW1PostConfirmation-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const postConfirmationTarget = postConfirmationHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        postConfirmationTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1PostConfirmationHandlerAliasAutoScalingPolicy"
        });
        */

        return postConfirmationHandlerAlias
    }
}