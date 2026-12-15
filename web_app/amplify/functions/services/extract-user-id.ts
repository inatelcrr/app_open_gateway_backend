import type { APIGatewayProxyEvent } from "aws-lambda";

export function extractUserId(event: APIGatewayProxyEvent): string {
    const userId = event.requestContext.authorizer?.claims?.sub;

    if (!userId) {
        throw new Error("User ID not found in request context");
    }

    return userId;
}