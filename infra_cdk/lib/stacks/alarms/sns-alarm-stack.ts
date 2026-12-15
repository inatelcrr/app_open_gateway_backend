import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sns from "aws-cdk-lib/aws-sns";
import * as sns_subscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as kms from "aws-cdk-lib/aws-kms"

export class SnsAlarmStack extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);
        const centralTopicAlarmAllowedAccounts = ssm.StringListParameter.valueForTypedListParameter(this, '/xg-open-gateway/central-topic-alarm-allowed-accounts')
        const centralTopicAlarmEmails = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm-emails');
        const centralTopicAlarmPhoneNumbers = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway/central-topic-alarm-phone-numbers');
        const centralAlarmKey = new kms.Key(this, 'xGOGW1CentralAlarmTopicKey', {
            description: 'Encryption key for the Open Gateway multi-account alarm SNS topic',
            enableKeyRotation: true,
        });

        // Allow CloudWatch (from the allowed source accounts) to encrypt messages published
        // to the topic. SNS encryption needs GenerateDataKey* + Decrypt on the key.
        centralAlarmKey.addToResourcePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            principals: [new iam.ServicePrincipal('cloudwatch.amazonaws.com')],
            actions: ['kms:GenerateDataKey*', 'kms:Decrypt'],
            resources: ['*'],
            conditions: {
                StringEquals: {
                    'aws:SourceAccount': centralTopicAlarmAllowedAccounts
                }
            }
        }));

        const centralTopic = new sns.Topic(this, 'xGOGW1CentralAlarmTopic', {
            displayName: 'Open Gateway multi-account alerts',
            masterKey: centralAlarmKey
        });

        centralTopic.addToResourcePolicy(new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            principals: [new iam.ServicePrincipal('cloudwatch.amazonaws.com')],
            actions: ['sns:Publish'],
            resources: [centralTopic.topicArn],
            conditions: {
                StringEquals: {
                    'aws:SourceAccount': centralTopicAlarmAllowedAccounts
                }
            }
        }));

        const emailList = cdk.Fn.split(',', centralTopicAlarmEmails);
        const phoneList = cdk.Fn.split(',', centralTopicAlarmPhoneNumbers);

        for (let i = 0; i < 2; i++) {
            const email = cdk.Fn.select(i, emailList);
            if (email) {
                centralTopic.addSubscription(new sns_subscriptions.EmailSubscription(email));
            }
        }

        for (let i = 0; i < 1; i++) {
            const phone = cdk.Fn.select(i, phoneList);
            if (phone) {
            centralTopic.addSubscription(new sns_subscriptions.SmsSubscription(phone));
            }
        }
    }
}