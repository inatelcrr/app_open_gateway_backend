import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

// Token bucket configuration
const BUCKET_CAPACITY = 100; // Max tokens
const REFILL_RATE = 10; // Tokens per minute
const TEMP_BLOCK_DURATION = 300; // 5 minutes in seconds
const PERM_BLOCK_THRESHOLD = 5; // Violations before permanent block

export enum BlockageType {
    ERROR = "ERROR",
    NONE = "NONE",
    TEMPORARILY = "TEMPORARILY",
    PERMANENT = "PERMANENT"
}

export interface ThrottlingApiResponse {
    message: string
    blockageType: BlockageType
}

interface TokenBucketKey {
    id: string; //userId#userPoolId
    resource: string;
}

export interface TokenBucket extends TokenBucketKey {
    tokens: number;
    lastRefill: number;
    violations: number;
    tempBlockUntil?: number;
    permanentlyBlocked?: boolean;
    blockageType: BlockageType;
    ttl: number
}

export interface ThrottleEvent {
    userId: string,
    userPoolId: string,
    resource: string,
    blockageType: BlockageType
}

export class ThrottlingService {
    private USER_THROTTLE_TABLE_NAME: string;
    private THROTTLE_EVENTS_QUEUE_URL: string;
    private dynamoClient: DynamoDBDocumentClient
    private sqsClient: SQSClient

    constructor(userThrottleTableName: string, throttleEventsQueueUrl: string) {
        this.USER_THROTTLE_TABLE_NAME = userThrottleTableName
        this.THROTTLE_EVENTS_QUEUE_URL = throttleEventsQueueUrl
        this.dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient());
        this.sqsClient = new SQSClient();
    }

    async checkTokenBucket(userId: string, userPoolId: string): Promise<BlockageType> {
        const now = Math.floor(Date.now() / 1000);

        const tokenBucketKey: TokenBucketKey = {
            id: `${userId}#${userPoolId}`,
            resource: "general"
        };

        try {
            const result = await this.dynamoClient.send(new GetCommand({
                TableName: this.USER_THROTTLE_TABLE_NAME,
                Key: tokenBucketKey
            }));

            let bucket: TokenBucket = {
                id: tokenBucketKey.id,
                resource: tokenBucketKey.resource,
                tokens: BUCKET_CAPACITY,
                lastRefill: now,
                violations: 0,
                blockageType: BlockageType.NONE,
                ttl: 0
            };

            if (result.Item) {
                bucket = result.Item as TokenBucket
            }

            // Check permanent block (runs for every existing bucket, not only when absent)
            if (bucket.permanentlyBlocked) {
                return BlockageType.PERMANENT;
            }

            // Check temporary block
            if (bucket.tempBlockUntil && now < bucket.tempBlockUntil) {
                return BlockageType.TEMPORARILY;
            }

            // Refill tokens
            const timePassed = now - bucket.lastRefill;
            const tokensToAdd = Math.floor(timePassed / 60) * REFILL_RATE;
            bucket.tokens = Math.min(BUCKET_CAPACITY, bucket.tokens + tokensToAdd);
            bucket.lastRefill = now;

            // Check if request can be processed
            if (bucket.tokens <= 0) {                
                // Rate limit exceeded
                bucket.violations++;

                if (bucket.violations >= PERM_BLOCK_THRESHOLD) {
                    bucket.permanentlyBlocked = true;
                    bucket.blockageType = BlockageType.PERMANENT
                    // Also advance tempBlockUntil so it does not keep the now-expired value
                    // from the previous (temporary) violation.
                    bucket.tempBlockUntil = now + TEMP_BLOCK_DURATION;
                } else {
                    bucket.blockageType = BlockageType.TEMPORARILY
                    bucket.tempBlockUntil = now + TEMP_BLOCK_DURATION;
                }

                const blockageType = bucket.permanentlyBlocked ? BlockageType.PERMANENT : BlockageType.TEMPORARILY;
                await this.updateBucket(tokenBucketKey, bucket, now);
                await this.sendThrottleEvent(tokenBucketKey, blockageType);
                return blockageType;
            }

            // Consume token
            bucket.tokens--;
            await this.updateBucket(tokenBucketKey, bucket, now);
            return BlockageType.NONE;

        } catch (error) {
            return BlockageType.ERROR;
        }
    }

    async updateBucket(tokenBucketKey: TokenBucketKey, bucket: TokenBucket, now: number) {
        const ttl = now + (60 * 60 * 24 * 30);

        bucket.id = tokenBucketKey.id
        bucket.resource = tokenBucketKey.resource
        bucket.ttl = ttl

        await this.dynamoClient.send(new PutCommand({
            TableName: this.USER_THROTTLE_TABLE_NAME,
            Item: bucket
        }));
    }

    async sendThrottleEvent(tokenBucketKey: TokenBucketKey, blockageType: BlockageType) {
        const event: ThrottleEvent = {
            userId: tokenBucketKey.id.split('#')[0],
            userPoolId: tokenBucketKey.id.split('#')[1],
            resource: tokenBucketKey.resource,
            blockageType: blockageType
        }
        await this.sqsClient.send(new SendMessageCommand({
            QueueUrl: this.THROTTLE_EVENTS_QUEUE_URL,
            MessageBody: JSON.stringify(event),
        }));
    }
}