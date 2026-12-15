//TO execute this file:
//$ npx ts-node demo1Test.ts <phone_number> <cognito_client_id> <ws_mobile_api_url> <auth_code_transaction_api_url>

import { CognitoIdentityProviderClient, InitiateAuthCommand, RespondToAuthChallengeCommand, SignUpCommand } from "@aws-sdk/client-cognito-identity-provider";
import { AuthorizationCodeFlow, AuthorizationCodeStateRequest, AuthorizationCodeTransactionRequest, AuthorizationCodeTransactionResponse, SignInAnswerWithAuthorizationCode } from "mobile_app/layers/authorization_code/auth-code-transaction";
import WebSocket from 'ws';

const REGION = process.env.AWS_REGION;
if (!REGION) {
    throw new Error('Set the AWS_REGION environment variable');
}
const OPEN_GATEWAY_SCOPE = "dpv:FraudPreventionAndDetection#number-verification-verify-read"

let COGNITO_CLIENT_ID: string;
let OPEN_GATEWAY_CLIENT_ID: string;
let OPEN_GATEWAY_CALLBACK: string;
let WS_MOBILE_API_URL: string;
let OPENGATEWAY_AUTHORIZE_URL: string;
let AUTH_CODE_TRANSACTION_API_URL: string;

const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({
    region: REGION,
});

const log = (message: string) => console.log(`[${new Date().toISOString()}] ${message}`);

const requestAuthorizationCode = async (phoneNumber: string, transactionId: string, flow: AuthorizationCodeFlow): Promise<void> => {
    log('Requesting authorization code to Open Gateway...');
    const authCodeStateRequest: AuthorizationCodeStateRequest = {
        phoneNumber: phoneNumber,
        transactionId: transactionId,
        authorizationCodeFlow: flow
    }

    const encodedState = Buffer.from(JSON.stringify(authCodeStateRequest)).toString('base64');

    const authUrl = `${OPENGATEWAY_AUTHORIZE_URL}` +
        `?response_type=code` +
        `&client_id=${OPEN_GATEWAY_CLIENT_ID}` +
        `&scope=${encodeURIComponent(OPEN_GATEWAY_SCOPE)}` +
        `&redirect_uri=${encodeURIComponent(OPEN_GATEWAY_CALLBACK)}` +
        `&state=${encodedState}`;

    const response = await fetch(authUrl, {
        method: 'GET',
        headers: {
            'accept': 'application/json',
        },
    });
}

const callAuthCodeTransactionAPI = async (phoneNumber: string, flow: AuthorizationCodeFlow): Promise<AuthorizationCodeTransactionResponse> => {
    log('Calling Auth Code Transaction API...');
    const request: AuthorizationCodeTransactionRequest = {
        phoneNumber: phoneNumber,
        deviceType: "WEB",
        flowType: flow
    };
    const response = await fetch(AUTH_CODE_TRANSACTION_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
    });

    if (response.status !== 201) {
        throw new Error(`API call failed with status ${response.status}`);
    }

    const authCodeTransactionResponse = await response.json() as AuthorizationCodeTransactionResponse;

    log(`Auth Code Transaction API called successfully. TransactionId: ${authCodeTransactionResponse.transactionId}`);
    return authCodeTransactionResponse
};

const signUp = async (phoneNumber: string, transactionId: string): Promise<void> => {
    try {
        log('Creating user...');
        const response = await cognitoIdentityProviderClient.send(new SignUpCommand({
            ClientId: COGNITO_CLIENT_ID,
            Username: phoneNumber,
            Password: crypto.randomUUID() + 'Aa1!',
            UserAttributes: [{ Name: 'phone_number', Value: phoneNumber }],
            ClientMetadata: { transactionId: transactionId }
        }));

        log('User created');
    } catch (error: any) {
        if (error.name === 'UsernameExistsException') {
            log('✅ User already exists');
        } else {
            log('❌ Error: ' + error);
        }
    }
}

const signIn = async (phoneNumber: string, transactionId: string): Promise<string> => {
    try {
        log('Initiating authentication...');
        const initResponse = await cognitoIdentityProviderClient.send(new InitiateAuthCommand({
            ClientId: COGNITO_CLIENT_ID,
            AuthFlow: 'CUSTOM_AUTH',
            AuthParameters: { USERNAME: phoneNumber },
        }));

        const answer: SignInAnswerWithAuthorizationCode = {
            transactionId: transactionId,
            flowType: "SIGNIN",
            authorizationCodeCds: undefined,
            subscription1: false
        }

        const finalResponse = await cognitoIdentityProviderClient.send(new RespondToAuthChallengeCommand({
            ClientId: COGNITO_CLIENT_ID,
            ChallengeName: 'CUSTOM_CHALLENGE',
            Session: initResponse.Session,
            ChallengeResponses: {
                USERNAME: phoneNumber,
                ANSWER: JSON.stringify(answer)
            },
        }));

        if (finalResponse.AuthenticationResult?.AccessToken) {
            log('----------------')
            log('✅ Authentication successful!');
            log('Access Token: ' + finalResponse.AuthenticationResult.AccessToken);
            log('----------------')
            return finalResponse.AuthenticationResult.AccessToken;
        } else {
            log('❌ Authentication failed');
            throw new Error('Authentication failed');
        }
    } catch (error) {
        log('❌ Error: ' + error);
        throw error;
    }
}

const connectWebSocket = (accessToken: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        log('Connecting to WebSocket...');
        const ws = new WebSocket(`${WS_MOBILE_API_URL}?token=${accessToken}`);

        ws.on('open', () => {
            log('✅ WebSocket connected');
            log('Sending message to demo1 route...');
            ws.send(JSON.stringify({ action: 'demo1', message: '' }));
        });

        ws.on('message', (data: WebSocket.Data) => {
            log(`📩 Message received: ${data.toString()}`);
        });

        ws.on('error', (error) => {
            log(`❌ WebSocket error: ${error.message}`);
            reject(error);
        });

        ws.on('disconnect', () => {
            log('WebSocket disconnected');
            resolve();
        });

        ws.on('close', () => {
            log('WebSocket closed');
            resolve();
        });
    });
}

(async () => {
    const startTime = Date.now();
    const [phoneNumber, cognitoClientId, wsMobileApiUrl, authCodeTransactionApiUrl] = process.argv.slice(2);

    if (!phoneNumber || !cognitoClientId || !wsMobileApiUrl || !authCodeTransactionApiUrl) {
        log('Usage: npx ts-node demo1Test.ts <phone_number> <cognito_client_id> <ws_mobile_api_url> <auth_code_transaction_api_url>');
        process.exit(1);
    }

    log(`Starting demo1 test for phone number: ${phoneNumber}`);

    COGNITO_CLIENT_ID = cognitoClientId;
    WS_MOBILE_API_URL = wsMobileApiUrl;
    AUTH_CODE_TRANSACTION_API_URL = `${authCodeTransactionApiUrl}/authorizationcodetransactions`;
    OPEN_GATEWAY_CALLBACK = `${authCodeTransactionApiUrl}/authorizationcodecallback`

    log('Starting the signup process')
    let authCodeTransactionResponse = await callAuthCodeTransactionAPI(phoneNumber, 'SIGNUP')
    OPEN_GATEWAY_CLIENT_ID = authCodeTransactionResponse.clientId;
    OPENGATEWAY_AUTHORIZE_URL = `${authCodeTransactionResponse.baseUrl}/authorize`;

    await requestAuthorizationCode(phoneNumber, authCodeTransactionResponse.transactionId, 'SIGNUP');
    await signUp(phoneNumber, authCodeTransactionResponse.transactionId);

    log('Starting the signin process')
    authCodeTransactionResponse = await callAuthCodeTransactionAPI(phoneNumber, 'SIGNIN')
    await requestAuthorizationCode(phoneNumber, authCodeTransactionResponse.transactionId, 'SIGNIN');
    const accessToken = await signIn(phoneNumber, authCodeTransactionResponse.transactionId);

    log('Starting the open gateway verifications')
    await connectWebSocket(accessToken);

    const totalTime = Date.now() - startTime;
    log(`Total execution time: ${totalTime}ms`);
})();