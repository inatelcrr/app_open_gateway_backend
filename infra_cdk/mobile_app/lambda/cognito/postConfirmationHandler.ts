import { Context, PostConfirmationTriggerEvent } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { CarrierLookupService } from 'carrierlookuplayer'
import { CognitoIdentityProviderClient, AdminAddUserToGroupCommand } from "@aws-sdk/client-cognito-identity-provider";

const logger = new Logger({
    serviceName: "CustomAuthentication"
});

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const carrierLookupService = CarrierLookupService.create()

const cognitoClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });

export const handler = async (event: PostConfirmationTriggerEvent, context: Context): Promise<PostConfirmationTriggerEvent> => {
    logger.info('Starting post confirmation handler...')

    const phoneNumber = event.request.userAttributes.phone_number
    if (!phoneNumber) {
        logger.error('Phone number is required')
        throw new Error('Phone number is required')
    }

    logger.info('Adding new user to USER group')
    await cognitoClient.send(new AdminAddUserToGroupCommand({
        UserPoolId: event.userPoolId,
        Username: event.userName,
        GroupName: 'USER'
    }));

    logger.info('Getting carrier info for phone number')
    const carrierLookupResponse = await carrierLookupService.searchCarrierInfo({
        phoneNumber: phoneNumber
    })

    await userPhoneInfoService.createUserPhoneInfo({
        id: event.userName,
        phoneNumber: phoneNumber,
        mobileCarrier: carrierLookupResponse?.Carrier == null ? "UNKNOWN" : carrierLookupResponse.Carrier,
        isBlocked: false,
        blockedReason: 'NONE',
        createdAt: Date.now(),
        group: 'USER'
    })

    return event
}
