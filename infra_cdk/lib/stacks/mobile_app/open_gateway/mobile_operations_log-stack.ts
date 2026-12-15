import { RemovalPolicy, Stack, StackProps, Duration } from "aws-cdk-lib";
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import { Construct } from "constructs";
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as iam from "aws-cdk-lib/aws-iam"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"

export interface MobileOperationsLogStackProps extends StackProps {
    branch: string
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
    targetAmplifyAppId: string;
}

export class MobileOperationsLogStack extends Stack {
    readonly mobileOpenGatewayOperationsHandler: lambdaNodeJS.NodejsFunction
    readonly mobileOpenGatewayOperationsDdb: dynamob.TableV2

    constructor(scope: Construct, id: string, props: MobileOperationsLogStackProps) {
        super(scope, id, props);

        this.mobileOpenGatewayOperationsDdb = new dynamob.TableV2(this, 'xGOGW1MobileOpenGatewayOperationsDdb2', {
            tableName: 'xGOGW1MobileOpenGatewayOperationsDdb2',
            partitionKey: {
                name: 'phoneNumber',
                type: dynamob.AttributeType.STRING
            },
            sortKey: {
                name: 'createdAt',
                type: dynamob.AttributeType.NUMBER
            },
            billing: dynamob.Billing.onDemand({
                // maxReadRequestUnits: 20,
                // maxWriteRequestUnits: 20
            }),
            removalPolicy: RemovalPolicy.DESTROY,
        });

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

        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/prod-phone-numbers')          
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/sandbox-phone-numbers')  

        this.mobileOpenGatewayOperationsHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1MobileOpenGatewayOperationsHandler', {
            functionName: 'xGOGW1MobileOpenGatewayOperationsHandler',
            entry: 'mobile_app/lambda/open_gateway/mobileOpenGatewayOperationsHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'opengatewaylayer', 'userphoneinfolayer', 'throttlinglayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(29),
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                USER_PHONE_INFO_TABLE_NAME: 'xGOGW1UserInfoDdb',
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                OPEN_GATEWAY_PROD_PHONE_NUMBERS: openGatewayProdPhoneNumbers,    
                OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS: openGatewaySandboxPhoneNumbers,            
                MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: this.mobileOpenGatewayOperationsDdb.tableName,
                BRANCH: props.branch,
                TARGET_AMPLIFY_APP_ID: props.targetAmplifyAppId,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1MobileOpenGatewayOperationsHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1MobileOpenGatewayOperationsHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            tracing: lambda.Tracing.ACTIVE,
            layers: [openGatewayLayer, userPhoneInfoLayer, throttlingLayer]
        });

        props.throttleEventsQueue.grantSendMessages(this.mobileOpenGatewayOperationsHandler)

        this.mobileOpenGatewayOperationsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${this.region}:${this.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));

        this.mobileOpenGatewayOperationsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        this.mobileOpenGatewayOperationsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        this.mobileOpenGatewayOperationsDdb.grantReadData(this.mobileOpenGatewayOperationsHandler)
    }
}
