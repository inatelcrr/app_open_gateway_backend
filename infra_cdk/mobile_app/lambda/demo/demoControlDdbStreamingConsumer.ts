import { Logger } from '@aws-lambda-powertools/logger';
import { ApiGatewayManagementApiClient, DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'
import { AttributeValue, Context, DynamoDBStreamEvent } from "aws-lambda";

const logger = new Logger({
    serviceName: "ThrottleDdbStreamingConsumer"
});

const apiGatewayManagementApiClient = new ApiGatewayManagementApiClient({ 
    endpoint: process.env.WS_API_ENDPOINT!.replace('wss://', 'https://'),
    region: process.env.AWS_REGION! 
})

export async function handler(event: DynamoDBStreamEvent, context: Context): Promise<void> {
    const promises: Promise<void>[] = []

    event.Records.forEach((record) => {
        logger.info(`EventName: ${record.eventName}.`)
        if (record.eventName === 'REMOVE') {
            logger.info(`Processing REMOVE event for connectionId ${record.dynamodb!.OldImage!.id.S!}`)
            promises.push(processExpiredDemoTransaction(record.dynamodb!.OldImage!))
        }
    })

    await Promise.all(promises)
}


async function processExpiredDemoTransaction(expiredDemoTransactionImage: { [key: string]: AttributeValue }) {
    const connectionId = expiredDemoTransactionImage.id.S
    if (connectionId == null) {
        logger.warn("Connection ID not found in the demo transaction.")
        return
    }

    const command = new DeleteConnectionCommand({
        ConnectionId: connectionId
    });

    try {
        await apiGatewayManagementApiClient.send(command)
    } catch (err) {
        logger.warn(`Connection ${connectionId} already closed`, { err });
    }
}
