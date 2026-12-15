import * as cdk from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as pipelines from "aws-cdk-lib/pipelines";
import * as codebuild from "aws-cdk-lib/aws-codebuild";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";
import { AmplifyAppStage } from "./amplify_app-stage";
import { MobileAppStage } from "./mobile_app-stage";
import { DashboardStage } from "./dashboard-stage";

interface PipelineStackProps extends cdk.StackProps {
    branch: string;
    targetAccountId: string;
    targetRegion: string;
    targetAmplifyAppId: string;
    targetAppSyncId: string;
    mobileUserPoolId: string
    webUserPoolId: string
}

export class PipelineStack extends cdk.Stack {
    constructor(scope: Construct, id: string, props: PipelineStackProps) {
        super(scope, id, props);

        const pipeline = this.createPipeline(props);

        this.createMobileAppStage(props, pipeline);

        this.createAmplifyStage(props, pipeline);

        this.createDashboardStage(props, pipeline);
    }

    private createMobileAppStage(
        props: PipelineStackProps,
        pipeline: cdk.pipelines.CodePipeline,
    ) {
        const mobileAppStage = new MobileAppStage(this, "xGOGW1MobileAppStage", {
            branch: props.branch,
            targetAccountId: props.targetAccountId,
            targetRegion: props.targetRegion,
            targetAmplifyAppId: props.targetAmplifyAppId,
            targetAppSyncId: props.targetAppSyncId,
            mobileUserPoolId: props.mobileUserPoolId,
            webUserPoolId: props.webUserPoolId
        });

        const artifactsBucket = new s3.Bucket(this, "xGOGW1MobileAppTestArtifacts", {
            enforceSSL: true,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            lifecycleRules: [
                {
                    expiration: cdk.Duration.days(30),
                },
            ],
        });

        const testsRole = new iam.Role(this, "xGOGW1MobileAppTestsRole", {
            assumedBy: new iam.ServicePrincipal("codebuild.amazonaws.com"),
        });
        testsRole.addToPolicy(
            new iam.PolicyStatement({
                actions: [
                    "s3:PutObject",
                    "s3:PutObjectAcl",
                    "s3:ListBucket",
                    "s3:GetObject",
                    "s3:GetObjectAcl",
                ],
                resources: [
                    artifactsBucket.bucketArn,
                    artifactsBucket.arnForObjects("*"),
                ],
            })
        );

        const runUnitTests = new pipelines.CodeBuildStep("xGOGW1MobileAppUnitTests", {
            role: testsRole,
            commands: [
                "export DATE_PATH=$(date +%Y/%m/%d)",
                "export ARTIFACT_PATH=${DATE_PATH}/${TEST_RUN_ID}/unit_tests",

                // "cd web_app",
                // "npm ci --cache .npm --prefer-offline --no-audit --no-fund",
                // "npm run test:ci",
                // "aws s3 cp coverage/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/results/ --recursive",
                'echo "Artifacts uploaded to s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/"',
            ],
            buildEnvironment: {
                environmentVariables: {
                    ARTIFACTS_BUCKET: {
                        value: artifactsBucket.bucketName,
                    },
                    TEST_RUN_ID: {
                        value: `${props.branch}-${Date.now()}`,
                    },
                },
            },
            partialBuildSpec: cdk.aws_codebuild.BuildSpec.fromObject({
                version: "0.2",
                reports: {
                    unit: {
                        files: ["web_app/coverage/junit.xml"],
                        "file-format": "JUNITXML",
                    },
                },
            }),
        });

        const e2eTests = new pipelines.CodeBuildStep("xGOGW1MobileAppE2ETests", {
            role: testsRole,
            installCommands: ["npm install cypress"],
            commands: [
                // "cd web_app",
                // "export CI=1",
                // "npm ci --cache .npm --prefer-offline --no-audit --no-fund",
                // "npm install --save-dev cypress-junit-reporter",
                // "npm install -g typescript ts-node",
                // 'echo "Testing against: $AMPLIFY_APP_URL"',

                "export DATE_PATH=$(date +%Y/%m/%d)",
                "export ARTIFACT_PATH=${DATE_PATH}/${TEST_RUN_ID}/e2e_tests",
                // 'npx cypress run --config baseUrl=$AMPLIFY_APP_URL --reporter junit --reporter-options "mochaFile=cypress/results/results.xml"',

                // "aws s3 cp cypress/videos/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/videos/ --recursive",
                // "aws s3 cp cypress/screenshots/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/screenshots/ --recursive || true",
                // "aws s3 cp cypress/results/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/results/ --recursive",
                'echo "Artifacts uploaded to s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/"',
            ],
            buildEnvironment: {
                environmentVariables: {
                    // AMPLIFY_APP_URL: {
                    //     value: `https://${props.branch}.${props.targetAmplifyAppId}.amplifyapp.com/`,
                    // },
                    ARTIFACTS_BUCKET: {
                        value: artifactsBucket.bucketName,
                    },
                    TEST_RUN_ID: {
                        value: `${props.branch}-${Date.now()}`,
                    },
                },
            },
            partialBuildSpec: codebuild.BuildSpec.fromObject({
                version: "0.2",
                reports: {
                    e2e: {
                        files: ["web_app/cypress/results/results.xml"],
                        "file-format": "JUNITXML",
                    },
                },
                artifacts: {
                    "base-directory": "web_app",
                    files: [
                        "cypress/videos/**/*",
                        "cypress/screenshots/**/*",
                        "cypress/results/**/*",
                    ],
                },
            }),
        });

        pipeline.addStage(mobileAppStage, {
            //pre: [runUnitTests],
            //post: [e2eTests],
        });
    }

    private createAmplifyStage(
        props: PipelineStackProps,
        pipeline: cdk.pipelines.CodePipeline,
    ) {
        const amplifyAppStage = new AmplifyAppStage(this, "xGOGW1AmplifyAppStage", {
            branch: props.branch,
            targetAccountId: props.targetAccountId,
            targetRegion: props.targetRegion,
            targetAmplifyAppId: props.targetAmplifyAppId,
        });

        const codeBuildRole = new iam.Role(this, "xGOGW1AmplifyAppCodeBuildRole", {
            assumedBy: new iam.ServicePrincipal("codebuild.amazonaws.com"),
            description: "Custom code build role to deploy Amplify applications",
        });

        codeBuildRole.addManagedPolicy(
            iam.ManagedPolicy.fromAwsManagedPolicyName(
                "service-role/AmplifyBackendDeployFullAccess"
            )
        );

        codeBuildRole.addToPolicy(
            new iam.PolicyStatement({
                actions: ["amplify:StartJob", "amplify:GetJob", "amplify:ListJobs"],
                resources: [
                    `arn:aws:amplify:${props.targetRegion}:${props.targetAccountId}:apps/${props.targetAmplifyAppId}/branches/${props.branch}/jobs/*`,
                ],
            })
        );

        const deployFrontendAmplifyAppStep = new pipelines.CodeBuildStep(
            "xGOGW1AmplifyAppDeployFrontend",
            {
                role: codeBuildRole,
                installCommands: [
                    `export APP_ID=${props.targetAmplifyAppId}`,
                    `export BRANCH_NAME=${props.branch}`,
                    // Pin exact versions so npm cannot resolve a broken/unpublished @latest
                    // (the dashboard deploy step hit a transient @aws-sdk/client-amplify@3.1160.0
                    // 404; this step shares the same install line). Matches infra_cdk's lockfile.
                    "npm install typescript@5.6.3 @aws-sdk/client-amplify@3.1144.0",
                    "npm install -g tsx@4.23.15",
                ],
                commands: [
                    "cd infra_cdk",
                    "cd utils",
                    "cd waitAmplifyDeploy",
                    "tsx waitAmplifyDeploy.ts",
                ],
            }
        );

        const artifactsBucket = new s3.Bucket(this, "xGOGW1AmplifyAppTestArtifacts", {
            enforceSSL: true,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            lifecycleRules: [
                {
                    expiration: cdk.Duration.days(30),
                },
            ],
        });

        const testsRole = new iam.Role(this, "xGOGW1AmplifyAppTestsRole", {
            assumedBy: new iam.ServicePrincipal("codebuild.amazonaws.com"),
        });
        testsRole.addToPolicy(
            new iam.PolicyStatement({
                actions: [
                    "s3:PutObject",
                    "s3:PutObjectAcl",
                    "s3:ListBucket",
                    "s3:GetObject",
                    "s3:GetObjectAcl",
                ],
                resources: [
                    artifactsBucket.bucketArn,
                    artifactsBucket.arnForObjects("*"),
                ],
            })
        );

        const runUnitTests = new pipelines.CodeBuildStep("xGOGW1AmplifyAppUnitTests", {
            role: testsRole,
            commands: [
                "export DATE_PATH=$(date +%Y/%m/%d)",
                "export ARTIFACT_PATH=${DATE_PATH}/${TEST_RUN_ID}/unit_tests",

                "cd web_app",
                "npm ci --cache .npm --prefer-offline --no-audit --no-fund",
                "npm run test:ci",
                "aws s3 cp coverage/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/results/ --recursive",
                'echo "Artifacts uploaded to s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/"',
            ],
            buildEnvironment: {
                environmentVariables: {
                    ARTIFACTS_BUCKET: {
                        value: artifactsBucket.bucketName,
                    },
                    TEST_RUN_ID: {
                        value: `${props.branch}-${Date.now()}`,
                    },
                },
            },
            partialBuildSpec: cdk.aws_codebuild.BuildSpec.fromObject({
                version: "0.2",
                reports: {
                    unit: {
                        files: ["web_app/coverage/junit.xml"],
                        "file-format": "JUNITXML",
                    },
                },
            }),
        });

        const e2eTests = new pipelines.CodeBuildStep("xGOGW1AmplifyAppE2ETests", {
            role: testsRole,
            installCommands: ["npm install cypress"],
            commands: [
                "cd web_app",
                "export CI=1",
                "npm ci --cache .npm --prefer-offline --no-audit --no-fund",
                "npm install --save-dev cypress-junit-reporter",
                "npm install -g typescript ts-node",
                'echo "Testing against: $AMPLIFY_APP_URL"',

                "export DATE_PATH=$(date +%Y/%m/%d)",
                "export ARTIFACT_PATH=${DATE_PATH}/${TEST_RUN_ID}/e2e_tests",
                'npx cypress run --config baseUrl=$AMPLIFY_APP_URL --reporter junit --reporter-options "mochaFile=cypress/results/results.xml"',

                "aws s3 cp cypress/videos/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/videos/ --recursive",
                "aws s3 cp cypress/screenshots/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/screenshots/ --recursive || true",
                "aws s3 cp cypress/results/ s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/results/ --recursive",
                'echo "Artifacts uploaded to s3://${ARTIFACTS_BUCKET}/${ARTIFACT_PATH}/"',
            ],
            buildEnvironment: {
                environmentVariables: {
                    AMPLIFY_APP_URL: {
                        value: `https://${props.branch}.${props.targetAmplifyAppId}.amplifyapp.com/`,
                    },
                    ARTIFACTS_BUCKET: {
                        value: artifactsBucket.bucketName,
                    },
                    TEST_RUN_ID: {
                        value: `${props.branch}-${Date.now()}`,
                    },
                },
            },
            partialBuildSpec: codebuild.BuildSpec.fromObject({
                version: "0.2",
                reports: {
                    e2e: {
                        files: ["web_app/cypress/results/results.xml"],
                        "file-format": "JUNITXML",
                    },
                },
                artifacts: {
                    "base-directory": "web_app",
                    files: [
                        "cypress/videos/**/*",
                        "cypress/screenshots/**/*",
                        "cypress/results/**/*",
                    ],
                },
            }),
        });
        e2eTests.addStepDependency(deployFrontendAmplifyAppStep);

        pipeline.addStage(amplifyAppStage, {
            //pre: [runUnitTests],
            post: [deployFrontendAmplifyAppStep/*, e2eTests*/],
        });
    }

    private createDashboardStage(
        props: PipelineStackProps,
        pipeline: cdk.pipelines.CodePipeline,
    ) {
        const dashboardStage = new DashboardStage(this, "xGOGW1DashboardStage", {
            branch: props.branch,
            targetAccountId: props.targetAccountId,
            targetRegion: props.targetRegion,
            targetAmplifyAppId: props.targetAmplifyAppId,
        });

        const codeBuildRole = new iam.Role(this, "xGOGW1DashboardAppCodeBuildRole", {
            assumedBy: new iam.ServicePrincipal("codebuild.amazonaws.com"),
            description: "Custom code build role to deploy the dashboard Amplify application",
        });

        codeBuildRole.addManagedPolicy(
            iam.ManagedPolicy.fromAwsManagedPolicyName(
                "service-role/AmplifyBackendDeployFullAccess"
            )
        );

        codeBuildRole.addToPolicy(
            new iam.PolicyStatement({
                actions: ["amplify:StartJob", "amplify:GetJob", "amplify:ListJobs"],
                resources: [
                    // App id is a runtime wildcard because the dashboard Amplify app is created in-stage.
                    `arn:aws:amplify:${props.targetRegion}:${props.targetAccountId}:apps/*/branches/${props.branch}/jobs/*`,
                ],
            })
        );

        // GetApp/UpdateApp act on the app resource (not the jobs sub-resource): the deploy step
        // registers NEXT_PUBLIC_DASHBOARD_API_URL on the app (read-modify-write) before the build,
        // since that value only exists after the API stack deployed.
        codeBuildRole.addToPolicy(
            new iam.PolicyStatement({
                actions: ["amplify:GetApp", "amplify:UpdateApp"],
                resources: [
                    `arn:aws:amplify:${props.targetRegion}:${props.targetAccountId}:apps/*`,
                ],
            })
        );

        codeBuildRole.addToPolicy(
            new iam.PolicyStatement({
                actions: ["ssm:GetParameter"],
                resources: [
                    `arn:aws:ssm:${props.targetRegion}:${props.targetAccountId}:parameter/xg-open-gateway/dashboard/*`,
                ],
            })
        );

        const deployDashboardAmplifyAppStep = new pipelines.CodeBuildStep(
            "xGOGW1DashboardAppDeployFrontend",
            {
                role: codeBuildRole,
                installCommands: [
                    // CodeBuild runs each entry as a SEPARATE command under /bin/sh (dash), so
                    // `set` options do not persist across entries and `pipefail` is unsupported.
                    // Instead, each SSM read and its empty-check are folded into ONE command that
                    // fails on its own: `aws ssm get-parameter` exits non-zero on ParameterNotFound,
                    // and the `[ -n ... ]` assertion catches an empty value. Either failure aborts
                    // the step, so the build can never run with an empty app id / API URL (which
                    // would ship the earlier 500).
                    'export APP_ID=$(aws ssm get-parameter --name /xg-open-gateway/dashboard/amplify-app-id --query Parameter.Value --output text) && [ -n "$APP_ID" ]',
                    `export BRANCH_NAME=${props.branch}`,
                    // The API stack (deployed earlier in this stage) published the API URL to SSM.
                    // Read it here — it now exists — and hand it to waitAmplifyDeploy.ts, which
                    // registers it on the Amplify app (NEXT_PUBLIC_DASHBOARD_API_URL) before the
                    // build. This replaces the hosting stack's deploy-time SSM read that failed on
                    // a clean account because the parameter did not exist yet at that point.
                    "export SET_ENV_KEY=NEXT_PUBLIC_DASHBOARD_API_URL",
                    'export SET_ENV_VALUE=$(aws ssm get-parameter --name /xg-open-gateway/dashboard/api-url --query Parameter.Value --output text) && [ -n "$SET_ENV_VALUE" ]',
                    // Pin exact versions so npm cannot resolve a broken/unpublished @latest
                    // (a transient @aws-sdk/client-amplify@3.1160.0 404 broke this step once).
                    // These match the versions already locked in infra_cdk/package-lock.json.
                    "npm install typescript@5.6.3 @aws-sdk/client-amplify@3.1144.0",
                    "npm install -g tsx@4.23.15",
                ],
                commands: [
                    "cd infra_cdk",
                    "cd utils",
                    "cd waitAmplifyDeploy",
                    "tsx waitAmplifyDeploy.ts",
                ],
            }
        );

        pipeline.addStage(dashboardStage, {
            post: [deployDashboardAmplifyAppStep],
        });
    }

    private createPipeline(props: PipelineStackProps) {
        const pipelineName = "xGOGW1PipelineStack-" + props.branch;
        const pipeline = new pipelines.CodePipeline(this, "Pipeline", {
            pipelineName: pipelineName,
            synth: new pipelines.ShellStep("SynthStep", {
                input: pipelines.CodePipelineSource.gitHub(
                    "inatelcrr/ogw_security_validations_backend",
                    props.branch,
                    {
                        actionName: "SynthStep",
                        authentication: cdk.SecretValue.secretsManager("aws-token"),
                    }
                ),
                commands: [
                    "cd infra_cdk",
                    "npm ci --cache .npm --prefer-offline --no-audit --no-fund",
                    "npm audit --omit=dev --audit-level=critical",
                    "npm run build",
                    "npx cdk synth",
                    "( cd ../web_app && npm ci --cache .npm --prefer-offline --no-audit --no-fund && npm audit --omit=dev --audit-level=critical )",
                    "( cd ../dashboard_app && npm ci --cache .npm --prefer-offline --no-audit --no-fund && npm audit --omit=dev --audit-level=critical )",
                    "cp -r cdk.out ../",
                ],
                primaryOutputDirectory: "infra_cdk/cdk.out",
            }),
            assetPublishingCodeBuildDefaults: {
                buildEnvironment: {
                    computeType: codebuild.ComputeType.MEDIUM
                }
            },
            synthCodeBuildDefaults: {
                buildEnvironment: {
                    computeType: codebuild.ComputeType.LARGE
                }
            },
            codeBuildDefaults: {
                buildEnvironment: {
                    buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
                    computeType: codebuild.ComputeType.MEDIUM,
                    privileged: true,
                    environmentVariables: {
                        NODE_VERSION: { value: "22" }
                    }
                },
                partialBuildSpec: codebuild.BuildSpec.fromObject({
                    version: "0.2",
                    phases: {
                        install: {
                            "runtime-versions": {
                                nodejs: "22"
                            },
                            // Pin npm to 10.9.9 across every CodeBuild-backed pipeline step
                            // (synth, asset publishing, per-stage build/deploy). The CodeBuild
                            // standard:7.0 image installs Node 22 with npm 11, whose stricter
                            // `npm ci` fails when an in-range transitive (e.g. semver) publishes a
                            // newer patch than the committed lockfile records — breaking the build
                            // with no repo change. npm 10.9.9 is the version the security-validated
                            // lockfiles pass `npm ci` under. This pins ONLY the toolchain: no
                            // package.json/dependency/lockfile change and the `npm ci` + `npm audit`
                            // (R19) gates run exactly as validated.
                            commands: [
                                "npm install -g npm@10.9.9",
                                "npm --version"
                            ]
                        }
                    }
                }),
                cache: codebuild.Cache.local(
                    codebuild.LocalCacheMode.DOCKER_LAYER,
                    codebuild.LocalCacheMode.SOURCE,
                    codebuild.LocalCacheMode.CUSTOM
                ),
            },
            crossAccountKeys: true,
            dockerEnabledForSynth: true,
            publishAssetsInParallel: true,
        });
        return pipeline;
    }
}