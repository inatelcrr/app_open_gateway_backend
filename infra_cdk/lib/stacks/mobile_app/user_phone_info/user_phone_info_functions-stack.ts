import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import * as iam from "aws-cdk-lib/aws-iam"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import { Construct } from "constructs";

export interface UserPhoneInfoFunctionsStackProps extends StackProps {
    branch: string;
    userPhoneInfoDdb: dynamob.TableV2
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
    targetAmplifyAppId: string;
}

export class UserPhoneInfoFunctionsStack extends Stack {
    readonly userPhoneInfoHandler: lambdaNodeJS.NodejsFunction

    constructor(scope: Construct, id: string, props: UserPhoneInfoFunctionsStackProps) {
        super(scope, id, props);

        const userPhoneInfoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-user-phone-info/version-arn")
        const userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerArn)

        const throttlingLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-throttling/version-arn")
        const throttlingLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1ThrottlingLayerRef", throttlingLayerArn)

        this.userPhoneInfoHandler = this.createUserPhoneInfoHandler(props, userPhoneInfoLayer, throttlingLayer)
    }

    private createUserPhoneInfoHandler(props: UserPhoneInfoFunctionsStackProps, userPhoneInfoLayer: lambda.ILayerVersion, throttlingLayer: lambda.ILayerVersion): lambdaNodeJS.NodejsFunction {
        const userPhoneInfoHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1UserPhoneInfoHandler', {
            functionName: 'xGOGW1UserPhoneInfoHandler',
            entry: 'mobile_app/lambda/user_phone_info/userPhoneInfoHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'userphoneinfolayer', 'throttlinglayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(29),
            environment: {
                USER_PHONE_INFO_TABLE_NAME: props.userPhoneInfoDdb.tableName,
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
                BRANCH: props.branch,
                TARGET_AMPLIFY_APP_ID: props.targetAmplifyAppId,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1UserPhoneInfoHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1UserPhoneInfoHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [userPhoneInfoLayer, throttlingLayer]
        });

        props.throttleEventsQueue.grantSendMessages(userPhoneInfoHandler)

        userPhoneInfoHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        userPhoneInfoHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        return userPhoneInfoHandler
    }
}