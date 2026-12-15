import { Context, VerifyAuthChallengeResponseTriggerEvent } from "aws-lambda"
import { AuthorizationCodeCdsTransaction, AuthorizationCodeTransaction, AuthorizationCodeTransactionService, SignInAnswerWithAuthorizationCode } from 'authorizationcodetransactionlayer';
import { OpenGatewayService, OpenGatewayOperationStatus, OpenGatewayLog, OpenGatewayApplicationSource, DeviceNumberVerificationResponse, OpenGatewayNumberVerificationData, OpenGatewaySimSwapCheckData, OpenGatewayDeviceSwapCheckData, SimSwapCheckResponse, DeviceSwapCheckResponse } from 'opengatewaylayer'
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { Logger } from "@aws-lambda-powertools/logger";
import { BlockageType, ThrottlingService } from 'throttlinglayer'
import { OpenGatewayDemoService } from 'opengatewaydemolayer'
import { ApiGatewayManagementApiClient, DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';

const LOGGER_SERVICE_NAME = "CustomAuthentication"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const openGatewayDemoService = OpenGatewayDemoService.create()

const openGatewayService = OpenGatewayService.create(
    LOGGER_SERVICE_NAME,
    process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
    process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
    process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
    process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
)

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const ssmClient = new SSMClient({});
let cdsWsApiEndpoint: string | undefined;
async function getCdsWsApiEndpoint(): Promise<string> {
    if (!cdsWsApiEndpoint) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/ws-cross-device-signin-api/url' })
        );
        cdsWsApiEndpoint = Parameter?.Value;
    }
    return cdsWsApiEndpoint!;
}

export const handler = async (event: VerifyAuthChallengeResponseTriggerEvent, context: Context): Promise<VerifyAuthChallengeResponseTriggerEvent> => {
    logger.info('Starting verify auth challenge response handler.')

    const userPoolId = event.userPoolId
    const userId = event.request.userAttributes.sub

    let answer: SignInAnswerWithAuthorizationCode;
    try {
        answer = safeJsonParse<SignInAnswerWithAuthorizationCode>(event.request.challengeAnswer, 'challengeAnswer');
    } catch {
        logger.error('Invalid challengeAnswer JSON');
        event.response.answerCorrect = false;
        return event;
    }
    const transactionId = answer.transactionId;
    const flowType = answer.flowType
    const authorizationCodeCds = answer.authorizationCodeCds

    const phoneNumber = event.request.userAttributes.phone_number;

    const isCdsTransaction = transactionId.startsWith('CDS_')

    logger.info('Starting the verify auth challenge response trigger', { transactionId })

    let authorizationCodeTransaction: AuthorizationCodeTransaction | null = null
    let authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction | null = null

    if (isCdsTransaction) {
        authorizationCodeCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)

        if (authorizationCodeCdsTransaction == null || authorizationCodeCdsTransaction.authorizationCodeCds == null || authorizationCodeCds == null) {
            if (isCdsTransaction) {
                await disconnectCdsClient(authorizationCodeCdsTransaction);
            }
            logger.error('CDS Transaction not found or unauthorized', { transactionId })
            throw new Error('CDS Transaction not found or unauthorized')
        }

        if (authorizationCodeCdsTransaction.authorizationCodeCds != authorizationCodeCds) {
            await disconnectCdsClient(authorizationCodeCdsTransaction);
            logger.error('CDS Transaction unauthorized', { transactionId })
            throw new Error('CDS Transaction unauthorized')
        }

        authorizationCodeTransaction = authorizationCodeCdsTransaction as AuthorizationCodeTransaction
    } else {
        authorizationCodeTransaction = await authorizationCodeService.getTransaction(transactionId)
    }

    if (!authorizationCodeTransaction) {
        logger.error('Transaction not found', { transactionId })
        throw new Error('Transaction not found')
    }
    if (phoneNumber != authorizationCodeTransaction.phoneNumber) {
        if (isCdsTransaction) {
            await disconnectCdsClient(authorizationCodeCdsTransaction);
        }
        if (authorizationCodeCdsTransaction) {
            logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeTransaction.id)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
        }

        logger.error('Wrong phone number', { transactionId })
        throw new Error('Wrong phone number')
    }

    // Throttle only after the transaction is confirmed to belong to the caller's phone.
    // Consuming a token earlier would let an unauthenticated request (bogus or foreign
    // transactionId) drain the victim's token bucket and get the account blocked.
    const blockageType = await throttlingService.checkTokenBucket(userId, userPoolId)
    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`)
        event.response.answerCorrect = false

        if (isCdsTransaction) {
            await disconnectCdsClient(authorizationCodeCdsTransaction);
            logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeTransaction.id)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
        }
        throw new Error('Too many requests')
    }

    if (!authorizationCodeTransaction.authorizationCode) {
        if (isCdsTransaction) {
            await disconnectCdsClient(authorizationCodeCdsTransaction);
        }
        if (authorizationCodeCdsTransaction) {
            logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeTransaction.id)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
            await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
        }

        logger.error('There is no authorization code in the transaction', { transactionId })
        throw new Error('There is no authorization code in the transaction')
    }

    const verificationResults = await Promise.allSettled([
        openGatewayService.numberVerificationFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, flowType, transactionId, authorizationCodeTransaction.authorizationCode, phoneNumber, authorizationCodeTransaction.mobileCarrier),
        openGatewayService.checkLatestSIMSwapDateFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, flowType, transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 1),
        openGatewayService.checkLatestDeviceSwapDateFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, flowType, transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 1)
    ]);
    const numberVerificationResult: DeviceNumberVerificationResponse = (verificationResults[0].status === 'fulfilled'
        ? verificationResults[0].value
        : {
            isVerified: false,
            timestamp: Date.now()
        })
    const simSwapResult: SimSwapCheckResponse = verificationResults[1].status === 'fulfilled'
        ? verificationResults[1].value
        : {
            swapped: true,
            timestamp: Date.now(),
        };
    const deviceSwapResult: DeviceSwapCheckResponse = verificationResults[2].status === 'fulfilled'
        ? verificationResults[2].value
        : {
            swapped: true,
            timestamp: Date.now(),
        };

    let scope = 'none';
    let answerCorrect = false

    let status: OpenGatewayOperationStatus = 'FAILED'

    if (numberVerificationResult.isVerified && !simSwapResult.swapped && deviceSwapResult.swapped) {
        status = 'RESTRICTED'
        scope = 'read';
        answerCorrect = true
    } else if (numberVerificationResult.isVerified && !simSwapResult.swapped && !deviceSwapResult.swapped) {
        status = 'SUCCEED'
        scope = 'read,write';
        answerCorrect = true
    }

    if (status !== 'FAILED') {
        logger.info('User is authenticated', { transactionId })
        logger.info(`Number verification: ${numberVerificationResult.isVerified} - Sim swap: ${simSwapResult.swapped} - Device swap: ${deviceSwapResult?.swapped ?? 'N/A'}`)
        openGatewayDemoService.createOrUpdateDemoSubscription({
            phoneNumber: phoneNumber,
            sourceTag: authorizationCodeTransaction.deviceType,
            subscription1: answer.subscription1
        })
    } else {
        logger.error('User is not authenticated', { transactionId })
        logger.error(`Number verification: ${numberVerificationResult.isVerified} - Sim swap: ${simSwapResult.swapped} - Device swap: ${deviceSwapResult?.swapped ?? 'N/A'}`)
    }

    const openGatewayLogs: Partial<OpenGatewayLog>[] = [
        {
            type: 'NUMBER_VERIFICATION',
            timestamp: numberVerificationResult.timestamp,
            data: {
                isValid: numberVerificationResult.isVerified,
            } as OpenGatewayNumberVerificationData
        },
        {
            type: 'SIM_SWAP_CHECK',
            timestamp: simSwapResult.timestamp,
            data: {
                swapped: simSwapResult.swapped,
            } as OpenGatewaySimSwapCheckData
        },
        {
            type: 'DEVICE_SWAP_CHECK',
            timestamp: deviceSwapResult.timestamp,
            data: {
                swapped: deviceSwapResult.swapped,
            } as OpenGatewayDeviceSwapCheckData
        }
    ]

    logger.info('Publishing Open Gateway operation to SQS', { transactionId })
    const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: phoneNumber,
        mobileCarrier: authorizationCodeTransaction.mobileCarrier,
        transactionId: transactionId,
        operationType: flowType,
        status: status,
        openGatewayLogs: openGatewayLogs
    })
    logger.info('Open Gateway operation published to SQS', { transactionId })

    logger.info('Writing logs to DynamoDB', { transactionId })
    await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation)
    logger.info('Logs written to DynamoDB', { transactionId })

    await userPhoneInfoService.updateUserPhoneInfo(event.userName, {
        grantedScope: scope === 'read,write' ? 'READ_WRITE' : 'READ',
        isNumberVerificationValid: numberVerificationResult.isVerified,
        isDeviceSwapValid: !deviceSwapResult.swapped,
        isSimSwapValid: !simSwapResult.swapped,
        latestOpenGatewayVerification: numberVerificationResult.timestamp,
    })

    if (answerCorrect) {
        await authorizationCodeService.createUserScopeTransaction({
            phoneNumber: phoneNumber,
            transactionId: transactionId,
            scope: scope
        })
    }

    logger.info('Finishing the verify auth challenge response trigger', { transactionId })
    logger.info(`Is user authenticated: ${answerCorrect}`, { transactionId })

    if (isCdsTransaction) {
        await disconnectCdsClient(authorizationCodeCdsTransaction);
    }
    if (authorizationCodeCdsTransaction) {
        logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeTransaction.id })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeTransaction.id)
    } else {
        logger.info('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
        await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
    }

    event.response.answerCorrect = answerCorrect
    return event;
}

async function disconnectCdsClient(authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction | null) {
    const cdsWsApiEndpoint = await getCdsWsApiEndpoint()

    if (cdsWsApiEndpoint) {
        const apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
            endpoint: cdsWsApiEndpoint.replace('wss://', 'https://'),
            region: process.env.AWS_REGION
        });

        const command = new DeleteConnectionCommand({
            ConnectionId: authorizationCodeCdsTransaction?.connectionId
        });
        try {
            await apiGatewayManagementApiClient.send(command);
        } catch (err) {
            logger.warn(`Connection ${authorizationCodeCdsTransaction?.connectionId} already closed`, { err });
        }
    }
}
