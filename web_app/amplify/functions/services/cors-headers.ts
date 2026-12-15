import { getCorsHeaders } from '../../config/cors-config';

export function getCorsHeadersForLambda(requestOrigin?: string): Record<string, string> {
  const branchName = process.env.AWS_BRANCH || 'dev';
  const appId = process.env.AWS_APP_ID || '';
  
  return getCorsHeaders(branchName, appId, requestOrigin);
}