import { getCorsHeaders } from '../../lib/config/cors-config';

export function getCorsHeadersForLambda(requestOrigin?: string): Record<string, string> {
  const branch = process.env.BRANCH || 'dev';
  const appId = process.env.TARGET_AMPLIFY_APP_ID || '';
  const accountId = process.env.TARGET_ACCOUNT_ID || '';
  return getCorsHeaders(branch, appId, requestOrigin, accountId);
}
