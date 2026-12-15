import { CognitoIdentityProviderClient, AdminEnableUserCommand } from "@aws-sdk/client-cognito-identity-provider";
import { AttributeValue, Context, DynamoDBStreamEvent } from "aws-lambda";
import { Logger } from '@aws-lambda-powertools/logger';
import { UserPhoneInfoService } from 'userphoneinfolayer'
import { BlockageType, TokenBucket } from 'throttlinglayer'

const logger = new Logger({
    serviceName: "ThrottleDdbStreamingConsumer"
});

const MOBILE_USER_POOL_ID = process.env.MOBILE_USER_POOL_ID!
const WEB_USER_POOL_ID = process.env.WEB_USER_POOL_ID!

const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION })

const userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_PHONE_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
);

export async function handler(event: DynamoDBStreamEvent, context: Context): Promise<void> {
    const promises: Promise<void>[] = []

    logger.info(`Processing ${event.Records.length} records...`)
    event.Records.forEach((record) => {
        logger.info(`EventName - ${record.eventName}`)
        if (record.eventName === 'REMOVE') {
            logger.info(`Processing REMOVE event for user ${record.dynamodb!.OldImage!.id.S!}`)
            promises.push(processExpiredThrottleInfo(record.dynamodb!.OldImage!))
        }
    })

    await Promise.all(promises)
}

async function processExpiredThrottleInfo(expiredThrottleInfoImage: { [key: string]: AttributeValue }) {
    const tokenBucket: TokenBucket = {
        id: expiredThrottleInfoImage.id.S!,
        blockageType: expiredThrottleInfoImage.blockageType.S! as BlockageType,
        resource: "",
        tokens: 0,
        lastRefill: 0,
        violations: 0,
        tempBlockUntil: 0,
        permanentlyBlocked: false,
        ttl: 0,

        /*
        resource: expiredThrottleInfoImage.resource.S!,
        tokens: Number(expiredThrottleInfoImage.tokens.N!),
        lastRefill: Number(expiredThrottleInfoImage.lastRefill.N!),
        violations: Number(expiredThrottleInfoImage.violations.N!),
        tempBlockUntil: expiredThrottleInfoImage.tempBlockUntil != null ? Number(expiredThrottleInfoImage.tempBlockUntil.N!) : 0,
        permanentlyBlocked: expiredThrottleInfoImage.permanentlyBlocked != null ? expiredThrottleInfoImage.permanentlyBlocked.BOOL : false,
        ttl: Number(expiredThrottleInfoImage.ttl.N!),
        */
    };

    const userId = tokenBucket.id.split('#')[0]
    const userPoolId = tokenBucket.id.split('#')[1]

    if (userId.startsWith("PHONE_NUMBER_")) {
        return
    }

    // The throttling table is shared by every API behind the token bucket. This consumer's IAM
    // only covers the mobile and web pools; a bucket from any other pool (e.g. the dashboard
    // admin pool, which never disables users) has no disabled user to re-enable, and calling
    // AdminEnableUser would just fail with AccessDenied and fill the DLQ. Fail closed: skip it.
    if (userPoolId !== MOBILE_USER_POOL_ID && userPoolId !== WEB_USER_POOL_ID) {
        return
    }

    const isMobileUser = userPoolId === MOBILE_USER_POOL_ID

    if ((tokenBucket.blockageType === BlockageType.PERMANENT) || (tokenBucket.blockageType === BlockageType.TEMPORARILY)) {
        logger.info(`Re-enabling the user ${tokenBucket.id} at the user pool.`)
        await cognitoIdentityProviderClient.send(new AdminEnableUserCommand({
            Username: userId,
            UserPoolId: userPoolId,
        }))

        if (isMobileUser) {
            logger.info('Mobile user detected. Unblocking the user at the user info table.')
            await userPhoneInfoService.updateUserPhoneInfo(userId, {
                isBlocked: false,
                blockedReason: 'NONE'
            })
        }
    }
}