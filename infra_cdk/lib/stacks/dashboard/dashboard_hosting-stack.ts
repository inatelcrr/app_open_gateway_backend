import { Stack, StackProps, SecretValue, CfnOutput } from "aws-cdk-lib";
import * as amplify from "@aws-cdk/aws-amplify-alpha";
import * as codebuild from "aws-cdk-lib/aws-codebuild";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

export interface DashboardHostingStackProps extends StackProps {
    branch: string;
    targetAccountId: string;
    targetRegion: string;
    dashboardUserPoolId: string;
    dashboardWebClientId: string;
    demo1BaseUrl: string;
}

export class DashboardHostingStack extends Stack {
    public readonly appId: string;
    public readonly defaultDomain: string;

    constructor(scope: Construct, id: string, props: DashboardHostingStackProps) {
        super(scope, id, props);

        const app = new amplify.App(this, "xGOGW1DashboardApp", {
            appName: "xGOGW1DashboardApp",
            sourceCodeProvider: new amplify.GitHubSourceCodeProvider({
                owner: "inatelcrr",
                repository: "ogw_security_validations_backend",
                oauthToken: SecretValue.secretsManager("aws-token"),
            }),
            platform: amplify.Platform.WEB_COMPUTE,
            buildSpec: codebuild.BuildSpec.fromObjectToYaml({
                version: 1,
                applications: [
                    {
                        appRoot: "dashboard_app",
                        frontend: {
                            phases: {
                                preBuild: {
                                    commands: ["npm ci"],
                                },
                                build: {
                                    commands: ["npm run build", "node .amplify/generate-manifest.js"],
                                },
                            },
                            artifacts: {
                                baseDirectory: ".amplify-hosting",
                                files: ["**/*"],
                            },
                            cache: { paths: ["node_modules/**/*"] },
                        },
                    },
                ],
            }),
        });

        app.addBranch(props.branch, {
            autoBuild: false,
            stage: "PRODUCTION",
        });

        // NEXT_PUBLIC_DASHBOARD_API_URL is NOT set here. The API URL is produced by
        // DashboardApiStack, which deploys AFTER this stack in the stage order, so the parameter
        // does not exist yet at this stack's deploy time — reading it here with
        // valueForStringParameter made CloudFormation fail to resolve the SSM dynamic reference
        // on a clean account ("Unable to fetch parameters [/xg-open-gateway/dashboard/api-url]",
        // first seen in QA). Instead, the pipeline's post-stage deploy step (which runs after the
        // API stack created the parameter) registers NEXT_PUBLIC_DASHBOARD_API_URL on the Amplify
        // app before triggering the build. It must still be an Amplify-registered env var (not a
        // buildSpec export) so `next build` inlines it — the deploy step uses the Amplify UpdateApp
        // API (read-modify-write) to add it without dropping the vars set below.
        app.addEnvironment("NEXT_PUBLIC_COGNITO_REGION", props.targetRegion);
        app.addEnvironment("NEXT_PUBLIC_DASHBOARD_USER_POOL_ID", props.dashboardUserPoolId);
        app.addEnvironment("NEXT_PUBLIC_DASHBOARD_USER_POOL_CLIENT_ID", props.dashboardWebClientId);
        app.addEnvironment("NEXT_PUBLIC_DEMO1_BASE_URL", props.demo1BaseUrl);
        app.addEnvironment("NEXT_PUBLIC_ENV", props.branch);

        this.appId = app.appId;
        this.defaultDomain = app.defaultDomain;

        // For the pipeline deploy step only (FEAT-003) — never read by the API stack's CORS.
        new ssm.StringParameter(this, "xGOGW1DashboardAmplifyAppIdParam", {
            parameterName: "/xg-open-gateway/dashboard/amplify-app-id",
            stringValue: app.appId,
            description: "Dashboard Amplify App Id (pipeline deploy step)",
        });

        new CfnOutput(this, "xGOGW1DashboardAppIdOutput", {
            value: app.appId,
            description: "Dashboard Amplify App Id",
        });
        new CfnOutput(this, "xGOGW1DashboardDefaultDomainOutput", {
            value: app.defaultDomain,
            description: "Dashboard Amplify default domain",
        });
    }
}
