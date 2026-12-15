import { getCdsS3Origin, getCorsConfig, getCorsHeaders } from '../lib/config/cors-config';

// Regression tests for the CDS cds.html CORS regression introduced by R11 (CORS hardening).
// R11 made CORS fail-closed: the Lambda handlers reflect the request Origin only if it is in
// the per-branch allowlist. The cds.html phone page is served from a per-account S3 pre-signed
// URL, so its browser Origin is an S3 host that was not in the allowlist, which broke the
// cross-origin fetches. These tests pin the fix: the CDS S3 origin is allowlisted per branch
// when an account id is supplied, without reintroducing a wildcard or allow-credentials.

process.env.AWS_REGION = 'sa-east-1';
const DEV_ACCOUNT = '123456789012';
const APP_ID = 'd1example';
const DEV_AMPLIFY_ORIGIN = `https://dev.${APP_ID}.amplifyapp.com`;
const DEV_CDS_S3_ORIGIN = 'https://cross-device-signin-123456789012.s3.sa-east-1.amazonaws.com';

describe('getCdsS3Origin', () => {
    it('builds the exact S3 origin with no path or trailing slash', () => {
        expect(getCdsS3Origin(DEV_ACCOUNT)).toBe(DEV_CDS_S3_ORIGIN);
    });
});

describe('getCorsConfig', () => {
    it('includes the CDS S3 origin for a known branch when an account id is provided', () => {
        const config = getCorsConfig('dev', APP_ID, DEV_ACCOUNT);
        expect(config.allowedOrigins).toContain(DEV_CDS_S3_ORIGIN);
    });

    it('does NOT include the CDS S3 origin when no account id is provided (fail-closed preserved)', () => {
        const config = getCorsConfig('dev', APP_ID);
        expect(config.allowedOrigins).not.toContain(DEV_CDS_S3_ORIGIN);
        expect(config.allowedOrigins.some((o) => o.includes('cross-device-signin'))).toBe(false);
    });

    it('never reintroduces a wildcard origin', () => {
        const config = getCorsConfig('dev', APP_ID, DEV_ACCOUNT);
        expect(config.allowedOrigins).not.toContain('*');
    });

    it('keeps the default (unknown) branch fail-closed with no origins', () => {
        const config = getCorsConfig('unknown', APP_ID, DEV_ACCOUNT);
        expect(config.allowedOrigins).toEqual([]);
    });
});

describe('getCorsHeaders', () => {
    it('reflects the CDS S3 origin when it is the request origin and account id is supplied', () => {
        const headers = getCorsHeaders('dev', APP_ID, DEV_CDS_S3_ORIGIN, DEV_ACCOUNT);
        expect(headers['Access-Control-Allow-Origin']).toBe(DEV_CDS_S3_ORIGIN);
    });

    it('still reflects the Amplify origin', () => {
        const headers = getCorsHeaders('dev', APP_ID, DEV_AMPLIFY_ORIGIN, DEV_ACCOUNT);
        expect(headers['Access-Control-Allow-Origin']).toBe(DEV_AMPLIFY_ORIGIN);
    });

    it('falls back to allowedOrigins[0] for an unknown origin', () => {
        const headers = getCorsHeaders('dev', APP_ID, 'https://attacker.example', DEV_ACCOUNT);
        expect(headers['Access-Control-Allow-Origin']).toBe(DEV_AMPLIFY_ORIGIN);
    });

    it('does NOT reflect the CDS S3 origin when no account id is passed (fail-closed preserved)', () => {
        const headers = getCorsHeaders('dev', APP_ID, DEV_CDS_S3_ORIGIN);
        expect(headers['Access-Control-Allow-Origin']).not.toBe(DEV_CDS_S3_ORIGIN);
        // Unknown-to-the-allowlist origin falls back to the first allowed origin.
        expect(headers['Access-Control-Allow-Origin']).toBe(DEV_AMPLIFY_ORIGIN);
    });

    it('never sets Access-Control-Allow-Credentials', () => {
        const headers = getCorsHeaders('dev', APP_ID, DEV_CDS_S3_ORIGIN, DEV_ACCOUNT);
        expect(headers).not.toHaveProperty('Access-Control-Allow-Credentials');
    });

    it('never sets a wildcard Access-Control-Allow-Origin', () => {
        const headers = getCorsHeaders('dev', APP_ID, DEV_CDS_S3_ORIGIN, DEV_ACCOUNT);
        expect(headers['Access-Control-Allow-Origin']).not.toBe('*');
    });
});
