import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export class UserPhoneInfoLambdaLayersStack extends Stack {
    readonly userPhoneInfoLayerVersion: lambda.LayerVersion;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);
        
        this.userPhoneInfoLayerVersion = new lambda.LayerVersion(this, 'xGOGW1UserPhoneInfoLayer', {
            layerVersionName: 'user-phone-info-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/user_phone_info', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/userphoneinfolayer',
                            'cp package.json /asset-output/nodejs/node_modules/userphoneinfolayer/',
                            'cp *.js /asset-output/nodejs/node_modules/userphoneinfolayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/userphoneinfolayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing User Phone Info operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1UserPhoneInfoLayerVersionArn', {
            parameterName: '/lambda/layers/xg-user-phone-info/version-arn',
            stringValue: this.userPhoneInfoLayerVersion.layerVersionArn,
            description: 'ARN of the User Phone Info layer version'
        });
    }
}