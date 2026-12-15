import { Context, PostAuthenticationTriggerEvent } from "aws-lambda";
import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({
    serviceName: "CustomAuthentication"
});

export const handler = async (event: PostAuthenticationTriggerEvent, context: Context): Promise<PostAuthenticationTriggerEvent> => {
    logger.info('Starting post authentication handler...')
    return event;
};