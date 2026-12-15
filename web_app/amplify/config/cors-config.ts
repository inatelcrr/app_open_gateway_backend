export interface CorsConfig {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];
}

export function getCorsConfig(branchName: string, appId: string): CorsConfig {
  const baseHeaders = [
    'Content-Type',
    'X-Amz-Date',
    'Authorization',
    'X-Api-Key',
    'X-Amz-Security-Token'
  ];

  const branch = branchName.toLowerCase();
  
  switch (branch) {
    case 'dev':
      return {
        allowedOrigins: [
          'http://localhost:3000',
          `https://${branch}.${appId}.amplifyapp.com`,
        ],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };

    case 'qa':
    case 'staging':
      return {
        allowedOrigins: [
          `https://${branch}.${appId}.amplifyapp.com`,
        ],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: baseHeaders
      };

    case 'prod':
      return {
        allowedOrigins: [
          'https://inatel.br/xgmobile/opengateway',
          `https://${branch}.${appId}.amplifyapp.com`,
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

export function getCorsHeaders(branchName: string, appId: string, requestOrigin?: string): Record<string, string> {
  const config = getCorsConfig(branchName, appId);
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