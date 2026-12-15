import { Context, PreTokenGenerationV2TriggerEvent } from "aws-lambda";
import { AuthorizationCodeTransactionService } from 'authorizationcodetransactionlayer';
import { Logger } from "@aws-lambda-powertools/logger";

const LOGGER_SERVICE_NAME = "CustomAuthentication"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

export const handler = async (event: PreTokenGenerationV2TriggerEvent, context: Context): Promise<PreTokenGenerationV2TriggerEvent> => {
    logger.info('Starting pre token generation handler.')

    if (event.version === '2' && (event.triggerSource === 'TokenGeneration_Authentication' || event.triggerSource == 'TokenGeneration_RefreshTokens')) {
        const userGroups = event.request.groupConfiguration?.groupsToOverride || [];
        const isAdmin = userGroups.includes('ADMIN');

        let scopes: string[] = []
        if (isAdmin) {
            scopes.push('admin', 'read', 'write')
        } else {
            const phoneNumber = event.request.userAttributes.phone_number;
            const userScopeTransaction = await authorizationCodeService.getUserScopeTransaction(phoneNumber)

            if (!userScopeTransaction) {
                logger.error('User scope transaction not found')
                throw new Error('User scope transaction not found')
            }

            scopes = userScopeTransaction.scope.split(',')

            if (scopes.includes('admin')) {
                logger.error('Unauthorized admin scope detected for USER')
                throw new Error('Unauthorized scope detected')
            }
        }
        event.response.claimsAndScopeOverrideDetails = {
            accessTokenGeneration: {
                scopesToAdd: scopes
            }
        };
    }

    return event;
};
