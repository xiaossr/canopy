import test from "node:test";
import assert from "node:assert/strict";
import { requestPlan, PlanRequestError } from "../src/client";

test("客户端保留中文限流提示与离线标记", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
        Response.json(
            { message: "今日额度已用完。", offline: true },
            { status: 429 }
        )
    );
    await assert.rejects(requestPlan("请整理房间。"), (error) => {
        assert.ok(error instanceof PlanRequestError);
        assert.equal(error.message, "今日额度已用完。");
        assert.equal(error.offline, true);
        return true;
    });
});

test("浏览器网络错误不会以英文显示给访客", async (t) => {
    t.mock.method(globalThis, "fetch", async () => {
        throw new TypeError("Failed to fetch");
    });
    await assert.rejects(requestPlan("请整理房间。"), (error) => {
        assert.ok(error instanceof PlanRequestError);
        assert.match(error.message, /房间尚未改变/);
        assert.doesNotMatch(error.message, /Failed to fetch/);
        return true;
    });
});

test("代理返回网页错误时仍然显示中文提示", async (t) => {
    t.mock.method(
        globalThis,
        "fetch",
        async () => new Response("<html>Bad gateway</html>", { status: 502 })
    );
    await assert.rejects(requestPlan("请整理房间。"), (error) => {
        assert.ok(error instanceof PlanRequestError);
        assert.match(error.message, /房间尚未改变/);
        assert.doesNotMatch(error.message, /Bad gateway|Unexpected token/);
        return true;
    });
});

test("浏览器十八秒超时能中止等待并显示中文原因", async (t) => {
    let timeout = 0;
    t.mock.method(AbortSignal, "timeout", (milliseconds: number) => {
        timeout = milliseconds;
        return AbortSignal.abort(new DOMException("Timed out", "TimeoutError"));
    });
    t.mock.method(
        globalThis,
        "fetch",
        async (_url: unknown, options: RequestInit) => {
            options.signal?.throwIfAborted();
            return Response.json({});
        }
    );
    await assert.rejects(requestPlan("请整理房间。"), (error) => {
        assert.ok(error instanceof PlanRequestError);
        assert.match(error.message, /十八秒/);
        return true;
    });
    assert.equal(timeout, 18000);
});
