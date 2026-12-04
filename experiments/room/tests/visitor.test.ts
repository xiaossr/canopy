import test from "node:test";
import assert from "node:assert/strict";
import { identifyVisitor } from "../worker/visitor";

const secret = "test-only-long-secret-with-at-least-thirty-two-characters";
const request = (cookie = "") =>
    new Request("https://example.test/api/room/attempt", {
        headers: { Cookie: cookie, "CF-Connecting-IP": "192.0.2.1" },
    });

test("匿名身份由签名会话保持，不同会话和篡改 Cookie 不会共用身份", async () => {
    const first = await identifyVisitor(request(), secret);
    const cookie = first.setCookie!.split(";")[0];
    const returning = await identifyVisitor(request(cookie), secret);
    assert.equal(returning.visitorId, first.visitorId);
    assert.equal(returning.setCookie, undefined);
    const other = await identifyVisitor(request(), secret);
    assert.notEqual(other.visitorId, first.visitorId);
    const tampered = await identifyVisitor(
        request(cookie.slice(0, -1) + (cookie.endsWith("0") ? "1" : "0")),
        secret
    );
    assert.notEqual(tampered.visitorId, first.visitorId);
    assert.ok(tampered.setCookie);
    const wrongSecret = await identifyVisitor(
        request(cookie),
        secret + "changed"
    );
    assert.notEqual(wrongSecret.visitorId, first.visitorId);
});
