import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayDemoService, OpenGatewayDemoStatus, OpenGatewayDemoTransaction, OpenGatewayFailedDemoData } from 'opengatewaydemolayer'
import { ThrottlingService, BlockageType } from 'throttlinglayer'

const LOGGER_SERVICE_NAME = "OpenGatewayDemo"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const openGatewayDemoService = OpenGatewayDemoService.create()
const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const connectionId = event.requestContext.connectionId!
    logger.info('Starting demo3..')

    logger.info('Fetching demo transaction...', { connectionId })
    const demoTransaction = await openGatewayDemoService.getDemoTransaction(connectionId)
    if (!demoTransaction) {
        logger.error("Demo transaction not found", { connectionId })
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
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        return {
            statusCode: 200,
            body: JSON.stringify({
                message: 'Demo transaction not found'
            })
        };
    }

    await isUserBlocked(demoTransaction, connectionId);

    await openGatewayDemoService.postToClient(connectionId, {
        type: 'STATUS',
        data: {
            finished: true,
            failure: false,
        }
    })



    
    try {
        await openGatewayDemoService.disconnectClient(connectionId)
    } catch (err) {
        logger.warn(`Connection ${connectionId} already closed`, { err });
    }

    return {
        statusCode: 200,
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
