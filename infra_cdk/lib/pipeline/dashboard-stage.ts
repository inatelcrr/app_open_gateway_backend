import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { DashboardAuthStack } from "../stacks/dashboard/dashboard_auth-stack";
import { DashboardFunctionsStack } from "../stacks/dashboard/dashboard_functions-stack";
import { DashboardHostingStack } from "../stacks/dashboard/dashboard_hosting-stack";
import { DashboardApiStack } from "../stacks/dashboard/dashboard_api-stack";

export interface DashboardStageProps extends cdk.StageProps {
    branch: string;
    targetAccountId: string;
    targetRegion: string;
    // The web_app Amplify app id — used only to build the demo1 base URL (QR target).
    targetAmplifyAppId: string;
}

export class DashboardStage extends cdk.Stage {
    constructor(scope: Construct, id: string, props: DashboardStageProps) {
        super(scope, id, props);

        // demo1 lives in the web_app Amplify app (same URL convention as NEXT_PUBLIC_APP_URL).
        const demo1BaseUrl = `https://${props.branch}.${props.targetAmplifyAppId}.amplifyapp.com`;

        const authStack = new DashboardAuthStack(this, "xGOGW1DashboardAuthStack", {
            branch: props.branch,
        });

        const functionsStack = new DashboardFunctionsStack(this, "xGOGW1DashboardFunctionsStack", {
            branch: props.branch,
            userPool: authStack.userPool,
            userPoolClient: authStack.userPoolClient,
        });
        functionsStack.addDependency(authStack);

        const hostingStack = new DashboardHostingStack(this, "xGOGW1DashboardHostingStack", {
            branch: props.branch,
            targetAccountId: props.targetAccountId,
            targetRegion: props.targetRegion,
            dashboardUserPoolId: authStack.userPool.userPoolId,
            dashboardWebClientId: authStack.userPoolClient.userPoolClientId,
            demo1BaseUrl,
        });
        hostingStack.addDependency(authStack);

        const apiStack = new DashboardApiStack(this, "xGOGW1DashboardApiStack", {
            branch: props.branch,
            dashboardAppId: hostingStack.appId,
            userPool: authStack.userPool,
            userPoolClient: authStack.userPoolClient,
            authorizerFn: functionsStack.authorizerFn,
            listSourceTagsFn: functionsStack.listSourceTagsFn,
            createSourceTagFn: functionsStack.createSourceTagFn,
            tagAnalyticsFn: functionsStack.tagAnalyticsFn,
            tagPhonesFn: functionsStack.tagPhonesFn,
        });
        apiStack.addDependency(authStack);
        apiStack.addDependency(functionsStack);
        apiStack.addDependency(hostingStack);
    }
}
