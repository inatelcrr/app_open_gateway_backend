import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { AmplifyAppStack } from "../stacks/amplify_app/amplify_app-stack";

interface AmplifyAppStageProps extends cdk.StageProps {
  branch: string;
  targetAccountId: string;
  targetRegion: string;
  targetAmplifyAppId: string;
}

export class AmplifyAppStage extends cdk.Stage {
  constructor(scope: Construct, id: string, props: AmplifyAppStageProps) {
    super(scope, id, props);

    const amplifyAppStack = new AmplifyAppStack(this, "xGOGW1AmplifyAppStack", {
      branch: props.branch,
      targetAccountId: props.targetAccountId,
      targetRegion: props.targetRegion,
      targetAmplifyAppId: props.targetAmplifyAppId,
    })
  }
}