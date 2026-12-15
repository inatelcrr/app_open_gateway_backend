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
import { parseDdd } from "../../services/ddd-geo";
import { enforceThrottle } from "../../services/dashboard-throttle";
import { DashboardAuthorizerContext } from "./dashboardAuthorizerHandler";

const logger = new Logger({ serviceName: "DashboardTagAnalytics" });

const DEMO_SUBSCRIPTION_SK = "DEMO_SUBSCRIPTION";
const TAG_REGEX = /^[A-Z0-9_]{1,64}$/;
const QUERY_PAGE_SIZE = 100;
const BATCH_GET_CHUNK = 100;
// Safety bound: at most ~2000 pages (200k tag rows) before returning a partial result rather
// than timing out.
const MAX_PAGES = 2000;
const MS_PER_DAY = 86_400_000;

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

const chunk = <T>(arr: T[], size: number): T[][] => {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
        out.push(arr.slice(i, i + size));
    }
    return out;
};

export const handler = async (
    event: APIGatewayProxyEventV2WithLambdaAuthorizer<DashboardAuthorizerContext>,
    _context: Context
): Promise<APIGatewayProxyResultV2> => {
    // Same per-user token-bucket throttling as web_app (429 when blocked); fails closed. This is
    // the most expensive route (it walks a whole campaign partition), so it matters most here.
    const throttled = await enforceThrottle(event);
    if (throttled) {
        return throttled;
    }

    try {
        const tag = event.pathParameters?.tag ?? "";
        if (!TAG_REGEX.test(tag)) {
            return response(400, { message: "Invalid campaign", errorCode: "INVALID_TAG" });
        }

        // Optional from/to epoch-ms window (R14). Both must be present together, ints, from <= to.
        const query = event.queryStringParameters ?? {};
        let from: number | undefined;
        let to: number | undefined;
        if (query.from !== undefined || query.to !== undefined) {
            const parsedFrom = Number(query.from);
            const parsedTo = Number(query.to);
            if (
                !Number.isInteger(parsedFrom) ||
                !Number.isInteger(parsedTo) ||
                parsedFrom < 0 ||
                parsedTo < 0 ||
                parsedFrom > parsedTo
            ) {
                return response(400, { message: "Invalid date range", errorCode: "INVALID_RANGE" });
            }
            from = parsedFrom;
            to = parsedTo;
        }

        const useRange = from !== undefined && to !== undefined;
        // NOTE: the `sk BETWEEN` range assumes fixed-width 13-digit epoch-ms sort keys
        // (`<updatedAt>#<uuid8>`), matching the existing open_gateway_demo layer contract.
        const keyCondition = useRange
            ? "pk = :tag AND sk BETWEEN :start AND :end"
            : "pk = :tag";
        const expressionValues: Record<string, string> = { ":tag": tag };
        if (useRange) {
            expressionValues[":start"] = `${from}#`;
            expressionValues[":end"] = `${to}#\uffff`;
        }

        // Walk the full tag partition directly, following the RAW LastEvaluatedKey {pk,sk}.
        // This avoids the broken listDemoSubscriptions cursor (which rebuilds the key with
        // sk="DEMO_SUBSCRIPTION" and sorts past the partition). No Scan is used.
        const tagRows: DemoSubscriptionTag[] = [];
        let exclusiveStartKey: Record<string, unknown> | undefined;
        let pages = 0;
        let partial = false;

        do {
            const page = await docClient.send(
                new QueryCommand({
                    TableName: marketingTableName,
                    KeyConditionExpression: keyCondition,
                    ExpressionAttributeValues: expressionValues,
                    Limit: QUERY_PAGE_SIZE,
                    ExclusiveStartKey: exclusiveStartKey,
                })
            );

            for (const item of (page.Items ?? []) as DemoSubscriptionTag[]) {
                tagRows.push(item);
            }

            exclusiveStartKey = page.LastEvaluatedKey as Record<string, unknown> | undefined;
            pages += 1;

            if (pages >= MAX_PAGES && exclusiveStartKey) {
                logger.warn("Analytics page bound reached; returning partial result", {
                    tag,
                    pages,
                });
                partial = true;
                break;
            }
        } while (exclusiveStartKey);

        // BatchGet the corresponding DemoSubscription rows (chunked at the DynamoDB 100 limit).
        const phoneNumbers = Array.from(
            new Set(tagRows.map((row) => row.phoneNumber).filter((p): p is string => !!p))
        );

        const subscriptions: DemoSubscription[] = [];
        for (const group of chunk(phoneNumbers, BATCH_GET_CHUNK)) {
            if (group.length === 0) {
                continue;
            }
            const batch = await docClient.send(
                new BatchGetCommand({
                    RequestItems: {
                        [marketingTableName]: {
                            Keys: group.map((phoneNumber) => ({
                                pk: phoneNumber,
                                sk: DEMO_SUBSCRIPTION_SK,
                            })),
                        },
                    },
                })
            );
            for (const item of (batch.Responses?.[marketingTableName] ?? []) as DemoSubscription[]) {
                subscriptions.push(item);
            }
        }

        // Aggregate counts only — never a phone number in the response.
        let optInCount = 0;
        let newInWindow = 0;
        const leadsByDay = new Map<number, number>();
        const byState: Record<string, number> = {};
        const byDdd: Record<string, { uf: string; callingArea: string; count: number }> = {};
        let unknownGeo = 0;

        for (const sub of subscriptions) {
            if (sub.subscription1 === true) {
                optInCount += 1;
            }

            const ts = typeof sub.updatedAt === "number" ? sub.updatedAt : sub.createdAt;
            if (typeof ts === "number") {
                const bucket = Math.floor(ts / MS_PER_DAY);
                leadsByDay.set(bucket, (leadsByDay.get(bucket) ?? 0) + 1);
                if (useRange && from !== undefined && to !== undefined && ts >= from && ts <= to) {
                    newInWindow += 1;
                }
            }

            const geo = parseDdd(sub.pk);
            if (geo.uf && geo.ddd) {
                byState[geo.uf] = (byState[geo.uf] ?? 0) + 1;
                const existing = byDdd[geo.ddd];
                if (existing) {
                    existing.count += 1;
                } else {
                    byDdd[geo.ddd] = {
                        uf: geo.uf,
                        callingArea: geo.callingArea ?? "",
                        count: 1,
                    };
                }
            } else {
                unknownGeo += 1;
            }
        }

        const totalLeads = subscriptions.length;
        const leadsOverTime = Array.from(leadsByDay.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([bucket, count]) => ({ bucket, count }));

        const body = {
            kpis: {
                totalLeads,
                optInCount,
                optInRate: totalLeads > 0 ? optInCount / totalLeads : 0,
                newInWindow: useRange ? newInWindow : totalLeads,
            },
            leadsOverTime,
            optInBreakdown: { optIn: optInCount, optOut: totalLeads - optInCount },
            geography: { byState, byDdd, unknown: unknownGeo },
            ...(partial ? { partial: true } : {}),
        };

        return response(200, body);
    } catch (error) {
        logger.error("Failed to compute tag analytics", error as Error);
        return response(500, { message: "Internal server error" });
    }
};
