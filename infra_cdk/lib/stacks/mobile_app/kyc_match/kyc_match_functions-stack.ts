import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamob from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as ssm from "aws-cdk-lib/aws-ssm";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as kms from "aws-cdk-lib/aws-kms";
import * as sns from "aws-cdk-lib/aws-sns";
import { Construct } from "constructs";

export interface KycMatchFunctionsStackProps extends StackProps {
    branch: string;
    authorizationCodeTransactionDdb: dynamob.TableV2;
    kycMatchDdb: dynamob.TableV2;
    openGatewayAuthorizationRedirectUri: string;
    openGatewayLogsQueue: sqs.Queue;
    mobileOpenGatewayOperations: dynamob.TableV2;
    throttleDdb: dynamob.TableV2;
    throttleEventsQueue: sqs.Queue;
    targetAmplifyAppId: string;
}

export class KycMatchFunctionsStack extends Stack {
    readonly kycMatchHandler: lambdaNodeJS.NodejsFunction;
    readonly kmsKey: kms.Key;

    constructor(scope: Construct, id: string, props: KycMatchFunctionsStackProps) {
        super(scope, id, props);

        this.kmsKey = new kms.Key(this, 'KycMobileMatchKmsKey', {
            enableKeyRotation: true,
            alias: 'alias/kyc-mobile-match-data-key',
            description: 'KMS key for encrypting sensitive data',
            removalPolicy: RemovalPolicy.DESTROY,
            policy: new iam.PolicyDocument({
                statements: [
                    new iam.PolicyStatement({
                        sid: 'Allow Administration',
                        effect: iam.Effect.ALLOW,
                        principals: [new iam.AccountRootPrincipal()],
                        actions: [
                            'kms:Create*', 'kms:Describe*', 'kms:Enable*', 'kms:List*', 'kms:Put*',
                            'kms:Update*', 'kms:Revoke*', 'kms:Disable*', 'kms:Get*', 'kms:Delete*',
                            'kms:ScheduleKeyDeletion', 'kms:CancelKeyDeletion', 'kms:Encrypt', 'kms:Decrypt'
                        ],
                        resources: ['*'],
                    })
                ]
            }),
        });

        const authorizationCodeTransactionLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-authorization-code/version-arn")
        const authorizationCodeTransactionLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1AuthorizationCodeTransactionLayerRef", authorizationCodeTransactionLayerArn)

        const openGatewayLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-open-gateway/version-arn")
        const openGatewayLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1OpenGatewayLayerRef", openGatewayLayerArn)

        const throttlingLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-throttling/version-arn")
        const throttlingLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1ThrottlingLayerRef", throttlingLayerArn)

        const userPhoneInfoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-user-phone-info/version-arn")
        const userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerArn)

        this.kycMatchHandler = this.createKycMatchHandler(props, authorizationCodeTransactionLayer, openGatewayLayer, throttlingLayer, userPhoneInfoLayer)
    }

    private createKycMatchHandler(props: KycMatchFunctionsStackProps, authorizationCodeTransactionLayer: lambda.ILayerVersion, openGatewayLayer: lambda.ILayerVersion, throttlingLayer: lambda.ILayerVersion, userPhoneInfoLayer: lambda.ILayerVersion): lambdaNodeJS.NodejsFunction {
        const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
        const openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-secret')
        const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

        const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
        const openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-secret')
        const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
        const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')      
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')      

        const kycMatchHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1KycMatchHandler', {
            functionName: 'xGOGW1KycMatchHandler',
            entry: 'mobile_app/lambda/kyc_match/kycMatchHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'opengatewaylayer', 'throttlinglayer', 'userphoneinfolayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(29),
            environment: {
                KYC_MATCH_TABLE_NAME: props.kycMatchDdb.tableName,
                KMS_KEY_ID: this.kmsKey.keyArn,
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,
                BRANCH: props.branch,
                TARGET_AMPLIFY_APP_ID: props.targetAmplifyAppId,

                USER_PHONE_INFO_TABLE_NAME: 'xGOGW1UserInfoDdb',

                OPEN_GATEWAY_VIVO_CLIENT_ID: openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: openGatewayVivoBaseUrl,

                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: openGatewayVivoProdApiUrl,

                OPEN_GATEWAY_PROD_PHONE_NUMBERS: openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: openGatewaySandboxPhoneNumbers,

                OPEN_GATEWAY_LOGS_QUEUE_URL: props.openGatewayLogsQueue.queueUrl,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: props.mobileOpenGatewayOperations.tableName,
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1KycMatchHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1KycMatchHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [openGatewayLayer, authorizationCodeTransactionLayer, throttlingLayer, userPhoneInfoLayer]
        });

        props.throttleEventsQueue.grantSendMessages(kycMatchHandler)

        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));

        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));
        
        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem'],
            resources: [props.kycMatchDdb.tableArn]
        }));

        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [props.mobileOpenGatewayOperations.tableArn]
        }));

        kycMatchHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        this.kmsKey.grantEncryptDecrypt(kycMatchHandler);

        props.openGatewayLogsQueue.grantSendMessages(kycMatchHandler)

        return kycMatchHandler        
    }
}