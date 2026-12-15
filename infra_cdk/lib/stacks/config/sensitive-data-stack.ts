import { Stack, StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as ssm from "aws-cdk-lib/aws-ssm"

export class SensitiveDataStoreStack extends Stack {
    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        this.createSensitiveDataParameterStore()
    }

    private createSensitiveDataParameterStore() {
        const openGatewayCentralTopicAlarm = new ssm.StringParameter(this, 'xGOGW1CentralTopicAlarm', {
            description: 'xGOGW1 open gateway central topic alarm',
            parameterName: '/xg-open-gateway/central-topic-alarm',
            stringValue: 'arn:aws:sns:sa-east-1:111111111111:topic-name',
        });

        const openGatewayCentralTopicAlarmAllowedAccounts = new ssm.StringListParameter(this, 'xGOGW1CentralTopicAlarmAllowedAccounts', {
            description: 'xGOGW1 open gateway central topic alarm allowed accounts',
            parameterName: '/xg-open-gateway/central-topic-alarm-allowed-accounts',
            stringListValue: ['111111111111', '222222222222', '333333333333'],
        });

        const openGatewayCentralTopicAlarmEmails = new ssm.StringParameter(this, 'xGOGW1CentralTopicAlarmEmails', {
            description: 'xGOGW1 open gateway central topic alarm emails',
            parameterName: '/xg-open-gateway/central-topic-alarm-emails',
            stringValue: 'email1@example.com,email2@example.com',
        });

        const openGatewayCentralTopicAlarmPhoneNumbers = new ssm.StringParameter(this, 'xGOGW1CentralTopicAlarmPhoneNumbers', {
            description: 'xGOGW1 open gateway central topic alarm phone numbers',
            parameterName: '/xg-open-gateway/central-topic-alarm-phone-numbers',
            stringValue: '+5535987654321,+5535987654322',
        });

        const openGatewayProdPhoneNumbers = new ssm.StringParameter(this, 'xGOGW1OpenGatewayProdPhoneNumbers', {
            description: 'xGOGW1 open gateway prod phone numbers',
            parameterName: '/xg-open-gateway/prod-phone-numbers',
            stringValue: '+5535987654321,+5535987654322',
        });

        const openGatewaySandboxPhoneNumbers = new ssm.StringParameter(this, 'xGOGW1OpenGatewaySandboxPhoneNumbers', {
            description: 'xGOGW1 open gateway sandbox phone numbers',
            parameterName: '/xg-open-gateway/sandbox-phone-numbers',
            stringValue: '+5535987654321,+5535987654322',
        });

        const openGatewayVivoProdClientId = new ssm.StringParameter(this, 'xGOGW1OpenGatewayVivoProdClientId', {
            description: 'xGOGW1 open gateway Vivo prod client id',
            parameterName: '/xg-open-gateway-vivo-prod/client-id',
            stringValue: 'Initial parameter value',
        });

        const openGatewayVivoProdClientSecret = new ssm.StringParameter(this, 'xGOGW1OpenGatewayVivoProdClientSecret', {
            description: 'xGOGW1 open gateway Vivo prod client secret',
            parameterName: '/xg-open-gateway-vivo-prod/client-secret',
            stringValue: 'Initial parameter value',
        });

        const openGatewayVivoProdBaseUrl = new ssm.StringParameter(this, 'xGOGW1OpenGatewayVivoProdBaseUrl', {
            description: 'xGOGW1 open gateway Vivo prod base URL',
            parameterName: '/xg-open-gateway-vivo-prod/base-url',
            stringValue: 'Initial parameter value',
        });

        const openGatewayVivoProdApiUrl = new ssm.StringParameter(this, 'xGOGW1OpenGatewayVivoProdApiUrl', {
            description: 'xGOGW1 open gateway Vivo prod api URL',
            parameterName: '/xg-open-gateway-vivo-prod/api-url',
            stringValue: 'Initial parameter value',
        });
    }
}