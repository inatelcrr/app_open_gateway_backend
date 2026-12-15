import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as logs from "aws-cdk-lib/aws-logs"
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import { getCorsConfig } from "../../config/cors-config";

//TODO: feature-418 - create the demo marketing report handler, in another stack, with the demo marketing lambda layer
//TODO: feature-418 - create the Lambda authorizer to authorize ADMIN operations - https://dev.to/aws-builders/using-cognito-groups-to-control-access-to-api-endpoints-346g
//TODO: feature-418 - create the demo marketing report resource to the API Gateway
export interface ApiGatewayWebProps extends StackProps {
    stack: Stack;    
    associateNumberHandler: lambda.Function;
    shortenerHandler: lambda.Function;
    kycMatcherHandler: lambda.Function;
    locationServiceHandler: lambda.Function;
    carrierLookupHandler: lambda.Function;
    accountDeletionHandler: lambda.Function;
    deviceStatusRoamingHandler: lambda.Function;
    scamSignalHandler: lambda.Function;
    deviceLocationVerificationHandler: lambda.Function;
    userPool: cognito.UserPool;
    centralAlarmTopic: sns.ITopic;
    branchName: string;
    targetAmplifyAppId: string;
}

export class ApiGatewayWeb {
    readonly apiGatewayWeb: apigateway.RestApi;
    private readonly corsOptions: apigateway.CorsOptions;

    private static readonly API_GATEWAY_WEB_LOG_GROUP_NAME = 'ApiGatewayWebGroup';
    private static readonly API_GATEWAY_WEB_NAME = 'ApiGatewayWeb';
    private static readonly API_GATEWAY_WEB_KYC_MATCHER_RESOURCE = 'kyc-match';

    //These resources are not being used
    //private static readonly API_GATEWAY_WEB_ASSOCIATE_NUMBER_RESOURCE = 'associate-number';
    //private static readonly API_GATEWAY_WEB_QR_CODE_SHORTENER_RESOURCE = 'qrcode';
    //private static readonly API_GATEWAY_WEB_LOCATION_SERVICE_RESOURCE = 'location-service';
    //private static readonly API_GATEWAY_WEB_CARRIER_LOOKUP_RESOURCE = 'carrier-lookup';
    //private static readonly API_GATEWAY_WEB_ACCOUNT_DELETION_RESOURCE = 'account-deletion';
    //private static readonly API_GATEWAY_WEB_DEVICE_STATUS_ROAMING_RESOURCE = 'device-status-roaming';
    //private static readonly API_GATEWAY_WEB_SCAM_SIGNAL_RESOURCE = 'scam-signal';
    //private static readonly API_GATEWAY_WEB_DEVICE_LOCATION_VERIFICATION_RESOURCE = 'device-location-verification';

    constructor(props: ApiGatewayWebProps) {
        const corsConfig = getCorsConfig(props.branchName, props.targetAmplifyAppId);
        this.corsOptions = {
            allowOrigins: corsConfig.allowedOrigins,
            allowMethods: corsConfig.allowedMethods,
            allowHeaders: corsConfig.allowedHeaders
        };

        this.apiGatewayWeb = this.createApiGatewayWeb(props);

        this.createApiGatewayWebKycMatcherResource(props);

        //These resources are not being used
        /*
        this.createApiGatewayWebAssociateNumberResource(props);
        this.createQRCodeShortenerResource(props);
        this.getLocationServiceGeocodeResource(props);
        this.getCarrierLookupResource(props);
        this.getAccountDeletionResource(props);
        this.getDeviceStatusRoamingResource(props);
        this.getScamSignalResource(props);
        this.getDeviceLocationVerificationResource(props);
        */

        new ssm.StringParameter(props.stack, 'xGOGW1ApiGatewayWebUrl', {
            parameterName: '/lambda/xg-open-gateway/api-gateway-web-url',
            stringValue: this.apiGatewayWeb.url,
            description: 'Open Gateway Web API URL'
        });
    }

    private createApiGatewayWeb(props: ApiGatewayWebProps): apigateway.RestApi {
        const logGroup = new logs.LogGroup(props.stack, ApiGatewayWeb.API_GATEWAY_WEB_LOG_GROUP_NAME, {
            logGroupName: ApiGatewayWeb.API_GATEWAY_WEB_LOG_GROUP_NAME,
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY
        });

        const api = new apigateway.RestApi(props.stack, ApiGatewayWeb.API_GATEWAY_WEB_NAME, {
            restApiName: ApiGatewayWeb.API_GATEWAY_WEB_NAME,
            description: ApiGatewayWeb.API_GATEWAY_WEB_NAME,
            cloudWatchRole: true,
            defaultCorsPreflightOptions: this.corsOptions,
            deployOptions: {
                stageName: props.branchName,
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
            },            
        });

        api.addGatewayResponse('Default4XX', {
            type: apigateway.ResponseType.DEFAULT_4XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })


        api.addGatewayResponse('Default5XX', {
            type: apigateway.ResponseType.DEFAULT_5XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })

        new cloudwatch.Alarm(props.stack, 'ApiGatewayWeb4xxAlarm', {
            alarmName: "open-gateway-web-api-4xx",
            metric: api.metricClientError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branchName.toUpperCase()} - 4XX errors on Web API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;


        new cloudwatch.Alarm(props.stack, 'ApiGatewayWeb5xxAlarm', {
            alarmName: "open-gateway-web-api-5xx",
            metric: api.metricServerError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 5,
            evaluationPeriods: 1,
            alarmDescription: `${props.branchName.toUpperCase()} - 5XX errors on Web API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.stack, 'ApiGatewayWebLatencyAlarm', {
            alarmName: "open-gateway-web-api-latency",
            metric: api.metricLatency({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 8000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branchName.toUpperCase()} - High latency on Web API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));

        return api;
    }

    private createApiGatewayWebKycMatcherResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'KycMatcherAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const kycMatchResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_KYC_MATCHER_RESOURCE);

        const kycMatchValidator = new apigateway.RequestValidator(props.stack, "KYCMatchValidator", {
            restApi: this.apiGatewayWeb,
            requestValidatorName: "KYC Match validator",
            validateRequestBody: true,
            validateRequestParameters: true
        });

        const kycMatchModel = new apigateway.Model(props.stack, "KYCMatchModel", {
            modelName: "KYCMatchModel",
            restApi: this.apiGatewayWeb,
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    name: { type: apigateway.JsonSchemaType.STRING },
                    birthdate: { type: apigateway.JsonSchemaType.STRING },
                    idDocument: { type: apigateway.JsonSchemaType.STRING },
                    email: { type: apigateway.JsonSchemaType.STRING },
                    gender: { type: apigateway.JsonSchemaType.STRING },
                    country: { type: apigateway.JsonSchemaType.STRING },
                    region: { type: apigateway.JsonSchemaType.STRING },
                    locality: { type: apigateway.JsonSchemaType.STRING },
                    postalCode: { type: apigateway.JsonSchemaType.STRING },
                    streetName: { type: apigateway.JsonSchemaType.STRING },
                    streetNumber: { type: apigateway.JsonSchemaType.STRING },
                    houseNumberExtension: { type: apigateway.JsonSchemaType.STRING },
                    address: { type: apigateway.JsonSchemaType.STRING },
                    familyNameAtBirth: { type: apigateway.JsonSchemaType.STRING },
                    familyName: { type: apigateway.JsonSchemaType.STRING },
                    middleNames: { type: apigateway.JsonSchemaType.STRING },
                    nameKanaHankaku: { type: apigateway.JsonSchemaType.STRING },
                    nameKanaZenkaku: { type: apigateway.JsonSchemaType.STRING },
                },
            }
        });

        kycMatchResource.addMethod("POST", new apigateway.LambdaIntegration(props.kycMatcherHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: write method requires 'write' (API Gateway OR semantics would otherwise accept read-only).
            authorizationScopes: ['write'],
            requestValidator: kycMatchValidator,
            requestModels: {
                "application/json": kycMatchModel
            },
        });
    }

    //These resources are not being used
    /*
    private createApiGatewayWebAssociateNumberResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'AssociateNumberAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const associateNumberResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_ASSOCIATE_NUMBER_RESOURCE);

        const requestModel = this.apiGatewayWeb.addModel('AssociateNumberModel', {
            contentType: 'application/json',
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    phoneNumber: { type: apigateway.JsonSchemaType.STRING },
                    authorizationCodeFlow: { type: apigateway.JsonSchemaType.STRING }
                },
                required: ['phoneNumber', 'authorizationCodeFlow']
            }
        });

        props.userPool.userPoolProviderName
        associateNumberResource.addMethod('POST', new apigateway.LambdaIntegration(props.associateNumberHandler), {
            authorizer: authorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write'],
            requestModels: { 'application/json': requestModel },
            requestValidatorOptions: {
                validateRequestBody: true
            }
        });
    }
    */

    /*
    private createQRCodeShortenerResource(props: ApiGatewayWebProps) {
        const qrcodeResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_QR_CODE_SHORTENER_RESOURCE);
        const transactionResource = qrcodeResource.addResource('{transactionId}');

        transactionResource.addMethod('GET', new apigateway.LambdaIntegration(props.shortenerHandler), {
            authorizationType: apigateway.AuthorizationType.NONE
        });
    }
    */

    /*
    private getLocationServiceGeocodeResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'LocationServiceAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const locationServiceResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_LOCATION_SERVICE_RESOURCE);

        const locationServiceModel = new apigateway.Model(props.stack, "LocationServiceModel", {
            modelName: "LocationServiceModel",
            restApi: this.apiGatewayWeb,
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    country: { type: apigateway.JsonSchemaType.STRING },
                    state: { type: apigateway.JsonSchemaType.STRING },
                    city: { type: apigateway.JsonSchemaType.STRING },
                    neighborhood: { type: apigateway.JsonSchemaType.STRING },
                    postalCode: { type: apigateway.JsonSchemaType.STRING },
                    streetName: { type: apigateway.JsonSchemaType.STRING },
                    streetNumber: { type: apigateway.JsonSchemaType.STRING },
                    houseNumberExtension: { type: apigateway.JsonSchemaType.STRING },
                },
            }
        });

        locationServiceResource.addMethod("POST", new apigateway.LambdaIntegration(props.locationServiceHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write'],
            requestModels: {
                "application/json": locationServiceModel
            },
        });
    }
    */

    /*
    private getCarrierLookupResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'CarrierLookupAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const carrierLookupResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_CARRIER_LOOKUP_RESOURCE);

        const carrierLookupModel = new apigateway.Model(props.stack, "CarrierLookupModel", {
            modelName: "CarrierLookupModel",
            restApi: this.apiGatewayWeb,
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    phoneNumber: { type: apigateway.JsonSchemaType.STRING },
                },
                required: ["phoneNumber"]
            }
        });

        carrierLookupResource.addMethod("POST", new apigateway.LambdaIntegration(props.carrierLookupHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write'],
            requestModels: {
                "application/json": carrierLookupModel
            },
        });
    }
    */

    /*
    private getAccountDeletionResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'AccountDeletionAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const accountDeletionResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_ACCOUNT_DELETION_RESOURCE);

        accountDeletionResource.addMethod("DELETE", new apigateway.LambdaIntegration(props.accountDeletionHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: write method (DELETE) requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write'],
        });
    }
    */

    /*
    private getDeviceStatusRoamingResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'DeviceStatusRoamingAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const deviceStatusRoamingResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_DEVICE_STATUS_ROAMING_RESOURCE);
        deviceStatusRoamingResource.addMethod("GET", new apigateway.LambdaIntegration(props.deviceStatusRoamingHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: read method (GET) requires only 'read'.
            authorizationScopes: ['read'],
        });
    }
    */

    /*
    private getScamSignalResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'ScamSignalAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const scamSignalResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_SCAM_SIGNAL_RESOURCE);
        scamSignalResource.addMethod("GET", new apigateway.LambdaIntegration(props.scamSignalHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer,
            // R10: read method (GET) requires only 'read'.
            authorizationScopes: ['read'],
        });
    }
    */

    /*
    private getDeviceLocationVerificationResource(props: ApiGatewayWebProps) {
        const authorizer = new apigateway.CognitoUserPoolsAuthorizer(props.stack, 'DeviceLocationVerificationAuthorizer', {
            cognitoUserPools: [props.userPool]
        });

        const deviceLocationVerificationResource = this.apiGatewayWeb.root.addResource(ApiGatewayWeb.API_GATEWAY_WEB_DEVICE_LOCATION_VERIFICATION_RESOURCE);

        deviceLocationVerificationResource.addMethod("POST", new apigateway.LambdaIntegration(props.deviceLocationVerificationHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: authorizer
        });
    }
    */
}