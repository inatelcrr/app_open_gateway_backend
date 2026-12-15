import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export class AuthorizationCodeLambdaLayersStack extends Stack {
    readonly authorizationCodeTransactionLayerVersion: lambda.LayerVersion;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        //Authorization Code Layer
        this.authorizationCodeTransactionLayerVersion = new lambda.LayerVersion(this, 'xGOGW1AuthorizationCodeLayer', {
            layerVersionName: 'authorization-code-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/authorization_code', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/authorizationcodetransactionlayer',                            
                            'cp package.json /asset-output/nodejs/node_modules/authorizationcodetransactionlayer/',
                            'cp *.js /asset-output/nodejs/node_modules/authorizationcodetransactionlayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/authorizationcodetransactionlayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing authorization code interfaces and DDB operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1AuthorizationCodeLayerVersionArn', {
            parameterName: '/lambda/layers/xg-authorization-code/version-arn',
            stringValue: this.authorizationCodeTransactionLayerVersion.layerVersionArn,
            description: 'ARN of the xg authorization code layer version'
        });
    }
}