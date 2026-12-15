import { RemovalPolicy, Stack, StackProps, Duration } from "aws-cdk-lib";
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import * as sns from "aws-cdk-lib/aws-sns";
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from "constructs";

interface AuthorizationCodeDDBStackProps extends StackProps {
    branch: string
}

export class AuthorizationCodeDDBStack extends Stack {
    readonly authorizationCodeTransactionDdb: dynamob.TableV2

    constructor(scope: Construct, id: string, props: AuthorizationCodeDDBStackProps) {
        super(scope, id, props);

        this.authorizationCodeTransactionDdb = new dynamob.TableV2(this, 'xGOGW1AuthorizationCodeTransactionDdb', {
            tableName: 'xGOGW1AuthorizationCodeTransactionDdb',
            partitionKey: {
                name: 'id',
                type: dynamob.AttributeType.STRING
            },
            billing: dynamob.Billing.onDemand({
                // maxReadRequestUnits: 20,
                // maxWriteRequestUnits: 20
            }),
            removalPolicy: RemovalPolicy.DESTROY,
            timeToLiveAttribute: 'ttl'
        });
    }
}