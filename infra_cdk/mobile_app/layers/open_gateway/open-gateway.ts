import { HttpRequest } from '@smithy/protocol-http';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import { Logger } from '@aws-lambda-powertools/logger';
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import https from 'https';
import AWSXRay from 'aws-xray-sdk-core';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { FirehoseClient, PutRecordCommand } from "@aws-sdk/client-firehose";
import { CloudWatchClient, MetricDatum, MetricDatum$, PutMetricDataCommand } from "@aws-sdk/client-cloudwatch";

//Open Gateway API models
interface TokenResponse {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
    token_type: string;
    id_token?: string;
    scope: string;
    purpose?: string;
}

interface Sms2faSendCodeApiRequest {
    phoneNumber: string;
    message: string;
}

interface Sms2faSendCodeResponse {
    isValid: boolean;
    authenticationId: string;
    timestamp: number;
    error?: string;
    message?: string;
}

interface Sms2faValidateCodeResponse {
    isValid: boolean;
    timestamp: number;
    error?: string;
    message?: string;
}

interface Sms2faSendCodeApiResponse {
    authenticationId: string;
}

interface Sms2faValidateCodeApiRequest {
    authenticationId: string;
    code: string;
}

interface MostFrequentLocationCoordinatesResquest {
    latitude: number;
    type: string;
    longitude: number;
}

interface MostFrequentLocationPostalCodeResquest {
    postalCode: string;
    type: string;
}

interface MostFrequentLocationDeviceResquest {
    phoneNumber: string;
}

interface MostFrequentLocationWithPostalCodeApiResquest {
    geoReference: MostFrequentLocationPostalCodeResquest;
    device: MostFrequentLocationDeviceResquest;
}

interface MostFrequentLocationWithCoordinatesApiResquest {
    geoReference: MostFrequentLocationCoordinatesResquest;
    device: MostFrequentLocationDeviceResquest;
}

interface MostFrequentLocationApiResponse {
    score: number;
}

export interface MostFrequentLocationResponse {
    isValid: boolean;
    score: number;
    timestamp: number;
    error?: string;
    message?: string;
}

interface TenureApiRequest {
    tenureDate: string;
}

interface TenureApiResponse {
    tenureDateCheck: boolean;
    contractType: string;
}

interface TenureResponse {
    isValid: boolean;
    contractType: string;
    timestamp: number;
    error?: string;
    message?: string;
}

interface DeviceNumberVerificationApiRequest {
    phoneNumber: string;
}

interface DeviceNumberVerificationApiResponse {
    devicePhoneNumberVerified: boolean;
}

export interface DeviceNumberVerificationResponse {
    isVerified: boolean;
    timestamp: number;
    error?: string;
    message?: string;
}

interface SimSwapRetrieveApiRequest {
    phoneNumber: string;
}

interface SimSwapCheckApiRequest {
    phoneNumber: string;
    maxAge: number;
}

// A documentação da Telefónica diverge com a coleção do Postman enviada por eles.
// Na coleção, o request body e response body está diferente
interface DeviceRoamingStatus {
    msisdn: string;
}

interface DeviceRoamingStatusRetrieveApiRequest {
    ueId: DeviceRoamingStatus;
    uePort: number;
    eventType: string;
}

interface DeviceRoamingStatusRetrieveApiResponse {
    ueId: DeviceRoamingStatus;
    uePort: number;
    eventType: string;
    eventStatus: string;
    //roaming: boolean;
    //countryCode: number;
    //countryName: string[];
}

export interface DeviceRoamingStatusRetrieveResponse {
    isValid: boolean;
    ueId: DeviceRoamingStatus;
    uePort: number;
    eventType: string;
    eventStatus: string;
    //roaming: boolean;
    //countryCode: number;
    timestamp: number;
    error?: string;
    message?: string;
}

interface AgeVerificationRetrieveApiRequest {
    includeContentLock: boolean;
    includeParentalControl: boolean;
    ageThreshold: number;
}

interface AgeVerificationRetrieveApiResponse {
    ageCheck: string;
}

export interface AgeVerificationRetrieveResponse {
    isValid: boolean;
    ageCheck: boolean;
    timestamp: number;
    error?: string;
    message?: string;
}

interface TelcoIndexRetrieveApiRequest {
    idDocument: string;
}

interface TelcoIndexRetrieveApiResponse {
    scoringType?: string;
    scoringValue?: number;
    status?: number;
    code?: string;
    message?: string;
}

export interface TelcoIndexRetrieveResponse {
    isValid: boolean;
    scoringType: string;
    scoringValue: number;
    error?: string;
    message?: string;
    timestamp: number;
}

interface ScamSignalRetrieveApiRequest {
    phoneNumber: string;
}

interface ScamSignalRetrieveApiResponse {
    callInProgress: boolean;
    callDirection?: string;
    callDuration?: string;
    callStartTime?: string;
}

export interface ScamSignalRetrieveResponse {
    isValid: boolean;
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
    error?: string;
    message?: string;
    timestamp: number;
}

interface SimSwapRetrieveApiResponse {
    phoneNumber: string
    latestSimChange?: string
}

interface SimSwapCheckApiResponse {
    swapped: boolean
}

export interface SimSwapRetrieveResponse {
    latestSimSwapChange?: number
    timestamp: number;
    error?: string;
    message?: string;
}

export interface SimSwapCheckResponse {
    swapped: boolean
    timestamp: number;
    error?: string;
    message?: string;
}

interface DeviceSwapRetrieveApiRequest {
    phoneNumber: string
}

interface DeviceSwapCheckApiRequest {
    phoneNumber: string
    maxAge: number;
}

interface DeviceSwapRetrieveApiResponse {
    phoneNumber: string
    latestDeviceChange?: string
}

interface DeviceSwapApiNotSupportedResponse {
    status?: string
    code?: string
    message?: string
}

interface DeviceSwapCheckApiResponse {
    swapped: boolean
}

export interface DeviceSwapRetrieveResponse {
    latestDeviceChange?: number
    timestamp: number;
    error?: string;
    message?: string;
}

export interface DeviceSwapCheckResponse {
    swapped: boolean
    timestamp: number;
    error?: string;
    message?: string;
}

interface ueId {
    msisdn: string;
}

interface DeviceLocationVerificationApiResquest {
    area: {
        areaType: string;
        center: {
            latitude: number;
            longitude: number;
        };
        radius: number;
    };
    maxAge: number;
    device: {
        phoneNumber: string;
    };
}

interface DeviceLocationVerificationAuthApiResponse {
    authRequestId?: string
    accessToken?: string
    status: DeviceLocationVerificationStatus
}

interface DeviceLocationVerificationApiResponse {
    verificationResult: string;
    lastLocationTime?: string
}

export enum DeviceLocationVerificationStatus {
    NOT_SUPPORTED = 1,
    SUPPORTED = 2,
    NOT_AUTHORIZED_BY_USER = 3,
    AUTHORIZED_BY_USER = 4,
    UNKNOWN = 5
}

export interface DeviceLocationVerificationResponse {
    isValid: boolean;
    verificationResult: boolean;
    status: DeviceLocationVerificationStatus;
    lastLocationTime?: number;
    timestamp: number;
    error?: string;
    message?: string;
}

export interface KycMatchOGApiRequest {
    phoneNumber: string
    name?: string,
    givenName?: string,
    birthdate?: string,
    idDocument?: string,
    email?: string,
    gender?: string,
    country?: string,
    region?: string, //state
    locality?: string, //city
    postalCode?: string,
    streetName?: string,
    streetNumber?: string,
    houseNumberExtension?: string, //complement
    address?: string,
    familyNameAtBirth?: string,
    familyName?: string,
    middleNames?: string,
    nameKanaZenkaku?: string,
    nameKanaHankaku?: string,
}

enum KycMatchTypeApiResponse {
    TRUE = "true",
    FALSE = "false",
    NOT_AVAILABLE = "not_available"
}

interface KycMatchOGApiResponse {
    idDocumentMatch?: KycMatchTypeApiResponse,
    nameMatch?: KycMatchTypeApiResponse,
    nameMatchScore?: number,
    givenNameMatch?: KycMatchTypeApiResponse,
    givenNameMatchScore?: number,
    familyNameMatch?: KycMatchTypeApiResponse,
    familyNameMatchScore?: number,
    nameKanaHankakuMatch?: KycMatchTypeApiResponse,
    nameKanaHankakuMatchScore?: number,
    nameKanaZenkakuMatch?: KycMatchTypeApiResponse,
    nameKanaZenkakuMatchScore?: number,
    middleNamesMatch?: KycMatchTypeApiResponse,
    middleNamesScore?: number,
    familyNameAtBirthMatch?: KycMatchTypeApiResponse,
    familyNameAtBirthMatchScore?: number,
    addressMatch?: KycMatchTypeApiResponse,
    addressMatchScore?: number,
    streetNameMatch?: KycMatchTypeApiResponse,
    streetNameMatchScore?: number,
    streetNumberMatch?: KycMatchTypeApiResponse,
    streetNumberMatchScore?: number,
    postalCodeMatch?: KycMatchTypeApiResponse,
    regionMatch?: KycMatchTypeApiResponse,
    regionMatchScore?: number,
    localityMatch?: KycMatchTypeApiResponse,
    localityMatchScore?: number,
    countryMatch?: KycMatchTypeApiResponse,
    emailMatch?: KycMatchTypeApiResponse,
    emailMatchScore?: number,
    birthdateMatch?: KycMatchTypeApiResponse,
    genderMatch?: KycMatchTypeApiResponse,
    houseNumberExtensionMatch?: KycMatchTypeApiResponse,
}

export interface KycMatchDataValidation {
    content: string,
    match: boolean,
    matchScore: number,
    isApproved: boolean, //If the score is above of the value defined to the field
    isChecked: boolean, //If the data was verified agains the Open Gateway
    isAvailable: boolean, //If the data is available at the Open Gateway database
}

export interface KycMatchValidationResult {
    validatedAt: number,
    idDocument?: KycMatchDataValidation,
    name?: KycMatchDataValidation,
    givenName?: KycMatchDataValidation,
    address?: KycMatchDataValidation,
    streetName?: KycMatchDataValidation,
    streetNumber?: KycMatchDataValidation,
    postalCode?: KycMatchDataValidation,
    region?: KycMatchDataValidation,
    locality?: KycMatchDataValidation,
    country?: KycMatchDataValidation,
    email?: KycMatchDataValidation,
    birthdate?: KycMatchDataValidation,
    gender?: KycMatchDataValidation,
    houseNumberExtension?: KycMatchDataValidation,
    familyName?: KycMatchDataValidation,
    nameKanaHankaku?: KycMatchDataValidation,
    nameKanaZenkaku?: KycMatchDataValidation,
    middleNames?: KycMatchDataValidation,
    familyNameAtBirth?: KycMatchDataValidation,
}

interface CibaAuthRequestIdResponse {
    auth_req_id: string,
    expires_in: number,
    interval: number
}

export const ONE_HOUR_MS = 60 * 60 * 1000;

export type OpenGatewayApplicationSource = "WEB" | "ANDROID" | "IOS"

export type OpenGatewayOperationType = 'SIGNIN' | 'SIGNUP' | 'SIGNIN_CD' | 'SIGNUP_CD' | 'PHONE_NUMBER_VERIFICATION' | 'PHONE_NUMBER_ASSOCIATION' | 'KYC_MATCH' | 'DEMO1' | 'PIX_TRANSFER' | 'DEVICE_LOCATION_VERIFICATION' | 'RIDE_SHARING' | 'OTHER';

export type OpenGatewayOperationStatus = 'SUCCEED' | 'RESTRICTED' | 'FAILED';

export type OpenGatewayLogType = 'SIM_SWAP' | 'SIM_SWAP_CHECK' | 'NUMBER_VERIFICATION' | 'KYC_MATCH' | 'DEVICE_ROAMING_STATUS' | 'SMS_2FA' | 'TENURE' | 'DEVICE_SWAP' | 'DEVICE_SWAP_CHECK' |
    'SCAM_SIGNAL' | 'AGE_VERIFICATION' | 'MOST_FREQUENT_LOCATION' | 'TELCO_INDEX' | 'DEVICE_CONNECTIVITY_STATUS' | 'DEVICE_LOCATION_CHECK' | 'SMS_2FA_SEND' | 'SMS_2FA_VALIDATE' |
    'VALIDATE_RECIPIENT_DATA' |  'SCAM_SIGNAL_RECIPIENT' | 'DEVICE_ROAMING_STATUS_RECIPIENT' | 'SIM_SWAP_RECIPIENT' | 'DEVICE_SWAP_RECIPIENT' | 'DEVICE_SWAP_CHECK_RECIPIENT' | 'SIM_SWAP_CHECK_RECIPIENT' | 'OTHER';

const MOBILE_CARRIER_VIVO = 'VIVO S.A.'
const MOBILE_CARRIER_CLARO = 'CLARO S.A.'
const MOBILE_CARRIER_TIM = 'TIM CELULAR S.A.'

const flowsByCarriers = new Map<string, OpenGatewayOperationType[]>();
flowsByCarriers.set(MOBILE_CARRIER_VIVO, ['SIGNIN', 'SIGNUP', 'SIGNIN_CD', 'SIGNUP_CD', 'PHONE_NUMBER_VERIFICATION', 'PHONE_NUMBER_ASSOCIATION', 'KYC_MATCH', 'DEMO1', 'PIX_TRANSFER', 'RIDE_SHARING']);
flowsByCarriers.set(MOBILE_CARRIER_CLARO, ['SIGNIN', 'SIGNUP', 'SIGNIN_CD', 'SIGNUP_CD', 'PHONE_NUMBER_VERIFICATION', 'PHONE_NUMBER_ASSOCIATION', 'KYC_MATCH', 'DEMO1', 'PIX_TRANSFER', 'RIDE_SHARING']);
flowsByCarriers.set(MOBILE_CARRIER_TIM, ['SIGNIN', 'SIGNUP', 'SIGNIN_CD', 'SIGNUP_CD', 'PHONE_NUMBER_VERIFICATION', 'PHONE_NUMBER_ASSOCIATION', 'KYC_MATCH', 'DEMO1', 'PIX_TRANSFER', 'RIDE_SHARING']);

const operationsByCarriers = new Map<string, OpenGatewayLogType[]>();
operationsByCarriers.set(MOBILE_CARRIER_VIVO, ['SIM_SWAP', 'SIM_SWAP_CHECK', 'DEVICE_SWAP', 'DEVICE_SWAP_CHECK', 'NUMBER_VERIFICATION', 'KYC_MATCH', 'SMS_2FA', 'SCAM_SIGNAL', 'MOST_FREQUENT_LOCATION', 'TELCO_INDEX', 'DEVICE_ROAMING_STATUS', 'DEVICE_LOCATION_CHECK']);
operationsByCarriers.set(MOBILE_CARRIER_CLARO, ['SIM_SWAP', 'SIM_SWAP_CHECK', 'NUMBER_VERIFICATION', 'KYC_MATCH']);
operationsByCarriers.set(MOBILE_CARRIER_TIM, ['SIM_SWAP', 'SIM_SWAP_CHECK', 'NUMBER_VERIFICATION', 'KYC_MATCH']);

const allowedOperationsInProd: OpenGatewayLogType[] = ['SIM_SWAP', 'SIM_SWAP_CHECK', 'NUMBER_VERIFICATION', 'KYC_MATCH', 'SMS_2FA', 'SCAM_SIGNAL', 'MOST_FREQUENT_LOCATION', 'TELCO_INDEX']

export type OpenGatewayAvailability = 'SANDBOX' | 'PRODUCTION' | 'NONE'

//Open Gateway Log models
export interface OpenGatewayNumberVerificationData {
    isValid: boolean;
}

export interface OpenGatewaySimSwapData {
    latestChange?: number;
}

export interface OpenGatewaySimSwapCheckData {
    swapped: boolean
}

export interface OpenGatewayDeviceSwapData {
    latestChange?: number;
}

export interface OpenGatewayDeviceSwapCheckData {
    swapped: boolean
}

export interface OpenGatewayKycMatchData {
    isIdDocumentValid: boolean,
    nameMatchScore: number,
}

export interface OpenGatewayMostFrequentLocationData {
    isValid: boolean;
    score: number;
}

export interface OpenGatewayDeviceLocationVerificationData {
    verificationResult: boolean;
    lastLocationTime?: number;
}

export interface OpenGatewaySms2faData {
    isValid: boolean;
    authenticationId: string;
}

export interface OpenGatewayTenureData {
    isValid: boolean;
    contractType: string;
}

export interface OpenGatewayDeviceRoamingStatusData {
    isValid: boolean;
    ueId: { msisdn: string };
    uePort: number;
    eventType: string;
    eventStatus: string;
    timestamp: number;
    error?: string;
    message?: string;
}

export interface OpenGatewayAgeVerificationData {
    isValid: boolean;
    ageCheck: boolean;
    timestamp: number;
}

export interface OpenGatewayScamSignalData {
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
}

export interface OpenGatewayTelcoIndexData {
    scoringValue: number;
}

export interface OpenGatewayLog {
    type: OpenGatewayLogType;
    timestamp: number;
    cost: number;
    data: OpenGatewayNumberVerificationData | OpenGatewaySimSwapData | OpenGatewaySimSwapCheckData |
    OpenGatewayDeviceSwapData | OpenGatewayDeviceSwapCheckData | OpenGatewayKycMatchData |
    OpenGatewayMostFrequentLocationData | OpenGatewaySms2faData | OpenGatewayTenureData | OpenGatewayDeviceRoamingStatusData |
    OpenGatewayAgeVerificationData | OpenGatewayScamSignalData | OpenGatewayTelcoIndexData | OpenGatewayDeviceLocationVerificationData;
}

export interface OpenGatewayOperation {
    phoneNumber: string;
    mobileCarrier: string;
    createdAt: number;
    transactionId: string;
    operationType: OpenGatewayOperationType;
    status: OpenGatewayOperationStatus;
    totalCost: number;
    openGatewayLogs: Partial<OpenGatewayLog>[];
}

const OPEN_GATEWAY_ANALYTICS_DELIVERY_STREAM_NAME = "open-gateway-analytics-delivery"

interface OpenGatewayAnalyticEvent {
    type: string;
    flow: string;
    device: string;
    carrier: string;
    cost: number;
    timestamp: string;
}

interface OpenGatewayConfig {
    baseUrl: string
    apiUrl: string
    clientId: string
    clientSecret: string
    mobileCarrier: string
}

export class OpenGatewayService {
    private httpRequest: (url: string, options: any) => Promise<any>;
    private logger: Logger;
    private OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI: string;
    private OPEN_GATEWAY_VIVO_BASE_URL: string;
    private OPEN_GATEWAY_VIVO_CLIENT_ID: string;
    private OPEN_GATEWAY_VIVO_CLIENT_SECRET: string;
    private OPEN_GATEWAY_LOGS_QUEUE_URL: string;
    private MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME: string;
    private sqsClient: SQSClient;
    private dynamoClient: DynamoDBDocumentClient;
    private firehoseClient: FirehoseClient;
    private cloudwatchClient: CloudWatchClient;

    //It's OK to create clients, such as AWS SDK or HTTP clients, inside the layers, since the layer instance is created outside the Lambda handler.
    private constructor(
        loggerServiceName: string,
        httpRequest: (url: string, options: any) => Promise<any>,
        openGatewayAuthorizationRedirectUri: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayLogsQueueUrl: string,
        mobileOpenGatewayOperationsTableName: string,
    ) {
        this.httpRequest = httpRequest;
        this.logger = new Logger({
            serviceName: loggerServiceName
        });
        this.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI = openGatewayAuthorizationRedirectUri;
        this.OPEN_GATEWAY_VIVO_BASE_URL = openGatewayVivoBaseUrl;
        this.OPEN_GATEWAY_VIVO_CLIENT_ID = openGatewayVivoClientId;
        this.OPEN_GATEWAY_VIVO_CLIENT_SECRET = openGatewayVivoClientSecret;
        this.OPEN_GATEWAY_LOGS_QUEUE_URL = openGatewayLogsQueueUrl;
        this.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME = mobileOpenGatewayOperationsTableName;
        this.sqsClient = new SQSClient({ region: process.env.AWS_REGION });

        this.dynamoClient = DynamoDBDocumentClient.from(
            new DynamoDBClient({ region: process.env.AWS_REGION }),
            { marshallOptions: { removeUndefinedValues: true } }
        );
        this.firehoseClient = new FirehoseClient({ region: process.env.AWS_REGION });
        this.cloudwatchClient = new CloudWatchClient({ region: process.env.AWS_REGION });
    }

    static create(
        loggerServiceName: string,
        openGatewayAuthorizationRedirectUri: string,
        openGatewayVivoBaseUrl: string,
        openGatewayVivoClientId: string,
        openGatewayVivoClientSecret: string,
        openGatewayLogsQueueUrl: string,
        mobileOpenGatewayOperationsTableName: string,
    ): OpenGatewayService {
        const httpHandler = new NodeHttpHandler({
            httpsAgent: new https.Agent({
                keepAlive: true,
                maxSockets: 10,
                timeout: 30000,
            }),
            connectionTimeout: 30000,
            requestTimeout: 30000,
        });

        const streamToString = (stream: any): Promise<string> => {
            return new Promise((resolve, reject) => {
                const chunks: any[] = [];
                stream.on('data', (chunk: any) => chunks.push(chunk));
                stream.on('error', reject);
                stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
            });
        };

        const httpRequest = async (url: string, options: any) => {
            const parsedUrl = new URL(url);

            const bodyPayload = typeof options.body === 'string'
                ? Buffer.from(options.body)
                : options.body;

            const request = new HttpRequest({
                protocol: 'https:',
                hostname: parsedUrl.hostname,
                port: 443,
                path: parsedUrl.pathname + parsedUrl.search,
                method: options.method || 'GET',
                headers: {
                    ...options.headers,
                    'Host': parsedUrl.hostname,
                    'content-length': Buffer.byteLength(bodyPayload).toString(),
                },
                body: bodyPayload,
                query: {}
            });

            const response = await httpHandler.handle(request);

            return {
                status: response.response.statusCode,
                json: async () => JSON.parse(await streamToString(response.response.body))
            };
        };

        return new OpenGatewayService(loggerServiceName, httpRequest, openGatewayAuthorizationRedirectUri, openGatewayVivoBaseUrl, openGatewayVivoClientId, openGatewayVivoClientSecret, openGatewayLogsQueueUrl, mobileOpenGatewayOperationsTableName)
    }

    async kycMatchAuthorizationCodeFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, kycMatchOGApiRequest: KycMatchOGApiRequest, mobileCarrier: string, transactionId: string, authorizationCode: string): Promise<KycMatchValidationResult> {
        this.logger.info('Starting KYC Match with Authorization Code flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: kycMatchOGApiRequest.phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'KYC_MATCH'
        })

        this.logger.info('Requesting access token', { transactionId });
        const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCode, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        this.logger.info('Executing KYC Match', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'KYC_MATCH',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        const kycMatchResponse = await this.executeKycMatch(accessToken, kycMatchOGApiRequest, openGatewayConfig)

        const kycMatchValidationResult: KycMatchValidationResult = this.createKycMatchValidationResult(kycMatchOGApiRequest, kycMatchResponse);

        return kycMatchValidationResult
    }

    async kycMatchCibaFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, kycMatchOGApiRequest: KycMatchOGApiRequest, mobileCarrier: string): Promise<KycMatchValidationResult> {
        this.logger.info('Starting KYC Match with CIBA flow');

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: kycMatchOGApiRequest.phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'KYC_MATCH'
        })

        this.logger.info('Requesting CIBA authorization request ID');
        const authRequestId = await this.getCibaAuthRequestId(kycMatchOGApiRequest.phoneNumber, "dpv:FraudPreventionAndDetection#kyc-match", openGatewayConfig);
        this.logger.info('CIBA authorization request ID received');

        this.logger.info('Requesting CIBA access token');
        const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
        this.logger.info('Access token received');

        await this.trackOpenGatewayAnalyticEvent({
            type: 'KYC_MATCH',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        this.logger.info('Executing KYC Match');
        const kycMatchResponse = await this.executeKycMatch(accessToken, kycMatchOGApiRequest, openGatewayConfig)

        const kycMatchValidationResult: KycMatchValidationResult = this.createKycMatchValidationResult(kycMatchOGApiRequest, kycMatchResponse);

        return kycMatchValidationResult
    }

    async numberVerificationFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, authorizationCode: string, phoneNumber: string, mobileCarrier: string): Promise<DeviceNumberVerificationResponse> {
        const timestamp = Date.now()
        this.logger.info('Number verification flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'NUMBER_VERIFICATION'
        })

        this.logger.info('Requesting access token', { transactionId });

        const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCode, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        this.logger.info('Verifying phone number', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'NUMBER_VERIFICATION',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        if (!(await this.isNumberVerified(accessToken, phoneNumber, openGatewayConfig))) {
            this.logger.error('Phone number is not verified', { transactionId });
            return {
                isVerified: false,
                timestamp: timestamp
            }
        }
        this.logger.info('Phone number verified', { transactionId });
        return {
            isVerified: true,
            timestamp: timestamp
        }
    }

    async retrieveLatestSIMSwapDateFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, phoneNumber: string, mobileCarrier: string): Promise<SimSwapRetrieveResponse> {
        const timestamp = Date.now()
        this.logger.info('Starting latest SIM swap date flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'SIM_SWAP'
        })

        this.logger.info('Requesting CIBA authorization request ID', { transactionId });
        const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#sim-swap", openGatewayConfig);
        this.logger.info('CIBA authorization request ID received', { transactionId });

        this.logger.info('Requesting CIBA access token', { transactionId });
        const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'SIM_SWAP',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        this.logger.info('Retrieving latest SIM swap date', { transactionId });
        const latestSimSwapChange = await this.getLatestSimSwapChange(accessToken, phoneNumber, openGatewayConfig)
        this.logger.info(`Latest SIM swap date retrieved: ${latestSimSwapChange}`, { transactionId });

        return {
            latestSimSwapChange: latestSimSwapChange,
            timestamp: timestamp
        }
    }

    async checkLatestSIMSwapDateFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, phoneNumber: string, mobileCarrier: string, maxAgeInHours: number): Promise<SimSwapCheckResponse> {
        const timestamp = Date.now()
        this.logger.info('Latest SIM swap check flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'SIM_SWAP_CHECK'
        })

        this.logger.info('Requesting CIBA authorization request ID', { transactionId });
        const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#sim-swap", openGatewayConfig);
        this.logger.info('CIBA authorization request ID received', { transactionId });

        this.logger.info('Requesting CIBA access token', { transactionId });
        const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'SIM_SWAP_CHECK',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        this.logger.info('Checking latest SIM swap date', { transactionId });
        let latestSimSwapCheck = true
        if (process.env.OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS?.split(',').includes(phoneNumber)) {
            this.logger.info('Retrieving latest SIM swap date, since it is a sandbox number', { transactionId });
            const latestSimSwapChange = await this.getLatestSimSwapChange(accessToken, phoneNumber, openGatewayConfig)
            latestSimSwapCheck = false
        } else {
            latestSimSwapCheck = await this.checkLatestSimSwapChange(accessToken, phoneNumber, openGatewayConfig, maxAgeInHours)
            this.logger.info(`Latest SIM swap checked: ${latestSimSwapCheck}`, { transactionId });
        }

        return {
            swapped: latestSimSwapCheck,
            timestamp: timestamp
        }
    }

    async retrieveLatestDeviceSwapDateFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, phoneNumber: string, mobileCarrier: string): Promise<DeviceSwapRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting latest device swap date flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'DEVICE_SWAP'
        })

        this.logger.info('Requesting CIBA authorization request ID', { transactionId });
        const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#device-swap", openGatewayConfig);
        this.logger.info('CIBA authorization request ID received', { transactionId });

        this.logger.info('Requesting CIBA access token', { transactionId });
        const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'DEVICE_SWAP',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        this.logger.info('Retrieving latest device swap date', { transactionId });
        const latestDeviceSwap = await this.getLatestDeviceSwapDate(accessToken, phoneNumber, openGatewayConfig)
        this.logger.info(`Latest SIM swap date retrieved: ${latestDeviceSwap}`, { transactionId });

        return {
            latestDeviceChange: latestDeviceSwap,
            timestamp: timestamp
        }
    }

    async checkLatestDeviceSwapDateFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, phoneNumber: string, mobileCarrier: string, maxAgeInHours: number): Promise<DeviceSwapCheckResponse> {
        const timestamp = Date.now();
        this.logger.info('Latest device swap check flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'DEVICE_SWAP_CHECK'
        })

        this.logger.info('Requesting CIBA authorization request ID', { transactionId });
        const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#device-swap", openGatewayConfig);
        this.logger.info('CIBA authorization request ID received', { transactionId });

        this.logger.info('Requesting CIBA access token', { transactionId });
        const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
        this.logger.info('Access token received', { transactionId });

        await this.trackOpenGatewayAnalyticEvent({
            type: 'DEVICE_SWAP_CHECK',
            device: applicationSource,
            flow: operationType,
            carrier: mobileCarrier
        })

        this.logger.info('Checking latest device swap', { transactionId });
        let latestDeviceSwapCheck = true
        if (process.env.OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS?.split(',').includes(phoneNumber)) {
            this.logger.info('Retrieving latest device swap date, since it is a sandbox number', { transactionId });
            const latestDeviceSwap = await this.getLatestDeviceSwapDate(accessToken, phoneNumber, openGatewayConfig)
            latestDeviceSwapCheck = false
        } else {
            latestDeviceSwapCheck = await this.checkLatestDeviceSwapDate(accessToken, phoneNumber, openGatewayConfig, maxAgeInHours)
            this.logger.info(`Latest SIM swap date checked: ${latestDeviceSwapCheck}`, { transactionId });
        }

        return {
            swapped: latestDeviceSwapCheck,
            timestamp: timestamp
        }
    }

    async retrieveTenureFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, phoneNumber: string, tenureDate: string, mobileCarrier: string): Promise<TenureResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Tenure flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'TENURE'
        })

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId });
            const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#kyc-tenure", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'TENURE',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Tenure', { transactionId });
            const kycTenureChange = await this.getTenureCheck(accessToken, tenureDate, openGatewayConfig);
            this.logger.info(`Tenure retrieved: ${kycTenureChange}`, { transactionId });

            if (kycTenureChange && kycTenureChange.tenureDateCheck) {
                this.logger.info('Tenure is valid', { transactionId });
            } else if (kycTenureChange && !kycTenureChange.tenureDateCheck) {
                this.logger.info('Tenure is not valid', { transactionId });
            } else {
                this.logger.error('Error retrieving Tenure', { transactionId });
            }

            return {
                isValid: kycTenureChange.tenureDateCheck,
                contractType: kycTenureChange.contractType,
                timestamp: timestamp
            };
        } catch (error: unknown) {
            this.logger.error('Error in Tenure flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                contractType: 'UNKNOWN',
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Tenure'
            };
        }
    }

    async mostFrequentLocationWIthPostalCodeFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, request: MostFrequentLocationWithPostalCodeApiResquest, mobileCarrier: string, minimumScore: number): Promise<MostFrequentLocationResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Most Frequent Location with Postal Code flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: request.device.phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'MOST_FREQUENT_LOCATION'
        })

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId });
            const authRequestId = await this.getCibaAuthRequestId(request.device.phoneNumber, "dpv:FraudPreventionAndDetection#most-frequent-location-verify", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'MOST_FREQUENT_LOCATION',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Most Frequent Location with Postal Code', { transactionId });
            const response = await this.getMostFrequentLocationWithPostalCode(accessToken, request, openGatewayConfig);
            this.logger.info(`Most Frequent Location with Postal Code retrieved: ${response}`, { transactionId });

            if (response.score < minimumScore) {
                this.logger.info('Most Frequent Location with Postal Code is not valid', { transactionId });

                return {
                    isValid: false,
                    score: response.score,
                    timestamp: timestamp
                };
            }

            this.logger.info('Most Frequent Location with Postal Code is valid', { transactionId });

            return {
                isValid: true,
                score: response.score,
                timestamp: timestamp
            };
        } catch (error: unknown) {
            this.logger.error('Error Most Frequent Location with Postal Code flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                score: 0,
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Most Frequent Location with Postal Code'
            };
        }
    }

    async mostFrequentLocationWithCoordinatesFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, request: MostFrequentLocationWithCoordinatesApiResquest, mobileCarrier: string, minimumScore: number): Promise<MostFrequentLocationResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Most Frequent Location with Coordinates flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: request.device.phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'MOST_FREQUENT_LOCATION'
        })

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId });
            const authRequestId = await this.getCibaAuthRequestId(request.device.phoneNumber, "dpv:FraudPreventionAndDetection#most-frequent-location-verify", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'MOST_FREQUENT_LOCATION',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Most Frequent Location with Coordinates', { transactionId });
            const response = await this.getMostFrequentLocationWithCoordinates(accessToken, request, openGatewayConfig);
            this.logger.info(`Most Frequent Location with Coordinates retrieved: ${response}`, { transactionId });

            if (response.score < minimumScore) {
                this.logger.info('Most Frequent Location with Coordinates is not valid', { transactionId });

                return {
                    isValid: false,
                    score: response.score,
                    timestamp: timestamp
                };
            }

            this.logger.info('Most Frequent Location with Coordinates is valid', { transactionId });

            return {
                isValid: true,
                score: response.score,
                timestamp: timestamp
            };
        } catch (error: unknown) {
            this.logger.error('Error Most Frequent Location with Coordinates flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                score: 0,
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Most Frequent Location with Coordinates'
            };
        }
    }

    async Sms2faSendCodeFlow(transactionId: string, request: Sms2faSendCodeApiRequest, mobileCarrier: string): Promise<Sms2faSendCodeResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting SMS 2FA Send Code flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: request.phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'SMS_2FA'
        })

        try {
            this.logger.info('Requesting access token', { transactionId });
            const accessToken = await this.getAccessTokenAuthorizationCodeToSms2fa(openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            this.logger.info('Retrieving SMS 2FA Send Code', { transactionId });
            const response = await this.getSms2faSendCode(accessToken, request, openGatewayConfig);
            this.logger.info(`SMS 2FA Send Code retrieved: ${response}`, { transactionId });

            if (!response) {
                this.logger.info('SMS 2FA Send Code is not valid', { transactionId });

                return {
                    isValid: false,
                    authenticationId: '0',
                    timestamp: timestamp
                };
            }

            this.logger.info('SMS 2FA Send Code is valid', { transactionId });

            return {
                isValid: true,
                authenticationId: response.authenticationId,
                timestamp: timestamp
            };
        } catch (error: unknown) {
            this.logger.error('Error in SMS 2FA Send Code flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                authenticationId: '0',
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to send SMS 2FA code'
            };
        }
    }

    async Sms2faValidateCodeFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, transactionId: string, request: Sms2faValidateCodeApiRequest, phoneNumber: string, mobileCarrier: string): Promise<Sms2faValidateCodeResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting SMS 2FA Validate Code flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'SMS_2FA'
        })

        try {
            this.logger.info('Requesting access token', { transactionId });
            const accessToken = await this.getAccessTokenAuthorizationCodeToSms2fa(openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            this.logger.info('Retrieving SMS 2FA Validate Code', { transactionId });
            const response = await this.getSms2faValidateCode(accessToken, request, openGatewayConfig);
            this.logger.info(`SMS 2FA Validate Code retrieved: ${response}`, { transactionId });

            if (!response) {
                this.logger.info('SMS 2FA Validate Code is not valid', { transactionId });
            } else {
                this.logger.info('SMS 2FA Validate Code is valid', { transactionId });
            }

            await this.trackOpenGatewayAnalyticEvent({
                type: 'SMS_2FA',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            return {
                isValid: response,
                timestamp: timestamp
            };
        } catch (error: unknown) {
            this.logger.error('Error in SMS 2FA Validate Code flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to validate SMS 2FA code'
            };
        }
    }

    async deviceRoamingStatusAuthorizationCodeFlow(applicationSource: OpenGatewayApplicationSource, operationType: OpenGatewayOperationType, authorizationCodeFlow: string | undefined, phoneNumber: string, mobileCarrier: string): Promise<DeviceRoamingStatusRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Device Status Roaming with Authorization Code flow', { authorizationCodeFlow });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'DEVICE_ROAMING_STATUS'
        });

        if (!authorizationCodeFlow) {
            throw new Error('(deviceRoamingStatusAuthorizationCodeFlow) Authorization code flow is required');
        }

        try {
            const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCodeFlow, openGatewayConfig);
            this.logger.info('Access token received');

            this.logger.info('Executing Device Roaming Status');

            await this.trackOpenGatewayAnalyticEvent({
                type: 'DEVICE_ROAMING_STATUS',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Device Roaming Status');
            const deviceRoamingStatusChange = await this.getDeviceRoamingStatusChange(accessToken, phoneNumber, openGatewayConfig);
            this.logger.info(`Device Roaming Status retrieved: ${deviceRoamingStatusChange}`);

            if (!deviceRoamingStatusChange.ueId) {
                this.logger.error(`Device Roaming Status too recent - Retrieved value: ${deviceRoamingStatusChange}`);
                return {
                    isValid: false,
                    ueId: deviceRoamingStatusChange.ueId,
                    uePort: deviceRoamingStatusChange.uePort,
                    eventType: deviceRoamingStatusChange.eventType,
                    eventStatus: deviceRoamingStatusChange.eventStatus,
                    timestamp: timestamp
                }
            }

            this.logger.info('Device Roaming Status is valid', { transactionId: authorizationCodeFlow });
            return {
                isValid: true,
                ueId: deviceRoamingStatusChange.ueId,
                uePort: deviceRoamingStatusChange.uePort,
                eventType: deviceRoamingStatusChange.eventType,
                eventStatus: deviceRoamingStatusChange.eventStatus,
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in device roaming status flow', { error: (error as Error).message });

            return {
                isValid: false,
                ueId: { msisdn: "" },
                uePort: 0,
                eventType: "",
                eventStatus: "",
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Device Roaming Status'
            };
        }
    }

    async deviceRoamingStatusCibaFlow(options: {
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        transactionId: string,
        phoneNumber: string,
        mobileCarrier: string
    }): Promise<DeviceRoamingStatusRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Device Status Roaming flow', { transactionId: options.transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            type: 'DEVICE_ROAMING_STATUS'
        });

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId: options.transactionId });
            // A documentação da Telefónica diverge com a coleção do Postman enviada por eles. Na coleção, o que funciona é o escopo de connectivity. 
            // o escopo presente na documentação está com erro de escopo inválido na API do Open Gateway.
            //const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection#device-status-roaming-read", openGatewayConfig);
            const authRequestId = await this.getCibaAuthRequestId(options.phoneNumber, "dpv:FraudPreventionAndDetection#device-connectivity-read", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId: options.transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId: options.transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId: options.transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'DEVICE_ROAMING_STATUS',
                device: options.applicationSource,
                flow: options.operationType,
                carrier: options.mobileCarrier
            });

            this.logger.info('Retrieving Device Roaming Status', { transactionId: options.transactionId });
            const deviceRoamingStatusChange = await this.getDeviceRoamingStatusChange(accessToken, options.phoneNumber, openGatewayConfig);
            this.logger.info(`Device Roaming Status retrieved: ${deviceRoamingStatusChange}`, { transactionId: options.transactionId });

            if (!deviceRoamingStatusChange.ueId) {
                this.logger.error(`Device Roaming Status too recent - Retrieved value: ${deviceRoamingStatusChange}`);
                return {
                    isValid: false,
                    ueId: deviceRoamingStatusChange.ueId,
                    uePort: deviceRoamingStatusChange.uePort,
                    eventType: deviceRoamingStatusChange.eventType,
                    eventStatus: deviceRoamingStatusChange.eventStatus,
                    timestamp: timestamp
                }
            }

            this.logger.info('Device Roaming Status is valid');
            return {
                isValid: true,
                ueId: deviceRoamingStatusChange.ueId,
                uePort: deviceRoamingStatusChange.uePort,
                eventType: deviceRoamingStatusChange.eventType,
                eventStatus: deviceRoamingStatusChange.eventStatus,
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in device roaming status flow', { error: (error as Error).message });

            return {
                isValid: false,
                ueId: { msisdn: "" },
                uePort: 0,
                eventType: "",
                eventStatus: "",
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Device Roaming Status'
            };
        }
    }

    async ageVerificationAuthorizationCodeFlow(
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        authorizationCodeFlow: string | undefined,
        phoneNumber: string,
        mobileCarrier: string,
        ageThreshold: number,
        includeContentLock: boolean,
        includeParentalControl: boolean,
    ): Promise<AgeVerificationRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Age Verification with Authorization Code flow', { authorizationCodeFlow });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'AGE_VERIFICATION'
        });

        if (!authorizationCodeFlow) {
            throw new Error('(ageVerificationAuthorizationCodeFlow) Authorization code flow is required');
        }

        try {
            const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCodeFlow, openGatewayConfig);

            await this.trackOpenGatewayAnalyticEvent({
                type: 'AGE_VERIFICATION',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Age Verification ');
            const ageVerificationChange = await this.getAgeVerificationChange(accessToken, phoneNumber, openGatewayConfig, ageThreshold, includeContentLock, includeParentalControl);
            this.logger.info(`Age Verification retrieved: ${ageVerificationChange}`);

            if (ageVerificationChange.ageCheck === 'false') {
                this.logger.error(`Age Verification too recent - Retrieved value: ${ageVerificationChange}`);
                return {
                    isValid: false,
                    ageCheck: false,
                    timestamp: timestamp
                }
            }
            this.logger.info('Latest Age Verification is valid');
            return {
                isValid: true,
                ageCheck: true,
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in age verification flow', { error: (error as Error).message });

            return {
                isValid: false,
                ageCheck: false,
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Age Verification'
            };
        }
    }

    async ageVerificationCibaFlow(
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        transactionId: string,
        phoneNumber: string,
        mobileCarrier: string,
        ageThreshold: number,
        includeContentLock: boolean,
        includeParentalControl: boolean
    ): Promise<AgeVerificationRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Age Verification flow', { transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'AGE_VERIFICATION'
        });

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId });
            const authRequestId = await this.getCibaAuthRequestId(phoneNumber, "dpv:FraudPreventionAndDetection kyc-age-verification:verify", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'AGE_VERIFICATION',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Age Verification ', { transactionId });
            const ageVerificationChange = await this.getAgeVerificationChange(accessToken, phoneNumber, openGatewayConfig, ageThreshold, includeContentLock, includeParentalControl);
            this.logger.info(`Age Verification retrieved: ${ageVerificationChange}`, { transactionId });

            if (ageVerificationChange.ageCheck === 'false') {
                this.logger.error(`Age Verification too recent - Retrieved value: ${ageVerificationChange}`, { transactionId });
                return {
                    isValid: false,
                    ageCheck: false,
                    timestamp: timestamp
                }
            }
            this.logger.info('Latest Age Verification is valid', { transactionId });
            return {
                isValid: true,
                ageCheck: true,
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in age verification flow', { transactionId, error: (error as Error).message });

            return {
                isValid: false,
                ageCheck: false,
                timestamp: timestamp,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Age Verification'
            };
        }
    }

    async telcoIndexFlow(options: {
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        transactionId: string,
        phoneNumber: string,
        idDocument: string,
        mobileCarrier: string
    }): Promise<TelcoIndexRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Telco Index Ciba flow', { transactionId: options.transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            type: 'TELCO_INDEX'
        });

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId: options.transactionId });
            const authRequestId = await this.getCibaAuthRequestId(options.phoneNumber, "dpv:CustomerSolvencyMonitoring#customer-insights", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId: options.transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId: options.transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId: options.transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'TELCO_INDEX',
                device: options.applicationSource,
                flow: options.operationType,
                carrier: options.mobileCarrier
            });

            this.logger.info('Retrieving Telco Index', { transactionId: options.transactionId });
            const telcoIndexResponse = await this.getTelcoIndexChange(accessToken, options.idDocument, openGatewayConfig);
            this.logger.info(`Telco Index retrieved`, { transactionId: options.transactionId });

            if (telcoIndexResponse.message !== null && telcoIndexResponse.message !== undefined) {
                return {
                    isValid: false,
                    scoringType: 'UNKNOWN',
                    scoringValue: 0,
                    error: telcoIndexResponse.code ? telcoIndexResponse.code : 'Error',
                    message: telcoIndexResponse.message,
                    timestamp: timestamp
                };
            }

            this.logger.info('Telco Index is valid', { transactionId: options.transactionId });

            return {
                isValid: true,
                scoringType: telcoIndexResponse.scoringType ? telcoIndexResponse.scoringType : 'UNKNOWN',
                scoringValue: telcoIndexResponse.scoringValue ? telcoIndexResponse.scoringValue : 0,
                timestamp: timestamp
            }

        } catch (error: unknown) {
            this.logger.error('Error in age telco index Ciba flow', { transactionId: options.transactionId, error: (error as Error).message });

            return {
                isValid: false,
                scoringType: 'UNKNOWN',
                scoringValue: 0,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Telco Index',
                timestamp: timestamp
            };
        }
    }

    async telcoIndexAuthorizationCodeFlow(
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        authorizationCodeFlow: string | undefined,
        phoneNumber: string,
        idDocument: string,
        mobileCarrier: string,
    ): Promise<TelcoIndexRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Telco Index with Authorization Code flow', { authorizationCodeFlow });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'TELCO_INDEX'
        });

        if (!authorizationCodeFlow) {
            throw new Error('(telcoIndexAuthorizationCodeFlow) Authorization code flow is required');
        }

        try {
            const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCodeFlow, openGatewayConfig);

            await this.trackOpenGatewayAnalyticEvent({
                type: 'TELCO_INDEX',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Telco Index');
            const telcoIndexResponse = await this.getTelcoIndexChange(accessToken, idDocument, openGatewayConfig);
            this.logger.info(`Telco Index retrieved`);

            if (telcoIndexResponse.message !== null && telcoIndexResponse.message !== undefined) {
                return {
                    isValid: false,
                    scoringType: 'UNKNOWN',
                    scoringValue: 0,
                    error: telcoIndexResponse.code ? telcoIndexResponse.code : 'Error',
                    message: telcoIndexResponse.message,
                    timestamp: timestamp
                };
            }

            this.logger.info('Telco Index is valid');

            return {
                isValid: true,
                scoringType: telcoIndexResponse.scoringType ? telcoIndexResponse.scoringType : 'UNKNOWN',
                scoringValue: telcoIndexResponse.scoringValue ? telcoIndexResponse.scoringValue : 0,
                timestamp: timestamp
            }

        } catch (error: unknown) {
            this.logger.error('Error in Telco Index authorization code flow', { error: (error as Error).message });

            return {
                isValid: false,
                scoringType: 'UNKNOWN',
                scoringValue: 0,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Telco Index',
                timestamp: timestamp
            };
        }
    }

    async scamSignalFlow(options: {
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        transactionId: string,
        phoneNumber: string,
        mobileCarrier: string
    }): Promise<ScamSignalRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Scam Signal flow', { transactionId: options.transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            type: 'SCAM_SIGNAL'
        });

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId: options.transactionId });
            const authRequestId = await this.getCibaAuthRequestId(options.phoneNumber, "dpv:FraudPreventionAndDetection#scam-signal", openGatewayConfig);
            this.logger.info('CIBA authorization request ID received', { transactionId: options.transactionId });

            this.logger.info('Requesting CIBA access token', { transactionId: options.transactionId });
            const accessToken = await this.getAccessTokenCiba(authRequestId, openGatewayConfig);
            this.logger.info('Access token received', { transactionId: options.transactionId });

            await this.trackOpenGatewayAnalyticEvent({
                type: 'SCAM_SIGNAL',
                device: options.applicationSource,
                flow: options.operationType,
                carrier: options.mobileCarrier
            });

            this.logger.info('Retrieving Scam Signal', { transactionId: options.transactionId });
            const scamSignalResponse = await this.getScamSignalChange(accessToken, options.phoneNumber, openGatewayConfig);
            this.logger.info(`Scam Signal retrieved`);

            if (scamSignalResponse.callInProgress === null || scamSignalResponse.callInProgress === undefined) {
                return {
                    isValid: false,
                    callInProgress: false,
                    error: 'Error',
                    timestamp: timestamp
                };
            }

            this.logger.info('Scam Signal is valid', { transactionId: options.transactionId });

            return {
                isValid: true,
                callInProgress: scamSignalResponse.callInProgress,
                ...(scamSignalResponse.callDirection && { inboundCall: scamSignalResponse.callDirection == 'INBOUND' }),
                ...(scamSignalResponse.callDuration && { callDuration: this.parseDurationToSeconds(scamSignalResponse.callDuration) }),
                ...(scamSignalResponse.callStartTime && { callStartTime: new Date(scamSignalResponse.callStartTime).getTime() }),
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in Scam Signal flow', { transactionId: options.transactionId, error: (error as Error).message });

            return {
                isValid: false,
                callInProgress: false,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Scam Signal',
                timestamp: timestamp
            };
        }
    }

    async deviceLocationVerificationCibaFlow(options: {
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        phoneNumber: string,
        transactionId: string,
        mobileCarrier: string,
        latitude: number,
        longitude: number,
    }): Promise<DeviceLocationVerificationResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Device Location Verification flow', { transactionId: options.transactionId });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            type: 'DEVICE_LOCATION_CHECK'
        })

        try {
            this.logger.info('Requesting CIBA authorization request ID', { transactionId: options.transactionId });

            const authRequestIdResult = await this.getCibaAuthRequestIdForDeviceLocation(options.phoneNumber, "dpv:FraudPreventionAndDetection#location-verification", openGatewayConfig);
            if (authRequestIdResult.status !== DeviceLocationVerificationStatus.SUPPORTED) {
                this.logger.info('Device Location Verification is not supported for this user', { transactionId: options.transactionId });
                return {
                    isValid: false,
                    verificationResult: false,
                    status: authRequestIdResult.status,
                    timestamp: timestamp,
                    error: 'Not supported',
                    message: 'Device Location Verification is not supported for this user'
                }
            }

            if (authRequestIdResult.authRequestId) {
                this.logger.info('CIBA authorization request ID received', { transactionId: options.transactionId });

                let authorized = false
                let attempts = 0
                let accessToken: string | null = null
                do {
                    this.logger.info('Requesting CIBA access token', { transactionId: options.transactionId });
                    const accessTokenResult = await this.getAccessTokenCibaForDeviceLocation(authRequestIdResult.authRequestId, openGatewayConfig);
                    if (accessTokenResult.status === DeviceLocationVerificationStatus.AUTHORIZED_BY_USER) {
                        this.logger.info('User has authorized the request', { transactionId: options.transactionId })
                        if (accessTokenResult.accessToken) {
                            authorized = true
                            accessToken = accessTokenResult.accessToken
                        } else {
                            authorized = false
                            this.logger.error('Access token is null', { transactionId: options.transactionId })
                            break
                        }
                    } else {
                        this.logger.info('User has not authorized the request yet.', { transactionId: options.transactionId })
                        attempts++
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    }
                } while (authorized === false && attempts < 20)

                if (authorized && accessToken) {
                    this.logger.info('Access token received', { transactionId: options.transactionId });

                    await this.trackOpenGatewayAnalyticEvent({
                        type: 'DEVICE_LOCATION_CHECK',
                        device: options.applicationSource,
                        flow: options.operationType,
                        carrier: options.mobileCarrier
                    });

                    const request: DeviceLocationVerificationApiResquest = {
                        area: {
                            areaType: "CIRCLE",
                            center: {
                                latitude: options.latitude,
                                longitude: options.longitude,
                            },
                            radius: 50000,
                        },
                        maxAge: 120,
                        device: {
                            phoneNumber: options.phoneNumber
                        }
                    }
                    this.logger.info('Retrieving Device Location Verification', { transactionId: options.transactionId });
                    const response = await this.getDeviceLocationVerification(accessToken, request, openGatewayConfig);
                    this.logger.info(`Device Location Verification retrieved - result: ${response.verificationResult}`, { transactionId: options.transactionId });

                    return {
                        isValid: true,
                        verificationResult: response.verificationResult.toUpperCase() === 'TRUE',
                        lastLocationTime: response.lastLocationTime ? new Date(response.lastLocationTime).getTime() : undefined,
                        status: DeviceLocationVerificationStatus.AUTHORIZED_BY_USER,
                        timestamp: timestamp,
                        error: undefined,
                        message: undefined
                    };
                } else {
                    this.logger.error('User did not authorize the request in time', { transactionId: options.transactionId });
                    return {
                        isValid: false,
                        verificationResult: false,
                        timestamp: timestamp,
                        status: DeviceLocationVerificationStatus.NOT_AUTHORIZED_BY_USER,
                        error: 'Error',
                        message: 'User did not authorize the request in time'
                    };
                }
            } else {
                this.logger.error('Authorization request ID is null for Device Location Verification.', { transactionId: options.transactionId });
                return {
                    isValid: false,
                    verificationResult: false,
                    timestamp: timestamp,
                    status: DeviceLocationVerificationStatus.UNKNOWN,
                    error: 'Error',
                    message: 'Failed to retrieve Device Location Verification'
                };
            }
        } catch (error: unknown) {
            this.logger.error('Error Device Location Verification flow', { transactionId: options.transactionId });

            return {
                isValid: false,
                verificationResult: false,
                timestamp: timestamp,
                status: DeviceLocationVerificationStatus.UNKNOWN,
                error: 'Error',
                message: 'Failed to retrieve Device Location Verification'
            };
        }
    }

    private async getDeviceLocationVerification(accesToken: string, request: DeviceLocationVerificationApiResquest, openGatewayConfig: OpenGatewayConfig): Promise<DeviceLocationVerificationApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/location-verification/v1/verify`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-DeviceLocationVerificationRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to retrieve Device Location Verification change: ${response.status}`, { errorBody });
            throw new Error(`Failed to retrieve Device Location Verification change: ${response.status}`);
        }

        const responseJson = await response.json() as DeviceLocationVerificationApiResponse;

        return responseJson;
    }

    private parseDurationToSeconds(duration: string): number {
        const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!match) {return 0;}

        const hours = parseInt(match[1] || '0');
        const minutes = parseInt(match[2] || '0');
        const seconds = parseInt(match[3] || '0');

        return hours * 3600 + minutes * 60 + seconds;
    }

    async scamSignalAuthorizationCodeFlow(
        applicationSource: OpenGatewayApplicationSource,
        operationType: OpenGatewayOperationType,
        authorizationCodeFlow: string | undefined,
        phoneNumber: string,
        mobileCarrier: string,
    ): Promise<ScamSignalRetrieveResponse> {
        const timestamp = Date.now();
        this.logger.info('Starting Scam Signal with Authorization Code flow', { authorizationCodeFlow });

        const openGatewayConfig = this.getOpenGatewayConfig({
            phoneNumber: phoneNumber,
            mobileCarrier: mobileCarrier,
            type: 'SCAM_SIGNAL'
        });

        if (!authorizationCodeFlow) {
            throw new Error('(scamSignalAuthorizationCodeFlow) Authorization code flow is required');
        }

        try {
            const accessToken = await this.getAccessTokenAuthorizationCode(authorizationCodeFlow, openGatewayConfig);

            await this.trackOpenGatewayAnalyticEvent({
                type: 'SCAM_SIGNAL',
                device: applicationSource,
                flow: operationType,
                carrier: mobileCarrier
            });

            this.logger.info('Retrieving Scam Signal');
            const scamSignalResponse = await this.getScamSignalChange(accessToken, phoneNumber, openGatewayConfig);
            this.logger.info(`Scam Signal retrieved`);

            if (scamSignalResponse.callInProgress === null || scamSignalResponse.callInProgress === undefined) {
                return {
                    isValid: false,
                    callInProgress: false,
                    error: 'Error',
                    timestamp: timestamp
                };
            }

            this.logger.info('Scam Signal is valid');

            return {
                isValid: true,
                callInProgress: scamSignalResponse.callInProgress,
                ...(scamSignalResponse.callDirection && { inboundCall: scamSignalResponse.callDirection == 'INBOUND' }),
                ...(scamSignalResponse.callDuration && { callDuration: new Date(scamSignalResponse.callDuration).getTime() }),
                ...(scamSignalResponse.callStartTime && { callStartTime: new Date(scamSignalResponse.callStartTime).getTime() }),
                timestamp: timestamp
            }
        } catch (error: unknown) {
            this.logger.error('Error in Scam Signal flow', { error: (error as Error).message });

            return {
                isValid: false,
                callInProgress: false,
                error: 'Error',
                message: (error as Error).message ? (error as Error).message : 'Failed to retrieve Scam Signal',
                timestamp: timestamp
            };
        }
    }

    async writeOpenGatewayLogsToDynamoDB(operation: OpenGatewayOperation): Promise<void> {
        const command = new PutCommand({
            TableName: this.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME,
            Item: operation
        });

        try {
            await this.dynamoClient.send(command);
            this.logger.info('Open Gateway Logs written to DynamoDB...');
        } catch (error) {
            this.logger.error('Error writing Open Gateway Logs to DynamoDB', { error });
        }
    }

    async publishOpenGatewayOperation(openGatewayOperation: Partial<OpenGatewayOperation>): Promise<OpenGatewayOperation> {
        openGatewayOperation.createdAt = Date.now()
        openGatewayOperation.openGatewayLogs?.forEach((log: Partial<OpenGatewayLog>) => {
            if (log.type) {
                log.cost = this.getOperationLogTypeCost(log.type)
            } else {
                log.cost = 0
            }
        })
        openGatewayOperation.totalCost = openGatewayOperation.openGatewayLogs?.reduce((total, log) => total + (log.cost || 0), 0) || 0;

        const metricDatum: MetricDatum = {
            MetricName: 'TotalCost',
            Value: openGatewayOperation.totalCost,
            Dimensions: [
                { Name: "Service", Value: "xGOpenGateway" },
            ],
        };

        const command = new PutMetricDataCommand({
            MetricData: [metricDatum],
            Namespace: 'OpenGateway',
        });

        this.logger.info('Sending metric to CloudWatch');
        try {
            await this.cloudwatchClient.send(command);
            this.logger.info('Metric sent to CloudWatch');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            this.logger.error(errorMessage)
        }

        this.logger.info('Publishing Open Gateway Operation');
        await this.sqsClient.send(
            new SendMessageCommand({
                QueueUrl: this.OPEN_GATEWAY_LOGS_QUEUE_URL,
                MessageBody: JSON.stringify(openGatewayOperation),
            })
        );
        return openGatewayOperation as OpenGatewayOperation
    }
 
    // Na página de logs de operação, é mostrado as operações do destinatário para a simulação PIX. Por ser identificado nos cards resultantes 
    // do web socket, coloquei as operações aqui para precificar

    getOperationLogTypeCost(openGatewayLogType: OpenGatewayLogType): number {
        let cost = 0
        switch (openGatewayLogType) {
            case 'NUMBER_VERIFICATION':
                cost = 0.14
                break;
            case 'SIM_SWAP_RECIPIENT':
            case 'SIM_SWAP':
                cost = 0.14
                break;
            case 'SIM_SWAP_CHECK':
                cost = 0.14
                break;
            case 'KYC_MATCH':
                cost = 0.18
                break;
            case 'TENURE':
                cost = 0.11
                break;
            case 'DEVICE_SWAP_RECIPIENT':
            case 'DEVICE_SWAP':
                cost = 0.11
                break;
            case 'DEVICE_SWAP_CHECK_RECIPIENT':
            case 'DEVICE_SWAP_CHECK':
                cost = 0.11
                break;
            case 'SCAM_SIGNAL_RECIPIENT':
            case 'SCAM_SIGNAL':
                cost = 0.11
                break;
            case 'DEVICE_LOCATION_CHECK':
                cost = 0.14
                break;
            case 'TELCO_INDEX':
                cost = 0.76
                break;
            case 'MOST_FREQUENT_LOCATION':
                cost = 0.36
                break;
            case 'DEVICE_CONNECTIVITY_STATUS':
                cost = 0.11
                break;
            case 'DEVICE_ROAMING_STATUS_RECIPIENT':
            case 'DEVICE_ROAMING_STATUS':
                cost = 0.14
                break;
            //TODO: get the proper cost
            case 'SMS_2FA_SEND':
            case 'SMS_2FA_VALIDATE':
            case 'SMS_2FA':
                cost = 0.11
                break;
            //TODO: get the proper cost
            case 'AGE_VERIFICATION':
                cost = 0.11
                break;
            default:
                cost = 0
                break;
        }
        return cost
    }

    private async trackOpenGatewayAnalyticEvent(inputEvent: {
        type: OpenGatewayLogType,
        flow: OpenGatewayOperationType,
        device: OpenGatewayApplicationSource,
        carrier: string
    }) {
        const event: OpenGatewayAnalyticEvent = {
            type: inputEvent.type,
            flow: inputEvent.flow,
            device: inputEvent.device,
            carrier: inputEvent.carrier,
            cost: this.getOperationLogTypeCost(inputEvent.type),
            timestamp: new Date().toISOString(),
        };

        this.logger.info(`Sending Open Gateway analytics event`);
        try {
            const command = new PutRecordCommand({
                DeliveryStreamName: OPEN_GATEWAY_ANALYTICS_DELIVERY_STREAM_NAME,
                Record: {
                    Data: Buffer.from(JSON.stringify(event) + "\n"),
                },
            });

            await this.firehoseClient.send(command);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error'
            this.logger.error(`Failed to send Open Gateway analytics event: ${errorMessage}`);
        }
    }

    checkOperationFlowTypeByMobileCarrier(
        phoneNumber: string,
        operationFlowType: OpenGatewayOperationType,
        mobileCarrier: string
    ): OpenGatewayConfig | null {
        const flowsAllowedCurrentCarrier = flowsByCarriers.get(mobileCarrier.toUpperCase())

        if (process.env.OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS?.split(',').includes(phoneNumber)) {
            return {
                baseUrl: process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
                apiUrl: process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
                clientId: process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
                clientSecret: process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
                mobileCarrier: mobileCarrier,
            }
        }

        if (flowsAllowedCurrentCarrier?.includes(operationFlowType) === true) {
            return {
                baseUrl: process.env.OPEN_GATEWAY_VIVO_PROD_BASE_URL!,
                apiUrl: process.env.OPEN_GATEWAY_VIVO_PROD_API_URL!,
                clientId: process.env.OPEN_GATEWAY_VIVO_PROD_CLIENT_ID!,
                clientSecret: process.env.OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET!,
                mobileCarrier: mobileCarrier,
            }
        }
        return null
    }

    checkOpenGatewayAvailability(options: {
        phoneNumber: string,
        type: OpenGatewayLogType,
        mobileCarrier: string
    }): OpenGatewayAvailability {
        const operationsAllowedCurrentCarrier = operationsByCarriers.get(options.mobileCarrier.toUpperCase())

        this.logger.info(`CheckOpenGatewayAvailability - type: ${options.type}`);
        this.logger.info(`CheckOpenGatewayAvailability - operations allowed: ${operationsAllowedCurrentCarrier?.join(',')}`);

        if (process.env.OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS?.split(',').includes(options.phoneNumber)) {
            this.logger.info(`CheckOpenGatewayAvailability - environment: SANDBOX`);
            return 'SANDBOX'
        } else if (operationsAllowedCurrentCarrier && operationsAllowedCurrentCarrier.includes(options.type)) {
            this.logger.info(`CheckOpenGatewayAvailability - environment: PRODUCTION`);
            return 'PRODUCTION'
        }

        this.logger.info(`CheckOpenGatewayAvailability - environment: NONE`);
        return 'NONE'
    }

    private getOpenGatewayConfig(options: {
        phoneNumber: string,
        type: OpenGatewayLogType,
        mobileCarrier: string
    }): OpenGatewayConfig {
        const openGatewayAvailability = this.checkOpenGatewayAvailability(options)
        if (openGatewayAvailability == 'PRODUCTION') {
            return {
                baseUrl: process.env.OPEN_GATEWAY_VIVO_PROD_BASE_URL!,
                apiUrl: process.env.OPEN_GATEWAY_VIVO_PROD_API_URL!,
                clientId: process.env.OPEN_GATEWAY_VIVO_PROD_CLIENT_ID!,
                clientSecret: process.env.OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET!,
                mobileCarrier: options.mobileCarrier,
            }
        } else if (openGatewayAvailability == 'SANDBOX') {
            return {
                baseUrl: process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
                apiUrl: process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
                clientId: process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
                clientSecret: process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
                mobileCarrier: options.mobileCarrier,
            }
        }

        this.logger.error(`Unable to find Open Gateway config for carrier: ${options.mobileCarrier} - availability: ${openGatewayAvailability}`);
        throw Error(`Unable to find Open Gateway config for carrier: ${options.mobileCarrier}`);
    }

    private createKycMatchValidationResult(kycMatchOGApiRequest: KycMatchOGApiRequest, kycMatchResponse: KycMatchOGApiResponse) {
        const createValidationWithScore = (
            content: string,
            match: KycMatchTypeApiResponse | undefined,
            scoreThreshold: number,
            matchScore?: number
        ): KycMatchDataValidation => {
            const score = matchScore || 0;

            return {
                content,
                match: match === KycMatchTypeApiResponse.TRUE,
                matchScore: (match === KycMatchTypeApiResponse.TRUE) ? 100 : score,
                isApproved: (match === KycMatchTypeApiResponse.TRUE || score >= scoreThreshold),
                isChecked: true,
                isAvailable: match !== undefined && match !== KycMatchTypeApiResponse.NOT_AVAILABLE
            };
        };

        const createValidationWithoutScore = (
            content: string,
            apiResponse: KycMatchTypeApiResponse | undefined
        ): KycMatchDataValidation => {
            const match = apiResponse === KycMatchTypeApiResponse.TRUE;

            return {
                content,
                match: match,
                matchScore: match ? 100 : 0,
                isApproved: match,
                isChecked: true,
                isAvailable: apiResponse !== undefined && apiResponse !== KycMatchTypeApiResponse.NOT_AVAILABLE
            };
        };

        const kycMatchValidationResult: KycMatchValidationResult = {
            validatedAt: Date.now()
        };

        if (kycMatchOGApiRequest.idDocument) {
            kycMatchValidationResult.idDocument = createValidationWithoutScore(
                kycMatchOGApiRequest.idDocument,
                kycMatchResponse.idDocumentMatch
            );
        }

        if (kycMatchOGApiRequest.name) {
            kycMatchValidationResult.name = createValidationWithScore(
                kycMatchOGApiRequest.name,
                kycMatchResponse.nameMatch,
                0.95,
                kycMatchResponse.nameMatchScore
            );
        }

        if (kycMatchOGApiRequest.givenName) {
            kycMatchValidationResult.givenName = createValidationWithScore(
                kycMatchOGApiRequest.givenName,
                kycMatchResponse.givenNameMatch,
                0.95,
                kycMatchResponse.givenNameMatchScore
            );
        }

        if (kycMatchOGApiRequest.address) {
            kycMatchValidationResult.address = createValidationWithScore(
                kycMatchOGApiRequest.address,
                kycMatchResponse.addressMatch,
                0.8,
                kycMatchResponse.addressMatchScore
            );
        }

        if (kycMatchOGApiRequest.streetName) {
            kycMatchValidationResult.streetName = createValidationWithScore(
                kycMatchOGApiRequest.streetName,
                kycMatchResponse.streetNameMatch,
                0.85,
                kycMatchResponse.streetNameMatchScore
            );
        }

        if (kycMatchOGApiRequest.streetNumber) {
            kycMatchValidationResult.streetNumber = createValidationWithScore(
                kycMatchOGApiRequest.streetNumber,
                kycMatchResponse.streetNumberMatch,
                0.95,
                kycMatchResponse.streetNumberMatchScore
            );
        }

        if (kycMatchOGApiRequest.postalCode) {
            kycMatchValidationResult.postalCode = createValidationWithoutScore(
                kycMatchOGApiRequest.postalCode,
                kycMatchResponse.postalCodeMatch
            );
        }

        if (kycMatchOGApiRequest.region) {
            kycMatchValidationResult.region = createValidationWithScore(
                kycMatchOGApiRequest.region,
                kycMatchResponse.regionMatch,
                0.8,
                kycMatchResponse.regionMatchScore
            );
        }

        if (kycMatchOGApiRequest.locality) {
            kycMatchValidationResult.locality = createValidationWithScore(
                kycMatchOGApiRequest.locality,
                kycMatchResponse.localityMatch,
                0.80,
                kycMatchResponse.localityMatchScore
            );
        }

        if (kycMatchOGApiRequest.country) {
            kycMatchValidationResult.country = createValidationWithoutScore(
                kycMatchOGApiRequest.country,
                kycMatchResponse.countryMatch
            );
        }

        if (kycMatchOGApiRequest.email) {
            kycMatchValidationResult.email = createValidationWithScore(
                kycMatchOGApiRequest.email,
                kycMatchResponse.emailMatch,
                1,
                kycMatchResponse.emailMatchScore
            );
        }

        if (kycMatchOGApiRequest.birthdate) {
            kycMatchValidationResult.birthdate = createValidationWithoutScore(
                kycMatchOGApiRequest.birthdate,
                kycMatchResponse.birthdateMatch
            );
        }

        if (kycMatchOGApiRequest.gender) {
            kycMatchValidationResult.gender = createValidationWithoutScore(
                kycMatchOGApiRequest.gender,
                kycMatchResponse.genderMatch
            );
        }

        if (kycMatchOGApiRequest.houseNumberExtension) {
            kycMatchValidationResult.houseNumberExtension = createValidationWithoutScore(
                kycMatchOGApiRequest.houseNumberExtension,
                kycMatchResponse.houseNumberExtensionMatch
            );
        }

        if (kycMatchOGApiRequest.familyName) {
            kycMatchValidationResult.familyName = createValidationWithScore(
                kycMatchOGApiRequest.familyName,
                kycMatchResponse.familyNameMatch,
                0.90,
                kycMatchResponse.familyNameMatchScore
            );
        }

        if (kycMatchOGApiRequest.nameKanaHankaku) {
            kycMatchValidationResult.nameKanaHankaku = createValidationWithScore(
                kycMatchOGApiRequest.nameKanaHankaku,
                kycMatchResponse.nameKanaHankakuMatch,
                0.90,
                kycMatchResponse.nameKanaHankakuMatchScore
            );
        }

        if (kycMatchOGApiRequest.nameKanaZenkaku) {
            kycMatchValidationResult.nameKanaZenkaku = createValidationWithScore(
                kycMatchOGApiRequest.nameKanaZenkaku,
                kycMatchResponse.nameKanaZenkakuMatch,
                0.90,
                kycMatchResponse.nameKanaZenkakuMatchScore
            );
        }

        if (kycMatchOGApiRequest.middleNames) {
            kycMatchValidationResult.middleNames = createValidationWithScore(
                kycMatchOGApiRequest.middleNames,
                kycMatchResponse.middleNamesMatch,
                0.90,
                kycMatchResponse.middleNamesScore
            );
        }

        if (kycMatchOGApiRequest.familyNameAtBirth) {
            kycMatchValidationResult.familyNameAtBirth = createValidationWithScore(
                kycMatchOGApiRequest.familyNameAtBirth,
                kycMatchResponse.familyNameAtBirthMatch,
                0.90,
                kycMatchResponse.familyNameAtBirthMatchScore
            );
        }
        return kycMatchValidationResult;
    }

    private async executeKycMatch(accesToken: string, kycMatchOGApiRequest: KycMatchOGApiRequest, openGatewayConfig: OpenGatewayConfig): Promise<KycMatchOGApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/kyc-match/v0/match`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(kycMatchOGApiRequest)
        };

        const response = await this.httpRequest(url, options);

        if (response.status !== 200) {
            this.logger.error(await response.json())
            throw new Error(`Failed to validate the KYC Match data: ${response.status}`);
        }

        return await response.json() as KycMatchOGApiResponse;
    }

    private async isNumberVerified(accesToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig): Promise<boolean> {
        const url = `${openGatewayConfig.apiUrl}/number-verification/v0/verify`;
        const deviceNumberVerificationApiRequest: DeviceNumberVerificationApiRequest = { phoneNumber: phoneNumber }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(deviceNumberVerificationApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-NumberVerification', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to verify the phone number: ${response.status}`);
        }

        const responseJson = await response.json() as DeviceNumberVerificationApiResponse;
        return responseJson.devicePhoneNumberVerified;
    }

    private async getLatestSimSwapChange(accesToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig): Promise<number | undefined> {
        const url = `${openGatewayConfig.apiUrl}/sim-swap/v0/retrieve-date`;
        const simSwapRetrieveApiRequest: SimSwapRetrieveApiRequest = { phoneNumber: phoneNumber }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(simSwapRetrieveApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-SIMSwapRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve latest SIM swap change: ${response.status}`);
        }

        const responseJson = await response.json() as SimSwapRetrieveApiResponse;
        return responseJson.latestSimChange ? new Date(responseJson.latestSimChange).getTime() : undefined;
    }

    private async checkLatestSimSwapChange(accesToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig, maxAgeInHours: number): Promise<boolean> {
        const url = `${openGatewayConfig.apiUrl}/sim-swap/v0/check`;
        const simSwapCheckApiRequest: SimSwapCheckApiRequest = { phoneNumber: phoneNumber, maxAge: maxAgeInHours }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(simSwapCheckApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-SIMSwapCheck', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to check latest SIM swap change: ${response.status}`);
        }

        const responseJson = await response.json() as SimSwapCheckApiResponse;
        return responseJson.swapped;
    }

    private async getLatestDeviceSwapDate(accesToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig): Promise<number | undefined> {
        const url = `${openGatewayConfig.apiUrl}/device-swap/v0.1/retrieve-date`;
        const deviceSwapRetrieveApiRequest: DeviceSwapRetrieveApiRequest = { phoneNumber: phoneNumber }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(deviceSwapRetrieveApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-DeviceSwapRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status === 422) {
            const deviceSwapApiNotSupportedResponse = await response.json() as DeviceSwapApiNotSupportedResponse
            this.logger.warn(`Device Swap API response - status: ${deviceSwapApiNotSupportedResponse.status} - code: ${deviceSwapApiNotSupportedResponse.code} - message: ${deviceSwapApiNotSupportedResponse.message}`)
            if (deviceSwapApiNotSupportedResponse.code === 'NOT_SUPPORTED') {
                return undefined
            } else {
                throw new Error(`Failed to retrieve latest device swap change: ${response.status}`);
            }
        }

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve latest device swap change: ${response.status}`);
        }

        const responseJson = await response.json() as DeviceSwapRetrieveApiResponse;
        return responseJson.latestDeviceChange ? new Date(responseJson.latestDeviceChange).getTime() : undefined;
    }

    private async checkLatestDeviceSwapDate(accesToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig, maxAgeInHours: number): Promise<boolean> {
        const url = `${openGatewayConfig.apiUrl}/device-swap/v0.1/check`;
        const deviceSwapCheckApiRequest: DeviceSwapCheckApiRequest = { phoneNumber: phoneNumber, maxAge: maxAgeInHours }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(deviceSwapCheckApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-DeviceSwapCheck', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status === 422) {
            const deviceSwapApiNotSupportedResponse = await response.json() as DeviceSwapApiNotSupportedResponse
            this.logger.warn(`Device Swap API response - status: ${deviceSwapApiNotSupportedResponse.status} - code: ${deviceSwapApiNotSupportedResponse.code} - message: ${deviceSwapApiNotSupportedResponse.message}`)
            if (deviceSwapApiNotSupportedResponse.code === 'NOT_SUPPORTED') {
                return false
            } else {
                throw new Error(`Failed to retrieve latest device swap change: ${response.status}`);
            }
        }

        if (response.status !== 200) {
            throw new Error(`Failed to check latest device swap change: ${response.status}`);
        }

        const responseJson = await response.json() as DeviceSwapCheckApiResponse;
        return responseJson.swapped;
    }

    private async getTenureCheck(accesToken: string, tenureDate: string, openGatewayConfig: OpenGatewayConfig): Promise<TenureApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/kyc-tenure/v0.1/check-tenure`;
        const kycTenureRetrieveApiRequest: TenureApiRequest = { tenureDate: tenureDate }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(kycTenureRetrieveApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-TenureRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to retrieve Tenure change: ${response.status}`, { errorBody });
            throw new Error(`Failed to retrieve Tenure change: ${response.status}`);
        }

        const responseJson = await response.json() as TenureApiResponse;

        return responseJson;
    }

    private async getMostFrequentLocationWithPostalCode(accesToken: string, request: MostFrequentLocationWithPostalCodeApiResquest, openGatewayConfig: OpenGatewayConfig): Promise<MostFrequentLocationApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/most-frequent-location/v0.1/verify`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-MostFrequentLocationWithPostalCodeRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to retrieve Most Frequent Location with Postal Code change: ${response.status}`, { errorBody });
            throw new Error(`Failed to retrieve Most Frequent Location with Postal Code change: ${response.status}`);
        }

        const responseJson = await response.json() as MostFrequentLocationApiResponse;

        return responseJson;
    }

    private async getMostFrequentLocationWithCoordinates(accesToken: string, request: MostFrequentLocationWithCoordinatesApiResquest, openGatewayConfig: OpenGatewayConfig): Promise<MostFrequentLocationApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/most-frequent-location/v0.1/verify`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-MostFrequentLocationWithCoordinatesRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to retrieve Most Frequent Location with Coordinates change: ${response.status}`, { errorBody });
            throw new Error(`Failed to retrieve Most Frequent Location with Coordinates change: ${response.status}`);
        }

        const responseJson = await response.json() as MostFrequentLocationApiResponse;

        return responseJson;
    }

    private async getSms2faSendCode(accesToken: string, request: Sms2faSendCodeApiRequest, openGatewayConfig: OpenGatewayConfig): Promise<Sms2faSendCodeApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/one-time-password-sms/v0/send-code`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-Sms2faSendCodeRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to retrieve SMS 2FA Send Code: ${response.status}`, { errorBody });
            throw new Error(`Failed to retrieve SMS 2FA Send Code: ${response.status}`);
        }

        const responseJson = await response.json() as Sms2faSendCodeApiResponse;

        return responseJson;
    }

    private async getSms2faValidateCode(accesToken: string, request: Sms2faValidateCodeApiRequest, openGatewayConfig: OpenGatewayConfig): Promise<boolean> {
        const url = `${openGatewayConfig.apiUrl}/one-time-password-sms/v0/validate-code`;
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accesToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-Sms2faValidateCodeRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 204) {
            try {
                const errorBody = await response.json();
                this.logger.error(`Failed to retrieve SMS 2FA Validate Code: ${response.status}`, { errorBody });
            } catch (e) {
                this.logger.error(`Failed to retrieve SMS 2FA Validate Code: ${response.status}`);
            }
            throw new Error(`Failed to retrieve SMS 2FA Validate Code: ${response.status}`);
        }

        return response.status === 204;
    }

    private async getDeviceRoamingStatusChange(accessToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig): Promise<DeviceRoamingStatusRetrieveApiResponse> {
        // A documentação da Telefónica diverge com a coleção do Postman enviada por eles. Na coleção, o que funciona é o endpoint de connectivity. 
        // o endpoint presente na documentação não funciona na API do Open Gateway.
        //const url = `${openGatewayConfig.apiUrl}/device-status/v0/roaming`;
        const url = `${openGatewayConfig.apiUrl}/connectivity/v0/status`;
        //const deviceRoamingStatusRetrieveApiRequest: DeviceRoamingStatusRetrieveApiRequest = { ueId: { msisdn: phoneNumber }}
        const deviceRoamingStatusRetrieveApiRequest: DeviceRoamingStatusRetrieveApiRequest = {
            ueId: { msisdn: phoneNumber },
            uePort: 5060,
            eventType: "UE_ROAMING_STATUS"
        }

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify(deviceRoamingStatusRetrieveApiRequest)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-DeviceRoamingStatusRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve Device Roaming Status change: ${response.status}`);
        }

        const responseJson = await response.json() as DeviceRoamingStatusRetrieveApiResponse;

        return responseJson;
    }

    private async getAgeVerificationChange(
        accessToken: string,
        phoneNumber: string,
        openGatewayConfig: OpenGatewayConfig,
        ageThreshold: number,
        includeContentLock: boolean,
        includeParentalControl: boolean
    ): Promise<AgeVerificationRetrieveApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/kyc-age-verification/v0.1/verify`;
        const request: AgeVerificationRetrieveApiRequest = {
            includeContentLock: includeContentLock,
            includeParentalControl: includeParentalControl,
            ageThreshold: ageThreshold
        }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-AgeVerificationRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve Age Verification change: ${response.status}`);
        }

        const responseJson = await response.json() as AgeVerificationRetrieveApiResponse;

        return responseJson;
    }

    private async getTelcoIndexChange(accessToken: string, idDocument: string, openGatewayConfig: OpenGatewayConfig): Promise<TelcoIndexRetrieveApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/customer-insights/v0.1/scoring/retrieve`;
        const request: TelcoIndexRetrieveApiRequest = {
            idDocument: idDocument
        }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-TelcoIndexRetrieve', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status === 422) {
            const errorBody = await response.json();
            this.logger.warn(`Telco Index 422 Unprocessable Entity`);
            return errorBody as TelcoIndexRetrieveApiResponse;
        }

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve Telco Index change: ${response.status}`);
        }

        this.logger.info(`Telco Index response data, URL: ${url}`);

        const responseJson = await response.json() as TelcoIndexRetrieveApiResponse;

        return responseJson;
    }

    private async getScamSignalChange(accessToken: string, phoneNumber: string, openGatewayConfig: OpenGatewayConfig): Promise<ScamSignalRetrieveApiResponse> {
        const url = `${openGatewayConfig.apiUrl}/scam-signal/v0.2/verify`;
        const request: ScamSignalRetrieveApiRequest = {
            phoneNumber: phoneNumber
        }
        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/json',
                authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify(request)
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-ScamSignalVerify', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to retrieve Scam Signal change: ${response.status}`);
        }

        this.logger.info(`Scam Signal response data, URL: ${url}`);

        const responseJson = await response.json() as ScamSignalRetrieveApiResponse;

        return responseJson;
    }

    private async getCibaAuthRequestId(phoneNumber: string, scope: string, openGatewayConfig: OpenGatewayConfig): Promise<string> {
        const encodedParams = new URLSearchParams();
        encodedParams.set('login_hint', `tel:${phoneNumber}`);
        encodedParams.set('scope', scope);

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/bc-authorize`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        this.logger.info(`URL called to get CIBA 1 auth request ID}`);

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-Ciba-AuthRequestId', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to get CIBA auth request ID: ${response.status}`, { errorBody });
            throw new Error(`Failed to get CIBA auth request ID: ${response.status}`);
        }

        const responseJson = await response.json() as CibaAuthRequestIdResponse;
        return responseJson.auth_req_id;
    }

    private async getAccessTokenCiba(authRequestId: string, openGatewayConfig: OpenGatewayConfig): Promise<string> {
        const encodedParams = new URLSearchParams();
        encodedParams.set('grant_type', 'urn:openid:params:grant-type:ciba');
        encodedParams.set('auth_req_id', authRequestId);

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/token`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        this.logger.info(`URL called to get CIBA 2 auth request ID}`);

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-CIBA-Token', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to get access token: ${response.status}`, { errorBody });
            throw new Error(`Failed to get access token: ${response.status}`);
        }

        const responseJson = await response.json() as TokenResponse;
        return responseJson.access_token;
    }

    private async getCibaAuthRequestIdForDeviceLocation(phoneNumber: string, scope: string, openGatewayConfig: OpenGatewayConfig): Promise<DeviceLocationVerificationAuthApiResponse> {
        this.logger.info(`Getting CIBA auth request ID for device location`);
        const encodedParams = new URLSearchParams();
        encodedParams.set('login_hint', `tel:${phoneNumber}`);
        encodedParams.set('scope', scope);

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/bc-authorize`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-Ciba-AuthRequestId', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status === 500) {
            this.logger.info(`Device location verification not supported`);
            return {
                status: DeviceLocationVerificationStatus.NOT_SUPPORTED,
            }
        }

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to get CIBA auth request ID: ${response.status}`);
            throw new Error(`Failed to get CIBA auth request ID: ${response.status}`);
        }

        const responseJson = await response.json() as CibaAuthRequestIdResponse;
        this.logger.info(`Got CIBA auth request ID for device location`);
        return {
            status: DeviceLocationVerificationStatus.SUPPORTED,
            authRequestId: responseJson.auth_req_id
        }
    }

    private async getAccessTokenCibaForDeviceLocation(authRequestId: string, openGatewayConfig: OpenGatewayConfig): Promise<DeviceLocationVerificationAuthApiResponse> {
        this.logger.info(`Getting CIBA access token for device location`);
        const encodedParams = new URLSearchParams();
        encodedParams.set('grant_type', 'urn:openid:params:grant-type:ciba');
        encodedParams.set('auth_req_id', authRequestId);

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/token`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-CIBA-Token', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status === 400) {
            const errorBody = await response.json();
            if (errorBody.error === 'authorization_pending') {
                this.logger.info('Authorization is pending for device location');
                return {
                    status: DeviceLocationVerificationStatus.NOT_AUTHORIZED_BY_USER,
                }
            }
            this.logger.error(`Failed to get access token: ${response.status}`);
            throw new Error(`Failed to get access token: ${response.status}`);
        }

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to get access token: ${response.status}`);
            throw new Error(`Failed to get access token: ${response.status}`);
        }

        const responseJson = await response.json() as TokenResponse;
        this.logger.info(`Got CIBA access token for device location`);
        return {
            status: DeviceLocationVerificationStatus.AUTHORIZED_BY_USER,
            accessToken: responseJson.access_token
        }
    }

    private async getAccessTokenAuthorizationCode(authorizationCode: string, openGatewayConfig: OpenGatewayConfig): Promise<string> {
        const encodedParams = new URLSearchParams();
        encodedParams.set('grant_type', 'authorization_code');
        encodedParams.set('code', authorizationCode);
        encodedParams.set('redirect_uri', this.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI);

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/token`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-AuthorizationCode-Token', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            throw new Error(`Failed to get access token: ${response.status}`);
        }

        const responseJson = await response.json() as TokenResponse;
        return responseJson.access_token;
    }

    private async getAccessTokenAuthorizationCodeToSms2fa(openGatewayConfig: OpenGatewayConfig): Promise<string> {
        const encodedParams = new URLSearchParams();
        encodedParams.set('grant_type', 'client_credentials');
        encodedParams.set('scope', 'one-time-password-sms:send-validate');

        const credentials = Buffer.from(`${openGatewayConfig.clientId}:${openGatewayConfig.clientSecret}`).toString('base64');
        const url = `${openGatewayConfig.baseUrl}/token`;

        const options = {
            method: 'POST',
            headers: {
                accept: 'application/json',
                'content-type': 'application/x-www-form-urlencoded',
                authorization: `Basic ${credentials}`
            },
            body: encodedParams.toString()
        };

        const response = await AWSXRay.captureAsyncFunc('OpenGateway-Sms2fa-Token', async (subsegment) => {
            const result = await this.httpRequest(url, options);
            subsegment?.close();
            return result;
        });

        if (response.status !== 200) {
            const errorBody = await response.json();
            this.logger.error(`Failed to get access token: ${response.status}`, { errorBody });
            throw new Error(`Failed to get access token: ${response.status}`);
        }

        const responseJson = await response.json() as TokenResponse;
        return responseJson.access_token;
    }
}