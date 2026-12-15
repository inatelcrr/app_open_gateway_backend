import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export class OpenGatewayLambdaLayersStack extends Stack {
    readonly openGatewayLayerVersion: lambda.LayerVersion;
    readonly openGatewayDemoLayerVersion: lambda.LayerVersion;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);
        
        this.openGatewayLayerVersion = new lambda.LayerVersion(this, 'xGOGW1OpenGatewayLayer', {
            layerVersionName: 'open-gateway-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/open_gateway', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/opengatewaylayer',
                            'cp package.json /asset-output/nodejs/node_modules/opengatewaylayer/',
                            'cp *.js /asset-output/nodejs/node_modules/opengatewaylayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/opengatewaylayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing Open Gateway operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1OpenGatewayLayerVersionArn', {
            parameterName: '/lambda/layers/xg-open-gateway/version-arn',
            stringValue: this.openGatewayLayerVersion.layerVersionArn,
            description: 'ARN of the Open Gateway layer version'
        });


        this.openGatewayDemoLayerVersion = new lambda.LayerVersion(this, 'xGOGW1OpenGatewayDemoLayer', {
            layerVersionName: 'open-gateway-demo-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/open_gateway_demo', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/opengatewaydemolayer',
                            'cp package.json /asset-output/nodejs/node_modules/opengatewaydemolayer/',
                            'cp *.js /asset-output/nodejs/node_modules/opengatewaydemolayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/opengatewaydemolayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing Open Gateway Demo operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1OpenGatewayDemoLayerVersionArn', {
            parameterName: '/lambda/layers/xg-open-gateway-demo/version-arn',
            stringValue: this.openGatewayDemoLayerVersion.layerVersionArn,
            description: 'ARN of the Open Gateway Demo layer version'
        });
    }
}