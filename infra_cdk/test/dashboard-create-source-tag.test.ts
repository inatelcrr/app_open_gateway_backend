import type {
    APIGatewayProxyEventV2WithLambdaAuthorizer,
    APIGatewayProxyStructuredResultV2,
} from "aws-lambda";

const createSourceTagControlMock = jest.fn();
jest.mock(
    "opengatewaydemolayer",
    () => ({
        OpenGatewayDemoService: {
            create: () => ({ createSourceTagControl: createSourceTagControlMock }),
        },
    }),
    { virtual: true }
);

const sendMock = jest.fn();
jest.mock("@aws-sdk/lib-dynamodb", () => ({
    DynamoDBDocumentClient: { from: () => ({ send: sendMock }) },
    GetCommand: class {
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
const { handler } = require("../mobile_app/lambda/dashboard/createSourceTagHandler");

type Ctx = { sub: string; email: string; permissions: string };
const makeEvent = (body?: unknown): APIGatewayProxyEventV2WithLambdaAuthorizer<Ctx> =>
    ({
        body: body === undefined ? undefined : JSON.stringify(body),
    } as unknown as APIGatewayProxyEventV2WithLambdaAuthorizer<Ctx>);

const parseBody = (res: APIGatewayProxyStructuredResultV2) => JSON.parse(res.body as string);

beforeEach(() => {
    createSourceTagControlMock.mockReset();
    sendMock.mockReset();
});

describe("createSourceTagHandler — tag charset validator (R14)", () => {
    it.each([
        ["lowercase", "event_2026"],
        ["spaces", "EVENT 2026"],
        ["symbols", "EVENT-2026"],
        ["too long", "A".repeat(65)],
        ["empty", ""],
    ])("rejects an invalid tag (%s) with 400 INVALID_TAG", async (_label, tag) => {
        const res = (await handler(makeEvent({ tag }), {} as never)) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(400);
        expect(parseBody(res).errorCode).toBe("INVALID_TAG");
        expect(sendMock).not.toHaveBeenCalled();
    });

    it("rejects a non-string / missing tag with 400", async () => {
        const res = (await handler(makeEvent({}), {} as never)) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(400);
    });

    it("returns 409 TAG_EXISTS when the tag already exists", async () => {
        sendMock.mockResolvedValueOnce({ Item: { pk: "SOURCE_TAG_CONTROL", sk: "EVENT_2026" } });
        const res = (await handler(
            makeEvent({ tag: "EVENT_2026" }),
            {} as never
        )) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(409);
        expect(parseBody(res).errorCode).toBe("TAG_EXISTS");
        expect(createSourceTagControlMock).not.toHaveBeenCalled();
    });

    it("creates a new valid tag and returns 201", async () => {
        sendMock.mockResolvedValueOnce({}); // no existing item
        createSourceTagControlMock.mockResolvedValueOnce({ sk: "EVENT_2026", createdAt: 1700000000000 });
        const res = (await handler(
            makeEvent({ tag: "EVENT_2026" }),
            {} as never
        )) as APIGatewayProxyStructuredResultV2;
        expect(res.statusCode).toBe(201);
        expect(parseBody(res)).toEqual({ tag: "EVENT_2026", createdAt: 1700000000000 });
    });
});
