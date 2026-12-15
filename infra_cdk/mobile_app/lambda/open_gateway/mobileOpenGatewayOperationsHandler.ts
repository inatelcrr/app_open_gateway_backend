import { UserPhoneInfoService } from 'userphoneinfolayer'
import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from "aws-lambda";
import {
    OpenGatewayDeviceSwapData,
    OpenGatewayKycMatchData,
    OpenGatewayLog,
    OpenGatewayLogType,
    OpenGatewayMostFrequentLocationData,
    OpenGatewayNumberVerificationData,
    OpenGatewayOperation,
    OpenGatewaySimSwapData,
    OpenGatewaySms2faData,
    OpenGatewayTenureData,
    OpenGatewayAgeVerificationData,
    OpenGatewayDeviceRoamingStatusData,
    OpenGatewaySimSwapCheckData,
    OpenGatewayDeviceSwapCheckData,
    OpenGatewayTelcoIndexData,
    OpenGatewayScamSignalData,
    OpenGatewayDeviceLocationVerificationData,
} from 'opengatewaylayer'
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, QueryCommandInput } from "@aws-sdk/lib-dynamodb";
import { Logger } from '@aws-lambda-powertools/logger';
import { getCorsHeadersForLambda } from 'mobile_app/services/cors-headers';

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

interface OpenGatewayNumberVerificationDataApiResponse {
    isValid: boolean;
}

interface OpenGatewaySimSwapDataApiResponse {
    latestChange?: number;
}

interface OpenGatewaySimSwapCheckDataApiResponse {
    swapped: boolean
}

interface OpenGatewayDeviceSwapDataApiResponse {
    latestChange?: number;
}

interface OpenGatewayDeviceSwapCheckDataApiResponse {
    swapped: boolean
}

interface OpenGatewayKycMatchDataApiResponse {
    isIdDocumentValid: boolean;
    nameMatchScore: number;
}

interface OpenGatewayMostFrequentLocationDataApiResponse {
    isValid: boolean;
    score: number;
}

interface OpenGatewayDeviceLocationVerificationDataApiResponse {
    verificationResult: boolean;
    lastLocationTime?: number;
}

interface OpenGatewaySms2faDataApiResponse {
    isValid: boolean;
    authenticationId: string;
}

interface OpenGatewayTenureDataApiResponse {
    isValid: boolean;
    contractType: string;
}

interface OpenGatewayDeviceRoamingStatusDataApiResponse {
    isValid: boolean;
    roaming: boolean;
    countryCode: number;
}

interface OpenGatewayAgeVerificationDataApiResponse {
    isValid: boolean;
    ageCheck: boolean;
}

interface OpenGatewayScamSignalDataApiResponse {
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
}

interface OpenGatewayTelcoIndexDataApiResponse {
    scoringValue: number;
}

interface OpenGatewayLogApiResponse {
    type: string;
    timestamp: number;
    cost: number;
    data: string
}

interface OpenGatewayOperationApiResponse {
    phoneNumber: string;
    mobileCarrier: string;
    createdAt: number;
    transactionId: string;
    operationType: string;
    status: string;
    totalCost: number;
    openGatewayLogs: OpenGatewayLogApiResponse[];
}

interface PaginatedResponse {
    operations: OpenGatewayOperationApiResponse[];
    lastEvaluatedTimestamp?: number;
    hasMore: boolean;
}

const logger = new Logger({
    serviceName: "OpenGatewayOperations"
});

export async function handler(event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const userPoolId = event.requestContext.authorizer?.claims.iss.split("amazonaws.com/")[1]
    const userId = event.requestContext.authorizer?.claims.username

    logger.info('Mobile Open Gateway operations handler...')

    const authenticatedUserInfo = await userPhoneInfoService.getAuthenticatedUserInfo(userPoolId, userId)
    const phoneNumber = authenticatedUserInfo.phone_number
    if (!phoneNumber) {
        logger.error("Phone number is required")
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Phone number is required",
            }),
        };
    }

    const { limit, from, to, lastEvaluatedTimestamp } = event.queryStringParameters || {};
    if (!limit || !from || !to) {
        logger.error("Missing required query parameters: limit, from, to")
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Missing required query parameters: limit, from, to",
            }),
        };
    }

    logger.info("Querying the Open Gateway operation logs")
    try {
        const result = await queryOpenGatewayOperations(
            phoneNumber,
            parseInt(from),
            parseInt(to),
            parseInt(limit),
            lastEvaluatedTimestamp ? parseInt(lastEvaluatedTimestamp) : undefined
        );

        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify(result),
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        logger.error(errorMessage)
        return {
            statusCode: 500,
            headers: corsHeaders,
            body: JSON.stringify({
                message: "Querying the Open Gateway operation logs"
            }),
        };
    }
}

async function queryOpenGatewayOperations(
    phoneNumber: string,
    from: number,
    to: number,
    limit: number,
    lastEvaluatedTimestamp?: number
): Promise<PaginatedResponse> {
    const params: QueryCommandInput = {
        TableName: process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
        KeyConditionExpression: 'phoneNumber = :phoneNumber AND createdAt BETWEEN :from AND :to',
        ExpressionAttributeValues: {
            ':phoneNumber': phoneNumber,
            ':from': from,
            ':to': to
        },
        Limit: limit,
        ScanIndexForward: false
    };

    if (lastEvaluatedTimestamp) {
        params.ExclusiveStartKey = {
            phoneNumber: phoneNumber,
            createdAt: lastEvaluatedTimestamp
        };
    }

    const result = await dynamoClient.send(new QueryCommand(params));

    const operations: OpenGatewayOperationApiResponse[] = ((result.Items || []) as OpenGatewayOperation[]).map(item => convertOpenGatewayOperation(item));

    return {
        operations,
        lastEvaluatedTimestamp: result.LastEvaluatedKey ? parseInt(result.LastEvaluatedKey.createdAt) : undefined,
        hasMore: !!result.LastEvaluatedKey
    };
}

function convertOpenGatewayOperation(operation: OpenGatewayOperation): OpenGatewayOperationApiResponse {
    return {
        phoneNumber: operation.phoneNumber,
        mobileCarrier: operation.mobileCarrier,
        createdAt: operation.createdAt,
        transactionId: operation.transactionId,
        operationType: operation.operationType,
        status: operation.status,
        totalCost: operation.totalCost,
        openGatewayLogs: operation.openGatewayLogs.map(log => convertOpenGatewayLog(log as OpenGatewayLog))
    };
}

function convertOpenGatewayLog(log: OpenGatewayLog): OpenGatewayLogApiResponse {
    return {
        cost: log.cost,
        timestamp: log.timestamp,
        type: log.type,
        data: convertOpenGatewayLogApiResponseData(log.type, log.data)
    };
}

function convertOpenGatewayLogApiResponseData(type: OpenGatewayLogType, data: OpenGatewayNumberVerificationData | OpenGatewaySimSwapData | OpenGatewayDeviceSwapData | OpenGatewayKycMatchData |
    OpenGatewayMostFrequentLocationData | OpenGatewaySms2faData | OpenGatewayTenureData |
    OpenGatewayDeviceRoamingStatusData | OpenGatewayAgeVerificationData | OpenGatewaySimSwapCheckData | OpenGatewayDeviceSwapCheckData | OpenGatewayTelcoIndexData | OpenGatewayScamSignalData | OpenGatewayDeviceLocationVerificationData): string {

    switch (type) {
        case 'NUMBER_VERIFICATION': {
            const numberVerificationData = data as OpenGatewayNumberVerificationData
            const responseData: OpenGatewayNumberVerificationDataApiResponse = {
                isValid: numberVerificationData.isValid
            }
            return JSON.stringify(responseData)
        }
        case 'SIM_SWAP': {
            const simSwapData = data as OpenGatewaySimSwapData
            const responseData: OpenGatewaySimSwapDataApiResponse = {
                latestChange: simSwapData.latestChange
            }
            return JSON.stringify(responseData)
        }
        case 'SIM_SWAP_CHECK': {
            const simSwapCheckData = data as OpenGatewaySimSwapCheckData
            const responseData: OpenGatewaySimSwapCheckDataApiResponse = {
                swapped: simSwapCheckData.swapped
            }
            return JSON.stringify(responseData)
        }
        case 'DEVICE_SWAP': {
            const deviceSwapData = data as OpenGatewayDeviceSwapData
            const responseData: OpenGatewayDeviceSwapDataApiResponse = {
                latestChange: deviceSwapData.latestChange
            }
            return JSON.stringify(responseData)
        }
        case 'DEVICE_SWAP_CHECK': {
            const deviceSwapCheckData = data as OpenGatewayDeviceSwapCheckData
            const responseData: OpenGatewayDeviceSwapCheckDataApiResponse = {
                swapped: deviceSwapCheckData.swapped
            }
            return JSON.stringify(responseData)
        }
        case 'KYC_MATCH': {
            const kycMatchData = data as OpenGatewayKycMatchData
            const responseData: OpenGatewayKycMatchDataApiResponse = {
                isIdDocumentValid: kycMatchData.isIdDocumentValid,
                nameMatchScore: kycMatchData.nameMatchScore
            }
            return JSON.stringify(responseData)
        }
        case 'DEVICE_LOCATION_CHECK': {
            const deviceLocationVerificationData = data as OpenGatewayDeviceLocationVerificationData
            const responseData: OpenGatewayDeviceLocationVerificationDataApiResponse = {
                verificationResult: deviceLocationVerificationData.verificationResult,
                lastLocationTime: deviceLocationVerificationData.lastLocationTime
            }
            return JSON.stringify(responseData)
        }
        case 'TENURE': {
            const tenureData = data as OpenGatewayTenureData
            const responseData: OpenGatewayTenureDataApiResponse = {
                contractType: tenureData.contractType,
                isValid: tenureData.isValid
            }
            return JSON.stringify(responseData)
        }
        case 'MOST_FREQUENT_LOCATION': {
            const mostFrequentLocationData = data as OpenGatewayMostFrequentLocationData
            const responseData: OpenGatewayMostFrequentLocationDataApiResponse = {
                isValid: mostFrequentLocationData.isValid,
                score: mostFrequentLocationData.score
            }
            return JSON.stringify(responseData)
        }
        case 'SMS_2FA_SEND':
        case 'SMS_2FA_VALIDATE':
        case 'SMS_2FA': {
            const sms2faData = data as OpenGatewaySms2faData
            const responseData: OpenGatewaySms2faDataApiResponse = {
                isValid: sms2faData.isValid,
                authenticationId: sms2faData.authenticationId
            }
            return JSON.stringify(responseData)
        }
        case 'DEVICE_ROAMING_STATUS': {
            // Device Roaming Status está trabalhando com scopo de connectivity e diverge com a documentação
            const deviceRoamingStatusData = data as OpenGatewayDeviceRoamingStatusData
            const responseData: OpenGatewayDeviceRoamingStatusDataApiResponse = {
                isValid: deviceRoamingStatusData.isValid,
                roaming: false, //deviceRoamingStatusData.roaming,
                countryCode: 55 //deviceRoamingStatusData.countryCode
            }
            return JSON.stringify(responseData)
        }
        case 'AGE_VERIFICATION': {
            const AgeVerificationData = data as OpenGatewayAgeVerificationData
            const responseData: OpenGatewayAgeVerificationDataApiResponse = {
                isValid: AgeVerificationData.isValid,
                ageCheck: AgeVerificationData.ageCheck
            }
            return JSON.stringify(responseData)
        }
        case 'SCAM_SIGNAL': {
            const scamSignalData = data as OpenGatewayScamSignalData
            const responseData: OpenGatewayScamSignalDataApiResponse = {
                callInProgress: scamSignalData.callInProgress,
                callDuration: scamSignalData.callDuration,
                callStartTime: scamSignalData.callStartTime,
                inboundCall: scamSignalData.inboundCall
            }
            return JSON.stringify(responseData)
        }
        case 'TELCO_INDEX': {
            const telcoIndexData = data as OpenGatewayTelcoIndexData
            const responseData: OpenGatewayTelcoIndexDataApiResponse = {
                scoringValue: telcoIndexData.scoringValue
            }
            return JSON.stringify(responseData)
        }
        //TODO: add other Open Gateway Log Data, when available
        /*
        case 'DEVICE_CONNECTIVITY_STATUS':
        */
        default:
            return ""
    }
}