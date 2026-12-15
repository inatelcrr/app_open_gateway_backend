import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DeleteCommand, DynamoDBDocumentClient, QueryCommand, QueryCommandOutput } from "@aws-sdk/lib-dynamodb";
import { CognitoIdentityProviderClient, AdminDeleteUserCommand } from "@aws-sdk/client-cognito-identity-provider";


export class DeleteUserPhoneService {
    private docClient: DynamoDBDocumentClient;
    private mobileOpenGatewayOperationsDdb2TableName: string;
    private userInfoDdbTableName: string;
    private kycMatchTableName: string;
    private amplifyOperationsTableName: string;
    private amplifyAssociatedDevicesTableName: string;
    private amplifyOpenGatewayTempEventsTableName: string;
    private amplifyUserCompleteRegistrationTableName: string;
    private demoMarketingDdbTableName: string;
    private cognitoIdentityProviderClient: CognitoIdentityProviderClient;

    private constructor(
        docClient: DynamoDBDocumentClient,
        mobileOpenGatewayOperationsDdb2TableName: string,
        userInfoDdbTableName: string,
        kycMatchTableName: string,
        amplifyOperationsTableName: string,
        amplifyAssociatedDevicesTableName: string,
        amplifyOpenGatewayTempEventsTableName: string,
        amplifyUserCompleteRegistrationTableName: string,
        demoMarketingDdbTableName: string,
        cognitoIdentityProviderClient: CognitoIdentityProviderClient,
    ) {
        this.docClient = docClient;
        this.mobileOpenGatewayOperationsDdb2TableName = mobileOpenGatewayOperationsDdb2TableName;
        this.userInfoDdbTableName = userInfoDdbTableName;
        this.kycMatchTableName = kycMatchTableName;
        this.amplifyOperationsTableName = amplifyOperationsTableName;
        this.amplifyAssociatedDevicesTableName = amplifyAssociatedDevicesTableName;
        this.amplifyOpenGatewayTempEventsTableName = amplifyOpenGatewayTempEventsTableName;
        this.amplifyUserCompleteRegistrationTableName = amplifyUserCompleteRegistrationTableName;
        this.demoMarketingDdbTableName = demoMarketingDdbTableName;
        this.cognitoIdentityProviderClient = cognitoIdentityProviderClient;
    }

    static create(
        mobileOpenGatewayOperationsDdb2TableName: string,
        userInfoDdbTableName: string,
        kycMatchTableName: string,
        amplifyOperationsTableName: string,
        amplifyAssociatedDevicesTableName: string,
        amplifyOpenGatewayTempEventsTableName: string,
        amplifyUserCompleteRegistrationTableName: string,
        demoMarketingDdbTableName: string,
        region: string
    ): DeleteUserPhoneService {
        const ddbClient = new DynamoDBClient({ maxAttempts: 2, region });
        const docClient = DynamoDBDocumentClient.from(ddbClient, {
            marshallOptions: { removeUndefinedValues: true }
        });
        return new DeleteUserPhoneService(
            docClient,
            mobileOpenGatewayOperationsDdb2TableName,
            userInfoDdbTableName,
            kycMatchTableName,
            amplifyOperationsTableName,
            amplifyAssociatedDevicesTableName,
            amplifyOpenGatewayTempEventsTableName,
            amplifyUserCompleteRegistrationTableName,
            demoMarketingDdbTableName,
            new CognitoIdentityProviderClient()
        );
    }

    async deleteUserPhone(phoneNumber: string, userId: string, userPoolId: string): Promise<void> {
        await Promise.allSettled([
            this.deleteUserInfo(userId),
            this.deleteMobileOpenGatewayOperationsDdb2Logs(phoneNumber),
            this.deleteKycMatch(userId),
            this.deleteAmplifyOperations(phoneNumber),
            this.deleteAmplifyAssociatedDevices(userId),
            this.deleteAmplifyOpenGatewayTempEvents(userId),
            this.deleteAmplifyUserCompleteRegistration(userId),
            this.deleteDemoMarketingData(phoneNumber),
        ]);
        await this.deleteCognitoUser(userPoolId, userId);
    }

    private async deleteMobileOpenGatewayOperationsDdb2Logs(phoneNumber: string): Promise<void> {
        let lastEvaluatedKey;
        do {
            const result: QueryCommandOutput = await this.docClient.send(new QueryCommand({
                TableName: this.mobileOpenGatewayOperationsDdb2TableName,
                KeyConditionExpression: 'phoneNumber = :phoneNumber',
                ExpressionAttributeValues: { ':phoneNumber': phoneNumber },
                ProjectionExpression: 'phoneNumber, createdAt',
                ExclusiveStartKey: lastEvaluatedKey
            }));
            await this.batchDelete(this.mobileOpenGatewayOperationsDdb2TableName, result.Items ?? []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);
    }

    // Operations (Amplify): PK=phoneNumber, SK=createdAt
    private async deleteAmplifyOperations(phoneNumber: string): Promise<void> {
        let lastEvaluatedKey;
        do {
            const result: QueryCommandOutput = await this.docClient.send(new QueryCommand({
                TableName: this.amplifyOperationsTableName,
                KeyConditionExpression: 'phoneNumber = :phoneNumber',
                ExpressionAttributeValues: { ':phoneNumber': phoneNumber },
                ProjectionExpression: 'phoneNumber, createdAt',
                ExclusiveStartKey: lastEvaluatedKey
            }));
            await this.batchDelete(this.amplifyOperationsTableName, result.Items ?? []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);
    }

    // AssociatedDevices (Amplify): PK=owner, SK=phoneNumber
    private async deleteAmplifyAssociatedDevices(userId: string): Promise<void> {
        let lastEvaluatedKey;
        do {
            const result: QueryCommandOutput = await this.docClient.send(new QueryCommand({
                TableName: this.amplifyAssociatedDevicesTableName,
                KeyConditionExpression: '#owner = :owner',
                ExpressionAttributeNames: { '#owner': 'owner' },
                ExpressionAttributeValues: { ':owner': userId },
                ProjectionExpression: '#owner, phoneNumber',
                ExclusiveStartKey: lastEvaluatedKey
            }));
            await this.batchDelete(this.amplifyAssociatedDevicesTableName, result.Items ?? []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);
    }

    // OpenGatewayTempEvents (Amplify): PK=owner, SK=createdAt
    private async deleteAmplifyOpenGatewayTempEvents(userId: string): Promise<void> {
        let lastEvaluatedKey;
        do {
            const result: QueryCommandOutput = await this.docClient.send(new QueryCommand({
                TableName: this.amplifyOpenGatewayTempEventsTableName,
                KeyConditionExpression: '#owner = :owner',
                ExpressionAttributeNames: { '#owner': 'owner' },
                ExpressionAttributeValues: { ':owner': userId },
                ProjectionExpression: '#owner, createdAt',
                ExclusiveStartKey: lastEvaluatedKey
            }));
            await this.batchDelete(this.amplifyOpenGatewayTempEventsTableName, result.Items ?? []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);
    }

    // UserCompleteRegistration (Amplify): PK=id
    private async deleteAmplifyUserCompleteRegistration(userId: string): Promise<void> {
        await this.docClient.send(new DeleteCommand({
            TableName: this.amplifyUserCompleteRegistrationTableName,
            Key: { id: userId },
        }));
    }

    // DemoMarketingDdb: DemoSubscription (pk=phoneNumber, sk="DEMO_SUBSCRIPTION") + DemoSubscriptionTag (pk=sourceTag, sk=sortKeyTag)
    private async deleteDemoMarketingData(phoneNumber: string): Promise<void> {
        const subscriptionResult = await this.docClient.send(new QueryCommand({
            TableName: this.demoMarketingDdbTableName,
            KeyConditionExpression: 'pk = :pk AND sk = :sk',
            ExpressionAttributeValues: { ':pk': phoneNumber, ':sk': 'DEMO_SUBSCRIPTION' },
        }));

        const subscription = subscriptionResult.Items?.[0];
        if (!subscription) {return;}

        const deleteRequests: Array<{ DeleteRequest: { Key: Record<string, unknown> } }> = [
            { DeleteRequest: { Key: { pk: subscription.pk, sk: subscription.sk } } }
        ];

        // Deletar o DemoSubscriptionTag relacionado (pk=sourceTag, sk=sortKeyTag)
        if (subscription.sourceTag && subscription.sortKeyTag) {
            deleteRequests.push({
                DeleteRequest: { Key: { pk: subscription.sourceTag, sk: subscription.sortKeyTag } }
            });
        }

        await this.docClient.send(new BatchWriteCommand({
            RequestItems: { [this.demoMarketingDdbTableName]: deleteRequests }
        }));
    }

    private async deleteUserInfo(userId: string): Promise<void> {
        await this.docClient.send(new DeleteCommand({
            TableName: this.userInfoDdbTableName,
            Key: { id: userId },
        }));
    }

    private async deleteKycMatch(userId: string): Promise<void> {
        await this.docClient.send(new DeleteCommand({
            TableName: this.kycMatchTableName,
            Key: { id: userId },
        }));
    }

    private async deleteCognitoUser(userPoolId: string, userId: string): Promise<void> {
        try {
            await this.cognitoIdentityProviderClient.send(new AdminDeleteUserCommand({
                UserPoolId: userPoolId,
                Username: userId
            }));
        } catch (error: any) {
            if (error.name !== 'UserNotFoundException') {throw error;}
        }
    }

    private async batchDelete(tableName: string, items: Record<string, unknown>[]): Promise<void> {
        if (items.length === 0) {return;}
        for (let i = 0; i < items.length; i += 25) {
            await this.docClient.send(new BatchWriteCommand({
                RequestItems: {
                    [tableName]: items.slice(i, i + 25).map(item => ({
                        DeleteRequest: { Key: item }
                    }))
                }
            }));
        }
    }
}
