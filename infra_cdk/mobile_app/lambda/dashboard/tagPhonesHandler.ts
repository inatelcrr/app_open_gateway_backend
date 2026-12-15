import {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyResultV2,
    Context,
} from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    QueryCommand,
    BatchGetCommand,
} from "@aws-sdk/lib-dynamodb";
import type { DemoSubscription, DemoSubscriptionTag } from "opengatewaydemolayer";
import { maskPhone } from "../../services/phone-mask";
import { parseDdd } from "../../services/ddd-geo";
import { decodeCursor, encodeCursor } from "./cursor-codec";
import { enforceThrottle } from "../../services/dashboard-throttle";
import { DashboardAuthorizerContext } from "./dashboardAuthorizerHandler";

const logger = new Logger({ serviceName: "DashboardTagPhones" });

const DEMO_SUBSCRIPTION_SK = "DEMO_SUBSCRIPTION";
const TAG_REGEX = /^[A-Z0-9_]{1,64}$/;

const marketingTableName = process.env.DEMO_MARKETING_DDB_TABLE_NAME!;
const docClient = DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: process.env.AWS_REGION }),
    { marshallOptions: { removeUndefinedValues: true } }
);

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
        const tag = event.pathParameters?.tag ?? "";
        if (!TAG_REGEX.test(tag)) {
            return response(400, { message: "Invalid campaign", errorCode: "INVALID_TAG" });
        }

        const query = event.queryStringParameters ?? {};

        // Validate limit (1-50, default 20). R14.
        let limit = 20;
        if (query.limit !== undefined) {
            const parsed = Number(query.limit);
            if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
                return response(400, { message: "Invalid limit", errorCode: "INVALID_LIMIT" });
            }
            limit = parsed;
        }

        // Validate the opaque cursor (R14) before it reaches DynamoDB.
        let exclusiveStartKey: Record<string, unknown> | undefined;
        if (query.cursor !== undefined) {
            const decoded = decodeCursor(query.cursor, tag);
            if (!decoded) {
                return response(400, { message: "Invalid cursor", errorCode: "INVALID_CURSOR" });
            }
            exclusiveStartKey = { pk: decoded.pk, sk: decoded.sk };
        }

        // Single correct DynamoDB page over the tag partition (direct query, not the broken
        // listDemoSubscriptions cursor). No Scan.
        const page = await docClient.send(
            new QueryCommand({
                TableName: marketingTableName,
                KeyConditionExpression: "pk = :tag",
                ExpressionAttributeValues: { ":tag": tag },
                Limit: limit,
                ExclusiveStartKey: exclusiveStartKey,
            })
        );

        const tagRows = (page.Items ?? []) as DemoSubscriptionTag[];
        const phoneNumbers = Array.from(
            new Set(tagRows.map((row) => row.phoneNumber).filter((p): p is string => !!p))
        );

        // Resolve subscription details for this page's phone numbers.
        const subsByPhone = new Map<string, DemoSubscription>();
        if (phoneNumbers.length > 0) {
            const batch = await docClient.send(
                new BatchGetCommand({
                    RequestItems: {
                        [marketingTableName]: {
                            Keys: phoneNumbers.map((phoneNumber) => ({
                                pk: phoneNumber,
                                sk: DEMO_SUBSCRIPTION_SK,
                            })),
                        },
                    },
                })
            );
            for (const item of (batch.Responses?.[marketingTableName] ?? []) as DemoSubscription[]) {
                subsByPhone.set(item.pk, item);
            }
        }

        const items = tagRows
            .filter((row) => !!row.phoneNumber)
            .map((row) => {
                const sub = subsByPhone.get(row.phoneNumber);
                const geo = parseDdd(row.phoneNumber);
                return {
                    maskedPhone: maskPhone(row.phoneNumber),
                    ddd: geo.ddd,
                    uf: geo.uf,
                    callingArea: geo.callingArea,
                    optIn: sub?.subscription1 === true,
                    updatedAt: sub?.updatedAt,
                };
            });

        const nextKey = page.LastEvaluatedKey as { pk?: string; sk?: string } | undefined;
        const cursor =
            nextKey && typeof nextKey.pk === "string" && typeof nextKey.sk === "string"
                ? encodeCursor({ pk: nextKey.pk, sk: nextKey.sk })
                : undefined;

        return response(200, {
            items,
            cursor,
            hasMore: !!page.LastEvaluatedKey,
        });
    } catch (error) {
        logger.error("Failed to list tag phones", error as Error);
        return response(500, { message: "Internal server error" });
    }
};
