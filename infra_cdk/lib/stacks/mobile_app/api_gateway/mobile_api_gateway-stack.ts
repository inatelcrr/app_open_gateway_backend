import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from "aws-cdk-lib/aws-logs"
import * as cognito from "aws-cdk-lib/aws-cognito"
import { Construct } from "constructs";
import * as iam from 'aws-cdk-lib/aws-iam'
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as ssm from "aws-cdk-lib/aws-ssm"

import { getCorsConfig } from '../../../config/cors-config';

export interface MobileApiGatewayProps extends StackProps {
    branch: string;
    targetAmplifyAppId: string;

    userPhoneInfoHandler: lambdaNodeJS.NodejsFunction
    kycMatchHandler: lambdaNodeJS.NodejsFunction
    deleteUserPhoneHandler: lambdaNodeJS.NodejsFunction
    mobileOpenGatewayOperationsHandler: lambdaNodeJS.NodejsFunction
    authorizationCodeTransactionCdsHandler: lambdaNodeJS.NodejsFunction

    preSignUpAlias: lambda.Alias
    postConfirmationAlias: lambda.Alias
    verifyAuthChallengeResponseAlias: lambda.Alias
    createAuthChallengeAlias: lambda.Alias
    defineAuthChallengeAlias: lambda.Alias
    preAuthenticationAlias: lambda.Alias
    postAuthenticationAlias: lambda.Alias
    preTokenGenerationAlias: lambda.Alias

    demoWSAccessTicketAlias: lambda.Alias
    demoWSAccessTicketHandler: lambdaNodeJS.NodejsFunction

    genericDemo2Handler: lambdaNodeJS.NodejsFunction
    genericDemo3Handler: lambdaNodeJS.NodejsFunction
}

export class MobileApiGatewayStack extends Stack {
    readonly mobileApiGateway: apigateway.RestApi
    readonly mobileUserPoolClientId: string
    readonly mobilePool: cognito.UserPool

    private readonly corsOptions: apigateway.CorsOptions;

    private static readonly MOBILE_API_GW_LOG_GROUP_NAME = '/aws/api/xGOGW1MobileApiGW';
    private static readonly MOBILE_API_GATEWAY_NAME = 'xGOGW1MobileApiGW';
    private static readonly MOBILE_USER_POOL_NAME = 'xGOGW1MobilePool';
    private static readonly DOMAIN_PREFIX = 'xgogw1-mobile-svc';
    private static readonly MOBILE_WEB_CLIENT_NAME = 'xGOGW1MobileWebClient';
    
    //These resources are not being used
    //private static readonly MOBILE_ITEMS_RESOURCE = 'items';
    //private static readonly MOBILE_ITEMS_AUTHORIZER_NAME = 'xGOGW1ItemsAuthorizer';
    //private itemsAuthorizer: apigateway.CognitoUserPoolsAuthorizer
    //private static readonly ID_PARAM = '{id}';

    private static readonly MOBILE_USER_PHONES_INFO_RESOURCE = 'userphonesinfo';
    private static readonly MOBILE_USER_PHONE_INFO_AUTHORIZER_NAME = 'xGOGW1UserPhoneInfoAuthorizer';

    private static readonly MOBILE_KYC_MATCH_RESOURCE = 'kycmatch';
    private static readonly MOBILE_KYC_MATCH_AUTHORIZER_NAME = 'xGOGW1KycMatchAuthorizer';

    private static readonly MOBILE_OPERATIONS_RESOURCE = 'operations';
    private static readonly MOBILE_OPERATIONS_AUTHORIZER_NAME = 'xGOGW1OperationsAuthorizer';

    private static readonly MOBILE_DELETE_USER_PHONE_RESOURCE = 'deleteuserphone';

    private static readonly MOBILE_WS_DEMO_TICKET_RESOURCE = 'wsdemoticket';

    private static readonly MOBILE_GENERIC_DEMO2_RESOURCE = 'genericdemo2';
    private static readonly MOBILE_GENERIC_DEMO3_RESOURCE = 'genericdemo3';


    private userPhoneInfoAuthorizer: apigateway.CognitoUserPoolsAuthorizer
    private kycMatchAuthorizer: apigateway.CognitoUserPoolsAuthorizer
    private operationsAuthorizer: apigateway.CognitoUserPoolsAuthorizer

    constructor(scope: Construct, id: string, props: MobileApiGatewayProps) {
        super(scope, id, props);

        const centralAlarmTopicArn = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm')
        const centralAlarmTopic = sns.Topic.fromTopicArn(this, 'xGOGW1CentralAlarmTopicRef', centralAlarmTopicArn);

        const corsConfig = getCorsConfig(props.branch, props.targetAmplifyAppId);
        this.corsOptions = {
            allowOrigins: corsConfig.allowedOrigins,
            allowMethods: corsConfig.allowedMethods,
            allowHeaders: corsConfig.allowedHeaders,
        };

        this.mobileApiGateway = this.createMobileApiGateway(props, centralAlarmTopic);

        [this.mobileUserPoolClientId, this.mobilePool] = this.createCognitoAuth(props);

        const adminUserPolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["cognito-idp:AdminGetUser"],
            resources: [this.mobilePool.userPoolArn]
        })
        const adminUserPolicy = new iam.Policy(this, 'AdminGetUserPolicy', {
            statements: [adminUserPolicyStatement]
        })
        adminUserPolicy.attachToRole(<iam.Role>props.mobileOpenGatewayOperationsHandler.role)
        adminUserPolicy.attachToRole(<iam.Role>props.authorizationCodeTransactionCdsHandler.role)
        adminUserPolicy.attachToRole(<iam.Role>props.kycMatchHandler.role)

        const adminAddUserToGroupPolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["cognito-idp:AdminAddUserToGroup"],
            resources: [this.mobilePool.userPoolArn]
        })
        const adminAddUserToGroupPolicy = new iam.Policy(this, 'AdminAddUserToGroupPolicy', {
            statements: [adminAddUserToGroupPolicyStatement]
        })
        adminAddUserToGroupPolicy.attachToRole(<iam.Role>props.postConfirmationAlias.role)

        //These resources are not being used
        //this.createItemsResource(props, this.mobileApiGateway)

        this.createUserPhoneInfoResource(props, this.mobileApiGateway)

        this.createKycMatchResource(props, this.mobileApiGateway)

        this.createMobileOpenGatewayOperationsResource(props, this.mobileApiGateway)

        this.deleteUserPhoneResource(props, this.mobileApiGateway)

        this.createDemoWSAccessTicketResource(props, this.mobileApiGateway)

        this.createGenericDemo2Resource(props, this.mobileApiGateway)

        this.createGenericDemo3Resource(props, this.mobileApiGateway)
    }

    private createMobileOpenGatewayOperationsResource(props: MobileApiGatewayProps, mobileApiGateway: apigateway.RestApi) {
        const mobileOpenGatewayOperationsResource = mobileApiGateway.root.addResource(MobileApiGatewayStack.MOBILE_OPERATIONS_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        })

        mobileOpenGatewayOperationsResource.addMethod('GET', new apigateway.LambdaIntegration(props.mobileOpenGatewayOperationsHandler), {
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizer: this.operationsAuthorizer,
            authorizationScopes: ['read'],
            requestValidator: new apigateway.RequestValidator(this, "GetOperationsValidator", {
                restApi: mobileApiGateway,
                requestValidatorName: "GetOperationsValidator",
                validateRequestParameters: true,
            }),
            requestParameters: {
                "method.request.querystring.limit": true,
                "method.request.querystring.from": true,
                "method.request.querystring.to": true,
                "method.request.querystring.lastEvaluatedTimestamp": false,
            }
        })
    }

    private createMobileApiGateway(props: MobileApiGatewayProps, centralAlarmTopic: sns.ITopic) {
        const logGroup = new logs.LogGroup(this, MobileApiGatewayStack.MOBILE_API_GW_LOG_GROUP_NAME, {
            logGroupName: MobileApiGatewayStack.MOBILE_API_GW_LOG_GROUP_NAME,
            retention: logs.RetentionDays.ONE_MONTH,
            removalPolicy: RemovalPolicy.DESTROY
        });
        const mobileApiGateway = new apigateway.RestApi(this, MobileApiGatewayStack.MOBILE_API_GATEWAY_NAME, {
            restApiName: MobileApiGatewayStack.MOBILE_API_GATEWAY_NAME,
            description: MobileApiGatewayStack.MOBILE_API_GATEWAY_NAME,
            cloudWatchRole: true,
            defaultCorsPreflightOptions: this.corsOptions,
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

        mobileApiGateway.addGatewayResponse('Default4XX', {
            type: apigateway.ResponseType.DEFAULT_4XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })


        mobileApiGateway.addGatewayResponse('Default5XX', {
            type: apigateway.ResponseType.DEFAULT_5XX,
            responseHeaders: {
                'Access-Control-Allow-Origin': `'${this.corsOptions.allowOrigins[0]}'`,
                'Access-Control-Allow-Headers': `'${this.corsOptions.allowHeaders?.join(',') || ''}'`,
                'Access-Control-Allow-Methods': `'${this.corsOptions.allowMethods?.join(',') || ''}'`,
            }
        })

        new cloudwatch.Alarm(this, 'xGOGW1MobileApiGateway4xxAlarm', {
            alarmName: "open-gateway-mobile-api-4xx",
            metric: mobileApiGateway.metricClientError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - 4XX errors on Mobile API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;


        new cloudwatch.Alarm(this, 'xGOGW1MobileApiGateway5xxAlarm', {
            alarmName: "open-gateway-mobile-api-5xx",
            metric: mobileApiGateway.metricServerError({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 5,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - 5XX errors on Mobile API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));;

        new cloudwatch.Alarm(this, 'xGOGW1MobileApiGatewayLatencyAlarm', {
            alarmName: "open-gateway-mobile-api-latency",
            metric: mobileApiGateway.metricLatency({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 8000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - High latency on Mobile API Gateway`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(centralAlarmTopic));

        new ssm.StringParameter(this, 'xGOGW1MobileApiGatewayUrl', {
            parameterName: '/xg-open-gateway/mobile-api/url',
            stringValue: mobileApiGateway.url,
            description: 'Open Gateway Mobile Api Gateway URL'
        });

        return mobileApiGateway;
    }

    private createCognitoAuth(props: MobileApiGatewayProps): [string, cognito.UserPool] {
        const mobilePool = new cognito.UserPool(this, MobileApiGatewayStack.MOBILE_USER_POOL_NAME, {
            lambdaTriggers: {
                preSignUp: props.preSignUpAlias,
                postConfirmation: props.postConfirmationAlias,
                verifyAuthChallengeResponse: props.verifyAuthChallengeResponseAlias,
                createAuthChallenge: props.createAuthChallengeAlias,
                defineAuthChallenge: props.defineAuthChallengeAlias,
                preAuthentication: props.preAuthenticationAlias,
                postAuthentication: props.postAuthenticationAlias,
            },

            userPoolName: MobileApiGatewayStack.MOBILE_USER_POOL_NAME,
            removalPolicy: RemovalPolicy.DESTROY,
            selfSignUpEnabled: true,
            autoVerify: {
                phone: false
            },
            signInAliases: {
                phone: true
            },
        })

        mobilePool.addGroup('MobileUserGroup', {
            groupName: 'USER'
        });
        mobilePool.addGroup('MobileAdminGroup', {
            groupName: 'ADMIN'
        });

        new cognito.CfnUserPoolRiskConfigurationAttachment(this, 'RiskConfig', {
            userPoolId: mobilePool.userPoolId,
            clientId: 'ALL',
            accountTakeoverRiskConfiguration: {
                actions: {
                    highAction: { eventAction: 'BLOCK', notify: false },
                    mediumAction: { eventAction: 'MFA_IF_CONFIGURED', notify: false },
                    lowAction: { eventAction: 'NO_ACTION', notify: false }
                }
            },
            compromisedCredentialsRiskConfiguration: {
                actions: {
                    eventAction: 'BLOCK'
                }
            }
        });

        mobilePool.addTrigger(cognito.UserPoolOperation.PRE_TOKEN_GENERATION_CONFIG, props.preTokenGenerationAlias, cognito.LambdaVersion.V2_0);

        mobilePool.addDomain('MobileDomainV2', {
            cognitoDomain: {
                domainPrefix: `${MobileApiGatewayStack.DOMAIN_PREFIX}-${props.branch}`
            }
        })

        const mobileAppCient = mobilePool.addClient('mobile-web-client', {
            userPoolClientName: MobileApiGatewayStack.MOBILE_WEB_CLIENT_NAME,
            authFlows: {
                userPassword: true,
                custom: true,
                adminUserPassword: true
            },
            generateSecret: false,
            accessTokenValidity: Duration.minutes(15),
            idTokenValidity: Duration.minutes(15),
            refreshTokenValidity: Duration.days(30),
            preventUserExistenceErrors: true,
            writeAttributes: new cognito.ClientAttributes()
                .withCustomAttributes()
                .withStandardAttributes({
                    phoneNumber: false,
                    phoneNumberVerified: false
                })
        })

        const identityPool = new cognito.CfnIdentityPool(this, 'MobileIdentityPool', {
            allowUnauthenticatedIdentities: false,
            cognitoIdentityProviders: [{
                clientId: mobileAppCient.userPoolClientId,
                providerName: mobilePool.userPoolProviderName,
            }],
        });

        //These resources are not being used
        /*
        this.itemsAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, MobileApiGatewayStack.MOBILE_ITEMS_AUTHORIZER_NAME, {
            authorizerName: MobileApiGatewayStack.MOBILE_ITEMS_AUTHORIZER_NAME,
            cognitoUserPools: [mobilePool]
        })
        */

        this.userPhoneInfoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, MobileApiGatewayStack.MOBILE_USER_PHONE_INFO_AUTHORIZER_NAME, {
            authorizerName: MobileApiGatewayStack.MOBILE_USER_PHONE_INFO_AUTHORIZER_NAME,
            cognitoUserPools: [mobilePool]
        })

        this.kycMatchAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, MobileApiGatewayStack.MOBILE_KYC_MATCH_AUTHORIZER_NAME, {
            authorizerName: MobileApiGatewayStack.MOBILE_KYC_MATCH_AUTHORIZER_NAME,
            cognitoUserPools: [mobilePool]
        })

        this.operationsAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, MobileApiGatewayStack.MOBILE_OPERATIONS_AUTHORIZER_NAME, {
            authorizerName: MobileApiGatewayStack.MOBILE_OPERATIONS_AUTHORIZER_NAME,
            cognitoUserPools: [mobilePool]
        })

        new ssm.StringParameter(this, 'xGOGW1MobileUserPoolId', {
            parameterName: `/amplify/shared/${props.targetAmplifyAppId}/mobileUserPoolId`,
            stringValue: mobilePool.userPoolId,
            description: 'Mobile User Pool ID'
        });
        new ssm.StringParameter(this, 'xGOGW1MobileUserPoolId2', {
            parameterName: '/xg-open-gateway/mobile-api/mobileUserPoolId',
            stringValue: mobilePool.userPoolId,
            description: 'Mobile User Pool ID'
        });

        new ssm.StringParameter(this, 'xGOGW1MobileIdentityPoolId', {
            parameterName: `/amplify/shared/${props.targetAmplifyAppId}/mobileIdentityPoolId`,
            stringValue: identityPool.ref,
            description: 'Mobile Identity Pool ID'
        });

        new ssm.StringParameter(this, 'xGOGW1MobileUserPoolClientId', {
            parameterName: `/amplify/shared/${props.targetAmplifyAppId}/mobileUserPoolClientId`,
            stringValue: mobileAppCient.userPoolClientId,
            description: 'Mobile User Pool Client Id'
        });
        new ssm.StringParameter(this, 'xGOGW1MobileUserPoolClientId2', {
            parameterName: '/xg-open-gateway/mobile-api/mobileUserPoolClientId',
            stringValue: mobileAppCient.userPoolClientId,
            description: 'Mobile User Pool Client Id'
        });

        const authenticatedRole = new iam.Role(this, 'CognitoAuthRole', {
            assumedBy: new iam.FederatedPrincipal('cognito-identity.amazonaws.com', {
                StringEquals: { 'cognito-identity.amazonaws.com:aud': identityPool.ref },
                'ForAnyValue:StringLike': { 'cognito-identity.amazonaws.com:amr': 'authenticated' },
            }, 'sts:AssumeRoleWithWebIdentity'),
            inlinePolicies: {
                DenyAll: new iam.PolicyDocument({
                    statements: [new iam.PolicyStatement({
                        effect: iam.Effect.DENY,
                        actions: ['*'],
                        resources: ['*'],
                    })],
                }),
            },
        });

        const unauthenticatedRole = new iam.Role(this, 'CognitoUnauthRole', {
            assumedBy: new iam.FederatedPrincipal('cognito-identity.amazonaws.com', {
                StringEquals: { 'cognito-identity.amazonaws.com:aud': identityPool.ref },
                'ForAnyValue:StringLike': { 'cognito-identity.amazonaws.com:amr': 'unauthenticated' },
            }, 'sts:AssumeRoleWithWebIdentity'),
            inlinePolicies: {
                DenyAll: new iam.PolicyDocument({
                    statements: [new iam.PolicyStatement({
                        effect: iam.Effect.DENY,
                        actions: ['*'],
                        resources: ['*'],
                    })],
                }),
            },
        });

        new cognito.CfnIdentityPoolRoleAttachment(this, 'IdentityPoolRoleAttachment', {
            identityPoolId: identityPool.ref,
            roles: {
                authenticated: authenticatedRole.roleArn,
                unauthenticated: unauthenticatedRole.roleArn,
            },
        });

        new ssm.StringParameter(this, 'xGOGW1MobileAuthRoleArn', {
            parameterName: `/amplify/shared/${props.targetAmplifyAppId}/authRoleArn`,
            stringValue: authenticatedRole.roleArn,
            description: 'Mobile Auth Role ARN'
        });

        new ssm.StringParameter(this, 'xGOGW1MobileUnauthRoleArn', {
            parameterName: `/amplify/shared/${props.targetAmplifyAppId}/unauthRoleArn`,
            stringValue: unauthenticatedRole.roleArn,
            description: 'Mobile Unauth Role ARN'
        });

        return [mobileAppCient.userPoolClientId, mobilePool]
    }

    private createUserPhoneInfoResource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.userPhoneInfoHandler);

        const userPhonesInfoResource = api.root.addResource(MobileApiGatewayStack.MOBILE_USER_PHONES_INFO_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions,
        });

        userPhonesInfoResource.addMethod('GET', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['read']
        });
    }

    private createKycMatchResource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.kycMatchHandler);

        const kycMatchResource = api.root.addResource(MobileApiGatewayStack.MOBILE_KYC_MATCH_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        const kycMatchModel = api.addModel('KycMatchModel', {
            contentType: 'application/json',
            schema: {
                type: apigateway.JsonSchemaType.OBJECT,
                properties: {
                    transactionId: { type: apigateway.JsonSchemaType.STRING },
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
                    givenName: { type: apigateway.JsonSchemaType.STRING },
                    nameKanaZenkaku: { type: apigateway.JsonSchemaType.STRING },
                    nameKanaHankaku: { type: apigateway.JsonSchemaType.STRING }
                },
                required: ['transactionId']
            }
        });

        const requestValidator = api.addRequestValidator('KycMatchRequestValidator', {
            validateRequestBody: true,
            validateRequestParameters: false
        });

        kycMatchResource.addMethod('POST', lambdaIntegration, {
            authorizer: this.kycMatchAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            // R10: write method must require 'write'. API Gateway evaluates authorizationScopes
            // with OR semantics, so ['read','write'] would also accept a read-only token.
            authorizationScopes: ['write'],
            requestModels: {
                'application/json': kycMatchModel
            },
            requestValidator: requestValidator
        });

        kycMatchResource.addMethod('GET', lambdaIntegration, {
            authorizer: this.kycMatchAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['read'],
        });
    }

    //These resources are not being used
    /*
    private createItemsResource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.itemsHandler);

        const items = api.root.addResource(MobileApiGatewayStack.MOBILE_ITEMS_RESOURCE);
        const item = items.addResource(MobileApiGatewayStack.ID_PARAM, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        items.addMethod('GET', lambdaIntegration, {
            authorizer: this.itemsAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['admin', 'read']
        });
        item.addMethod('GET', lambdaIntegration, {
            authorizer: this.itemsAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['admin', 'read']
        });

        items.addMethod('POST', lambdaIntegration, {
            authorizer: this.itemsAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['admin']
        });
        item.addMethod('PUT', lambdaIntegration, {
            authorizer: this.itemsAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['admin']
        });
        item.addMethod('DELETE', lambdaIntegration, {
            authorizer: this.itemsAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['admin']
        });
    }
    */        

    private deleteUserPhoneResource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.deleteUserPhoneHandler);

        const deleteUserPhoneResource = api.root.addResource(MobileApiGatewayStack.MOBILE_DELETE_USER_PHONE_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        deleteUserPhoneResource.addMethod('DELETE', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['write']
        });

        const deleteUserPhonePolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminDeleteUser',
                'cognito-idp:AdminGetUser',
            ],
            resources: [this.mobilePool.userPoolArn]
        })
        const deleteUserPhonePolicy = new iam.Policy(this, 'DeleteUserPhonePolicy', {
            statements: [deleteUserPhonePolicyStatement]
        })
        deleteUserPhonePolicy.attachToRole(<iam.Role>props.deleteUserPhoneHandler.role)
    }

    private createDemoWSAccessTicketResource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.demoWSAccessTicketAlias);

        const demoWSAccessTicketResource = api.root.addResource(MobileApiGatewayStack.MOBILE_WS_DEMO_TICKET_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        demoWSAccessTicketResource.addMethod('POST', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write']
        });

        const demoWSAccessTicketPolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminGetUser',
            ],
            resources: [this.mobilePool.userPoolArn]
        })
        const demoWSAccessTicketPolicy = new iam.Policy(this, 'DemoWSAccessTicketPolicy', {
            statements: [demoWSAccessTicketPolicyStatement]
        })
        demoWSAccessTicketPolicy.attachToRole(<iam.Role>props.demoWSAccessTicketHandler.role)
    }

    private createGenericDemo2Resource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.genericDemo2Handler);

        const genericDemo2Resource = api.root.addResource(MobileApiGatewayStack.MOBILE_GENERIC_DEMO2_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        genericDemo2Resource.addMethod('GET', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            authorizationScopes: ['read']
        });

        genericDemo2Resource.addMethod('POST', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write']
        });

        const genericDemo2PolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminGetUser',
            ],
            resources: [this.mobilePool.userPoolArn]
        })
        const genericDemo2Policy = new iam.Policy(this, 'GenericDemo2Policy', {
            statements: [genericDemo2PolicyStatement]
        })
        genericDemo2Policy.attachToRole(<iam.Role>props.genericDemo2Handler.role)
    }

    private createGenericDemo3Resource(props: MobileApiGatewayProps, api: apigateway.RestApi) {
        const lambdaIntegration = new apigateway.LambdaIntegration(props.genericDemo3Handler);

        const genericDemo3Resource = api.root.addResource(MobileApiGatewayStack.MOBILE_GENERIC_DEMO3_RESOURCE, {
            defaultCorsPreflightOptions: this.corsOptions
        });

        genericDemo3Resource.addMethod('POST', lambdaIntegration, {
            authorizer: this.userPhoneInfoAuthorizer,
            authorizationType: apigateway.AuthorizationType.COGNITO,
            // R10: write method requires 'write' (OR semantics would otherwise accept read-only).
            authorizationScopes: ['write']
        });

        const genericDemo3PolicyStatement = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: [
                'cognito-idp:AdminGetUser',
            ],
            resources: [this.mobilePool.userPoolArn]
        })
        const genericDemo3Policy = new iam.Policy(this, 'GenericDemo3Policy', {
            statements: [genericDemo3PolicyStatement]
        })
        genericDemo3Policy.attachToRole(<iam.Role>props.genericDemo3Handler.role)
    }
}