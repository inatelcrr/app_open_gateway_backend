import { Stack, StackProps, Duration, RemovalPolicy, CfnOutput } from "aws-cdk-lib";
import * as apigatewayv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as apigatewayv2_integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as apigatewayv2_authorizers from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as logs from "aws-cdk-lib/aws-logs";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";
import { getDashboardCorsOrigins } from "../../config/cors-config";

export interface DashboardApiStackProps extends StackProps {
    branch: string;
    dashboardAppId: string;
    userPool: cognito.UserPool;
    userPoolClient: cognito.UserPoolClient;
    authorizerFn: lambdaNodeJS.NodejsFunction;
    listSourceTagsFn: lambdaNodeJS.NodejsFunction;
    createSourceTagFn: lambdaNodeJS.NodejsFunction;
    tagAnalyticsFn: lambdaNodeJS.NodejsFunction;
    tagPhonesFn: lambdaNodeJS.NodejsFunction;
}

export class DashboardApiStack extends Stack {
    constructor(scope: Construct, id: string, props: DashboardApiStackProps) {
        super(scope, id, props);

        const allowedOrigins = getDashboardCorsOrigins(props.branch, props.dashboardAppId);

        const httpApi = new apigatewayv2.HttpApi(this, "xGOGW1DashboardHttpApi", {
            apiName: "xGOGW1DashboardHttpApi",
            description: "xGOGW1 marketing dashboard read/anonymization API",
            corsPreflight: {
                allowOrigins: allowedOrigins,
                allowMethods: [
                    apigatewayv2.CorsHttpMethod.GET,
                    apigatewayv2.CorsHttpMethod.POST,
                    apigatewayv2.CorsHttpMethod.OPTIONS,
                ],
                allowHeaders: ["Authorization", "Content-Type"],
                // No allowCredentials: bearer-token auth, not cookie-ambient.
            },
        });

        // R10: gateway Lambda REQUEST authorizer (verifies the Cognito id token, denies the write
        // route for dashboard-readonly members). No results cache so a permission change is not
        // stale.
        const authorizer = new apigatewayv2_authorizers.HttpLambdaAuthorizer(
            "xGOGW1DashboardLambdaAuthorizer",
            props.authorizerFn,
            {
                authorizerName: "xGOGW1DashboardLambdaAuthorizer",
                identitySource: ["$request.header.Authorization"],
                resultsCacheTtl: Duration.seconds(0),
            }
        );

        httpApi.addRoutes({
            path: "/source-tags",
            methods: [apigatewayv2.HttpMethod.GET],
            integration: new apigatewayv2_integrations.HttpLambdaIntegration(
                "xGOGW1DashboardListSourceTagsIntegration",
                props.listSourceTagsFn
            ),
            authorizer,
        });

        httpApi.addRoutes({
            path: "/source-tags",
            methods: [apigatewayv2.HttpMethod.POST],
            integration: new apigatewayv2_integrations.HttpLambdaIntegration(
                "xGOGW1DashboardCreateSourceTagIntegration",
                props.createSourceTagFn
            ),
            authorizer,
        });

        httpApi.addRoutes({
            path: "/source-tags/{tag}/analytics",
            methods: [apigatewayv2.HttpMethod.GET],
            integration: new apigatewayv2_integrations.HttpLambdaIntegration(
                "xGOGW1DashboardTagAnalyticsIntegration",
                props.tagAnalyticsFn
            ),
            authorizer,
        });

        httpApi.addRoutes({
            path: "/source-tags/{tag}/phones",
            methods: [apigatewayv2.HttpMethod.GET],
            integration: new apigatewayv2_integrations.HttpLambdaIntegration(
                "xGOGW1DashboardTagPhonesIntegration",
                props.tagPhonesFn
            ),
            authorizer,
        });

        // Access logging to a dedicated LogGroup (escape hatch on the default stage's CfnStage).
        const accessLogGroup = new logs.LogGroup(this, "xGOGW1DashboardHttpApiAccessLogGroup", {
            logGroupName: "/aws/apigateway/xGOGW1DashboardHttpApi",
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY,
        });

        const defaultStage = httpApi.defaultStage?.node.defaultChild as
            | apigatewayv2.CfnStage
            | undefined;
        if (defaultStage) {
            // Stage-level throttling with the same limits as web_app's REST API stage
            // (throttlingRateLimit/BurstLimit 500). The per-user token bucket in each handler is
            // the fine-grained limiter; this caps the whole API (including authorizer invocations
            // from unauthenticated callers).
            defaultStage.defaultRouteSettings = {
                throttlingRateLimit: 500,
                throttlingBurstLimit: 500,
            };
            defaultStage.accessLogSettings = {
                destinationArn: accessLogGroup.logGroupArn,
                format: JSON.stringify({
                    requestId: "$context.requestId",
                    httpMethod: "$context.httpMethod",
                    routeKey: "$context.routeKey",
                    status: "$context.status",
                    protocol: "$context.protocol",
                    responseLength: "$context.responseLength",
                    requestTime: "$context.requestTime",
                    ip: "$context.identity.sourceIp",
                }),
            };
        }

        new ssm.StringParameter(this, "xGOGW1DashboardApiUrlParam", {
            parameterName: "/xg-open-gateway/dashboard/api-url",
            stringValue: httpApi.apiEndpoint,
            description: "Dashboard HTTP API endpoint URL",
        });

        new CfnOutput(this, "xGOGW1DashboardApiUrlOutput", {
            value: httpApi.apiEndpoint,
            description: "Dashboard HTTP API endpoint URL",
        });
    }
}
