import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

export const encrypt = async (kmsClient: KMSClient, kmsKeyId: string, data: string): Promise<string> => {
    try {
        const result = await kmsClient.send(new EncryptCommand({
            KeyId: kmsKeyId!,
            Plaintext: Buffer.from(data)
        }));
        return Buffer.from(result.CiphertextBlob!).toString('base64');
    } catch (error) {
        console.error('KMS encryption error:', error);
        throw error;
    }
};

export const decrypt = async (kmsClient: KMSClient, encryptedData: string): Promise<string> => {
    const result = await kmsClient.send(new DecryptCommand({
        CiphertextBlob: Buffer.from(encryptedData, 'base64')
    }));
    return Buffer.from(result.Plaintext!).toString();
};