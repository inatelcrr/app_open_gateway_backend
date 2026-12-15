import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayDemoService, OpenGatewayFailedDemoData, OpenGatewayDemoStatus, OpenGatewayDemoUnsubscriptionRequest, OpenGatewayDemoUnsubscriptionResponse, OpenGatewayDemoTransaction } from 'opengatewaydemolayer'
import { ThrottlingService, BlockageType } from 'throttlinglayer'
import { getCorsHeadersForLambda } from "mobile_app/services/cors-headers";
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';

const LOGGER_SERVICE_NAME = "OpenGatewayDemo"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const openGatewayDemoService = OpenGatewayDemoService.create()
const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

interface WebSocketMessage {
    data: OpenGatewayDemoUnsubscriptionRequest;
}

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const connectionId = event.requestContext.connectionId!

    let message: { data: OpenGatewayDemoUnsubscriptionRequest };
    try {
        message = safeJsonParse<{ data: OpenGatewayDemoUnsubscriptionRequest }>(event.body, 'request body');
    } catch {
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid request body' }) };
    }
    const openGatewayDemoUnsubscriptionRequest = message.data as OpenGatewayDemoUnsubscriptionRequest;

    logger.info('Fetching demo transaction.')
    const demoTransaction = await openGatewayDemoService.getDemoTransaction(connectionId)
    if (!demoTransaction) {
        logger.error("Demo transaction not found..", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'DEMO_TRANSACTION_NOT_FOUND'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err });
        }
        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Demo transaction not found'
            })
        };
    }

    await isUserBlocked(demoTransaction, connectionId);

    let result = false
    if (openGatewayDemoUnsubscriptionRequest.subscription1) {
        result = await openGatewayDemoService.demoUnsubscribe({
            phoneNumber: demoTransaction.phoneNumber,
        })

    }

    await openGatewayDemoService.postToClient(connectionId, {
        type: 'UNSUBSCRIBE_RESPONSE',
        data: {
            subscription1Succeed: result
        } as OpenGatewayDemoUnsubscriptionResponse
    })

    try {
        await openGatewayDemoService.disconnectClient(connectionId)
    } catch (err) {
        logger.warn(`Connection ${connectionId} already closed`, { err });
    }
    return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
            message: 'OK'
        })
    }
}

async function isUserBlocked(demoTransaction: OpenGatewayDemoTransaction, connectionId: string) {
    logger.info('Checking if the user is blocked', { connectionId });
    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${demoTransaction.phoneNumber}`, process.env.MOBILE_USER_POOL_ID!);
    if (blockageType != BlockageType.NONE) {
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'TOO_MANY_REQUESTS'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })

        try {
            await openGatewayDemoService.disconnectClient(connectionId);
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)
        logger.error(`Blockage type: ${blockageType}`, { connectionId: connectionId });
        throw new Error('Too many requests');
    }
}
