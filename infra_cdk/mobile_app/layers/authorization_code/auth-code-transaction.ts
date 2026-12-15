import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import AWSXRay from 'aws-xray-sdk-core';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';


//---- API requests and responses ----
export interface AuthorizationCodeTransactionRequest {
    phoneNumber: string;
    deviceType: string
    flowType: AuthorizationCodeFlow
}

export interface AuthorizationCodeTransactionCdsRequest {
    phoneNumber: string;
    deviceType: string
    flowType: AuthorizationCodeFlow
}

export type ResolvedFlow = 'FLOW_A' | 'FLOW_B';

export interface AuthorizationCodeTransactionResponse {
    transactionId: string;
    expiresInSeconds: number;
    mobileCarrier: string;
    baseUrl: string
    apiUrl: string
    clientId: string
    state: string
    // Opaque, server-resolved flow token (see ResolvedFlow). Never the raw SIGNUP/SIGNIN.
    resolvedFlow?: ResolvedFlow
}

export interface AuthorizationCodeRideSharingTransactionResponse extends AuthorizationCodeTransactionResponse {
    stepTicket: string
}

export interface AuthorizationCodeTransactionCdsResponse {
    transactionId: string;
    expiresInSeconds: number;
    mobileCarrier: string;
    baseUrl: string
    apiUrl: string
    clientId: string
    shortUrl: string
    accessToken: string
    cdsWsApiEndpoint: string
    state: string
}

export type AuthorizationCodeTransactionCdsDtoWsResponseType = 'COMMAND' | 'STATUS'
export type AuthorizationCodeTransactionCdsDtoWsFailureReason = 'OPEN_GATEWAY_CALLBACK_ERROR' | 'MISSING_AUTHORIZATION_CODE' | 'SIGNUP_FAILED'

export interface AuthorizationCodeTransactionCdsDtoWsStatus {
    finished: boolean
    failure: boolean
    failureReason?: AuthorizationCodeTransactionCdsDtoWsFailureReason
}

export interface AuthorizationCodeTransactionCdsDto {
    transactionId: string
    flowType: AuthorizationCodeFlow
    authorizationCodeCds: string
}

export interface AuthorizationCodeTransactionCdsDtoWsResponse {
    type: AuthorizationCodeTransactionCdsDtoWsResponseType
    data: AuthorizationCodeTransactionCdsDto | AuthorizationCodeTransactionCdsDtoWsStatus
}

export interface SignInAnswerWithAuthorizationCode {
    transactionId: string
    flowType: AuthorizationCodeFlow
    authorizationCodeCds?: string
    subscription1: boolean
}

//---- Entity definitions -> Authorization Code DDB ----
export interface AuthorizationCodeTransaction {
    id: string; //123-456abc-789
    phoneNumber: string;
    mobileCarrier: string;
    expiresInSeconds: number;
    authorizationCode?: string;
    deviceType: string
    flowType: AuthorizationCodeFlow
    userId?: string
    ttl: number;
}

export interface AuthorizationCodeCdsTransaction extends AuthorizationCodeTransaction {
    authorizationCodeCds?: string
    connectionId?: string
    accessToken: string;
    accessTokenUsed: boolean
    jti: string
    shortUrl: string
    longS3Url: string
    cdSignInTransactionId?: string
}

export interface AuthorizationCodeRideSharingTransactionStepControl {
    stepNumber: number
    stepExpiration: number
    stepTicket: string
    ticketUsed: boolean
}

export interface AuthorizationCodeRideSharingTransaction extends AuthorizationCodeTransaction {
    stepControl: AuthorizationCodeRideSharingTransactionStepControl[]
    driverPhoneNumber?: string
    driverPhoneNumberMobileCarrier?: string
    driverSmsAuthenticationId?: string
}

export interface AuthorizationCodeCdsTransactionByPhoneNumber {
    id: string; //phoneNumber
    transactionId: string //123-456abc-789  ->  same as AuthorizationCodeCdsTransaction.id 
    ttl: number
}

export interface AuthorizationCodeQRCodeTransaction {
    id: string; //#QRCODE_123-456abc-789
    userId: string
    phoneNumber: string
    mobileCarrier: string;
    qrCodeUrl: string
    s3Url: string
    expiresInSeconds: number
    ttl: number
    createdAt: string
}

export interface AuthorizationCodeUserScopeTransaction {
    id: string; //user phone number -> #SCOPE_+5535999...
    transactionId: string;
    scope: string;
    ttl: number;
}


//---- Entity definitions -> Cross Device Sign in Connection Control DDB ----
export interface CdsConnectionControl {
    id: string; //connectionId
    transactionId: string,
    phoneNumber: string
    ttl: number
}

export type AuthorizationCodeFlow = 'SIGNIN' | 'SIGNIN_CD' | 'SIGNUP' | 'SIGNUP_CD' | 'PHONE_NUMBER_VERIFICATION' | 'PHONE_NUMBER_ASSOCIATION' | 'DEMO1' | 'PIX_TRANSFER' | 'KYC_MATCH' | 'RIDE_SHARING' | 'OTHER';

export interface PhoneNumberAssociationCommand {
    transactionId: string
    flow: AuthorizationCodeFlow
}

export interface AuthorizationCodeStateRequest {
    phoneNumber: string
    transactionId: string
    authorizationCodeFlow: AuthorizationCodeFlow
}

export interface AuthorizationCodeCallbackResponse {
    transactionId: string
    message: string
}

export class AuthorizationCodeTransactionService {
    private docClient: DynamoDBDocumentClient;
    private tableName: string;

    private constructor(tableName: string, docClient: DynamoDBDocumentClient) {
        this.docClient = docClient
        this.tableName = tableName;
    }

    static create(tableName: string, region: string): AuthorizationCodeTransactionService {
        const ddbClient = AWSXRay.captureAWSv3Client(new DynamoDBClient({
            maxAttempts: 2,
            region: region,
        }));

        const docClient = DynamoDBDocumentClient.from(ddbClient, {
            marshallOptions: { removeUndefinedValues: true }
        });

        return new AuthorizationCodeTransactionService(tableName, docClient);
    }

    encryptState(payload: string, base64Key: string): string {
        const key = Buffer.from(base64Key, 'base64');
        const iv = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', key, iv);
        const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();
        return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
    }

    decryptState(encryptedState: string, base64Key: string): AuthorizationCodeStateRequest {
        const key = Buffer.from(base64Key, 'base64');
        const data = Buffer.from(encryptedState, 'base64url');
        const iv = data.subarray(0, 12);
        const authTag = data.subarray(12, 28);
        const ciphertext = data.subarray(28);
        const decipher = createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return JSON.parse(decrypted.toString('utf8')) as AuthorizationCodeStateRequest;
    }

    async createAuthorizationCodeCdsTransactionByPhoneNumber(options: {
        phoneNumber: string,
        transactionId: string
    }): Promise<AuthorizationCodeCdsTransactionByPhoneNumber> {
        const timestamp = Date.now()
        const expiresInSeconds = 5 * 60 //5 minutes ahead, in seconds
        const ttl = ~~(timestamp / 1000 + expiresInSeconds);

        const authorizationCodeCdsTransactionByPhoneNumber: AuthorizationCodeCdsTransactionByPhoneNumber = {
            id: options.phoneNumber,
            transactionId: options.transactionId,
            ttl: ttl
        }

        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: authorizationCodeCdsTransactionByPhoneNumber,
            ConditionExpression: 'attribute_not_exists(id)'
        }));
        return authorizationCodeCdsTransactionByPhoneNumber
    }

    async getAuthorizationCodeCdsTransactionByPhoneNumber(phoneNumber: string): Promise<AuthorizationCodeCdsTransactionByPhoneNumber | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: {
                id: phoneNumber
            },
        }));
        return result.Item as AuthorizationCodeCdsTransactionByPhoneNumber || null;
    }

    async deleteAuthorizationCodeCdsTransactionByPhoneNumber(phoneNumber: string, transactionId?: string): Promise<AuthorizationCodeCdsTransactionByPhoneNumber | null> {
        try {
            const result = await this.docClient.send(new DeleteCommand({
                TableName: this.tableName,
                Key: {
                    id: phoneNumber
                },
                ...(transactionId
                    ? {
                        ConditionExpression: 'transactionId = :txId',
                        ExpressionAttributeValues: { ':txId': transactionId }
                    }
                    : {}),
                ReturnValues: 'ALL_OLD'
            }));

            if (result.Attributes) {
                return result.Attributes as AuthorizationCodeCdsTransactionByPhoneNumber;
            }
            return null;
        } catch (error) {
            // The slot no longer points to this transaction (it was overwritten or already
            // removed). Nothing to delete for this caller; do not treat as a hard failure.
            if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
                return null;
            }
            throw error;
        }
    }

    async createCdsConnectionControl(options: {
        connectionId: string;
        transactionId: string,
        phoneNumber: string
    }): Promise<CdsConnectionControl> {
        const timestamp = Date.now()
        const expiresInSeconds = 5 * 60 //5 minutes ahead, in seconds
        const ttl = ~~(timestamp / 1000 + expiresInSeconds);

        const cdsConnectionControl: CdsConnectionControl = {
            id: options.connectionId,
            transactionId: options.transactionId,
            phoneNumber: options.phoneNumber,
            ttl: ttl
        }

        await this.docClient.send(new PutCommand({
            TableName: process.env.CDS_CONNECTION_CONTROL_TABLE_NAME,
            Item: cdsConnectionControl
        }));
        return cdsConnectionControl
    }

    async getCdsConnectionControl(connectionId: string): Promise<CdsConnectionControl | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: process.env.CDS_CONNECTION_CONTROL_TABLE_NAME,
            Key: {
                id: connectionId
            },
        }));
        return result.Item as CdsConnectionControl || null;
    }

    async deleteCdsConnectionControl(connectionId: string): Promise<CdsConnectionControl | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: process.env.CDS_CONNECTION_CONTROL_TABLE_NAME,
            Key: {
                id: connectionId
            },
            ReturnValues: 'ALL_OLD'
        }));

        if (result.Attributes) {
            return result.Attributes as CdsConnectionControl;
        }
        return null;
    }

    async createAuthorizationCodeCdsTransaction(options: {
        id: string
        phoneNumber: string;
        mobileCarrier: string;
        deviceType: string
        flowType: AuthorizationCodeFlow,
        accessToken: string,
        jti: string
        shortUrl: string
        longS3Url: string
        cdSignInTransactionId?: string
    }): Promise<AuthorizationCodeCdsTransaction> {
        const timestamp = Date.now()
        const expiresInSeconds = 5 * 60 //5 minutes ahead, in seconds
        const ttl = ~~(timestamp / 1000 + expiresInSeconds);

        const authorizationCodeCdsTransaction: AuthorizationCodeCdsTransaction = {
            id: options.id,
            phoneNumber: options.phoneNumber,
            mobileCarrier: options.mobileCarrier,
            expiresInSeconds: expiresInSeconds,
            deviceType: options.deviceType,
            flowType: options.flowType,
            accessToken: options.accessToken,
            accessTokenUsed: false,
            jti: options.jti,
            shortUrl: options.shortUrl,
            longS3Url: options.longS3Url,
            cdSignInTransactionId: options.cdSignInTransactionId,
            ttl: ttl
        }

        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: authorizationCodeCdsTransaction
        }));
        return authorizationCodeCdsTransaction;
    }

    async getAuthorizationCodeCdsTransaction(id: string): Promise<AuthorizationCodeCdsTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id },
        }));
        return result.Item as AuthorizationCodeCdsTransaction || null;
    }

    async updateAuthorizationCodeCdsTransaction(id: string, cdsTransaction: Partial<AuthorizationCodeCdsTransaction>): Promise<AuthorizationCodeCdsTransaction | null> {
        const updateExpression = Object.keys(cdsTransaction)
            .map(key => `#${key} = :${key}`)
            .join(', ');

        const expressionAttributeNames = Object.keys(cdsTransaction)
            .reduce((acc, key) => ({ ...acc, [`#${key}`]: key }), {});

        const expressionAttributeValues = Object.entries(cdsTransaction)
            .reduce((acc, [key, value]) => ({ ...acc, [`:${key}`]: value }), {});

        try {
            const result = await this.docClient.send(new UpdateCommand({
                TableName: this.tableName,
                Key: { id },
                UpdateExpression: `SET ${updateExpression}`,
                ExpressionAttributeNames: expressionAttributeNames,
                ExpressionAttributeValues: expressionAttributeValues,
                ConditionExpression: 'attribute_exists(id)',
                ReturnValues: 'ALL_NEW'
            }));

            return result.Attributes as AuthorizationCodeCdsTransaction
        } catch (error: any) {
            return null
        }
    }

    async updateAuthorizationCodeRideSharingTransaction(id: string, authorizationCodeRideSharingTransaction: Partial<AuthorizationCodeRideSharingTransaction>): Promise<AuthorizationCodeRideSharingTransaction | null> {
        const updateExpression = Object.keys(authorizationCodeRideSharingTransaction)
            .map(key => `#${key} = :${key}`)
            .join(', ');

        const expressionAttributeNames = Object.keys(authorizationCodeRideSharingTransaction)
            .reduce((acc, key) => ({ ...acc, [`#${key}`]: key }), {});

        const expressionAttributeValues = Object.entries(authorizationCodeRideSharingTransaction)
            .reduce((acc, [key, value]) => ({ ...acc, [`:${key}`]: value }), {});

        try {
            const result = await this.docClient.send(new UpdateCommand({
                TableName: this.tableName,
                Key: { id },
                UpdateExpression: `SET ${updateExpression}`,
                ExpressionAttributeNames: expressionAttributeNames,
                ExpressionAttributeValues: expressionAttributeValues,
                ConditionExpression: 'attribute_exists(id)',
                ReturnValues: 'ALL_NEW'
            }));

            return result.Attributes as AuthorizationCodeRideSharingTransaction
        } catch (error: any) {
            return null
        }
    }

    async deleteAuthorizationCodeCdsTransaction(id: string): Promise<AuthorizationCodeCdsTransaction | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.tableName,
            Key: { id },
            ReturnValues: 'ALL_OLD'
        }));


        if (result.Attributes) {
            const authorizationCodeCdsTransaction = result.Attributes as AuthorizationCodeCdsTransaction

            // Only clear the phone-indexed slot if it still points to the transaction being
            // removed (R13), so a session cannot delete another session's slot.
            await this.deleteAuthorizationCodeCdsTransactionByPhoneNumber(authorizationCodeCdsTransaction.phoneNumber, authorizationCodeCdsTransaction.id)

            if (authorizationCodeCdsTransaction.connectionId) {
                //By connectionId
                await this.deleteCdsConnectionControl(authorizationCodeCdsTransaction.connectionId)

                //By transactionId
                await this.deleteCdsConnectionControl(authorizationCodeCdsTransaction.id)
            }
            return result.Attributes as AuthorizationCodeCdsTransaction;
        }
        return null;
    }

    async getLongS3UrlCdsTransaction(id: string): Promise<string | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id },
            ProjectionExpression: 'longS3Url'
        }));

        if (result.Item) {
            return (result.Item as AuthorizationCodeCdsTransaction).longS3Url
        }
        return null
    }

    async createTransaction(authorizationCodeTransaction: AuthorizationCodeTransaction): Promise<AuthorizationCodeTransaction> {
        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: authorizationCodeTransaction
        }));
        return authorizationCodeTransaction;
    }

    async createRideSharingTransaction(authorizationCodeRideSharingTransaction: AuthorizationCodeRideSharingTransaction): Promise<AuthorizationCodeRideSharingTransaction> {
        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: authorizationCodeRideSharingTransaction
        }));
        return authorizationCodeRideSharingTransaction;
    }

    async createQRCodeTransaction(authorizationCodeQRCodeTransaction: AuthorizationCodeQRCodeTransaction): Promise<AuthorizationCodeQRCodeTransaction> {
        authorizationCodeQRCodeTransaction.id = `#QRCODE_${authorizationCodeQRCodeTransaction.id}`
        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: authorizationCodeQRCodeTransaction
        }));
        return authorizationCodeQRCodeTransaction;
    }

    async getTransaction(id: string): Promise<AuthorizationCodeTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id },
        }));
        return result.Item as AuthorizationCodeTransaction || null;
    }

    async getRideSharingTransaction(id: string): Promise<AuthorizationCodeRideSharingTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id },
        }));
        return result.Item as AuthorizationCodeRideSharingTransaction || null;
    }

    async deleteTransaction(id: string): Promise<AuthorizationCodeTransaction | null> {
        if (id.startsWith('CDS_')) {
            return await this.deleteAuthorizationCodeCdsTransaction(id);
        }

        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.tableName,
            Key: { id },
            ReturnValues: 'ALL_OLD'
        }));

        if (result.Attributes) {
            return result.Attributes as AuthorizationCodeTransaction;
        }
        return null;
    }

    async getQRCodeTransaction(id: string): Promise<AuthorizationCodeQRCodeTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id: `#QRCODE_${id}` }
        }));
        return result.Item as AuthorizationCodeQRCodeTransaction || null;
    }

    async updateTransaction(transactionId: string, authorizationCode: string): Promise<void> {
        await this.docClient.send(new UpdateCommand({
            TableName: this.tableName,
            Key: { id: transactionId },
            UpdateExpression: 'SET authorizationCode = :authorizationCode',
            ExpressionAttributeValues: {
                ':authorizationCode': authorizationCode
            },
            ConditionExpression: 'attribute_exists(id)',
            ReturnValues: 'UPDATED_NEW'
        }));
    }

    async getUserScopeTransaction(phoneNumber: string): Promise<AuthorizationCodeUserScopeTransaction | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id: `#SCOPE_${phoneNumber}` }
        }));
        return result.Item as AuthorizationCodeUserScopeTransaction || null;
    }

    async createUserScopeTransaction(options: {
        phoneNumber: string
        transactionId: string
        scope: string
    }): Promise<AuthorizationCodeUserScopeTransaction> {
        const expiresInSeconds = 43200 * 60 //43200 minutes ahead (30 days), in seconds. This must exist until the refresh token is valid
        const ttl = ~~(Date.now() / 1000 + expiresInSeconds);

        const userScopeTransaction: AuthorizationCodeUserScopeTransaction = {
            id: `#SCOPE_${options.phoneNumber}`,
            transactionId: options.transactionId,
            scope: options.scope,
            ttl: ttl
        }

        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: userScopeTransaction
        }));
        return userScopeTransaction;
    }

    async deleteUserScopeTransaction(phoneNumber: string): Promise<AuthorizationCodeUserScopeTransaction | null> {
        const result = await this.docClient.send(new DeleteCommand({
            TableName: this.tableName,
            Key: { id: `#SCOPE_${phoneNumber}` },
            ReturnValues: 'ALL_OLD'
        }));

        if (result.Attributes) {
            return result.Attributes as AuthorizationCodeUserScopeTransaction;
        }
        return null;
    }
}