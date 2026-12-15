import { Logger } from '@aws-lambda-powertools/logger';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { BlockageType, ThrottlingService, ThrottlingApiResponse } from 'throttlinglayer'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';

const LOGGER_SERVICE_NAME = "OpenGatewayDemo"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const method = event.httpMethod;
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

    logger.info('Generic demo3 handler...')

    const blockageType = await throttlingService.checkTokenBucket(userId, userPoolId)
    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`)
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


    return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ message: 'Bad request' })
    };
}