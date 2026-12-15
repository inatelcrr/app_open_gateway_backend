import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export class DeleteUserPhoneLambdaLayersStack extends Stack {
    readonly deleteUserPhoneLayerVersion: lambda.LayerVersion;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);
        
        this.deleteUserPhoneLayerVersion = new lambda.LayerVersion(this, 'xGOGW1DeleteUserPhoneLayer', {
            layerVersionName: 'delete-user-phone-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/delete_user_phone', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/deleteuserphonelayer',
                            'cp package.json /asset-output/nodejs/node_modules/deleteuserphonelayer/',
                            'cp *.js /asset-output/nodejs/node_modules/deleteuserphonelayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/deleteuserphonelayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing Delete User Phone operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1DeleteUserPhoneLayerVersionArn', {
            parameterName: '/lambda/layers/xg-delete-user-phone/version-arn',
            stringValue: this.deleteUserPhoneLayerVersion.layerVersionArn,
            description: 'ARN of the Delete User Phone layer version'
        });
    }
}
