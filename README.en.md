# Example backend application, to host on AWS, using Open Gateway

🇧🇷 [Leia em português](README.md)

Backend and web applications of the **Open Gateway** (CAMARA) demo project. The repository holds the web app (Next.js + AWS Amplify Gen 2), a dashboard that tracks leads by *source tag*, and the AWS CDK infrastructure that provisions the APIs used by the Android and iOS apps and the deployment pipeline.

· Developed by xGMobile - EMBRAPII Inatel Competence Center in 5G and 6G Networks.

📖 Do you want to know more about Open Gateway? Discover our **online training courses**:
- [Training in Open Gateway - Android](https://online.inatel.br/curso/capacitacao-em-open-gateway-android/)
- [Training in Open Gateway - iOS](https://online.inatel.br/curso/capacitacao-em-open-gateway-ios/)

The mobile application projects can be found in the following repositories:
- [Android application](https://github.com/inatelcrr/app_open_gateway_android-)
- [iOS application](https://github.com/inatelcrr/app_open_gateway_ios)

Tags: Open Gateway, AWS, AWS Cloud Development Kit, AWS Lambda, TypeScript

## Components

| Folder | Description |
|---|---|
| `web_app/` | Web app in Next.js 15 / React 19 / MUI. Its Amplify Gen 2 backend (auth, data, Lambdas) is in `web_app/amplify/`. |
| `dashboard_app/` | Next.js dashboard to create source tags and view KPIs, leads over time, a Brazil map and anonymized phone numbers. |
| `infra_cdk/` | AWS CDK (TypeScript): CI/CD pipeline, mobile API Gateway, Lambdas, layers, DynamoDB, alarms and dashboard hosting. |

Related repositories: `app_open_gateway_android` and `app_open_gateway_ios` (mobile clients of the APIs defined here).

## Features

- **Phone-number sign in and sign up.** Cognito custom auth challenge and authorization code transactions, combined with Number Verification, SIM Swap and Device Swap.
- **Cross-device sign in.** A QR code and short URL on the web signs the user in from the phone, with a WebSocket connection for status updates.
- **KYC Match.** Compares user data with the operator's records and stores the per-field result.
- **Open Gateway demos.** Device Location Verification, Device Status Roaming, Scam Signal, SMS 2FA and ride sharing demos, exposed through API Gateway and WebSocket APIs.
- **Operations log.** Each Open Gateway call is queued (SQS), consumed by a Lambda and stored in DynamoDB. The mobile apps read it through `GET operations`.
- **Account deletion** for web and mobile users.
- **Lead dashboard.** Source tags, KPIs, leads over time, state-level map and anonymized phone table, behind its own Cognito user pool.
- **Throttling and alarms.** Rate limiting with temporary and permanent blocks, CloudWatch alarms with SNS notifications, and analytics storage.
- **Four environments.** `dev`, `qa`, `staging` and `prod`, each in its own AWS account and region you choose.

## Architecture

### `web_app/`

- **Pages** (`src/app`): sign in (`user/signin`), authenticated area (`app/`, `app/profile`, `app/user-info`, `app/user-registration`, `app/simulation`, `app/phone/details`) and public pages (`pages/demo`, `pages/docs`, `pages/course`, `pages/mobileapp`, `pages/policies`).
- **Amplify backend** (`amplify/`):
  - `auth/`, `data/`: Cognito and AppSync/DynamoDB models (`AssociatedDevices`, `OpenGatewayLogs`, `Operations`, `OpenGatewayTempEvents`, `KycMatchData`, `UserCompleteRegistration`).
  - `functions/`: `kyc-matcher`, `location-service`, `device-location-verification`, `device-status-roaming`, `scam-signal`, `carrier-lookup`, `associate-number`, `account-deletion`, `open-gateway-logs-consumer`, `phone-number-association-consumer`, `encryption` and `api-gateway` (REST API for the web app).
  - `custom/`: extra CDK stacks (logs consumer, number association, AppSync WAF, DynamoDB alarms, shared resources).
- **Build:** `amplify.yml` installs the layer dependencies from `infra_cdk/` and runs `npx ampx pipeline-deploy`.

### `dashboard_app/`

- Routes: `/` (tag list), `/tags/[tag]` (tag detail) and `/signin`.
- Authentication with Amazon Cognito (`src/lib/auth`), session cookies, JWT validation with `jose` and route protection in `src/middleware.ts`.
- API client in `src/lib/dashboard-api.ts`; charts with `@mui/x-charts`; map data in `public/geo/br-states.json`.
- Hosted on Amplify Hosting with `output: standalone`. `.amplify/generate-manifest.js` builds the deploy manifest after `next build`.

### `infra_cdk/`

| Location | Purpose |
|---|---|
| `bin/infra_cdk.ts` | One `PipelineStack` per environment. |
| `lib/pipeline/` | CodePipeline with `MobileAppStage`, `AmplifyAppStage` and `DashboardStage`. |
| `lib/stacks/mobile_app/` | API Gateway, Cognito triggers, authorization code, cross-device sign in, KYC match, user phone info, delete user phone, demos, logs queue and operations log. |
| `lib/stacks/dashboard/` | Dashboard Cognito, functions, HTTP API and hosting. |
| `lib/stacks/alarms/` | Alarms, SNS, throttling mechanism and analytics. |
| `lib/stacks/config/` | Configuration and sensitive data. |
| `mobile_app/`, `alarms/` | Lambda handlers, layers and shared services (CORS, phone masking, encryption, number validation, HTML escaping). |
| `test/`, `utils/` | Jest tests and helper scripts (`demoTests`, `waitAmplifyDeploy`). |

### API endpoints

Mobile API Gateway (`infra_cdk`):

| Endpoint | Purpose |
|---|---|
| `userphonesinfo` | User phone info |
| `kycmatch` | Validates / fetches KYC Match data |
| `operations` | Paginated Open Gateway operations |
| `deleteuserphone` | Deletes the user |
| `wsdemoticket` | Access ticket for the demo WebSocket |
| `genericdemo2`, `genericdemo3` | Generic demos (ride sharing and others) |

Web REST API (`web_app/amplify/functions/api-gateway`): `kyc-match`, plus the resources for associate number, QR code shortener, location service, carrier lookup, account deletion, device status roaming, scam signal and device location verification.

Dashboard HTTP API:

| Endpoint | Purpose |
|---|---|
| `GET` / `POST /source-tags` | Lists / creates source tags |
| `GET /source-tags/{tag}/analytics` | KPIs and time series for a tag |
| `GET /source-tags/{tag}/phones` | Anonymized phone numbers for a tag (cursor pagination) |

## Tech stack

TypeScript 5, Next.js 15.5, React 19, MUI 7, AWS Amplify Gen 2, AWS CDK 2 (`aws-cdk-lib`), Lambda, API Gateway, Cognito, AppSync, DynamoDB, SQS, Firehose, KMS, Amazon Location Service, Powertools Logger, X-Ray, `jose`, Vitest, Cypress and Jest. Exact versions are in each `package.json`.

## Installation

1. Install [Node.js 22](https://nodejs.org) (the Amplify build also uses 22) and npm.
2. Install and configure the AWS CLI (`aws configure`, or `aws configure sso`) with credentials for the target account.
3. Clone the repository and install the dependencies of each project you need:

```bash
git clone <repository-url>
cd app_open_gateway_backend

(cd infra_cdk     && npm ci)
(cd web_app       && npm ci)
(cd web_app/amplify && npm ci)
(cd dashboard_app && npm ci)
```

4. The Lambda layers have their own dependencies. Install them before building or deploying `web_app` or `infra_cdk`:

```bash
for d in open_gateway open_gateway_demo delete_user_phone user_phone_info authorization_code carrier_lookup location-service; do
  (cd infra_cdk/mobile_app/layers/$d && npm ci)
done
(cd infra_cdk/alarms/layers/throttling_layer && npm ci)
```

5. Provide the environment configuration described below, then run each project.

## Getting started

### Requirements

- Node.js 22 and npm
- AWS CLI with credentials for the target account
- Access to the Open Gateway / operator credentials for your environment (stored in AWS, not in the repository)

### Web app

```bash
cd web_app
npm ci
npm run dev           # http://localhost:3000
npm run lint
npm run test          # Vitest
npm run cypress:open  # E2E
```

`amplify_outputs.json` points to a deployed Amplify environment. For a personal sandbox, run `npx ampx sandbox` in `web_app/`.

### Dashboard

```bash
cd dashboard_app
npm ci
npm run dev
npm run build
```

Environment variables read by the app: `NEXT_PUBLIC_COGNITO_REGION`, `NEXT_PUBLIC_DASHBOARD_USER_POOL_ID`, `NEXT_PUBLIC_DASHBOARD_USER_POOL_CLIENT_ID`, `NEXT_PUBLIC_DASHBOARD_API_URL`, `NEXT_PUBLIC_DEMO` and `NEXT_PUBLIC_ENV`. At deploy time `DashboardHostingStack` provides them. For local runs, put them in `.env.local`.

### Environment variables

No account ID or region is hard-coded. Define them before running `cdk`:

| Variable | Description |
|---|---|
| `AWS_REGION` | Region where all environments are deployed (for example `us-east-1`). Required. |
| `<ENV>_ACCOUNT_ID` | AWS account ID of the environment. `<ENV>` is `DEV`, `QA`, `STAGING` or `PROD`. An environment is only synthesized when its account ID is set. |
| `<ENV>_AMPLIFY_APP_ID` | ID of the Amplify app for the environment. |
| `<ENV>_APPSYNC_ID` | ID of the AppSync API for the environment. |
| `<ENV>_MOBILE_USER_POOL_ID` | Cognito user pool ID of the mobile app. |
| `<ENV>_WEB_USER_POOL_ID` | Cognito user pool ID of the web app. |

Example for the dev environment:

```bash
export AWS_REGION=<your-region>
export DEV_ACCOUNT_ID=<your-account-id>
export DEV_AMPLIFY_APP_ID=<amplify-app-id>
export DEV_APPSYNC_ID=<appsync-api-id>
export DEV_MOBILE_USER_POOL_ID=<mobile-user-pool-id>
export DEV_WEB_USER_POOL_ID=<web-user-pool-id>
```

The web app also reads `AUTHORIZATION_CODE_API_URL` (base URL of the authorization code API, for example `https://<api-id>.execute-api.<region>.amazonaws.com/dev`) on the server side and `NEXT_PUBLIC_COGNITO_REGION` for the Content Security Policy.

### Infrastructure

```bash
cd infra_cdk
npm ci
npm run build                         # tsc
npm test                              # Jest
npx cdk synth  xGOGW1PipelineStackDev
npx cdk deploy xGOGW1PipelineStackDev
```

Stacks: `xGOGW1PipelineStackDev`, `xGOGW1PipelineStackQa`, `xGOGW1PipelineStackStaging` and `xGOGW1PipelineStackProd`. Each tracks the branch of the same name.

## Project layout

```
.
├── web_app/
│   ├── amplify/          Amplify Gen 2 backend (auth, data, functions, custom)
│   ├── cypress/          E2E tests
│   └── src/              Next.js app, services, hooks, interfaces
├── dashboard_app/
│   ├── .amplify/         Hosting manifest script
│   └── src/              Pages, components, auth, API client
└── infra_cdk/
    ├── bin/              CDK entry point
    ├── lib/              Pipeline, stages and stacks
    ├── mobile_app/       Lambdas, layers and shared services
    ├── alarms/           Throttling Lambdas and layers
    ├── test/             Jest tests
    └── utils/            Helper scripts
```

## Security notes

- Never commit secrets, keystores or `.env` files. Sensitive values live in `sensitive-data-stack` and AWS-managed storage.
- Allowed origins are centralized in `infra_cdk/lib/config/cors-config.ts` and `web_app/amplify/config/cors-config.ts`.
- Phone numbers are masked in the dashboard (`phone-mask.ts`). User data is encrypted with KMS before it is stored.
- The dashboard API uses a Lambda authorizer that validates Cognito tokens.
- The `.js` and `.d.ts` files in `infra_cdk/` are generated by `tsc`.

## Tests

- `infra_cdk/test/`: Jest tests for CORS, dashboard authorizer, source tag creation, cursor codec, tag analytics and phones, throttling, DDD geolocation, HTML escaping and phone masking.
- `web_app/`: Vitest configured (`vitest.config.ts`) and one Cypress E2E spec (`cypress/e2e/app.cy.js`) that checks the sign-in screen.
- The unit and E2E steps in the pipeline (`pipeline-stack.ts`) are currently commented out.
