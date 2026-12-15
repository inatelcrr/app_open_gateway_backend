import { encodeCursor, decodeCursor } from "../mobile_app/lambda/dashboard/cursor-codec";

describe("dashboard cursor codec", () => {
    const tag = "EVENT_2026";
    const key = { pk: tag, sk: "1700000000000#a1b2c3d4" };

    it("round-trips a valid key", () => {
        const encoded = encodeCursor(key);
        expect(decodeCursor(encoded, tag)).toEqual(key);
    });

    it("rejects a cursor whose pk does not match the requested tag", () => {
        const encoded = encodeCursor({ pk: "OTHER_TAG", sk: "1700000000000#a1b2c3d4" });
        expect(decodeCursor(encoded, tag)).toBeNull();
    });

    it("rejects a cursor with a malformed sk shape", () => {
        const encoded = encodeCursor({ pk: tag, sk: "DEMO_SUBSCRIPTION" });
        expect(decodeCursor(encoded, tag)).toBeNull();
    });

    it("rejects non-base64url / non-JSON garbage", () => {
        expect(decodeCursor("!!!not-base64!!!", tag)).toBeNull();
        expect(decodeCursor(Buffer.from("not json", "utf8").toString("base64url"), tag)).toBeNull();
    });

    it("rejects a decoded object missing pk/sk strings", () => {
        const encoded = Buffer.from(JSON.stringify({ pk: tag }), "utf8").toString("base64url");
        expect(decodeCursor(encoded, tag)).toBeNull();
    });
});
