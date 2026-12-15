import { Context, PreAuthenticationTriggerEvent } from "aws-lambda"
import { Logger } from '@aws-lambda-powertools/logger';
import { UserPhoneInfoService } from 'userphoneinfolayer'

const logger = new Logger({
    serviceName: "CustomAuthentication"
});

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

export const handler = async (event: PreAuthenticationTriggerEvent, context: Context): Promise<PreAuthenticationTriggerEvent> => {
    logger.info('Starting pre authentication handler...')

    const userPhoneInfo = await userPhoneInfoService.getUserPhoneInfo(event.userName)
    if (!userPhoneInfo) {
        logger.info('User phone info not found')
        throw new Error('User phone info not found')
    } else {
        logger.info('User phone info found')
        if (userPhoneInfo.isBlocked) {
            throw new Error("User phone is blocked");
        }
    }

    return event;
};
