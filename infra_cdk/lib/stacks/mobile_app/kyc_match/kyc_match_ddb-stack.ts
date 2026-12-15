import { RemovalPolicy, Stack, StackProps, Duration } from "aws-cdk-lib";
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import { Construct } from "constructs";

interface KycMatchDDBStackProps extends StackProps {
    branch: string
}

export class KycMatchDDBStack extends Stack {
    readonly kycMatchDdb: dynamob.TableV2

    constructor(scope: Construct, id: string, props: KycMatchDDBStackProps) {
        super(scope, id, props);

        this.kycMatchDdb = new dynamob.TableV2(this, 'xGOGW1KycMatch', {
            tableName: 'xGOGW1KycMatchDdb',
            partitionKey: {
                name: 'id',
                type: dynamob.AttributeType.STRING
            },
            billing: dynamob.Billing.onDemand({
                // maxReadRequestUnits: 20,
                // maxWriteRequestUnits: 20
            }),
            removalPolicy: RemovalPolicy.DESTROY,
        });       
    }
}
