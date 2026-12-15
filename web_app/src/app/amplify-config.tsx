'use client';

import { Amplify } from 'aws-amplify';
import outputs from '../../amplify_outputs.json';
import { parseAmplifyConfig } from 'aws-amplify/utils';

const amplifyConfig = parseAmplifyConfig(outputs);

export function configureAmplify(accessToken: string) {
  Amplify.configure(
    {
      ...amplifyConfig,
      API: {
        ...amplifyConfig.API,
        REST: outputs.custom.API,
      },
    },
    {
      Auth: {
        tokenProvider: {
          getTokens: async () => ({
            accessToken: {
              toString: () => accessToken,
              payload: {},
            },
          }),
        },
      },
      API: {
        REST: {
          retryStrategy: { strategy: 'no-retry' },
          headers: async () => ({
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          }),
        },
      },
    }
  );
}

export default function AmplifyConfig({ accessToken, children }: { accessToken: string; children: React.ReactNode }) {
  configureAmplify(accessToken);
  return <>{children}</>;
}