import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { refreshAccessToken } from "@/lib/auth/cognito";
import { COOKIE_KEYS, baseCookieOptions } from "@/lib/auth/config";
import { verifyAccessToken } from "@/lib/auth/jwt";

// Same model as web_app/src/middleware.ts: the access token in the httpOnly cookie is verified
// against the pool JWKS (signature, issuer, token_use, client_id) on every request, refreshed from
// the refresh-token cookie when expired, and unauthenticated users are sent to the sign-in page.
// This is the server-side gate for the pages; the data itself is additionally protected by the
// API Gateway Lambda authorizer and by the per-action session check in the server actions.

const SIGNIN_PATH = "/signin";
const PUBLIC_PATHS = new Set([SIGNIN_PATH]);

// The redirect target must be an absolute URL: the runtime constructs a URL from the Location and
// a bare relative path throws "Invalid URL". Resolve the path against the request's own URL
// (request.nextUrl already reflects the correct request origin inside the middleware), so the
// redirect stays on the same host the client used.
function redirect(request: NextRequest, path: string, clearAuthCookies: boolean): NextResponse {
  const target = new URL(path, request.nextUrl);
  const response = NextResponse.redirect(target, 307);
  if (clearAuthCookies) {
    response.cookies.delete(COOKIE_KEYS.accessToken);
    response.cookies.delete(COOKIE_KEYS.refreshToken);
    response.cookies.delete(COOKIE_KEYS.userEmail);
    response.cookies.delete(COOKIE_KEYS.challenge);
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.has(pathname);
  // Server action calls are POSTs that carry this header; they must never be answered with a
  // redirect/HTML page, otherwise the client cannot decode the response.
  const isServerAction = request.headers.has("next-action");

  const accessToken = request.cookies.get(COOKIE_KEYS.accessToken)?.value;
  const refreshToken = request.cookies.get(COOKIE_KEYS.refreshToken)?.value;

  let authenticated = false;
  let refreshed: { accessToken: string; expiresIn: number } | null = null;

  if (accessToken) {
    try {
      await verifyAccessToken(accessToken);
      authenticated = true;
    } catch {
      // Invalid or expired: try the refresh token below.
    }
  }

  if (!authenticated && refreshToken) {
    refreshed = await refreshAccessToken(refreshToken);
    authenticated = refreshed !== null;
  }

  if (authenticated) {
    // Already signed in: the sign-in page is pointless.
    if (isPublic && !isServerAction) {
      return redirect(request, "/", false);
    }
    const response = NextResponse.next();
    if (refreshed) {
      response.cookies.set(COOKIE_KEYS.accessToken, refreshed.accessToken, {
        ...baseCookieOptions(),
        maxAge: refreshed.expiresIn,
      });
    }
    return response;
  }

  if (isPublic) {
    return NextResponse.next();
  }
  if (isServerAction) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  return redirect(request, SIGNIN_PATH, true);
}

export const config = {
  // Everything except Next static assets and well-known public files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
