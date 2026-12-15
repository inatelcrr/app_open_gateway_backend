import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { CognitoIdentityProviderClient, AdminGetUserCommand } from "@aws-sdk/client-cognito-identity-provider";
import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';


export class UserPhoneInfoException extends Error {
    readonly userPhoneInfoId?: string

    constructor(message: string, userPhoneInfoId?: string) {
        super(message)
        this.userPhoneInfoId = userPhoneInfoId
    }
}

export type UserPhoneInfoBlockedReason = 'NONE' | 'TOO_MANY_ATTEMPTS';
export type UserPhoneInfoGrantedScope = 'READ' | 'READ_WRITE';

export interface AuthenticatedUserInfo {
    userId?: string
    phone_number?: string
}

export interface UserPhoneInfo {
    id: string;
    phoneNumber: string;
    group: string
    mobileCarrier: string;
    isBlocked: boolean;
    blockedReason: UserPhoneInfoBlockedReason;
    createdAt: number;
    grantedScope?: UserPhoneInfoGrantedScope;
    latestOpenGatewayVerification?: number;
    isSimSwapValid?: boolean,
    latestSimSwapChange?: number,
    isDeviceSwapValid?: boolean,
    latestDeviceSwap?: number,
    isNumberVerificationValid?: boolean,
}

export interface UserPhoneInfoApiResponse {
    id: string;
    phoneNumber: string;
    group: string
    mobileCarrier: string;
    isBlocked: boolean;
    blockedReason: UserPhoneInfoBlockedReason;
    createdAt: number;
    grantedScope?: UserPhoneInfoGrantedScope;
    latestOpenGatewayVerification?: number;
    isSimSwapValid?: boolean,
    latestSimSwapChange?: number,
    isDeviceSwapValid?: boolean,
    latestDeviceSwap?: number,
    isNumberVerificationValid?: boolean,
}

export interface KycMatchDataValidationModel {
    content: string,
    match: boolean,
    matchScore: number,
    isApproved: boolean,
    isChecked: boolean,
    isAvailable: boolean,
}

export interface KycMatchModel {
    id: string,
    validatedAt: number,
    idDocument?: KycMatchDataValidationModel,
    name?: KycMatchDataValidationModel,
    givenName?: KycMatchDataValidationModel,
    address?: KycMatchDataValidationModel,
    streetName?: KycMatchDataValidationModel,
    streetNumber?: KycMatchDataValidationModel,
    postalCode?: KycMatchDataValidationModel,
    region?: KycMatchDataValidationModel,
    locality?: KycMatchDataValidationModel,
    country?: KycMatchDataValidationModel,
    email?: KycMatchDataValidationModel,
    birthdate?: KycMatchDataValidationModel,
    gender?: KycMatchDataValidationModel,
    houseNumberExtension?: KycMatchDataValidationModel,
    familyName?: KycMatchDataValidationModel,
    nameKanaHankaku?: KycMatchDataValidationModel,
    nameKanaZenkaku?: KycMatchDataValidationModel,
    middleNames?: KycMatchDataValidationModel,
    familyNameAtBirth?: KycMatchDataValidationModel,
    [key: string]: any,
}

export interface EncryptedKycMatchModel {
    id: string;
    validatedAt: number;
    encryptedData?: string;
    [key: string]: string | number | undefined;
}

const fields = [
    'idDocument', 'name', 'givenName', 'address', 'streetName', 'streetNumber',
    'postalCode', 'region', 'locality', 'country', 'email', 'birthdate',
    'gender', 'houseNumberExtension', 'familyName', 'nameKanaHankaku',
    'nameKanaZenkaku', 'middleNames', 'familyNameAtBirth'
];

export class UserPhoneInfoService {
    private docClient: DynamoDBDocumentClient;
    private tableName: string;
    private KYC_MATCH_TABLE_NAME?: string
    private cognitoIdentityProviderClient: CognitoIdentityProviderClient
    private kmsClient: KMSClient

    private constructor(tableName: string, docClient: DynamoDBDocumentClient, cognitoIdentityProviderClient: CognitoIdentityProviderClient, kmsClient: KMSClient, kycMatchTableName?: string | undefined) {
        this.docClient = docClient
        this.tableName = tableName;
        this.KYC_MATCH_TABLE_NAME = kycMatchTableName
        this.cognitoIdentityProviderClient = cognitoIdentityProviderClient
        this.kmsClient = kmsClient
    }

    static create(tableName: string, region: string, kycMatchTableName?: string | undefined): UserPhoneInfoService {
        const ddbClient = new DynamoDBClient({
            maxAttempts: 2,
            region: region,
        });

        const docClient = DynamoDBDocumentClient.from(ddbClient, {
            marshallOptions: { removeUndefinedValues: true }
        });

        const cognitoIdentityProviderClient = new CognitoIdentityProviderClient()

        const kmsClient = new KMSClient({
            maxAttempts: 2,
            region: region,
        });

        return new UserPhoneInfoService(tableName, docClient, cognitoIdentityProviderClient, kmsClient, kycMatchTableName);
    }

    async getAuthenticatedUserInfo(userPoolId: string, username: string): Promise<AuthenticatedUserInfo> {
        const command = new AdminGetUserCommand({
            UserPoolId: userPoolId,
            Username: username
        });

        const user = await this.cognitoIdentityProviderClient.send(command)

        const phone_number = user.UserAttributes?.find(attribute => attribute.Name === 'phone_number')
        const userId = user.UserAttributes?.find(attribute => attribute.Name === 'sub')

        return {
            phone_number: phone_number?.Value,
            userId: userId?.Value
        }
    }

    async createUserPhoneInfo(userPhoneInfo: UserPhoneInfo): Promise<UserPhoneInfo> {
        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: userPhoneInfo
        }));
        return userPhoneInfo;
    }

    async updateUserPhoneInfo(id: string, updates: Partial<UserPhoneInfo>): Promise<UserPhoneInfo> {
        const updateExpression = Object.keys(updates)
            .map(key => `#${key} = :${key}`)
            .join(', ');

        const expressionAttributeNames = Object.keys(updates)
            .reduce((acc, key) => ({ ...acc, [`#${key}`]: key }), {});

        const expressionAttributeValues = Object.entries(updates)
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

            return result.Attributes as UserPhoneInfo;
        } catch (error: any) {
            if (error.name === 'ConditionalCheckFailedException') {
                throw new UserPhoneInfoException("User phone info not found", id);
            }
            throw error;
        }
    }

    async getUserPhoneInfo(id: string): Promise<UserPhoneInfo | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { id },
        }));
        return result.Item as UserPhoneInfo || null;
    }

    async deleteUserPhoneInfo(id: string): Promise<UserPhoneInfo> {
        const command = new DeleteCommand({
            TableName: this.tableName,
            Key: {
                id: id
            },
            ReturnValues: "ALL_OLD"
        });
        const data = await this.docClient.send(command)

        if (data.Attributes) {
            return data.Attributes as UserPhoneInfo
        } else {
            throw new UserPhoneInfoException("User phone info not found", id)
        }
    }

    async getKycMatchModel(id: string): Promise<KycMatchModel | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.KYC_MATCH_TABLE_NAME!,
            Key: { id }
        }));

        if (!result.Item) {
            return null
        }

        return await this.decryptKycMatchModel(result.Item as EncryptedKycMatchModel);
    };

    async persistKycMatchModel(kycMatchModel: KycMatchModel, kmsKeyId: string): Promise<KycMatchModel> {
        const encryptedModel = await this.encryptKycMatchModel(kycMatchModel, kmsKeyId);

        await this.docClient.send(new PutCommand({
            TableName: this.KYC_MATCH_TABLE_NAME!,
            Item: encryptedModel
        }));

        return kycMatchModel;
    }

    async encryptKycMatchModel(model: KycMatchModel, kmsKeyId: string): Promise<EncryptedKycMatchModel> {
        const dataToEncrypt: Record<string, any> = {
            validatedAt: model.validatedAt
        };

        fields.forEach((field) => {
            if (model[field] !== undefined) {
                dataToEncrypt[field] = model[field];
            }
        });

        const encryptedData = await this.encrypt(JSON.stringify(dataToEncrypt), kmsKeyId);

        return {
            id: model.id,
            validatedAt: model.validatedAt,
            encryptedData
        };
    };

    async decryptKycMatchModel(encryptedModel: EncryptedKycMatchModel): Promise<KycMatchModel> {
        if (!encryptedModel.encryptedData) {
            throw new Error('Encrypted data not found');
        }

        const decryptedString = await this.decrypt(encryptedModel.encryptedData);
        const decryptedData = JSON.parse(decryptedString);

        return {
            id: encryptedModel.id,
            ...decryptedData
        };
    };

    async encrypt(data: string, kmsKeyId: string): Promise<string> {
        const result = await this.kmsClient.send(new EncryptCommand({
            KeyId: kmsKeyId,
            Plaintext: Buffer.from(data)
        }));
        return Buffer.from(result.CiphertextBlob!).toString('base64');
    };

    async decrypt(encryptedData: string): Promise<string> {
        const result = await this.kmsClient.send(new DecryptCommand({
            CiphertextBlob: Buffer.from(encryptedData, 'base64')
        }));
        return Buffer.from(result.Plaintext!).toString();
    };
}
