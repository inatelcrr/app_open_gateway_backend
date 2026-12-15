import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb"
import * as sqs from "aws-cdk-lib/aws-sqs"
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as iam from "aws-cdk-lib/aws-iam"
import { Construct } from "constructs";
import * as lambdaEventSources from "aws-cdk-lib/aws-lambda-event-sources"
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";

interface ThrottlingMechanismStackProps extends cdk.StackProps {
    branch: string;
    userPhoneInfoDdb: dynamodb.TableV2
    mobileUserPoolId: string
    webUserPoolId: string
    targetAccountId: string;
    targetRegion: string;
}

export class ThrottlingMechanismStack extends cdk.Stack {
    readonly throttleDdb: dynamodb.TableV2
    readonly throttleEventsQueue: sqs.Queue

    constructor(scope: Construct, id: string, props: ThrottlingMechanismStackProps) {
        super(scope, id, props);

        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
        const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const userPhoneInfoLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-user-phone-info/version-arn")
        const userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerArn)

        const throttlingLayer = this.createThrottlingLayer()

        this.throttleDdb = this.createThrottleDdb();

        this.throttleEventsQueue = this.createThrottleEventsQueue();

        this.createThrottleDdbStreamingConsumer(props, userPhoneInfoLayer, throttlingLayer, centralAlarmTopic)

        this.createThrottleEventsHandler(props, userPhoneInfoLayer, throttlingLayer, centralAlarmTopic)
    }

    private createThrottlingLayer(): lambda.LayerVersion {
        const throttlingLayerVersion = new lambda.LayerVersion(this, 'xGOGW1ThrottlingLayer', {
            layerVersionName: 'throttling-layer',
            code: lambda.Code.fromAsset('alarms/layers/throttling_layer', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/throttlinglayer',
                            'cp package.json /asset-output/nodejs/node_modules/throttlinglayer/',
                            'cp *.js /asset-output/nodejs/node_modules/throttlinglayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/throttlinglayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing throttling operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1ThrottlingLayerVersionArn', {
            parameterName: '/lambda/layers/xg-throttling/version-arn',
            stringValue: throttlingLayerVersion.layerVersionArn,
            description: 'ARN of the throttling layer version'
        });
        return throttlingLayerVersion
    }

    private createThrottleDdb(): dynamodb.TableV2 {
        return new dynamodb.TableV2(this, 'xGOGW1UserThrottleTable', {
            tableName: "xGOGW1UserThrottle",
            partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
            sortKey: { name: 'resource', type: dynamodb.AttributeType.STRING },
            billing: dynamodb.Billing.onDemand({
                // maxReadRequestUnits: 20,
                // maxWriteRequestUnits: 20
            }),
            timeToLiveAttribute: 'ttl',
            removalPolicy: RemovalPolicy.DESTROY,
            dynamoStream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES
        });
    }

    private createThrottleEventsQueue(): sqs.Queue {
        const throttleEventsDlq = new sqs.Queue(this, "xGOGW1ThrottleEventsDlq", {
            queueName: "throttle-events-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        return new sqs.Queue(this, "xGOGW1ThrottleEventsQueue", {
            queueName: "throttle-events",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(7),
            removalPolicy: RemovalPolicy.DESTROY,
            deadLetterQueue: {
                queue: throttleEventsDlq,
                maxReceiveCount: 3,
            },
        });
    }

    private createThrottleDdbStreamingConsumer(props: ThrottlingMechanismStackProps, userPhoneInfoLayer: lambda.ILayerVersion, throttlingLayer: lambda.LayerVersion, centralAlarmTopic: sns.ITopic) {
        const throttleDdbStreamingConsumer = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1ThrottleDdbStreamingConsumer', {
            functionName: 'xGOGW1ThrottleDdbStreamingConsumer',
            entry: 'alarms/lambda/throttle_events/throttleDdbStreamingConsumer.ts',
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
                MOBILE_USER_POOL_ID: props.mobileUserPoolId,
                WEB_USER_POOL_ID: props.webUserPoolId,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1ThrottleDdbStreamingConsumerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1ThrottleDdbStreamingConsumer',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [userPhoneInfoLayer, throttlingLayer]
        });

        /*
        new cloudwatch.Alarm(this, 'xGOGW1ThrottleDdbStreamingConsumerDurationAlarm', {
            alarmName: "open-gateway-throttle-ddb-streaming-consumer-duration",
            metric: throttleDdbStreamingConsumer.metricDuration({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 5000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Ddb Streaming Consumer duration`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1ThrottleDdbStreamingConsumerErrorsAlarm', {
            alarmName: "open-gateway-throttle-ddb-streaming-consumer-errors",
            metric: throttleDdbStreamingConsumer.metricErrors({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 20,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Ddb Streaming Consumer errors`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1ThrottleDdbStreamingConsumerThrottlesAlarm', {
            alarmName: "open-gateway-throttle-ddb-streaming-consumer-throttles",
            metric: throttleDdbStreamingConsumer.metricThrottles({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Ddb Streaming Consumer Throttles`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;
        */

        const throttleDdbStreamingDlq = new sqs.Queue(this, "xGOGW1throttleDdbStreamingDlq", {
            queueName: "throttle-ddb-streaming-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        const throttleDdbStreamPolicy = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                "dynamodb:DescribeStream",
                "dynamodb:GetRecords",
                "dynamodb:GetShardIterator",
                "dynamodb:ListStreams"
            ],
            resources: [`${this.throttleDdb.tableArn}/stream/*`],
        })
        throttleDdbStreamingConsumer.addToRolePolicy(throttleDdbStreamPolicy)

        const throttleSourceMapping = new lambda.EventSourceMapping(this, 'ThrottleSourceMapping', {
            startingPosition: lambda.StartingPosition.TRIM_HORIZON,
            batchSize: 5,
            target: throttleDdbStreamingConsumer,
            eventSourceArn: this.throttleDdb.tableStreamArn,
            bisectBatchOnError: true,
            retryAttempts: 3,
            onFailure: new lambdaEventSources.SqsDlq(throttleDdbStreamingDlq),
            enabled: true,            
            filters: [
                lambda.FilterCriteria.filter({
                    eventName: lambda.FilterRule.isEqual('REMOVE')
                })
            ]
        })
        
        throttleDdbStreamingConsumer.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminEnableUser',
            ],
            resources: [
                `arn:aws:cognito-idp:${props.targetRegion}:${props.targetAccountId}:userpool/${props.mobileUserPoolId}`,
                `arn:aws:cognito-idp:${props.targetRegion}:${props.targetAccountId}:userpool/${props.webUserPoolId}`,
            ]
        }));

        throttleDdbStreamingConsumer.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));
    }

    private createThrottleEventsHandler(props: ThrottlingMechanismStackProps, userPhoneInfoLayer: lambda.ILayerVersion, throttlingLayer: lambda.LayerVersion, centralAlarmTopic: sns.ITopic): lambdaNodeJS.NodejsFunction {
        const throttleEventsHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1ThrottleEventsHandler', {
            functionName: 'xGOGW1ThrottleEventsHandler',
            entry: 'alarms/lambda/throttle_events/throttleEventsHandler.ts',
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
                MOBILE_USER_POOL_ID: props.mobileUserPoolId,
                WEB_USER_POOL_ID: props.webUserPoolId,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1ThrottleEventsHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1ThrottleEventsHandlerHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [userPhoneInfoLayer, throttlingLayer]
        });

        /*
        new cloudwatch.Alarm(this, 'xGOGW1ThrottleEventsHandlerDurationAlarm', {
            alarmName: "open-gateway-throttle-events-handler-duration",
            metric: throttleEventsHandler.metricDuration({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 5000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Events Handler duration`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1ThrottleEventsHandlerErrorsAlarm', {
            alarmName: "open-gateway-throttle-events-handler-errors",
            metric: throttleEventsHandler.metricErrors({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 20,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Events Handler errors`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1ThrottleEventsHandlerThrottlesAlarm', {
            alarmName: "open-gateway-throttle-events-handler-throttles",
            metric: throttleEventsHandler.metricThrottles({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Throttle Events Handler Throttles`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;
        */

        throttleEventsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminDisableUser',
                'cognito-idp:AdminUserGlobalSignOut'
            ],
            resources: [
                `arn:aws:cognito-idp:${props.targetRegion}:${props.targetAccountId}:userpool/${props.mobileUserPoolId}`,
                `arn:aws:cognito-idp:${props.targetRegion}:${props.targetAccountId}:userpool/${props.webUserPoolId}`,
            ]
        }));

        throttleEventsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:UpdateItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        throttleEventsHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        const eventSource = new SqsEventSource(this.throttleEventsQueue, {
            batchSize: 1,
            maxConcurrency: 2,
            enabled: true,
        });
        throttleEventsHandler.addEventSource(eventSource)

        this.throttleEventsQueue.grantConsumeMessages(throttleEventsHandler)

        return throttleEventsHandler
    }
}