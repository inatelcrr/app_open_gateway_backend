import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource';
import { Amplify } from 'aws-amplify';
import { Logger } from "@aws-lambda-powertools/logger";
import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/account-deletion';
import { CognitoIdentityProviderClient, AdminDeleteUserCommand } from "@aws-sdk/client-cognito-identity-provider";
import { extractUserId } from "../services/extract-user-id";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'AccountDeletionHandler'
const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(
    env,
);

Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>({ authMode: 'iam' });
const cognitoClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });

class AccountDeletionHandler {
    async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
        const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

        if (event.httpMethod === 'OPTIONS') {
            return { statusCode: 200, headers: corsHeaders, body: "" };
        }

        try {
            if (event.httpMethod !== 'DELETE') {
                return {
                    statusCode: 405,
                    headers: corsHeaders,
                    body: JSON.stringify({ error: "Method Not Allowed" })
                };
            }

            logger.info(`Starting Account Deletion Process...`);
            const userId = extractUserId(event);

            await this.deleteUserData(userId);
            await this.deleteCognitoUser(userId);

            logger.info(`User account with ID ${userId} deleted successfully`);

            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({ message: "Account deleted successfully" })
            };
        } catch (error) {
            logger.error(`Error during account deletion: ${(error as Error).message}`, { error });
            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ error: "Internal Server Error" })
            };
        }
    }

    private async deleteCognitoUser(userId: string): Promise<void> {
        const userPoolId = process.env.AMPLIFY_AUTH_USERPOOL_ID;
        
        if (!userPoolId) {
            throw new Error("User Pool ID not found in environment variables");
        }

        const command = new AdminDeleteUserCommand({
            UserPoolId: userPoolId,
            Username: userId
        });

        await cognitoClient.send(command);
        logger.info(`Cognito user ${userId} deleted successfully`);
    }

    private async deleteUserData(userId: string): Promise<void> {
        const { data: userDevices } = await client.models.AssociatedDevices.list({
            owner: userId 
        });

        if (userDevices) {
            for (const device of userDevices) {
                const { data: operations } = await client.models.Operations.list({
                    phoneNumber: device.phoneNumber
                });
                
                if (operations) {
                    for (const operation of operations) {
                        await client.models.Operations.delete({
                            phoneNumber: operation.phoneNumber,
                            createdAt: operation.createdAt
                        });
                    }
                }
            }

            for (const device of userDevices) {
                await client.models.AssociatedDevices.delete({
                    owner: device.owner,
                    phoneNumber: device.phoneNumber
                });
            }
        }

        const { data: tempEvents } = await client.models.OpenGatewayTempEvents.list({
            owner: userId
        });
        
        if (tempEvents) {
            for (const event of tempEvents) {
                await client.models.OpenGatewayTempEvents.delete({
                    owner: event.owner,
                    createdAt: event.createdAt
                });
            }
        }

        const { data: userRegistrations } = await client.models.UserCompleteRegistration.get({id: userId})
        
        if (userRegistrations) {
            await client.models.UserCompleteRegistration.delete({
                id: userId
            });
        }
    }
}

const accountDeletionHandler = new AccountDeletionHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return accountDeletionHandler.handle(event);
};