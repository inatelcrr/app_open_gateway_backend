import { Stack, Duration } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from "aws-cdk-lib/aws-iam"
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from "aws-cdk-lib/aws-sns";
import * as cw_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as ssm from "aws-cdk-lib/aws-ssm"

export interface PhoneNumberAssociationStackProps {
    stack: Stack
    branch: string
    phoneNumberAssociationConsumerHandler: lambda.Function;
    centralAlarmTopic: sns.ITopic
    openGatewayLayer: lambda.ILayerVersion
    authorizationCodeTransactionLayer: lambda.ILayerVersion
    openGatewayLogsQueue: sqs.IQueue
    authorizationCodeApiGatewayUrl: string

    openGatewayVivoClientId: string
    openGatewayVivoClientSecret: string
    openGatewayVivoBaseUrl: string

    openGatewayVivoProdClientId: string
    openGatewayVivoProdClientSecret: string
    openGatewayVivoProdBaseUrl: string
    openGatewayVivoProdApiUrl: string

    mobileOpenGatewayOperationsDdb: dynamodb.ITable
    authorizationCodeTransactionDdb: dynamodb.ITable
    phoneNumberAssociationQueue: sqs.IQueue
}

export class PhoneNumberAssociationStack {
    constructor(props: PhoneNumberAssociationStackProps) {
        this.configurePhoneNumberAssociationConsumerHandler(props);
        props.phoneNumberAssociationConsumerHandler.addLayers
    }

    private configurePhoneNumberAssociationConsumerHandler(props: PhoneNumberAssociationStackProps) {
        props.phoneNumberAssociationConsumerHandler.addLayers(props.authorizationCodeTransactionLayer)
        props.phoneNumberAssociationConsumerHandler.addLayers(props.openGatewayLayer)
        
        const openGatewayProdPhoneNumbers = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway/prod-phone-numbers')
        const openGatewaySandboxPhoneNumbers = ssm.StringParameter.valueForStringParameter(props.stack, '/xg-open-gateway/sandbox-phone-numbers')

        const eventSource = new SqsEventSource(props.phoneNumberAssociationQueue, {
            batchSize: 1,
            maxConcurrency: 2,
            enabled: true,
        });
        props.phoneNumberAssociationConsumerHandler.addEventSource(eventSource)

        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_LOGS_QUEUE_URL', props.openGatewayLogsQueue.queueUrl)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI', `${props.authorizationCodeApiGatewayUrl}authorizationcodecallback`)

        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_BASE_URL', props.openGatewayVivoBaseUrl)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_ID', props.openGatewayVivoClientId)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_CLIENT_SECRET', props.openGatewayVivoClientSecret)

        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_PROD_BASE_URL', props.openGatewayVivoProdBaseUrl)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_ID', props.openGatewayVivoProdClientId)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_PROD_CLIENT_SECRET', props.openGatewayVivoProdClientSecret)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_VIVO_PROD_API_URL', props.openGatewayVivoProdApiUrl)

        props.phoneNumberAssociationConsumerHandler.addEnvironment('AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME', props.authorizationCodeTransactionDdb.tableArn)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME', props.mobileOpenGatewayOperationsDdb.tableName)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_PROD_PHONE_NUMBERS', openGatewayProdPhoneNumbers)
        props.phoneNumberAssociationConsumerHandler.addEnvironment('OPEN_GATEWAY_SANDBOX_PHONE_NUMBERS', openGatewaySandboxPhoneNumbers)

        props.mobileOpenGatewayOperationsDdb.grantWriteData(props.phoneNumberAssociationConsumerHandler)
        props.phoneNumberAssociationQueue.grantConsumeMessages(props.phoneNumberAssociationConsumerHandler);
        props.openGatewayLogsQueue.grantSendMessages(props.phoneNumberAssociationConsumerHandler);
        props.phoneNumberAssociationConsumerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['dynamodb:GetItem', 'dynamodb:DeleteItem'],
            resources: [props.authorizationCodeTransactionDdb.tableArn]
        }));

        props.phoneNumberAssociationConsumerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ["firehose:PutRecord", "firehose:PutRecordBatch"],
            resources: [
                `arn:aws:firehose:${props.stack.region}:${props.stack.account}:deliverystream/open-gateway-analytics-delivery`,
            ]
        }));

        props.phoneNumberAssociationConsumerHandler.addToRolePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            actions: ['cloudwatch:PutMetricData'],
            resources: ['*']
        }));

        /*
        new cloudwatch.Alarm(props.stack, 'PhoneNumberAssociationDurationAlarm', {
            alarmName: "open-gateway-phone-number-association-duration",
            metric: props.phoneNumberAssociationConsumerHandler.metricDuration({
                statistic: 'p90',
                period: Duration.minutes(5),
            }),
            threshold: 5000,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Phone number association handler duration`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.stack, 'PhoneNumberAssociationErrorsAlarm', {
            alarmName: "open-gateway-phone-number-association-errors",
            metric: props.phoneNumberAssociationConsumerHandler.metricErrors({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 20,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Phone number association handler errors`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;

        new cloudwatch.Alarm(props.stack, 'PhoneNumberAssociationThrottlesAlarm', {
            alarmName: "open-gateway-phone-number-association-throttles",
            metric: props.phoneNumberAssociationConsumerHandler.metricThrottles({
                statistic: 'Sum',
                period: Duration.minutes(5),
            }),
            threshold: 10,
            evaluationPeriods: 1,
            alarmDescription: `${props.branch.toUpperCase()} - Phone number association handler Throttles`,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING
        }).addAlarmAction(new cw_actions.SnsAction(props.centralAlarmTopic));;
        */
    }
}