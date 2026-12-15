'use client'

import { createContext, useContext, useEffect, useRef, useState, useTransition } from 'react'
import { clearAuthCookies, setAuthCookies } from '../auth-cookies'
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import outputs from '../../../amplify_outputs.json';
import { signOut, refreshTokens } from '../open-gateway-signin';
import { useRouter } from 'next/navigation';
import { UserPhoneInfoApiResponse, UserPhoneInfoBlockedReason, UserPhoneInfoGrantedScope } from "../../../../infra_cdk/mobile_app/layers/user_phone_info"
import { get } from 'aws-amplify/api';
import { configureAmplify } from '@/app/amplify-config';
import { jwtDecode } from 'jwt-decode';

export interface AuthUserInfo {
  phoneNumber: string
  username: string
  group: string
  mobileCarrier: string;
  isBlocked: boolean;
  blockedReason: UserPhoneInfoBlockedReason;
  createdAt: number;
  grantedScope?: UserPhoneInfoGrantedScope;
  latestOpenGatewayVerification?: number;
  isSimSwapValid?: boolean,
  latestSimSwapChange?: number,
  isDeviceSwapValid?: boolean,
  latestDeviceSwap?: number,
  isNumberVerificationValid?: boolean,
}

export interface UserContextType {
  isLoading: boolean
  isAuthenticated: boolean
  authUserInfo: AuthUserInfo | null
  getAccessToken: () => string | undefined
  signOutUser: () => Promise<void>
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000; // refresh 5 min before expiry

const getTokenExpiryMs = (token: string): number | null => {
  try {
    const payload = jwtDecode(token);
    return payload.exp! * 1000;
  } catch {
    return null;
  }
}

export function UserProvider({ accessToken, refreshToken, children }: { accessToken?: string; refreshToken?: string; children: React.ReactNode }) {
  const accessTokenRef = useRef<string | undefined>(accessToken)
  const [isLoading, setLoading] = useState<boolean>(true);
  const [isAuthenticated, setUserAuthenticated] = useState<boolean>(false);
  const [authUserInfo, setAuthUserInfo] = useState<AuthUserInfo | null>(null);

  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTokenRef = useRef<string | undefined>(refreshToken);

  const [, startTransition] = useTransition()
  const router = useRouter();
  const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({
    region: outputs.custom.API.authorizationCodeApi.region
  });

  const signOutUser = async () => {
    try {
      await signOut({
        cognitoIdentityProviderClient: cognitoIdentityProviderClient,
        accessToken: accessTokenRef.current!
      })
    } catch {
      //do nothing
    }

    if (refreshTimerRef.current) {clearTimeout(refreshTimerRef.current);}

    setLoading(false)
    setUserAuthenticated(false)
    setAuthUserInfo(null)

    startTransition(() => clearAuthCookies())

    localStorage.clear();
    sessionStorage.clear();

    router.refresh()
    router.replace('/');
  }

  useEffect(() => {
    accessTokenRef.current = accessToken;
    refreshTokenRef.current = refreshToken;
  }, [accessToken, refreshToken]);

  useEffect(() => {
    const scheduleTokenRefresh = (currentAccessToken: string) => {
      if (refreshTimerRef.current) {clearTimeout(refreshTimerRef.current);}

      const expiryMs = getTokenExpiryMs(currentAccessToken);
      if (!expiryMs) {return;}

      const delay = expiryMs - Date.now() - TOKEN_REFRESH_BUFFER_MS;
      if (delay <= 0) {
        doRefreshToken();
        return;
      }

      refreshTimerRef.current = setTimeout(doRefreshToken, delay);
    }

    const doRefreshToken = async () => {
      if (!refreshTokenRef.current) {
        await signOutUser();
        return;
      }
      try {
        const newTokens = await refreshTokens({
          cognitoIdentityProviderClient,
          clientId: outputs.auth.user_pool_client_id,
          refreshToken: refreshTokenRef.current,
        });

        if (!newTokens?.accessToken) {throw new Error('No access token in refresh response');}

        await setAuthCookies(newTokens);
        accessTokenRef.current = newTokens.accessToken!
        configureAmplify(newTokens.accessToken!)
        scheduleTokenRefresh(newTokens.accessToken);
      } catch {
        await signOutUser();
      }
    }

    const getUserPhoneInfo = async (accessToken: string) => {
      setLoading(true)
      const restOperation = get({
        apiName: 'mobileApi',
        path: '/userphonesinfo',
        options: {
          headers: {
            'Content-Type': 'application/json'
          },
        },
      });

      const response = await restOperation.response;
      if (response.statusCode === 200) {
        const userPhoneInfoApiResponse = await response.body.json() as unknown as UserPhoneInfoApiResponse;
        setUserAuthenticated(true)
        setAuthUserInfo({
          username: userPhoneInfoApiResponse.id,
          phoneNumber: userPhoneInfoApiResponse.phoneNumber,
          group: userPhoneInfoApiResponse.group,
          mobileCarrier: userPhoneInfoApiResponse.mobileCarrier,
          isBlocked: userPhoneInfoApiResponse.isBlocked,
          blockedReason: userPhoneInfoApiResponse.blockedReason,
          createdAt: userPhoneInfoApiResponse.createdAt,
          grantedScope: userPhoneInfoApiResponse.grantedScope,
          latestOpenGatewayVerification: userPhoneInfoApiResponse.latestOpenGatewayVerification,
          isSimSwapValid: userPhoneInfoApiResponse.isSimSwapValid,
          latestSimSwapChange: userPhoneInfoApiResponse.latestSimSwapChange,
          isDeviceSwapValid: userPhoneInfoApiResponse.isDeviceSwapValid,
          latestDeviceSwap: userPhoneInfoApiResponse.latestDeviceSwap,
          isNumberVerificationValid: userPhoneInfoApiResponse.isNumberVerificationValid
        })
        scheduleTokenRefresh(accessToken);
        return
      }
      setLoading(false)
      setUserAuthenticated(false)
      setAuthUserInfo(null)
    };

    if (accessToken) {
      getUserPhoneInfo(accessToken)
    } else {
      setLoading(false)
      setUserAuthenticated(false)
      setAuthUserInfo(null)
    }

    return () => {
      if (refreshTimerRef.current) {clearTimeout(refreshTimerRef.current);}
    }
  }, [accessToken])

  return <UserContext.Provider value={{
    isLoading: isLoading,
    isAuthenticated: isAuthenticated,
    authUserInfo: authUserInfo,
    signOutUser: signOutUser,
    getAccessToken: () => accessTokenRef.current,
  }}>{children}</UserContext.Provider>
}

export function useUserContext() {
  const userContext = useContext(UserContext);
  if (userContext === undefined) {
    throw new Error("useUserContext must be used within a UserProvider");
  }
  return userContext;
}
