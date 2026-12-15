import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import {
    KycMatchValidationResult, MostFrequentLocationResponse,
    OpenGatewayDeviceSwapCheckData,
    OpenGatewayDeviceSwapData, OpenGatewayKycMatchData, OpenGatewayLog,
    OpenGatewayMostFrequentLocationData, OpenGatewayNumberVerificationData,
    OpenGatewayScamSignalData,
    OpenGatewayService, OpenGatewaySimSwapCheckData, OpenGatewaySimSwapData, OpenGatewayTelcoIndexData, OpenGatewayTenureData
} from 'opengatewaylayer'
import { OpenGatewayDemoLog, OpenGatewayDemoRequest, OpenGatewayDemoService, OpenGatewayDemoStatus, OpenGatewayDemoTransaction, OpenGatewayDeviceSwapDemoData, OpenGatewayFailedDemoData, OpenGatewayKycMatchDemoData, OpenGatewayNumberVerificationDemoData, OpenGatewayOperationFailureDemoData, OpenGatewayScamSignalDemoData, OpenGatewaySimSwapDemoData, OpenGatewayTelcoIndexDemoData, OpenGatewayTenureDemoData } from 'opengatewaydemolayer'

import { ThrottlingService, BlockageType } from 'throttlinglayer'
import { CarrierLookupService } from 'carrierlookuplayer'
import { AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer'
import { OpenGatewayDeviceLocationVerificationDemoData, OpenGatewayMostFrequentLocationDemoData } from "mobile_app/layers/open_gateway_demo/open-gateway-demo";
import { getCorsHeadersForLambda } from "mobile_app/services/cors-headers";
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { DeviceLocationVerificationResponse, OpenGatewayDeviceLocationVerificationData } from "mobile_app/layers/open_gateway/open-gateway";

const LOGGER_SERVICE_NAME = "OpenGatewayDemo"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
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

const openGatewayDemoService = OpenGatewayDemoService.create()

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const carrierLookupService = CarrierLookupService.create()

interface WebSocketMessage {
    data: OpenGatewayDemoRequest;
}

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const connectionId = event.requestContext.connectionId!

    let message: { data: OpenGatewayDemoRequest };
    try {
        message = safeJsonParse<{ data: OpenGatewayDemoRequest }>(event.body, 'request body');
    } catch {
        return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid request body' }) };
    }
    const openGatewayDemoRequest = message.data as OpenGatewayDemoRequest;

    logger.info(`Starting open demo..`, { connectionId })

    logger.info('Fetching demo transaction.', { connectionId })
    const demoTransaction = await openGatewayDemoService.getDemoTransaction(connectionId)
    if (!demoTransaction) {
        logger.error("Demo transaction not found", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'DEMO_TRANSACTION_NOT_FOUND'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Demo transaction not found'
            })
        };
    }

    await isUserBlocked(demoTransaction, connectionId);

    logger.info('Fetching open gateway transaction...', { connectionId: connectionId })
    const authorizationCodeTransaction = await authorizationCodeService.getTransaction(openGatewayDemoRequest.transactionId)
    if (authorizationCodeTransaction == null || authorizationCodeTransaction.authorizationCode == null) {
        logger.error("Open Gateway transaction not found", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'OPEN_GATEWAY_TRANSACTION_NOT_FOUND'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Demo transaction not found'
            })
        };
    }
    await authorizationCodeService.deleteTransaction(authorizationCodeTransaction.id)

    if (demoTransaction.phoneNumber !== authorizationCodeTransaction.phoneNumber) {
        logger.error("Incorrect phone number", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'SECURITY_VALIDATION_FAILED'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Incorrect phone number'
            })
        };
    }

    logger.info('Looking up the mobile carrier for the phone number', { connectionId })
    const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
        phoneNumber: demoTransaction.phoneNumber
    })

    if (carrierLookupResponse?.Carrier == null) {
        logger.error("Carrier lookup failed", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'CARRIER_LOOKUP_FAILED'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })

        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        logger.error("Carrier lookup failed", { connectionId })

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Can't resolve the mobile carrier to this phone number"
            })
        }
    }
    const mobileCarrier = carrierLookupResponse.Carrier

    // The marketing subscription (phone -> campaign source tag) is first written at sign-in by
    // verifyAuthChallengeResponse, which only has the auth transaction's deviceType as the tag.
    // The real campaign tag comes from the demo page URL (?sourcetag=...) and arrives here on the
    // demo request. Re-assign the subscription to that tag now that the phone number is verified,
    // preserving the subscription1 opt-in flag already recorded at sign-in. createOrUpdateDemoSubscription
    // moves the phone off its previous tag's index and onto the new one (a phone belongs to exactly
    // one campaign at a time). Best-effort: a failure here must not break the demo flow.
    await reassignDemoSubscriptionSourceTag({
        phoneNumber: demoTransaction.phoneNumber,
        sourceTag: openGatewayDemoRequest.sourceTag,
        connectionId,
    });

    const openGatewayLogs: Partial<OpenGatewayLog>[] = []

    logger.info('Calling Open Gateway operations', { connectionId })

    const phoneNumberVerificationResult = await phoneNumberVerification({
        demoTransaction,
        mobileCarrier,
        authorizationCodeTransactionId: authorizationCodeTransaction.id,
        authorizationCode: authorizationCodeTransaction.authorizationCode,
        connectionId,
        openGatewayLogs
    });
    if (phoneNumberVerificationResult == false) {
        logger.error("Phone number not verified", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'SECURITY_VALIDATION_FAILED'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        await publishResults({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Phone number not verified'
            })
        };
    }

    const { wasSimSwapped, latestSimSwapChange } = await simSwapVerification({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });
    if (wasSimSwapped == true) {
        logger.error("SIM swap not valid", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'SECURITY_VALIDATION_FAILED'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        await publishResults({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'SIM swap not valid'
            })
        };
    }

    const deviceSwapAvailability = openGatewayService.checkOpenGatewayAvailability({
        mobileCarrier: authorizationCodeTransaction.mobileCarrier,
        phoneNumber: demoTransaction.phoneNumber,
        type: 'DEVICE_SWAP'
    })

    const { wasDeviceSwapped, latestDeviceChange } = await deviceSwapVerification({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });
    if (deviceSwapAvailability !== 'NONE' && wasDeviceSwapped == true) {
        logger.error("Device swap not valid", { connectionId })
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'SECURITY_VALIDATION_FAILED'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })
        try {
            await openGatewayDemoService.disconnectClient(connectionId)
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }
        await publishResults({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
                message: 'Device swap not valid'
            })
        };
    }
    //Device Status Roaming
    //TODO: feature-310 - add the device status roaming, when ready

    //TODO: feature-310 - add the tenure operation, when ready
    //await tenureVerification({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });

    //Age Verification
    //TODO: feature-310 - add the age verification, when ready

    //Device Status Connectivity
    //TODO: feature-310 - add the device status connectivity, when ready

    let kycMatchValidationResult: KycMatchValidationResult | undefined
    if (openGatewayDemoRequest.name.length > 0) {
        await kycMatchVerification({ demoTransaction, mobileCarrier, connectionId, name: openGatewayDemoRequest.name, idDocument: openGatewayDemoRequest.idDocument, openGatewayLogs })
    }

    let mostFrequentLocationResponse: MostFrequentLocationResponse | undefined
    if (openGatewayDemoRequest.city.length > 0) {
        await mostFrequentLocationVerification({ demoTransaction, mobileCarrier, connectionId, city: openGatewayDemoRequest.city, openGatewayLogs })
    }

    if (openGatewayDemoRequest.testDeviceLocation) {
        await deviceLocationVerification({
            demoTransaction: demoTransaction,
            mobileCarrier: mobileCarrier,
            connectionId: connectionId,
            city: openGatewayDemoRequest.locationCity,
            state: openGatewayDemoRequest.locationState,
            streetName: openGatewayDemoRequest.locationStreetName,
            streetNumber: openGatewayDemoRequest.locationStreetNumber,
            postalCode: openGatewayDemoRequest.locationPostalCode,
            openGatewayLogs: openGatewayLogs,
        })
    }

    await scamSignalVerification({
        demoTransaction: demoTransaction,
        mobileCarrier: mobileCarrier,
        connectionId: connectionId,
        openGatewayLogs: openGatewayLogs
    })

    if (openGatewayDemoRequest.idDocument.length > 0) {
        await telcoIndexVerification({
            demoTransaction: demoTransaction,
            idDocument: openGatewayDemoRequest.idDocument,
            mobileCarrier: mobileCarrier,
            connectionId: connectionId,
            openGatewayLogs: openGatewayLogs
        })
    }

    await openGatewayDemoService.postToClient(connectionId, {
        type: 'STATUS',
        data: {
            finished: true,
            failure: false,
        } as OpenGatewayDemoStatus
    })

    await publishResults({ demoTransaction, mobileCarrier, connectionId, openGatewayLogs });

    try {
        await openGatewayDemoService.disconnectClient(connectionId)
    } catch (err) {
        logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
    }

    await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)

    return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
            message: 'OK'
        })
    }
}

// Re-assigns the phone number's marketing subscription to the campaign source tag that came from
// the demo page URL, preserving the subscription1 opt-in recorded at sign-in. The underlying
// createOrUpdateDemoSubscription deletes the previous tag->phone index entry and writes the new
// one, so the phone moves cleanly from its old campaign to the new one. Best-effort: never throws
// into the demo flow (a marketing-tag write must not fail a security demo).
async function reassignDemoSubscriptionSourceTag(options: {
    phoneNumber: string,
    sourceTag: string,
    connectionId: string,
}): Promise<void> {
    const sourceTag = options.sourceTag?.trim();
    if (!sourceTag) {
        logger.warn('No source tag on the demo request; skipping subscription re-assignment', { connectionId: options.connectionId });
        return;
    }
    try {
        const existing = await openGatewayDemoService.getDemoSubscription(options.phoneNumber);
        if (!existing) {
            // No sign-in subscription to move (e.g. an already-registered user path). Nothing to
            // re-tag here; the sign-in write owns creation. Skip rather than create with a guessed
            // opt-in value.
            logger.info('No existing subscription to re-assign for this phone number', { connectionId: options.connectionId });
            return;
        }
        if (existing.sourceTag === sourceTag) {
            return; // already on the correct campaign tag
        }
        await openGatewayDemoService.createOrUpdateDemoSubscription({
            phoneNumber: options.phoneNumber,
            sourceTag: sourceTag,
            subscription1: existing.subscription1, // preserve the opt-in flag from sign-in
        });
        logger.info('Re-assigned demo subscription to campaign source tag', { connectionId: options.connectionId });
    } catch (error) {
        logger.error('Failed to re-assign demo subscription source tag (non-fatal)', { error, connectionId: options.connectionId });
    }
}

async function scamSignalVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}) {
    try {
        logger.info('Checking scam signal data', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'SCAM_SIGNAL',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const scamSignalResult = await openGatewayService.scamSignalFlow({
                applicationSource: "WEB",
                operationType: "DEMO1",
                mobileCarrier: options.mobileCarrier,
                phoneNumber: options.demoTransaction.phoneNumber,
                transactionId: options.demoTransaction.id
            })
            logger.info('Scam signal data retrieved', { connectionId: options.connectionId })

            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SCAM_SIGNAL',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('SCAM_SIGNAL'),
                    success: true,
                    isAvailable: true,
                    data: {
                        callInProgress: scamSignalResult.callInProgress,
                        callDuration: scamSignalResult.callDuration,
                        callStartTime: scamSignalResult.callStartTime,
                        inboundCall: scamSignalResult.inboundCall
                    } as OpenGatewayScamSignalDemoData
                } as OpenGatewayDemoLog
            });
            options.openGatewayLogs.push({
                type: 'SCAM_SIGNAL',
                timestamp: Date.now(),
                data: {
                    callInProgress: scamSignalResult.callInProgress,
                    callDuration: scamSignalResult.callDuration,
                    callStartTime: scamSignalResult.callStartTime,
                    inboundCall: scamSignalResult.inboundCall
                } as OpenGatewayScamSignalData
            });
            logger.info('Scam signal posted to client', { connectionId: options.connectionId });
        } else {
            logger.error('Scam signal not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SCAM_SIGNAL',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on scam signal", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'SCAM_SIGNAL',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
}

async function telcoIndexVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    idDocument: string,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}) {
    try {
        logger.info('Checking telco index data', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'TELCO_INDEX',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const telcoIndexResult = await openGatewayService.telcoIndexFlow({
                applicationSource: "WEB",
                operationType: "DEMO1",
                mobileCarrier: options.mobileCarrier,
                phoneNumber: options.demoTransaction.phoneNumber,
                idDocument: options.idDocument,
                transactionId: options.demoTransaction.id
            })
            logger.info('Telco Index data retrieved', { connectionId: options.connectionId })
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'TELCO_INDEX',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('TELCO_INDEX'),
                    success: true,
                    isAvailable: true,
                    data: {
                        scoringValue: telcoIndexResult.scoringValue
                    } as OpenGatewayTelcoIndexDemoData
                } as OpenGatewayDemoLog
            });
            options.openGatewayLogs.push({
                type: 'TELCO_INDEX',
                timestamp: Date.now(),
                data: {
                    scoringValue: telcoIndexResult.scoringValue
                } as OpenGatewayTelcoIndexData
            });
            logger.info('Telco index posted to client', { connectionId: options.connectionId });
        } else {
            logger.error('Telco index not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'TELCO_INDEX',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on telco index", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'TELCO_INDEX',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
}

async function kycMatchVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    name: string,
    idDocument: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}): Promise<KycMatchValidationResult | null> {
    try {
        logger.info('Checking KYC Match data...', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'KYC_MATCH',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const kycMatchResult = await openGatewayService.kycMatchCibaFlow(
                "WEB",
                "DEMO1",
                {
                    phoneNumber: options.demoTransaction.phoneNumber,
                    ...(options.name.length > 0 && { name: options.name }),
                    ...(options.idDocument.length > 0 && { idDocument: options.idDocument })
                },
                options.mobileCarrier
            );
            logger.info(`KYC match data retrieved`, { connectionId: options.connectionId })
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'KYC_MATCH',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('KYC_MATCH'),
                    success: true,
                    isAvailable: true,
                    data: {
                        nameMatchScore: kycMatchResult.name?.matchScore || 0,
                        isIdDocumentValid: kycMatchResult.idDocument?.match || false
                    } as OpenGatewayKycMatchDemoData
                } as OpenGatewayDemoLog
            });
            options.openGatewayLogs.push({
                type: 'KYC_MATCH',
                timestamp: Date.now(),
                data: {
                    nameMatchScore: kycMatchResult.name?.matchScore || 0,
                    isIdDocumentValid: kycMatchResult.idDocument?.match || false
                } as OpenGatewayKycMatchData
            });
            logger.info('KYC MATCH posted to client', { connectionId: options.connectionId });
            return kycMatchResult;
        } else {
            logger.error('KYC Match not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'KYC_MATCH',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on KYC match", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'KYC_MATCH',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    return null
}

async function mostFrequentLocationVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    city: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}): Promise<MostFrequentLocationResponse | null> {
    try {
        logger.info('Checking most frequent location data', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'MOST_FREQUENT_LOCATION',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const locationResult = await carrierLookupService.searchLocation({
                city: options.city,
            })
            logger.info('Most frequent location data retrieved', { connectionId: options.connectionId })
            if (locationResult && locationResult.ResultItems && locationResult.ResultItems.length > 0) {
                const longitude = locationResult.ResultItems[0].Position?.[0] || 0
                const latitude = locationResult.ResultItems[0].Position?.[1] || 0

                const requestCoordinates = {
                    geoReference: { latitude: latitude, longitude: longitude, type: "COVERAGE_ZONE" },
                    device: { phoneNumber: options.demoTransaction.phoneNumber }
                };

                const mostFrequentLocationResult = await openGatewayService.mostFrequentLocationWithCoordinatesFlow("WEB", "DEMO1", options.demoTransaction.id, requestCoordinates, options.mobileCarrier, 80)

                await openGatewayDemoService.postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: 'MOST_FREQUENT_LOCATION',
                        timestamp: Date.now(),
                        cost: openGatewayService.getOperationLogTypeCost('MOST_FREQUENT_LOCATION'),
                        success: true,
                        isAvailable: true,
                        data: {
                            score: mostFrequentLocationResult.score,
                            city: options.city
                        } as OpenGatewayMostFrequentLocationDemoData
                    } as OpenGatewayDemoLog
                });

                options.openGatewayLogs.push({
                    type: 'MOST_FREQUENT_LOCATION',
                    timestamp: Date.now(),
                    data: {
                        isValid: mostFrequentLocationResult.isValid,
                        score: mostFrequentLocationResult.score
                    } as OpenGatewayMostFrequentLocationData
                });
                logger.info('Most frequent location posted to client', { connectionId: options.connectionId });
                return mostFrequentLocationResult
            } else {
                await openGatewayDemoService.postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: 'MOST_FREQUENT_LOCATION',
                        timestamp: Date.now(),
                        cost: 0,
                        success: false,
                        isAvailable: true,
                        data: {
                            reason: 'LOCATION_RETRIEVING_FAILED'
                        } as OpenGatewayOperationFailureDemoData
                    } as OpenGatewayDemoLog
                });
                logger.error('Location retrieving failed', { connectionId: options.connectionId });
            }
        } else {
            logger.error('Most frequent location not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'MOST_FREQUENT_LOCATION',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on Most frequent location", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'MOST_FREQUENT_LOCATION',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    return null
}

async function deviceLocationVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    city?: string,
    state?: string,
    streetName?: string,
    streetNumber?: string,
    postalCode?: string,
    openGatewayLogs: Partial<OpenGatewayLog>[],
}): Promise<DeviceLocationVerificationResponse | null> {
    try {
        logger.info('Checking device location data', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'DEVICE_LOCATION_CHECK',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const locationResult = await carrierLookupService.searchLocation({
                city: options.city,
                state: options.state,
                streetName: options.streetName,
                streetNumber: options.streetNumber,
                postalCode: options.postalCode,
                country: "BRA"
            })
            logger.info('Device location check data retrieved', { connectionId: options.connectionId })
            if (locationResult && locationResult.ResultItems && locationResult.ResultItems.length > 0) {
                const longitude = locationResult.ResultItems[0].Position?.[0] || 0
                const latitude = locationResult.ResultItems[0].Position?.[1] || 0

                const deviceLocationResult = await openGatewayService.deviceLocationVerificationCibaFlow({
                    applicationSource: "WEB",
                    operationType: "DEMO1",
                    phoneNumber: options.demoTransaction.phoneNumber,
                    transactionId: options.demoTransaction.id,
                    mobileCarrier: options.mobileCarrier,
                    latitude: latitude,
                    longitude: longitude,
                })

                await openGatewayDemoService.postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: 'DEVICE_LOCATION_CHECK',
                        timestamp: Date.now(),
                        cost: openGatewayService.getOperationLogTypeCost('DEVICE_LOCATION_CHECK'),
                        success: true,
                        isAvailable: true,
                        data: {
                            verificationResult: deviceLocationResult.verificationResult,
                            lastLocationTime: deviceLocationResult.lastLocationTime,
                            location: [
                                options.streetName && options.streetNumber ? `${options.streetName}, ${options.streetNumber}` : options.streetName,
                                options.city,
                                options.state,
                                options.postalCode
                            ].filter(Boolean).join(' - ')
                        } as OpenGatewayDeviceLocationVerificationDemoData
                    } as OpenGatewayDemoLog
                });

                options.openGatewayLogs.push({
                    type: 'DEVICE_LOCATION_CHECK',
                    timestamp: Date.now(),
                    data: {
                        verificationResult: deviceLocationResult.verificationResult,
                        lastLocationTime: deviceLocationResult.lastLocationTime,
                    } as OpenGatewayDeviceLocationVerificationData
                });
                logger.info('Device location check data posted to client', { connectionId: options.connectionId });
                return deviceLocationResult
            } else {
                await openGatewayDemoService.postToClient(options.connectionId, {
                    type: 'LOG',
                    data: {
                        type: 'DEVICE_LOCATION_CHECK',
                        timestamp: Date.now(),
                        cost: 0,
                        success: false,
                        isAvailable: true,
                        data: {
                            reason: 'LOCATION_RETRIEVING_FAILED'
                        } as OpenGatewayOperationFailureDemoData
                    } as OpenGatewayDemoLog
                });
                logger.error('Location retrieving failed', { connectionId: options.connectionId });
            }
        } else {
            logger.error('Device location check not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'DEVICE_LOCATION_CHECK',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on device location check", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'DEVICE_LOCATION_CHECK',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    return null
}

async function phoneNumberVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    authorizationCodeTransactionId: string,
    authorizationCode: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<boolean> {
    let isNumberVerified = false
    try {
        logger.info('Checking phone number', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'NUMBER_VERIFICATION',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const numberVerificationResult = await openGatewayService.numberVerificationFlow("WEB", "DEMO1", options.authorizationCodeTransactionId, options.authorizationCode, options.demoTransaction.phoneNumber, options.mobileCarrier);
            logger.info(`Phone number verification result: ${numberVerificationResult.isVerified}`, { connectionId: options.connectionId });
            isNumberVerified = numberVerificationResult.isVerified
            await openGatewayDemoService.postToClient(options.connectionId, {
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
                    } as OpenGatewayNumberVerificationDemoData
                } as OpenGatewayDemoLog
            });
            options.openGatewayLogs.push({
                type: 'NUMBER_VERIFICATION',
                timestamp: Date.now(),
                data: {
                    isValid: numberVerificationResult.isVerified,
                } as OpenGatewayNumberVerificationData
            });
        } else {
            logger.error('Number verification not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'NUMBER_VERIFICATION',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on number verification", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'NUMBER_VERIFICATION',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    logger.info('Phone number verification posted to client', { connectionId: options.connectionId });
    return isNumberVerified
}

async function tenureVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}) {
    try {
        logger.info('Checking tenure', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'TENURE',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const tenureResult = await openGatewayService.retrieveTenureFlow("WEB", "DEMO1", options.connectionId, options.demoTransaction.phoneNumber, "2026-01-01", options.mobileCarrier);
            logger.info(`Tenure result: ${tenureResult.isValid}`, { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'TENURE',
                    timestamp: tenureResult.timestamp,
                    cost: openGatewayService.getOperationLogTypeCost('TENURE'),
                    success: true,
                    isAvailable: true,
                    data: {
                        isValid: tenureResult.isValid,
                        contractType: tenureResult.contractType,
                    } as OpenGatewayTenureDemoData
                } as OpenGatewayDemoLog
            });
            options.openGatewayLogs.push({
                type: 'TENURE',
                timestamp: tenureResult.timestamp,
                data: {
                    isValid: tenureResult.isValid,
                    contractType: tenureResult.contractType,
                } as OpenGatewayTenureData
            });
        } else {
            logger.error('Tenure not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'TENURE',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on tenerue", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'TENURE',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    logger.info('Tenure verification posted to client', { connectionId: options.connectionId });
}

async function deviceSwapVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    wasDeviceSwapped: boolean,
    latestDeviceChange?: number
}> {
    let wasSwapped: boolean = false
    let latestDeviceChange: number | undefined = undefined
    try {
        logger.info('Checking device swap..', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'DEVICE_SWAP',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const deviceSwapRetrieveResult = await openGatewayService.retrieveLatestDeviceSwapDateFlow("WEB", "DEMO1", options.connectionId, options.demoTransaction.phoneNumber, options.mobileCarrier);
            const deviceSwapCheckResult = await openGatewayService.checkLatestDeviceSwapDateFlow("WEB", "DEMO1", options.connectionId, options.demoTransaction.phoneNumber, options.mobileCarrier, 24);
            wasSwapped = deviceSwapCheckResult.swapped;
            latestDeviceChange = deviceSwapRetrieveResult.latestDeviceChange

            logger.info(`Device swap result: ${deviceSwapCheckResult.swapped}`, { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'DEVICE_SWAP',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('DEVICE_SWAP'),
                    success: true,
                    isAvailable: true,
                    data: {
                        swapped: wasSwapped,
                        latestChange: deviceSwapRetrieveResult.latestDeviceChange,
                    } as OpenGatewayDeviceSwapDemoData
                } as OpenGatewayDemoLog
            });

            options.openGatewayLogs.push({
                type: 'DEVICE_SWAP',
                timestamp: deviceSwapRetrieveResult.timestamp,
                data: {
                    latestChange: deviceSwapRetrieveResult.latestDeviceChange,
                } as OpenGatewayDeviceSwapData
            });

            options.openGatewayLogs.push({
                type: 'DEVICE_SWAP_CHECK',
                timestamp: deviceSwapRetrieveResult.timestamp,
                data: {
                    swapped: wasSwapped,
                } as OpenGatewayDeviceSwapCheckData
            });
        } else {
            logger.error('Device swap not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'DEVICE_SWAP',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on Device Swap", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'DEVICE_SWAP',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    logger.info('Device swap verification posted to client', { connectionId: options.connectionId });
    return {
        wasDeviceSwapped: wasSwapped,
        latestDeviceChange: latestDeviceChange
    }
}

async function simSwapVerification(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}): Promise<{
    wasSimSwapped: boolean,
    latestSimSwapChange?: number
}> {
    let wasSwapped = false
    let latestSimSwapChange: number | undefined
    try {
        logger.info('Checking SIM swap', { connectionId: options.connectionId });
        if (openGatewayService.checkOpenGatewayAvailability({
            phoneNumber: options.demoTransaction.phoneNumber,
            type: 'SIM_SWAP',
            mobileCarrier: options.mobileCarrier,
        }) != 'NONE') {
            const simSwapRetrieveResult = await openGatewayService.retrieveLatestSIMSwapDateFlow("WEB", "DEMO1", options.connectionId, options.demoTransaction.phoneNumber, options.mobileCarrier);
            const simSwapCheckResult = await openGatewayService.checkLatestSIMSwapDateFlow("WEB", "DEMO1", options.connectionId, options.demoTransaction.phoneNumber, options.mobileCarrier, 24);
            wasSwapped = simSwapCheckResult.swapped;
            latestSimSwapChange = simSwapRetrieveResult.latestSimSwapChange

            logger.info(`SIM swap result: ${simSwapCheckResult.swapped}`, { connectionId: options.connectionId });

            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SIM_SWAP',
                    timestamp: Date.now(),
                    cost: openGatewayService.getOperationLogTypeCost('SIM_SWAP'),
                    success: true,
                    isAvailable: true,
                    data: {
                        swapped: wasSwapped,
                        latestChange: simSwapRetrieveResult.latestSimSwapChange
                    } as OpenGatewaySimSwapDemoData
                } as OpenGatewayDemoLog
            });

            options.openGatewayLogs.push({
                type: 'SIM_SWAP',
                timestamp: simSwapRetrieveResult.timestamp,
                data: {
                    latestChange: simSwapRetrieveResult.latestSimSwapChange
                } as OpenGatewaySimSwapData
            });

            options.openGatewayLogs.push({
                type: 'SIM_SWAP_CHECK',
                timestamp: simSwapCheckResult.timestamp,
                data: {
                    swapped: simSwapCheckResult.swapped,
                } as OpenGatewaySimSwapCheckData
            });

            logger.info('SIM swap posted to client', { connectionId: options.connectionId });
        } else {
            logger.error('SIM swap not supported by this carrier', { connectionId: options.connectionId });
            await openGatewayDemoService.postToClient(options.connectionId, {
                type: 'LOG',
                data: {
                    type: 'SIM_SWAP',
                    timestamp: Date.now(),
                    cost: 0,
                    success: false,
                    isAvailable: false,
                    data: {
                        reason: 'MOBILE_CARRIER_NOT_SUPPORTED'
                    } as OpenGatewayOperationFailureDemoData
                } as OpenGatewayDemoLog
            });
        }
    } catch (error) {
        logger.error("Error on SIM Swap", { error, connectionId: options.connectionId });
        await openGatewayDemoService.postToClient(options.connectionId, {
            type: 'LOG',
            data: {
                type: 'SIM_SWAP',
                timestamp: Date.now(),
                cost: 0,
                success: false,
                isAvailable: true,
                data: {
                    reason: 'OPERATION_FAILED'
                } as OpenGatewayOperationFailureDemoData
            } as OpenGatewayDemoLog
        });
    }
    logger.info('SIM swap verification posted to client', { connectionId: options.connectionId });
    return {
        wasSimSwapped: wasSwapped,
        latestSimSwapChange: latestSimSwapChange
    }
}

async function isUserBlocked(demoTransaction: OpenGatewayDemoTransaction, connectionId: string) {
    logger.info('Checking if the user is blocked', { connectionId });
    const blockageType = await throttlingService.checkTokenBucket(`PHONE_NUMBER_${demoTransaction.phoneNumber}`, process.env.MOBILE_USER_POOL_ID!);
    if (blockageType != BlockageType.NONE) {
        await openGatewayDemoService.postToClient(connectionId, {
            type: 'STATUS',
            data: {
                finished: true,
                failure: true,
                failureData: {
                    reason: 'TOO_MANY_REQUESTS'
                } as OpenGatewayFailedDemoData
            } as OpenGatewayDemoStatus
        })

        try {
            await openGatewayDemoService.disconnectClient(connectionId);
        } catch (err) {
            logger.warn(`Connection ${connectionId} already closed`, { err, connectionId });
        }

        await openGatewayDemoService.deleteDemoTransaction(demoTransaction.id)
        logger.error(`Blockage type: ${blockageType}`, { connectionId: connectionId });
        throw new Error('Too many requests');
    }
}

async function publishResults(options: {
    demoTransaction: OpenGatewayDemoTransaction,
    mobileCarrier: string,
    connectionId: string,
    openGatewayLogs: Partial<OpenGatewayLog>[]
}) {
    logger.info('Publishing Open Gateway operation to SQS', { connectionId: options.connectionId });
    const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: options.demoTransaction.phoneNumber,
        mobileCarrier: options.mobileCarrier,
        transactionId: options.connectionId,
        operationType: 'DEMO1',
        status: 'SUCCEED',
        openGatewayLogs: options.openGatewayLogs
    });
    logger.info('Open Gateway operation published to SQS', { connectionId: options.connectionId });

    logger.info('Writing logs to DynamoDB..', { connectionId: options.connectionId });
    await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation);
    logger.info('Logs written to DynamoDB', { connectionId: options.connectionId });
}