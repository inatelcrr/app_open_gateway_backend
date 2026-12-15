'use server'

import { cookies } from 'next/headers'
import { OpenGatewaySignInResponse } from './open-gateway-signin'

const COOKIE_KEYS = {
    accessToken: 'accessToken',
    refreshToken: 'refreshToken',
} as const

export async function getAuthCookies() {
    const store = await cookies()
    return {
        accessToken: store.get(COOKIE_KEYS.accessToken)?.value,
        refreshToken: store.get(COOKIE_KEYS.refreshToken)?.value,
    }
}

export async function setAuthCookies(tokens: OpenGatewaySignInResponse) {
    const store = await cookies()
    const secure = process.env.NEXT_PUBLIC_ENV!.toLowerCase() !== 'local'
    const opts = { httpOnly: true, secure, sameSite: 'strict' as const, path: '/' }

    if (tokens.accessToken)
        {store.set(COOKIE_KEYS.accessToken, tokens.accessToken, { ...opts, maxAge: tokens.expiresIn ?? 3600 })}
    if (tokens.refreshToken)
        {store.set(COOKIE_KEYS.refreshToken, tokens.refreshToken, { ...opts, maxAge: 60 * 60 * 24 * 30 })}
}

export async function clearAuthCookies() {
    const store = await cookies()
    Object.values(COOKIE_KEYS).forEach(key => store.delete(key))
}