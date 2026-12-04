import test from "node:test";
import assert from "node:assert/strict";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { examples } from "../src/examples";

test("真实 Worker 运行时：代理、错误、额度并发与每日上限", async (t) => {
    let upstreamCalls = 0;
    const mf = new Miniflare(
        convertV4MiniflareOptions({
            modules: true,
            scriptPath: "dist/worker.js",
            compatibilityDate: "2026-12-04",
            durableObjects: { QUOTA: { className: "Quota", useSQLite: true } },
            bindings: {
                GROQ_API_KEY: "test-only-not-a-real-key",
                RATE_SECRET:
                    "test-only-long-secret-with-at-least-thirty-two-characters",
            },
            outboundService: async (request) => {
                upstreamCalls++;
                assert.equal(new URL(request.url).hostname, "api.groq.com");
                const payload = (await request.json()) as Record<
                    string,
                    unknown
                >;
                assert.equal(payload.model, "qwen/qwen3.8-27b");
                assert.equal(payload.max_completion_tokens, 1600);
                assert.equal(payload.tools, undefined);
                const plan = {
                    ...examples[3].plan,
                    actions: examples[3].plan.actions.map((action) =>
                        action.type === "finish"
                            ? { type: "finish", itemId: null, to: null }
                            : action
                    ),
                };
                return Response.json({
                    choices: [
                        {
                            finish_reason: "stop",
                            message: { content: JSON.stringify(plan) },
                        },
                    ],
                });
            },
        })
    );
    const send = (body: unknown, origin = "https://example.test") =>
        mf.dispatchFetch("https://example.test/api/room/attempt", {
            method: "POST",
            headers: { "Content-Type": "application/json", Origin: origin },
            body: JSON.stringify(body),
        });
    try {
        await t.test("状态接口与未知路径返回正确响应", async () => {
            const status = await mf.dispatchFetch(
                "https://example.test/api/room/status"
            );
            assert.deepEqual(await status.json(), { live: true });
            const missing = await mf.dispatchFetch(
                "https://example.test/no-such-path"
            );
            assert.equal(missing.status, 404);
            assert.match(await missing.text(), /没有找到/);
        });
        await t.test("超长、非法请求与跨来源请求不访问模型", async () => {
            assert.equal(
                (await send({ instruction: "字".repeat(801) })).status,
                400
            );
            assert.equal(
                (await send({ instruction: "收拾房间", model: "paid-model" }))
                    .status,
                400
            );
            assert.equal(
                (
                    await send(
                        { instruction: "收拾房间" },
                        "https://elsewhere.test"
                    )
                ).status,
                403
            );
            assert.equal(upstreamCalls, 0);
        });
        await t.test(
            "合法请求经真实代理和动作校验后返回；重复请求被限流",
            async () => {
                const response = await send({
                    instruction: examples[3].instruction,
                });
                assert.equal(response.status, 200);
                const data = (await response.json()) as {
                    plan: { actions: unknown[] };
                };
                assert.equal(data.plan.actions.length, 9);
                assert.equal(upstreamCalls, 1);
                assert.equal(
                    (await send({ instruction: "再整理一次" })).status,
                    429
                );
                assert.equal(upstreamCalls, 1);
            }
        );
        const ns = await mf.getDurableObjectNamespace("QUOTA");
        const call = (name: string, body: Record<string, unknown>) =>
            ns
                .get(ns.idFromName(name))
                .fetch("https://quota/reserve", {
                    method: "POST",
                    body: JSON.stringify({
                        dailyRequestLimit: 40,
                        reservedTokens: 1000,
                        visitorId: "a".repeat(64),
                        ...body,
                    }),
                })
                .then(
                    (r) =>
                        r.json() as Promise<{
                            allowed: boolean;
                            message?: string;
                        }>
                );
        await t.test("无效的预留不能降低预算或占用额度", async () => {
            assert.equal(
                (await call("invalid", { reservedTokens: -1 })).allowed,
                false
            );
            assert.equal(
                (await call("invalid", { reservedTokens: 0 })).allowed,
                false
            );
            assert.equal((await call("invalid", {})).allowed, true);
        });
        await t.test("并发预留只有一条通过，其他请求不会超放", async () => {
            const outcomes = await Promise.all(
                Array.from({ length: 10 }, (_, i) =>
                    call("concurrency", {
                        visitorId: i.toString(16).repeat(64),
                    })
                )
            );
            assert.equal(outcomes.filter((x) => x.allowed).length, 1);
        });
        await t.test("每日请求上限和保守令牌预算均为硬上限", async () => {
            assert.equal(
                (await call("daily", { dailyRequestLimit: 1 })).allowed,
                true
            );
            assert.equal(
                (
                    await call("daily", {
                        dailyRequestLimit: 1,
                        visitorId: "b".repeat(64),
                    })
                ).allowed,
                false
            );
            assert.equal(
                (await call("tokens", { reservedTokens: 150001 })).allowed,
                false
            );
        });
    } finally {
        await mf.dispose();
    }
});
