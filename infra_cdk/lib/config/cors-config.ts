export interface CorsConfig {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];
}

/**
 * Builds the exact browser Origin (scheme + host, no trailing slash) that the
 * Cross-Device Sign-In phone page (cds.html) presents on its fetches. The page is
 * served from the per-account CDS S3 bucket via a virtual-hosted-style pre-signed URL
 * (`https://cross-device-signin-<account>.s3.<region>.amazonaws.com/processed/<txId>.html`),
 * so its Origin is this S3 host rather than the Amplify app domain. See
 * cross_device_signin-stack.ts (bucketName `cross-device-signin-${this.account}`) and
 * urlShortenerHandler.ts::isAllowedRedirectUrl, which assert the same URL shape.
 */
export function getCdsS3Origin(accountId: string, region: string | undefined = process.env.AWS_REGION): string {
  if (!region) {
    throw new Error('AWS region is required: set AWS_REGION or pass it explicitly');
  }
  return `https://cross-device-signin-${accountId}.s3.${region}.amazonaws.com`;
}

export function getCorsConfig(branchName: string, targetAmplifyAppId: string, targetAccountId?: string): CorsConfig {
  const baseHeaders = [
    'Content-Type',
    'X-Amz-Date',
    'Authorization',
    'X-Api-Key',
    'X-Amz-Security-Token'
  ];

  const branch = branchName.toLowerCase();

  // Only add the CDS S3 origin for known branches and only when an account id is supplied,
  // so non-CDS callers (no account id) and the fail-closed default case are unaffected.
  const cdsS3Origins = targetAccountId ? [getCdsS3Origin(targetAccountId)] : [];

  switch (branch) {
    case 'dev':
      return {
        allowedOrigins: [
          `https://${branch}.${targetAmplifyAppId}.amplifyapp.com`,
          'http://localhost:3000',
          ...cdsS3Origins,
        ],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };

    case 'qa':
    case 'staging':
      return {
        allowedOrigins: [
          `https://${branch}.${targetAmplifyAppId}.amplifyapp.com`,
          ...cdsS3Origins,
        ],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };

    case 'prod':
      return {
        allowedOrigins: [
          'https://inatel.br/xgmobile/opengateway',
          `https://${branch}.${targetAmplifyAppId}.amplifyapp.com`,
          ...cdsS3Origins,
        ],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };

    default:
      return {
        allowedOrigins: [],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };
  }
}

export function getDashboardCorsOrigins(branch: string, dashboardAppId: string): string[] {
  const normalized = branch.toLowerCase();

  switch (normalized) {
    case 'dev':
    case 'qa':
    case 'staging':
      return [`https://${normalized}.${dashboardAppId}.amplifyapp.com`];

    case 'prod':
      return [`https://${normalized}.${dashboardAppId}.amplifyapp.com`];

    default:
      // Fail closed: unknown branch -> no allowed origin (no wildcard).
      return [];
  }
}

export function getCorsHeaders(branch: string, targetAmplifyAppId: string, requestOrigin?: string, targetAccountId?: string): Record<string, string> {
  const config = getCorsConfig(branch, targetAmplifyAppId, targetAccountId);
  const allowedOrigin = requestOrigin && config.allowedOrigins.includes(requestOrigin)
    ? requestOrigin
    : config.allowedOrigins[0];

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': config.allowedHeaders.join(','),
    'Access-Control-Allow-Methods': config.allowedMethods.join(',')
  };

  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }

  return headers;
}