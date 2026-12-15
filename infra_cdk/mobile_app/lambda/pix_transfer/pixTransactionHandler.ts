import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayDeviceRoamingStatusData, OpenGatewayDeviceSwapCheckData, OpenGatewayDeviceSwapData, OpenGatewayLog, OpenGatewayNumberVerificationData, OpenGatewayScamSignalData, OpenGatewayService, OpenGatewaySimSwapCheckData, OpenGatewaySimSwapData, OpenGatewayTelcoIndexData } from 'opengatewaylayer';
import { 
    OpenGatewayDemoService, 
    OpenGatewayNumberVerificationPixData,
    OpenGatewaySimSwapPixData,
    OpenGatewayScamSignalPixData,
    OpenGatewayDeviceRoamingStatusPixData,
    OpenGatewayPixRequest,
    OpenGatewayFailedPixData,
    OpenGatewayPixStatus,
    OpenGatewayPixTransaction,
    OpenGatewayTelcoIndexPixData,
    Sms2faValidateCodeData,
    OpenGatewayDeviceSwapPixData,
} from 'opengatewaydemolayer';

import { ThrottlingService, BlockageType } from 'throttlinglayer';
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { AuthorizationCodeTransactionService } from 'mobile_app/layers/authorization_code/auth-code-transaction';
import { CarrierLookupService } from 'carrierlookuplayer'
import { OpenGatewayPixLog, OpenGatewaySms2faData } from 'mobile_app/layers/open_gateway_demo/open-gateway-demo';

const LOGGER_SERVICE_NAME = 'PixTransactionHandler';

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

const openGatewayService = OpenGatewayService.create(
    LOGGER_SERVICE_NAME,
    process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
    process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
    process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
    process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
);

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const openGatewayPixService = OpenGatewayDemoService.create();
const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const carrierLookupService = CarrierLookupService.create()

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const connectionId = event.requestContext.connectionId!;

    const message = JSON.parse(event.body!);
    const openGatewayPixRequest = message.data as OpenGatewayPixRequest; 

    logger.info('Starting PIX transfer validation.', { connectionId });

    const transaction = await openGatewayPixService.getDemoTransaction(connectionId);

    if (!transaction) {
        logger.error('PIX transaction not found', { connectionId });

        await sendStatus(connectionId, 'TRANSACTION_NOT_FOUND');

        await disconnectClient(connectionId);

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Pix transaction not found or failed'
            })
        };
    }

    const phoneNumberSender = transaction.phoneNumber;

    const blockageType = await throttlingService.checkTokenBucket(
        `PHONE_NUMBER_${phoneNumberSender}`,
        process.env.MOBILE_USER_POOL_ID!
    );

    if (blockageType !== BlockageType.NONE) {
        logger.error('User is blocked', { connectionId });

        await sendStatus(connectionId, 'TOO_MANY_REQUESTS');

        await disconnectClient(connectionId);

        logger.error(`Blockage type: ${blockageType}`);

        throw new Error('Too many requests');
    }

    const mobileCarrier = openGatewayPixRequest.carrierLookup;
    const idDocument = openGatewayPixRequest.idDocument;

    const openGatewayLogs: Partial<OpenGatewayLog>[] = [];

    logger.info('Calling Open Gateway operations for PIX transfer simulation');

    try {
        if (openGatewayPixRequest.step === 1) {
            
            logger.info('Start Sender Verification flow...');

            if (openGatewayPixRequest.isMobile && openGatewayPixRequest.transactionId !== "" && openGatewayPixRequest.transactionId !== null) {

                logger.info(`Start Open Gateway Number Verification with transaction Id: ${openGatewayPixRequest.transactionId}`);

                const authorizationCodeTransaction = await authorizationCodeService.getTransaction(openGatewayPixRequest.transactionId);

                if (authorizationCodeTransaction === null || authorizationCodeTransaction?.authorizationCode === null || 
                    authorizationCodeTransaction?.authorizationCode === undefined) {
                    logger.error("Open Gateway pix transaction not found", { connectionId });
                    
                    await sendStatus(connectionId, 'OPEN_GATEWAY_PIX_TRANSACTION_NOT_FOUND');

                    await disconnectClient(connectionId);

                    return {
                        statusCode: 200,
                        headers: corsHeaders,
                        body: JSON.stringify({
                            message: 'PIX transaction not found'
                        })
                    };
                }

                const numberVerificationResult = await phoneNumberVerification({
                    pixTransaction: transaction,
                    mobileCarrier,
                    authorizationCodeTransactionId: authorizationCodeTransaction.id,
                    authorizationCode: authorizationCodeTransaction.authorizationCode,
                    connectionId,
                    openGatewayLogs
                });

                if (!numberVerificationResult) {
                    logger.error("Phone number not verified", { connectionId });

                    await publishResults({ 
                        phoneNumber: transaction.phoneNumber, 
                        mobileCarrier, 
                        connectionId, 
                        openGatewayLogs
                    });

                    return {
                        statusCode: 200,
                        headers: corsHeaders,
                        body: JSON.stringify({
                            message: 'Phone number not verified'
                        })
                    };
                }
            } 
            else if (openGatewayPixRequest.isMobile) {
                await sendStatus(connectionId, 'NUMBER_VERIFICATION_OPERATION_FAILED');

                logger.info(`Error in Number Verification with transactionId: ${openGatewayPixRequest.transactionId}`);

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                await disconnectClient(connectionId); 

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "failed to number verification"
                    })
                }
            }

            const { wasSimSwapped } = await simSwapVerification({
                phoneNumber: phoneNumberSender,
                isRecipientPhoneNumber: false,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            if (wasSimSwapped) {
                logger.error("SIM swap not valid", { connectionId });

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber, 
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: 'SIM swap not valid, less than 24 hours.'
                    })
                };
            }

            const { wasDeviceSwapped } = await deviceSwapVerification({
                phoneNumber: phoneNumberSender,
                isRecipientPhoneNumber: false,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            if (wasDeviceSwapped) {
                logger.error("Device swap not valid", { connectionId });

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber, 
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: 'Device swap not valid, less than 24 hours.'
                    })
                };
            }

            const {callInProgress, inboundCall} = await scamSignalVerification({
                phoneNumber: phoneNumberSender,
                isRecipientPhoneNumber: false,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            if (callInProgress && inboundCall) {
                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Scam signal detected inbound call in progress for this phone number"
                    })
                }
            }

            if (callInProgress && !inboundCall) {
                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Scam signal detected outbound call in progress for this phone number"
                    })
                }
            }

            await deviceRoamingStatusVerification({
                phoneNumber: phoneNumberSender,
                isRecipientPhoneNumber: false,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            });

            await telcoIndexVerification({
                pixTransaction: transaction,
                mobileCarrier,
                connectionId,
                openGatewayLogs,
                idDocument
            });

            await sendStatus(connectionId, 'VALIDATE_RECIPIENT_DATA');

        } else if (openGatewayPixRequest.step === 2) {
            logger.info("Validating Sender number after Scam Signal outbound detected");

            await deviceRoamingStatusVerification({
                phoneNumber: phoneNumberSender,
                isRecipientPhoneNumber: false,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            });

            await telcoIndexVerification({
                pixTransaction: transaction,
                mobileCarrier,
                connectionId,
                openGatewayLogs,
                idDocument
            });

            await sendStatus(connectionId, 'VALIDATE_RECIPIENT_DATA');

        } else if (openGatewayPixRequest.step === 3) {
            logger.info("Sending SMS OTP Code to Recipient number");

            const sms2faSender = await sms2faSendCode({
                phoneNumberSender,
                phoneNumberRecipient: openGatewayPixRequest.recipientPhoneNumberPixKey,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                openGatewayLogs
            });

            if (!sms2faSender.isValid) {
                logger.error("Failed to send SMS OTP Code", { connectionId });

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: 'Failed to send SMS OTP Code'
                    })
                };
            }
        } else if (openGatewayPixRequest.step === 4) {

            logger.info('Start Recipient Verification flow...');

            if (openGatewayPixRequest.smsCode == null || openGatewayPixRequest.authenticationId == null) {
                await sendStatus(connectionId, 'SMS_2FA_FAILED');

                logger.error("SMS 2FA failed, code or authenticationId is null");
                logger.error(`smsCode: ${ openGatewayPixRequest.smsCode }, authenticationId: ${ openGatewayPixRequest.authenticationId }`);

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                await disconnectClient(connectionId); 

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "failed to validade OTP code."
                    })
                }
            }

            const sms2faValidator = await sms2faValidadeCode({
                phoneNumberSender,
                transactionId: transaction.id,
                mobileCarrier,
                connectionId,
                code: openGatewayPixRequest.smsCode,
                authenticationId: openGatewayPixRequest.authenticationId,
                openGatewayLogs
            });

            if (!sms2faValidator.isValid) {
                await sendStatus(connectionId, 'SMS_2FA_FAILED');

                logger.error("SMS 2fa failed, invalid code");

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber, 
                    mobileCarrier, 
                    connectionId, 
                    openGatewayLogs
                });

                await disconnectClient(connectionId); 

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "failed to validade OTP code."
                    })
                }
            }

            logger.info("Searching for the recipient's number carrier");

            const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
                phoneNumber: openGatewayPixRequest.recipientPhoneNumberPixKey
            });
            
            if (carrierLookupResponse === null || carrierLookupResponse?.Carrier === null || carrierLookupResponse?.Carrier === undefined) {
                await sendStatus(connectionId, 'CARRIER_LOOKUP_FAILED');

                logger.error("Carrier lookup failed");

                await publishResults({ 
                    phoneNumber: transaction.phoneNumber,
                    mobileCarrier,
                    connectionId, 
                    openGatewayLogs
                });

                await disconnectClient(connectionId); 

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Can't resolve the mobile carrier to this phone number"
                    })
                }
            }

            const recipientMobileCarrier = carrierLookupResponse.Carrier;

            await scamSignalVerification({
                phoneNumber: openGatewayPixRequest.recipientPhoneNumberPixKey,
                isRecipientPhoneNumber: true,
                transactionId: transaction.id,
                mobileCarrier: recipientMobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            await simSwapVerification({
                phoneNumber: openGatewayPixRequest.recipientPhoneNumberPixKey,
                isRecipientPhoneNumber: true,
                transactionId: transaction.id,
                mobileCarrier: recipientMobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            await deviceSwapVerification({
                phoneNumber: openGatewayPixRequest.recipientPhoneNumberPixKey,
                isRecipientPhoneNumber: true,
                transactionId: transaction.id,
                mobileCarrier: recipientMobileCarrier,
                connectionId,
                openGatewayLogs
            }); 

            await deviceRoamingStatusVerification({
                phoneNumber: openGatewayPixRequest.recipientPhoneNumberPixKey,
                isRecipientPhoneNumber: true,
                transactionId: transaction.id,
                mobileCarrier: recipientMobileCarrier,
                connectionId,
                openGatewayLogs
            });

            await publishResults({ 
                phoneNumber: transaction.phoneNumber,
                mobileCarrier, 
                connectionId, 
                openGatewayLogs
            });

            logger.info('Finish Verification flow in Step 4...');

            await postToClient(connectionId, {
                type: 'STATUS',
                data: {
                    finished: true,
                    failure: false,
                } as OpenGatewayPixStatus
            });

            await disconnectClient(connectionId);

            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: 'OK'
                })
            }
        } else if (openGatewayPixRequest.step === 5) {
            await publishResults({ 
                phoneNumber: transaction.phoneNumber, 
                mobileCarrier, 
                connectionId, 
                openGatewayLogs
            });

            logger.info('Finish Verification flow...');

            await postToClient(connectionId, {
                type: 'STATUS',
                data: {
                    finished: true,
                    failure: false,
                } as OpenGatewayPixStatus
            });

            await disconnectClient(connectionId);

            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: 'OK'
                })
            }
        }

        await publishResults({ 
            phoneNumber: transaction.phoneNumber, 
            mobileCarrier, 
            connectionId, 
            openGatewayLogs
        });

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Error or await Pix transaction proccess."
            })
        }
    }
    catch (error) {
        logger.error("Error on pix transaction handler", { error });

        await publishResults({
            phoneNumber: transaction.phoneNumber,
            mobileCarrier,
            connectionId,
            openGatewayLogs
        });

        await postToClient(connectionId, {
                type: 'STATUS',
                data: {
                    finished: true,
                    failure: true,
                } as OpenGatewayPixStatus
            });

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Internal server error"
            })
        }
    }
}

async function disconnectClient(connectionId: string) {
    await openGatewayPixService.disconnectClient(connectionId);

    await openGatewayPixService.deleteDemoTransaction(connectionId);
}

async function sendStatus(connectionId: string, reason: OpenGatewayFailedPixData['reason']) {
    try {
        await openGatewayPixService.postToClientPix(connectionId, {
            type: 'STATUS',
            data: { 
                finished: true, 
                failure: true, 
                failureData: { 
                    reason 
                } as OpenGatewayFailedPixData
            } as OpenGatewayPixStatus,
        });
    } catch (error: any) {
        // TODO: Avaliar possiblidade de analisar pelo status code: 410
        if (error?.name === 'GoneException') {
            logger.warn('WebSocket connection already closed when sending status', { connectionId, reason });
        } else {
            throw error;
        }
    }
}

async function postToClient(connectionId: string, payload: Parameters<typeof openGatewayPixService.postToClientPix>[1]) {
    try {
        await openGatewayPixService.postToClientPix(connectionId, payload);
    } catch (error: any) {
        // TODO: Avaliar possiblidade de analisar pelo status code: 410
        if (error?.name === 'GoneException') {
            logger.warn('WebSocket connection already closed', { connectionId });
        } else {
            throw error;
        }
    }
}

async function phoneNumberVerification(options: {
    pixTransaction: OpenGatewayPixTransaction,
    mobileCarrier: string,
    authorizationCodeTransactionId: string,
    authorizationCode: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{ isNumberVerified: boolean}> {
    try {
        logger.info('Checking phone number for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.pixTransaction.phoneNumber,
            type: 'NUMBER_VERIFICATION',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const numberVerificationResult = await openGatewayService.numberVerificationFlow(
                "WEB", 
                "PIX_TRANSFER", 
                options.authorizationCodeTransactionId, 
                options.authorizationCode, 
                options.pixTransaction.phoneNumber, 
                options.mobileCarrier
            );

            options.openGatewayLogs.push({
                type: 'NUMBER_VERIFICATION',
                timestamp: Date.now(),
                data: {
                    isValid: numberVerificationResult.isVerified,
                } as OpenGatewayNumberVerificationData
            });

            if (!numberVerificationResult.isVerified) {
                await sendStatus(options.connectionId, 'NUMBER_VERIFICATION_FAILED');
            
                await disconnectClient(options.connectionId);

                return { isNumberVerified: false };
            }
            else {
                await postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: 'NUMBER_VERIFICATION',
                        timestamp: numberVerificationResult.timestamp,
                        cost: openGatewayService.getOperationLogTypeCost('NUMBER_VERIFICATION'),
                        success: true,
                        isAvailable: true,
                        data: {
                            isValid: numberVerificationResult.isVerified,
                            mobileCarrier: options.mobileCarrier
                        } as OpenGatewayNumberVerificationPixData
                    } as OpenGatewayPixLog
                });

                return { isNumberVerified: true };
            }
        } else {
            logger.error('Number verification not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return { isNumberVerified: false };
        }
    } catch (error) {
        logger.error("Error on number verification for pix transfer simulation", { error });

        await sendStatus(options.connectionId, 'NUMBER_VERIFICATION_OPERATION_FAILED');

        return { isNumberVerified: false };
    }
}

async function simSwapVerification(options: {
    phoneNumber: string,
    isRecipientPhoneNumber: boolean
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    wasSimSwapped: boolean,
    latestSimSwapChange?: number 
}> {
    let wasSwapped = false;
    let latestSimSwapChange: number | undefined;

    try {
        logger.info('Checking SIM swap for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumber,
            type: 'SIM_SWAP',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const simSwapRetrieveResult = await openGatewayService.retrieveLatestSIMSwapDateFlow(
                "WEB", 
                "PIX_TRANSFER", 
                options.transactionId, 
                options.phoneNumber, 
                options.mobileCarrier,
            );

            const simSwapCheckResult = await openGatewayService.checkLatestSIMSwapDateFlow(
                "WEB", 
                "PIX_TRANSFER", 
                options.transactionId, 
                options.phoneNumber, 
                options.mobileCarrier, 
                24  // 24 horas
            );

            wasSwapped = simSwapCheckResult.swapped;
            latestSimSwapChange = simSwapRetrieveResult.latestSimSwapChange;

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'SIM_SWAP_RECIPIENT' : 'SIM_SWAP',
                timestamp: simSwapRetrieveResult.timestamp,
                data: {
                    latestChange: simSwapRetrieveResult.latestSimSwapChange
                } as OpenGatewaySimSwapData
            });

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'SIM_SWAP_CHECK_RECIPIENT' : 'SIM_SWAP_CHECK',
                timestamp: simSwapCheckResult.timestamp,
                data: {
                    swapped: simSwapCheckResult.swapped,
                } as OpenGatewaySimSwapCheckData
            });

            if (wasSwapped) {

                if (options.isRecipientPhoneNumber)
                    {await sendStatus(options.connectionId, 'SIM_SWAP_RECIPIENT_FAILED');}
                else {
                    await sendStatus(options.connectionId, 'SIM_SWAP_FAILED');
                    await disconnectClient(options.connectionId);
                }

                return {
                    wasSimSwapped: wasSwapped,
                    latestSimSwapChange: latestSimSwapChange
                }
            }

            const type = options.isRecipientPhoneNumber ? 'SIM_SWAP_RECIPIENT' : 'SIM_SWAP';

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: type,
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost(type),
                    success: true,
                    isAvailable: true,
                    data: {
                        swapped: wasSwapped,
                        latestChange: simSwapRetrieveResult.latestSimSwapChange
                    } as OpenGatewaySimSwapPixData
                } as OpenGatewayPixLog
            });

            logger.info('SIM swap posted to client for pix transfer simulation');

            return {
                wasSimSwapped: wasSwapped,
                latestSimSwapChange: latestSimSwapChange
            }
        } else {
            logger.error('SIM swap not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                wasSimSwapped: true,
                latestSimSwapChange: undefined
            }
        }
    } catch (error) {
        logger.error("Error on SIM Swap verification for pix transfer simulation", { error });

        await sendStatus(options.connectionId, 'SIM_SWAP_OPERATION_FAILED');

        return {
            wasSimSwapped: true,
            latestSimSwapChange: undefined
        }
    }
}

async function deviceRoamingStatusVerification(options: {
    phoneNumber: string,
    isRecipientPhoneNumber: boolean
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}) : Promise< {
    isRoaming: boolean
}> {
    try {
        logger.info('Checking device roaming status for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumber,
            type: 'DEVICE_ROAMING_STATUS',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {        
            const deviceRoamingStatusResult = await openGatewayService.deviceRoamingStatusCibaFlow({
                applicationSource: "WEB",
                operationType: "PIX_TRANSFER",
                transactionId: options.transactionId,
                phoneNumber: options.phoneNumber,
                mobileCarrier: options.mobileCarrier
            });

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'DEVICE_ROAMING_STATUS_RECIPIENT' : 'DEVICE_ROAMING_STATUS',
                timestamp: Date.now(),
                data: {
                    isValid: deviceRoamingStatusResult.isValid,
                    ueId: {msisdn: deviceRoamingStatusResult.ueId?.msisdn},
                    uePort: deviceRoamingStatusResult.uePort,
                    eventType: deviceRoamingStatusResult.eventType,
                    eventStatus: deviceRoamingStatusResult.eventStatus,
                    timestamp: deviceRoamingStatusResult.timestamp
                } as OpenGatewayDeviceRoamingStatusData
            });

            if (deviceRoamingStatusResult.eventStatus === 'ROAMING_ON') {

                if (options.isRecipientPhoneNumber)
                    {await sendStatus(options.connectionId, 'DEVICE_ROAMING_STATUS_RECIPIENT_ON');}
                else
                    {await sendStatus(options.connectionId, 'DEVICE_ROAMING_STATUS_ON');}

                return {
                    isRoaming: true
                }
            } else {
                const type = options.isRecipientPhoneNumber ? 'DEVICE_ROAMING_STATUS_RECIPIENT' : 'DEVICE_ROAMING_STATUS';

                await postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: type,
                        timestamp: Date.now(),
                        cost: openGatewayService.getOperationLogTypeCost(type),
                        success: true,
                        isAvailable: true,
                        data: {
                            isValid: deviceRoamingStatusResult.isValid,
                            ueId: deviceRoamingStatusResult.ueId,
                            uePort: deviceRoamingStatusResult.uePort,
                            eventType: deviceRoamingStatusResult.eventType,
                            eventStatus: deviceRoamingStatusResult.eventStatus,
                            timestamp: deviceRoamingStatusResult.timestamp
                        } as OpenGatewayDeviceRoamingStatusPixData
                    } as OpenGatewayPixLog
                });
            }

            logger.info('Device roaming status posted to client for pix transfer simulation');

            return {
                isRoaming: false
            };
        }
        else {
            logger.error('Device roaming status not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                isRoaming: false
            };
        }
    } catch (error) {
        logger.error("Error on device roaming status verification for pix transfer simulation", { error });

        await sendStatus(options.connectionId, 'DEVICE_ROAMING_STATUS_FAILED');

        return {
            isRoaming: false
        };
    }
}

async function scamSignalVerification(options: {
    phoneNumber: string,
    isRecipientPhoneNumber: boolean,
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    callInProgress: boolean,
    inboundCall: boolean | undefined,
}>  {
    let inProgressCall;
    let callDirection;

    const connectionId = options.connectionId;

    try {
        logger.info('Checking scam signal data for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumber,
            type: 'SCAM_SIGNAL',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const scamSignalResult = await openGatewayService.scamSignalFlow({
                applicationSource: "WEB",
                operationType: "PIX_TRANSFER",
                mobileCarrier: options.mobileCarrier,
                phoneNumber: options.phoneNumber,
                transactionId: options.transactionId
            });

            inProgressCall = scamSignalResult.callInProgress;
            callDirection = scamSignalResult.inboundCall;

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'SCAM_SIGNAL_RECIPIENT' : 'SCAM_SIGNAL',
                timestamp: Date.now(),
                data: {
                    callInProgress: scamSignalResult.callInProgress,
                    callDuration: scamSignalResult.callDuration,
                    callStartTime: scamSignalResult.callStartTime,
                    inboundCall: scamSignalResult.inboundCall
                } as OpenGatewayScamSignalData
            });

            if (scamSignalResult.callInProgress && scamSignalResult.inboundCall) {
                logger.error("Scam signal detected inbound call in progress for this phone number", { connectionId});

                if (options.isRecipientPhoneNumber)
                    {await sendStatus(connectionId, 'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED');}
                else {
                    await sendStatus(connectionId, 'SCAM_SIGNAL_INBOUND_FAILED');
                    await disconnectClient(connectionId);
                }

                return {
                    callInProgress: inProgressCall,
                    inboundCall: callDirection,
                };
            }
            else if (scamSignalResult.callInProgress && !scamSignalResult.inboundCall) {
                logger.error("Scam signal detected outbound call in progress for this phone number", { connectionId });

                if (options.isRecipientPhoneNumber)
                    {await sendStatus(connectionId, 'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED');}
                else
                    {await sendStatus(connectionId, 'SCAM_SIGNAL_OUTBOUND_FAILED');}

                return {
                    callInProgress: inProgressCall,
                    inboundCall: callDirection,
                };
            }

            const type = options.isRecipientPhoneNumber ? 'SCAM_SIGNAL_RECIPIENT' : 'SCAM_SIGNAL';

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: type,
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost(type),
                    success: true,
                    isAvailable: true,
                    data: {
                        callInProgress: scamSignalResult.callInProgress,
                        callDuration: scamSignalResult.callDuration,
                        callStartTime: scamSignalResult.callStartTime,
                        inboundCall: scamSignalResult.inboundCall
                    } as OpenGatewayScamSignalPixData
                } as OpenGatewayPixLog
            });

            logger.info('Scam signal posted to client for pix transfer simulation');

            return {
                callInProgress: inProgressCall,
                inboundCall: callDirection,
            };
        } else {
            logger.error('Scam signal not supported by this carrier for pix transfer simulation');

            await sendStatus(connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                callInProgress: false,
                inboundCall: callDirection,
            };
        }
    } catch (error) {
        logger.error("Error on scam signal", { error });

        await sendStatus(connectionId, 'SCAM_SIGNAL_FAILED');

        return {
            callInProgress: false,
            inboundCall: callDirection,
        };
    }
}

async function telcoIndexVerification(options: {
    pixTransaction: OpenGatewayPixTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
    idDocument: string,
}): Promise<{
    scoreType: string,
    scoreValue: number,
    isValid: boolean
}> {
    try {
        logger.info('Checking telco index data for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.pixTransaction.phoneNumber,
            type: 'TELCO_INDEX',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const telcoIndexResult = await openGatewayService.telcoIndexFlow({
                applicationSource: "WEB",
                operationType: "PIX_TRANSFER",
                mobileCarrier: options.mobileCarrier,
                phoneNumber: options.pixTransaction.phoneNumber,
                transactionId: options.pixTransaction.id,
                idDocument: options.idDocument
            });

            options.openGatewayLogs.push({
                type: 'TELCO_INDEX',
                timestamp: Date.now(),
                data: {
                    scoringValue: telcoIndexResult.scoringValue,
                } as OpenGatewayTelcoIndexData
            });
            
            if (!telcoIndexResult.isValid || telcoIndexResult.scoringValue < 1) {
                await sendStatus(options.connectionId, 'TELCO_INDEX_FAILED');

                return {
                    scoreType: telcoIndexResult.scoringType,
                    scoreValue: telcoIndexResult.scoringValue,
                    isValid: telcoIndexResult.isValid
                };
            }

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'TELCO_INDEX',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('TELCO_INDEX'),
                    success: true,
                    isAvailable: true,
                    data: {
                        scoreType: telcoIndexResult.scoringType,
                        scoreValue: telcoIndexResult.scoringValue,
                        isValid: telcoIndexResult.isValid
                    } as OpenGatewayTelcoIndexPixData 
                } as OpenGatewayPixLog
            });

            logger.info('Telco Index posted to client for pix transfer simulation');

            return {
                scoreType: telcoIndexResult.scoringType,
                scoreValue: telcoIndexResult.scoringValue,
                isValid: telcoIndexResult.isValid
            };
        } 
        else {
            logger.error('Telco Index not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                scoreType: "Error",
                scoreValue: 0,
                isValid: false
            };
        }
    } catch (error) {
        logger.error("Error on Telco Index", { error });

        await sendStatus(options.connectionId, 'TELCO_INDEX_OPERATION_FAILED');

        return {
            scoreType: "Error",
            scoreValue: 0,
            isValid: false
        };
    }
}

async function sms2faSendCode( options: {
    phoneNumberSender: string,
    phoneNumberRecipient: string,
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    isValid: boolean,
    authenticationId: string,
}> {
    try {
        logger.info('Sending SMS code to recipient number for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumberSender,
            type: 'SMS_2FA',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const sms2faResult = await openGatewayService.Sms2faSendCodeFlow(
                options.transactionId,
                {
                    phoneNumber: options.phoneNumberRecipient, 
                    message: `O número ${options.phoneNumberSender} deseja fazer uma transferência PIX simulada, informe a ele o código recebido: {{code}}`
                },
                options.mobileCarrier,
            );

            options.openGatewayLogs.push({
                type: 'SMS_2FA_SEND',
                timestamp: sms2faResult.timestamp,
                data: {
                    isValid: sms2faResult.isValid,
                    authenticationId: sms2faResult.authenticationId,
                } as OpenGatewaySms2faData
            });

            if (!sms2faResult.isValid) {
                await sendStatus(options.connectionId, 'SMS_2FA_SEND_FAILED');

                return {
                    isValid: sms2faResult.isValid,
                    authenticationId: sms2faResult.authenticationId,
                };
            }

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SMS_2FA_SEND',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('SMS_2FA_SEND'),
                    success: true,
                    isAvailable: true,
                    data: {
                        isValid: sms2faResult.isValid,
                        authenticationId: sms2faResult.authenticationId,
                    } as OpenGatewaySms2faData 
                } as OpenGatewayPixLog
            });

            logger.info('Posted SMS code to recipient for pix transfer simulation');

            return {
                isValid: sms2faResult.isValid,
                authenticationId: sms2faResult.authenticationId,
            };
        } 
        else {
            logger.error('SMS 2FA not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                isValid: false,
                authenticationId: '0',
            };
        }

    } catch (error) {
        logger.error("Error on SMS 2FA Sender Code", { error });

        await sendStatus(options.connectionId, 'SMS_2FA_SEND_CODE_OPERATION_FAILED');

        return {
            isValid: false,
            authenticationId: '0',
        };
    }
}

async function sms2faValidadeCode(options: {
    phoneNumberSender: string,
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    code: string,
    authenticationId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    isValid: boolean,
    timestamp: number,
}> {
    try {
        logger.info('Validate SMS code to recipient number for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumberSender,
            type: 'SMS_2FA',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const sms2faResult = await openGatewayService.Sms2faValidateCodeFlow(
                "WEB",
                "PIX_TRANSFER",
                options.transactionId,
                {
                    authenticationId: options.authenticationId, 
                    code: options.code,
                },
                options.phoneNumberSender,
                options.mobileCarrier,
            );

            options.openGatewayLogs.push({
                type: 'SMS_2FA_VALIDATE',
                timestamp: sms2faResult.timestamp,
                data: {
                    isValid: sms2faResult.isValid,
                    timestamp: sms2faResult.timestamp,
                } as Sms2faValidateCodeData
            });

            if (!sms2faResult.isValid) {
                await sendStatus(options.connectionId, 'SMS_2FA_VALIDATE_FAILED');

                return {
                    isValid: sms2faResult.isValid,
                    timestamp: sms2faResult.timestamp,
                };
            }

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SMS_2FA_VALIDATE',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('SMS_2FA_VALIDATE'),
                    success: true,
                    isAvailable: true,
                    data: {
                        isValid: sms2faResult.isValid,
                        timestamp: sms2faResult.timestamp,
                    } as Sms2faValidateCodeData 
                } as OpenGatewayPixLog
            });

            logger.info('Validate SMS code to recipient for pix transfer simulation');

            return {
                isValid: sms2faResult.isValid,
                timestamp: sms2faResult.timestamp
            };
        } 
        else {
            logger.error('SMS 2FA not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                isValid: false,
                timestamp: 0
            };
        }
    } catch (error) {
        logger.error("Error on SMS 2FA Validate Code", { error });

        await sendStatus(options.connectionId, 'SMS_2FA_VALIDATE_CODE_OPERATION_FAILED');

        return {
            isValid: false,
            timestamp: 0
        };
    }
}

async function deviceSwapVerification(options: {
    phoneNumber: string,
    isRecipientPhoneNumber: boolean,
    transactionId: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{ 
    wasDeviceSwapped: boolean,
    latestDeviceSwapChange?: number 
}> {
    let wasSwapped = false;
    let latestDeviceChange: number | undefined;

    try {
        logger.info('Checking Device Swap data for pix transfer simulation');

        const sandboxOrProduction = openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.phoneNumber,
            type: 'DEVICE_SWAP',
            mobileCarrier: options.mobileCarrier,
        });

        if (sandboxOrProduction != 'NONE') {
            const retrieveLatestDeviceSwap = await openGatewayService.retrieveLatestDeviceSwapDateFlow(
                "WEB",
                "PIX_TRANSFER",
                options.transactionId,
                options.phoneNumber,
                options.mobileCarrier,
            );

            const checkLatestDeviceSwapDateFlow = await openGatewayService.checkLatestDeviceSwapDateFlow(
                "WEB",
                "PIX_TRANSFER",
                options.transactionId,
                options.phoneNumber,
                options.mobileCarrier,
                24 // 24 horas
            );

            latestDeviceChange = retrieveLatestDeviceSwap.latestDeviceChange;
            wasSwapped = checkLatestDeviceSwapDateFlow.swapped;

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'DEVICE_SWAP_RECIPIENT' : 'DEVICE_SWAP',
                timestamp: retrieveLatestDeviceSwap.timestamp,
                data: {
                    latestChange: latestDeviceChange
                } as OpenGatewayDeviceSwapData
            });

            options.openGatewayLogs.push({
                type: options.isRecipientPhoneNumber ? 'DEVICE_SWAP_CHECK_RECIPIENT' : 'DEVICE_SWAP_CHECK',
                timestamp: checkLatestDeviceSwapDateFlow.timestamp,
                data: {
                    swapped: checkLatestDeviceSwapDateFlow.swapped,
                } as OpenGatewayDeviceSwapCheckData
            });

            if (wasSwapped) {

                if (options.isRecipientPhoneNumber)
                    {await sendStatus(options.connectionId, 'DEVICE_SWAP_RECIPIENT_FAILED');}
                else {
                    await sendStatus(options.connectionId, 'DEVICE_SWAP_FAILED');
                    await disconnectClient(options.connectionId);
                }

                return {
                    wasDeviceSwapped: wasSwapped,
                    latestDeviceSwapChange: latestDeviceChange
                }
            }

            const type = options.isRecipientPhoneNumber ? 'DEVICE_SWAP_RECIPIENT' : 'DEVICE_SWAP';

            await postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: type,
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost(type),
                    success: true,
                    isAvailable: true,
                    data: {
                        swapped: wasSwapped,
                        latestChange: latestDeviceChange
                    } as OpenGatewayDeviceSwapPixData
                } as OpenGatewayPixLog
            });

            logger.info('Device swap posted to client for pix transfer simulation');

            return {
                wasDeviceSwapped: wasSwapped,
                latestDeviceSwapChange: latestDeviceChange
            }
        } else {
            logger.error('Device swap not supported by this carrier for pix transfer simulation');

            await sendStatus(options.connectionId, 'MOBILE_CARRIER_NOT_SUPPORTED');

            return {
                wasDeviceSwapped: true,
                latestDeviceSwapChange: undefined
            }
        }
    } catch (error) {
        logger.error("Error on Device Swap verification for pix transfer simulation", { error });

        await sendStatus(options.connectionId, 'DEVICE_SWAP_OPERATION_FAILED');

        return {
            wasDeviceSwapped: true,
            latestDeviceSwapChange: undefined
        }
    }
}

async function publishResults(options: {
    phoneNumber: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}) {
    if (options.openGatewayLogs.length > 0) {
        logger.info('Publishing Open Gateway operation to SQS');
        
        const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            transactionId: options.connectionId,
            operationType: 'PIX_TRANSFER',
            status: 'SUCCEED',
            openGatewayLogs: options.openGatewayLogs,
        });

        logger.info('Open Gateway operation published to SQS');

        logger.info('Writing logs to DynamoDB..');
        await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation);
        logger.info('Logs written to DynamoDB');
    }
}
