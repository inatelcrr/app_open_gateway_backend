import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

export interface DashboardAuthStackProps extends StackProps {
    branch: string;
}

export class DashboardAuthStack extends Stack {
    public readonly userPool: cognito.UserPool;
    public readonly userPoolClient: cognito.UserPoolClient;

    constructor(scope: Construct, id: string, props: DashboardAuthStackProps) {
        super(scope, id, props);

        const branch = props.branch.toLowerCase();
        const protectedEnv = branch === "prod" || branch === "staging";

        // Admin-created users only (decision 9): no self sign-up. SMS OTP is the mandatory second
        // factor. NOTE (admin console step, no code): the admin must create each user with
        // email_verified=true AND phone_number_verified=true so SMS MFA is deliverable on first
        // sign-in (admin-created users do not traverse the self-service autoVerify path).
        this.userPool = new cognito.UserPool(this, "xGOGW1DashboardUserPool", {
            userPoolName: "xGOGW1DashboardUserPool",
            selfSignUpEnabled: false,
            signInAliases: { email: true },
            standardAttributes: {
                email: { required: true, mutable: true },
                phoneNumber: { required: true, mutable: true },
            },
            mfa: cognito.Mfa.REQUIRED,
            mfaSecondFactor: { sms: true, otp: false },
            autoVerify: { email: true, phone: true },
            passwordPolicy: {
                minLength: 8,
                requireLowercase: true,
                requireUppercase: true,
                requireDigits: true,
                requireSymbols: true,
                tempPasswordValidity: Duration.days(7),
            },
            accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
            // CDK creates the SMS role so Cognito can publish the OTP via SNS.
            removalPolicy: protectedEnv ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
        });

        this.userPoolClient = this.userPool.addClient("xGOGW1DashboardWebClient", {
            userPoolClientName: "xGOGW1DashboardWebClient",
            generateSecret: false,
            // Sign-in runs on the dashboard server (server actions), which calls Cognito with
            // USER_PASSWORD_AUTH over TLS; the browser never talks to Cognito, so SRP is not
            // needed. Refresh-token auth is always enabled by CDK.
            authFlows: { userPassword: true },
            accessTokenValidity: Duration.minutes(15),
            idTokenValidity: Duration.minutes(15),
            refreshTokenValidity: Duration.days(1),
            preventUserExistenceErrors: true,
        });

        // grants them read-only and denies the write route.
        new cognito.CfnUserPoolGroup(this, "xGOGW1DashboardReadonlyGroup", {
            userPoolId: this.userPool.userPoolId,
            groupName: "dashboard-readonly",
            description: "Dashboard read-only operators (denied POST /source-tags).",
        });

        new ssm.StringParameter(this, "xGOGW1DashboardUserPoolIdParam", {
            parameterName: "/xg-open-gateway/dashboard/user-pool-id",
            stringValue: this.userPool.userPoolId,
            description: "Dashboard Cognito User Pool Id",
        });

        new ssm.StringParameter(this, "xGOGW1DashboardWebClientIdParam", {
            parameterName: "/xg-open-gateway/dashboard/web-client-id",
            stringValue: this.userPoolClient.userPoolClientId,
            description: "Dashboard Cognito Web Client Id",
        });
    }
}
