const checkTokenBucketMock = jest.fn();

// The real layer is resolved through a tsconfig path alias at bundle time, not by jest.
jest.mock(
    "throttlinglayer",
    () => ({
        BlockageType: {
            ERROR: "ERROR",
            NONE: "NONE",
            TEMPORARILY: "TEMPORARILY",
            PERMANENT: "PERMANENT",
        },
        ThrottlingService: class {
            checkTokenBucket = checkTokenBucketMock;
        },
    }),
    { virtual: true }
);

process.env.USER_POOL_ID = "sa-east-1_dashpool";
process.env.USER_THROTTLE_TABLE_NAME = "xGOGW1UserThrottle";
process.env.THROTTLE_EVENTS_QUEUE_URL = "https://sqs.sa-east-1.amazonaws.com/123456789012/throttle-events";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { enforceThrottle, getAuthenticatedSub } = require("../mobile_app/services/dashboard-throttle");

const eventFor = (authorizer?: unknown) => ({ requestContext: { authorizer } });

beforeEach(() => {
    checkTokenBucketMock.mockReset();
});

describe("getAuthenticatedSub", () => {
    it("reads the sub the authorizer built from the verified token", () => {
        expect(getAuthenticatedSub(eventFor({ lambda: { sub: "abc-123" } }))).toBe("abc-123");
    });

    it("falls back to the authorizer principalId", () => {
        expect(getAuthenticatedSub(eventFor({ principalId: "xyz-789" }))).toBe("xyz-789");
    });

    it("never trusts the failed-auth placeholder principal or a missing identity", () => {
        expect(getAuthenticatedSub(eventFor({ principalId: "unauthorized" }))).toBeUndefined();
        expect(getAuthenticatedSub(eventFor({ lambda: { sub: "" } }))).toBeUndefined();
        expect(getAuthenticatedSub(eventFor(undefined))).toBeUndefined();
        expect(getAuthenticatedSub({})).toBeUndefined();
    });
});

describe("enforceThrottle", () => {
    it("lets the request through when the bucket allows it", async () => {
        checkTokenBucketMock.mockResolvedValueOnce("NONE");
        const result = await enforceThrottle(eventFor({ lambda: { sub: "abc-123" } }));
        expect(result).toBeNull();
    });

    it("keys the bucket by the verified sub and the dashboard pool id", async () => {
        checkTokenBucketMock.mockResolvedValueOnce("NONE");
        await enforceThrottle(eventFor({ lambda: { sub: "abc-123" } }));
        expect(checkTokenBucketMock).toHaveBeenCalledWith("abc-123", "sa-east-1_dashpool");
    });

    it.each(["TEMPORARILY", "PERMANENT", "ERROR"])(
        "answers 429 with the blockage type when the bucket says %s (fails closed)",
        async (blockageType) => {
            checkTokenBucketMock.mockResolvedValueOnce(blockageType);
            const result = (await enforceThrottle(eventFor({ lambda: { sub: "abc-123" } }))) as {
                statusCode: number;
                body: string;
            };
            expect(result.statusCode).toBe(429);
            const body = JSON.parse(result.body);
            expect(body.errorCode).toBe("TOO_MANY_REQUESTS");
            expect(body.blockageType).toBe(blockageType);
        }
    );

    it("answers 401 without consulting the bucket when no identity is available", async () => {
        const result = (await enforceThrottle(eventFor(undefined))) as { statusCode: number };
        expect(result.statusCode).toBe(401);
        expect(checkTokenBucketMock).not.toHaveBeenCalled();
    });
});
