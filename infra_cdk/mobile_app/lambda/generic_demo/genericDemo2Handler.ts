import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { BlockageType, ThrottlingService, ThrottlingApiResponse } from 'throttlinglayer'
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { DeviceNumberVerificationResponse, DeviceSwapCheckResponse, OpenGatewayApplicationSource, OpenGatewayLog, OpenGatewayNumberVerificationData, OpenGatewayOperationStatus, OpenGatewayScamSignalData, OpenGatewayService, OpenGatewaySimSwapCheckData, OpenGatewayDeviceSwapCheckData, OpenGatewaySms2faData, ScamSignalRetrieveResponse, SimSwapCheckResponse } from 'opengatewaylayer'
import { AuthorizationCodeRideSharingTransaction, AuthorizationCodeRideSharingTransactionStepControl, AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer';
import { CarrierLookupService } from 'carrierlookuplayer'
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { randomBytes } from 'crypto';

const LOGGER_SERVICE_NAME = "RideSharing"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const ddbClient = new DynamoDBClient({
    maxAttempts: 2,
    region: process.env.AWS_REGION,
});

const docClient = DynamoDBDocumentClient.from(ddbClient, {
    marshallOptions: { removeUndefinedValues: true }
});

const openGatewayService = OpenGatewayService.create(
    LOGGER_SERVICE_NAME,
    process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
    process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
    process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
    process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
    process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
)

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);
const carrierLookupService = CarrierLookupService.create()

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!,
    process.env.KYC_MATCH_TABLE_NAME!
);


interface RideSharingModel {
    id: string;
    destination: string;
    origin: string;
    car: string;
    driver: string;
}

export interface DriverValidationRequest {
    phoneNumber: string
    smsVerificationCode?: string
}

export interface RideSharingRequest {
    rideId: string;
    transactionId: string
    step: number
    stepTicket: string
    driverValidationRequest?: DriverValidationRequest
}

export interface PassengerVerifications {
    phoneNumberVerified?: boolean
    simSwapValid?: boolean
    deviceSwapValid?: boolean
    userRegistrationValid?: boolean
    approved: boolean
}

export interface DriverVerifications {
    simSwaped: boolean
    deviceSwaped: boolean
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
}

export type RideSharingErrorStatus = 'NONE' | 'TRANSACTION_NOT_FOUND' | 'WRONG_FLOW_TYPE' | 'WRONG_PHONE_NUMBER' | 'NO_AUTHORIZATION_CODE' | 'RIDE_NOT_FOUND' | 'PASSENGER_REGISTRATION_NOT_FOUND' |
    'PASSENGER_NAME_NOT_MATCH' | 'PASSENGER_DOCUMENT_NOT_MATCH' | 'PASSENGER_VERIFICATIONS_FAILED' | 'MISSING_DRIVER_PHONE_NUMBER' | 'FAILED_TO_SEND_SMS_CODE_VERIFICATION' | 'DRIVER_PHONE_NUMBER_SMS_CODE_VERIFICATION_FAILED' |
    'INVALID_REQUEST_BODY' | 'USER_BLOCKED' | 'FAILED_RESOLVING_DRIVER_CARRIER' | 'MISSING_SMS_VERIFICATION_CODE'

export interface RideSharingResponse {
    rideId: string;
    passengerVerifications?: PassengerVerifications,
    driverVerifications?: DriverVerifications,
    nextStepTicket?: string,
    errorStatus: RideSharingErrorStatus
}

const sandboxPhoneNumbers = (process.env.OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS ?? '').split(',').filter(p => p.length > 0)

function isDriverSandboxPhone(driverPhoneNumber: string): boolean {
    return sandboxPhoneNumbers.includes(driverPhoneNumber)
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const method = event.httpMethod;
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

    logger.info('Ride sharing handler started..', { userId, method })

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
        logger.info('Fetching available rides', { userId });
        const rides = await getAvailableRides();

        logger.info('Available rides fetched successfully', { userId, ridesCount: rides.length });
        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify(rides)
        };
    } else if (method === 'POST') {
        let message: { data: RideSharingRequest };
        try {
            message = safeJsonParse<{ data: RideSharingRequest }>(event.body, 'request body');
        } catch {
            logger.error("Invalid request body")
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({
                    errorStatus: 'INVALID_REQUEST_BODY',
                    rideId: "0"
                } as RideSharingResponse)
            }
        }
        const rideSharingRequest = message.data as RideSharingRequest;
        const transactionId = rideSharingRequest.transactionId

        logger.info('Ride sharing POST request received', { userId, transactionId, step: rideSharingRequest.step, rideId: rideSharingRequest.rideId });

        try {

        logger.info('Retrieving authenticated user info', { userId, transactionId });
        const authenticatedUserInfo = await userPhoneInfoService.getAuthenticatedUserInfo(process.env.MOBILE_USER_POOL_ID!, userId)
        if (!authenticatedUserInfo || !authenticatedUserInfo.userId || !authenticatedUserInfo.phone_number) {
            logger.error('User phone info not found.');

            return {
                statusCode: 401,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: 'Unauthorized'
                })
            };
        }
        const phoneNumber = authenticatedUserInfo.phone_number
        logger.info('User info retrieved successfully', { userId, transactionId });

        logger.info('Retrieving ride sharing transaction', { userId, transactionId });
        const authorizationCodeRideSharingTransaction = await authorizationCodeService.getRideSharingTransaction(transactionId)
        if (!authorizationCodeRideSharingTransaction
            || authorizationCodeRideSharingTransaction.flowType != 'RIDE_SHARING'
            || phoneNumber != authorizationCodeRideSharingTransaction.phoneNumber) {
            logger.error('Transaction validation failed', { transactionId })
            if (authorizationCodeRideSharingTransaction) {
                await authorizationCodeService.deleteTransaction(transactionId);
            }
            return {
                statusCode: 403,
                headers: corsHeaders,
                body: JSON.stringify({
                    errorStatus: 'TRANSACTION_NOT_FOUND',
                    rideId: rideSharingRequest.rideId
                } as RideSharingResponse)
            }
        }

        const openGatewayLogs: Partial<OpenGatewayLog>[] = [];

        if (rideSharingRequest.step == 1) {
            logger.info('Step 1 starting - Passenger verifications', { userId, transactionId });
            const ticketValidation = validateStepTicket(authorizationCodeRideSharingTransaction, 1, rideSharingRequest.stepTicket);
            if (!ticketValidation.valid) {
                logger.error(`Step ticket validation failed: ${ticketValidation.reason}`, { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 403,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: 'Forbidden' })
                };
            }

            logger.info('Step 1 - Retrieving KYC match model for passenger', { userId, transactionId });
            const kycMatchModel = await userPhoneInfoService.getKycMatchModel(userId)
            if (!kycMatchModel) {
                logger.error('User registration info not found', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        errorStatus: 'PASSENGER_REGISTRATION_NOT_FOUND',
                        rideId: rideSharingRequest.rideId
                    } as RideSharingResponse)
                }
            }

            if (kycMatchModel.name == null || kycMatchModel.name.isApproved == false) {
                logger.error('User name not match', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                const rideSharingResponse: RideSharingResponse = {
                    rideId: rideSharingRequest.rideId,
                    passengerVerifications: {
                        userRegistrationValid: false,
                        approved: false,
                    },
                    errorStatus: 'PASSENGER_NAME_NOT_MATCH'
                }
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(rideSharingResponse)
                };
            }

            if (kycMatchModel.idDocument == null || kycMatchModel.idDocument.isApproved == false) {
                logger.error('User idDocument not match', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                const rideSharingResponse: RideSharingResponse = {
                    rideId: rideSharingRequest.rideId,
                    passengerVerifications: {
                        userRegistrationValid: false,
                        approved: false,
                    },
                    errorStatus: 'PASSENGER_DOCUMENT_NOT_MATCH'
                }
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(rideSharingResponse)
                };
            }

            //Passenger verifications
            logger.info('Step 1 - Executing passenger Open Gateway verifications (number verification, SIM swap, device swap)', { userId, transactionId });
            if (!authorizationCodeRideSharingTransaction.authorizationCode) {
                logger.error('There is no authorization code in the transaction', { transactionId })
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        errorStatus: 'NO_AUTHORIZATION_CODE',
                        rideId: rideSharingRequest.rideId
                    } as RideSharingResponse)
                }
            }

            logger.info('Step 1 - Calling Open Gateway APIs for passenger verifications', { userId, transactionId });
            const verificationResults = await Promise.allSettled([
                openGatewayService.numberVerificationFlow(authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource, 'RIDE_SHARING', transactionId, authorizationCodeRideSharingTransaction.authorizationCode, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier),
                openGatewayService.checkLatestSIMSwapDateFlow(authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource, 'RIDE_SHARING', transactionId, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, 1),
                openGatewayService.checkLatestDeviceSwapDateFlow(authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource, 'RIDE_SHARING', transactionId, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, 1)
            ]);
            logger.info('Step 1 - Open Gateway API calls completed', { userId, transactionId });
            const numberVerificationResult: DeviceNumberVerificationResponse = (verificationResults[0].status === 'fulfilled'
                ? verificationResults[0].value
                : {
                    isVerified: false,
                    timestamp: Date.now()
                })
            const simSwapResult: SimSwapCheckResponse = verificationResults[1].status === 'fulfilled'
                ? verificationResults[1].value
                : {
                    swapped: true,
                    timestamp: Date.now(),
                };
            const deviceSwapResult: DeviceSwapCheckResponse = verificationResults[2].status === 'fulfilled'
                ? verificationResults[2].value
                : {
                    swapped: true,
                    timestamp: Date.now(),
                };

            if (!numberVerificationResult.isVerified || simSwapResult.swapped || deviceSwapResult.swapped) {
                logger.error(`Passenger verifications failed - phoneNumberVerified: ${numberVerificationResult.isVerified} - simSwapValid: ${!simSwapResult.swapped} - deviceSwapValid: ${!deviceSwapResult.swapped}`, { transactionId });

                openGatewayLogs.push(
                    { type: 'NUMBER_VERIFICATION', timestamp: numberVerificationResult.timestamp, data: { isValid: numberVerificationResult.isVerified } as OpenGatewayNumberVerificationData },
                    { type: 'SIM_SWAP_CHECK', timestamp: simSwapResult.timestamp, data: { swapped: simSwapResult.swapped } as OpenGatewaySimSwapCheckData },
                    { type: 'DEVICE_SWAP_CHECK', timestamp: deviceSwapResult.timestamp, data: { swapped: deviceSwapResult.swapped } as OpenGatewayDeviceSwapCheckData }
                );
                await publishOpenGatewayLogs(openGatewayLogs, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, transactionId, 'FAILED');

                await authorizationCodeService.deleteTransaction(transactionId);
                const rideSharingResponse: RideSharingResponse = {
                    rideId: rideSharingRequest.rideId,
                    passengerVerifications: {
                        phoneNumberVerified: numberVerificationResult.isVerified,
                        simSwapValid: !simSwapResult.swapped,
                        deviceSwapValid: !deviceSwapResult.swapped,
                        approved: false,
                    },
                    errorStatus: 'PASSENGER_VERIFICATIONS_FAILED'
                }
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(rideSharingResponse)
                };
            }

            const { updatedStepControl, nextStepTicket } = generateNextStepControl(authorizationCodeRideSharingTransaction.stepControl, 1);
            await authorizationCodeService.updateAuthorizationCodeRideSharingTransaction(transactionId, { stepControl: updatedStepControl });

            openGatewayLogs.push(
                {
                    type: 'NUMBER_VERIFICATION',
                    timestamp: numberVerificationResult.timestamp,
                    data: { isValid: numberVerificationResult.isVerified } as OpenGatewayNumberVerificationData
                },
                {
                    type: 'SIM_SWAP_CHECK',
                    timestamp: simSwapResult.timestamp,
                    data: { swapped: simSwapResult.swapped } as OpenGatewaySimSwapCheckData
                },
                {
                    type: 'DEVICE_SWAP_CHECK',
                    timestamp: deviceSwapResult.timestamp,
                    data: { swapped: deviceSwapResult.swapped } as OpenGatewayDeviceSwapCheckData
                }
            );
            await publishOpenGatewayLogs(openGatewayLogs, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, transactionId, 'SUCCEED');

            const passengerVerifications: PassengerVerifications = {
                phoneNumberVerified: numberVerificationResult.isVerified,
                simSwapValid: !simSwapResult.swapped,
                deviceSwapValid: !deviceSwapResult.swapped,
                userRegistrationValid: true,
                approved: true,
            };

            logger.info('Step 1 finished - Passenger verifications passed', { userId, transactionId });

            const rideSharingResponse: RideSharingResponse = {
                rideId: rideSharingRequest.rideId,
                passengerVerifications: passengerVerifications,
                nextStepTicket: nextStepTicket,
                errorStatus: 'NONE'
            }
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify(rideSharingResponse)
            };
        } else if (rideSharingRequest.step == 2) {
            logger.info('Step 2 starting - Driver SMS code sending', { userId, transactionId });
            if (!validateStepSequence(authorizationCodeRideSharingTransaction, 2)) {
                logger.error('Step sequence violation: previous steps not completed', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 403,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: 'Forbidden' })
                };
            }

            const ticketValidation = validateStepTicket(authorizationCodeRideSharingTransaction, 2, rideSharingRequest.stepTicket);
            if (!ticketValidation.valid) {
                logger.error(`Step ticket validation failed: ${ticketValidation.reason}`, { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 403,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: 'Forbidden' })
                };
            }

            //Driver phone number sms sending
            logger.info('Step 2 - Executing carrier lookup for driver phone number', { userId, transactionId });
            if (!rideSharingRequest.driverValidationRequest?.phoneNumber) {
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        rideId: rideSharingRequest.rideId,
                        errorStatus: 'MISSING_DRIVER_PHONE_NUMBER'
                    } as RideSharingResponse)
                };
            }

            const driverPhoneNumber = rideSharingRequest.driverValidationRequest!.phoneNumber
            logger.info('Step 2 - Performing carrier lookup for driver', { userId, transactionId });
            const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
                phoneNumber: driverPhoneNumber
            });

            if (carrierLookupResponse?.Carrier == null) {
                logger.error('Failed to resolve the driver carrier', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                const rideSharingResponse: RideSharingResponse = {
                    rideId: rideSharingRequest.rideId,
                    errorStatus: 'FAILED_RESOLVING_DRIVER_CARRIER'
                }
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(rideSharingResponse)
                };
            }
            const driverPhoneNumberMobileCarrier = carrierLookupResponse.Carrier
            logger.info('Step 2 - Carrier lookup resolved, sending SMS code to driver', { userId, transactionId, driverCarrier: driverPhoneNumberMobileCarrier });

            let smsAuthenticationId: string;

            if (isDriverSandboxPhone(driverPhoneNumber)) {
                logger.info('Step 2 - Driver phone is a sandbox number, faking SMS send', { userId, transactionId });
                smsAuthenticationId = `sandbox-${transactionId}`;
            } else {
                const sms2faResult = await openGatewayService.Sms2faSendCodeFlow(
                    transactionId,
                    {
                        phoneNumber: driverPhoneNumber,
                        message: `O número ${phoneNumber} deseja fazer uma simulação utilizando Open Gateway. Caso reconheça esse número, informe a ele o código recebido: {{code}}`
                    },
                    driverPhoneNumberMobileCarrier,
                );

                if (!sms2faResult.isValid) {
                    logger.error('Failed to send SMS code to driver', { transactionId });
                    await authorizationCodeService.deleteTransaction(transactionId);
                    const rideSharingResponse: RideSharingResponse = {
                        rideId: rideSharingRequest.rideId,
                        errorStatus: 'FAILED_TO_SEND_SMS_CODE_VERIFICATION'
                    }
                    return {
                        statusCode: 200,
                        headers: corsHeaders,
                        body: JSON.stringify(rideSharingResponse)
                    };
                }

                smsAuthenticationId = sms2faResult.authenticationId;

                openGatewayLogs.push({
                    type: 'SMS_2FA_SEND',
                    timestamp: sms2faResult.timestamp,
                    data: { isValid: sms2faResult.isValid, authenticationId: sms2faResult.authenticationId } as OpenGatewaySms2faData
                });
                await publishOpenGatewayLogs(openGatewayLogs, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, transactionId, 'SUCCEED');
            }

            const { updatedStepControl, nextStepTicket } = generateNextStepControl(authorizationCodeRideSharingTransaction.stepControl, 2);

            await authorizationCodeService.updateAuthorizationCodeRideSharingTransaction(transactionId, {
                stepControl: updatedStepControl,
                driverPhoneNumber: driverPhoneNumber,
                driverPhoneNumberMobileCarrier: driverPhoneNumberMobileCarrier,
                driverSmsAuthenticationId: smsAuthenticationId
            });

            logger.info('Step 2 finished - SMS code sent to driver successfully', { userId, transactionId });

            const rideSharingResponse: RideSharingResponse = {
                rideId: rideSharingRequest.rideId,
                nextStepTicket: nextStepTicket,
                errorStatus: 'NONE'
            }
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify(rideSharingResponse)
            };
        } else if (rideSharingRequest.step == 3) {
            logger.info('Step 3 starting - Driver SMS verification and driver validations', { userId, transactionId });
            if (!validateStepSequence(authorizationCodeRideSharingTransaction, 3)) {
                logger.error('Step sequence violation: previous steps not completed', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 403,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: 'Forbidden' })
                };
            }

            const ticketValidation = validateStepTicket(authorizationCodeRideSharingTransaction, 3, rideSharingRequest.stepTicket);
            if (!ticketValidation.valid) {
                logger.error(`Step ticket validation failed: ${ticketValidation.reason}`, { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 403,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: 'Forbidden' })
                };
            }

            //Driver phone number sms verification
            logger.info('Step 3 - Validating SMS verification code from driver', { userId, transactionId });
            if (!rideSharingRequest.driverValidationRequest?.smsVerificationCode) {
                logger.error('Missing SMS verification code', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        rideId: rideSharingRequest.rideId,
                        errorStatus: 'MISSING_SMS_VERIFICATION_CODE'
                    } as RideSharingResponse)
                };
            }

            if (!authorizationCodeRideSharingTransaction.driverPhoneNumber || !authorizationCodeRideSharingTransaction.driverPhoneNumberMobileCarrier || !authorizationCodeRideSharingTransaction.driverSmsAuthenticationId) {
                logger.error('Missing driver phone number data from previous step', { transactionId });
                await authorizationCodeService.deleteTransaction(transactionId);
                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        rideId: rideSharingRequest.rideId,
                        errorStatus: 'MISSING_DRIVER_PHONE_NUMBER'
                    } as RideSharingResponse)
                };
            }

            const driverPhoneNumber = authorizationCodeRideSharingTransaction.driverPhoneNumber;
            const driverMobileCarrier = authorizationCodeRideSharingTransaction.driverPhoneNumberMobileCarrier;

            let smsValidationResult: { isValid: boolean; timestamp: number };

            if (isDriverSandboxPhone(driverPhoneNumber)) {
                logger.info('Step 3 - Driver phone is a sandbox number, accepting any verification code', { userId, transactionId });
                smsValidationResult = { isValid: true, timestamp: Date.now() };
            } else {
                logger.info('Step 3 - Executing SMS 2FA code validation', { userId, transactionId });
                smsValidationResult = await openGatewayService.Sms2faValidateCodeFlow(
                    authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource,
                    'RIDE_SHARING',
                    transactionId,
                    {
                        authenticationId: authorizationCodeRideSharingTransaction.driverSmsAuthenticationId,
                        code: rideSharingRequest.driverValidationRequest.smsVerificationCode
                    },
                    driverPhoneNumber,
                    driverMobileCarrier
                );

                if (!smsValidationResult.isValid) {
                    logger.error('SMS code verification failed', { transactionId });
                    openGatewayLogs.push({
                        type: 'SMS_2FA_VALIDATE',
                        timestamp: smsValidationResult.timestamp,
                        data: { isValid: smsValidationResult.isValid, authenticationId: authorizationCodeRideSharingTransaction.driverSmsAuthenticationId } as OpenGatewaySms2faData
                    });
                    await publishOpenGatewayLogs(openGatewayLogs, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, transactionId, 'FAILED');
                    await authorizationCodeService.deleteTransaction(transactionId);
                    const rideSharingResponse: RideSharingResponse = {
                        rideId: rideSharingRequest.rideId,
                        errorStatus: 'DRIVER_PHONE_NUMBER_SMS_CODE_VERIFICATION_FAILED'
                    }
                    return {
                        statusCode: 200,
                        headers: corsHeaders,
                        body: JSON.stringify(rideSharingResponse)
                    };
                }
            }

            //Driver verifications: SIM swap, device swap, scam signal
            logger.info('Step 3 - SMS code validated, executing driver Open Gateway verifications (SIM swap, device swap, scam signal)', { userId, transactionId });
            const driverVerificationResults = await Promise.allSettled([
                openGatewayService.checkLatestSIMSwapDateFlow(authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource, 'RIDE_SHARING', transactionId, driverPhoneNumber, driverMobileCarrier, 1),
                openGatewayService.checkLatestDeviceSwapDateFlow(authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource, 'RIDE_SHARING', transactionId, driverPhoneNumber, driverMobileCarrier, 1),
                openGatewayService.scamSignalFlow({
                    applicationSource: authorizationCodeRideSharingTransaction.deviceType as OpenGatewayApplicationSource,
                    operationType: 'RIDE_SHARING',
                    transactionId: transactionId,
                    phoneNumber: driverPhoneNumber,
                    mobileCarrier: driverMobileCarrier
                })
            ]);

            logger.info('Step 3 - Driver Open Gateway verifications completed', { userId, transactionId });
            const driverSimSwapResult: SimSwapCheckResponse = driverVerificationResults[0].status === 'fulfilled'
                ? driverVerificationResults[0].value
                : { swapped: true, timestamp: Date.now() };

            const driverDeviceSwapResult: DeviceSwapCheckResponse = driverVerificationResults[1].status === 'fulfilled'
                ? driverVerificationResults[1].value
                : { swapped: true, timestamp: Date.now() };

            const driverScamSignalResult: ScamSignalRetrieveResponse = driverVerificationResults[2].status === 'fulfilled'
                ? driverVerificationResults[2].value
                : { isValid: false, callInProgress: true, timestamp: Date.now() };

            const rideSharingResponse: RideSharingResponse = {
                rideId: rideSharingRequest.rideId,
                driverVerifications: {
                    simSwaped: driverSimSwapResult.swapped,
                    deviceSwaped: driverDeviceSwapResult.swapped,
                    callInProgress: driverScamSignalResult.callInProgress,
                    callDuration: driverScamSignalResult.callDuration,
                    callStartTime: driverScamSignalResult.callStartTime,
                    inboundCall: driverScamSignalResult.inboundCall
                },
                errorStatus: 'NONE'
            }

            openGatewayLogs.push(
                {
                    type: 'SMS_2FA_VALIDATE',
                    timestamp: smsValidationResult.timestamp,
                    data: { isValid: smsValidationResult.isValid, authenticationId: authorizationCodeRideSharingTransaction.driverSmsAuthenticationId } as OpenGatewaySms2faData
                },
                {
                    type: 'SIM_SWAP_CHECK',
                    timestamp: driverSimSwapResult.timestamp,
                    data: { swapped: driverSimSwapResult.swapped } as OpenGatewaySimSwapCheckData
                },
                {
                    type: 'DEVICE_SWAP_CHECK',
                    timestamp: driverDeviceSwapResult.timestamp,
                    data: { swapped: driverDeviceSwapResult.swapped } as OpenGatewayDeviceSwapCheckData
                },
                {
                    type: 'SCAM_SIGNAL',
                    timestamp: driverScamSignalResult.timestamp,
                    data: { callInProgress: driverScamSignalResult.callInProgress, inboundCall: driverScamSignalResult.inboundCall } as OpenGatewayScamSignalData
                }
            );
            await publishOpenGatewayLogs(openGatewayLogs, phoneNumber, authorizationCodeRideSharingTransaction.mobileCarrier, transactionId, 'SUCCEED');

            await authorizationCodeService.deleteTransaction(transactionId);

            logger.info('Step 3 finished - Driver verifications completed, transaction closed', { userId, transactionId });

            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify(rideSharingResponse)
            };
        } else {
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Invalid step' })
            };
        }
        } catch (error: unknown) {
            logger.error('Unexpected error in ride sharing flow', { error: (error as Error).message, transactionId });
            try {
                await authorizationCodeService.deleteTransaction(transactionId);
            } catch (deleteError: unknown) {
                logger.error('Failed to delete transaction during error cleanup', { error: (deleteError as Error).message, transactionId });
            }
            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Internal server error' })
            };
        }
    }

    return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ message: 'Bad request' })
    };
}

async function publishOpenGatewayLogs(
    openGatewayLogs: Partial<OpenGatewayLog>[],
    phoneNumber: string,
    mobileCarrier: string,
    transactionId: string,
    status: OpenGatewayOperationStatus
): Promise<void> {
    logger.info('Publishing Open Gateway operation', { transactionId });
    const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: phoneNumber,
        mobileCarrier: mobileCarrier,
        transactionId: transactionId,
        operationType: 'RIDE_SHARING',
        status: status,
        openGatewayLogs: openGatewayLogs
    });
    await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation);
    logger.info('Open Gateway operation published', { transactionId });
}

function validateStepSequence(
    transaction: AuthorizationCodeRideSharingTransaction,
    currentStep: number
): boolean {
    for (let i = 1; i < currentStep; i++) {
        const previousStep = transaction.stepControl.find(s => s.stepNumber === i);
        if (!previousStep || !previousStep.ticketUsed) {
            return false;
        }
    }
    return true;
}

function validateStepTicket(
    transaction: AuthorizationCodeRideSharingTransaction,
    stepNumber: number,
    stepTicket: string
): { valid: boolean; reason?: string } {
    const stepEntry = transaction.stepControl.find(s => s.stepNumber === stepNumber);
    if (!stepEntry) {
        return { valid: false, reason: 'Step control entry not found' };
    }
    if (stepEntry.ticketUsed) {
        return { valid: false, reason: 'Ticket already used' };
    }
    if (stepEntry.stepTicket !== stepTicket) {
        return { valid: false, reason: 'Invalid step ticket' };
    }
    if (Date.now() > stepEntry.stepExpiration) {
        return { valid: false, reason: 'Step ticket expired' };
    }
    return { valid: true };
}

function generateNextStepControl(
    currentStepControl: AuthorizationCodeRideSharingTransactionStepControl[],
    currentStepNumber: number
): { updatedStepControl: AuthorizationCodeRideSharingTransactionStepControl[]; nextStepTicket: string } {
    const nextStepTicket = randomBytes(16).toString('hex');
    const timestamp = Date.now();

    const updatedStepControl: AuthorizationCodeRideSharingTransactionStepControl[] = currentStepControl.map(s => {
        if (s.stepNumber === currentStepNumber) {
            return { ...s, ticketUsed: true };
        }
        return s;
    });

    updatedStepControl.push({
        stepNumber: currentStepNumber + 1,
        stepExpiration: timestamp + 120 * 1000,
        stepTicket: nextStepTicket,
        ticketUsed: false
    });

    return { updatedStepControl, nextStepTicket };
}

async function getAvailableRides(): Promise<RideSharingModel[]> {
    const result = await docClient.send(new ScanCommand({
        TableName: process.env.RIDE_SHARING_TABLE_NAME!
    }));

    return (result.Items as RideSharingModel[] || [])
}

async function getRide(id: string): Promise<RideSharingModel | null> {
    const result = await docClient.send(new GetCommand({
        TableName: process.env.RIDE_SHARING_TABLE_NAME!,
        Key: { id },
    }));
    return result.Item as RideSharingModel || null;
}