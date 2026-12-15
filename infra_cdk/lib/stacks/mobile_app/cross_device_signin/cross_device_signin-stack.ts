import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2_integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as apigatewayv2_authorizers from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from "aws-cdk-lib/aws-logs"
import * as dynamodb from "aws-cdk-lib/aws-dynamodb"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import * as s3 from "aws-cdk-lib/aws-s3"
import * as iam from "aws-cdk-lib/aws-iam"
import * as cognito from "aws-cdk-lib/aws-cognito"
import { Construct } from "constructs";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources"

export interface CrossDeviceSignInStackProps extends StackProps {
    branch: string;
    targetAmplifyAppId: string;
    mobilePool: cognito.UserPool
    authorizationCodeTransactionDdb: dynamodb.TableV2
    throttleDdb: dynamodb.TableV2
    throttleEventsQueue: sqs.Queue
    authorizationCodeCallbackHandler: lambdaNodeJS.NodejsFunction
    preSignUpHandler: lambdaNodeJS.NodejsFunction
    verifyAuthChallengeResponseHandler: lambdaNodeJS.NodejsFunction
    authorizationCodeTransactionCdsHandler: lambdaNodeJS.NodejsFunction
}

export class CrossDeviceSignInStack extends Stack {
    private static readonly CROSS_DEVICE_SIGNIN_WS_API_GATEWAY_NAME = 'xGOGW1CrossDeviceSigninWSApiGW';

    constructor(scope: Construct, id: string, props: CrossDeviceSignInStackProps) {
        super(scope, id, props);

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

        const { bucket } = this.createS3Bucket({
            props: props
        })

        const { webSocketApi } = this.createCrossDeviceSigninWebSocketApi({
            props: props,
            userPhoneInfoLayer: userPhoneInfoLayer,
            throttlingLayer: throttlingLayer,
            authorizationCodeTransactionLayer: authorizationCodeTransactionLayer
        })

        this.grantPermissionsToExternalResources({
            props: props,
            webSocketApi: webSocketApi,
            bucket: bucket
        })
    }

    private createS3Bucket(options: {
        props: CrossDeviceSignInStackProps
    }): {
        bucket: s3.Bucket
    } {
        const bucket = new s3.Bucket(this, "CrossDeviceSignInBucket", {
            bucketName: `cross-device-signin-${this.account}`,
            enforceSSL: true,
            removalPolicy: RemovalPolicy.DESTROY,
            autoDeleteObjects: true,
            lifecycleRules: [{
                id: "DeleteProcessedFiles",
                prefix: "processed/",
                expiration: Duration.days(1)
            }]
        });

        new ssm.StringParameter(this, 'xGOGW1WsCrossDeviceSignInBucketName', {
            parameterName: '/xg-open-gateway/ws-cross-device-signin/bucket-name',
            stringValue: bucket.bucketName,
            description: 'Open Gateway bucket name for cross device signin'
        });

        return {
            bucket: bucket
        }
    }

    private createCrossDeviceSigninWebSocketApi(options: {
        props: CrossDeviceSignInStackProps,
        userPhoneInfoLayer: lambda.ILayerVersion
        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
    }): {
        webSocketApi: apigatewayv2.WebSocketApi
    } {
        const jwtSecretArn = `arn:aws:ssm:${this.region}:${this.account}:parameter/xg-open-gateway/cds-jwt-secret`
        const jwtSecretName = '/xg-open-gateway/cds-jwt-secret'

        const { authorizerHandler, authorizer } = this.createAuthorizerHandler({
            props: options.props,
            throttlingLayer: options.throttlingLayer,
            authorizationCodeTransactionLayer: options.authorizationCodeTransactionLayer,
            jwtSecretArn: jwtSecretArn,
            jwtSecretName: jwtSecretName
        })

        const { connectionHandler } = this.createConnectionHandler({
            props: options.props,
            userPhoneInfoLayer: options.userPhoneInfoLayer,
            throttlingLayer: options.throttlingLayer,
            authorizationCodeTransactionLayer: options.authorizationCodeTransactionLayer,
            jwtSecretArn: jwtSecretArn,
            jwtSecretName: jwtSecretName
        })

        const webSocketApi = new apigatewayv2.WebSocketApi(this, CrossDeviceSignInStack.CROSS_DEVICE_SIGNIN_WS_API_GATEWAY_NAME, {
            apiName: CrossDeviceSignInStack.CROSS_DEVICE_SIGNIN_WS_API_GATEWAY_NAME,
            description: CrossDeviceSignInStack.CROSS_DEVICE_SIGNIN_WS_API_GATEWAY_NAME,
            connectRouteOptions: {
                integration: new apigatewayv2_integrations.WebSocketLambdaIntegration('xGOGW1WSCrossDeviceSigninConnectIntegration', connectionHandler),
                authorizer: authorizer,
            },
        });
        connectionHandler.addEnvironment('WS_API_ENDPOINT', `${webSocketApi.apiEndpoint}/${options.props.branch}`)
        authorizerHandler.addEnvironment('WS_API_ENDPOINT', `${webSocketApi.apiEndpoint}/${options.props.branch}`)
        webSocketApi.grantManageConnections(connectionHandler)
        webSocketApi.grantManageConnections(authorizerHandler)

        const wsAccessLogGroup = new logs.LogGroup(this, 'xGOGW1WSDemoStageAccessLogGroup', {
            logGroupName: '/aws/apigateway/xGOGW1CrossDeviceSigninWSApiGW',
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY,
        });

        const webSocketStage = new apigatewayv2.WebSocketStage(this, 'xGOGW1WSCrossDeviceSigninStage', {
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

        new ssm.StringParameter(this, 'xGOGW1WsCrossDeviceSigninApiId', {
            parameterName: '/xg-open-gateway/ws-cross-device-signin-api/apiId',
            stringValue: webSocketApi.apiId,
            description: 'Open Gateway WebSocket API Id for cross device signin'
        });

        new ssm.StringParameter(this, 'xGOGW1WsCrossDeviceSigninApiUrl', {
            parameterName: '/xg-open-gateway/ws-cross-device-signin-api/url',
            stringValue: `${webSocketApi.apiEndpoint}/${options.props.branch}`,
            description: 'Open Gateway WebSocket API URL for cross device signin'
        });

        const { cdsConnectionControlDdb } = this.createConnectionControlMechanism({ 
            props: options.props,
            webSocketApi: webSocketApi
        })
        connectionHandler.addEnvironment('CDS_CONNECTION_CONTROL_TABLE_NAME', cdsConnectionControlDdb.tableName)
        connectionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [cdsConnectionControlDdb.tableArn]
        }));

        authorizerHandler.addEnvironment('CDS_CONNECTION_CONTROL_TABLE_NAME', cdsConnectionControlDdb.tableName)
        authorizerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [cdsConnectionControlDdb.tableArn]
        }));

        return {
            webSocketApi: webSocketApi
        }
    }

    private createConnectionHandler(options: {
        props: CrossDeviceSignInStackProps,
        userPhoneInfoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        jwtSecretArn: string,
        jwtSecretName: string
    }): {
        connectionHandler: lambdaNodeJS.NodejsFunction
    } {
        const connectionHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSCrossDeviceSigninConnectionHandler", {
            functionName: "xGOGW1WSCrossDeviceSigninConnectionHandler",
            entry: "mobile_app/lambda/cross_device_signin/connectionHandler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'userphoneinfolayer', 'throttlinglayer', 'authorizationcodetransactionlayer'],
            },
            memorySize: 256,
            timeout: Duration.seconds(10),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
                CROSS_DEVICE_SIGNIN_JWT_SECRET_PARAM_NAME: options.jwtSecretName
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSCrossDeviceSigninConnectionHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSCrossDeviceSigninConnectionHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.userPhoneInfoLayer, options.throttlingLayer, options.authorizationCodeTransactionLayer]
        })
        connectionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
            resources: [options.jwtSecretArn]
        }));

        connectionHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));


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

        return {
            connectionHandler: connectionHandler
        }
    }

    private createAuthorizerHandler(options: {
        props: CrossDeviceSignInStackProps,

        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
        jwtSecretArn: string,
        jwtSecretName: string
    }): {
        authorizerHandler: lambdaNodeJS.NodejsFunction,
        authorizer: apigatewayv2_authorizers.WebSocketLambdaAuthorizer
    } {
        const authorizerHandler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSCrossDeviceSigninAuthorizerHandler", {
            functionName: "xGOGW1WSCrossDeviceSigninAuthorizerHandler",
            entry: "mobile_app/lambda/cross_device_signin/authorizerHandler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'authorizationcodetransactionlayer', 'throttlinglayer'],
            },
            memorySize: 256,
            timeout: Duration.seconds(10),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
                MOBILE_USER_POOL_ID: options.props.mobilePool.userPoolId,
                CROSS_DEVICE_SIGNIN_JWT_SECRET_PARAM_NAME: options.jwtSecretName,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSCrossDeviceSigninAuthorizerHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSCrossDeviceSigninAuthorizerHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.authorizationCodeTransactionLayer, options.throttlingLayer]
        })
        authorizerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['ssm:DescribeParameters', 'ssm:GetParameter', 'ssm:GetParameterHistory', 'ssm:GetParameters'],
            resources: [options.jwtSecretArn]
        }));

        authorizerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));

        options.props.throttleEventsQueue.grantSendMessages(authorizerHandler)
        authorizerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        const authorizer = new apigatewayv2_authorizers.WebSocketLambdaAuthorizer('xGOGW1WSCrossDeviceSigninAuthorizer', authorizerHandler, {
            identitySource: ['route.request.querystring.token']
        });

        return {
            authorizerHandler: authorizerHandler,
            authorizer: authorizer
        }
    }

    private createConnectionControlMechanism(options: {
        props: CrossDeviceSignInStackProps,
        webSocketApi: apigatewayv2.WebSocketApi,
    }): {
        cdsConnectionControlDdb: dynamodb.TableV2
    } {
        const cdsConnectionControlDdb = new dynamodb.TableV2(this, 'xGOGW1CDSConnectionControlDdb', {
            tableName: 'xGOGW1CDSConnectionControlDdb',
            partitionKey: {
                name: 'id',
                type: dynamodb.AttributeType.STRING
            },
            billing: dynamodb.Billing.onDemand({}),
            removalPolicy: RemovalPolicy.DESTROY,
            timeToLiveAttribute: 'ttl',
            dynamoStream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES
        });

        const cdsConnectionControlDdbStreamingConsumer = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1CdsConnectionControlDdbStreamingConsumer', {
            functionName: 'xGOGW1CdsConnectionControlDdbStreamingConsumer',
            entry: "mobile_app/lambda/cross_device_signin/cdsConnectionControlDdbStreamingConsumer.ts",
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
                WS_API_ENDPOINT: `${options.webSocketApi.apiEndpoint}/${options.props.branch}`
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1CdsConnectionControlDdbStreamingConsumerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1CdsConnectionControlDdbStreamingConsumer',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
        });

        const cdsConnectionControlDdbStreamingDlq = new sqs.Queue(this, "xGOGW1CdsConnectionControlDdbStreamingDlq", {
            queueName: "cds-connection-control-streaming-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        options.webSocketApi.grantManageConnections(cdsConnectionControlDdbStreamingConsumer)
        const cdsConnectionControlDdbStreamingPolicy = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                "dynamodb:DescribeStream",
                "dynamodb:GetRecords",
                "dynamodb:GetShardIterator",
                "dynamodb:ListStreams"
            ],
            resources: [`${cdsConnectionControlDdb.tableArn}/stream/*`],
        })
        cdsConnectionControlDdbStreamingConsumer.addToRolePolicy(cdsConnectionControlDdbStreamingPolicy)

        const throttleSourceMapping = new lambda.EventSourceMapping(this, 'ThrottleSourceMapping', {
            startingPosition: lambda.StartingPosition.TRIM_HORIZON,
            batchSize: 5,
            target: cdsConnectionControlDdbStreamingConsumer,
            eventSourceArn: cdsConnectionControlDdb.tableStreamArn,
            bisectBatchOnError: true,
            retryAttempts: 3,
            onFailure: new lambdaEventSources.SqsDlq(cdsConnectionControlDdbStreamingDlq),
            enabled: true,
            filters: [
                lambda.FilterCriteria.filter({
                    eventName: lambda.FilterRule.isEqual('REMOVE')
                })
            ]
        })

        return {
            cdsConnectionControlDdb: cdsConnectionControlDdb
        }
    }

    private grantPermissionsToExternalResources(options: {
        props: CrossDeviceSignInStackProps,
        webSocketApi: apigatewayv2.WebSocketApi,
        bucket: s3.Bucket
    }) {
        const manageConnectionPolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["execute-api:ManageConnections"],
            resources: [`arn:aws:execute-api:${this.region}:${this.account}:${options.webSocketApi.apiId}/*/*/@connections/*`]
        })
        const manageConnectionPolicy = new iam.Policy(this, 'ManageConnectionPolicy', {
            statements: [manageConnectionPolicyStatement]
        })
        manageConnectionPolicy.attachToRole(<iam.Role>options.props.authorizationCodeCallbackHandler.role)
        manageConnectionPolicy.attachToRole(<iam.Role>options.props.preSignUpHandler.role)
        manageConnectionPolicy.attachToRole(<iam.Role>options.props.verifyAuthChallengeResponseHandler.role)

        const manageCdsBucketPolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["s3:PutObject", "s3:GetObject"],
            resources: [options.bucket.bucketArn + "/*"]
        })
        const manageCdsBucketPolicy = new iam.Policy(this, 'ManageCdsBucketPolicy', {
            statements: [manageCdsBucketPolicyStatement]
        })
        manageCdsBucketPolicy.attachToRole(<iam.Role>options.props.authorizationCodeTransactionCdsHandler.role)
    }
}
