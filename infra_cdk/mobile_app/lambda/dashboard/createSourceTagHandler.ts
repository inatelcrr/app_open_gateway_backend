import {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyResultV2,
    Context,
} from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { OpenGatewayDemoService } from "opengatewaydemolayer";
import { enforceThrottle } from "../../services/dashboard-throttle";
import { DashboardAuthorizerContext } from "./dashboardAuthorizerHandler";

const logger = new Logger({ serviceName: "DashboardCreateSourceTag" });
const demoService = OpenGatewayDemoService.create();

const marketingTableName = process.env.DEMO_MARKETING_DDB_TABLE_NAME!;
const docClient = DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: process.env.AWS_REGION }),
    { marshallOptions: { removeUndefinedValues: true } }
);

const SOURCE_TAG_CONTROL_PK = "SOURCE_TAG_CONTROL";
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
        let parsed: { tag?: unknown };
        try {
            parsed = event.body ? JSON.parse(event.body) : {};
        } catch {
            return response(400, { message: "Invalid campaign", errorCode: "INVALID_TAG" });
        }

        // R14: server-side validation of the tag charset.
        const rawTag = parsed.tag;
        if (typeof rawTag !== "string") {
            return response(400, { message: "Invalid campaign", errorCode: "INVALID_TAG" });
        }
        const tag = rawTag.trim();
        if (!TAG_REGEX.test(tag)) {
            return response(400, { message: "Invalid campaign", errorCode: "INVALID_TAG" });
        }

        // Duplicate guard: do not overwrite an existing tag's createdAt.
        const existing = await docClient.send(
            new GetCommand({
                TableName: marketingTableName,
                Key: { pk: SOURCE_TAG_CONTROL_PK, sk: tag },
            })
        );
        if (existing.Item) {
            return response(409, { message: "Campaign already exists", errorCode: "TAG_EXISTS" });
        }

        const created = await demoService.createSourceTagControl(tag);

        return response(201, { tag: created.sk, createdAt: created.createdAt });
    } catch (error) {
        logger.error("Failed to create campaign", error as Error);
        return response(500, { message: "Internal server error" });
    }
};
