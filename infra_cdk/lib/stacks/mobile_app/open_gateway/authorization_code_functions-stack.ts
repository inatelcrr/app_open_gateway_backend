import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamodb from "aws-cdk-lib/aws-dynamodb"
import * as iam from "aws-cdk-lib/aws-iam"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import { randomBytes } from "crypto";
import { Construct } from "constructs";

export interface AuthorizationCodeFunctionStackProps extends StackProps {
    branch: string;
    targetAmplifyAppId: string;
    authorizationCodeTransactionDdb: dynamodb.TableV2,
    throttleDdb: dynamodb.TableV2
    throttleEventsQueue: sqs.Queue
}

export class AuthorizationCodeFunctionStack extends Stack {
    readonly authorizationCodeCallbackAlias: lambda.Alias
    readonly authorizationCodeCallbackHandler: lambdaNodeJS.NodejsFunction
    readonly authorizationCodeTransactionAlias: lambda.Alias
    readonly phoneNumberAssociationQueue: sqs.Queue
    readonly authorizationCodeTransactionCdsHandler: lambdaNodeJS.NodejsFunction
    readonly authorizationCodeTransactionCdsAlias: lambda.Alias
    readonly urlShortenerCdsAlias: lambda.Alias

    constructor(scope: Construct, id: string, props: AuthorizationCodeFunctionStackProps) {
        super(scope, id, props);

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

        const carrierLookupLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-carrier-lookup/version-arn");
        const carrierLookupLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1CarrierLookupLayerRef", carrierLookupLayerArn);

        const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
        const openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-secret')
        const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

        const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
        const openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-secret')
        const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
        const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')

        const stateEncryptionKey = new ssm.StringParameter(this, 'xGOGW1StateEncryptionKey', {
            parameterName: '/xg-open-gateway/state-encryption-key',
            stringValue: randomBytes(32).toString('base64'),
            tier: ssm.ParameterTier.STANDARD
        });

        this.createOpenGatewayParameterStore()

        this.phoneNumberAssociationQueue = this.createPhoneNumberAssociationQueue()

        const { authorizationCodeCallbackAlias, authorizationCodeCallbackHandler } = this.createAuthorizationCodeCallbackHandler(props, authorizationCodeTransactionLayer, this.phoneNumberAssociationQueue, throttlingLayer, stateEncryptionKey);
        this.authorizationCodeCallbackAlias = authorizationCodeCallbackAlias
        this.authorizationCodeCallbackHandler = authorizationCodeCallbackHandler

        this.authorizationCodeTransactionAlias = this.createAuthorizationCodeTransactionHandler({
            props: props,

            openGatewayLayer: openGatewayLayer,
            throttlingLayer: throttlingLayer,
            carrierLookupLayer: carrierLookupLayer,
            authorizationCodeTransactionLayer: authorizationCodeTransactionLayer,

            openGatewayProdPhoneNumbers: openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: openGatewayVivoClientId,
            openGatewayVivoClientSecret: openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: openGatewayVivoProdApiUrl,

            stateEncryptionKey
        });

        const { authorizationCodeTransactionCdsAlias, authorizationCodeTransactionCdsHandler } = this.createAuthorizationCdsHandler({
            props: props,

            openGatewayLayer: openGatewayLayer,
            throttlingLayer: throttlingLayer,
            carrierLookupLayer: carrierLookupLayer,
            authorizationCodeTransactionLayer: authorizationCodeTransactionLayer,

            openGatewayProdPhoneNumbers: openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: openGatewayVivoClientId,
            openGatewayVivoClientSecret: openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: openGatewayVivoProdApiUrl,

            stateEncryptionKey
        })
        this.authorizationCodeTransactionCdsHandler = authorizationCodeTransactionCdsHandler
        this.authorizationCodeTransactionCdsAlias = authorizationCodeTransactionCdsAlias

        const { urlShortenerCdsAlias } = this.createUrlShortenerCdsHandler({
            props: props,
            throttlingLayer: throttlingLayer,
            authorizationCodeTransactionLayer: authorizationCodeTransactionLayer,
        })
        this.urlShortenerCdsAlias = urlShortenerCdsAlias
    }

    private createPhoneNumberAssociationQueue(): sqs.Queue {
        const phoneNumberAssociationDlq = new sqs.Queue(this, "xGOGW1PhoneNumberAssociationDlq", {
            queueName: "xgogw1-phone-number-association-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        const openGatewayLogsQueue = new sqs.Queue(this, "xGOGW1PhoneNumberAssociationQueue", {
            queueName: "xgogw1-phone-number-association",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(7),
            removalPolicy: RemovalPolicy.DESTROY,
            deadLetterQueue: {
                queue: phoneNumberAssociationDlq,
                maxReceiveCount: 3,
            },
        });
        return openGatewayLogsQueue
    }

    private createOpenGatewayParameterStore() {
        const openGatewayVivoClientId = new ssm.StringParameter(this, 'xGOGW1OpenGatewayClientId', {
            description: 'xGOGW1 open gateway Vivo client id',
            parameterName: '/xg-open-gateway-vivo/client-id',
            stringValue: 'Initial parameter value',
        });

        const openGatewayVivoClientSecret = new ssm.StringParameter(this, 'xGOGW1OpenGatewayClientSecret', {
            description: 'xGOGW1 open gateway Vivo client secret',
            parameterName: '/xg-open-gateway-vivo/client-secret',
            stringValue: 'Initial parameter value',
        });

        const openGatewayVivoBaseUrl = new ssm.StringParameter(this, 'xGOGW1OpenGatewayBaseUrl', {
            description: 'xGOGW1 open gateway Vivo base URL',
            parameterName: '/xg-open-gateway-vivo/base-url',
            stringValue: 'Initial parameter value',
        });
    }

    private createAuthorizationCodeTransactionHandler(options: {
        props: AuthorizationCodeFunctionStackProps,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        openGatewayLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        carrierLookupLayer: lambda.ILayerVersion,

        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,

        stateEncryptionKey: ssm.StringParameter
    }): lambda.Alias {
        const authorizationCodeTransactionHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1AuthorizationCodeTransactionHandler', {
            functionName: 'xGOGW1AuthorizationCodeTransactionHandler',
            entry: 'mobile_app/lambda/authorization_code/authorizationCodeTransactionHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'carrierlookuplayer', 'opengatewaylayer', 'throttlinglayer'],
            },
            memorySize: 2048,
            timeout: Duration.seconds(29),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                BRANCH: options.props.branch,
                TARGET_ACCOUNT_ID: this.account,
                TARGET_AMPLIFY_APP_ID: options.props.targetAmplifyAppId,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,

                OPEN_GATEWAY_VIVO_CLIENT_ID: options.openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: options.openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: options.openGatewayVivoBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: options.openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: options.openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: options.openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: options.openGatewayVivoProdApiUrl,
                OPEN_GATEWAY_PROD_PHONE_NUMBERS: options.openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: options.openGatewaySandboxPhoneNumbers,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,

                STATE_ENCRYPTION_KEY_PARAM_NAME: options.stateEncryptionKey.parameterName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1AuthorizationCodeTransactionHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1AuthorizationCodeTransactionHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [options.authorizationCodeTransactionLayer, options.carrierLookupLayer, options.openGatewayLayer, options.throttlingLayer]
        });

        options.stateEncryptionKey.grantRead(authorizationCodeTransactionHandler);

        options.props.throttleEventsQueue.grantSendMessages(authorizationCodeTransactionHandler)
        authorizationCodeTransactionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        authorizationCodeTransactionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));

        authorizationCodeTransactionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));

        // mobile user pool id from SSM. Read-only; scoped to this account/region's user pools.
        authorizationCodeTransactionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cognito-idp:AdminGetUser'],
            resources: [`arn:aws:cognito-idp:${this.region}:${this.account}:userpool/*`]
        }));

        authorizationCodeTransactionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['ssm:GetParameter', 'ssm:GetParameters'],
            resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/mobile-api/mobileUserPoolId`]
        }));

        const authorizationCodeTransactionHandlerAlias = authorizationCodeTransactionHandler.addAlias('xGOGW1AuthTransaction-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const authTransactionTarget = authorizationCodeTransactionHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        authTransactionTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1AuthorizationCodeTransactionHandlerAutoScalingPolicy"
        });
        */

        return authorizationCodeTransactionHandlerAlias
    }

    private createAuthorizationCodeCallbackHandler(props: AuthorizationCodeFunctionStackProps, authorizationCodeTransactionLayer: lambda.ILayerVersion, phoneNumberAssociationQueue: sqs.Queue, throttlingLayer: lambda.ILayerVersion, stateEncryptionKey: ssm.StringParameter): {
        authorizationCodeCallbackAlias: lambda.Alias,
        authorizationCodeCallbackHandler: lambdaNodeJS.NodejsFunction
    } {
        const authorizationCodeCallbackHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1AuthorizationCodeCallbackHandler', {
            functionName: 'xGOGW1AuthorizationCodeCallbackHandler',
            entry: 'mobile_app/lambda/authorization_code/authorizationCodeCallbackHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'throttlinglayer'],
            },
            memorySize: 2048,
            timeout: Duration.seconds(29),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                BRANCH: props.branch,
                TARGET_ACCOUNT_ID: this.account,
                CDS_CONNECTION_CONTROL_TABLE_NAME: 'xGOGW1CDSConnectionControlDdb',

                TARGET_AMPLIFY_APP_ID: props.targetAmplifyAppId,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
                PHONE_NUMBER_ASSOCIATION_QUEUE_URL: phoneNumberAssociationQueue.queueUrl,
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,

                STATE_ENCRYPTION_KEY_PARAM_NAME: stateEncryptionKey.parameterName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1AuthorizationCodeCallbackHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1AuthorizationCodeCallbackHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [authorizationCodeTransactionLayer, throttlingLayer]
        });

        stateEncryptionKey.grantRead(authorizationCodeCallbackHandler);

        authorizationCodeCallbackHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem'],
            resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1CDSConnectionControlDdb`]
        }));

        authorizationCodeCallbackHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin-api/url`]
            })
        );

        props.throttleEventsQueue.grantSendMessages(authorizationCodeCallbackHandler)
        authorizationCodeCallbackHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        authorizationCodeCallbackHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));
        phoneNumberAssociationQueue.grantSendMessages(authorizationCodeCallbackHandler)

        const authorizationCodeCallbackAlias = authorizationCodeCallbackHandler.addAlias('xGOGW1AuthorizationCallback-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const authorizationCallbackTarget = authorizationCodeCallbackHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        authorizationCallbackTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1AuthorizationCodeCallbackHandlerAutoScalingPolicy"
        });
        */

        return {
            authorizationCodeCallbackAlias: authorizationCodeCallbackAlias,
            authorizationCodeCallbackHandler: authorizationCodeCallbackHandler
        }
    }

    private createAuthorizationCdsHandler(options: {
        props: AuthorizationCodeFunctionStackProps,

        openGatewayLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        carrierLookupLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,

        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,

        stateEncryptionKey: ssm.StringParameter
    }): {
        authorizationCodeTransactionCdsHandler: lambdaNodeJS.NodejsFunction
        authorizationCodeTransactionCdsAlias: lambda.Alias
    } {
        const jwtSecret = new ssm.StringParameter(this, 'xGOGW1WSCdsJWTSecret', {
            parameterName: '/xg-open-gateway/cds-jwt-secret',
            stringValue: randomBytes(64).toString('base64'),
            tier: ssm.ParameterTier.STANDARD
        });

        const authorizationCodeTransactionCdsHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1AuthorizationCodeTransactionForCrossDeviceSignInHandler', {
            functionName: 'xGOGW1AuthorizationCodeTransactionForCrossDeviceSignInHandler',
            entry: 'mobile_app/lambda/cross_device_signin/authorizationCodeTransactionHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'carrierlookuplayer', 'opengatewaylayer', 'throttlinglayer'],
            },
            memorySize: 2048,
            timeout: Duration.seconds(29),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                BRANCH: options.props.branch,
                TARGET_ACCOUNT_ID: this.account,
                TARGET_AMPLIFY_APP_ID: options.props.targetAmplifyAppId,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
                CDS_CONNECTION_CONTROL_TABLE_NAME: 'xGOGW1CDSConnectionControlDdb',

                OPEN_GATEWAY_VIVO_CLIENT_ID: options.openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: options.openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: options.openGatewayVivoBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: options.openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: options.openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: options.openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: options.openGatewayVivoProdApiUrl,
                OPEN_GATEWAY_PROD_PHONE_NUMBERS: options.openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: options.openGatewaySandboxPhoneNumbers,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,

                CROSS_DEVICE_SIGNIN_JWT_SECRET_PARAM_NAME: jwtSecret.parameterName,
                STATE_ENCRYPTION_KEY_PARAM_NAME: options.stateEncryptionKey.parameterName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1AuthorizationCodeTransactionForCrossDeviceSignInHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1AuthorizationCodeTransactionForCrossDeviceSignInHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.authorizationCodeTransactionLayer, options.carrierLookupLayer, options.openGatewayLayer, options.throttlingLayer]
        });

        options.stateEncryptionKey.grantRead(authorizationCodeTransactionCdsHandler);

        options.props.throttleEventsQueue.grantSendMessages(authorizationCodeTransactionCdsHandler)

        authorizationCodeTransactionCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem'],
            resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1CDSConnectionControlDdb`]
        }));

        authorizationCodeTransactionCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
            resources: [jwtSecret.parameterArn]
        }));

        authorizationCodeTransactionCdsHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin/bucket-name`]
            })
        );
        authorizationCodeTransactionCdsHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/mobile-api/mobileUserPoolId`]
            })
        );
        authorizationCodeTransactionCdsHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/mobile-api/mobileUserPoolClientId`]
            })
        );
        authorizationCodeTransactionCdsHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin-api/url`]
            })
        );

        authorizationCodeTransactionCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        authorizationCodeTransactionCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem', 'dynamodb:Query', 'dynamodb:PutItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));

        authorizationCodeTransactionCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));

        const authorizationCodeTransactionCdsAlias = authorizationCodeTransactionCdsHandler.addAlias('xGOGW1AuthTransactionCdsAlias', {
            //     //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        return {
            authorizationCodeTransactionCdsHandler: authorizationCodeTransactionCdsHandler,
            authorizationCodeTransactionCdsAlias: authorizationCodeTransactionCdsAlias
        }
    }

    private createUrlShortenerCdsHandler(options: {
        props: AuthorizationCodeFunctionStackProps,

        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
    }): {
        urlShortenerCdsAlias: lambda.Alias
    } {
        const shortenerCdsHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1UrlShortenerForCrossDeviceSignInHandler", {
            functionName: "xGOGW1UrlShortenerForCrossDeviceSignInHandler",
            entry: 'mobile_app/lambda/cross_device_signin/urlShortenerHandler.ts',
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer'],
            },
            memorySize: 2048,
            timeout: Duration.seconds(29),
            environment: {
                BRANCH: options.props.branch,
                TARGET_ACCOUNT_ID: this.account,
                TARGET_AMPLIFY_APP_ID: options.props.targetAmplifyAppId,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1UrlShortenerForCrossDeviceSignInHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1UrlShortenerForCrossDeviceSignInHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.authorizationCodeTransactionLayer]
        });
        shortenerCdsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));

        shortenerCdsHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin/bucket-name`]
            })
        );

        const urlShortenerCdsAlias = shortenerCdsHandler.addAlias('xGOGW1UrlShortenerForCrossDeviceSignInAlias', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        return {
            urlShortenerCdsAlias: urlShortenerCdsAlias
        }
    }
}