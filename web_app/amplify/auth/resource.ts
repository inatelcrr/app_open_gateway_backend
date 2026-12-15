import { referenceAuth } from '@aws-amplify/backend';

export const auth = referenceAuth({
  userPoolId: process.env.MOBILE_USER_POOL_ID!,
  identityPoolId: process.env.MOBILE_IDENTITY_POOL_ID!,
  authRoleArn: process.env.MOBILE_AUTH_ROLE_ARN!,
  unauthRoleArn: process.env.MOBILE_UNAUTH_ROLE_ARN!,
  userPoolClientId: process.env.MOBILE_USER_POOL_CLIENT_ID!,  
});