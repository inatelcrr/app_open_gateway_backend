import { CLIENT_ID, COGNITO_ENDPOINT } from "./config";

// Minimal Cognito Identity Provider client over the public JSON API. Every operation used here
// is unauthenticated by design (the credentials/tokens are in the request body), so no AWS
// credentials or SDK are needed and the same code runs in server actions and in the middleware.
//
// Request bodies carry passwords and tokens: they are never logged and never put in errors.

export class CognitoError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CognitoError";
  }
}

export interface CognitoAuthenticationResult {
  AccessToken?: string;
  IdToken?: string;
  RefreshToken?: string;
  ExpiresIn?: number;
}

export interface CognitoAuthResponse {
  AuthenticationResult?: CognitoAuthenticationResult;
  ChallengeName?: string;
  ChallengeParameters?: Record<string, string>;
  Session?: string;
}

async function call<T>(target: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(COGNITO_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // Non-JSON error body: fall through with an empty object.
  }

  if (!response.ok) {
    const type = String(data.__type ?? data.code ?? "UnknownError");
    // Cognito returns either "NotAuthorizedException" or a namespaced "...#NotAuthorizedException".
    throw new CognitoError(type.split("#").pop() ?? "UnknownError", String(data.message ?? ""));
  }
  return data as T;
}

export function initiatePasswordAuth(email: string, password: string): Promise<CognitoAuthResponse> {
  return call<CognitoAuthResponse>("InitiateAuth", {
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: CLIENT_ID,
    AuthParameters: { USERNAME: email, PASSWORD: password },
  });
}

export function respondToChallenge(options: {
  challengeName: "NEW_PASSWORD_REQUIRED" | "SMS_MFA";
  session: string;
  responses: Record<string, string>;
}): Promise<CognitoAuthResponse> {
  return call<CognitoAuthResponse>("RespondToAuthChallenge", {
    ChallengeName: options.challengeName,
    ClientId: CLIENT_ID,
    Session: options.session,
    ChallengeResponses: options.responses,
  });
}

// Exchanges the refresh token for a new access token. Returns null on any failure (expired,
// revoked, network) so callers can treat it as "no session".
export async function refreshAccessToken(
  refreshToken: string,
): Promise<{ accessToken: string; expiresIn: number } | null> {
  try {
    const result = await call<CognitoAuthResponse>("InitiateAuth", {
      AuthFlow: "REFRESH_TOKEN_AUTH",
      ClientId: CLIENT_ID,
      AuthParameters: { REFRESH_TOKEN: refreshToken },
    });
    const auth = result.AuthenticationResult;
    if (!auth?.AccessToken) {
      return null;
    }
    return { accessToken: auth.AccessToken, expiresIn: auth.ExpiresIn ?? 900 };
  } catch {
    return null;
  }
}

// R12: revokes the refresh tokens server-side (and invalidates the session) on sign-out.
export async function globalSignOut(accessToken: string): Promise<void> {
  await call<Record<string, never>>("GlobalSignOut", { AccessToken: accessToken });
}
