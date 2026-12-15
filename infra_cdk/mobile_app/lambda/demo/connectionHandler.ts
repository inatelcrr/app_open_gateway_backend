import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda"
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { BlockageType, ThrottlingService } from 'throttlinglayer'
import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayDemoService } from 'opengatewaydemolayer'
import { ApiGatewayManagementApiClient, DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { getCorsHeadersForLambda } from "mobile_app/services/cors-headers";

const logger = new Logger({
    serviceName: "OpenGatewayDemo"
});

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const openGatewayDemoService = OpenGatewayDemoService.create()

const apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
    endpoint: process.env.WS_API_ENDPOINT!.replace('wss://', 'https://'),
    region: process.env.AWS_REGION
})

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const connectionId = event.requestContext.connectionId!
    logger.info(`Starting the connection: ${connectionId}..`)

    const userId = event.requestContext.authorizer?.principalId

    if (!userId) {
        logger.error('User is not authenticated...');

        const command = new DeleteConnectionCommand({
            ConnectionId: connectionId
        });
        try {
            await apiGatewayManagementApiClient.send(command)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err });
        }

        return {
            statusCode: 401,
            headers: corsHeaders,
            body: 'Unauthorized'
        };
    }

    const authenticatedUserInfo = await userPhoneInfoService.getAuthenticatedUserInfo(process.env.MOBILE_USER_POOL_ID!, userId)
    if (!authenticatedUserInfo || !authenticatedUserInfo.userId || !authenticatedUserInfo.phone_number) {
        logger.error('User phone info not found.');

        const command = new DeleteConnectionCommand({
            ConnectionId: connectionId
        });
        try {
            await apiGatewayManagementApiClient.send(command)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err });
        }

        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'User phone info not found'
            })
        };
    }

    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${authenticatedUserInfo.phone_number}`, process.env.MOBILE_USER_POOL_ID!)
    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`)

        const command = new DeleteConnectionCommand({
            ConnectionId: connectionId
        });
        try {
            await apiGatewayManagementApiClient.send(command)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err });
        }

        throw new Error('Too many requests')
    }

    await openGatewayDemoService.createDemoTransaction({
        id: connectionId,
        userId: authenticatedUserInfo.userId,
        phoneNumber: authenticatedUserInfo.phone_number,
        ttl: ~~(Date.now() / 1000 + 5 * 60)
    })

    return {
        statusCode: 200,
        headers: corsHeaders,
        body: 'OK'
    }
}