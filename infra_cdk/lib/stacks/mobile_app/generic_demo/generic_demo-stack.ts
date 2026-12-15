import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import * as sqs from "aws-cdk-lib/aws-sqs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as iam from 'aws-cdk-lib/aws-iam'
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as cr from "aws-cdk-lib/custom-resources";
import * as kms from "aws-cdk-lib/aws-kms";
import { Construct } from "constructs";

export interface GenericDemoStackProps extends StackProps {
    branch: string;
    kmsKey: kms.Key
    userPhoneInfoDdb: dynamob.TableV2
    kycMatchDdb: dynamob.TableV2
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
    targetAmplifyAppId: string;
    openGatewayLogsQueue: sqs.Queue
    mobileOpenGatewayOperations: dynamob.TableV2
    openGatewayAuthorizationRedirectUri: string
    authorizationCodeTransactionDdb: dynamob.TableV2,
    mobileUserPoolId: string,
}

export class GenericDemoStack extends Stack {
    readonly genericDemo2Handler: lambdaNodeJS.NodejsFunction
    readonly genericDemo3Handler: lambdaNodeJS.NodejsFunction

    constructor(scope: Construct, id: string, props: GenericDemoStackProps) {
        super(scope, id, props);

        const openGatewayDemoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-open-gateway-demo/version-arn")
        const openGatewayDemoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1OpenGatewayDemoLayerRef", openGatewayDemoLayerArn)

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

        const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
        const openGatewayVivoClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-secret')
        const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

        const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
        const openGatewayVivoProdClientSecret = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-secret')
        const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
        const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')

        const rideSharingDdb = this.createRideSharingDdb()

        this.genericDemo2Handler = this.createGenericDemo2Handler({
            props: props,
            rideSharingDdb: rideSharingDdb,
            carrierLookupLayer: carrierLookupLayer,
            openGatewayLayer: openGatewayLayer,
            userPhoneInfoLayer: userPhoneInfoLayer,
            throttlingLayer: throttlingLayer,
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
        })

        this.genericDemo3Handler = this.createGenericDemo3Handler({
            props: props,
            openGatewayDemoLayer: openGatewayDemoLayer,
            throttlingLayer: throttlingLayer,
        })

        this.populateRideSharingDdb(rideSharingDdb)
    }

    private createGenericDemo2Handler(options: {
        props: GenericDemoStackProps,
        rideSharingDdb: dynamob.TableV2,
        openGatewayLayer: lambda.ILayerVersion,
        userPhoneInfoLayer: lambda.ILayerVersion,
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
    }): lambdaNodeJS.NodejsFunction {
        const demo2Handler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSGenericDemo2Handler", {
            functionName: "xGOGW1WSGenericDemo2Handler",
            entry: "mobile_app/lambda/generic_demo/genericDemo2Handler.ts",
            handler: "handler",
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaylayer', 'throttlinglayer', 'carrierlookuplayer', 'authorizationcodetransactionlayer', 'userphoneinfolayer'],
            },
            memorySize: 512,
            timeout: Duration.minutes(5),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',

                KYC_MATCH_TABLE_NAME: options.props.kycMatchDdb.tableName,
                KMS_KEY_ID: options.props.kmsKey.keyArn,

                USER_PHONE_INFO_TABLE_NAME: options.props.userPhoneInfoDdb.tableName,
                RIDE_SHARING_TABLE_NAME: options.rideSharingDdb.tableName,

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,

                OPEN_GATEWAY_LOGS_QUEUE_URL: options.props.openGatewayLogsQueue.queueUrl,
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: options.props.mobileOpenGatewayOperations.tableName,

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

                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: options.props.authorizationCodeTransactionDdb.tableName,
                MOBILE_USER_POOL_ID: options.props.mobileUserPoolId,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSGenericDemo2HandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSGenericDemo2Handler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayLayer, options.throttlingLayer, options.carrierLookupLayer, options.authorizationCodeTransactionLayer, options.userPhoneInfoLayer]
        })

        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [options.props.kycMatchDdb.tableArn]
        }));

        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:Scan'],
            resources: [options.rideSharingDdb.tableArn]
        }));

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
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
            resources: [options.props.authorizationCodeTransactionDdb.tableArn]
        }));
        demo2Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['geo-places:Geocode'],
            resources: ['*']
        }));

        options.props.kmsKey.grantEncryptDecrypt(demo2Handler);

        return demo2Handler
    }

    private createGenericDemo3Handler(options: {
        props: GenericDemoStackProps,
        openGatewayDemoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
    }): lambdaNodeJS.NodejsFunction {
        const demo3Handler = new lambdaNodeJS.NodejsFunction(this, "xGOGW1WSGenericDemo3Handler", {
            functionName: "xGOGW1WSGenericDemo3Handler",
            entry: "mobile_app/lambda/generic_demo/genericDemo3Handler.ts",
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

                USER_THROTTLE_TABLE_NAME: options.props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: options.props.throttleEventsQueue.queueUrl,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1WSGenericDemo3HandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1WSGenericDemo3Handler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [options.openGatewayDemoLayer, options.throttlingLayer]
        })

        options.props.throttleEventsQueue.grantSendMessages(demo3Handler)
        demo3Handler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [options.props.throttleDdb.tableArn]
        }));

        return demo3Handler
    }

    private createRideSharingDdb(): dynamob.TableV2 {
        return new dynamob.TableV2(this, 'RideSharingDdb', {
            tableName: 'RideSharingDdb',
            partitionKey: {
                name: 'id',
                type: dynamob.AttributeType.STRING
            },
            billing: dynamob.Billing.onDemand({}),
            removalPolicy: RemovalPolicy.DESTROY,
        });
    }

    private populateRideSharingDdb(rideSharingDdb: dynamob.TableV2) {
        const seedItems = [
            { id: "ride-5", destination: "Rodoviária", origin: "Escola", car: "Honda Civic", driver: "Ana" },
            { id: "ride-6", destination: "Centro", origin: "Prefeitura", car: "VW Gol", driver: "Antônio" },
            { id: "ride-7", destination: "Prefeitura", origin: "Mercado", car: "Fiat Pálio", driver: "Sofia" },
            { id: "ride-8", destination: "Centro", origin: "Mercado", car: "Chevrolet Sonic", driver: "Gustavo" },
        ];

        seedItems.forEach((item, idx) => {
            new cr.AwsCustomResource(this, `SeedItemx${idx}`, {
                onCreate: {
                    service: "DynamoDB",
                    action: "putItem",
                    parameters: {
                        TableName: rideSharingDdb.tableName,
                        Item: {
                            id: { S: item.id },
                            destination: { S: item.destination },
                            origin: { S: item.origin },
                            car: { S: item.car },
                            driver: { S: item.driver },
                        },
                        ConditionExpression: "attribute_not_exists(id)",
                    },
                    physicalResourceId: cr.PhysicalResourceId.of(`seedx-${item.id}`),
                    ignoreErrorCodesMatching: "ConditionalCheckFailedException",
                },
                policy: cr.AwsCustomResourcePolicy.fromSdkCalls({
                    resources: [rideSharingDdb.tableArn],
                }),
            });
        });
    }
}