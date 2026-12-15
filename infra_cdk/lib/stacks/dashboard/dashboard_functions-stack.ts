import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

export interface DashboardFunctionsStackProps extends StackProps {
    branch: string;
    userPool: cognito.UserPool;
    userPoolClient: cognito.UserPoolClient;
}

export class DashboardFunctionsStack extends Stack {
    public readonly authorizerFn: lambdaNodeJS.NodejsFunction;
    public readonly listSourceTagsFn: lambdaNodeJS.NodejsFunction;
    public readonly createSourceTagFn: lambdaNodeJS.NodejsFunction;
    public readonly tagAnalyticsFn: lambdaNodeJS.NodejsFunction;
    public readonly tagPhonesFn: lambdaNodeJS.NodejsFunction;

    // The control table name is a constructor-satisfying placeholder ONLY. OpenGatewayDemoService
    // reads process.env.DEMO_CONTROL_TABLE_NAME! at module load; leaving it unset would crash on
    // cold start. The dashboard handlers never call a control-table method and the table gets NO
    // IAM grant. The literal matches open_demos-stack.ts::createDemoControlDdb()
    // (new dynamodb.TableV2(this, 'xGOGW1DemoControlDdb', { tableName: 'xGOGW1DemoControlDdb', ... })).
    private static readonly DEMO_CONTROL_TABLE_NAME = "xGOGW1DemoControlDdb";
    private static readonly DEMO_MARKETING_TABLE_NAME = "xGOGW1DemoMarketingDdb";

    // Shared throttling mechanism (created by ThrottlingMechanismStack in the mobile stage and
    // already used by web_app): DynamoDB token bucket + throttle events queue. Imported by their
    // fixed names, the same way web_app's shared-resources-stack does.
    private static readonly THROTTLE_TABLE_NAME = "xGOGW1UserThrottle";
    private static readonly THROTTLE_QUEUE_NAME = "throttle-events";

    private throttlingLayer!: lambda.ILayerVersion;
    private throttleQueue!: sqs.IQueue;
    private throttleQueueUrl!: string;
    private userPoolId!: string;

    constructor(scope: Construct, id: string, props: DashboardFunctionsStackProps) {
        super(scope, id, props);

        this.userPoolId = props.userPool.userPoolId;
        this.throttlingLayer = lambda.LayerVersion.fromLayerVersionArn(
            this,
            "xGOGW1DashboardThrottlingLayerRef",
            ssm.StringParameter.valueForStringParameter(this, "/lambda/layers/xg-throttling/version-arn")
        );
        this.throttleQueue = sqs.Queue.fromQueueArn(
            this,
            "xGOGW1DashboardThrottleEventsQueueRef",
            `arn:aws:sqs:${this.region}:${this.account}:${DashboardFunctionsStack.THROTTLE_QUEUE_NAME}`
        );
        this.throttleQueueUrl = `https://sqs.${this.region}.amazonaws.com/${this.account}/${DashboardFunctionsStack.THROTTLE_QUEUE_NAME}`;

        const openGatewayDemoLayerArn = ssm.StringParameter.valueForStringParameter(
            this,
            "/lambda/layers/xg-open-gateway-demo/version-arn"
        );
        const openGatewayDemoLayer = lambda.LayerVersion.fromLayerVersionArn(
            this,
            "xGOGW1DashboardOpenGatewayDemoLayerRef",
            openGatewayDemoLayerArn
        );

        // Import the marketing table by name (it lives in a different stage). fromTableName yields
        // an ITableV2 that supports grantReadData/grantReadWriteData.
        const marketingTable = dynamodb.TableV2.fromTableName(
            this,
            "xGOGW1DashboardMarketingTableRef",
            DashboardFunctionsStack.DEMO_MARKETING_TABLE_NAME
        );

        // Authorizer (R10): verifies the Cognito id token; no DynamoDB access.
        this.authorizerFn = this.createFunction({
            id: "xGOGW1DashboardAuthorizerHandler",
            entry: "mobile_app/lambda/dashboard/dashboardAuthorizerHandler.ts",
            layer: openGatewayDemoLayer,
            timeout: Duration.seconds(30),
            environment: {
                USER_POOL_ID: props.userPool.userPoolId,
                WEB_CLIENT_ID: props.userPoolClient.userPoolClientId,
            },
        });

        this.listSourceTagsFn = this.createFunction({
            id: "xGOGW1DashboardListSourceTagsHandler",
            entry: "mobile_app/lambda/dashboard/listSourceTagsHandler.ts",
            layer: openGatewayDemoLayer,
            throttled: true,
            timeout: Duration.seconds(30),
        });
        marketingTable.grantReadData(this.listSourceTagsFn);

        this.createSourceTagFn = this.createFunction({
            id: "xGOGW1DashboardCreateSourceTagHandler",
            entry: "mobile_app/lambda/dashboard/createSourceTagHandler.ts",
            layer: openGatewayDemoLayer,
            throttled: true,
            timeout: Duration.seconds(30),
        });
        marketingTable.grantReadWriteData(this.createSourceTagFn);

        this.tagAnalyticsFn = this.createFunction({
            id: "xGOGW1DashboardTagAnalyticsHandler",
            entry: "mobile_app/lambda/dashboard/tagAnalyticsHandler.ts",
            layer: openGatewayDemoLayer,
            throttled: true,
            timeout: Duration.seconds(60),
        });
        marketingTable.grantReadData(this.tagAnalyticsFn);

        this.tagPhonesFn = this.createFunction({
            id: "xGOGW1DashboardTagPhonesHandler",
            entry: "mobile_app/lambda/dashboard/tagPhonesHandler.ts",
            layer: openGatewayDemoLayer,
            throttled: true,
            timeout: Duration.seconds(30),
        });
        marketingTable.grantReadData(this.tagPhonesFn);
    }

    private createFunction(options: {
        id: string;
        entry: string;
        layer: lambda.ILayerVersion;
        timeout: Duration;
        environment?: Record<string, string>;
        // When true the function is put behind the shared per-user throttling mechanism.
        throttled?: boolean;
    }): lambdaNodeJS.NodejsFunction {
        const fn = new lambdaNodeJS.NodejsFunction(this, options.id, {
            functionName: options.id,
            entry: options.entry,
            handler: "handler",
            runtime: lambda.Runtime.NODEJS_22_X,
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ["@aws-sdk/*", "opengatewaydemolayer", "throttlinglayer"],
            },
            memorySize: 512,
            timeout: options.timeout,
            environment: {
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: "1",
                DEMO_MARKETING_DDB_TABLE_NAME: DashboardFunctionsStack.DEMO_MARKETING_TABLE_NAME,
                DEMO_CONTROL_TABLE_NAME: DashboardFunctionsStack.DEMO_CONTROL_TABLE_NAME,
                ...options.environment,
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            logGroup: new logs.LogGroup(this, `${options.id}LogGroup`, {
                logGroupName: `/aws/lambda/${options.id}`,
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY,
            }),
            layers: options.throttled ? [options.layer, this.throttlingLayer] : [options.layer],
        });

        if (options.throttled) {
            // Same inputs web_app's throttled functions get (USER_THROTTLE_TABLE_NAME,
            // THROTTLE_EVENTS_QUEUE_URL) plus the pool id used in the bucket key.
            fn.addEnvironment("USER_POOL_ID", this.userPoolId);
            fn.addEnvironment("USER_THROTTLE_TABLE_NAME", DashboardFunctionsStack.THROTTLE_TABLE_NAME);
            fn.addEnvironment("THROTTLE_EVENTS_QUEUE_URL", this.throttleQueueUrl);

            // Least privilege: the token bucket only reads and writes its own row.
            fn.addToRolePolicy(
                new iam.PolicyStatement({
                    effect: iam.Effect.ALLOW,
                    actions: ["dynamodb:GetItem", "dynamodb:PutItem"],
                    resources: [
                        `arn:aws:dynamodb:${this.region}:${this.account}:table/${DashboardFunctionsStack.THROTTLE_TABLE_NAME}`,
                    ],
                })
            );
            this.throttleQueue.grantSendMessages(fn);
        }

        return fn;
    }
}
