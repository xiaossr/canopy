import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../../../functions/api/room/[[path]]";

test("未绑定代理时，状态与错误明确降级，不影响静态页面", async () => {
    const status = await onRequest({
        request: new Request("https://tinaw.me/api/room/status"),
        env: {},
    });
    assert.deepEqual(await status.json(), { live: false });
    const attempt = await onRequest({
        request: new Request("https://tinaw.me/api/room/attempt", {
            method: "POST",
        }),
        env: {},
    });
    assert.equal(attempt.status, 503);
    assert.match(
        ((await attempt.json()) as { message: string }).message,
        /离线示例/
    );
});
test("Pages 内部转发保留完整来源、请求体与路径", async () => {
    const request = new Request("https://tinaw.me/api/room/attempt", {
        method: "POST",
        headers: {
            Origin: "https://tinaw.me",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ instruction: "请整理房间。" }),
    });
    const response = await onRequest({
        request,
        env: {
            ROOM_AGENT: {
                fetch: async (forwarded) => {
                    assert.equal(forwarded, request);
                    assert.equal(
                        forwarded.headers.get("Origin"),
                        "https://tinaw.me"
                    );
                    assert.equal(
                        new URL(forwarded.url).pathname,
                        "/api/room/attempt"
                    );
                    assert.deepEqual(await forwarded.json(), {
                        instruction: "请整理房间。",
                    });
                    return Response.json({ plan: "测试响应" });
                },
            },
        },
    });
    assert.equal(response.status, 200);
});
test("代理不可用时不会泄露内部错误", async () => {
    const response = await onRequest({
        request: new Request("https://tinaw.me/api/room/attempt"),
        env: {
            ROOM_AGENT: {
                fetch: async () => {
                    throw new Error("private upstream detail");
                },
            },
        },
    });
    assert.equal(response.status, 503);
    const body = await response.text();
    assert.match(body, /暂时不可用/);
    assert.doesNotMatch(body, /private/);
});
