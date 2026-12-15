import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import { ThrottlingService, BlockageType, ThrottlingApiResponse } from 'throttlinglayer'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { OpenGatewayDemoService, OpenGatewayDemoWSAccessTicket, OpenGatewayDemoWSAccessTicketResponse, OpenGatewayDemoWSAccessTicketTransaction } from 'opengatewaydemolayer'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { UserPhoneInfoService } from 'userphoneinfolayer'

const LOGGER_SERVICE_NAME = "OpenGatewayDemo"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const ssmClient = new SSMClient({});

let cachedEncryptionKey: string | undefined;
async function getEncryptionKey(): Promise<string> {
    if (!cachedEncryptionKey) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: process.env.WS_TICKET_ENCRYPTION_KEY_PARAM_NAME, WithDecryption: true })
        );
        cachedEncryptionKey = Parameter!.Value!;
    }
    return cachedEncryptionKey;
}

const openGatewayDemoService = OpenGatewayDemoService.create()

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    logger.info('Starting demo WS access ticket handler...');

    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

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

    const authenticatedUserInfo = await userPhoneInfoService.getAuthenticatedUserInfo(userPoolId, userId);
    if (!authenticatedUserInfo || !authenticatedUserInfo.userId || !authenticatedUserInfo.phone_number) {
        logger.info('Authenticated user phone info not found.');
        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'User phone info not found'
            })
        };
    }

    const userPhoneInfo = await userPhoneInfoService.getUserPhoneInfo(userId)
    if (!userPhoneInfo) {
        logger.info('User phone info not found.');
        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'User phone info not found'
            })
        };
    }

    if (userPhoneInfo.isBlocked) {
        logger.info('User phone is blocked.');
        return {
            statusCode: 403,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'User phone is blocked'
            })
        };
    }

    // R17/F-05: the request body no longer provides a scope (it was client-controlled and is
    // now derived from the server-side grantedScope below), so there is nothing to parse here.

    logger.info('Creating the ticket transaction')
    const expiration = Date.now() + (1000 * 5) // 5 seconds
    // R17/F-05: the ticket scope must be derived from the server-side record, never copied
    // from the request body (which the client controls, and could set to e.g. "admin").
    // Mirror the mapping used when grantedScope is written in verifyAuthChallengeResponse.
    const scope = userPhoneInfo.grantedScope === 'READ_WRITE' ? 'read,write' : 'read'
    const ticketTransaction: OpenGatewayDemoWSAccessTicketTransaction = {
        id: `#WS_ACCESS_TICKET_${crypto.randomUUID()}`,
        scope: scope,
        expiration: expiration,
        userId: authenticatedUserInfo.userId,
        phoneNumber: authenticatedUserInfo.phone_number,
        ttl: ~~(expiration / 1000)
    }
    await openGatewayDemoService.createWSAccessTicketTransaction(ticketTransaction)

    logger.info('Encrypting the ticket')
    const ticket: OpenGatewayDemoWSAccessTicket = {
        id: ticketTransaction.id,
        scope: ticketTransaction.scope,
        userId: ticketTransaction.userId,
        phoneNumber: ticketTransaction.phoneNumber,
        expiration: ticketTransaction.expiration
    }
    const encryptionKey = await getEncryptionKey();
    const encryptedTicket = openGatewayDemoService.encryptOpenGatewayDemoWSAccessTicket(ticket, encryptionKey)

    const openGatewayDemoWSAccessTicketResponse: OpenGatewayDemoWSAccessTicketResponse = {
        wsAccessTicket: encryptedTicket,
    }
    logger.info('Returning the ticket')
    
    return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify(openGatewayDemoWSAccessTicketResponse)
    }
}