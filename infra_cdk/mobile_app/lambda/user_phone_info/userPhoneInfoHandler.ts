import { Logger } from '@aws-lambda-powertools/logger';
import { UserPhoneInfoService, UserPhoneInfoApiResponse } from 'userphoneinfolayer'
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { BlockageType, ThrottlingService, ThrottlingApiResponse } from 'throttlinglayer'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';

const logger = new Logger({
    serviceName: "UserPhoneInfo"
});

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const method = event.httpMethod;
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

    logger.info('User phone info handler...')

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

    if (method === 'GET') {
        const userPhoneInfo = await userPhoneInfoService.getUserPhoneInfo(userId)
        if (!userPhoneInfo) {
            logger.info('User phone info not found...')
            return {
                statusCode: 404,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: 'User phone info not found'
                })
            }
        } else {
            const userPhoneInfoApiResponse: UserPhoneInfoApiResponse = userPhoneInfo
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify(userPhoneInfoApiResponse)
            }
        }
    } else {
        return {
            statusCode: 405,
            headers: corsHeaders,
            body: JSON.stringify({ message: 'Method not allowed' })
        };
    }
}