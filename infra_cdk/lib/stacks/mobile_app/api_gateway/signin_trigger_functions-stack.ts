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

export interface SigninTriggerFunctionsStackProps extends StackProps {
    branch: string;
    targetAmplifyAppId: string;
    authorizationCodeTransactionDdb: dynamob.TableV2,
    userPhoneInfoDdb: dynamob.TableV2
    openGatewayLogsQueue: sqs.Queue
    openGatewayAuthorizationRedirectUri: string
    mobileOpenGatewayOperations: dynamob.TableV2
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
}

export class SigninTriggerFunctionsStack extends Stack {
    readonly verifyAuthChallengeResponseAlias: lambda.Alias
    readonly verifyAuthChallengeResponseHandler: lambdaNodeJS.NodejsFunction
    readonly createAuthChallengeAlias: lambda.Alias
    readonly defineAuthChallengeAlias: lambda.Alias
    readonly preAuthenticationAlias: lambda.Alias
    readonly postAuthenticationAlias: lambda.Alias
    readonly preTokenGenerationAlias: lambda.Alias
    readonly demoWSAccessTicketAlias: lambda.Alias
    readonly demoWSAccessTicketHandler: lambdaNodeJS.NodejsFunction

    constructor(scope: Construct, id: string, props: SigninTriggerFunctionsStackProps) {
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

        const openGatewayDemoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-open-gateway-demo/version-arn")
        const openGatewayDemoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1OpenGatewayDemoLayerRef", openGatewayDemoLayerArn)

        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
        const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const { verifyAuthChallengeResponseAlias, verifyAuthChallengeResponseHandler } = this.createVerifyAuthChallengeResponseHandler(props, openGatewayLayer, authorizationCodeTransactionLayer, userPhoneInfoLayer, throttlingLayer, openGatewayDemoLayer, centralAlarmTopic);
        this.verifyAuthChallengeResponseAlias = verifyAuthChallengeResponseAlias
        this.verifyAuthChallengeResponseHandler = verifyAuthChallengeResponseHandler

        this.createAuthChallengeAlias = this.createCreateAuthChallengeHandler(props, centralAlarmTopic);
        this.defineAuthChallengeAlias = this.createDefineAuthChallengeHandler(props, centralAlarmTopic);
        this.preAuthenticationAlias = this.createPreAuthenticationHandler(props, userPhoneInfoLayer, centralAlarmTopic);
        this.postAuthenticationAlias = this.createPostAuthenticationHandler(props, centralAlarmTopic);
        this.preTokenGenerationAlias = this.createPreTokenGenerationHandler(props, authorizationCodeTransactionLayer, centralAlarmTopic);

        const { demoWSAccessTicketAlias, demoWSAccessTicketHandler } = this.createDemoWSAccessTicketHandler({
            openGatewayDemoLayer,
            userPhoneInfoLayer,
            props
        })
        this.demoWSAccessTicketAlias = demoWSAccessTicketAlias
        this.demoWSAccessTicketHandler = demoWSAccessTicketHandler
    }

    private createDemoWSAccessTicketHandler(options: {
        openGatewayDemoLayer: lambda.ILayerVersion,
        userPhoneInfoLayer: lambda.ILayerVersion
        props: SigninTriggerFunctionsStackProps
    }): {
        demoWSAccessTicketAlias: lambda.Alias,
        demoWSAccessTicketHandler: lambdaNodeJS.NodejsFunction
    } {
        const demoWSAccessTicketHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1DemoWSAccessTicketHandler', {
            functionName: 'xGOGW1DemoWSAccessTicketHandler',
            entry: 'mobile_app/lambda/demo/demoWSAccessTicketHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaydemolayer', 'userphoneinfolayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(29),
            environment: {
                BRANCH: options.props.branch,
                TARGET_AMPLIFY_APP_ID: options.props.targetAmplifyAppId, 
                USER_PHONE_INFO_TABLE_NAME: options.props.userPhoneInfoDdb.tableName,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                DEMO_CONTROL_TABLE_NAME: 'xGOGW1DemoControlDdb',
                DEMO_MARKETING_DDB_TABLE_NAME: 'xGOGW1DemoMarketingDdb',
                WS_TICKET_ENCRYPTION_KEY_PARAM_NAME: '/xg-open-gateway/ws-demo-ticket-encryption-key',
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1DemoWSAccessTicketHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1DemoWSAccessTicketHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayDemoLayer, options.userPhoneInfoLayer]
        });

        demoWSAccessTicketHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-demo-ticket-encryption-key`]
            })
        );

        demoWSAccessTicketHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [
                `arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1DemoControlDdb`,
            ]
        }));

        options.props.throttleEventsQueue.grantSendMessages(demoWSAccessTicketHandler)

        demoWSAccessTicketHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        demoWSAccessTicketHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [options.props.userPhoneInfoDdb.tableArn]
        }));

        const demoWSAccessTicketAlias = demoWSAccessTicketHandler.addAlias('xGOGW1DemoWSAccessTicket-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0
        });

        return {
            demoWSAccessTicketAlias,
            demoWSAccessTicketHandler
        }
    }

    private createVerifyAuthChallengeResponseHandler(props: SigninTriggerFunctionsStackProps, openGatewayLayer: lambda.ILayerVersion, authorizationCodeTransactionLayer: lambda.ILayerVersion, userPhoneInfoLayer: lambda.ILayerVersion, throttlingLayer: lambda.ILayerVersion, openGatewayDemoLayer: lambda.ILayerVersion, centralAlarmTopic: sns.ITopic): {
        verifyAuthChallengeResponseAlias: lambda.Alias
        verifyAuthChallengeResponseHandler: lambdaNodeJS.NodejsFunction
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

        const verifyAuthChallengeResponseHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1VerifyAuthChallengeResponseHandler', {
            functionName: 'xGOGW1VerifyAuthChallengeResponseHandler',
            entry: 'mobile_app/lambda/cognito/verifyAuthChallengeResponseHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'opengatewaylayer', 'userphoneinfolayer', 'throttlinglayer', 'opengatewaydemolayer'],
            },
            memorySize: 2048,
            timeout: Duration.seconds(30),
            environment: {
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
                USER_PHONE_INFO_TABLE_NAME: props.userPhoneInfoDdb.tableName,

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
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: props.mobileOpenGatewayOperations.tableName,

                DEMO_CONTROL_TABLE_NAME: 'xGOGW1DemoControlDdb',
                DEMO_MARKETING_DDB_TABLE_NAME: 'xGOGW1DemoMarketingDdb',

                CDS_CONNECTION_CONTROL_TABLE_NAME: 'xGOGW1CDSConnectionControlDdb',

                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1VerifyAuthChallengeResponseHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1VerifyAuthChallengeResponseHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [authorizationCodeTransactionLayer, openGatewayLayer, userPhoneInfoLayer, throttlingLayer, openGatewayDemoLayer]
        });

        props.openGatewayLogsQueue.grantSendMessages(verifyAuthChallengeResponseHandler)

        props.throttleEventsQueue.grantSendMessages(verifyAuthChallengeResponseHandler)

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem'],
            resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1CDSConnectionControlDdb`]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(
            new iam.PolicyStatement({
                effect: iam.Effect.ALLOW,
                actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem'],
                resources: [
                    `arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1DemoMarketingDdb`,
                ]
            })
        );

        verifyAuthChallengeResponseHandler.addToRolePolicy(
            new iam.PolicyStatement({
                actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
                resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/ws-cross-device-signin-api/url`]
            })
        );

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:DeleteItem', 'dynamodb:UpdateItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [
                `arn:aws:dynamodb:${this.region}:${this.account}:table/xGOGW1DemoControlDdb`,
            ]
        }));

        verifyAuthChallengeResponseHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [props.mobileOpenGatewayOperations.tableArn]
        }));

        const verifyAuthChallengeResponseAlias = verifyAuthChallengeResponseHandler.addAlias('xGOGW1VerifyChallenge-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0
        });

        /*
        const verifyChallengeTarget = verifyAuthChallengeResponseAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        verifyChallengeTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1ChallengeResponseHandlerAutoScalingPolicy"
        });
        */

        return {
            verifyAuthChallengeResponseAlias: verifyAuthChallengeResponseAlias,
            verifyAuthChallengeResponseHandler: verifyAuthChallengeResponseHandler
        }
    }

    private createCreateAuthChallengeHandler(props: SigninTriggerFunctionsStackProps, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const createAuthChallengeHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1CreateAuthChallengeHandler', {
            functionName: 'xGOGW1CreateAuthChallengeHandler',
            entry: 'mobile_app/lambda/cognito/createAuthChallengeHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1CreateAuthChallengeHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1CreateAuthChallengeHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
        });

        const createAuthChallengeHandlerAlias = createAuthChallengeHandler.addAlias('xGOGW1CreateChallenge-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const createChallengeTarget = createAuthChallengeHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        createChallengeTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1ChallengeHandlerAutoScalingPolicy"
        });
        */

        return createAuthChallengeHandlerAlias
    }

    private createDefineAuthChallengeHandler(props: SigninTriggerFunctionsStackProps, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const defineAuthChallengeHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1DefineAuthChallengeHandler', {
            functionName: 'xGOGW1DefineAuthChallengeHandler',
            entry: 'mobile_app/lambda/cognito/defineAuthChallengeHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1DefineAuthChallengeHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1DefineAuthChallengeHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
        });

        const defineAuthChallengeHandlerAlias = defineAuthChallengeHandler.addAlias('xGOGW1DefineChallenge-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const defineChallengeTarget = defineAuthChallengeHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        defineChallengeTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1ChallengeHandlerAutoScalingPolicy"
        });
        */

        return defineAuthChallengeHandlerAlias
    }

    private createPreAuthenticationHandler(props: SigninTriggerFunctionsStackProps, userPhoneInfoLayer: lambda.ILayerVersion, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const preAuthenticationHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1PreAuthenticationHandler', {
            functionName: 'xGOGW1PreAuthenticationHandler',
            entry: 'mobile_app/lambda/cognito/preAuthenticationHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'userphoneinfolayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                USER_PHONE_INFO_TABLE_NAME: props.userPhoneInfoDdb.tableName,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1PreAuthenticationHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1PreAuthenticationHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [userPhoneInfoLayer]
        });

        preAuthenticationHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        const preAuthenticationHandlerAlias = preAuthenticationHandler.addAlias('xGOGW1PreAuth-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const preAuthTarget = preAuthenticationHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        preAuthTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1PreAuthenticationHandlerAutoScalingPolicy"
        });
        */

        return preAuthenticationHandlerAlias
    }

    private createPostAuthenticationHandler(props: SigninTriggerFunctionsStackProps, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const postAuthenticationHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1PostAuthenticationHandler', {
            functionName: 'xGOGW1PostAuthenticationHandler',
            entry: 'mobile_app/lambda/cognito/postAuthenticationHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1PostAuthenticationHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1PostAuthenticationHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
        });

        const postAuthenticationHandlerAlias = postAuthenticationHandler.addAlias('xGOGW1PostAuth-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const postAuthTarget = postAuthenticationHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        postAuthTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1PostAuthenticationHandlerAutoScalingPolicy"
        });
        */

        return postAuthenticationHandlerAlias
    }

    private createPreTokenGenerationHandler(props: SigninTriggerFunctionsStackProps, authorizationCodeTransactionLayer: lambda.ILayerVersion, centralAlarmTopic: sns.ITopic): lambda.Alias {
        const preTokenGenerationHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1PreTokenGenerationHandler', {
            functionName: 'xGOGW1PreTokenGenerationHandler',
            entry: 'mobile_app/lambda/cognito/preTokenGenerationHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(30),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1PreTokenGenerationHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1PreTokenGenerationHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [authorizationCodeTransactionLayer]
        });

        preTokenGenerationHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        const preTokenGenerationHandlerAlias = preTokenGenerationHandler.addAlias('xGOGW1PreTokenGeneration-dev', {
            //provisionedConcurrentExecutions: (props.branch === "staging" || props.branch === "prod") ? 1 : 0,
        });

        /*
        const preTokenGenerationHandlerTarget = preTokenGenerationHandlerAlias.addAutoScaling({
            minCapacity: 1,
            maxCapacity: 5
        });
        preTokenGenerationHandlerTarget.scaleOnUtilization({
            utilizationTarget: 0.7,
            policyName: "xGOGW1PreTokenGenerationHandlerAutoScalingPolicy"
        });
        */

        return preTokenGenerationHandlerAlias
    }
}