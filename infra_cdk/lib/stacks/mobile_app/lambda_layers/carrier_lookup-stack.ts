import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export class CarrierLookupLayersStack extends Stack{
    readonly carrierLookupLayerVersion: lambda.LayerVersion;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        this.carrierLookupLayerVersion = new lambda.LayerVersion(this, 'xGOGW1CarrierLookupLayer', {
            layerVersionName: 'carrier-lookup-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/carrier_lookup', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/carrierlookuplayer',
                            'cp package.json /asset-output/nodejs/node_modules/carrierlookuplayer/',
                            'cp *.js /asset-output/nodejs/node_modules/carrierlookuplayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/carrierlookuplayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing Carrier Lookup operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1CarrierLookupLayerVersionArn', {
            parameterName: '/lambda/layers/xg-carrier-lookup/version-arn',
            stringValue: this.carrierLookupLayerVersion.layerVersionArn,
            description: 'ARN of the Carrier Lookup layer version'
        });
    }
}