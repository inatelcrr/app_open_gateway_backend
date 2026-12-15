import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as logs from "aws-cdk-lib/aws-logs"
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import { Construct } from "constructs";
import { getCorsConfig } from "../../../config/cors-config";

export interface AuthorizationCodeApiGatewayProps extends StackProps {
    branch: string;
    targetAmplifyAppId: string;
    authorizationCodeCallbackAlias: lambda.Alias
    authorizationCodeTransactionAlias: lambda.Alias
    authorizationCodeTransactionCdsAlias: lambda.Alias
    urlShortenerCdsAlias: lambda.Alias
}

export class AuthorizationCodeApiGateway extends Stack {
    readonly authorizationCodeApiGateway: apigateway.RestApi

    private readonly corsOptions: apigateway.CorsOptions;

    private static readonly AUTHORIZATION_CODE_API_GW_LOG_GROUP_NAME = '/aws/api/xGOGW1AuthorizationCodeAPIGW3';
    private static readonly AUTHORIZATION_CODE_API_GATEWAY_NAME = 'xGOGW1AuthorizationCodeAPIGW';
    private static readonly AUTHORIZATION_CODE_CALLBACK_RESOURCE = 'authorizationcodecallback';
    private static readonly AUTHORIZATION_CODE_TRANSACTIONS_RESOURCE = 'authorizationcodetransactions';
    private static readonly AUTHORIZATION_CODE_TRANSACTIONS_CDS_RESOURCE = 'authorizationcodetransactionscds';
    private static readonly AUTHORIZATION_CODE_URL_SHORTENER_CDS_RESOURCE = 'authorizationcodeurlshortenercds';

    constructor(scope: Construct, id: string, props: AuthorizationCodeApiGatewayProps) {
        super(scope, id, props);

        const corsConfig = getCorsConfig(props.branch, props.targetAmplifyAppId, this.account);
        this.corsOptions = {
            allowOrigins: corsConfig.allowedOrigins,
            allowMethods: corsConfig.allowedMethods,
            allowHeaders: corsConfig.allowedHeaders,
        };

        this.authorizationCodeApiGateway = this.createAuthorizationCodeCallbackApiGateway(props);

        this.createAuthorizationCodeCallbackResource(props, this.authorizationCodeApiGateway);
        this.createAuthorizationCodeTransactionResource(props, this.authorizationCodeApiGateway);

        this.createAuthorizationCodeTransactionCdsResource({
            props: props,
        })

        this.createUrlShortenerHandlerCdsResource({
            props: props
        })
    }

    private createAuthorizationCodeCallbackResource(props: AuthorizationCodeApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.authorizationCodeCallbackAlias, {
            requestParameters: {
                'integration.request.header.requestId': 'method.request.header.requestId',
                'integration.request.querystring.code': 'method.request.querystring.code',
                'integration.request.querystring.state': 'method.request.querystring.state',
                'integration.request.querystring.error': 'method.request.querystring.error',
                'integration.request.querystring.error_description': 'method.request.querystring.error_description'
            }
        });

        const authorizationCodecallbackResource = api.root.addResource(AuthorizationCodeApiGateway.AUTHORIZATION_CODE_CALLBACK_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions,
        });

        authorizationCodecallbackResource.addMethod('GET', lambdaIntegration, {
            requestParameters: {
                'method.request.header.requestId': false,
                'method.request.querystring.code': false,
                'method.request.querystring.state': true,
                'method.request.querystring.error': false,
                'method.request.querystring.error_description': false
            },
            requestValidatorOptions: {
                validateRequestParameters: true
            },
        });
    }

    private createAuthorizationCodeTransactionResource(props: AuthorizationCodeApiGatewayProps, api: apigateway.RestApi) {
        const requestModel = api.addModel('AuthorizationCodeTransactionRequest', {
            modelName: 'AuthorizationCodeTransactionRequest',
            contentType: 'application/json',
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    phoneNumber: {
                        type: apigateway.JsonSchemaType.STRING
                    },
                    deviceType: {
                        type: apigateway.JsonSchemaType.STRING,
                        enum: ["WEB", "ANDROID", "IOS"],
                        default: "WEB"
                    }
                },
                required: ['phoneNumber']
            }
        });

        const lambdaIntegration = new apigateway.LambdaIntegration(props.authorizationCodeTransactionAlias, {
            requestParameters: {
                'integration.request.header.requestId': 'method.request.header.requestId'
            }
        });

        const authorizationCodeTransactionsResource = api.root.addResource(AuthorizationCodeApiGateway.AUTHORIZATION_CODE_TRANSACTIONS_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions,
        });

        authorizationCodeTransactionsResource.addMethod('POST', lambdaIntegration, {
            requestParameters: {
                'method.request.header.requestId': false
            },
            requestModels: {
                'application/json': requestModel
            },
            requestValidatorOptions: {
                validateRequestBody: true
            }
        });
    }

    private createAuthorizationCodeCallbackApiGateway(props: AuthorizationCodeApiGatewayProps) {
        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
        const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const logGroup = new logs.LogGroup(this, AuthorizationCodeApiGateway.AUTHORIZATION_CODE_API_GW_LOG_GROUP_NAME, {
            logGroupName: AuthorizationCodeApiGateway.AUTHORIZATION_CODE_API_GW_LOG_GROUP_NAME,
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY
        });
        const authorizationCodeApiGateway = new apigateway.RestApi(this, AuthorizationCodeApiGateway.AUTHORIZATION_CODE_API_GATEWAY_NAME, {
            restApiName: AuthorizationCodeApiGateway.AUTHORIZATION_CODE_API_GATEWAY_NAME,
            description: AuthorizationCodeApiGateway.AUTHORIZATION_CODE_API_GATEWAY_NAME,
            cloudWatchRole: true,
            deployOptions: {
                stageName: props.branch,
                throttlingRateLimit: 500,
                throttlingBurstLimit: 500,
                accessLogDestination: new apigateway.LogGroupLogDestination(logGroup),
                accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields({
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
            }
        });

        authorizationCodeApiGateway.addGatewayResponse('Default4XX', {
            type: apigateway.ResponseType.DEFAULT_4XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })


        authorizationCodeApiGateway.addGatewayResponse('Default5XX', {
            type: apigateway.ResponseType.DEFAULT_5XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })

        new cloudwatch.Alarm(this, 'xGOGW1AuthorizationCodeAPIGW4xxAlarm', {
            alarmName: "open-gateway-authorization-code-api-4xx",
            metric: authorizationCodeApiGateway.metricClientError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - 4XX errors on authorization code API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;


        new cloudwatch.Alarm(this, 'xGOGW1AuthorizationCodeAPIGW5xxAlarm', {
            alarmName: "open-gateway-authorization-code-api-5xx",
            metric: authorizationCodeApiGateway.metricServerError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 5,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - 5XX errors on authorization code API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1AuthorizationCodeAPIGWLatencyAlarm', {
            alarmName: "open-gateway-authorization-code-api-latency",
            metric: authorizationCodeApiGateway.metricLatency({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 8000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - High latency on authorization code API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));

        new ssm.StringParameter(this, 'xGOGW1AuthorizationCodeApiGatewayUrl', {
            parameterName: '/lambda/layers/xg-open-gateway/authorization-code-api-gateway-url',
            stringValue: authorizationCodeApiGateway.url,
            description: 'Open Gateway Authorization Code Api Gateway URL'
        });

        new ssm.StringParameter(this, 'xGOGW1AuthorizationCodeApiGatewayRestApiId', {
            parameterName: '/lambda/layers/xg-open-gateway/authorization-code-api-gateway-rest-api-id',
            stringValue: authorizationCodeApiGateway.restApiId,
            description: 'Open Gateway Authorization Code Api Gateway Rest Api Id'
        });

        new ssm.StringParameter(this, 'xGOGW1AuthorizationCodeApiGatewayRootResourceId', {
            parameterName: '/lambda/layers/xg-open-gateway/authorization-code-api-gateway-root-resource-id',
            stringValue: authorizationCodeApiGateway.root.resourceId,
            description: 'Open Gateway Authorization Code Api Gateway Root Resource Id'
        });

        return authorizationCodeApiGateway;
    }

    private createAuthorizationCodeTransactionCdsResource(options: {
        props: AuthorizationCodeApiGatewayProps
    }) {
        const requestModel = this.authorizationCodeApiGateway.addModel('AuthorizationCodeCrossDeviceTransactionRequest', {
            modelName: 'AuthorizationCodeCrossDeviceTransactionRequest',
            contentType: 'application/json',
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    phoneNumber: {
                        type: apigateway.JsonSchemaType.STRING
                    },
                    deviceType: {
                        type: apigateway.JsonSchemaType.STRING,
                        enum: ["WEB", "ANDROID", "IOS"],
                        default: "WEB"
                    }
                },
                required: ['phoneNumber']
            }
        });

        const lambdaIntegration = new apigateway.LambdaIntegration(options.props.authorizationCodeTransactionCdsAlias, {
            requestParameters: {
                'integration.request.header.requestId': 'method.request.header.requestId'
            }
        });

        const authorizationCodeTransactionsResource = this.authorizationCodeApiGateway.root.addResource(AuthorizationCodeApiGateway.AUTHORIZATION_CODE_TRANSACTIONS_CDS_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions,
        });

        authorizationCodeTransactionsResource.addMethod('POST', lambdaIntegration, {
            requestParameters: {
                'method.request.header.requestId': false
            },
            requestModels: {
                'application/json': requestModel
            },
            requestValidatorOptions: {
                validateRequestBody: true
            }
        });

        const deleteAuthorizationCodeTransactionsResource = authorizationCodeTransactionsResource.addResource('{transactionId}', {
            defaultCorsPreflightOptions: this.corsOptions
        });

        deleteAuthorizationCodeTransactionsResource.addMethod('DELETE', lambdaIntegration, {
            requestParameters: {
                'method.request.header.requestId': false
            },
        })
    }

    private createUrlShortenerHandlerCdsResource(options: {
        props: AuthorizationCodeApiGatewayProps
    }) {
        const lambdaIntegration = new apigateway.LambdaIntegration(options.props.urlShortenerCdsAlias, {
            requestParameters: {
                'integration.request.header.requestId': 'method.request.header.requestId'
            }
        });

        const urlShortenerResource = this.authorizationCodeApiGateway.root.addResource(AuthorizationCodeApiGateway.AUTHORIZATION_CODE_URL_SHORTENER_CDS_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions,
        });
        const urlShortenerTransactionIdResource = urlShortenerResource.addResource('{transactionId}', {
            defaultCorsPreflightOptions: this.corsOptions
        });

        urlShortenerTransactionIdResource.addMethod('GET', lambdaIntegration, {
            requestParameters: {
                'method.request.header.requestId': false
            },
        });
    }
}