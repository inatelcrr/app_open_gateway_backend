import { refreshAccessToken } from "./cognito";
import { ACCESS_TOKEN_MIN_REMAINING_SECONDS } from "./config";
import { readSessionCookies, setAccessTokenCookie } from "./cookies";
import { verifyAccessToken } from "./jwt";

// Returns an access token that is verified (signature, issuer, token_use, client_id) and still
// has a safe amount of lifetime left, refreshing it from the refresh-token cookie when needed.
// Returns null when there is no usable session.
//
// Server actions are public endpoints (they can be invoked by action id from any page), so every
// action that touches data must call this itself; the middleware is not the only gate.
// Must only be called from server actions / route handlers: it may write cookies.
export async function getValidAccessToken(): Promise<string | null> {
  const { accessToken, refreshToken } = await readSessionCookies();

  if (accessToken) {
    try {
      const payload = await verifyAccessToken(accessToken);
      const remaining = (payload.exp ?? 0) - Math.floor(Date.now() / 1000);
      if (remaining > ACCESS_TOKEN_MIN_REMAINING_SECONDS) {
        return accessToken;
      }
    } catch {
      // Expired or invalid: fall through to the refresh path.
    }
  }

  if (!refreshToken) {
    return null;
  }

  const refreshed = await refreshAccessToken(refreshToken);
  if (!refreshed) {
    return null;
  }
  await setAccessTokenCookie(refreshed.accessToken, refreshed.expiresIn);
  return refreshed.accessToken;
}
