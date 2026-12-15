import { cookies } from "next/headers";
import { decodeJwt } from "jose";
import {
  CHALLENGE_MAX_AGE_SECONDS,
  COOKIE_KEYS,
  REFRESH_TOKEN_MAX_AGE_SECONDS,
  baseCookieOptions,
} from "./config";

// Server-only (uses next/headers): imported by server actions and server components, never by
// client components. These are plain helpers, deliberately NOT server actions, so the browser
// cannot invoke them directly.

export type AuthChallengeName = "NEW_PASSWORD_REQUIRED" | "SMS_MFA";

export interface AuthChallengeState {
  challenge: AuthChallengeName;
  username: string;
  session: string;
  // Attributes Cognito still needs at NEW_PASSWORD_REQUIRED (bare names, e.g. "phone_number").
  requiredAttributes?: string[];
}

export async function readSessionCookies(): Promise<{
  accessToken?: string;
  refreshToken?: string;
}> {
  const store = await cookies();
  return {
    accessToken: store.get(COOKIE_KEYS.accessToken)?.value,
    refreshToken: store.get(COOKIE_KEYS.refreshToken)?.value,
  };
}

export async function setAccessTokenCookie(accessToken: string, expiresInSeconds: number): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_KEYS.accessToken, accessToken, {
    ...baseCookieOptions(),
    maxAge: expiresInSeconds,
  });
}

// Persists a completed sign-in. Tokens only ever go into httpOnly cookies; the ID token is read
// once for the verified e-mail (display label) and then discarded.
export async function setSessionCookies(auth: {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresIn?: number;
}): Promise<void> {
  const store = await cookies();
  const options = baseCookieOptions();

  store.set(COOKIE_KEYS.accessToken, auth.accessToken, {
    ...options,
    maxAge: auth.expiresIn ?? 900,
  });

  if (auth.refreshToken) {
    store.set(COOKIE_KEYS.refreshToken, auth.refreshToken, {
      ...options,
      maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
    });
  }

  if (auth.idToken) {
    try {
      const email = decodeJwt(auth.idToken).email;
      if (typeof email === "string" && email.length > 0 && email.length <= 254) {
        store.set(COOKIE_KEYS.userEmail, email, {
          ...options,
          maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
        });
      }
    } catch {
      // Display label only: ignore a malformed ID token.
    }
  }
}

export async function readUserEmail(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(COOKIE_KEYS.userEmail)?.value;
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_KEYS.accessToken);
  store.delete(COOKIE_KEYS.refreshToken);
  store.delete(COOKIE_KEYS.userEmail);
  store.delete(COOKIE_KEYS.challenge);
}

// The Cognito challenge session never reaches the browser's JavaScript: it travels between the
// password step and the MFA step in a short-lived httpOnly cookie.
export async function setChallengeCookie(state: AuthChallengeState): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_KEYS.challenge, JSON.stringify(state), {
    ...baseCookieOptions(),
    maxAge: CHALLENGE_MAX_AGE_SECONDS,
  });
}

export async function readChallengeCookie(): Promise<AuthChallengeState | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_KEYS.challenge)?.value;
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AuthChallengeState>;
    if (
      (parsed.challenge === "NEW_PASSWORD_REQUIRED" || parsed.challenge === "SMS_MFA") &&
      typeof parsed.username === "string" &&
      typeof parsed.session === "string"
    ) {
      const requiredAttributes = Array.isArray(parsed.requiredAttributes)
        ? parsed.requiredAttributes.filter((a): a is string => typeof a === "string")
        : undefined;
      return {
        challenge: parsed.challenge,
        username: parsed.username,
        session: parsed.session,
        requiredAttributes,
      };
    }
  } catch {
    // fall through
  }
  return null;
}

export async function clearChallengeCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_KEYS.challenge);
}
