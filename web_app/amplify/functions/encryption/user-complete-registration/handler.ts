import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { KMSClient } from '@aws-sdk/client-kms';
import { DynamoDBDocumentClient, GetCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { decrypt, encrypt } from '../../services/encryption-functions';
import { isValidCpf } from '../../services/cpf-validation';

const dynamodb = new DynamoDBClient({
    maxAttempts: 2,
    region: process.env.AWS_REGION,
});

const kmsClient = new KMSClient({
    maxAttempts: 2,
    region: process.env.AWS_REGION,
});

const docClient = DynamoDBDocumentClient.from(dynamodb, {
    marshallOptions: { removeUndefinedValues: true }
});

const tableName = process.env.TABLE_NAME;

const kmsKeyId = process.env.KMS_KEY_ID;

interface KycMatchData {
    content: string;
    match: boolean;
    matchScore: number;
    isApproved: boolean;
    isChecked: boolean;
    isAvailable: boolean;
}

interface UserCompleteRegistration {
    id: string;
    owner?: string;
    phoneNumber: string;
    idDocument?: KycMatchData | null;
    name?: KycMatchData | null;
    givenName?: KycMatchData | null;
    address?: KycMatchData | null;
    streetName?: KycMatchData | null;
    streetNumber?: KycMatchData | null;
    postalCode?: KycMatchData | null;
    region?: KycMatchData | null;
    locality?: KycMatchData | null;
    country?: KycMatchData | null;
    email?: KycMatchData | null;
    birthdate?: KycMatchData | null;
    gender?: KycMatchData | null;
    houseNumberExtension?: KycMatchData | null;
    familyName?: KycMatchData | null;
    nameKanaHankaku?: KycMatchData | null;
    nameKanaZenkaku?: KycMatchData | null;
    middleNames?: KycMatchData | null;
    familyNameAtBirth?: KycMatchData | null;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: any;
}

interface EncryptedUserCompleteRegistration {
    id: string;
    owner?: string;
    phoneNumber?: string;
    encryptedData?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: string | undefined;
}

interface LambdaEvent {
  info?: {
    fieldName: string;
  };
  fieldName?: string;
  arguments: {
    input?: UserCompleteRegistration;
    id?: string;
    limit?: number;
    nextToken?: string;
    [key: string]: unknown;
  };
  identity?: {
    sub: string;
    issuer: string;
    username: string;
    claims: any;
    sourceIp: string[];
    defaultAuthStrategy: string;
    groups: string[] | null;
  };
}

const fields = [
    'idDocument', 'name', 'givenName', 'address', 'streetName', 'streetNumber',
    'postalCode', 'region', 'locality', 'country', 'email', 'birthdate',
    'gender', 'houseNumberExtension', 'familyName', 'nameKanaHankaku',
    'nameKanaZenkaku', 'middleNames', 'familyNameAtBirth'
];

export const handler = async (event: LambdaEvent) => {
    if (!tableName) {
        throw new Error('TABLE_NAME not configured. Please check the TABLE_NAME environment variable...');
    }

    if (!kmsKeyId) {
        throw new Error('KMS Key ID not configured. Please check the KMS_KEY_ID environment variable.');
    }

    try {
        const fieldName = event.info?.fieldName || event.fieldName;
        const args = event.arguments;

        if (!fieldName) {
            console.error('Missing fieldName in event');
            throw new Error('Invalid event structure');
        }

        switch (fieldName) {
            case 'createUserCompleteRegistrationResolver': {
                const input = args.input;
                if (!input) {
                    throw new Error('Input is required');
                }
                
                const userId = event.identity?.sub || event.identity?.claims?.sub || input.owner;

                if (!userId) {
                    throw new Error('User ID not found in identity');
                }

                // R14: validate the CPF on the server, never trusting front-end validation.
                const cpf = input.idDocument?.content;
                if (cpf !== undefined && cpf !== null && cpf !== '' && !isValidCpf(String(cpf))) {
                    throw new Error('Invalid idDocument (CPF)');
                }

                const now = new Date().toISOString();
                const newUserCompleteRegistration: UserCompleteRegistration = {
                    ...input,
                    id: userId,
                    owner: userId,
                    createdAt: now,
                    updatedAt: now
                };

                const encryptedUserCompleteRegistration = await encryptItem(newUserCompleteRegistration);

                await docClient.send(new PutCommand({
                    TableName: tableName,
                    Item: encryptedUserCompleteRegistration
                }));

                return newUserCompleteRegistration;
            }

            case 'updateUserCompleteRegistrationResolver': {
                const input = args.input;
                if (!input) {
                    throw new Error('Input is required');
                }
                
                const userId = event.identity?.sub || event.identity?.claims?.sub || input.owner;
                if (!userId) {
                    throw new Error('User ID not found in identity');
                }

                // R14: validate the CPF on the server, never trusting front-end validation.
                const updateCpf = input.idDocument?.content;
                if (updateCpf !== undefined && updateCpf !== null && updateCpf !== '' && !isValidCpf(String(updateCpf))) {
                    throw new Error('Invalid idDocument (CPF)');
                }
                
                const { id, ...updateFields } = input;

                if (!id) {
                    throw new Error("ID is required for update.");
                }

                if (id !== userId) {
                    throw new Error("Authorization error: You can only update your own record.");
                }

                const getResult = await docClient.send(new GetCommand({ TableName: tableName, Key: { id } }));
                if (!getResult.Item) {
                    throw new Error(`Item with id ${id} not found.`);
                }
  
                const decryptedItem = await decryptItem(getResult.Item as EncryptedUserCompleteRegistration);

                const itemToUpdate: UserCompleteRegistration = {
                    ...decryptedItem,
                    ...updateFields,
                    owner: userId,
                    updatedAt: new Date().toISOString(),
                };

                const encryptedForUpdate = await encryptItem(itemToUpdate);

                await docClient.send(new PutCommand({
                    TableName: tableName,
                    Item: encryptedForUpdate
                }));

                return itemToUpdate;
            }

            case 'deleteUserCompleteRegistrationResolver': {
                const { id } = args;
                if (!id) {
                    throw new Error("ID is required for deletion.");
                }
                const userId = event.identity?.sub || event.identity?.claims?.sub || id;
                if (!userId) {
                    throw new Error('User ID not found in identity');
                }
                if (id !== userId) {
                    throw new Error("Authorization error: You can only delete your own record.");
                }

                const getResult = await docClient.send(new GetCommand({ TableName: tableName, Key: { id } }));
                if (!getResult.Item) {
                    console.log(`Item with id ${id} not found for deletion.`);
                    return null;
                }

                await docClient.send(new DeleteCommand({ TableName: tableName, Key: { id } }));

                const decryptedDeletedItem = await decryptItem(getResult.Item as EncryptedUserCompleteRegistration);
                console.log(`UserCompleteRegistration with id ${id} deleted successfully.`);
                return decryptedDeletedItem;
            }

            case 'getUserCompleteRegistrationResolver': {
                const { id } = args;
                const userId = event.identity?.sub || event.identity?.claims?.sub || id;
                if (!userId) {
                    throw new Error('User ID not found in identity');
                }
                if (id !== userId) {
                    throw new Error("Authorization error: You can only get your own record.");
                }
                const getResult = await docClient.send(new GetCommand({ TableName: tableName, Key: { id } }));

                if (!getResult.Item) {
                    return null;
                }
                return await decryptItem(getResult.Item as EncryptedUserCompleteRegistration);
            }
            
            case 'listUserCompleteRegistrationResolvers': {
                if (!event.identity) {
                    console.log('User not authenticated, returning empty list.');
                    return { items: [], nextToken: null };
                }
                const userId = event.identity.sub || event.identity.claims?.sub || event.identity.username;
                if (!userId) {
                    console.log('User ID not found in identity, returning empty list.');
                    return { items: [], nextToken: null };
                }

                const getResult = await docClient.send(new GetCommand({
                    TableName: tableName,
                    Key: { id: userId }
                }));

                if (!getResult.Item) {
                    return { items: [], nextToken: null };
                }

                const decryptedItem = await decryptItem(getResult.Item as EncryptedUserCompleteRegistration);

                return { items: [decryptedItem], nextToken: null };
            }

            case 'onCreateUserCompleteRegistrationCustom':
            case 'onUpdateUserCompleteRegistrationCustom':
            case 'onDeleteUserCompleteRegistrationCustom': {
                return null;
            }

            default:
                throw new Error(`Field not found: ${fieldName}`);
        }
    } catch (error) {
        console.error('Error processing request:', error);
        throw error;
    }
};

const encryptItem = async (item: UserCompleteRegistration): Promise<EncryptedUserCompleteRegistration> => {
    const dataToEncrypt: Record<string, any> = {
        phoneNumber: item.phoneNumber
    };

    fields.forEach((field) => {
        if (item[field] !== undefined) {
            dataToEncrypt[field] = item[field];
        }
    });

    const encryptedData = await encrypt(kmsClient, kmsKeyId!, JSON.stringify(dataToEncrypt));

    return {
        id: item.id,
        owner: item.owner,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        encryptedData
    };
};

const decryptItem = async (encryptedItem: EncryptedUserCompleteRegistration): Promise<UserCompleteRegistration> => {
    if (!encryptedItem.encryptedData) {
        throw new Error('Encrypted data not found');
    }

    const decryptedString = await decrypt(kmsClient, encryptedItem.encryptedData);
    const decryptedData = JSON.parse(decryptedString);

    return {
        id: encryptedItem.id,
        owner: encryptedItem.owner,
        phoneNumber: decryptedData.phoneNumber,
        createdAt: encryptedItem.createdAt,
        updatedAt: encryptedItem.updatedAt,
        ...decryptedData
    };
};