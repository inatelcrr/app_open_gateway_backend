import { APIGatewayRequestAuthorizerHandler } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayDemoService } from 'opengatewaydemolayer'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

const logger = new Logger({
    serviceName: "OpenGatewayDemo"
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

export const handler: APIGatewayRequestAuthorizerHandler = async (event) => {
    logger.info('Starting the authorizer handler...')

    let isTicketValid = false
    let userId: string | undefined = undefined
    let ticketId: string | undefined = undefined

    try {
        const ticket = event.queryStringParameters?.token;
        if (!ticket) {
            logger.error('No token provided')
            throw new Error('No token.');
        }

        const encryptionKey = await getEncryptionKey();
        logger.info('Decrypting the ticket')
        const openGatewayDemoWSAccessTicket = openGatewayDemoService.decryptOpenGatewayDemoWSAccessTicket(ticket, encryptionKey)

        logger.info('Fetching the ticket transaction')
        const ticketTransaction = await openGatewayDemoService.getWSAccessTicketTransaction(openGatewayDemoWSAccessTicket.id)
        if (ticketTransaction === null) {
            logger.error('Ticket transaction not found')
            throw new Error('Unauthorized');
        }

        logger.info('Validating the ticket')
        if (ticketTransaction.userId !== openGatewayDemoWSAccessTicket.userId ||
            ticketTransaction.phoneNumber !== openGatewayDemoWSAccessTicket.phoneNumber ||
            ticketTransaction.scope !== openGatewayDemoWSAccessTicket.scope) {
            logger.error('Ticket transaction fields do not match the decrypted ticket')
            throw new Error('Unauthorized');
        }

        const currentTime = Date.now();
        if (currentTime > ticketTransaction.expiration) {
            logger.error('Ticket has expired')
            throw new Error('Unauthorized');
        }

        isTicketValid = true;
        userId = openGatewayDemoWSAccessTicket.userId;
        ticketId = openGatewayDemoWSAccessTicket.id; 

        logger.info('The ticket is valid')
    } catch {
        logger.error('Failed to parse or get the ticket')
    }

    if (ticketId !== undefined) {
        await openGatewayDemoService.deleteWSAccessTicketTransaction(ticketId)
    }

    if (isTicketValid && (userId !== undefined)) {
        return {
            principalId: userId,
            policyDocument: {
                Version: '2012-10-17',
                Statement: [{
                    Action: 'execute-api:Invoke',
                    Effect: 'Allow',
                    Resource: event.methodArn
                }]
            },
            context: { userId: userId, }
        };
    } else {
        logger.error('Ticket not valid. Unauthorized')
        throw new Error('Unauthorized');
    }
};