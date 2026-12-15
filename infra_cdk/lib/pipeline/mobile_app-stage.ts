import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { AuthorizationCodeLambdaLayersStack } from "../stacks/mobile_app/lambda_layers/authorization_code_layers-stack";
import { OpenGatewayLambdaLayersStack } from "../stacks/mobile_app/lambda_layers/open_gateway_layers-stack";
import { UserPhoneInfoLambdaLayersStack } from "../stacks/mobile_app/lambda_layers/user_phone_info_layers-stack";
import { AuthorizationCodeFunctionStack } from "../stacks/mobile_app/open_gateway/authorization_code_functions-stack";
import { AuthorizationCodeDDBStack } from "../stacks/mobile_app/open_gateway/authorization_code_ddb-stack";
import { SignupTriggerFunctionsStack } from "../stacks/mobile_app/api_gateway/signup_trigger_functions-stack";
import { UserPhoneInfoDDBStack } from "../stacks/mobile_app/user_phone_info/user_phone_info_ddb-stack";
import { SigninTriggerFunctionsStack } from "../stacks/mobile_app/api_gateway/signin_trigger_functions-stack";
import { MobileApiGatewayStack } from "../stacks/mobile_app/api_gateway/mobile_api_gateway-stack";
import { OpenGatewayLogsQueueStack } from "../stacks/mobile_app/open_gateway/open_gateway_logs_queue-stack";
import { AuthorizationCodeApiGateway } from "../stacks/mobile_app/api_gateway/authorization_code_api_gateway-stack";
import { UserPhoneInfoFunctionsStack } from "../stacks/mobile_app/user_phone_info/user_phone_info_functions-stack";
import { KycMatchFunctionsStack } from "../stacks/mobile_app/kyc_match/kyc_match_functions-stack";
import { KycMatchDDBStack } from "../stacks/mobile_app/kyc_match/kyc_match_ddb-stack";
import { ConfigurationStack } from "../stacks/config/config-stack";
import { LocationLayersStack } from "../stacks/mobile_app/lambda_layers/location_layer-stack";
import { CarrierLookupLayersStack } from "../stacks/mobile_app/lambda_layers/carrier_lookup-stack";
import { MobileOperationsLogStack } from "../stacks/mobile_app/open_gateway/mobile_operations_log-stack";
import { DeleteUserPhoneFunctionsStack } from "../stacks/mobile_app/user_phone_info/delete_user_phone_stack";
import { DeleteUserPhoneLambdaLayersStack } from "../stacks/mobile_app/lambda_layers/delete_user_phone_layers-stack";
import { ThrottlingMechanismStack } from "../stacks/alarms/throttling-mechanism-stack";
import { AnalyticsStorageStack } from "../stacks/alarms/analytics-storage-stack";
import { AnalyticsStack } from "../stacks/alarms/analytics-stack";
import { SnsAlarmStack } from "../stacks/alarms/sns-alarm-stack";
import { AlarmsStack } from "../stacks/alarms/alarms-stack";
import { SensitiveDataStoreStack } from "../stacks/config/sensitive-data-stack";
import { OpenDemosStack } from "../stacks/mobile_app/open_gateway/open_demos-stack";
import { CrossDeviceSignInStack } from "../stacks/mobile_app/cross_device_signin/cross_device_signin-stack";
import { GenericDemoStack } from "../stacks/mobile_app/generic_demo/generic_demo-stack";

interface MobileAppStageProps extends cdk.StageProps {
  branch: string;
  targetAccountId: string;
  targetRegion: string;
  targetAmplifyAppId: string;
  targetAppSyncId: string;
  mobileUserPoolId: string
  webUserPoolId: string
}

export class MobileAppStage extends cdk.Stage {
  constructor(scope: Construct, id: string, props: MobileAppStageProps) {
    super(scope, id, props);

    const sensitiveDataStoreStack = new SensitiveDataStoreStack(this, "xGOGW1SensitiveDataStoreStack")

    if (props.branch.toLowerCase() === 'prod') {
      const snsAlarmStack = new SnsAlarmStack(this, "xGOGW1SnsAlarmStack")
      snsAlarmStack.addDependency(sensitiveDataStoreStack)
    }

    const authorizationCodeLambdaLayersStack = new AuthorizationCodeLambdaLayersStack(this, "xGOGW1AuthorizationCodeLambdaLayersStack")
    //authorizationCodeLambdaLayersStack.addDependency(sensitiveDataStoreStack)

    const openGatewayLambdaLayersStack = new OpenGatewayLambdaLayersStack(this, "xGOGW1OpenGatewayLambdaLayersStack")
    //openGatewayLambdaLayersStack.addDependency(sensitiveDataStoreStack)

    const userPhoneInfoLambdaLayersStack = new UserPhoneInfoLambdaLayersStack(this, "xGOGW1UserPhoneInfoLambdaLayersStack")
    //userPhoneInfoLambdaLayersStack.addDependency(sensitiveDataStoreStack)

    const locationLambdaLayersStack = new LocationLayersStack(this, "xGOGW1LocationLambdaLayersStack")
    //locationLambdaLayersStack.addDependency(sensitiveDataStoreStack)

    const carrierLookupLambdaLayersStack = new CarrierLookupLayersStack(this, "xGOGW1CarrierLookupLambdaLayersStack")
    //carrierLookupLambdaLayersStack.addDependency(sensitiveDataStoreStack)

    const deleteUserPhoneLambdaLayersStack = new DeleteUserPhoneLambdaLayersStack(this, "xGOGW1DeleteUserPhoneLambdaLayersStack")
    //deleteUserPhoneLambdaLayersStack.addDependency(sensitiveDataStoreStack)


    const analyticsStorageStack = new AnalyticsStorageStack(this, "xGOGW1AnalyticsStorageStack")
    //analyticsStorageStack.addDependency(sensitiveDataStoreStack)
    const analyticsStack = new AnalyticsStack(this, "xGOGW1AnalyticsStack", {
      analyticsBucket: analyticsStorageStack.analyticsBucket
    })
    analyticsStack.addDependency(analyticsStorageStack)
    //analyticsStack.addDependency(sensitiveDataStoreStack)

    const userPhoneInfoDDBStack = new UserPhoneInfoDDBStack(this, "xGOGW1UserInfoDDBStack", {
      branch: props.branch,
    })
    //userPhoneInfoDDBStack.addDependency(sensitiveDataStoreStack)

    const throttlingMechanismStack = new ThrottlingMechanismStack(this, "xGOGW1ThrottlingMechanismStack", {
      branch: props.branch,
      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      targetAccountId: props.targetAccountId,
      targetRegion: props.targetRegion,
      mobileUserPoolId: props.mobileUserPoolId,
      webUserPoolId: props.webUserPoolId,
    })
    throttlingMechanismStack.addDependency(userPhoneInfoDDBStack)
    //throttlingMechanismStack.addDependency(sensitiveDataStoreStack)

    const authorizationCodeDDBStack = new AuthorizationCodeDDBStack(this, "xGOGW1AuthorizationCodeDDBStack", {
      branch: props.branch,
    })
    //authorizationCodeDDBStack.addDependency(sensitiveDataStoreStack)

    const authorizationCodeFunctionStack = new AuthorizationCodeFunctionStack(this, "xGOGW1AuthorizationCodeFunctionStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
    })
    authorizationCodeFunctionStack.addDependency(authorizationCodeDDBStack)
    authorizationCodeFunctionStack.addDependency(throttlingMechanismStack)
    //authorizationCodeFunctionStack.addDependency(sensitiveDataStoreStack)

    const authorizationCodeApiGateway = new AuthorizationCodeApiGateway(this, "xGOGW1AuthorizationCodeApiGatewayStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      authorizationCodeCallbackAlias: authorizationCodeFunctionStack.authorizationCodeCallbackAlias,
      authorizationCodeTransactionAlias: authorizationCodeFunctionStack.authorizationCodeTransactionAlias,
      authorizationCodeTransactionCdsAlias: authorizationCodeFunctionStack.authorizationCodeTransactionCdsAlias,
      urlShortenerCdsAlias: authorizationCodeFunctionStack.urlShortenerCdsAlias
    })
    authorizationCodeApiGateway.addDependency(authorizationCodeFunctionStack)
    //authorizationCodeApiGateway.addDependency(sensitiveDataStoreStack)

    const userPhoneInfoFunctionsStack = new UserPhoneInfoFunctionsStack(this, "xGOGW1UserPhoneInfoFunctionsStack", {
      branch: props.branch,
      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      targetAmplifyAppId: props.targetAmplifyAppId,
    })
    userPhoneInfoFunctionsStack.addDependency(userPhoneInfoDDBStack)
    userPhoneInfoFunctionsStack.addDependency(throttlingMechanismStack)
    //userPhoneInfoFunctionsStack.addDependency(sensitiveDataStoreStack)

    const openGatewayLogsQueueStack = new OpenGatewayLogsQueueStack(this, "xGOGW1OpenGatewayLogsQueueStack")
    //openGatewayLogsQueueStack.addDependency(sensitiveDataStoreStack)

    const mobileOperationsLogStack = new MobileOperationsLogStack(this, "xGOGW1MobileOperationsLogStack", {
      branch: props.branch,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      targetAmplifyAppId: props.targetAmplifyAppId,
    })
    mobileOperationsLogStack.addDependency(throttlingMechanismStack)
    //mobileOperationsLogStack.addDependency(sensitiveDataStoreStack)

    const signupTriggerFunctionsStack = new SignupTriggerFunctionsStack(this, "xGOGW1SignupTriggerFunctionsStack", {
      branch: props.branch,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      openGatewayLogsQueue: openGatewayLogsQueueStack.openGatewayLogsQueue,
      openGatewayAuthorizationRedirectUri: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      mobileOpenGatewayOperations: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
    })
    signupTriggerFunctionsStack.addDependency(authorizationCodeDDBStack)
    signupTriggerFunctionsStack.addDependency(userPhoneInfoDDBStack)
    signupTriggerFunctionsStack.addDependency(openGatewayLogsQueueStack)
    signupTriggerFunctionsStack.addDependency(authorizationCodeApiGateway)
    signupTriggerFunctionsStack.addDependency(mobileOperationsLogStack)
    signupTriggerFunctionsStack.addDependency(throttlingMechanismStack)
    //signupTriggerFunctionsStack.addDependency(sensitiveDataStoreStack)

    const signinTriggerFunctionsStack = new SigninTriggerFunctionsStack(this, "xGOGW1SigninTriggerFunctionsStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      openGatewayLogsQueue: openGatewayLogsQueueStack.openGatewayLogsQueue,
      openGatewayAuthorizationRedirectUri: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      mobileOpenGatewayOperations: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
    })
    signinTriggerFunctionsStack.addDependency(authorizationCodeDDBStack)
    signinTriggerFunctionsStack.addDependency(userPhoneInfoDDBStack)
    signinTriggerFunctionsStack.addDependency(openGatewayLogsQueueStack)
    signinTriggerFunctionsStack.addDependency(authorizationCodeApiGateway)
    signinTriggerFunctionsStack.addDependency(mobileOperationsLogStack)
    signinTriggerFunctionsStack.addDependency(throttlingMechanismStack)
    //signinTriggerFunctionsStack.addDependency(sensitiveDataStoreStack)

    const kycMatchDDBStack = new KycMatchDDBStack(this, "xGOGW1KycMatchDDBStack", {
      branch: props.branch,
    })
    //kycMatchDDBStack.addDependency(sensitiveDataStoreStack)

    const kycMatchFunctionsStack = new KycMatchFunctionsStack(this, "xGOGW1KycMatchStack", {
      branch: props.branch,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      kycMatchDdb: kycMatchDDBStack.kycMatchDdb,
      openGatewayLogsQueue: openGatewayLogsQueueStack.openGatewayLogsQueue,
      openGatewayAuthorizationRedirectUri: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      mobileOpenGatewayOperations: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      targetAmplifyAppId: props.targetAmplifyAppId,
    })
    kycMatchFunctionsStack.addDependency(kycMatchDDBStack)
    kycMatchFunctionsStack.addDependency(authorizationCodeDDBStack)
    kycMatchFunctionsStack.addDependency(openGatewayLogsQueueStack)
    kycMatchFunctionsStack.addDependency(authorizationCodeApiGateway)
    kycMatchFunctionsStack.addDependency(mobileOperationsLogStack)
    kycMatchFunctionsStack.addDependency(throttlingMechanismStack)
    //kycMatchFunctionsStack.addDependency(sensitiveDataStoreStack)

    const deleteUserPhoneStack = new DeleteUserPhoneFunctionsStack(this, "xGOGW1DeleteUserPhoneStack", {
      branch: props.branch,
      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      mobileOpenGatewayOperationsDdb: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      kycMatchDdb: kycMatchDDBStack.kycMatchDdb,
      targetAmplifyAppId: props.targetAmplifyAppId,
      targetAppSyncId: props.targetAppSyncId,
      mobileUserPoolId: props.mobileUserPoolId,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
    })
    deleteUserPhoneStack.addDependency(deleteUserPhoneLambdaLayersStack)
    deleteUserPhoneStack.addDependency(mobileOperationsLogStack)
    deleteUserPhoneStack.addDependency(throttlingMechanismStack)
    deleteUserPhoneStack.addDependency(kycMatchDDBStack)
    //deleteUserPhoneStack.addDependency(sensitiveDataStoreStack)
    deleteUserPhoneStack.addDependency(authorizationCodeDDBStack)

    const genericDemoStack = new GenericDemoStack(this, "xGOGW1GenericDemoStack", {
      branch: props.branch,
      kmsKey: kycMatchFunctionsStack.kmsKey,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      targetAmplifyAppId: props.targetAmplifyAppId,

      userPhoneInfoDdb: userPhoneInfoDDBStack.userPhoneInfoDdb,
      kycMatchDdb: kycMatchDDBStack.kycMatchDdb,
      openGatewayLogsQueue: openGatewayLogsQueueStack.openGatewayLogsQueue,
      mobileOpenGatewayOperations: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      openGatewayAuthorizationRedirectUri: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      mobileUserPoolId: props.mobileUserPoolId,
    })
    genericDemoStack.addDependency(kycMatchFunctionsStack)
    genericDemoStack.addDependency(throttlingMechanismStack)
    genericDemoStack.addDependency(userPhoneInfoDDBStack)
    genericDemoStack.addDependency(kycMatchDDBStack)
    genericDemoStack.addDependency(openGatewayLogsQueueStack)
    genericDemoStack.addDependency(mobileOperationsLogStack)
    genericDemoStack.addDependency(authorizationCodeApiGateway)
    genericDemoStack.addDependency(authorizationCodeDDBStack)

    const mobileApiGatewayStack = new MobileApiGatewayStack(this, "xGOGW1MobileApiGatewayStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      preSignUpAlias: signupTriggerFunctionsStack.preSignUpAlias,
      postConfirmationAlias: signupTriggerFunctionsStack.postConfirmationAlias,
      verifyAuthChallengeResponseAlias: signinTriggerFunctionsStack.verifyAuthChallengeResponseAlias,
      createAuthChallengeAlias: signinTriggerFunctionsStack.createAuthChallengeAlias,
      defineAuthChallengeAlias: signinTriggerFunctionsStack.defineAuthChallengeAlias,
      preAuthenticationAlias: signinTriggerFunctionsStack.preAuthenticationAlias,
      postAuthenticationAlias: signinTriggerFunctionsStack.postAuthenticationAlias,
      preTokenGenerationAlias: signinTriggerFunctionsStack.preTokenGenerationAlias,
      userPhoneInfoHandler: userPhoneInfoFunctionsStack.userPhoneInfoHandler,
      kycMatchHandler: kycMatchFunctionsStack.kycMatchHandler,
      mobileOpenGatewayOperationsHandler: mobileOperationsLogStack.mobileOpenGatewayOperationsHandler,
      deleteUserPhoneHandler: deleteUserPhoneStack.deleteUserPhoneHandler,
      authorizationCodeTransactionCdsHandler: authorizationCodeFunctionStack.authorizationCodeTransactionCdsHandler,
      demoWSAccessTicketAlias: signinTriggerFunctionsStack.demoWSAccessTicketAlias,
      demoWSAccessTicketHandler: signinTriggerFunctionsStack.demoWSAccessTicketHandler,
      genericDemo2Handler: genericDemoStack.genericDemo2Handler,
      genericDemo3Handler: genericDemoStack.genericDemo3Handler,
    })
    mobileApiGatewayStack.addDependency(signupTriggerFunctionsStack)
    mobileApiGatewayStack.addDependency(signinTriggerFunctionsStack)
    mobileApiGatewayStack.addDependency(userPhoneInfoFunctionsStack)
    mobileApiGatewayStack.addDependency(kycMatchFunctionsStack)
    mobileApiGatewayStack.addDependency(mobileOperationsLogStack)
    //mobileApiGatewayStack.addDependency(sensitiveDataStoreStack)
    mobileApiGatewayStack.addDependency(authorizationCodeFunctionStack)
    mobileApiGatewayStack.addDependency(genericDemoStack)

    const crossDeviceSignInStack = new CrossDeviceSignInStack(this, "xGOGW1CrossDeviceSignInStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      mobilePool: mobileApiGatewayStack.mobilePool,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
      authorizationCodeCallbackHandler: authorizationCodeFunctionStack.authorizationCodeCallbackHandler,
      verifyAuthChallengeResponseHandler: signinTriggerFunctionsStack.verifyAuthChallengeResponseHandler,
      authorizationCodeTransactionCdsHandler: authorizationCodeFunctionStack.authorizationCodeTransactionCdsHandler,
      preSignUpHandler: signupTriggerFunctionsStack.preSignUpHandler,
    })
    crossDeviceSignInStack.addDependency(mobileApiGatewayStack)
    crossDeviceSignInStack.addDependency(throttlingMechanismStack)
    crossDeviceSignInStack.addDependency(authorizationCodeDDBStack)
    crossDeviceSignInStack.addDependency(signinTriggerFunctionsStack)
    crossDeviceSignInStack.addDependency(authorizationCodeFunctionStack)
    crossDeviceSignInStack.addDependency(signupTriggerFunctionsStack)

    const alarmsStack = new AlarmsStack(this, "xGOGW1AlarmsStack", {
      branch: props.branch,
    })
    alarmsStack.addDependency(mobileApiGatewayStack)
    //alarmsStack.addDependency(sensitiveDataStoreStack)

    const configurationStack = new ConfigurationStack(this, "xGOGW1ConfigurationStack", {
      branch: props.branch,
      targetAmplifyAppId: props.targetAmplifyAppId,
      targetRegion: props.targetRegion,
      authorizationCodeBaseUrl: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      cognitoClientId: mobileApiGatewayStack.mobileUserPoolClientId,
      mobileBaseUrl: mobileApiGatewayStack.mobileApiGateway.url
    })
    configurationStack.addDependency(authorizationCodeApiGateway)
    configurationStack.addDependency(mobileApiGatewayStack)
    //configurationStack.addDependency(sensitiveDataStoreStack)

    const openDemosStack = new OpenDemosStack(this, "xGOGW1OpenDemosStack", {
      branch: props.branch,
      mobilePool: mobileApiGatewayStack.mobilePool,
      mobileWebClientId: mobileApiGatewayStack.mobileUserPoolClientId,
      throttleDdb: throttlingMechanismStack.throttleDdb,
      throttleEventsQueue: throttlingMechanismStack.throttleEventsQueue,
      openGatewayLogsQueue: openGatewayLogsQueueStack.openGatewayLogsQueue,
      mobileOpenGatewayOperations: mobileOperationsLogStack.mobileOpenGatewayOperationsDdb,
      openGatewayAuthorizationRedirectUri: authorizationCodeApiGateway.authorizationCodeApiGateway.url,
      authorizationCodeTransactionDdb: authorizationCodeDDBStack.authorizationCodeTransactionDdb,
    })
    openDemosStack.addDependency(mobileApiGatewayStack)
    openDemosStack.addDependency(throttlingMechanismStack)
    openDemosStack.addDependency(openGatewayLogsQueueStack)
    openDemosStack.addDependency(mobileOperationsLogStack)
    openDemosStack.addDependency(authorizationCodeApiGateway)
    //openDemosStack.addDependency(sensitiveDataStoreStack)
    openDemosStack.addDependency(authorizationCodeDDBStack)
    openDemosStack.addDependency(signinTriggerFunctionsStack)
  }
}