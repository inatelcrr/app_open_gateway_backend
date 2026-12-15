import { RemovalPolicy, Stack, StackProps, Duration } from "aws-cdk-lib";
import * as dynamob from "aws-cdk-lib/aws-dynamodb"
import { Construct } from "constructs";

interface UserPhoneInfoDDBStackProps extends StackProps {
    branch: string
}

export class UserPhoneInfoDDBStack extends Stack {
    readonly userPhoneInfoDdb: dynamob.TableV2

    constructor(scope: Construct, id: string, props: UserPhoneInfoDDBStackProps) {
        super(scope, id, props);

        this.userPhoneInfoDdb = new dynamob.TableV2(this, 'xGOGW1UserInfoDdb', {
            tableName: 'xGOGW1UserInfoDdb',
            partitionKey: {
                name: 'id',
                type: dynamob.AttributeType.STRING
            },
            billing: dynamob.Billing.onDemand({
                //Removing to prevent issues. Keeping the alarms to notify
                // maxReadRequestUnits: 20,
                // maxWriteRequestUnits: 20
            }),
            removalPolicy: RemovalPolicy.DESTROY,
        });
    }
}
