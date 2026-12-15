import { APIGatewayRequestAuthorizerHandler } from "aws-lambda";
import { Logger } from '@aws-lambda-powertools/logger';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import {
    AuthorizationCodeTransactionService,
} from 'authorizationcodetransactionlayer';
import { ThrottlingService, BlockageType } from 'throttlinglayer'
import { ApiGatewayManagementApiClient, DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { createHash } from 'crypto';

const logger = new Logger({ serviceName: "CrossDeviceSignIn" });

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const ssm = new SSMClient({});
let cachedSecret: Uint8Array | null = null;
async function getJWTSecret(): Promise<Uint8Array> {
    if (cachedSecret) {
        return cachedSecret;
    }

    const response = await ssm.send(
        new GetParameterCommand({
            Name: process.env.CROSS_DEVICE_SIGNIN_JWT_SECRET_PARAM_NAME,
            WithDecryption: true
        })
    );

    cachedSecret = new TextEncoder().encode(response.Parameter!.Value!);
    return cachedSecret;
}

const apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
    endpoint: process.env.WS_API_ENDPOINT!.replace('wss://', 'https://'),
    region: process.env.AWS_REGION
})

export const handler: APIGatewayRequestAuthorizerHandler = async (event) => {
    logger.info('WebSocket JWT authorizer started.');

    const token = event.queryStringParameters?.token;

    if (!token) {
        logger.error('No token provided');
        throw new Error('Unauthorized');
    }

    try {
        const secret = await getJWTSecret();
        const { compactDecrypt, jwtVerify } = await import('jose');

        const encryptionSecret = createHash('sha256').update(secret).digest();
        const { plaintext } = await compactDecrypt(token, encryptionSecret);
        const signedToken = new TextDecoder().decode(plaintext);

        const { payload } = await jwtVerify(signedToken, secret, {
            algorithms: ['HS256']
        });

        const transactionId = payload.sub as string;
        const jti = payload.jti as string;

        logger.info('Starting JWT verification', {
            transactionId: payload.sub,
        });

        if (payload.purpose !== 'ws_connect') {
            logger.error('Invalid token purpose', { transactionId });
            throw new Error('Unauthorized');
        }

        logger.info('The JWT purpose is valid..')

        const transaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)
        if (transaction == null) {
            logger.error('Transaction not found', { transactionId });
            throw new Error('Unauthorized');
        }

        logger.info('CDS transaction found')

        const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${transaction.phoneNumber}`, "AUTHORIZATION_2")
        if (blockageType != BlockageType.NONE) {
            logger.error('User is blocked', { transactionId });
            const existingTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransactionByPhoneNumber(transaction.phoneNumber)
            if (existingTransaction) {
                logger.error("Multiple transactions on this phone number", { transactionId: existingTransaction.id })
                logger.error('Deleting authorization code CDS transaction', { transactionId: existingTransaction.id })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(existingTransaction.id)
            }

            logger.error(`Blockage type: ${blockageType}`, { transactionId })
            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
            throw new Error('Too many requests')
        }

        if (transaction.jti != jti) {
            logger.error('JTI is invalid', { transactionId });
            const existingTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransactionByPhoneNumber(transaction.phoneNumber)
            if (existingTransaction) {
                logger.error("Multiple transactions on this phone number", { transactionId: existingTransaction.id })
                logger.error('Deleting authorization code CDS transaction', { transactionId: existingTransaction.id })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(existingTransaction.id)
            }
            logger.error('JTI mismatch');
            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
            throw new Error('Unauthorized');
        }

        logger.info('JTI is valid')

        if (transaction.accessTokenUsed == true) {
            logger.error('Access token already used')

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
                    logger.warn(`Connection ${connectionControl.transactionId} already closed`, { err });
                }

                logger.error('Deleting authorization code CDS transaction', { transactionId: connectionControl.transactionId })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(connectionControl.transactionId)
            }

            const existingTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransactionByPhoneNumber(transaction.phoneNumber)
            if (existingTransaction) {
                logger.error("Multiple transactions on this phone number", { transactionId: existingTransaction.id })
                logger.error('Deleting authorization code CDS transaction', { transactionId: existingTransaction.id })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(existingTransaction.id)
            }

            logger.error('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
            logger.error('Token already used', { transactionId });
            throw new Error('Unauthorized');
        }

        logger.info('Updating transaction to mark access token as used', { transactionId })

        await authorizationCodeService.updateAuthorizationCodeCdsTransaction(transactionId, { accessTokenUsed: true })
        logger.info('Authorized', { transactionId });

        return {
            principalId: transactionId,
            policyDocument: {
                Version: '2012-10-17',
                Statement: [{
                    Action: 'execute-api:Invoke',
                    Effect: 'Allow',
                    Resource: event.methodArn
                }]
            },
            context: { transactionId: transactionId }
        };
    } catch (error) {
        logger.error('Authorization failed', { error });
        throw new Error('Unauthorized');
    }
};
