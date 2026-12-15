import { APIGatewayProxyResultV2 } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { BlockageType, ThrottlingService } from "throttlinglayer";

// Per-user rate limiting for the dashboard API using the SAME mechanism as web_app's endpoints:
// the shared DynamoDB token bucket (ThrottlingService.checkTokenBucket) keyed `userId#userPoolId`.
// A blocked caller gets HTTP 429 with the blockage type, and anything other than NONE (including
// a bucket read/write error) is treated as blocked, i.e. the check fails closed, like web_app.

const logger = new Logger({ serviceName: "DashboardThrottle" });

const throttlingService = new ThrottlingService(
    process.env.USER_THROTTLE_TABLE_NAME!,
    process.env.THROTTLE_EVENTS_QUEUE_URL!
);

const jsonResponse = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
});

// R06: the identity comes only from the context the Lambda authorizer built from the VERIFIED
// token (never from the body, query or headers of the request). Both shapes are accepted because
// the authorizer response format and the integration payload version differ in where the
// context surfaces.
export const getAuthenticatedSub = (event: { requestContext?: unknown }): string | undefined => {
    const authorizer = (event.requestContext as { authorizer?: unknown } | undefined)?.authorizer as
        | { lambda?: { sub?: unknown }; principalId?: unknown }
        | undefined;
    const sub = authorizer?.lambda?.sub ?? authorizer?.principalId;
    return typeof sub === "string" && sub.length > 0 && sub !== "unauthorized" ? sub : undefined;
};

// Returns null when the request may proceed, otherwise the response to send back.
export const enforceThrottle = async (event: {
    requestContext?: unknown;
}): Promise<APIGatewayProxyResultV2 | null> => {
    const sub = getAuthenticatedSub(event);
    if (!sub) {
        logger.error("Authenticated identity missing from the authorizer context");
        return jsonResponse(401, { message: "Unauthorized" });
    }

    const blockageType = await throttlingService.checkTokenBucket(sub, process.env.USER_POOL_ID!);
    if (blockageType !== BlockageType.NONE) {
        // Only the blockage type is logged (no token, no e-mail, no phone numbers).
        logger.warn("Request throttled", { blockageType });
        return jsonResponse(429, {
            message: "Too many requests",
            errorCode: "TOO_MANY_REQUESTS",
            blockageType,
        });
    }
    return null;
};
