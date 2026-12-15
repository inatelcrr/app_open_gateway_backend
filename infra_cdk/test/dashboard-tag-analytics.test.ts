import type {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyStructuredResultV2,
} from "aws-lambda";

// Mock the shared layer import so the handler module loads without the real layer bundle.
jest.mock("opengatewaydemolayer", () => ({}), { virtual: true });

// Capture the commands sent to DynamoDB so we can assert the pagination walk follows the RAW
// LastEvaluatedKey and terminates.
const sendMock = jest.fn();
jest.mock("@aws-sdk/lib-dynamodb", () => ({
    DynamoDBDocumentClient: { from: () => ({ send: sendMock }) },
    QueryCommand: class {
        input: unknown;
        constructor(input: unknown) {
            this.input = input;
        }
    },
    BatchGetCommand: class {
        input: unknown;
        constructor(input: unknown) {
            this.input = input;
        }
    },
}));
jest.mock("@aws-sdk/client-dynamodb", () => ({ DynamoDBClient: class {} }));
// Throttling is covered by dashboard-throttle.test.ts; here it always lets the request through.
jest.mock("../mobile_app/services/dashboard-throttle", () => ({
    enforceThrottle: jest.fn().mockResolvedValue(null),
}));

process.env.DEMO_MARKETING_DDB_TABLE_NAME = "xGOGW1DemoMarketingDdb";
process.env.AWS_REGION = "sa-east-1";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { handler } = require("../mobile_app/lambda/dashboard/tagAnalyticsHandler");

const makeEvent = (
    tag: string,
    query?: Record<string, string>
): APIGatewayProxyEventV2WithLambdaAuthorizer<{ sub: string; email: string; permissions: string }> =>
    ({
        pathParameters: { tag },
        queryStringParameters: query,
    } as unknown as APIGatewayProxyEventV2WithLambdaAuthorizer<{
        sub: string;
        email: string;
        permissions: string;
    }>);

const parseBody = (res: APIGatewayProxyStructuredResultV2) => JSON.parse(res.body as string);

beforeEach(() => {
    sendMock.mockReset();
});

describe("tagAnalyticsHandler", () => {
    it("returns 400 for an invalid tag charset", async () => {
        const res = (await handler(
            makeEvent("bad tag!"),
            {} as never
        )) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(400);
        expect(sendMock).not.toHaveBeenCalled();
    });

    it("walks a multi-page partition following the RAW LastEvaluatedKey, terminates, and aggregates fully", async () => {
        // Page 1: two tag rows + a raw cursor; page 2: one tag row, no cursor (terminates).
        sendMock
            .mockResolvedValueOnce({
                Items: [
                    { pk: "EVENT", sk: "100#aaa", phoneNumber: "+5511999990001" },
                    { pk: "EVENT", sk: "200#bbb", phoneNumber: "+5521999990002" },
                ],
                LastEvaluatedKey: { pk: "EVENT", sk: "200#bbb" },
            })
            .mockResolvedValueOnce({
                Items: [{ pk: "EVENT", sk: "300#ccc", phoneNumber: "+5531999990003" }],
                LastEvaluatedKey: undefined,
            })
            // BatchGet of the DemoSubscription rows.
            .mockResolvedValueOnce({
                Responses: {
                    xGOGW1DemoMarketingDdb: [
                        { pk: "+5511999990001", sk: "DEMO_SUBSCRIPTION", subscription1: true, updatedAt: 100 },
                        { pk: "+5521999990002", sk: "DEMO_SUBSCRIPTION", subscription1: false, updatedAt: 200 },
                        { pk: "+5531999990003", sk: "DEMO_SUBSCRIPTION", subscription1: true, updatedAt: 300 },
                    ],
                },
            });

        const res = (await handler(makeEvent("EVENT"), {} as never)) as APIGatewayProxyStructuredResultV2;
        const body = parseBody(res);

        expect(res.statusCode).toBe(200);
        // The second Query must resume from the RAW LastEvaluatedKey of page 1.
        const secondQueryInput = sendMock.mock.calls[1][0].input;
        expect(secondQueryInput.ExclusiveStartKey).toEqual({ pk: "EVENT", sk: "200#bbb" });

        // All three records aggregated (not just the first page).
        expect(body.kpis.totalLeads).toBe(3);
        expect(body.kpis.optInCount).toBe(2);
        expect(body.optInBreakdown).toEqual({ optIn: 2, optOut: 1 });
        // Geography: SP(11), RJ(21), MG(31) one each.
        expect(body.geography.byState).toEqual({ SP: 1, RJ: 1, MG: 1 });
        expect(body.geography.unknown).toBe(0);
    });

    it("returns counts only — no phone number anywhere in the response", async () => {
        sendMock
            .mockResolvedValueOnce({
                Items: [{ pk: "EVENT", sk: "100#aaa", phoneNumber: "+5511999990001" }],
                LastEvaluatedKey: undefined,
            })
            .mockResolvedValueOnce({
                Responses: {
                    xGOGW1DemoMarketingDdb: [
                        { pk: "+5511999990001", sk: "DEMO_SUBSCRIPTION", subscription1: true, updatedAt: 100 },
                    ],
                },
            });

        const res = (await handler(makeEvent("EVENT"), {} as never)) as APIGatewayProxyStructuredResultV2;
        expect(res.body).not.toContain("+5511999990001");
        expect(res.body).not.toContain("999990001");
    });
});
