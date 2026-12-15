// Opaque pagination cursor codec for the dashboard phone list (tagPhonesHandler).
//
// The cursor is the base64url encoding of the raw DynamoDB LastEvaluatedKey {pk, sk} for the
// tag partition (pk = the source tag, sk = "<epoch-ms>#<uuid8>"). It is validated on decode
// before ever being handed to DynamoDB (R14): pk must equal the requested tag, and sk must match
// the fixed DemoSubscriptionTag shape. Any tampering/malformation returns null -> the handler
// answers 400.

export interface TagPartitionKey {
    pk: string;
    sk: string;
}

// DemoSubscriptionTag.sk is `${updatedAt}#${uuid8}` (digits '#' alphanumerics).
const SK_REGEX = /^[0-9]+#[A-Za-z0-9]+$/;

export function encodeCursor(key: TagPartitionKey): string {
    return Buffer.from(JSON.stringify({ pk: key.pk, sk: key.sk }), "utf8").toString("base64url");
}

/**
 * Decodes and validates an opaque cursor. Returns the {pk, sk} key only when it is well-formed
 * AND its pk matches the expected tag. Returns null on any decode/shape/tag mismatch so the
 * handler can reject with 400 and never feed an unvalidated key to DynamoDB.
 */
export function decodeCursor(cursor: string, expectedTag: string): TagPartitionKey | null {
    let decoded: unknown;
    try {
        const json = Buffer.from(cursor, "base64url").toString("utf8");
        decoded = JSON.parse(json);
    } catch {
        return null;
    }

    if (typeof decoded !== "object" || decoded === null) {
        return null;
    }

    const candidate = decoded as Record<string, unknown>;
    const pk = candidate.pk;
    const sk = candidate.sk;

    if (typeof pk !== "string" || typeof sk !== "string") {
        return null;
    }
    if (pk !== expectedTag) {
        return null;
    }
    if (!SK_REGEX.test(sk)) {
        return null;
    }

    return { pk, sk };
}
