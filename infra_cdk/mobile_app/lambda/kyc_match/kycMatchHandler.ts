import { Logger } from '@aws-lambda-powertools/logger';
import { OpenGatewayService, OpenGatewayLog, KycMatchOGApiRequest, KycMatchValidationResult, OpenGatewayApplicationSource } from 'opengatewaylayer'
import { AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { BlockageType, ThrottlingService, ThrottlingApiResponse } from 'throttlinglayer'
import { KMSClient } from '@aws-sdk/client-kms';
import { decrypt, encrypt } from 'mobile_app/services/encryption-functions';
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';
import { safeJsonParse } from 'mobile_app/services/safe-json-parse';
import { KycMatchModel, UserPhoneInfoService } from 'userphoneinfolayer'

const LOGGER_SERVICE_NAME = "KycMatch"
const KMS_KEY_ID = process.env.KMS_KEY_ID!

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

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!,
    process.env.KYC_MATCH_TABLE_NAME!
);

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

interface KycMatchApiRequest {
    transactionId: string,
    name?: string,
    birthdate?: string,
    idDocument?: string,
    email?: string,
    gender?: string,
    country?: string,
    region?: string,
    locality?: string,
    postalCode?: string,
    streetName?: string,
    streetNumber?: string,
    houseNumberExtension?: string,
    address?: string,
    familyNameAtBirth?: string,
    familyName?: string,
    middleNames?: string,
    givenName?: string,
    nameKanaZenkaku?: string,
    nameKanaHankaku?: string,
}

interface KycMatchDataValidationApi {
    content: string,
    match: boolean,
    matchScore: number,
    isApproved: boolean,
    isChecked: boolean,
    isAvailable: boolean,
}

interface KycMatchApiResponse {
    validatedAt: number,
    idDocument?: KycMatchDataValidationApi,
    name?: KycMatchDataValidationApi,
    givenName?: KycMatchDataValidationApi,
    address?: KycMatchDataValidationApi,
    streetName?: KycMatchDataValidationApi,
    streetNumber?: KycMatchDataValidationApi,
    postalCode?: KycMatchDataValidationApi,
    region?: KycMatchDataValidationApi,
    locality?: KycMatchDataValidationApi,
    country?: KycMatchDataValidationApi,
    email?: KycMatchDataValidationApi,
    birthdate?: KycMatchDataValidationApi,
    gender?: KycMatchDataValidationApi,
    houseNumberExtension?: KycMatchDataValidationApi,
    familyName?: KycMatchDataValidationApi,
    nameKanaHankaku?: KycMatchDataValidationApi,
    nameKanaZenkaku?: KycMatchDataValidationApi,
    middleNames?: KycMatchDataValidationApi,
    familyNameAtBirth?: KycMatchDataValidationApi,
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const method = event.httpMethod;
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

    logger.info('Starting the KYC Match handler...')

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
        logger.info('Fetching existing KYC Match data')
        const kycMatchModel = await userPhoneInfoService.getKycMatchModel(userId)
        if (!kycMatchModel) {
            logger.error('KYC Match data not found')
            return {
                statusCode: 404,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'KYC match data not found' })
            }
        } else {
            logger.info('Responding back the KYC Match data')
            const kycMatchApiResponse: KycMatchApiResponse = kycMatchModelToKycMatchApiResponse(kycMatchModel)
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify(kycMatchApiResponse)
            }
        }
    } else if (method === 'POST') {
        logger.info('Starting the KYC Match data validation')

        let kycMatchApiRequest: KycMatchApiRequest;
        try {
            kycMatchApiRequest = safeJsonParse<KycMatchApiRequest>(event.body, 'request body');
        } catch {
            return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ message: 'Invalid request body' }) };
        }

        logger.info('Fetching the authorization code transaction', { transactionId: kycMatchApiRequest.transactionId })
        const authorizationCodeTransaction = await authorizationCodeService.getTransaction(kycMatchApiRequest.transactionId)

        // Ownership check FIRST, before any branch that deletes the transaction. The
        // transaction phone comes solely from the (anonymously creatable) transaction,
        // so we must confirm it belongs to the authenticated caller before touching it.
        // A missing transaction and a foreign transaction return the same generic 403,
        // with no deletion, to avoid both the cross-user deletion and a transaction oracle.
        const authenticatedUserInfo = await userPhoneInfoService.getAuthenticatedUserInfo(userPoolId, userId);
        if (
            !authorizationCodeTransaction ||
            !authenticatedUserInfo.phone_number ||
            authenticatedUserInfo.phone_number != authorizationCodeTransaction.phoneNumber
        ) {
            logger.error('Transaction does not belong to the authenticated user, or does not exist', { transactionId: kycMatchApiRequest.transactionId })
            return {
                statusCode: 403,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Forbidden' })
            }
        }

        // From here on the transaction is confirmed to belong to the caller, so the
        // branches below may safely delete it.
        if (!authorizationCodeTransaction.authorizationCode) {
            logger.error('Authorization code not found', { transactionId: kycMatchApiRequest.transactionId })
            await authorizationCodeService.deleteTransaction(kycMatchApiRequest.transactionId)
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Authorization code not found' })
            }
        }

        const transactionId = authorizationCodeTransaction.id

        if (authorizationCodeTransaction.flowType != 'KYC_MATCH') {
            logger.error('Wrong flow type', { transactionId })
            await authorizationCodeService.deleteTransaction(transactionId)
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Not authorized' })
            }
        }

        const phoneNumberVerificationResult = await openGatewayService.numberVerificationFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, "KYC_MATCH", transactionId, authorizationCodeTransaction.authorizationCode, authorizationCodeTransaction.phoneNumber, authorizationCodeTransaction.mobileCarrier)
        if (!phoneNumberVerificationResult.isVerified) {
            await authorizationCodeService.deleteTransaction(kycMatchApiRequest.transactionId)
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({ message: 'Not authorized' })
            }
        }

        const kycMatchOGApiRequest: KycMatchOGApiRequest = kycMatchApiRequestToKycMatchOGApiRequest(authorizationCodeTransaction.phoneNumber, kycMatchApiRequest)

        logger.info('Starting the KYC Match data validation flow')
        const kycMatchValidationResult = await openGatewayService.kycMatchCibaFlow(authorizationCodeTransaction.deviceType as OpenGatewayApplicationSource, "KYC_MATCH", kycMatchOGApiRequest, authorizationCodeTransaction.mobileCarrier)

        logger.info('Persisting the KYC Match data validation')

        const kycMatchModel: KycMatchModel = {
            id: userId,
            validatedAt: Date.now(),
            address: kycMatchValidationResult.address,
            birthdate: kycMatchValidationResult.birthdate,
            country: kycMatchValidationResult.country,
            email: kycMatchValidationResult.email,
            familyName: kycMatchValidationResult.familyName,
            familyNameAtBirth: kycMatchValidationResult.familyNameAtBirth,
            gender: kycMatchValidationResult.gender,
            houseNumberExtension: kycMatchValidationResult.houseNumberExtension,
            idDocument: kycMatchValidationResult.idDocument,
            locality: kycMatchValidationResult.locality,
            middleNames: kycMatchValidationResult.middleNames,
            name: kycMatchValidationResult.name,
            givenName: kycMatchValidationResult.givenName,
            nameKanaHankaku: kycMatchValidationResult.nameKanaHankaku,
            nameKanaZenkaku: kycMatchValidationResult.nameKanaZenkaku,
            postalCode: kycMatchValidationResult.postalCode,
            region: kycMatchValidationResult.region,
            streetName: kycMatchValidationResult.streetName,
            streetNumber: kycMatchValidationResult.streetNumber
        }
        await userPhoneInfoService.persistKycMatchModel(kycMatchModel, KMS_KEY_ID)

        logger.info('Publishing the KYC Match data validation')
        const openGatewayOperation = await publishOpenGatewayOperation(authorizationCodeTransaction.phoneNumber, authorizationCodeTransaction.mobileCarrier, kycMatchApiRequest.transactionId, kycMatchValidationResult);
        logger.info('Open Gateway operation published to SQS')

        logger.info('Writing logs to DynamoDB')
        await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation)
        logger.info('Logs written to DynamoDB')

        const kycMatchApiResponse: KycMatchApiResponse = kycMatchValidationResultToKycMatchApiResponse(kycMatchValidationResult)
        logger.info('KYC Match data validation finished')

        await authorizationCodeService.deleteTransaction(kycMatchApiRequest.transactionId)
        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify(kycMatchApiResponse)
        }
    } else {
        return {
            statusCode: 405,
            headers: corsHeaders,
            body: JSON.stringify({ message: 'Method not allowed' })
        };
    }
}

const publishOpenGatewayOperation = async (phoneNumber: string, mobileCarrier: string, transactionId: string, kycMatchValidationResult: KycMatchValidationResult) => {
    const openGatewayLogs: Partial<OpenGatewayLog>[] = [
        {
            type: 'KYC_MATCH',
            timestamp: Date.now(),
            data: {
                isIdDocumentValid: kycMatchValidationResult.idDocument !== undefined ? kycMatchValidationResult.idDocument.isApproved : false,
                nameMatchScore: kycMatchValidationResult.name !== undefined ? kycMatchValidationResult.name.matchScore : 0
            }
        },
    ]

    return await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: phoneNumber,
        mobileCarrier: mobileCarrier,
        transactionId: transactionId,
        operationType: 'KYC_MATCH',
        status: determineStatus(kycMatchValidationResult),
        openGatewayLogs: openGatewayLogs
    })
}

const determineStatus = (validationResults: KycMatchValidationResult): 'SUCCEED' | 'RESTRICTED' | 'FAILED' => {
    const results = Object.values(validationResults).filter(v => v && typeof v === 'object' && 'isApproved' in v);

    if (results.length === 0) {return 'FAILED';}

    const allApproved = results.every(r => r.isApproved);
    const someApproved = results.some(r => r.isApproved);

    if (allApproved) {return 'SUCCEED';}
    if (someApproved) {return 'RESTRICTED';}

    return 'FAILED';
}

const kycMatchModelToKycMatchApiResponse = (kycMatchModel: KycMatchModel): KycMatchApiResponse => {
    return {
        validatedAt: kycMatchModel.validatedAt,
        address: kycMatchModel.address,
        birthdate: kycMatchModel.birthdate,
        country: kycMatchModel.country,
        email: kycMatchModel.email,
        familyName: kycMatchModel.familyName,
        familyNameAtBirth: kycMatchModel.familyNameAtBirth,
        gender: kycMatchModel.gender,
        houseNumberExtension: kycMatchModel.houseNumberExtension,
        idDocument: kycMatchModel.idDocument,
        locality: kycMatchModel.locality,
        middleNames: kycMatchModel.middleNames,
        name: kycMatchModel.name,
        givenName: kycMatchModel.givenName,
        nameKanaHankaku: kycMatchModel.nameKanaHankaku,
        nameKanaZenkaku: kycMatchModel.nameKanaZenkaku,
        postalCode: kycMatchModel.postalCode,
        region: kycMatchModel.region,
        streetName: kycMatchModel.streetName,
        streetNumber: kycMatchModel.streetNumber
    }
}

const kycMatchValidationResultToKycMatchApiResponse = (kycMatchValidationResult: KycMatchValidationResult): KycMatchApiResponse => {
    return {
        validatedAt: kycMatchValidationResult.validatedAt,
        address: kycMatchValidationResult.address,
        birthdate: kycMatchValidationResult.birthdate,
        country: kycMatchValidationResult.country,
        email: kycMatchValidationResult.email,
        familyName: kycMatchValidationResult.familyName,
        familyNameAtBirth: kycMatchValidationResult.familyNameAtBirth,
        gender: kycMatchValidationResult.gender,
        houseNumberExtension: kycMatchValidationResult.houseNumberExtension,
        idDocument: kycMatchValidationResult.idDocument,
        locality: kycMatchValidationResult.locality,
        middleNames: kycMatchValidationResult.middleNames,
        name: kycMatchValidationResult.name,
        givenName: kycMatchValidationResult.givenName,
        nameKanaHankaku: kycMatchValidationResult.nameKanaHankaku,
        nameKanaZenkaku: kycMatchValidationResult.nameKanaZenkaku,
        postalCode: kycMatchValidationResult.postalCode,
        region: kycMatchValidationResult.region,
        streetName: kycMatchValidationResult.streetName,
        streetNumber: kycMatchValidationResult.streetNumber
    };
}

const kycMatchApiRequestToKycMatchOGApiRequest = (phoneNumber: string, kycMatchApiRequest: KycMatchApiRequest): KycMatchOGApiRequest => {
    return {
        phoneNumber: phoneNumber,
        name: kycMatchApiRequest.name,
        birthdate: kycMatchApiRequest.birthdate,
        idDocument: kycMatchApiRequest.idDocument,
        email: kycMatchApiRequest.email,
        gender: kycMatchApiRequest.gender,
        country: kycMatchApiRequest.country,
        region: kycMatchApiRequest.region,
        locality: kycMatchApiRequest.locality,
        postalCode: kycMatchApiRequest.postalCode,
        streetName: kycMatchApiRequest.streetName,
        streetNumber: kycMatchApiRequest.streetNumber,
        houseNumberExtension: kycMatchApiRequest.houseNumberExtension,
        address: kycMatchApiRequest.address,
        familyNameAtBirth: kycMatchApiRequest.familyNameAtBirth,
        familyName: kycMatchApiRequest.familyName,
        middleNames: kycMatchApiRequest.middleNames,
        givenName: kycMatchApiRequest.givenName,
        nameKanaZenkaku: kycMatchApiRequest.nameKanaZenkaku,
        nameKanaHankaku: kycMatchApiRequest.nameKanaHankaku
    };
}
