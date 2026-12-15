import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import {
    AuthorizationCodeTransactionRequest,
    AuthorizationCodeTransactionResponse,
    AuthorizationCodeRideSharingTransactionResponse,
    AuthorizationCodeTransaction,
    AuthorizationCodeRideSharingTransaction,
    AuthorizationCodeRideSharingTransactionStepControl,
    AuthorizationCodeTransactionService,
    AuthorizationCodeStateRequest,
    ResolvedFlow
} from 'authorizationcodetransactionlayer';
import { CarrierLookupService } from 'carrierlookuplayer'
import { OpenGatewayService } from 'opengatewaylayer'
import { ThrottlingService, BlockageType, ThrottlingApiResponse } from 'throttlinglayer'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { isValidE164 } from 'mobile_app/services/phone-number-validation';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { CognitoIdentityProviderClient, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { randomBytes } from 'crypto';

const LOGGER_SERVICE_NAME = "AuthorizationCodeFlow"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const openGatewayService = OpenGatewayService.create(
    LOGGER_SERVICE_NAME,
    "",
    process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
    "",
    "",
)

const carrierLookupService = CarrierLookupService.create()

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const ssmClient = new SSMClient({});

const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });

let cachedEncryptionKey: string | undefined;
async function getEncryptionKey(): Promise<string> {
    if (!cachedEncryptionKey) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: process.env.STATE_ENCRYPTION_KEY_PARAM_NAME, WithDecryption: true })
        );
        cachedEncryptionKey = Parameter!.Value!;
    }
    return cachedEncryptionKey;
}

let cachedMobileUserPoolId: string | undefined;
async function getMobileUserPoolId(): Promise<string> {
    if (!cachedMobileUserPoolId) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/mobile-api/mobileUserPoolId' })
        );
        cachedMobileUserPoolId = Parameter?.Value;
    }
    return cachedMobileUserPoolId!;
}

async function isUserRegistered(phoneNumber: string): Promise<boolean> {
    try {
        await cognitoIdentityProviderClient.send(new AdminGetUserCommand({
            UserPoolId: await getMobileUserPoolId(),
            Username: phoneNumber
        }));
        return true;
    } catch {
        return false;
    }
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

    logger.info('Starting authorization code transaction handler..');
    const transactionId = event.requestContext.requestId;

    logger.info('Creating the authorization code transaction', { transactionId });

    let authorizationCodeTransactionRequest: AuthorizationCodeTransactionRequest;
    try {
        authorizationCodeTransactionRequest = safeJsonParse<AuthorizationCodeTransactionRequest>(event.body, 'request body');
    } catch {
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid request body' }) };
    }

    if (!isValidE164(authorizationCodeTransactionRequest.phoneNumber)) {
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid phone number format' }) };
    }

    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${authorizationCodeTransactionRequest.phoneNumber}`, "AUTHORIZATION_1")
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

    const timestamp = Date.now()
    const expiresInSeconds = 5 * 60 //5 minutes ahead, in seconds
    const ttl = ~~(timestamp / 1000 + expiresInSeconds);

    logger.info("Resolving the carrier name")
    const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
        phoneNumber: authorizationCodeTransactionRequest.phoneNumber
    })

    if (carrierLookupResponse?.Carrier == null) {
        logger.error("Carrier lookup failed")
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Can't resolve the mobile carrier to this phone number"
            })
        }
    }
    const mobileCarrier = carrierLookupResponse.Carrier
    logger.info(`Carrier lookup completed - mobile carrier: ${mobileCarrier}`)
    logger.info(`Requested flow: ${authorizationCodeTransactionRequest.flowType}`)

    // Hardening follow-up: the resolved flow is echoed back to the client ONLY as an OPAQUE
    // token (FLOW_A = run sign-up / FLOW_B = skip sign-up), never the plaintext SIGNUP/SIGNIN —
    // returning the semantic value would re-expose the registration-status oracle on the wire.
    // The internal `flowType` (used for the stored transaction and the encrypted state) keeps the
    // real value; only the response field is masked.
    let resolvedFlow: ResolvedFlow | undefined;
    if (authorizationCodeTransactionRequest.flowType === 'SIGNIN') {
        const registered = await isUserRegistered(authorizationCodeTransactionRequest.phoneNumber);
        const resolvedFlowType = registered ? 'SIGNIN' : 'SIGNUP';
        resolvedFlow = registered ? 'FLOW_B' : 'FLOW_A';
        if (resolvedFlowType !== authorizationCodeTransactionRequest.flowType) {
            logger.info(`Server-resolved flow differs from requested (masked token: ${resolvedFlow})`, { transactionId });
            authorizationCodeTransactionRequest.flowType = resolvedFlowType;
        }
    }

    const openGatewayConfig = openGatewayService.checkOperationFlowTypeByMobileCarrier(authorizationCodeTransactionRequest.phoneNumber, authorizationCodeTransactionRequest.flowType, mobileCarrier)

    if (openGatewayConfig) {
        logger.info(`Opening transaction - flow: ${authorizationCodeTransactionRequest.flowType}`, { transactionId })

        const statePayload = JSON.stringify({
            transactionId,
            phoneNumber: authorizationCodeTransactionRequest.phoneNumber,
            authorizationCodeFlow: authorizationCodeTransactionRequest.flowType
        } as AuthorizationCodeStateRequest);

        const encryptionKey = await getEncryptionKey();
        const state = authorizationCodeService.encryptState(statePayload, encryptionKey);

        if (authorizationCodeTransactionRequest.flowType === 'RIDE_SHARING') {
            const stepTicket = randomBytes(16).toString('hex');
            const stepControl: AuthorizationCodeRideSharingTransactionStepControl[] = [{
                stepNumber: 1,
                stepExpiration: timestamp + 30 * 1000,
                stepTicket: stepTicket,
                ticketUsed: false
            }];

            const rideSharingTransaction: AuthorizationCodeRideSharingTransaction = {
                id: transactionId,
                phoneNumber: authorizationCodeTransactionRequest.phoneNumber,
                mobileCarrier: mobileCarrier,
                expiresInSeconds: expiresInSeconds,
                deviceType: authorizationCodeTransactionRequest.deviceType,
                flowType: authorizationCodeTransactionRequest.flowType,
                stepControl: stepControl,
                ttl: ttl
            };

            await authorizationCodeService.createRideSharingTransaction(rideSharingTransaction);
            logger.info('Authorization code ride sharing transaction created...', { transactionId });

            const rideSharingResponse: AuthorizationCodeRideSharingTransactionResponse = {
                transactionId: transactionId,
                expiresInSeconds: expiresInSeconds,
                mobileCarrier: mobileCarrier,
                baseUrl: openGatewayConfig.baseUrl,
                apiUrl: openGatewayConfig.apiUrl,
                clientId: openGatewayConfig.clientId,
                state: state,
                stepTicket: stepTicket
            };

            logger.info('Returning the authorization code ride sharing transaction response', { transactionId });
            return {
                statusCode: 201,
                headers: corsHeaders,
                body: JSON.stringify(rideSharingResponse)
            };
        }

        const authorizationCodeTransaction: AuthorizationCodeTransaction = {
            id: transactionId,
            phoneNumber: authorizationCodeTransactionRequest.phoneNumber,
            mobileCarrier: mobileCarrier,
            expiresInSeconds: expiresInSeconds,
            deviceType: authorizationCodeTransactionRequest.deviceType,
            flowType: authorizationCodeTransactionRequest.flowType,
            ttl: ttl
        };

        await authorizationCodeService.createTransaction(authorizationCodeTransaction)
        logger.info('Authorization code transaction created..', { transactionId });

        const authorizationCodeTransactionResponse: AuthorizationCodeTransactionResponse = {
            transactionId: transactionId,
            expiresInSeconds: expiresInSeconds,
            mobileCarrier: mobileCarrier,
            baseUrl: openGatewayConfig.baseUrl,
            apiUrl: openGatewayConfig.apiUrl,
            clientId: openGatewayConfig.clientId,
            state: state,
            ...(resolvedFlow && { resolvedFlow })
        };

        logger.info('Returning the authorization code transaction response', { transactionId });
        return {
            statusCode: 201,
            headers: corsHeaders,
            body: JSON.stringify(authorizationCodeTransactionResponse)
        };
    } else {
        logger.error(`Operation not supported with this carrier: ${mobileCarrier}`, { transactionId })
        return {
            statusCode: 412,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Operation not supported with this carrier"
            })
        }
    }
}