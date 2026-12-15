import { CognitoIdentityProviderClient, AdminUserGlobalSignOutCommand } from "@aws-sdk/client-cognito-identity-provider";
import { Logger } from '@aws-lambda-powertools/logger';
import { SQSEvent, SQSRecord } from 'aws-lambda';
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { BlockageType, ThrottleEvent } from 'throttlinglayer'
import { CloudWatchClient, MetricDatum, MetricDatum$, PutMetricDataCommand } from "@aws-sdk/client-cloudwatch";

const logger = new Logger({
    serviceName: "ThrottleEventsHandler"
});

const MOBILE_USER_POOL_ID = process.env.MOBILE_USER_POOL_ID!

const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION })

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

const cloudwatchClient = new CloudWatchClient({ region: process.env.AWS_REGION });

export const handler = async (event: SQSEvent): Promise<void> => {
    const promises: Promise<void>[] = []

    logger.info(`Processing ${event.Records.length} records...`)
    event.Records.forEach((record) => {
        promises.push(processMessage(record))
    })

    await Promise.all(promises)
};

async function processMessage(record: SQSRecord): Promise<void> {
    logger.info('Processing message.');

    const throttleEvent: ThrottleEvent = JSON.parse(record.body);

    // The PHONE_NUMBER_ prefix lives in userId (bucket key is `${userId}#${userPoolId}`),
    // never in userPoolId. Phone-keyed buckets do not map to a Cognito user, so skip them.
    if (throttleEvent.userId.startsWith("PHONE_NUMBER_")) {
        return
    }

    // Fail closed: only act on events for the known mobile user pool. Any other userPoolId
    // (e.g. the arbitrary "AUTHORIZATION_1" tokens used by phone-keyed buckets) must never
    // reach the Cognito admin APIs with an invalid pool id.
    if (throttleEvent.userPoolId !== MOBILE_USER_POOL_ID) {
        logger.warn('Unexpected user pool id. Skipping admin calls.', {
            userPoolId: throttleEvent.userPoolId
        })
        return
    }

    // Only a permanent blockage warrants acting on the user. Temporary blockages
    // are already enforced by the token bucket itself, so acting here would let an
    // unauthenticated attacker lock out any user by merely exhausting the bucket.
    if (throttleEvent.blockageType !== BlockageType.PERMANENT) {
        logger.info('Blockage is not permanent. Skipping user block.', {
            blockageType: throttleEvent.blockageType
        })
        return
    }

    logger.info('Blocking the user at the user info table.')
    await userPhoneInfoService.updateUserPhoneInfo(throttleEvent.userId, {
        isBlocked: true,
        blockedReason: 'TOO_MANY_ATTEMPTS'
    })

    // Revoke active sessions. The user remains enabled in the pool: the reversible
    // isBlocked flag (checked in preAuthentication) is what prevents re-authentication,
    // so recovery does not depend on an operator re-enabling the account.
    logger.info('Signing out the user from the user pool.')
    await cognitoIdentityProviderClient.send(new AdminUserGlobalSignOutCommand({
        UserPoolId: throttleEvent.userPoolId,
        Username: throttleEvent.userId
    }))
    logger.info('Message processed successfully.');

    await sendCloudWatchMetric()
}

async function sendCloudWatchMetric() {
    const metricDatum: MetricDatum = {
        MetricName: 'UserBlocked',
        Value: 1,
        Dimensions: [
            { Name: "Service", Value: "xGOpenGateway" },
        ],
    };

    const command = new PutMetricDataCommand({
        MetricData: [metricDatum],
        Namespace: 'OpenGateway',
    });

    logger.info('Sending metric to CloudWatch');
    try {
        await cloudwatchClient.send(command);
        logger.info('Metric sent to CloudWatch');
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        logger.error(errorMessage)
    }
}