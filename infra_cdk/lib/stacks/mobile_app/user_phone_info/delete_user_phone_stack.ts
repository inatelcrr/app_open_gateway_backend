import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda"
import * as lambdaNodeJS from "aws-cdk-lib/aws-lambda-nodejs"
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import * as iam from "aws-cdk-lib/aws-iam"
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as sqs from "aws-cdk-lib/aws-sqs"
import { Construct } from "constructs";

export interface DeleteUserPhoneFunctionsStackProps extends StackProps {
    branch: string;
    userPhoneInfoDdb: dynamob.TableV2;
    authorizationCodeTransactionDdb: dynamob.TableV2;
    mobileOpenGatewayOperationsDdb: dynamob.TableV2;
    throttleDdb: dynamob.TableV2
    throttleEventsQueue: sqs.Queue
    kycMatchDdb: dynamob.TableV2;
    targetAmplifyAppId: string;
    targetAppSyncId: string;
    mobileUserPoolId: string;
}


export class DeleteUserPhoneFunctionsStack extends Stack {
    readonly deleteUserPhoneHandler: lambdaNodeJS.NodejsFunction;

    constructor(scope: Construct, id: string, props: DeleteUserPhoneFunctionsStackProps) {
        super(scope, id, props);

        const deleteUserPhoneLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-delete-user-phone/version-arn");
        const deleteUserPhoneLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1DeleteUserPhoneLayerRef", deleteUserPhoneLayerArn);

        const userPhoneInfoLayerAyn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-user-phone-info/version-arn");
        const userPhoneInfoLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1UserPhoneInfoLayerRef", userPhoneInfoLayerAyn);

        const throttlingLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-throttling/version-arn")
        const throttlingLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1ThrottlingLayerRef", throttlingLayerArn)

        const authorizationCodeTransactionLayerArn = ssm.StringParameter
            .valueForStringParameter(this, "/lambda/layers/xg-authorization-code/version-arn")
        const authorizationCodeTransactionLayer = lambda.LayerVersion
            .fromLayerVersionArn(this, "xGOGW1AuthorizationCodeTransactionLayerRef", authorizationCodeTransactionLayerArn)

        this.deleteUserPhoneHandler = this.createDeleteUserPhoneHandler(
            props,
            deleteUserPhoneLayer,
            userPhoneInfoLayer,
            throttlingLayer,
            authorizationCodeTransactionLayer
        );

        
    }
    
    //TODO: feature-556 - delete the scope from the authorization code transaction DDB
    private createDeleteUserPhoneHandler(
        props: DeleteUserPhoneFunctionsStackProps,
        deleteUserPhoneLayer: lambda.ILayerVersion,
        userPhoneInfoLayer: lambda.ILayerVersion,
        throttlingLayer: lambda.ILayerVersion,
        authorizationCodeTransactionLayer: lambda.ILayerVersion,
    ): lambdaNodeJS.NodejsFunction {
        const appSyncId = props.targetAppSyncId;

        const amplifyOperationsTableName = `Operations-${appSyncId}-NONE`;
        const amplifyAssociatedDevicesTableName = `AssociatedDevices-${appSyncId}-NONE`;
        const amplifyOpenGatewayTempEventsTableName = `OpenGatewayTempEvents-${appSyncId}-NONE`;
        const amplifyUserCompleteRegistrationTableName = `UserCompleteRegistration-${appSyncId}-NONE`;
        const demoMarketingDdbTableName = 'xGOGW1DemoMarketingDdb';

        const amplifyTableArns = [
            `arn:aws:dynamodb:${this.region}:${this.account}:table/${amplifyOperationsTableName}`,
            `arn:aws:dynamodb:${this.region}:${this.account}:table/${amplifyAssociatedDevicesTableName}`,
            `arn:aws:dynamodb:${this.region}:${this.account}:table/${amplifyOpenGatewayTempEventsTableName}`,
            `arn:aws:dynamodb:${this.region}:${this.account}:table/${amplifyUserCompleteRegistrationTableName}`,
            `arn:aws:dynamodb:${this.region}:${this.account}:table/${demoMarketingDdbTableName}`,
        ];

        const deleteUserPhoneHandler = new lambdaNodeJS.NodejsFunction(this, 'xGOGW1DeleteUserPhoneHandler', {
            functionName: 'xGOGW1DeleteUserPhoneHandler',
            entry: 'mobile_app/lambda/delete_user_phone/deleteUserPhoneHandler.ts',
            handler: 'handler',
            bundling: {
                minify: true,
                sourceMap: false,
                externalModules: ['@aws-sdk/*', 'deleteuserphonelayer', 'userphoneinfolayer', 'throttlinglayer', 'authorizationcodetransactionlayer'],
            },
            memorySize: 512,
            timeout: Duration.seconds(29),
            environment: {
                MOBILE_OPEN_GATEWAY_OPERATIONS_DDB2_TABLE_NAME: props.mobileOpenGatewayOperationsDdb.tableName,
                USER_INFO_DDB_TABLE_NAME: props.userPhoneInfoDdb.tableName,
                USER_THROTTLE_TABLE_NAME: props.throttleDdb.tableName,
                THROTTLE_EVENTS_QUEUE_URL: props.throttleEventsQueue.queueUrl,
                KYC_MATCH_TABLE_NAME: props.kycMatchDdb.tableName,
                AMPLIFY_OPERATIONS_TABLE_NAME: amplifyOperationsTableName,
                AMPLIFY_ASSOCIATED_DEVICES_TABLE_NAME: amplifyAssociatedDevicesTableName,
                AMPLIFY_OPEN_GATEWAY_TEMP_EVENTS_TABLE_NAME: amplifyOpenGatewayTempEventsTableName,
                AMPLIFY_USER_COMPLETE_REGISTRATION_TABLE_NAME: amplifyUserCompleteRegistrationTableName,
                DEMO_MARKETING_DDB_TABLE_NAME: demoMarketingDdbTableName,
                AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME: props.authorizationCodeTransactionDdb.tableName,
                BRANCH: props.branch,
                TARGET_AMPLIFY_APP_ID: props.targetAmplifyAppId,
                AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1'
            },
            loggingFormat: lambda.LoggingFormat.JSON,
            systemLogLevelV2: lambda.SystemLogLevel.INFO,
            applicationLogLevelV2: lambda.ApplicationLogLevel.DEBUG,
            logGroup: new logs.LogGroup(this, 'xGOGW1DeleteUserPhoneHandlerLogGroup', {
                logGroupName: '/aws/lambda/xGOGW1DeleteUserPhoneHandler',
                retention: logs.RetentionDays.ONE_MONTH,
                removalPolicy: RemovalPolicy.DESTROY
            }),
            layers: [deleteUserPhoneLayer, userPhoneInfoLayer, throttlingLayer, authorizationCodeTransactionLayer]
        });

        props.throttleEventsQueue.grantSendMessages(deleteUserPhoneHandler)

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:PutItem'],
            resources: [props.throttleDdb.tableArn]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:Query', 'dynamodb:BatchWriteItem'],
            resources: [props.mobileOpenGatewayOperationsDdb.tableArn]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:DeleteItem'],
            resources: [props.userPhoneInfoDdb.tableArn]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:DeleteItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:DeleteItem'],
            resources: [props.kycMatchDdb.tableArn]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:Query', 'dynamodb:BatchWriteItem', 'dynamodb:DeleteItem'],
            resources: [
                ...amplifyTableArns,
                ...amplifyTableArns.map(arn => `${arn}/index/*`),
            ]
        }));

        deleteUserPhoneHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cognito-idp:AdminDeleteUser'],
            resources: [`arn:aws:cognito-idp:${this.region}:${this.account}:userpool/${props.mobileUserPoolId}`]
        }));

        return deleteUserPhoneHandler
    }
}
