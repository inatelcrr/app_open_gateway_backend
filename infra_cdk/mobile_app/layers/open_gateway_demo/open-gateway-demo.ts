import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand, QueryCommand, BatchGetCommand } from "@aws-sdk/lib-dynamodb";
import { ApiGatewayManagementApiClient, DeleteConnectionCommand, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';


//---- Entity definitions ----
export interface OpenGatewayDemoTransaction {
    id: string; //connectionId
    userId: string;
    phoneNumber: string;
    ttl: number
}

export interface OpenGatewayPixTransaction {
    id: string; //connectionId
    userId: string;
    phoneNumber: string;
    ttl: number;
}

const DEMO_SUBSCRIPTION_KEY_SK = "DEMO_SUBSCRIPTION"

export interface DemoSubscriptionKey {
    pk: string  //phoneNumber
    sk: string  //fixed value: DEMO_SUBSCRIPTION
}

export interface DemoSubscription extends DemoSubscriptionKey {
    sourceTag: string
    subscription1: boolean
    createdAt: number
    updatedAt: number
    sortKeyTag: string
}

export interface DemoSubscriptionTagKey {
    pk: string  //source tag, such as WEB, EVENT_NAME
    sk: string  //timestamp. Always same value as DemoSubscription.updatedAt
}

export interface DemoSubscriptionTag extends DemoSubscriptionTagKey {
    phoneNumber: string
}

const DEMO_SOURCE_TAG_CONTROL_KEY_PK = "SOURCE_TAG_CONTROL"

export interface DemoSourceTagControlKey {
    pk: string  //fixed value: SOURCE_TAG_CONTROL
    sk: string  //source tag, such as WEB, EVENT_NAME
}

export interface DemoSourceTagControl extends DemoSourceTagControlKey {
    createdAt: number
}

export interface OpenGatewayDemoWSAccessTicketTransaction {
    id: string; //#WS_ACCESS_TICKET_123-abc
    scope: string
    userId: string;
    phoneNumber: string;
    expiration: number;
    ttl: number
}
//---- *** ----


//---- WebSocket requests and responses ----
export interface OpenGatewayNumberVerificationDemoData {
    isValid: boolean;
    mobileCarrier: string
}

export interface OpenGatewaySimSwapDemoData {
    swapped: boolean
    latestChange?: number;
}

export interface OpenGatewayDeviceSwapDemoData {
    swapped: boolean
    latestChange?: number;
}

export interface OpenGatewayKycMatchDemoData {
    nameMatchScore: number
    isIdDocumentValid: boolean
}

export interface OpenGatewayMostFrequentLocationDemoData {
    score: number
    city: string
}

export interface OpenGatewayDeviceLocationVerificationDemoData {
    verificationResult: boolean;
    lastLocationTime?: number;
    location: string
}

export interface OpenGatewayTenureDemoData {
    isValid: boolean;
    contractType: string;
}

export interface OpenGatewayScamSignalDemoData {
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
}

export interface OpenGatewayTelcoIndexDemoData {
    scoringValue: number;
}

interface DeviceRoamingStatusDemo {
    msisdn: string;
}

export interface OpenGatewayDeviceRoamingStatusDemoData{
    isValid: boolean;
    ueId: DeviceRoamingStatusDemo;
    uePort: number;
    eventType: string;
    eventStatus: string;
    timestamp: number;
    error?: string;
    message?: string;
}

export interface OpenGatewayDemoRequest {
    transactionId: string
    name: string
    city: string
    idDocument: string
    sourceTag: string
    testDeviceLocation: boolean
    locationCity?: string,
    locationState?: string,
    locationStreetName?: string,
    locationStreetNumber?: string,
    locationPostalCode?: string,
}

export interface OpenGatewayDemoUnsubscriptionRequest {
    subscription1: boolean
}

export interface OpenGatewayDemoUnsubscriptionResponse {
    subscription1Succeed: boolean
}

export interface OpenGatewayNumberVerificationPixData {
    isValid: boolean;
    mobileCarrier: string;
}

export interface OpenGatewaySimSwapPixData {
    swapped: boolean;
    latestChange?: number;
}

export interface OpenGatewayDeviceSwapPixData {
    swapped: boolean;
    latestChange?: number;
}

export interface OpenGatewayScamSignalPixData {
    callInProgress: boolean;
    inboundCall?: boolean;
    callDuration?: number;
    callStartTime?: number;
}

export interface OpenGatewayTelcoIndexPixData {
    scoreValue: number;
    scoreType: string;
    isValid: boolean;
}

interface DeviceRoamingStatusPix {
    msisdn: string;
}

export interface OpenGatewayDeviceRoamingStatusPixData{
    isValid: boolean;
    ueId: DeviceRoamingStatusPix;
    uePort: number;
    eventType: string;
    eventStatus: string;
    timestamp: number;
    error?: string;
    message?: string;
}

export interface OpenGatewayPixRequest {
    transactionId: string;
    idDocument: string;
    isMobile: boolean;
    carrierLookup: string;
    recipientPhoneNumberPixKey: string;
    smsCode: string | null; 
    authenticationId: string | null;
    step: number;
    operationCreatedAt: number;
}

export interface OpenGatewaySms2faData {
    isValid: boolean;
    authenticationId: string;
}

export interface Sms2faValidateCodeData {
    isValid: boolean;
    timestamp: number;
}

export type OpenGatewayDemoResponseType = 'LOG' | 'STATUS' | 'UNSUBSCRIBE_RESPONSE';
export type OpenGatewayOperationFailureReason = 'MOBILE_CARRIER_NOT_SUPPORTED' | 'OPERATION_FAILED' | 'LOCATION_RETRIEVING_FAILED';
export type OpenGatewayFailureReason = 'SECURITY_VALIDATION_FAILED' | 'DEMO_TRANSACTION_NOT_FOUND' | 'OPEN_GATEWAY_TRANSACTION_NOT_FOUND' | 'TOO_MANY_REQUESTS' | 'CARRIER_LOOKUP_FAILED';

export type OpenGatewayDemoLogType = 'SIM_SWAP' | 'SIM_SWAP_CHECK' | 'NUMBER_VERIFICATION' | 'KYC_MATCH' | 'DEVICE_ROAMING_STATUS' | 'SMS_2FA' | 'TENURE' | 'DEVICE_SWAP' | 'DEVICE_SWAP_CHECK' | 'SCAM_SIGNAL' |
    'AGE_VERIFICATION' | 'MOST_FREQUENT_LOCATION' | 'TELCO_INDEX' | 'DEVICE_CONNECTIVITY_STATUS' | 'DEVICE_LOCATION_CHECK' |
    'OTHER';

export type OpenGatewayPixResponseType = 'LOG' | 'STATUS' | 'UNSUBSCRIBE_RESPONSE';

export type OpenGatewayPixOperationFailureReason = 'TRANSACTION_NOT_FOUND' | 'NUMBER_VERIFICATION_FAILED' | 'SIM_SWAP_FAILED' | 'TOO_MANY_REQUESTS' | 
'OPEN_GATEWAY_PIX_TRANSACTION_NOT_FOUND' | 'SCAM_SIGNAL_INBOUND_FAILED' | 'SCAM_SIGNAL_OUTBOUND_FAILED' | 'MOBILE_CARRIER_NOT_SUPPORTED' | 'SCAM_SIGNAL_FAILED' | 
'DEVICE_ROAMING_STATUS_ON' | 'DEVICE_ROAMING_STATUS_FAILED' | 'OPERATION_FAILED' | 'NUMBER_VERIFICATION_OPERATION_FAILED' | 'TELCO_INDEX_FAILED' | 
'TELCO_INDEX_OPERATION_FAILED' | 'CARRIER_LOOKUP_FAILED' | 'SIM_SWAP_OPERATION_FAILED' | 'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED' | 
'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED' | 'SIM_SWAP_RECIPIENT_FAILED' | 'DEVICE_ROAMING_STATUS_RECIPIENT_ON' | 'SMS_2FA_SEND_CODE_OPERATION_FAILED' | 
'SMS_2FA_FAILED' | 'SMS_2FA_SEND_FAILED' | 'SMS_2FA_VALIDATE_FAILED' | 'SMS_2FA_VALIDATE_CODE_OPERATION_FAILED' | 'VALIDATE_RECIPIENT_DATA' | 'OPEN_GATEWAY_PIX_TRANSACTION_ERROR' |
'DEVICE_SWAP_RECIPIENT_FAILED' | 'DEVICE_SWAP_FAILED' | 'DEVICE_SWAP_OPERATION_FAILED';

export type OpenGatewayPixLogType = 'SIM_SWAP' | 'SIM_SWAP_CHECK' | 'NUMBER_VERIFICATION' | 'KYC_MATCH' | 'DEVICE_ROAMING_STATUS' | 'SMS_2FA' | 'TENURE' | 'DEVICE_SWAP' | 'DEVICE_SWAP_CHECK' | 
'SCAM_SIGNAL' | 'AGE_VERIFICATION' | 'MOST_FREQUENT_LOCATION' | 'TELCO_INDEX' | 'DEVICE_CONNECTIVITY_STATUS' | 'DEVICE_LOCATION_CHECK' | 'SMS_2FA_SEND' | 'SMS_2FA_VALIDATE' |
'VALIDATE_RECIPIENT_DATA' | 'SCAM_SIGNAL_RECIPIENT' | 'DEVICE_ROAMING_STATUS_RECIPIENT' | 'SIM_SWAP_RECIPIENT' | 'DEVICE_SWAP_RECIPIENT' | 'DEVICE_SWAP_CHECK_RECIPIENT' | 'SIM_SWAP_CHECK_RECIPIENT' | 
'OTHER';

export type OpenGatewayPixFailureReason = 'TRANSACTION_NOT_FOUND' | 'NUMBER_VERIFICATION_FAILED' | 'SIM_SWAP_FAILED' | 'TOO_MANY_REQUESTS' | 
'OPEN_GATEWAY_PIX_TRANSACTION_NOT_FOUND' | 'SCAM_SIGNAL_INBOUND_FAILED' | 'SCAM_SIGNAL_OUTBOUND_FAILED' | 'MOBILE_CARRIER_NOT_SUPPORTED' | 
'SCAM_SIGNAL_FAILED' | 'DEVICE_ROAMING_STATUS_ON' | 'DEVICE_ROAMING_STATUS_FAILED' | 'OPERATION_FAILED' | 'NUMBER_VERIFICATION_OPERATION_FAILED' |
'TELCO_INDEX_FAILED' | 'TELCO_INDEX_OPERATION_FAILED' | 'CARRIER_LOOKUP_FAILED' | 'SIM_SWAP_OPERATION_FAILED' | 'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED' |
'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED' | 'SIM_SWAP_RECIPIENT_FAILED' | 'DEVICE_ROAMING_STATUS_RECIPIENT_ON' | 'SMS_2FA_SEND_CODE_OPERATION_FAILED' | 
'SMS_2FA_FAILED' | 'SMS_2FA_SEND_FAILED' | 'SMS_2FA_VALIDATE_FAILED' | 'SMS_2FA_VALIDATE_CODE_OPERATION_FAILED' | 'VALIDATE_RECIPIENT_DATA' | 
'OPEN_GATEWAY_PIX_TRANSACTION_ERROR' | 'DEVICE_SWAP_RECIPIENT_FAILED' | 'DEVICE_SWAP_FAILED' | 'DEVICE_SWAP_OPERATION_FAILED';

export interface OpenGatewayOperationFailureDemoData {
    reason: OpenGatewayOperationFailureReason
}

export interface OpenGatewayFailedDemoData {
    reason: OpenGatewayFailureReason
}

export interface OpenGatewayDemoStatus {
    finished: boolean
    failure: boolean
    failureData?: OpenGatewayFailedDemoData
}

export interface OpenGatewayDemoLog {
    type: OpenGatewayDemoLogType;
    timestamp: number;
    cost: number;
    success: boolean;
    isAvailable: boolean;
    data: OpenGatewayOperationFailureDemoData | OpenGatewayNumberVerificationDemoData |
    OpenGatewaySimSwapDemoData | OpenGatewayDeviceSwapDemoData | OpenGatewayTenureDemoData | OpenGatewayKycMatchDemoData |
    OpenGatewayMostFrequentLocationDemoData | OpenGatewayScamSignalDemoData | OpenGatewayTelcoIndexDemoData | OpenGatewayDeviceRoamingStatusDemoData | OpenGatewayDeviceLocationVerificationDemoData
}

export interface OpenGatewayDemoResponse {
    type: OpenGatewayDemoResponseType
    data: OpenGatewayDemoLog | OpenGatewayDemoStatus | OpenGatewayDemoUnsubscriptionResponse
}

export interface OpenGatewayPixResponse {
    type: OpenGatewayPixResponseType;
    data: OpenGatewayPixLog | OpenGatewayPixStatus;
}

export interface OpenGatewayOperationFailurePixData {
    reason: OpenGatewayPixOperationFailureReason;
}

export interface OpenGatewayFailedPixData {
    reason: OpenGatewayPixFailureReason;
}

export interface OpenGatewayPixStatus {
    finished: boolean;
    failure: boolean;
    failureData?: OpenGatewayFailedPixData;
}

export interface OpenGatewayPixLog {
    type: OpenGatewayPixLogType;
    timestamp: number;
    cost: number;
    success: boolean;
    isAvailable: boolean;
    data: OpenGatewayOperationFailurePixData | OpenGatewayNumberVerificationPixData | OpenGatewaySimSwapPixData |
    OpenGatewayScamSignalPixData | OpenGatewayTelcoIndexPixData | OpenGatewayDeviceRoamingStatusPixData | OpenGatewaySms2faData | Sms2faValidateCodeData;
}
//---- *** ----


//---- REST API requests and responses ----
export interface DemoSourceTagControlPaginatedResponse {
    items: DemoSourceTagControl[];
    lastEvaluatedKey?: string;
    hasMore: boolean;
}

export interface DemoSubscriptionPaginatedResponse {
    items: DemoSubscription[];
    lastEvaluatedPhoneNumber?: string;
    hasMore: boolean;
}

// R17/F-05: the WS access ticket request no longer carries a `scope`. The ticket scope is
// derived from the user's server-side grantedScope, so there is no client-provided field.

export interface OpenGatewayDemoWSAccessTicketResponse {
    wsAccessTicket: string    
}

export interface OpenGatewayDemoWSAccessTicket {
    id: string; //#WS_ACCESS_TICKET_123-abc
    scope: string
    userId: string;
    phoneNumber: string;
    expiration: number;
}

//---- *** ----


//TODO: feature-418 - create the operation to export a CSV file with the demo subscriptions, by source tag and timestamp filter, to a S3 bucket

export class OpenGatewayDemoService {
    private docClient: DynamoDBDocumentClient;
    private demoControlTableName: string;
    private demoMarketingTableName: string;
    private apiGatewayManagementApiClient: ApiGatewayManagementApiClient;

    private constructor() {
        this.demoControlTableName = process.env.DEMO_CONTROL_TABLE_NAME!
        this.demoMarketingTableName = process.env.DEMO_MARKETING_DDB_TABLE_NAME!
        this.docClient = DynamoDBDocumentClient.from(
            new DynamoDBClient({ region: process.env.AWS_REGION }),
            { marshallOptions: { removeUndefinedValues: true } }
        );
        
        const wsApiEndpoint = process.env.WS_API_ENDPOINT?.replace('wss://', 'https://')

        this.apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({
            endpoint: wsApiEndpoint,
            region: process.env.AWS_REGION
        })
    }

    static create() {
        return new OpenGatewayDemoService();
    }

    async createDemoTransaction(transaction: OpenGatewayDemoTransaction) {
        await this.docClient.send(new PutCommand({
            TableName: this.demoControlTableName,
            Item: transaction
        }));
    }

    async getDemoTransaction(id: string): Promise<OpenGatewayDemoTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.demoControlTableName,
            Key: { id }
        }));

        if (result.Item) {
            return result.Item as OpenGatewayDemoTransaction
        }

        return null
    }

    async deleteDemoTransaction(id: string): Promise<OpenGatewayDemoTransaction | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.demoControlTableName,
            Key: { id },
            ReturnValues: 'ALL_OLD'
        }));

        if (result.Attributes) {
            return result.Attributes as OpenGatewayDemoTransaction;
        }
        return null;
    }

    async createWSAccessTicketTransaction(transaction: OpenGatewayDemoWSAccessTicketTransaction) {
        await this.docClient.send(new PutCommand({
            TableName: this.demoControlTableName,
            Item: transaction
        }));
    }

    async getWSAccessTicketTransaction(id: string): Promise<OpenGatewayDemoWSAccessTicketTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.demoControlTableName,
            Key: { id }
        }));

        if (result.Item) {
            return result.Item as OpenGatewayDemoWSAccessTicketTransaction
        }

        return null
    }

    async deleteWSAccessTicketTransaction(id: string): Promise<OpenGatewayDemoWSAccessTicketTransaction | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.demoControlTableName,
            Key: { id },
            ReturnValues: 'ALL_OLD'
        }));

        if (result.Attributes) {
            return result.Attributes as OpenGatewayDemoWSAccessTicketTransaction;
        }
        return null;
    }

    encryptOpenGatewayDemoWSAccessTicket(ticket: OpenGatewayDemoWSAccessTicket, base64Key: string): string {
        const payload = JSON.stringify(ticket)
        const key = Buffer.from(base64Key, 'base64');
        const iv = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', key, iv);
        const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();
        return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
    }

    decryptOpenGatewayDemoWSAccessTicket(encrypteOpenGatewayDemoWSAccessTicket: string, base64Key: string): OpenGatewayDemoWSAccessTicket {
        const key = Buffer.from(base64Key, 'base64');
        const data = Buffer.from(encrypteOpenGatewayDemoWSAccessTicket, 'base64url');
        const iv = data.subarray(0, 12);
        const authTag = data.subarray(12, 28);
        const ciphertext = data.subarray(28);
        const decipher = createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return JSON.parse(decrypted.toString('utf8')) as OpenGatewayDemoWSAccessTicket;
    }

    async createPixTransaction(transaction: OpenGatewayPixTransaction) {
        await this.docClient.send(new PutCommand({
            TableName: this.demoControlTableName,
            Item: transaction,
        }));
    }

    async getPixTransaction(id: string): Promise<OpenGatewayPixTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.demoControlTableName,
            Key: { id },
        }));

        if (result.Item) {
            return result.Item as OpenGatewayPixTransaction
        }

        return null
    }

    async disconnectClient(connectionId: string) {
        const command = new DeleteConnectionCommand({
            ConnectionId: connectionId
        });

        await this.apiGatewayManagementApiClient.send(command)
    }

    async postToClient(connectionId: string, response: OpenGatewayDemoResponse) {
        const command = new PostToConnectionCommand({
            ConnectionId: connectionId,
            Data: JSON.stringify(response),
        });

        await this.apiGatewayManagementApiClient.send(command)
    }

    async postToClientPix(connectionId: string, response: OpenGatewayPixResponse) {
        const command = new PostToConnectionCommand({
            ConnectionId: connectionId,
            Data: JSON.stringify(response),
        });

        await this.apiGatewayManagementApiClient.send(command)
    }

    //Demo Subscription
    async createOrUpdateDemoSubscription(options: {
        phoneNumber: string,
        sourceTag: string,
        subscription1: boolean
    }): Promise<DemoSubscription> {
        // Check if already exist a register with the same phone number and another sourceTag at DemoSubscription
        const existingSubscription = await this.getDemoSubscription(options.phoneNumber)

        // If so, remove it from DemoSubscriptionTag, using pk=DemoSubscription.sourceTag and sk=DemoSubscription.sortKeyTag
        if (existingSubscription) {
            await this.deleteDemoSubscriptionTag({ pk: existingSubscription.sourceTag, sk: existingSubscription.sortKeyTag })
        }

        // Create the DemoSubscriptionTag with pk=DemoSubscription.sourceTag and sk=DemoSubscription.updatedAt and the phone number
        const now = Date.now();
        const demoSubscriptionTag = await this.createDemoSubscriptionTag({
            sourceTag: options.sourceTag,
            phoneNumber: options.phoneNumber,
            updatedAt: now.toString()
        })

        // Create or update the DemoSubscription with the new tag. Also update the DemoSubscription.updatedAt
        const demoSubscription: DemoSubscription = {
            pk: options.phoneNumber,
            sk: DEMO_SUBSCRIPTION_KEY_SK,
            sourceTag: options.sourceTag,
            subscription1: options.subscription1,
            createdAt: existingSubscription?.createdAt || now,
            updatedAt: now,
            sortKeyTag: demoSubscriptionTag.sk
        };

        await this.docClient.send(new PutCommand({
            TableName: this.demoMarketingTableName,
            Item: demoSubscription
        }));

        return demoSubscription;
    }

    async listDemoSubscriptions(options: {
        sourceTag: string,
        startTimestamp?: number,
        endTimestamp?: number,
        limit?: number,
        lastEvaluatedPhoneNumber?: string
    }): Promise<DemoSubscriptionPaginatedResponse> {
        const keyCondition = options.startTimestamp && options.endTimestamp
            ? 'pk = :sourceTag AND sk BETWEEN :start AND :end'
            : 'pk = :sourceTag';

        const expressionValues: any = { ':sourceTag': options.sourceTag };
        if (options.startTimestamp && options.endTimestamp) {
            expressionValues[':start'] = `${options.startTimestamp}#`;
            expressionValues[':end'] = `${options.endTimestamp}#\uffff`;
        }

        const limit = options.limit === undefined ? 10 : (options.limit > 10 ? 10 : options.limit)
        const result = await this.docClient.send(new QueryCommand({
            TableName: this.demoMarketingTableName,
            KeyConditionExpression: keyCondition,
            ExpressionAttributeValues: expressionValues,
            Limit: limit,
            ExclusiveStartKey: options?.lastEvaluatedPhoneNumber ? {
                pk: options?.lastEvaluatedPhoneNumber,
                sk: DEMO_SUBSCRIPTION_KEY_SK
            } : undefined
        }));

        const phoneNumbers = result.Items?.map(item => (item as DemoSubscriptionTag).phoneNumber) || [];
        const subscriptions = await this.getDemoSubscriptions(phoneNumbers);

        return {
            items: subscriptions,
            lastEvaluatedPhoneNumber: result.LastEvaluatedKey?.pk,
            hasMore: !!result.LastEvaluatedKey
        };
    }

    async demoUnsubscribe(options: {
        phoneNumber: string,
    }): Promise<boolean> {
        const key: DemoSubscriptionKey = {
            pk: options.phoneNumber,
            sk: DEMO_SUBSCRIPTION_KEY_SK
        }

        try {
            await this.docClient.send(new UpdateCommand({
                TableName: this.demoMarketingTableName,
                Key: key,
                UpdateExpression: 'SET subscription1 = :subscription1',
                ExpressionAttributeValues: {
                    ':subscription1': false
                },
                ConditionExpression: 'attribute_exists(pk)',
            }));
            return true
        } catch (error) {
            return false
        }
    }

    async getDemoSubscription(phoneNumber: string): Promise<DemoSubscription | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.demoMarketingTableName,
            Key: {
                pk: phoneNumber,
                sk: DEMO_SUBSCRIPTION_KEY_SK
            }
        }));

        if (result.Item != null) {
            return result.Item as DemoSubscription
        }
        return null
    }

    async getDemoSubscriptions(phoneNumbers: string[]): Promise<DemoSubscription[]> {
        if (phoneNumbers.length === 0) {return [];}

        const result = await this.docClient.send(new BatchGetCommand({
            RequestItems: {
                [this.demoMarketingTableName]: {
                    Keys: phoneNumbers.map(phoneNumber => ({
                        pk: phoneNumber,
                        sk: DEMO_SUBSCRIPTION_KEY_SK
                    }))
                }
            }
        }));

        return (result.Responses?.[this.demoMarketingTableName] || []) as DemoSubscription[];
    }

    async deleteDemoSubscription(key: DemoSubscriptionKey): Promise<DemoSubscription | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.demoMarketingTableName,
            Key: key,
            ConditionExpression: 'attribute_exists(pk)',
            ReturnValues: 'ALL_OLD'
        }));
        if (result.Attributes) {
            return result.Attributes as DemoSubscription;
        }
        return null;
    }

    //Demo Source Tag Control
    async createSourceTagControl(sourceTag: string): Promise<DemoSourceTagControl> {
        const demoSourceTagControl: DemoSourceTagControl = {
            pk: DEMO_SOURCE_TAG_CONTROL_KEY_PK,
            sk: sourceTag,
            createdAt: Date.now()
        }

        await this.docClient.send(new PutCommand({
            TableName: this.demoMarketingTableName,
            Item: demoSourceTagControl
        }));
        return demoSourceTagControl;
    }

    async listSourceTags(options?: {
        limit?: number,
        exclusiveStartKey?: string
    }): Promise<DemoSourceTagControlPaginatedResponse> {
        const result = await this.docClient.send(new QueryCommand({
            TableName: this.demoMarketingTableName,
            KeyConditionExpression: 'pk = :pk',
            ExpressionAttributeValues: {
                ':pk': DEMO_SOURCE_TAG_CONTROL_KEY_PK
            },
            Limit: options?.limit || 10,
            ExclusiveStartKey: options?.exclusiveStartKey ? {
                pk: DEMO_SOURCE_TAG_CONTROL_KEY_PK,
                sk: options.exclusiveStartKey
            } : undefined
        }));

        return {
            items: (result.Items || []) as DemoSourceTagControl[],
            lastEvaluatedKey: result.LastEvaluatedKey?.sk,
            hasMore: !!result.LastEvaluatedKey
        };
    }

    //Demo Subscription Tag
    private async createDemoSubscriptionTag(options: {
        sourceTag: string,
        phoneNumber: string,
        updatedAt: string
    }): Promise<DemoSubscriptionTag> {
        const uniqueId = crypto.randomUUID().substring(0, 8);

        const demoSubscriptionTag: DemoSubscriptionTag = {
            pk: options.sourceTag,
            sk: `${options.updatedAt}#${uniqueId}`,
            phoneNumber: options.phoneNumber
        };

        await this.docClient.send(new PutCommand({
            TableName: this.demoMarketingTableName,
            Item: demoSubscriptionTag
        }));

        return demoSubscriptionTag
    }

    async deleteDemoSubscriptionTag(key: DemoSubscriptionTagKey): Promise<DemoSubscriptionTag | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.demoMarketingTableName,
            Key: key,
            ConditionExpression: 'attribute_exists(pk)',
            ReturnValues: 'ALL_OLD'
        }));
        if (result.Attributes) {
            return result.Attributes as DemoSubscriptionTag;
        }
        return null;
    }

}