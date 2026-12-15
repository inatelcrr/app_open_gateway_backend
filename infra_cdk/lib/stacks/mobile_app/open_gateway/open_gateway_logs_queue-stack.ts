import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as sqs from "aws-cdk-lib/aws-sqs"
import { Construct } from "constructs";

export class OpenGatewayLogsQueueStack extends Stack {
    readonly openGatewayLogsQueue: sqs.Queue

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        const openGatewayLogsDlq = new sqs.Queue(this, "OpenGatewayLogsDlq", {
            queueName: "open-gateway-logs-dlq",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(14),
            removalPolicy: RemovalPolicy.DESTROY,
        });

        this.openGatewayLogsQueue = new sqs.Queue(this, "OpenGatewayLogsQueue", {
            queueName: "open-gateway-logs",
            encryption: sqs.QueueEncryption.SQS_MANAGED,
            enforceSSL: false,
            retentionPeriod: Duration.days(7),
            removalPolicy: RemovalPolicy.DESTROY,
            deadLetterQueue: {
                queue: openGatewayLogsDlq,
                maxReceiveCount: 3,
            },
        });
    }
}