import {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyResultV2,
    Context,
} from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { OpenGatewayDemoService } from "opengatewaydemolayer";
import { enforceThrottle } from "../../services/dashboard-throttle";
import { DashboardAuthorizerContext } from "./dashboardAuthorizerHandler";

const logger = new Logger({ serviceName: "DashboardListSourceTags" });
const demoService = OpenGatewayDemoService.create();

const TAG_REGEX = /^[A-Z0-9_]{1,64}$/;

const response = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
});

export const handler = async (
    event: APIGatewayProxyEventV2WithLambdaAuthorizer<DashboardAuthorizerContext>,
    _context: Context
): Promise<APIGatewayProxyResultV2> => {
    // Same per-user token-bucket throttling as web_app (429 when blocked); fails closed.
    const throttled = await enforceThrottle(event);
    if (throttled) {
        return throttled;
    }

    try {
        const query = event.queryStringParameters ?? {};

        // Validate limit (int 1-50, default 10). R14.
        let limit = 10;
        if (query.limit !== undefined) {
            const parsed = Number(query.limit);
            if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
                return response(400, { message: "Invalid limit", errorCode: "INVALID_LIMIT" });
            }
            limit = parsed;
        }

        // Validate cursor (tag charset or absent). R14.
        const cursor = query.cursor;
        if (cursor !== undefined && !TAG_REGEX.test(cursor)) {
            return response(400, { message: "Invalid cursor", errorCode: "INVALID_CURSOR" });
        }

        const result = await demoService.listSourceTags({
            limit,
            exclusiveStartKey: cursor,
        });

        return response(200, {
            items: result.items.map((item) => ({ tag: item.sk, createdAt: item.createdAt })),
            cursor: result.lastEvaluatedKey,
            hasMore: result.hasMore,
        });
    } catch (error) {
        logger.error("Failed to list source tags", error as Error);
        return response(500, { message: "Internal server error" });
    }
};
