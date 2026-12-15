import { get } from 'aws-amplify/api';
import { Operation } from '@/interfaces/operation-model';
import { CombinedVerificationData } from '@/interfaces/combined-verification-data-model';

interface OperationsApiResponse {
    operations: OperationApiItem[];
    lastEvaluatedTimestamp?: number;
    hasMore: boolean;
}

interface OperationApiItem {
    phoneNumber: string;
    mobileCarrier: string;
    createdAt: number;
    transactionId: string;
    operationType: string;
    status: string;
    totalCost: number;
    openGatewayLogs: LogApiItem[];
}

interface LogApiItem {
    type: string;
    timestamp: number;
    cost: number;
    data: string;
}

export interface OperationsPage {
    items: Operation[];
    lastEvaluatedTimestamp?: number;
    hasMore: boolean;
}

export async function getOperations(options: {
    limit: number;
    from: number;
    to: number;
    lastEvaluatedTimestamp?: number;
}): Promise<OperationsPage> {
    const queryParams: Record<string, string> = {
        limit: String(options.limit),
        from: String(options.from),
        to: String(options.to),
    };

    if (options.lastEvaluatedTimestamp) {
        queryParams.lastEvaluatedTimestamp = String(options.lastEvaluatedTimestamp);
    }

    const restOperation = get({
        apiName: 'mobileApi',
        path: '/operations',
        options: {
            headers: {
                'Content-Type': 'application/json',
            },
            queryParams,
        },
    });

    const response = await restOperation.response;
    const body = (await response.body.json()) as unknown as OperationsApiResponse;

    return {
        items: body.operations.map(mapToOperation),
        lastEvaluatedTimestamp: body.lastEvaluatedTimestamp,
        hasMore: body.hasMore,
    };
}

function mapToOperation(item: OperationApiItem): Operation {
    const logs: CombinedVerificationData[] = item.openGatewayLogs.map(log => {
        const data = safeParseJson(log.data);
        
        return {
            phoneNumber: item.phoneNumber,
            timestamp: log.timestamp ? new Date(log.timestamp) : null,
            isSimSwap: data?.swapped,
            simSwap: data?.latestChange ? new Date(data.latestChange) : null,
            isDeviceSwap: data?.swapped,
            deviceSwap: data?.latestChange ? new Date(data.latestChange) : null,
            numberVerification: data?.isValid,
            deviceLocation: data?.isValid,
            transactionId: item.transactionId,
            associatedAt: new Date(log.timestamp || Date.now()),
            type: log.type,
            operationType: item.operationType,
            cost: log.cost,
            kycMatch: data?.isIdDocumentValid,
            deviceRoamingStatus: data?.isValid,
            ageVerification: data?.isValid,
            tenure: data?.isValid,
            callInProgress: data?.callInProgress,
            isRoaming: data?.isValid,
            isScore: (data?.scoringValue !== undefined && data?.scoringValue > 1) ? true : false,
            sms2faSend: data?.isValid,
            sms2faValidate: data?.isValid,
        };
    });

    return {
        phoneNumber: item.phoneNumber,
        operationId: item.transactionId,
        operationType: item.operationType,
        status: item.status,
        totalCost: item.totalCost,
        createdAt: new Date(item.createdAt),
        logs,
    };
}

interface ParsedLogData {
    swapped?: boolean;
    latestChange?: string | number;
    isValid?: boolean;
    isIdDocumentValid?: boolean;
    callInProgress?: boolean;
    cost?: number;
    scoringValue?: number;
}

function safeParseJson(data: string): ParsedLogData | null {
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
}
