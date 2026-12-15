import { Logger } from '@aws-lambda-powertools/logger';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DeleteUserPhoneService } from 'mobile_app/layers/delete_user_phone/delete-user-phone';
import { UserPhoneInfoService } from 'mobile_app/layers/user_phone_info/user-phone-info';
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { BlockageType, ThrottlingService, ThrottlingApiResponse } from 'throttlinglayer'
import { AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer';

const logger = new Logger({
    serviceName: "DeleteUserPhone"
});

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const deleteUserPhoneService = DeleteUserPhoneService.create(
    process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_DDB2_TABLE_NAME!,
    process.env.USER_INFO_DDB_TABLE_NAME!,
    process.env.KYC_MATCH_TABLE_NAME!,
    process.env.AMPLIFY_OPERATIONS_TABLE_NAME!,
    process.env.AMPLIFY_ASSOCIATED_DEVICES_TABLE_NAME!,
    process.env.AMPLIFY_OPEN_GATEWAY_TEMP_EVENTS_TABLE_NAME!,
    process.env.AMPLIFY_USER_COMPLETE_REGISTRATION_TABLE_NAME!,
    process.env.DEMO_MARKETING_DDB_TABLE_NAME!,
    process.env.AWS_REGION!
);

const userPhoneInfo = UserPhoneInfoService.create(
    process.env.USER_INFO_DDB_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    logger.info('DeleteUserPhoneHandler called.');
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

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

    try {
        if (event.httpMethod === 'DELETE') {
            const authenticatedUserInfo = await userPhoneInfo.getAuthenticatedUserInfo(userPoolId, userId);

            if (!authenticatedUserInfo || !authenticatedUserInfo.userId || !authenticatedUserInfo.phone_number) {
                logger.info('User phone info not found.');
                return {
                    statusCode: 404,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: 'User phone info not found'
                    })
                };
            } else {
                await deleteUserPhoneService.deleteUserPhone(
                    authenticatedUserInfo.phone_number,
                    authenticatedUserInfo.userId,
                    userPoolId
                );
                
                await authorizationCodeService.deleteUserScopeTransaction(authenticatedUserInfo.phone_number)
                
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: 'User phone info deleted'
                    })
                };
            }
        } else {
            return {
                statusCode: 405,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Method not allowed' })
            };
        }

    } catch (error) {
        logger.error('Error in DeleteUserPhoneHandler', error as Error);
        return {
            statusCode: 500,
            headers: corsHeaders,
            body: JSON.stringify({ message: 'Internal Server Error' })
        };
    }
}
