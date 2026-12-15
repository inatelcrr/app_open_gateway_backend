import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AuthorizationCodeTransactionService, AuthorizationCodeCallbackResponse, AuthorizationCodeStateRequest, PhoneNumberAssociationCommand, AuthorizationCodeFlow, AuthorizationCodeTransaction, AuthorizationCodeCdsTransaction, AuthorizationCodeTransactionCdsDto, AuthorizationCodeTransactionCdsDtoWsResponse, AuthorizationCodeTransactionCdsDtoWsStatus, AuthorizationCodeTransactionCdsDtoWsFailureReason } from 'authorizationcodetransactionlayer';
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { ThrottlingService, BlockageType, ThrottlingApiResponse } from 'throttlinglayer'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { ApiGatewayManagementApiClient, DeleteConnectionCommand, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { isValidE164 } from 'mobile_app/services/phone-number-validation';

import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({
    serviceName: "AuthorizationCodeFlow"
});

const sqsClient = new SQSClient({
    region: process.env.AWS_REGION,
});

const PHONE_NUMBER_ASSOCIATION_QUEUE_URL = process.env.PHONE_NUMBER_ASSOCIATION_QUEUE_URL!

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

let cachedEncryptionKey: string | undefined;
async function getEncryptionKey(): Promise<string> {
    if (!cachedEncryptionKey) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: process.env.STATE_ENCRYPTION_KEY_PARAM_NAME, WithDecryption: true })
        );
        cachedEncryptionKey = Parameter!.Value!;
    }
    return cachedEncryptionKey;
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

    logger.info('Starting Authorization Code Callback handler...')
    const queryStringParameters = event.queryStringParameters

    const state = queryStringParameters?.state;
    if (state === undefined) {
        logger.error("Missing state parameter");

        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Missing state parameter"
            })
        }
    }

    let stateRequest: AuthorizationCodeStateRequest;
    try {
        const encryptionKey = await getEncryptionKey();
        stateRequest = authorizationCodeService.decryptState(state, encryptionKey);
    } catch {
        logger.error('Invalid state parameter');
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid state parameter' }) };
    }

    const transactionId = stateRequest.transactionId;
    const isCdsTransaction = transactionId.startsWith('CDS_')
    const authorizationCodeFlow = stateRequest.authorizationCodeFlow
    const phoneNumber = stateRequest.phoneNumber

    if (!isValidE164(phoneNumber)) {
        logger.error('Invalid phone number format in state', { transactionId });
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid phone number format' }) };
    }

    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${phoneNumber}`, "AUTHORIZATION_CALLBACK_1")
    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`)
        if (isCdsTransaction) {
            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
        } else {
            logger.error('Deleting authorization code transaction', { transactionId })
            await authorizationCodeService.deleteTransaction(transactionId)
        }
        const response: ThrottlingApiResponse = {
            blockageType: blockageType,
            message: `Blockage type: ${blockageType}`
        }
        return {
            statusCode: 429,
            headers: corsHeaders,
            body: JSON.stringify(response)
        }
    }

    let authorizationCodeTransaction: AuthorizationCodeTransaction | null = null
    let authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction | null = null
    if (isCdsTransaction) {
        logger.info('CDS transaction', { transactionId });
        authorizationCodeCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)

        logger.info(`Flow type: ${authorizationCodeCdsTransaction?.flowType}`)
        authorizationCodeTransaction = authorizationCodeCdsTransaction as AuthorizationCodeTransaction
    } else {
        logger.info('Regular transaction', { transactionId });
        authorizationCodeTransaction = await authorizationCodeService.getTransaction(transactionId)
        logger.info(`Flow type: ${authorizationCodeTransaction?.flowType}`)
    }

    if (!authorizationCodeTransaction) {
        logger.error('Transaction not found', { transactionId })
        const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
            transactionId: transactionId,
            message: "Transaction not found"
        }
        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeCallbackResponse)
        }
    }
    const flowType = authorizationCodeTransaction.flowType
    logger.info(`Flow type: ${flowType}`)

    if (phoneNumber != authorizationCodeTransaction.phoneNumber) {
        logger.error('Wrong phone number', { transactionId })

        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)

        const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
            transactionId: transactionId,
            message: "Wrong phone number"
        }
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeCallbackResponse)
        }
    }

    if (queryStringParameters!.code === undefined) {
        logger.error(`There is no authorization code in the callback. Open Gateway callback error: ${queryStringParameters?.error} - description: ${queryStringParameters?.error_description}`, { transactionId });

        if (isCdsTransaction && authorizationCodeCdsTransaction != null) {
            await reportCdsFailure(authorizationCodeCdsTransaction, 'MISSING_AUTHORIZATION_CODE')
        }

        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)

        const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
            transactionId: transactionId,
            message: "No authorization code received from Open Gateway."
        }

        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeCallbackResponse)
        }
    }

    if (queryStringParameters!.error !== undefined) {
        logger.error(`Open Gateway callback error: ${queryStringParameters!.error}`, { transactionId });
        if (isCdsTransaction && authorizationCodeCdsTransaction != null) {
            await reportCdsFailure(authorizationCodeCdsTransaction, 'OPEN_GATEWAY_CALLBACK_ERROR')
        }

        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)

        const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
            transactionId: transactionId,
            message: "No authorization code received from Open Gateway"
        }

        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeCallbackResponse)
        }
    }

    try {
        const authorizationCode = queryStringParameters!.code!;
        logger.info('Adding the authorization code to the transaction', { transactionId });
        const response = await authorizationCodeService.updateTransaction(transactionId, authorizationCode)
        logger.info('Authorization code added to the transaction...', { transactionId });

        if (isCdsTransaction && authorizationCodeCdsTransaction != null && flowType === 'SIGNIN_CD') {
            await sendCdsAuthorizationCode(authorizationCodeCdsTransaction)
        }

        if (authorizationCodeFlow === 'PHONE_NUMBER_ASSOCIATION' || authorizationCodeFlow === 'PHONE_NUMBER_VERIFICATION') {
            logger.info('Sending the phone number association/verification command to the queue...', { transactionId });
            await sendPhoneNumberAssociationCommand(transactionId, authorizationCodeFlow)
            logger.info('Phone number association/verification command sent to the queue...', { transactionId });
        }

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify(response)
        }
    } catch (error: any) {
        await clearTransactions(authorizationCodeTransaction, authorizationCodeCdsTransaction)

        if (error.name === 'ConditionalCheckFailedException') {
            const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
                transactionId: transactionId,
                message: "Transaction not found"
            }
            logger.info('Transaction not found...', { transactionId });
            return {
                statusCode: 404,
                headers: corsHeaders,
                body: JSON.stringify(authorizationCodeCallbackResponse)
            }
        }
        const authorizationCodeCallbackResponse: AuthorizationCodeCallbackResponse = {
            transactionId: transactionId,
            message: "Unknown error"
        }
        logger.error('Error adding the authorization code to the transaction...', { transactionId });
        return {
            statusCode: 500,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeCallbackResponse)
        }
    }
}

async function sendPhoneNumberAssociationCommand(transactionId: string, authorizationCodeFlow: AuthorizationCodeFlow) {
    const message: PhoneNumberAssociationCommand = {
        transactionId: transactionId,
        flow: authorizationCodeFlow
    }

    const params = {
        MessageBody: JSON.stringify(message),
        QueueUrl: PHONE_NUMBER_ASSOCIATION_QUEUE_URL
    }
    await sqsClient.send(new SendMessageCommand(params))
}

async function sendCdsAuthorizationCode(authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction): Promise<boolean> {
    const authorizationCodeCds = crypto.randomUUID()

    await authorizationCodeService.updateAuthorizationCodeCdsTransaction(authorizationCodeCdsTransaction.id, { authorizationCodeCds: authorizationCodeCds })

    if (authorizationCodeCdsTransaction.connectionId) {
        apiGatewayManagementApiClient = await getApiGatewayManagementApiClient()

        const authorizationCodeTransactionCdsDtoWsResponse: AuthorizationCodeTransactionCdsDtoWsResponse = {
            type: 'COMMAND',
            data: {
                transactionId: authorizationCodeCdsTransaction.id,
                flowType: authorizationCodeCdsTransaction.flowType,
                authorizationCodeCds: authorizationCodeCds
            } as AuthorizationCodeTransactionCdsDto
        }

        const command = new PostToConnectionCommand({
            ConnectionId: authorizationCodeCdsTransaction.connectionId,
            Data: JSON.stringify(authorizationCodeTransactionCdsDtoWsResponse),
        });

        await apiGatewayManagementApiClient.send(command)

        logger.info('Authorization code CDS sent to client', { transactionId: authorizationCodeCdsTransaction.id });
        return true
    }
    logger.error('There is no connectionId', { transactionId: authorizationCodeCdsTransaction.id });
    return false
}

async function reportCdsFailure(authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction, reason: AuthorizationCodeTransactionCdsDtoWsFailureReason): Promise<boolean> {
    logger.error(`Reporting error to CDS transaction - Reason: ${reason} - FlowType: ${authorizationCodeCdsTransaction.flowType}`, { transactionId: authorizationCodeCdsTransaction.id })

    let connectionId: string | undefined
    if (authorizationCodeCdsTransaction.flowType === 'SIGNUP_CD') {
        if (authorizationCodeCdsTransaction.cdSignInTransactionId) {
            const signInCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(authorizationCodeCdsTransaction.cdSignInTransactionId)
            if (signInCdsTransaction) {
                if (signInCdsTransaction.connectionId) {
                    connectionId = signInCdsTransaction.connectionId
                    logger.info('SIGNIN_CD connectionID found')
                } else {
                    logger.error(`SIGNIN_CD transaction found, but missing connectionId`)
                    return false
                }
            } else {
                logger.error(`SIGNIN_CD transaction not found`)
                return false
            }
        } else {
            logger.error(`Unknown SIGNIN_CD transaction`)
            return false
        }
    } else {
        connectionId = authorizationCodeCdsTransaction.connectionId
    }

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

        logger.info('CDS transaction error sent to client', { transactionId: authorizationCodeCdsTransaction.id });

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
    const cdSignInTransactionId = authorizationCodeCdsTransaction.cdSignInTransactionId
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
        if (authorizationCodeCdsTransaction.flowType === 'SIGNUP_CD') {
            const { cdSignInTransactionId, connectionId } = await findCrossDeviceSignInInfo(authorizationCodeCdsTransaction)
            if (cdSignInTransactionId) {
                logger.error('Deleting authorization code CDS transaction', { transactionId: cdSignInTransactionId })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(cdSignInTransactionId)
            }
        }
        logger.error('Deleting authorization code CDS transaction', { transactionId: authorizationCodeCdsTransaction.id })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(authorizationCodeCdsTransaction.id)
    } else {
        logger.error('Deleting authorization code transaction', { transactionId: authorizationCodeTransaction.id })
        await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)
    }
}