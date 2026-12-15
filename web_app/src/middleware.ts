import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { isProtectedRoute } from './services/authenticator/routes'
import { CognitoIdentityProviderClient, InitiateAuthCommand } from '@aws-sdk/client-cognito-identity-provider'

const COGNITO_REGION = process.env.NEXT_PUBLIC_COGNITO_REGION!
const COGNITO_USER_POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!
const COGNITO_CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID!
const JWKS_URL = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}/.well-known/jwks.json`
const SIGNIN_URL = new URL('/user/signin', process.env.NEXT_PUBLIC_APP_URL!)

const JWKS = createRemoteJWKSet(new URL(JWKS_URL))

async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number } | null> {
  try {
    const client = new CognitoIdentityProviderClient({ region: COGNITO_REGION })
    const result = await client.send(new InitiateAuthCommand({
      ClientId: COGNITO_CLIENT_ID,
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: refreshToken },
    }))

    const auth = result.AuthenticationResult
    if (!auth?.AccessToken) {return null}

    return { accessToken: auth.AccessToken, expiresIn: auth.ExpiresIn ?? 3600 }
  } catch {
    return null
  }
}

function clearAllAuthCookies(response: NextResponse) {
  response.cookies.delete('accessToken')
  response.cookies.delete('refreshToken')
}

function redirectToSignIn() {
  const response = NextResponse.redirect(SIGNIN_URL)
  clearAllAuthCookies(response)
  return response
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('accessToken')?.value
  const refreshToken = request.cookies.get('refreshToken')?.value
  const isProtected = isProtectedRoute(pathname)

  // If access token is present and valid, just proceed
  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWKS, {
        issuer: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`,
        requiredClaims: ['token_use'],
      })
      if (payload.token_use !== 'access') {throw new Error('Invalid token_use')}

      if (payload.client_id !== COGNITO_CLIENT_ID) {throw new Error('Invalid client_id')}
      return NextResponse.next()
    } catch {
      // Token invalid/expired — fall through to refresh
    }
  }

  // No valid access token — try refresh if we have a refresh token
  if (refreshToken) {
    const refreshed = await refreshAccessToken(refreshToken)
    if (refreshed) {
      const response = NextResponse.next()
      const secure = process.env.NEXT_PUBLIC_ENV!.toLowerCase() !== 'local'
      const opts = { httpOnly: true, secure, sameSite: 'strict' as const, path: '/' }
      response.cookies.set('accessToken', refreshed.accessToken, { ...opts, maxAge: refreshed.expiresIn })
      return response
    }
  }

  // Refresh failed or no refresh token
  if (isProtected) {return redirectToSignIn()}
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.json|manifest.webmanifest.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
