import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2_integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as apigatewayv2_authorizers from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from "aws-cdk-lib/aws-logs"
import * as cognito from "aws-cdk-lib/aws-cognito"
import { Construct } from "constructs";
import * as iam from 'aws-cdk-lib/aws-iam'
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import * as dynamodb from "aws-cdk-lib/aws-dynamodb"
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources"
import { randomBytes } from "crypto";

export interface OpenDemosStackProps extends StackProps {
    branch: string;
    mobilePool: cognito.UserPool
    mobileWebClientId: string
    throttleDdb: dynamodb.TableV2
    throttleEventsQueue: sqs.Queue
    openGatewayLogsQueue: sqs.Queue
    mobileOpenGatewayOperations: dynamodb.TableV2
    openGatewayAuthorizationRedirectUri: string
    authorizationCodeTransactionDdb: dynamodb.TableV2,
}

export class OpenDemosStack extends Stack {
    private static readonly WS_WEB_CLIENT_NAME = 'xGOGW1WsWebClient';
    private static readonly DEMO_WS_API_GATEWAY_NAME = 'xGOGW1DemoWSApiGW';

    // Exposed for the dashboard (marketing analytics). The dashboard stacks live in a separate
    // stage and consume the table by name (dynamodb.TableV2.fromTableName), so this readonly
    // prop is a convention/clarity exposure only — the table definition, name and SSM param are
    // unchanged.
    public readonly demoMarketingDdb: dynamodb.TableV2;

    constructor(scope: Construct, id: string, props: OpenDemosStackProps) {
        super(scope, id, props);

        const carrierLookupLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-carrier-lookup/version-arn");
        const carrierLookupLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1CarrierLookupLayerRef", carrierLookupLayerArn);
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
        const authorizationCodeTransactionLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-authorization-code/version-arn")
        const authorizationCodeTransactionLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1AuthorizationCodeTransactionLayerRef", authorizationCodeTransactionLayerArn)
        const openGatewayDemoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-open-gateway-demo/version-arn")
        const openGatewayDemoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1OpenGatewayDemoLayerRef", openGatewayDemoLayerArn)

        const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
        const openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-secret')
        const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

        const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
        const openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-secret')
        const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
        const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')

        const demoControlDdb = this.createDemoControlDdb()

        const demoMarketingDdb = this.createDemoMarketingDdb()
        this.demoMarketingDdb = demoMarketingDdb

        const wsDemoTicketEncryptionKey = new ssm.StringParameter(this, 'xGOGW1WsDemoTicketEncryptionKey', {
            parameterName: '/xg-open-gateway/ws-demo-ticket-encryption-key',
            stringValue: randomBytes(32).toString('base64'),
            tier: ssm.ParameterTier.STANDARD
        });

        this.createDemoWebSocketApi({
            props: props,
            demoControlDdb: demoControlDdb,
            demoMarketingDdb: demoMarketingDdb,

            carrierLookupLayer: carrierLookupLayer,
            openGatewayLayer: openGatewayLayer,
            userPhoneInfoLayer: userPhoneInfoLayer,
            throttlingLayer: throttlingLayer,
            authorizationCodeTransactionLayer: authorizationCodeTransactionLayer,
            openGatewayDemoLayer: openGatewayDemoLayer,

            openGatewayProdPhoneNumbers: openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: openGatewayVivoClientId,
            openGatewayVivoClientSecret: openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: openGatewayVivoProdApiUrl,

            wsDemoTicketEncryptionKey: wsDemoTicketEncryptionKey
        })
    }

    private createDemoWebSocketApi(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        carrierLookupLayer: lambda.ILayerVersion,
        openGatewayLayer: lambda.ILayerVersion,
        userPhoneInfoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        openGatewayDemoLayer: lambda.ILayerVersion,

        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,

        wsDemoTicketEncryptionKey: ssm.StringParameter
    }) {
        const wsWebAppClient = options.props.mobilePool.addClient('ws-web-client', {
            userPoolClientName: OpenDemosStack.WS_WEB_CLIENT_NAME,
            authFlows: {
                userPassword: true,
                custom: true,
                adminUserPassword: true
            },
            generateSecret: false,
            // the residual window after GlobalSignOut (see mobile-web-client).
            accessTokenValidity: Duration.minutes(15),
            idTokenValidity: Duration.minutes(15),
            refreshTokenValidity: Duration.days(1),
            preventUserExistenceErrors: true,
        })

        new ssm.StringParameter(this, 'xGOGW1MobileCognitoWsWebAppClientId', {
            parameterName: '/xg-open-gateway/mobile-api/cognito-ws-web-app-client-id',
            stringValue: wsWebAppClient.userPoolClientId,
            description: 'Open Gateway Mobile Cognito WS Web App Client Id'
        });

        const connectionHandler = this.createConnectionHandler({
            props: options.props,
            wsWebAppClient: wsWebAppClient,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            openGatewayDemoLayer: options.openGatewayDemoLayer,
            userPhoneInfoLayer: options.userPhoneInfoLayer,
            throttlingLayer: options.throttlingLayer,
        })

        const authorizer = this.createAuthorizer({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            wsWebAppClient: wsWebAppClient,
            openGatewayDemoLayer: options.openGatewayDemoLayer,
            wsDemoTicketEncryptionKey: options.wsDemoTicketEncryptionKey
        })

        const webSocketApi = new apigatewayv2.WebSocketApi(this, OpenDemosStack.DEMO_WS_API_GATEWAY_NAME, {
            apiName: OpenDemosStack.DEMO_WS_API_GATEWAY_NAME,
            description: OpenDemosStack.DEMO_WS_API_GATEWAY_NAME,
            connectRouteOptions: {
                integration: new apigatewayv2_integrations.WebSocketLambdaIntegration('xGOGW1WSDemoConnectIntegration', connectionHandler),
                authorizer: authorizer,
            },
        });
        connectionHandler.addEnvironment('WS_API_ENDPOINT', `${webSocketApi.apiEndpoint}/${options.props.branch}`)
        webSocketApi.grantManageConnections(connectionHandler)

        const wsAccessLogGroup = new logs.LogGroup(this, 'xGOGW1WSDemoStageAccessLogGroup', {
            logGroupName: '/aws/apigateway/xGOGW1DemoWSApiGW',
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY,
        });

        const webSocketStage = new apigatewayv2.WebSocketStage(this, 'xGOGW1WSDemoStage', {
            webSocketApi: webSocketApi,
            stageName: options.props.branch,
            autoDeploy: true,
            accessLogSettings: {
                destination: new apigatewayv2.LogGroupLogDestination(wsAccessLogGroup),
                format: apigateway.AccessLogFormat.jsonWithStandardFields({
                    httpMethod: true,
                    caller: false,
                    ip: true,
                    protocol: true,
                    requestTime: true,
                    resourcePath: true,
                    responseLength: true,
                    status: true,
                    user: true
                })
            },
            throttle: {
                rateLimit: 500,
                burstLimit: 1000
            }
        });

        new ssm.StringParameter(this, 'xGOGW1WsMobileApiUrl', {
            parameterName: '/xg-open-gateway/ws-mobile-api/url',
            stringValue: `${webSocketApi.apiEndpoint}/${options.props.branch}`,
            description: 'Open Gateway WebSocket Mobile API URL'
        });

        connectionHandler.addEnvironment('WS_API_ENDPOINT', `${webSocketApi.apiEndpoint}/${options.props.branch}`)

        const pixTransferHandler = this.createPixTransferHandler({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            webSocketApi: webSocketApi,
            openGatewayLayer: options.openGatewayLayer,
            throttlingLayer: options.throttlingLayer,
            carrierLookupLayer: options.carrierLookupLayer,
            authorizationCodeTransactionLayer: options.authorizationCodeTransactionLayer,
            openGatewayDemoLayer: options.openGatewayDemoLayer,
            openGatewayProdPhoneNumbers: options.openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: options.openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: options.openGatewayVivoClientId,
            openGatewayVivoClientSecret: options.openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: options.openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: options.openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: options.openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: options.openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: options.openGatewayVivoProdApiUrl,
        })

        webSocketApi.addRoute('pixTransfer', {
            integration: new apigatewayv2_integrations.WebSocketLambdaIntegration('xGOGW1WSPixTransferIntegration', pixTransferHandler),
        })

        const demo1Handler = this.createDemo1Handler({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            webSocketApi: webSocketApi,
            wsWebAppClient: wsWebAppClient,
            openGatewayLayer: options.openGatewayLayer,
            throttlingLayer: options.throttlingLayer,
            carrierLookupLayer: options.carrierLookupLayer,
            authorizationCodeTransactionLayer: options.authorizationCodeTransactionLayer,
            openGatewayDemoLayer: options.openGatewayDemoLayer,

            openGatewayProdPhoneNumbers: options.openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: options.openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: options.openGatewayVivoClientId,
            openGatewayVivoClientSecret: options.openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: options.openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: options.openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: options.openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: options.openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: options.openGatewayVivoProdApiUrl,
        })

        webSocketApi.addRoute('demo1', {
            integration: new apigatewayv2_integrations.WebSocketLambdaIntegration("xGOGW1WSDemo1Integration", demo1Handler),
        })

        const unsubscribeHandler = this.createUnsubscribeHandler({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            webSocketApi: webSocketApi,
            openGatewayDemoLayer: options.openGatewayDemoLayer,
            throttlingLayer: options.throttlingLayer,
        })
        webSocketApi.addRoute('unsubscribe', {
            integration: new apigatewayv2_integrations.WebSocketLambdaIntegration("xGOGW1WSDemoUnsubscribeIntegration", unsubscribeHandler),
        })

        const demo2Handler = this.createDemo2Handler({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            webSocketApi: webSocketApi,
            wsWebAppClient: wsWebAppClient,
            openGatewayLayer: options.openGatewayLayer,
            throttlingLayer: options.throttlingLayer,
            carrierLookupLayer: options.carrierLookupLayer,
            authorizationCodeTransactionLayer: options.authorizationCodeTransactionLayer,
            openGatewayDemoLayer: options.openGatewayDemoLayer,

            openGatewayProdPhoneNumbers: options.openGatewayProdPhoneNumbers,
            openGatewaySandboxPhoneNumbers: options.openGatewaySandboxPhoneNumbers,
            openGatewayVivoClientId: options.openGatewayVivoClientId,
            openGatewayVivoClientSecret: options.openGatewayVivoClientSecret,
            openGatewayVivoBaseUrl: options.openGatewayVivoBaseUrl,
            openGatewayVivoProdClientId: options.openGatewayVivoProdClientId,
            openGatewayVivoProdClientSecret: options.openGatewayVivoProdClientSecret,
            openGatewayVivoProdBaseUrl: options.openGatewayVivoProdBaseUrl,
            openGatewayVivoProdApiUrl: options.openGatewayVivoProdApiUrl,
        })
        webSocketApi.addRoute('demo2', {
            integration: new apigatewayv2_integrations.WebSocketLambdaIntegration("xGOGW1WSDemo2Integration", demo2Handler),
        })

        const demo3Handler = this.createDemo3Handler({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            demoMarketingDdb: options.demoMarketingDdb,
            webSocketApi: webSocketApi,
            openGatewayDemoLayer: options.openGatewayDemoLayer,
            throttlingLayer: options.throttlingLayer,
        })
        webSocketApi.addRoute('demo3', {
            integration: new apigatewayv2_integrations.WebSocketLambdaIntegration("xGOGW1WSDemo3Integration", demo3Handler),
        })

        this.createDemoControlDdbStreamingConsumer({
            props: options.props,
            demoControlDdb: options.demoControlDdb,
            webSocketApi: webSocketApi,
        })
    }

    private createDemo1Handler(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        webSocketApi: apigatewayv2.WebSocketApi,
        wsWebAppClient: cognito.UserPoolClient,
        openGatewayLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        carrierLookupLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        openGatewayDemoLayer: lambda.ILayerVersion,

        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,
    }): lambdaNodeJS.NodejsFunction {
        const demo1Handler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSDemo1Handler", {
            functionName: "xGOGW1WSDemo1Handler",
            entry: "mobile_app/lambda/demo/demo1Handler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaylayer', 'throttlinglayer', 'carrierlookuplayer', 'authorizationcodetransactionlayer', 'opengatewaydemolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                OPEN_GATEWAY_LOGS_QUEUE_URL: options.props.openGatewayLogsQueue.queueUrl,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: options.props.mobileOpenGatewayOperations.tableName,
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                WS_WEB_APP_USER_POOL_CLIENT_ID: options.wsWebAppClient.userPoolClientId,

                OPEN_GATEWAY_PROD_PHONE_NUMBERS: options.openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: options.openGatewaySandboxPhoneNumbers,
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${options.props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,

                OPEN_GATEWAY_VIVO_CLIENT_ID: options.openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: options.openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: options.openGatewayVivoBaseUrl,

                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: options.openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: options.openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: options.openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: options.openGatewayVivoProdApiUrl,

                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,

                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSDemo1HandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSDemo1Handler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayLayer, options.throttlingLayer, options.carrierLookupLayer, options.authorizationCodeTransactionLayer, options.openGatewayDemoLayer]
        })
        options.demoControlDdb.grantReadWriteData(demo1Handler)
        options.demoMarketingDdb.grantReadWriteData(demo1Handler)
        options.webSocketApi.grantManageConnections(demo1Handler)
        options.props.throttleEventsQueue.grantSendMessages(demo1Handler)
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));
        options.props.openGatewayLogsQueue.grantSendMessages(demo1Handler)
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [options.props.mobileOpenGatewayOperations.tableArn]
        }));
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));
        demo1Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['geo-places:Geocode'],
            resources: ['*']
        }));

        return demo1Handler
    }

    private createPixTransferHandler(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        webSocketApi: apigatewayv2.WebSocketApi,
        openGatewayLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        carrierLookupLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        openGatewayDemoLayer: lambda.ILayerVersion,
        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,
    }): lambdaNodeJS.NodejsFunction {
        const pixTransferHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1WSPixTransferHandler', {
            functionName: 'xGOGW1WSPixTransferHandler',
            entry: 'mobile_app/lambda/pix_transfer/pixTransactionHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaylayer', 'throttlinglayer', 'carrierlookuplayer', 'authorizationcodetransactionlayer', 'opengatewaydemolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                OPEN_GATEWAY_LOGS_QUEUE_URL: options.props.openGatewayLogsQueue.queueUrl,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: options.props.mobileOpenGatewayOperations.tableName,
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                OPEN_GATEWAY_PROD_PHONE_NUMBERS: options.openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: options.openGatewaySandboxPhoneNumbers,
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${options.props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,
                OPEN_GATEWAY_VIVO_CLIENT_ID: options.openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: options.openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: options.openGatewayVivoBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: options.openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: options.openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: options.openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: options.openGatewayVivoProdApiUrl,
                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSPixTransferHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSPixTransferHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY,
            }),
            layers: [options.openGatewayLayer, options.throttlingLayer, options.carrierLookupLayer, options.openGatewayDemoLayer, options.authorizationCodeTransactionLayer],
        });

        options.demoMarketingDdb.grantReadWriteData(pixTransferHandler);
        options.webSocketApi.grantManageConnections(pixTransferHandler);
        options.props.throttleEventsQueue.grantSendMessages(pixTransferHandler);
        options.props.openGatewayLogsQueue.grantSendMessages(pixTransferHandler);

        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem', 'dynamodb:PutItem'],
            resources: [options.demoControlDdb.tableArn],
        }));

        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn],
        }));
        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['firehose:PutRecord', 'firehose:PutRecordBatch'],
            resources: [`arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`],
        }));
        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*'],
        }));
        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));

        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));
        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['geo-places:Geocode'],
            resources: ['*']
        }));
        pixTransferHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [options.props.mobileOpenGatewayOperations.tableArn]
        }));

        return pixTransferHandler;
    }

    private createUnsubscribeHandler(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        webSocketApi: apigatewayv2.WebSocketApi,
        openGatewayDemoLayer: lambda.ILayerVersion,

        throttlingLayer: lambda.ILayerVersion,

    }): lambdaNodeJS.NodejsFunction {
        const unsubscribeHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSUnsubscribeHandler", {
            functionName: "xGOGW1WSUnsubscribeHandler",
            entry: "mobile_app/lambda/demo/unsubscribeHandler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaydemolayer', 'throttlinglayer', 'opengatewaydemolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                 MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSUnsubscribeHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSUnsubscribeHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayDemoLayer, options.throttlingLayer]
        })

        options.demoControlDdb.grantReadWriteData(unsubscribeHandler)
        options.demoMarketingDdb.grantReadWriteData(unsubscribeHandler)
        options.webSocketApi.grantManageConnections(unsubscribeHandler)

        options.props.throttleEventsQueue.grantSendMessages(unsubscribeHandler)
        unsubscribeHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        return unsubscribeHandler
    }

    private createDemo2Handler(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        webSocketApi: apigatewayv2.WebSocketApi,
        wsWebAppClient: cognito.UserPoolClient,
        openGatewayLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        carrierLookupLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        openGatewayDemoLayer: lambda.ILayerVersion,

        openGatewayProdPhoneNumbers: string,
        openGatewaySandboxPhoneNumbers: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoProdClientId: string,
        openGatewayVivoProdClientSecret: string,
        openGatewayVivoProdBaseUrl: string,
        openGatewayVivoProdApiUrl: string,
    }): lambdaNodeJS.NodejsFunction {
        const demo2Handler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSDemo2Handler", {
            functionName: "xGOGW1WSDemo2Handler",
            entry: "mobile_app/lambda/demo/demo2Handler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'throttlinglayer', 'opengatewaydemolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',

                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                OPEN_GATEWAY_LOGS_QUEUE_URL: options.props.openGatewayLogsQueue.queueUrl,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: options.props.mobileOpenGatewayOperations.tableName,
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                WS_WEB_APP_USER_POOL_CLIENT_ID: options.wsWebAppClient.userPoolClientId,

                OPEN_GATEWAY_PROD_PHONE_NUMBERS: options.openGatewayProdPhoneNumbers,
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: options.openGatewaySandboxPhoneNumbers,
                OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: `${options.props.openGatewayAuthorizationRedirectUri}authorizationcodecallback`,

                OPEN_GATEWAY_VIVO_CLIENT_ID: options.openGatewayVivoClientId,
                OPEN_GATEWAY_VIVO_CLIENT_SECRET: options.openGatewayVivoClientSecret,
                OPEN_GATEWAY_VIVO_BASE_URL: options.openGatewayVivoBaseUrl,

                OPEN_GATEWAY_VIVO_PROD_CLIENT_ID: options.openGatewayVivoProdClientId,
                OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET: options.openGatewayVivoProdClientSecret,
                OPEN_GATEWAY_VIVO_PROD_BASE_URL: options.openGatewayVivoProdBaseUrl,
                OPEN_GATEWAY_VIVO_PROD_API_URL: options.openGatewayVivoProdApiUrl,

                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,

                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSDemo2HandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSDemo2Handler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayLayer, options.throttlingLayer, options.carrierLookupLayer, options.authorizationCodeTransactionLayer, options.openGatewayDemoLayer]
        })

        options.demoControlDdb.grantReadWriteData(demo2Handler)
        options.demoMarketingDdb.grantReadWriteData(demo2Handler)
        options.webSocketApi.grantManageConnections(demo2Handler)

        options.props.throttleEventsQueue.grantSendMessages(demo2Handler)
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        options.props.openGatewayLogsQueue.grantSendMessages(demo2Handler)
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem'],
            resources: [options.props.mobileOpenGatewayOperations.tableArn]
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['sms-voice:CarrierLookup'],
            resources: ["*"]
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['geo-places:Geocode'],
            resources: ['*']
        }));

        return demo2Handler
    }

    private createDemo3Handler(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        webSocketApi: apigatewayv2.WebSocketApi,
        openGatewayDemoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
    }): lambdaNodeJS.NodejsFunction {
        const demo3Handler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSDemo3Handler", {
            functionName: "xGOGW1WSDemo3Handler",
            entry: "mobile_app/lambda/demo/demo3Handler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'throttlinglayer', 'opengatewaydemolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',

                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                 MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSDemo3HandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSDemo3Handler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayDemoLayer, options.throttlingLayer]
        })

        options.demoControlDdb.grantReadWriteData(demo3Handler)
        options.demoMarketingDdb.grantReadWriteData(demo3Handler)
        options.webSocketApi.grantManageConnections(demo3Handler)

        options.props.throttleEventsQueue.grantSendMessages(demo3Handler)
        demo3Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        return demo3Handler
    }

    private createDemoControlDdbStreamingConsumer(options: {
        props: OpenDemosStackProps,
        webSocketApi: apigatewayv2.WebSocketApi,
        demoControlDdb: dynamodb.TableV2,
    }): lambdaNodeJS.NodejsFunction {
        const demoControlDdbStreamingConsumer = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1DemoControlDdbStreamingConsumer', {
            functionName: 'xGOGW1DemoControlDdbStreamingConsumer',
            entry: "mobile_app/lambda/demo/demoControlDdbStreamingConsumer.ts",
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*'],
            },
            memorySize: 256,
            timeout: Duration.seconds(29),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1DemoControlDdbStreamingConsumerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1DemoControlDdbStreamingConsumer',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
        });

        const demoControlDdbStreamingDlq = new sqs.Queue(this, "xGOGW1DemoControlDdbStreamingDlq", {
            queueName: "demo-control-streaming-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        options.webSocketApi.grantManageConnections(demoControlDdbStreamingConsumer)
        const demoControlDdbStreamingPolicy = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                "dynamodb:DescribeStream",
                "dynamodb:GetRecords",
                "dynamodb:GetShardIterator",
                "dynamodb:ListStreams"
            ],
            resources: [`${options.demoControlDdb.tableArn}/stream/*`],
        })
        demoControlDdbStreamingConsumer.addToRolePolicy(demoControlDdbStreamingPolicy)

        const throttleSourceMapping = new lambda.EventSourceMapping(this, 'ThrottleSourceMapping', {
            startingPosition: lambda.StartingPosition.TRIM_HORIZON,
            batchSize: 5,
            target: demoControlDdbStreamingConsumer,
            eventSourceArn: options.demoControlDdb.tableStreamArn,
            bisectBatchOnError: true,
            retryAttempts: 3,
            onFailure: new lambdaEventSources.SqsDlq(demoControlDdbStreamingDlq),
            enabled: true,
            filters: [
                lambda.FilterCriteria.filter({
                    eventName: lambda.FilterRule.isEqual('REMOVE')
                })
            ]
        })

        return demoControlDdbStreamingConsumer
    }

    private createConnectionHandler(options: {
        props: OpenDemosStackProps,
        wsWebAppClient: cognito.UserPoolClient,
        demoControlDdb: dynamodb.TableV2,
        demoMarketingDdb: dynamodb.TableV2,
        openGatewayDemoLayer: lambda.ILayerVersion,
        userPhoneInfoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
    }): lambdaNodeJS.NodejsFunction {
        const connectionHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSDemoConnectionHandler", {
            functionName: "xGOGW1WSDemoConnectionHandler",
            entry: "mobile_app/lambda/demo/connectionHandler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'userphoneinfolayer', 'throttlinglayer', 'opengatewaydemolayer'],
            },
            memorySize: 256,
            timeout: Duration.seconds(10),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                WS_WEB_APP_USER_POOL_CLIENT_ID: options.wsWebAppClient.userPoolClientId,
                USER_PHONE_INFO_TABLE_NAME: 'xGOGW1UserInfoDdb',
                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                DEMO_MARKETING_DDB_TABLE_NAME: options.demoMarketingDdb.tableName,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSDemoConnectionHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSDemoConnectionHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.userPhoneInfoLayer, options.throttlingLayer, options.openGatewayDemoLayer]
        })
        options.demoControlDdb.grantReadWriteData(connectionHandler)
        options.props.throttleEventsQueue.grantSendMessages(connectionHandler)
        connectionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        connectionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminGetUser',
            ],
            resources: [options.props.mobilePool.userPoolArn]
        }));

        return connectionHandler
    }

    private createAuthorizer(options: {
        props: OpenDemosStackProps,
        demoControlDdb: dynamodb.TableV2,
        openGatewayDemoLayer: lambda.ILayerVersion,
        wsWebAppClient: cognito.UserPoolClient,
        wsDemoTicketEncryptionKey: ssm.StringParameter
    }): apigatewayv2_authorizers.WebSocketLambdaAuthorizer {
        const authorizerHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSDemoAuthorizerHandler", {
            functionName: "xGOGW1WSDemoAuthorizerHandler",
            entry: "mobile_app/lambda/demo/authorizerHandler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaydemolayer'],
            },
            memorySize: 256,
            timeout: Duration.seconds(10),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                MOBILE_WEB_CLIENT_ID: options.props.mobileWebClientId,
                WS_WEB_APP_USER_POOL_CLIENT_ID: options.wsWebAppClient.userPoolClientId,
                DEMO_CONTROL_TABLE_NAME: options.demoControlDdb.tableName,
                WS_TICKET_ENCRYPTION_KEY_PARAM_NAME: options.wsDemoTicketEncryptionKey.parameterName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSDemoAuthorizerHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSDemoAuthorizerHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayDemoLayer]
        })

        options.wsDemoTicketEncryptionKey.grantRead(authorizerHandler)
        authorizerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [options.demoControlDdb.tableArn]
        }));

        const authorizer = new apigatewayv2_authorizers.WebSocketLambdaAuthorizer('xGOGW1WSDemoAuthorizer', authorizerHandler, {
            identitySource: ['route.request.querystring.token']
        });

        return authorizer
    }

    private createDemoControlDdb(): dynamodb.TableV2 {
        const demoControlDdb = new dynamodb.TableV2(this, 'xGOGW1DemoControlDdb', {
            tableName: 'xGOGW1DemoControlDdb',
            partitionKey: {
                name: 'id',
                type: dynamodb.AttributeType.STRING
            },
            billing: dynamodb.Billing.onDemand({}),
            removalPolicy: RemovalPolicy.DESTROY,
            timeToLiveAttribute: 'ttl',
            dynamoStream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES
        });

        return demoControlDdb
    }

    private createDemoMarketingDdb(): dynamodb.TableV2 {
        const demoMarketingDdb = new dynamodb.TableV2(this, 'xGOGW1DemoMarketingDdb', {
            tableName: 'xGOGW1DemoMarketingDdb',
            partitionKey: {
                name: 'pk',
                type: dynamodb.AttributeType.STRING
            },
            sortKey: {
                name: 'sk',
                type: dynamodb.AttributeType.STRING
            },
            billing: dynamodb.Billing.onDemand({}),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        new ssm.StringParameter(this, 'xGOGW1DemoMarketingDdbTableName', {
            parameterName: '/xg-open-gateway/demo-marketing-ddb-table-name',
            stringValue: demoMarketingDdb.tableName,
        });

        return demoMarketingDdb
    }
}