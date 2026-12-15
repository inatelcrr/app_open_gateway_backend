// Shared auth configuration (server + middleware). Never imported by client components.
//
// NEXT_PUBLIC_* values are inlined at build time (including into the server and middleware
// bundles), which is why they are used here instead of runtime-only variables: Amplify compute
// does not forward build-time environment variables to the SSR runtime.

export const COGNITO_REGION = process.env.NEXT_PUBLIC_COGNITO_REGION ?? "";
export const USER_POOL_ID = process.env.NEXT_PUBLIC_DASHBOARD_USER_POOL_ID ?? "";
export const CLIENT_ID = process.env.NEXT_PUBLIC_DASHBOARD_USER_POOL_CLIENT_ID ?? "";

export const COGNITO_ENDPOINT = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/`;
export const ISSUER = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${USER_POOL_ID}`;
export const JWKS_URL = `${ISSUER}/.well-known/jwks.json`;

// Same token-storage model as web_app: access + refresh token in httpOnly cookies. The extra
// cookies carry no secret: `userEmail` is a display label and `authChallenge` holds the
// short-lived Cognito challenge session between the password step and the MFA step.
export const COOKIE_KEYS = {
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  userEmail: "userEmail",
  challenge: "authChallenge",
} as const;

// Must match the User Pool Client refresh token validity (1 day, dashboard_auth-stack.ts).
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24;
// Cognito challenge sessions live for 3 minutes.
export const CHALLENGE_MAX_AGE_SECONDS = 180;
// Access token considered stale (and refreshed) when fewer seconds than this remain.
export const ACCESS_TOKEN_MIN_REMAINING_SECONDS = 30;

// httpOnly + Secure + SameSite=strict, exactly like web_app. Secure is only dropped for an
// explicit local development environment, so a missing variable fails secure.
export function baseCookieOptions() {
  const secure = (process.env.NEXT_PUBLIC_ENV ?? "").toLowerCase() !== "local";
  return { httpOnly: true, secure, sameSite: "strict" as const, path: "/" };
}
