import { RemovalPolicy, Stack, StackProps } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';
import * as location from 'aws-cdk-lib/aws-location';

export class LocationLayersStack extends Stack{
    readonly locationLayerVersion: lambda.LayerVersion;

    public readonly placeIndex: location.CfnPlaceIndex;

    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);
        
        this.locationLayerVersion = new lambda.LayerVersion(this, 'xGOGW1LocationLayer', {
            layerVersionName: 'location-service-layer',
            code: lambda.Code.fromAsset('mobile_app/layers/location-service', {
                bundling: {
                    image: lambda.Runtime.NODEJS_LATEST.bundlingImage,
                    user: 'root',
                    command: [
                        'bash', '-c', [
                            'cd /asset-input',
                            'npm install',
                            'npx tsc',
                            'mkdir -p /asset-output/nodejs/node_modules/locationservicelayer',
                            'cp package.json /asset-output/nodejs/node_modules/locationservicelayer/',
                            'cp *.js /asset-output/nodejs/node_modules/locationservicelayer/',
                            'cp *.d.ts /asset-output/nodejs/node_modules/locationservicelayer/ 2>/dev/null || true',
                            'cp -r node_modules/* /asset-output/nodejs/node_modules/ 2>/dev/null || true'
                        ].join(' && ')
                    ]
                }
            }),
            compatibleRuntimes: [lambda.Runtime.NODEJS_LATEST],
            description: 'Layer containing Location Service operations',
            removalPolicy: RemovalPolicy.RETAIN
        });

        new ssm.StringParameter(this, 'xGOGW1LocationLayerVersionArn', {
            parameterName: '/lambda/layers/xg-location-service/version-arn',
            stringValue: this.locationLayerVersion.layerVersionArn,
            description: 'ARN of the Location Service layer version'
        });
    }
}