import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import {
    AuthorizationCodeTransactionService,
    AuthorizationCodeTransactionCdsRequest,
    AuthorizationCodeTransactionCdsResponse,
    AuthorizationCodeStateRequest
} from 'authorizationcodetransactionlayer';
import { CarrierLookupService } from 'carrierlookuplayer'
import { OpenGatewayService } from 'opengatewaylayer'
import { ThrottlingService, BlockageType, ThrottlingApiResponse } from 'throttlinglayer'
import { Logger } from '@aws-lambda-powertools/logger';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { randomBytes, createHash } from 'crypto';
import { CognitoIdentityProviderClient, AdminGetUserCommand } from "@aws-sdk/client-cognito-identity-provider";
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { isValidE164 } from 'mobile_app/services/phone-number-validation';
import { escapeHtml, jsStringLiteral } from 'mobile_app/services/html-escape';

const LOGGER_SERVICE_NAME = "CrossDeviceSignIn"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const ssmClient = new SSMClient({});
let cachedSecret: Uint8Array | null = null;

async function getJWTSecret(): Promise<Uint8Array> {
    if (cachedSecret) {
        return cachedSecret;
    }

    const response = await ssmClient.send(
        new GetParameterCommand({
            Name: process.env.CROSS_DEVICE_SIGNIN_JWT_SECRET_PARAM_NAME,
            WithDecryption: true
        })
    );

    cachedSecret = new TextEncoder().encode(response.Parameter!.Value!);
    return cachedSecret;
}

const openGatewayService = OpenGatewayService.create(
    LOGGER_SERVICE_NAME,
    "",
    process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
    "",
    "",
)

const s3Client = new S3Client({});

const carrierLookupService = CarrierLookupService.create()

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);
const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });

let crossDeviceSignInBucketName: string | undefined;
async function getCrossDeviceSignInBucketName(): Promise<string> {
    if (!crossDeviceSignInBucketName) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/ws-cross-device-signin/bucket-name' })
        );
        crossDeviceSignInBucketName = Parameter?.Value;
    }
    return crossDeviceSignInBucketName!;
}

let mobileUserPoolId: string | undefined;
async function getMobileUserPoolId(): Promise<string> {
    if (!mobileUserPoolId) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/mobile-api/mobileUserPoolId' })
        );
        mobileUserPoolId = Parameter?.Value;
    }
    return mobileUserPoolId!;
}

let mobileUserPoolClientId: string | undefined;
async function getMobileUserPoolClientId(): Promise<string> {
    if (!mobileUserPoolClientId) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/mobile-api/mobileUserPoolClientId' })
        );
        mobileUserPoolClientId = Parameter?.Value;
    }
    return mobileUserPoolClientId!;
}

let cdsWsApiEndpoint: string | undefined;
async function getCdsWsApiEndpoint(): Promise<string> {
    if (!cdsWsApiEndpoint) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/ws-cross-device-signin-api/url' })
        );
        cdsWsApiEndpoint = Parameter?.Value;
    }
    return cdsWsApiEndpoint!;
}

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

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const httpMethod = event.httpMethod
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

    if (httpMethod === 'POST') {
        let authorizationCodeTransactionCdsRequest: AuthorizationCodeTransactionCdsRequest;
        try {
            authorizationCodeTransactionCdsRequest = safeJsonParse<AuthorizationCodeTransactionCdsRequest>(event.body, 'request body');
        } catch {
            return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid request body' }) };
        }

        if (!isValidE164(authorizationCodeTransactionCdsRequest.phoneNumber)) {
            return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid phone number format' }) };
        }

        const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${authorizationCodeTransactionCdsRequest.phoneNumber}`, "AUTHORIZATION_2")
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

        const transactionId = `CDS_${event.requestContext.requestId}`;
        logger.info('Creating the authorization code transaction.', { transactionId });
        logger.info(`Requested flow: ${authorizationCodeTransactionCdsRequest.flowType}`, { transactionId })

        logger.info("Resolving the carrier name..", { transactionId })
        const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
            phoneNumber: authorizationCodeTransactionCdsRequest.phoneNumber
        })

        if (carrierLookupResponse?.Carrier == null) {
            logger.error("Carrier lookup failed", { transactionId })
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Can't resolve the mobile carrier to this phone number"
                })
            }
        }
        const mobileCarrier = carrierLookupResponse.Carrier
        logger.info(`Carrier lookup completed - mobile carrier: ${mobileCarrier}`, { transactionId })

        const openGatewayConfig = openGatewayService.checkOperationFlowTypeByMobileCarrier(authorizationCodeTransactionCdsRequest.phoneNumber, authorizationCodeTransactionCdsRequest.flowType, mobileCarrier)

        if (openGatewayConfig) {
            let accessToken = ""
            let jti = ""
            let s3SignedUrl = ""
            let shortUrl = ""
            let cdSignInTransactionId: string | undefined

            const statePayload = JSON.stringify({
                transactionId,
                phoneNumber: authorizationCodeTransactionCdsRequest.phoneNumber,
                authorizationCodeFlow: authorizationCodeTransactionCdsRequest.flowType
            } as AuthorizationCodeStateRequest);

            const encryptionKey = await getEncryptionKey();
            const state = authorizationCodeService.encryptState(statePayload, encryptionKey);

            if (authorizationCodeTransactionCdsRequest.flowType === 'SIGNIN_CD') {
                logger.info('Creating the cross-device signin page', { transactionId })
                try {
                    await authorizationCodeService.createAuthorizationCodeCdsTransactionByPhoneNumber({
                        phoneNumber: authorizationCodeTransactionCdsRequest.phoneNumber,
                        transactionId: transactionId
                    })
                } catch (error) {
                    // R13: the conditional create (attribute_not_exists) rejects a second slot
                    // for the same number. A SIGNIN_CD flow is already in progress for this
                    // phone; reject rather than overwrite the existing session's slot.
                    if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
                        logger.warn('A cross-device signin flow is already in progress for this phone number', { transactionId })
                        return {
                            statusCode: 409,
                            headers: corsHeaders,
                            body: JSON.stringify({
                                message: 'A cross-device signin flow is already in progress for this phone number'
                            })
                        }
                    }
                    throw error
                }

                const secret = await getJWTSecret();
                jti = randomBytes(16).toString('hex');

                const { SignJWT, CompactEncrypt } = await import('jose');
                const signedToken = await new SignJWT({
                    transactionId: transactionId,
                    jti: jti,
                    purpose: 'ws_connect'
                })
                    .setProtectedHeader({ alg: 'HS256' })
                    .setIssuedAt()
                    .setExpirationTime('5m')
                    .setSubject(transactionId)
                    .sign(secret);

                const encryptionSecret = createHash('sha256').update(secret).digest(); // derive a 256-bit key
                accessToken = await new CompactEncrypt(new TextEncoder().encode(signedToken))
                    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                    .encrypt(encryptionSecret);

                // R05: resolve SIGNUP_CD vs SIGNIN_CD on the server and inject only the chosen
                // flow into the page — not a raw "registered" boolean. The page follows this
                // value to decide whether it must run the sign-up step on the mobile device.
                //
                // Hardening follow-up: inject an OPAQUE token, never the plaintext SIGNUP_CD/
                // SIGNIN_CD — the CDS page source is delivered to the device and the semantic value
                // would reveal registration status. FLOW_A_CD = run sign-up / FLOW_B_CD = skip it.
                const isPhoneNumberRegistered = await isUserRegistered(authorizationCodeTransactionCdsRequest.phoneNumber)
                const resolvedFlow: 'FLOW_A_CD' | 'FLOW_B_CD' = isPhoneNumberRegistered ? 'FLOW_B_CD' : 'FLOW_A_CD'

                s3SignedUrl = await createCdsPage({
                    transactionId: transactionId,
                    phoneNumber: authorizationCodeTransactionCdsRequest.phoneNumber,
                    mobileCarrier: mobileCarrier,
                    mobileUserPoolClientId: await getMobileUserPoolClientId(),
                    openGatewayApiUrl: openGatewayConfig.apiUrl,
                    openGatewayClientId: openGatewayConfig.clientId,
                    openGatewayBaseUrl: openGatewayConfig.baseUrl,
                    openGatewayAuthorizationUrl: `https://${event.requestContext.apiId}.execute-api.${process.env.AWS_REGION!}.amazonaws.com/${event.requestContext.stage}`,
                    resolvedFlow: resolvedFlow,
                    state: state
                })
                shortUrl = `https://${event.requestContext.apiId}.execute-api.${process.env.AWS_REGION!}.amazonaws.com/${event.requestContext.stage}/authorizationcodeurlshortenercds/${transactionId}`;
            } else {
                const authorizationCodeCdsTransactionByPhoneNumber = await authorizationCodeService.getAuthorizationCodeCdsTransactionByPhoneNumber(authorizationCodeTransactionCdsRequest.phoneNumber)
                if (authorizationCodeCdsTransactionByPhoneNumber) {
                    cdSignInTransactionId = authorizationCodeCdsTransactionByPhoneNumber.transactionId
                    logger.info(`Existing SIGNIN_CD transaction found: ${cdSignInTransactionId}`, { transactionId })
                } else {
                    logger.error("No existing SIGNIN_CD transaction found for this phone number. SIGNUP_CD flow should be initiated after SIGNIN_CD flow", { transactionId })
                    return {
                        statusCode: 401,
                        headers: corsHeaders,
                        body: JSON.stringify({
                            message: "SIGNIN Authorization code transaction not found"
                        })
                    }
                }
            }

            const authorizationCodeTransactionCds = await authorizationCodeService.createAuthorizationCodeCdsTransaction({
                id: transactionId,
                phoneNumber: authorizationCodeTransactionCdsRequest.phoneNumber,
                mobileCarrier: mobileCarrier,
                deviceType: authorizationCodeTransactionCdsRequest.deviceType,
                flowType: authorizationCodeTransactionCdsRequest.flowType,
                accessToken: accessToken,
                jti: jti,
                shortUrl: shortUrl,
                longS3Url: s3SignedUrl,
                cdSignInTransactionId: cdSignInTransactionId,
            })
            logger.info('Authorization code transaction created...', { transactionId });

            const authorizationCodeTransactionCdsResponse: AuthorizationCodeTransactionCdsResponse = {
                transactionId: transactionId,
                expiresInSeconds: authorizationCodeTransactionCds.expiresInSeconds,
                mobileCarrier: mobileCarrier,
                baseUrl: openGatewayConfig.baseUrl,
                apiUrl: openGatewayConfig.apiUrl,
                clientId: openGatewayConfig.clientId,
                shortUrl: shortUrl,
                accessToken: accessToken,
                cdsWsApiEndpoint: await getCdsWsApiEndpoint(),
                state: state
            };

            return {
                statusCode: 201,
                headers: corsHeaders,
                body: JSON.stringify(authorizationCodeTransactionCdsResponse)
            };
        } else {
            logger.error("Operation not supported with this carrier", { transactionId })
            return {
                statusCode: 412,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Operation not supported with this carrier"
                })
            }
        }
    } else if (httpMethod === 'DELETE') {
        const token = event.headers.Authorization
        const transactionId = event.pathParameters!.transactionId!
        logger.info('Deleting CDS transaction', { transactionId })

        const blockageType = await throttlingService.checkTokenBucket(`TRANSACTION_ID${transactionId}`, "AUTHORIZATION_3")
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

        if (token === undefined) {
            logger.error("Unauthorized. There is no authorization token", { requestTransactionId: transactionId })
            return {
                statusCode: 401,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Unauthorized"
                })
            }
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

            const jwtTransactionId = payload.sub as string;
            const jti = payload.jti as string;

            logger.info('JWT verified', {
                transactionId: payload.sub,
            });

            if (payload.purpose !== 'ws_connect' || transactionId !== jwtTransactionId) {
                logger.error('Invalid token purpose or transactionId', { transactionId });
                return {
                    statusCode: 401,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Unauthorized"
                    })
                }
            }

            const transaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId)
            if (transaction == null) {
                logger.error('Transaction not found', { transactionId });
                return {
                    statusCode: 401,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Unauthorized"
                    })
                }
            }

            if (transaction.jti != jti) {
                logger.error('Deleting authorization code CDS transaction', { transactionId })
                await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
                logger.error('Unauthorized. JTI mismatch');
                return {
                    statusCode: 401,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Unauthorized"
                    })
                }
            }
            logger.info('Request authorized', { transactionId })

            logger.info('Deleting authorization code CDS transaction', { transactionId })
            await authorizationCodeService.deleteAuthorizationCodeCdsTransaction(transactionId)
            logger.error("Authorization code transaction CDS deleted", { transactionId })
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Authorization code transaction CDS deleted"
                })
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            logger.error(`Unauthorized - Reason: ${errorMessage}`, { requestTransactionId: transactionId })
            return {
                statusCode: 401,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Unauthorized"
                })
            }
        }
    } else {
        logger.error("Bad request")
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Bad request"
            })
        }
    }
}

async function createCdsPage(options: {
    transactionId: string,
    phoneNumber: string,
    mobileCarrier: string,
    mobileUserPoolClientId: string,
    openGatewayClientId: string,
    openGatewayBaseUrl: string,
    openGatewayApiUrl: string,
    openGatewayAuthorizationUrl: string,
    resolvedFlow: 'FLOW_A_CD' | 'FLOW_B_CD',
    state: string
}): Promise<string> {
    const bucketName = await getCrossDeviceSignInBucketName();
    const templateKey = "templates/cds.html";
    const processedKey = `processed/${options.transactionId}.html`;

    try {
        const templateResponse = await s3Client.send(new GetObjectCommand({
            Bucket: bucketName,
            Key: templateKey
        }));

        const htmlTemplate = await templateResponse.Body?.transformToString();
        if (!htmlTemplate) {throw new Error("Template not found");}

        const processedHtml = htmlTemplate
            // HTML text contexts: escape HTML entities.
            .replace(/{{TRANSACTION_ID}}/g, escapeHtml(options.transactionId))
            .replace(/{{PHONE_NUMBER}}/g, escapeHtml(options.phoneNumber))
            .replace(/{{MOBILE_CARRIER}}/g, escapeHtml(options.mobileCarrier))
            // JavaScript literal contexts: serialize with JSON.stringify (jsStringLiteral).
            // These placeholders carry their own quotes; the template must not add any.
            .replace(/{{JS_TRANSACTION_ID}}/g, jsStringLiteral(options.transactionId))
            .replace(/{{JS_PHONE_NUMBER}}/g, jsStringLiteral(options.phoneNumber))
            .replace(/{{JS_MOBILE_CARRIER}}/g, jsStringLiteral(options.mobileCarrier))
            .replace(/{{JS_MOBILE_USER_POOL_CLIENT_ID}}/g, jsStringLiteral(options.mobileUserPoolClientId))
            .replace(/{{JS_OPEN_GATEWAY_CLIENT_ID}}/g, jsStringLiteral(options.openGatewayClientId))
            .replace(/{{JS_OPEN_GATEWAY_BASE_URL}}/g, jsStringLiteral(options.openGatewayBaseUrl))
            .replace(/{{JS_OPEN_GATEWAY_API_URL}}/g, jsStringLiteral(options.openGatewayApiUrl))
            .replace(/{{JS_OPEN_GATEWAY_AUTHORIZATION_URL}}/g, jsStringLiteral(options.openGatewayAuthorizationUrl))
            // R05: server-resolved flow (SIGNUP_CD | SIGNIN_CD) instead of a raw registered boolean.
            .replace(/{{JS_RESOLVED_FLOW}}/g, jsStringLiteral(options.resolvedFlow))
            .replace(/{{JS_AWS_REGION}}/g, jsStringLiteral(process.env.AWS_REGION!))
            .replace(/{{JS_SIGNED_STATE}}/g, jsStringLiteral(options.state));

        await s3Client.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: processedKey,
            Body: processedHtml,
            ContentType: "text/html",
            Metadata: {
                transactionId: options.transactionId,
                createdAt: new Date().toISOString()
            }
        }));

        const signedUrl = await getSignedUrl(
            s3Client,
            new GetObjectCommand({
                Bucket: bucketName,
                Key: processedKey
            }),
            { expiresIn: 300 }
        );

        return signedUrl;
    } catch (error) {
        logger.error(`Error creating processed template: ${error}`);
        throw error;
    }
}

async function isUserRegistered(phoneNumber: string): Promise<boolean> {
    const command = new AdminGetUserCommand({
        UserPoolId: await getMobileUserPoolId(),
        Username: phoneNumber
    });

    try {
        await cognitoIdentityProviderClient.send(command);
        return true
    } catch {
        return false
    }
}