import { CognitoIdentityProviderClient, GlobalSignOutCommand, InitiateAuthCommand, RespondToAuthChallengeCommand, SignUpCommand, UsernameExistsException, UserNotFoundException } from "@aws-sdk/client-cognito-identity-provider";
import { AuthorizationCodeFlow, AuthorizationCodeTransactionCdsRequest, AuthorizationCodeTransactionCdsResponse, AuthorizationCodeTransactionRequest, AuthorizationCodeTransactionResponse, SignInAnswerWithAuthorizationCode } from "../../../infra_cdk/mobile_app/layers/authorization_code/auth-code-transaction";
import { OpenGatewayDemoWSAccessTicketResponse } from "../../../infra_cdk/mobile_app/layers/open_gateway_demo/open-gateway-demo";

export const validatePhoneNumber = (phone: string): boolean => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 15;
}

export const callAuthCodeTransactionAPI = async (options: {
    phoneNumber: string,
    flow: AuthorizationCodeFlow,
    authCodeTransactionApiUrl: string
}): Promise<AuthorizationCodeTransactionResponse> => {
    const request: AuthorizationCodeTransactionRequest = {
        phoneNumber: options.phoneNumber,
        deviceType: "WEB",
        flowType: options.flow
    };
    const response = await fetch(options.authCodeTransactionApiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
    });

    if (response.status >= 400) {
        throw new Error(`API call failed with status ${response.status}`);
    }

    const authCodeTransactionResponse = await response.json() as AuthorizationCodeTransactionResponse;

    return authCodeTransactionResponse
};

export const callAuthCodeTransactionCdsAPI = async (options: {
    phoneNumber: string,
    flow: AuthorizationCodeFlow,
    authCodeTransactionApiUrl: string
}): Promise<AuthorizationCodeTransactionCdsResponse> => {
    const request: AuthorizationCodeTransactionCdsRequest = {
        phoneNumber: options.phoneNumber,
        deviceType: "WEB",
        flowType: options.flow
    };
    const response = await fetch(options.authCodeTransactionApiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
    });

    if (response.status >= 400) {
        throw new Error(`API call failed with status ${response.status}`);
    }

    const authorizationCodeTransactionCdsResponse = await response.json() as AuthorizationCodeTransactionCdsResponse;

    return authorizationCodeTransactionCdsResponse
};

export const deleteAuthCodeTransactionCdsAPI = async (options: {
    transactionId: string,
    accessToken: string,
    authCodeTransactionApiUrl: string
}): Promise<boolean> => {
    const response = await fetch(`${options.authCodeTransactionApiUrl}/${options.transactionId}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': options.accessToken
        },
    });

    if (response.status >= 400) {
        return false
    }

    return true
};

export async function createOpenGatewayDemoWSAccessTicket(options: {
    wsDemoTicketUrl: string
    accessToken: string | null,
}): Promise<OpenGatewayDemoWSAccessTicketResponse> {
    // R17/F-05: scope is no longer sent by the client; the server derives it from grantedScope.
    const response = await fetch(`${options.wsDemoTicketUrl}wsdemoticket`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${options.accessToken}`
        },
        body: JSON.stringify({})
    });

    if (response.status >= 400) {
        throw new Error(`API call failed with status ${response.status}`);
    }

    return await response.json() as OpenGatewayDemoWSAccessTicketResponse;
}

export const requestAuthorizationCode = async (options: {
    phoneNumber: string,
    transactionId: string,
    flow: AuthorizationCodeFlow,
    authorizeUrl: string,
    clientId: string,
    scope: string,
    callbackUrl: string,
    state: string
}): Promise<void> => {
    const authUrl = `${options.authorizeUrl}` +
        `?response_type=code` +
        `&client_id=${options.clientId}` +
        `&scope=${encodeURIComponent(options.scope)}` +
        `&redirect_uri=${encodeURIComponent(options.callbackUrl)}` +
        `&state=${options.state}`;

    // The carrier /authorize issues a cross-origin 302 to our authorizationcodecallback. On a
    // redirected cross-origin request the browser sends Origin: null, so the callback's CORS
    // response can never be made readable without echoing `null`/`*` (forbidden by R11, CORS
    // hardening). This GET only needs to fire so the callback captures the auth code as a
    // side effect; the browser does not read the response. Use no-cors (mirrors the cds.html
    // fix): simple request, no preflight, opaque response (status always 0, intentionally not
    // inspected). Success/failure is observed downstream when signIn either finds the captured
    // code or not.
    await fetch(authUrl, {
        method: 'GET',
        mode: 'no-cors',
    });
}

export const signUp = async (options: {
    cognitoIdentityProviderClient: CognitoIdentityProviderClient,
    phoneNumber: string,
    transactionId: string,
    clientId: string,
}): Promise<void> => {
    try {
        await options.cognitoIdentityProviderClient.send(new SignUpCommand({
            ClientId: options.clientId,
            Username: options.phoneNumber,
            Password: crypto.randomUUID() + 'Aa1!',
            UserAttributes: [{ Name: 'phone_number', Value: options.phoneNumber }],
            ClientMetadata: { transactionId: options.transactionId }
        }));
    } catch (error) {
        if ((error as UsernameExistsException).name === 'UsernameExistsException') {
        } else {
            throw error;
        }
    }
}

export interface OpenGatewaySignInResponse {
    accessToken?: string;
    expiresIn?: number;
    tokenType?: string;
    refreshToken?: string;
    idToken?: string;
}

export const signIn = async (options: {
    cognitoIdentityProviderClient: CognitoIdentityProviderClient,
    flow: AuthorizationCodeFlow,
    phoneNumber: string,
    transactionId: string,
    clientId: string,
    authorizationCodeCds?: string,
    subscription1: boolean
}): Promise<OpenGatewaySignInResponse | null> => {
    try {
        const initResponse = await options.cognitoIdentityProviderClient.send(new InitiateAuthCommand({
            ClientId: options.clientId,
            AuthFlow: 'CUSTOM_AUTH',
            AuthParameters: { USERNAME: options.phoneNumber },
        }));

        const answer: SignInAnswerWithAuthorizationCode = {
            transactionId: options.transactionId,
            flowType: options.flow,
            ...(options.authorizationCodeCds && { authorizationCodeCds: options.authorizationCodeCds }),
            subscription1: options.subscription1
        }

        const finalResponse = await options.cognitoIdentityProviderClient.send(new RespondToAuthChallengeCommand({
            ClientId: options.clientId,
            ChallengeName: 'CUSTOM_CHALLENGE',
            Session: initResponse.Session,
            ChallengeResponses: {
                USERNAME: options.phoneNumber,
                ANSWER: JSON.stringify(answer)
            },
        }));

        if (finalResponse.AuthenticationResult?.AccessToken) {
            return {
                accessToken: finalResponse.AuthenticationResult.AccessToken,
                expiresIn: finalResponse.AuthenticationResult.ExpiresIn,
                tokenType: finalResponse.AuthenticationResult.TokenType,
                refreshToken: finalResponse.AuthenticationResult.RefreshToken,
                idToken: finalResponse.AuthenticationResult.IdToken
            }
        } else {
            throw new Error('Authentication failed');
        }
    } catch (error) {
        if ((error as UserNotFoundException).name === 'UserNotFoundException') {
            return null
        } else {
            return null
        }
    }
}

export const refreshTokens = async (options: {
    cognitoIdentityProviderClient: CognitoIdentityProviderClient,
    clientId: string,
    refreshToken: string
}): Promise<OpenGatewaySignInResponse | null> => {
    try {
        const finalResponse = await options.cognitoIdentityProviderClient.send(new InitiateAuthCommand({
            ClientId: options.clientId,
            AuthFlow: 'REFRESH_TOKEN_AUTH',
            AuthParameters: { REFRESH_TOKEN: options.refreshToken },
        }))

        if (finalResponse.AuthenticationResult?.AccessToken) {
            return {
                accessToken: finalResponse.AuthenticationResult.AccessToken,
                expiresIn: finalResponse.AuthenticationResult.ExpiresIn,
                tokenType: finalResponse.AuthenticationResult.TokenType,
                refreshToken: finalResponse.AuthenticationResult.RefreshToken,
                idToken: finalResponse.AuthenticationResult.IdToken
            }
        } else {
            throw new Error('Token refreshing failed');
        }
    } catch (error) {
        if ((error as UserNotFoundException).name === 'UserNotFoundException') {
            return null
        } else {
            return null
        }
    }
}

export const signOut = async (options: {
    cognitoIdentityProviderClient: CognitoIdentityProviderClient,
    accessToken: string,
}): Promise<void> => {
    await options.cognitoIdentityProviderClient.send(new GlobalSignOutCommand({
        AccessToken: options.accessToken
    }))
}
