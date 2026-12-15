import {
    APIGatewayAuthorizerResult,
    Context,
    PolicyDocument,
} from "aws-lambda";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { Logger } from "@aws-lambda-powertools/logger";

// The HTTP API REQUEST authorizer that returns an IAM policy uses payload format version 1.0,
// whose event carries the method ARN in `methodArn` and headers in `headers` (original casing).
// Format 2.0 (SIMPLE-capable) instead uses `routeArn` and lowercased `headers`. CDK's
// HttpLambdaAuthorizer defaulted this authorizer to 1.0, so we accept BOTH shapes rather than
// assume one — reading the wrong field was undefined and crashed with `undefined.split` (the
// original post-deploy authorizer failure).
interface AuthorizerEventCompat {
    methodArn?: string;
    routeArn?: string;
    headers?: Record<string, string | undefined> | null;
    identitySource?: string[];
}

const logger = new Logger({ serviceName: "DashboardAuthorizer" });

const READONLY_GROUP = "dashboard-readonly";

// The verified identity injected into the per-route handler event via
// event.requestContext.authorizer.lambda. (No e-mail: access tokens do not carry it.)
export interface DashboardAuthorizerContext {
    sub: string;
    permissions: string; // comma-joined permission set, e.g. "read" or "read,write"
}

// aws-jwt-verify verifier is created at module level for connection/JWKS reuse across invocations.
// tokenUse "access" also checks the client_id claim against the dashboard web client.
const verifier = CognitoJwtVerifier.create({
    userPoolId: process.env.USER_POOL_ID!,
    tokenUse: "access",
    clientId: process.env.WEB_CLIENT_ID!,
});

const extractBearerToken = (event: AuthorizerEventCompat): string | null => {
    // Header casing differs between payload formats (1.0 preserves casing, 2.0 lowercases);
    // also accept identitySource[0] as a fallback (API Gateway resolves the configured
    // $request.header.Authorization into it).
    const headers = event.headers ?? {};
    const header =
        headers["authorization"] ??
        headers["Authorization"] ??
        event.identitySource?.[0];
    if (!header) {
        return null;
    }
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    // If the value is already a bare token (identitySource may carry it without the scheme),
    // accept it as-is.
    if (match) {
        return match[1].trim();
    }
    return header.trim().length > 0 && !/\s/.test(header.trim()) ? header.trim() : null;
};

const buildPolicy = (
    principalId: string,
    effect: "Allow" | "Deny",
    resources: string[],
    context?: DashboardAuthorizerContext
): APIGatewayAuthorizerResult => {
    const policyDocument: PolicyDocument = {
        Version: "2012-10-17",
        Statement: [
            {
                Action: "execute-api:Invoke",
                Effect: effect,
                Resource: resources,
            },
        ],
    };

    return {
        principalId,
        policyDocument,
        context: context as unknown as Record<string, string>,
    };
};

// Builds the method ARN for a given METHOD and path suffix within the same API/stage.
// routeArn looks like: arn:aws:execute-api:region:acct:apiId/stage/GET/source-tags
// The first two '/'-separated segments after the ARN prefix are apiId and stage.
const methodArn = (routeArn: string, method: string, pathSuffix: string): string => {
    const parts = routeArn.split("/");
    // parts[0] = arn:aws:execute-api:region:acct:apiId, parts[1] = stage
    const apiArnWithId = parts[0];
    const stage = parts[1];
    return `${apiArnWithId}/${stage}/${method}/${pathSuffix}`;
};

export const handler = async (
    event: AuthorizerEventCompat,
    _context: Context
): Promise<APIGatewayAuthorizerResult> => {
    // 1.0 -> methodArn, 2.0 -> routeArn. Fall back to a wildcard-safe deny target if neither is
    // present so the IAM policy is always well-formed.
    const routeArn = event.methodArn ?? event.routeArn ?? "*";

    try {
        const token = extractBearerToken(event);
        if (!token) {
            logger.warn("Missing or malformed Authorization header");
            return buildPolicy("unauthorized", "Deny", [routeArn]);
        }

        const payload = await verifier.verify(token);

        const sub = String(payload.sub ?? "");

        const groups = Array.isArray(payload["cognito:groups"])
            ? (payload["cognito:groups"] as string[])
            : [];
        const isReadonly = groups.includes(READONLY_GROUP);
        const permissions = isReadonly ? ["read"] : ["read", "write"];

        // Resources this caller is allowed to invoke.
        const allowed: string[] = [
            methodArn(routeArn, "GET", "source-tags"),
            methodArn(routeArn, "GET", "source-tags/*"),
        ];
        if (permissions.includes("write")) {
            allowed.push(methodArn(routeArn, "POST", "source-tags"));
        }

        logger.info("Authorization decision", {
            sub,
            readonly: isReadonly,
            permissions,
        });

        return buildPolicy(sub || "user", "Allow", allowed, {
            sub,
            permissions: permissions.join(","),
        });
    } catch (error) {
        // Never log the token itself.
        logger.error("Token verification failed", error as Error);
        return buildPolicy("unauthorized", "Deny", [routeArn]);
    }
};
