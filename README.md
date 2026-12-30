# Aplicação de backend de exemplo, para hospedar na AWS, utilizando Open Gateway

🇺🇸 [Read in English](README.en.md).

Backend e aplicações web do projeto de demonstração **Open Gateway** (CAMARA). O repositório reúne o aplicativo web (Next.js + AWS Amplify Gen 2), um dashboard que acompanha leads por *source tag* e a infraestrutura em AWS CDK que provisiona as APIs usadas pelos apps Android e iOS e o pipeline de implantação.

· Desenvolvido pelo xGMobile - Centro de Competência EMBRAPII Inatel em Redes 5G e 6G.

📖 Deseja conhecer mais sobre Open Gateway? Conheça nossos **cursos de capacitação online**:
- [Capacitação em Open Gateway - Android](https://online.inatel.br/curso/capacitacao-em-open-gateway-android/)
- [Capacitação em Open Gateway - iOS](https://online.inatel.br/curso/capacitacao-em-open-gateway-ios/)

Os projetos dos aplicativos para dispositivos móveis se encontram nos seguintes repositórios:
- [Aplicativo Android](https://github.com/inatelcrr/app_open_gateway_android-)
- [Aplicativo iOS](https://github.com/inatelcrr/app_open_gateway_ios)

Tags: Open Gateway, AWS, AWS Cloud Development Kit, AWS Lambda, TypeScript

## Componentes

| Pasta | Descrição |
|---|---|
| `web_app/` | Aplicativo web em Next.js 15 / React 19 / MUI. O backend Amplify Gen 2 (auth, dados, Lambdas) fica em `web_app/amplify/`. |
| `dashboard_app/` | Dashboard em Next.js para criar source tags e ver KPIs, leads ao longo do tempo, mapa do Brasil e telefones anonimizados. |
| `infra_cdk/` | AWS CDK (TypeScript): pipeline CI/CD, API Gateway mobile, Lambdas, layers, DynamoDB, alarmes e hospedagem do dashboard. |

Repositórios relacionados: `app_open_gateway_android` e `app_open_gateway_ios` (clientes mobile das APIs definidas aqui).

## Funcionalidades

- **Cadastro e login por número de telefone.** Desafio customizado do Cognito e transações de authorization code, combinados com Number Verification, SIM Swap e Device Swap.
- **Login entre dispositivos.** Um QR code e uma URL curta na web autenticam o usuário a partir do celular, com conexão WebSocket para atualização de status.
- **KYC Match.** Compara os dados do usuário com os registros da operadora e armazena o resultado por campo.
- **Demos do Open Gateway.** Device Location Verification, Device Status Roaming, Scam Signal, SMS 2FA e carona compartilhada, expostos por API Gateway e APIs WebSocket.
- **Log de operações.** Cada chamada ao Open Gateway entra em uma fila (SQS), é consumida por uma Lambda e gravada no DynamoDB. Os apps mobile leem esse log por `GET operations`.
- **Exclusão de conta** para usuários web e mobile.
- **Dashboard de leads.** Source tags, KPIs, leads ao longo do tempo, mapa por estado e tabela de telefones anonimizados, atrás de um user pool Cognito próprio.
- **Throttling e alarmes.** Rate limit com bloqueios temporários e permanentes, alarmes CloudWatch com notificações SNS e armazenamento de analytics.
- **Quatro ambientes.** `dev`, `qa`, `staging` e `prod`, cada um em uma conta AWS e região de sua escolha.

## Arquitetura

### `web_app/`

- **Páginas** (`src/app`): login (`user/signin`), área logada (`app/`, `app/profile`, `app/user-info`, `app/user-registration`, `app/simulation`, `app/phone/details`) e páginas públicas (`pages/demo`, `pages/docs`, `pages/course`, `pages/mobileapp`, `pages/policies`).
- **Backend Amplify** (`amplify/`):
  - `auth/`, `data/`: Cognito e modelos AppSync/DynamoDB (`AssociatedDevices`, `OpenGatewayLogs`, `Operations`, `OpenGatewayTempEvents`, `KycMatchData`, `UserCompleteRegistration`).
  - `functions/`: `kyc-matcher`, `location-service`, `device-location-verification`, `device-status-roaming`, `scam-signal`, `carrier-lookup`, `associate-number`, `account-deletion`, `open-gateway-logs-consumer`, `phone-number-association-consumer`, `encryption` e `api-gateway` (API REST do app web).
  - `custom/`: stacks CDK adicionais (consumidor de logs, associação de números, WAF do AppSync, alarmes DynamoDB, recursos compartilhados).
- **Build:** o `amplify.yml` instala as dependências das layers de `infra_cdk/` e executa `npx ampx pipeline-deploy`.

### `dashboard_app/`

- Rotas: `/` (lista de tags), `/tags/[tag]` (detalhe da tag) e `/signin`.
- Autenticação com Amazon Cognito (`src/lib/auth`), cookies de sessão, validação de JWT com `jose` e proteção de rotas em `src/middleware.ts`.
- Cliente da API em `src/lib/dashboard-api.ts`; gráficos com `@mui/x-charts`; dados do mapa em `public/geo/br-states.json`.
- Hospedado no Amplify Hosting com `output: standalone`. O `.amplify/generate-manifest.js` gera o manifesto de implantação após o `next build`.

### `infra_cdk/`

| Local | Finalidade |
|---|---|
| `bin/infra_cdk.ts` | Um `PipelineStack` por ambiente. |
| `lib/pipeline/` | CodePipeline com `MobileAppStage`, `AmplifyAppStage` e `DashboardStage`. |
| `lib/stacks/mobile_app/` | API Gateway, triggers do Cognito, authorization code, login entre dispositivos, KYC match, user phone info, delete user phone, demos, fila de logs e log de operações. |
| `lib/stacks/dashboard/` | Cognito do dashboard, funções, HTTP API e hospedagem. |
| `lib/stacks/alarms/` | Alarmes, SNS, mecanismo de throttling e analytics. |
| `lib/stacks/config/` | Configuração e dados sensíveis. |
| `mobile_app/`, `alarms/` | Handlers Lambda, layers e serviços compartilhados (CORS, máscara de telefone, criptografia, validação de números, escape de HTML). |
| `test/`, `utils/` | Testes Jest e scripts auxiliares (`demoTests`, `waitAmplifyDeploy`). |

### Endpoints das APIs

API Gateway mobile (`infra_cdk`):

| Endpoint | Finalidade |
|---|---|
| `userphonesinfo` | Informações do telefone do usuário |
| `kycmatch` | Valida / consulta dados do KYC Match |
| `operations` | Operações do Open Gateway paginadas |
| `deleteuserphone` | Exclui o usuário |
| `wsdemoticket` | Ticket de acesso ao WebSocket das demos |
| `genericdemo2`, `genericdemo3` | Demos genéricas (carona compartilhada e outras) |

API REST web (`web_app/amplify/functions/api-gateway`): `kyc-match`, mais os recursos de associate number, QR code shortener, location service, carrier lookup, account deletion, device status roaming, scam signal e device location verification.

HTTP API do dashboard:

| Endpoint | Finalidade |
|---|---|
| `GET` / `POST /source-tags` | Lista / cria source tags |
| `GET /source-tags/{tag}/analytics` | KPIs e séries temporais de uma tag |
| `GET /source-tags/{tag}/phones` | Telefones anonimizados de uma tag (paginação por cursor) |

## Tecnologias

TypeScript 5, Next.js 15.5, React 19, MUI 7, AWS Amplify Gen 2, AWS CDK 2 (`aws-cdk-lib`), Lambda, API Gateway, Cognito, AppSync, DynamoDB, SQS, Firehose, KMS, Amazon Location Service, Powertools Logger, X-Ray, `jose`, Vitest, Cypress e Jest. As versões exatas estão em cada `package.json`.

## Instalação

1. Instale o [Node.js 22](https://nodejs.org) (o build do Amplify também usa a versão 22) e o npm.
2. Instale e configure o AWS CLI (`aws configure` ou `aws configure sso`) com credenciais da conta de destino.
3. Clone o repositório e instale as dependências de cada projeto necessário:

```bash
git clone <url-do-repositorio>
cd app_open_gateway_backend

(cd infra_cdk     && npm ci)
(cd web_app       && npm ci)
(cd web_app/amplify && npm ci)
(cd dashboard_app && npm ci)
```

4. As layers das Lambdas têm dependências próprias. Instale-as antes de compilar ou implantar `web_app` ou `infra_cdk`:

```bash
for d in open_gateway open_gateway_demo delete_user_phone user_phone_info authorization_code carrier_lookup location-service; do
  (cd infra_cdk/mobile_app/layers/$d && npm ci)
done
(cd infra_cdk/alarms/layers/throttling_layer && npm ci)
```

5. Forneça a configuração de ambiente descrita abaixo e execute cada projeto.

## Primeiros passos

### Requisitos

- Node.js 22 e npm
- AWS CLI com credenciais da conta de destino
- Acesso às credenciais do Open Gateway / operadora do seu ambiente (armazenadas na AWS, não no repositório)

### Aplicativo web

```bash
cd web_app
npm ci
npm run dev           # http://localhost:3000
npm run lint
npm run test          # Vitest
npm run cypress:open  # E2E
```

O `amplify_outputs.json` aponta para um ambiente Amplify já implantado. Para um sandbox próprio, execute `npx ampx sandbox` em `web_app/`.

### Dashboard

```bash
cd dashboard_app
npm ci
npm run dev
npm run build
```

Variáveis de ambiente lidas pelo app: `NEXT_PUBLIC_COGNITO_REGION`, `NEXT_PUBLIC_DASHBOARD_USER_POOL_ID`, `NEXT_PUBLIC_DASHBOARD_USER_POOL_CLIENT_ID`, `NEXT_PUBLIC_DASHBOARD_API_URL`, `NEXT_PUBLIC_DEMO` e `NEXT_PUBLIC_ENV`. Na implantação, o `DashboardHostingStack` as fornece. Para execução local, coloque-as em `.env.local`.

### Variáveis de ambiente

Nenhum ID de conta ou região está fixo no código. Defina-os antes de executar o `cdk`:

| Variável | Descrição |
|---|---|
| `AWS_REGION` | Região em que todos os ambientes são implantados (por exemplo `us-east-1`). Obrigatória. |
| `<ENV>_ACCOUNT_ID` | ID da conta AWS do ambiente. `<ENV>` é `DEV`, `QA`, `STAGING` ou `PROD`. Um ambiente só é sintetizado quando seu ID de conta está definido. |
| `<ENV>_AMPLIFY_APP_ID` | ID do app Amplify do ambiente. |
| `<ENV>_APPSYNC_ID` | ID da API AppSync do ambiente. |
| `<ENV>_MOBILE_USER_POOL_ID` | ID do user pool Cognito do app mobile. |
| `<ENV>_WEB_USER_POOL_ID` | ID do user pool Cognito do app web. |

Exemplo para o ambiente dev:

```bash
export AWS_REGION=<sua-regiao>
export DEV_ACCOUNT_ID=<id-da-sua-conta>
export DEV_AMPLIFY_APP_ID=<id-do-app-amplify>
export DEV_APPSYNC_ID=<id-da-api-appsync>
export DEV_MOBILE_USER_POOL_ID=<id-do-user-pool-mobile>
export DEV_WEB_USER_POOL_ID=<id-do-user-pool-web>
```

O app web também lê `AUTHORIZATION_CODE_API_URL` (URL base da API de authorization code, por exemplo `https://<api-id>.execute-api.<regiao>.amazonaws.com/dev`) no servidor e `NEXT_PUBLIC_COGNITO_REGION` para a Content Security Policy.

### Infraestrutura

```bash
cd infra_cdk
npm ci
npm run build                         # tsc
npm test                              # Jest
npx cdk synth  xGOGW1PipelineStackDev
npx cdk deploy xGOGW1PipelineStackDev
```

Stacks: `xGOGW1PipelineStackDev`, `xGOGW1PipelineStackQa`, `xGOGW1PipelineStackStaging` e `xGOGW1PipelineStackProd`. Cada uma acompanha a branch de mesmo nome.

## Estrutura do projeto

```
.
├── web_app/
│   ├── amplify/          Backend Amplify Gen 2 (auth, data, functions, custom)
│   ├── cypress/          Testes E2E
│   └── src/              App Next.js, services, hooks, interfaces
├── dashboard_app/
│   ├── .amplify/         Script do manifesto de hospedagem
│   └── src/              Páginas, componentes, auth, cliente da API
└── infra_cdk/
    ├── bin/              Ponto de entrada do CDK
    ├── lib/              Pipeline, stages e stacks
    ├── mobile_app/       Lambdas, layers e serviços compartilhados
    ├── alarms/           Lambdas e layers de throttling
    ├── test/             Testes Jest
    └── utils/            Scripts auxiliares
```

## Notas de segurança

- Nunca versione segredos, keystores ou arquivos `.env`. Valores sensíveis ficam na `sensitive-data-stack` e em armazenamento gerenciado da AWS.
- As origens permitidas ficam centralizadas em `infra_cdk/lib/config/cors-config.ts` e `web_app/amplify/config/cors-config.ts`.
- Telefones são mascarados no dashboard (`phone-mask.ts`). Dados do usuário são criptografados com KMS antes de serem gravados.
- A API do dashboard usa um Lambda authorizer que valida tokens do Cognito.
- Os arquivos `.js` e `.d.ts` em `infra_cdk/` são gerados pelo `tsc`.

## Testes

- `infra_cdk/test/`: testes Jest de CORS, authorizer do dashboard, criação de source tag, codec de cursor, analytics e telefones por tag, throttling, geolocalização por DDD, escape de HTML e máscara de telefone.
- `web_app/`: Vitest configurado (`vitest.config.ts`) e uma spec E2E do Cypress (`cypress/e2e/app.cy.js`) que verifica a tela de login.
- As etapas de testes unitários e E2E do pipeline (`pipeline-stack.ts`) estão comentadas no momento.
