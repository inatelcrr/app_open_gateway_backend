import * as cdk from "aws-cdk-lib";
import { RemovalPolicy } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as ssm from "aws-cdk-lib/aws-ssm"
import * as cr from "aws-cdk-lib/custom-resources";

interface OpenGatewayConfig {
  mobileCarrierName: string;
  openGatewayBaseUrl: string;
  openGatewayApiUrl: string;
  openGatewayClientId: string;
  sandbox: boolean
}

interface AppConfig {
  awsRegion: string;
  cognitoClientId: string;
  environmentName: string;
  mobileBaseUrl: string;
  authorizationCodeBaseUrl: string;
  amplifyAppBaseUrl: string;
  openGatewayConfig: OpenGatewayConfig[];
}

interface ConfigurationStackProps extends cdk.StackProps {
  branch: string;
  targetRegion: string;
  cognitoClientId: string;
  mobileBaseUrl: string;
  authorizationCodeBaseUrl: string;
  targetAmplifyAppId: string;
}

export class ConfigurationStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ConfigurationStackProps) {
    super(scope, id, props);
    const openGatewayVivoClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/client-id')
    const openGatewayVivoBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo/base-url')

    const openGatewayVivoProdClientId = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/client-id')
    const openGatewayVivoProdBaseUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/base-url')
    const openGatewayVivoProdApiUrl = ssm.StringParameter.valueForStringParameter(this, '/xg-open-gateway-vivo-prod/api-url')

    const configBucket = new s3.Bucket(this, "xGOGW1ConfigBucket", {
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const appConfig: AppConfig = {
      awsRegion: props.targetRegion,
      cognitoClientId: props.cognitoClientId,
      environmentName: props.branch,
      mobileBaseUrl: props.mobileBaseUrl,
      authorizationCodeBaseUrl: props.authorizationCodeBaseUrl,
      amplifyAppBaseUrl: `https://${props.branch}.${props.targetAmplifyAppId}.amplifyapp.com`,

      openGatewayConfig: [
        {
          mobileCarrierName: "VIVO S.A.",
          openGatewayBaseUrl: openGatewayVivoBaseUrl,
          openGatewayApiUrl: openGatewayVivoBaseUrl,
          openGatewayClientId: openGatewayVivoClientId,
          sandbox: true
        },
        {
          mobileCarrierName: "VIVO S.A.",
          openGatewayBaseUrl: openGatewayVivoProdBaseUrl,
          openGatewayApiUrl: openGatewayVivoProdApiUrl,
          openGatewayClientId: openGatewayVivoProdClientId,
          sandbox: false
        }
      ]
    };

    new cr.AwsCustomResource(this, 'ConfigUpload', {
      onCreate: {
        service: 'S3',
        action: 'putObject',
        parameters: {
          Bucket: configBucket.bucketName,
          Key: `config-${props.branch}.json`,
          Body: JSON.stringify(appConfig, null, 2),
          ContentType: 'application/json'
        },
        physicalResourceId: cr.PhysicalResourceId.of(`config-upload-${Date.now()}`)
      },
      onUpdate: {
        service: 'S3',
        action: 'putObject',
        parameters: {
          Bucket: configBucket.bucketName,
          Key: `config-${props.branch}.json`,
          Body: JSON.stringify(appConfig, null, 2),
          ContentType: 'application/json'
        },
        physicalResourceId: cr.PhysicalResourceId.of(`config-upload-${Date.now()}`)
      },
      policy: cr.AwsCustomResourcePolicy.fromSdkCalls({
        resources: [configBucket.arnForObjects('*')]
      })
    });    
  }
}
