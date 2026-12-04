import test from "node:test";
import assert from "node:assert/strict";
import { completePlan, ModelError } from "../worker/groq";

test("上游模型十五秒超时会中止请求，不重试", async (t) => {
    let timeout = 0,
        calls = 0;
    t.mock.method(AbortSignal, "timeout", (milliseconds: number) => {
        timeout = milliseconds;
        return AbortSignal.abort(new DOMException("Timed out", "TimeoutError"));
    });
    t.mock.method(
        globalThis,
        "fetch",
        async (_url: unknown, options: RequestInit) => {
            calls++;
            options.signal?.throwIfAborted();
            return Response.json({});
        }
    );
    await assert.rejects(completePlan("{}", "test-only-key"), (error) => {
        assert.ok(error instanceof ModelError);
        assert.match(error.message, /十五秒/);
        return true;
    });
    assert.equal(timeout, 15000);
    assert.equal(calls, 1);
});
