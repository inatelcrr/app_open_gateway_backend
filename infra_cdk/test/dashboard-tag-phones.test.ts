import type {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyStructuredResultV2,
} from "aws-lambda";
import { encodeCursor } from "../mobile_app/lambda/dashboard/cursor-codec";

jest.mock("opengatewaydemolayer", () => ({}), { virtual: true });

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
const { handler } = require("../mobile_app/lambda/dashboard/tagPhonesHandler");

type Ctx = { sub: string; email: string; permissions: string };
const makeEvent = (
    tag: string,
    query?: Record<string, string>
): APIGatewayProxyEventV2WithLambdaAuthorizer<Ctx> =>
    ({
        pathParameters: { tag },
        queryStringParameters: query,
    } as unknown as APIGatewayProxyEventV2WithLambdaAuthorizer<Ctx>);

const parseBody = (res: APIGatewayProxyStructuredResultV2) => JSON.parse(res.body as string);

beforeEach(() => {
    sendMock.mockReset();
});

describe("tagPhonesHandler", () => {
    it("returns 400 for an invalid tag", async () => {
        const res = (await handler(makeEvent("bad!"), {} as never)) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(400);
        expect(sendMock).not.toHaveBeenCalled();
    });

    it("rejects a tampered cursor with 400 before touching DynamoDB", async () => {
        const badCursor = encodeCursor({ pk: "OTHER", sk: "100#aaa" });
        const res = (await handler(
            makeEvent("EVENT", { cursor: badCursor }),
            {} as never
        )) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(400);
        expect(sendMock).not.toHaveBeenCalled();
    });

    it("masks every phone and never leaks the raw E.164", async () => {
        sendMock
            .mockResolvedValueOnce({
                Items: [{ pk: "EVENT", sk: "100#aaa", phoneNumber: "+5535988884172" }],
                LastEvaluatedKey: { pk: "EVENT", sk: "100#aaa" },
            })
            .mockResolvedValueOnce({
                Responses: {
                    xGOGW1DemoMarketingDdb: [
                        { pk: "+5535988884172", sk: "DEMO_SUBSCRIPTION", subscription1: true, updatedAt: 100 },
                    ],
                },
            });

        const res = (await handler(makeEvent("EVENT"), {} as never)) as APIGatewayProxyStructuredResultV2;
        const body = parseBody(res);

        expect(res.statusCode).toBe(200);
        expect(body.items[0].maskedPhone).toBe("+5535*****72");
        expect(body.items[0].uf).toBe("MG");
        expect(body.items[0].optIn).toBe(true);
        // Raw number must not leak anywhere.
        expect(res.body).not.toContain("+5535988884172");
        expect(res.body).not.toContain("98888");
        // Only the last 2 subscriber digits are kept; '41' (3rd/4th from last) must not survive.
        expect(res.body).not.toContain("4172");
        // A next-page cursor is returned opaque.
        expect(typeof body.cursor).toBe("string");
        expect(body.hasMore).toBe(true);
    });
});
