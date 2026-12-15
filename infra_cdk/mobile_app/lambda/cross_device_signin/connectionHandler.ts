import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda"
import { BlockageType, ThrottlingService } from 'throttlinglayer'
import { Logger } from '@aws-lambda-powertools/logger';
import { ApiGatewayManagementApiClient, DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import {
    AuthorizationCodeTransactionService,
} from 'authorizationcodetransactionlayer';
import { getCorsHeadersForLambda } from "mobile_app/services/cors-headers";

const logger = new Logger({
    serviceName: "CrossDeviceSignIn"
});

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
    endpoint: process.env.WS_API_ENDPOINT!.replace('wss://', 'https://'),
    region: process.env.AWS_REGION
})

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const connectionId = event.requestContext.connectionId!
    const transactionId = event.requestContext.authorizer?.transactionId! as string;

    logger.info(`Starting the connection: ${connectionId}...`, { transactionId })

    //Checking if there is another connection under the same transactionId
    const connectionControl = await authorizationCodeService.getCdsConnectionControl(transactionId)
    if (connectionControl) {
        logger.error(`There is already a connection with the same transactionId: ${transactionId}. Deleting both connections.`, { transactionId })

        logger.error('Deleting authorization code CDS transaction', { transactionId })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)

        //In this case, the connectionId is persisted at the transactionId field
        const command = new DeleteConnectionCommand({
            ConnectionId: connectionControl.transactionId
        });        
        try {
            await apiGatewayManagementApiClient.send(command)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err });
        }

        logger.error('Deleting authorization code CDS transaction', { transactionId: connectionControl.transactionId })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(connectionControl.transactionId)

        return {
            statusCode: 412,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Pre condition failed'
            })
        };
    }

    const authorizationCodeCdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)
    if (authorizationCodeCdsTransaction == null) {
        logger.error('Authorization code CDS transaction not found', { transactionId })

        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Authorization code CDS transaction not found'
            })
        };
    }

    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${authorizationCodeCdsTransaction.phoneNumber}`, "AUTHORIZATION_2")
    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`, { transactionId })
        logger.error('Deleting authorization code CDS transaction', { transactionId })
        await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)

        return {
            statusCode: 429,
            headers: corsHeaders,
            body: 'Too many requests'
        }
    }

    await authorizationCodeService.updateAuthorizationCodeCdsTransaction(transactionId, { connectionId: connectionId })

    //Creating the connection control by connectionId
    await authorizationCodeService.createCdsConnectionControl({
        connectionId: connectionId,
        transactionId: transactionId,
        phoneNumber: authorizationCodeCdsTransaction.phoneNumber
    })

    //Creating the connection control by transactionId
    await authorizationCodeService.createCdsConnectionControl({
        connectionId: transactionId,
        transactionId: connectionId,
        phoneNumber: authorizationCodeCdsTransaction.phoneNumber
    })

    return {
        statusCode: 200,
        headers: corsHeaders,
        body: 'OK'
    }
}