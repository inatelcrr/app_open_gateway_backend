import type { APIGatewayRequestAuthorizerEventV2, APIGatewayAuthorizerResult } from "aws-lambda";

const verifyMock = jest.fn();
const createVerifierMock = jest.fn(() => ({ verify: verifyMock }));
jest.mock("aws-jwt-verify", () => ({
    CognitoJwtVerifier: {
        create: createVerifierMock,
    },
}));

process.env.USER_POOL_ID = "sa-east-1_pool";
process.env.WEB_CLIENT_ID = "client123";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { handler } = require("../mobile_app/lambda/dashboard/dashboardAuthorizerHandler");

const ROUTE_ARN =
    "arn:aws:execute-api:sa-east-1:802346121578:abc123/dev/POST/source-tags";

const makeEvent = (authHeader?: string): APIGatewayRequestAuthorizerEventV2 =>
    ({
        type: "REQUEST",
        routeArn: ROUTE_ARN,
        headers: authHeader ? { authorization: authHeader } : {},
    } as unknown as APIGatewayRequestAuthorizerEventV2);

const effectOf = (res: APIGatewayAuthorizerResult) =>
    res.policyDocument.Statement[0].Effect;
const resourcesOf = (res: APIGatewayAuthorizerResult): string[] => {
    const stmt = res.policyDocument.Statement[0] as unknown as { Resource: string | string[] };
    const r = stmt.Resource;
    return Array.isArray(r) ? r : [r];
};

beforeEach(() => {
    verifyMock.mockReset();
});

describe("dashboardAuthorizerHandler", () => {
    // The dashboard server sends the ACCESS token (same token type web_app keeps in its httpOnly
    // cookie); the ID token is no longer accepted. The verifier also pins the web client id.
    it("verifies ACCESS tokens bound to the dashboard pool and web client", () => {
        expect(createVerifierMock).toHaveBeenCalledWith(
            expect.objectContaining({
                userPoolId: "sa-east-1_pool",
                clientId: "client123",
                tokenUse: "access",
            })
        );
    });

    it("denies when the Authorization header is missing", async () => {
        const res = (await handler(makeEvent(), {} as never)) as APIGatewayAuthorizerResult;
        expect(effectOf(res)).toBe("Deny");
        expect(verifyMock).not.toHaveBeenCalled();
    });

    it("denies when the token fails verification (bad/expired/wrong-aud)", async () => {
        verifyMock.mockRejectedValueOnce(new Error("expired"));
        const res = (await handler(
            makeEvent("Bearer bad.token.here"),
            {} as never
        )) as APIGatewayAuthorizerResult;
        expect(effectOf(res)).toBe("Deny");
    });

    it("allows a full admin on both read and write routes", async () => {
        verifyMock.mockResolvedValueOnce({ sub: "u1", email: "a@b.co" });
        const res = (await handler(
            makeEvent("Bearer good.id.token"),
            {} as never
        )) as APIGatewayAuthorizerResult;
        expect(effectOf(res)).toBe("Allow");
        const resources = resourcesOf(res);
        expect(resources.some((r) => r.endsWith("/POST/source-tags"))).toBe(true);
        expect(resources.some((r) => r.endsWith("/GET/source-tags"))).toBe(true);
        expect((res.context as unknown as { permissions: string }).permissions).toBe("read,write");
    });

    it("denies POST for a dashboard-readonly member (R10)", async () => {
        verifyMock.mockResolvedValueOnce({
            sub: "u2",
            email: "ro@b.co",
            "cognito:groups": ["dashboard-readonly"],
        });
        const res = (await handler(
            makeEvent("Bearer good.id.token"),
            {} as never
        )) as APIGatewayAuthorizerResult;
        expect(effectOf(res)).toBe("Allow");
        const resources = resourcesOf(res);
        // Read routes allowed, POST route NOT in the allowed set.
        expect(resources.some((r) => r.endsWith("/GET/source-tags"))).toBe(true);
        expect(resources.some((r) => r.endsWith("/POST/source-tags"))).toBe(false);
        expect((res.context as unknown as { permissions: string }).permissions).toBe("read");
    });

    // Regression: CDK deployed this authorizer with payload format version 1.0, whose event uses
    // `methodArn` (not `routeArn`) and preserves header casing. The handler originally read
    // `event.routeArn` (2.0), got undefined, and crashed with `undefined.split` on EVERY request
    // (logged as "Token verification failed"), 500-ing the dashboard. This exercises the 1.0 shape.
    it("handles the payload-format-1.0 event shape (methodArn + capitalized header)", async () => {
        verifyMock.mockResolvedValueOnce({ sub: "u3", email: "v1@b.co" });
        const v1Event = {
            type: "REQUEST",
            methodArn: ROUTE_ARN, // 1.0 field; routeArn absent
            headers: { Authorization: "Bearer good.id.token" }, // 1.0 preserves casing
            identitySource: ["Bearer good.id.token"],
        } as unknown as APIGatewayRequestAuthorizerEventV2;
        const res = (await handler(v1Event, {} as never)) as APIGatewayAuthorizerResult;
        expect(effectOf(res)).toBe("Allow");
        const resources = resourcesOf(res);
        expect(resources.some((r) => r.endsWith("/GET/source-tags"))).toBe(true);
        expect(resources.some((r) => r.endsWith("/POST/source-tags"))).toBe(true);
        // ARNs must be well-formed (apiId/stage preserved from methodArn), not "undefined/..."
        expect(resources.every((r) => r.startsWith("arn:aws:execute-api:"))).toBe(true);
    });
});
