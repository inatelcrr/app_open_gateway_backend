import { Context, PreSignUpTriggerEvent } from "aws-lambda"
import { AuthorizationCodeCdsTransaction, AuthorizationCodeTransaction, AuthorizationCodeTransactionCdsDtoWsFailureReason, AuthorizationCodeTransactionCdsDtoWsResponse, AuthorizationCodeTransactionCdsDtoWsStatus, AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer';
import { OpenGatewayService, OpenGatewayOperationStatus, OpenGatewayLog, OpenGatewayApplicationSource, DeviceNumberVerificationResponse, SimSwapCheckResponse, DeviceSwapCheckResponse, OpenGatewayNumberVerificationData, OpenGatewaySimSwapCheckData, OpenGatewayDeviceSwapCheckData } from 'opengatewaylayer'
import { Logger } from '@aws-lambda-powertools/logger';
import { BlockageType, ThrottlingService } from 'throttlinglayer'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { ApiGatewayManagementApiClient, DeleteConnectionCommand, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'

const LOGGER_SERVICE_NAME = "CustomAuthentication"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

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

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const ssmClient = new SSMClient({});
let wsCrossDeviceSigninApiEndpoint: string | undefined;
let apiGatewayManagementApiClient: ApiGatewayManagementApiClient | undefined;

async function getWsCrossDeviceSigninApiEndpoint(): Promise<string> {
    if (!wsCrossDeviceSigninApiEndpoint) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/ws-cross-device-signin-api/url' })
        );
        wsCrossDeviceSigninApiEndpoint = Parameter?.Value;
    }
    return wsCrossDeviceSigninApiEndpoint!;
}

async function getApiGatewayManagementApiClient(): Promise<ApiGatewayManagementApiClient> {
    if (!apiGatewayManagementApiClient) {
        const endpoint = await getWsCrossDeviceSigninApiEndpoint();
        apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
            endpoint: endpoint.replace('wss://', 'https://'),
            region: process.env.AWS_REGION
        });
    }
    return apiGatewayManagementApiClient;
}

export const handler = async (event: PreSignUpTriggerEvent, context: Context): Promise<PreSignUpTriggerEvent> => {
    logger.info('Starting pre sign up handler..')

    if (!event.request.clientMetadata) {
        throw new Error('Client metadata is required')
    }

    const phoneNumber = event.request.userAttributes.phone_number
    const transactionId = event.request.clientMetadata?.transactionId
    const isCdsTransaction = transactionId.startsWith('CDS_')

    logger.info('Starting sign up process', { transactionId })
    if (!transactionId) {
        logger.error('Missing transactionId')
        throw new Error('TransactionId is required')
    }

    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${phoneNumber}`, event.userPoolId)
    if (blockageType != BlockageType.NONE) {
        if (isCdsTransaction) {
            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId })
            await authorizationCodeService.deleteTransaction(transactionId)
        }
        logger.error(`Blockage type: ${blockageType}`)
        throw new Error('Too many requests')
    }

    if (!phoneNumber) {
        if (isCdsTransaction) {
            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId })
            await authorizationCodeService.deleteTransaction(transactionId)
        }
        logger.error('Phone number is required', { transactionId })
        throw new Error('Phone number is required')
    }

    let authorizationCodeTransaction: AuthorizationCodeTransaction | null = null
    let authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction | null = null
    if (isCdsTransaction) {
        logger.info('CDS transaction', { transactionId });
        authorizationCodeCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)
        authorizationCodeTransaction = authorizationCodeCdsTransaction as AuthorizationCodeTransaction
    } else {
        authorizationCodeTransaction = await authorizationCodeService.getTransaction(transactionId)
    }

    if (!authorizationCodeTransaction) {
        logger.error('Transaction not found', { transactionId })
        throw new Error('Transaction not found')
    }
    if (phoneNumber != authorizationCodeTransaction.phoneNumber) {
        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)
        logger.error('Wrong phone number', { transactionId })
        throw new Error('Wrong phone number')
    }
    if (!authorizationCodeTransaction.authorizationCode) {
        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)
        logger.error('There is no authorization code in the transaction', { transactionId })
        throw new Error('There is no authorization code in the transaction')
    }

    const deviceSwapAvailability = openGatewayService.checkOpenGatewayAvailability({
        mobileCarrier: authorizationCodeTransaction.mobileCarrier,
        phoneNumber: phoneNumber,
        type: 'DEVICE_SWAP_CHECK'
    })

    const verificationResults = await Promise.allSettled([
        openGatewayService.numberVerificationFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, authorizationCodeTransaction.flowType, transactionId, authorizationCodeTransaction.authorizationCode, phoneNumber, authorizationCodeTransaction.mobileCarrier),
        openGatewayService.checkLatestSIMSwapDateFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, authorizationCodeTransaction.flowType, transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 1),
        (deviceSwapAvailability !== 'NONE') ? openGatewayService.checkLatestDeviceSwapDateFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, authorizationCodeTransaction.flowType, transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 1) : Promise.resolve(null)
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

    let deviceSwapResult: DeviceSwapCheckResponse | null = null

    if (deviceSwapAvailability !== 'NONE') {
        deviceSwapResult = verificationResults[2].status === 'fulfilled'
            ? verificationResults[2].value
            : {
                swapped: true,
                timestamp: Date.now(),
            };
    }

    let status: OpenGatewayOperationStatus = 'FAILED'

    if (numberVerificationResult.isVerified && !simSwapResult.swapped && (deviceSwapAvailability === 'NONE' || (deviceSwapResult && !deviceSwapResult.swapped))) {
        logger.info('Registering and confirming the user', { transactionId })
        logger.info(`Number verification: ${numberVerificationResult.isVerified} - Sim swap: ${simSwapResult.swapped} - Device swap: ${deviceSwapResult?.swapped ?? 'N/A'}`)
        status = 'SUCCEED'
        event.response.autoConfirmUser = true
        event.response.autoVerifyPhone = true
    } else {
        logger.error('User not confirmed', { transactionId })
        logger.error(`Number verification: ${numberVerificationResult.isVerified} - Sim swap: ${simSwapResult.swapped} - Device swap: ${deviceSwapResult?.swapped ?? 'N/A'}`)

        if (isCdsTransaction && authorizationCodeCdsTransaction != null) {
            await reportCdsFailure(authorizationCodeCdsTransaction, 'SIGNUP_FAILED')
        }

        status = 'FAILED'
        event.response.autoConfirmUser = false
        event.response.autoVerifyPhone = false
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
        }
    ]
    if (deviceSwapAvailability != 'NONE' && deviceSwapResult) {
        openGatewayLogs.push({
            type: 'DEVICE_SWAP_CHECK',
            timestamp: deviceSwapResult.timestamp,
            data: {
                swapped: deviceSwapResult.swapped,
            } as OpenGatewayDeviceSwapCheckData
        })
    }


    logger.info('Publishing Open Gateway operation to SQS', { transactionId })
    const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: phoneNumber,
        mobileCarrier: authorizationCodeTransaction.mobileCarrier,
        transactionId: transactionId,
        operationType: authorizationCodeTransaction.flowType,
        status: status,
        openGatewayLogs: openGatewayLogs
    })
    logger.info('Open Gateway operation published to SQS', { transactionId })

    logger.info('Writing logs to DynamoDB', { transactionId })
    await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation)
    logger.info('Logs written to DynamoDB', { transactionId })

    if (isCdsTransaction) {
        logger.error('Deleting authorization code CDS transaction', { transactionId })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
    } else {
        logger.error('Deleting authorization code transaction', { transactionId })
        await authorizationCodeService.deleteTransaction(transactionId)
    }
    if (status === 'FAILED') {
        throw new Error('Verification failed')
    }
    return event
}

async function reportCdsFailure(authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction, reason: AuthorizationCodeTransactionCdsDtoWsFailureReason): Promise<boolean> {

    logger.error(`Report error to CDS transaction - Reason: ${reason} - FlowType: ${authorizationCodeCdsTransaction.flowType}`, { transactionId: authorizationCodeCdsTransaction.id })

    const { cdSignInTransactionId, connectionId } = await findCrossDeviceSignInInfo(authorizationCodeCdsTransaction)

    if (connectionId) {
        apiGatewayManagementApiClient = await getApiGatewayManagementApiClient()

        const authorizationCodeTransactionCdsDtoWsResponse: AuthorizationCodeTransactionCdsDtoWsResponse = {
            type: 'STATUS',
            data: {
                finished: false,
                failure: true,
                failureReason: reason
            } as AuthorizationCodeTransactionCdsDtoWsStatus
        }

        const command = new PostToConnectionCommand({
            ConnectionId: connectionId,
            Data: JSON.stringify(authorizationCodeTransactionCdsDtoWsResponse),
        });

        await apiGatewayManagementApiClient.send(command)

        logger.info('Error reported to the client', { transactionId: authorizationCodeCdsTransaction.id });

        await disconnectCdsClient(connectionId)

        return true
    }

    logger.error('There is no connectionId', { transactionId: authorizationCodeCdsTransaction.id });
    return false
}

async function disconnectCdsClient(connectionId: string) {
    apiGatewayManagementApiClient = await getApiGatewayManagementApiClient()

    const command = new DeleteConnectionCommand({
        ConnectionId: connectionId
    });
    try {
        await apiGatewayManagementApiClient.send(command);
    } catch (err) {
        logger.warn(`Connection ${connectionId} already closed`, { err });
    }
}

async function findCrossDeviceSignInInfo(authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction): Promise<{ cdSignInTransactionId?: string, connectionId?: string }> {
    let cdSignInTransactionId = authorizationCodeCdsTransaction.cdSignInTransactionId
    let connectionId: string | undefined

    if (authorizationCodeCdsTransaction.cdSignInTransactionId) {
        const signInCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(authorizationCodeCdsTransaction.cdSignInTransactionId)
        if (signInCdsTransaction) {
            if (signInCdsTransaction.connectionId) {
                connectionId = signInCdsTransaction.connectionId
                logger.info('SIGNIN_CD connectionID found')
            } else {
                logger.error(`SIGNIN_CD transaction found, but missing connectionId`)
            }
        } else {
            logger.error(`SIGNIN_CD transaction not found`)
        }
    } else {
        logger.error(`Unknown SIGNIN_CD transaction`)
    }

    return {
        cdSignInTransactionId: cdSignInTransactionId,
        connectionId: connectionId
    }
}

async function clearTransactions(authorizationCodeTransaction: AuthorizationCodeTransaction, authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction | null) {
    logger.info('Clearing the transactions and CDS control')
    if (authorizationCodeCdsTransaction) {
        const { cdSignInTransactionId, connectionId } = await findCrossDeviceSignInInfo(authorizationCodeCdsTransaction)
        if (cdSignInTransactionId) {
            logger.error('Deleting authorization code CDS transaction', { transactionId: cdSignInTransactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(cdSignInTransactionId)
        }
        logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeCdsTransaction.id })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeCdsTransaction.id)
    } else {
        logger.error('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
        await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
    }
}