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
    let visitorCookie = "";
    const send = (
        body: unknown,
        origin = "https://example.test",
        cookie = visitorCookie
    ) =>
        mf.dispatchFetch("https://example.test/api/room/attempt", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Origin: origin,
                Cookie: cookie,
                "CF-Connecting-IP": "192.0.2.1",
            },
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
                const setCookie = response.headers.get("Set-Cookie")!;
                assert.match(setCookie, /HttpOnly; Secure; SameSite=Strict/);
                visitorCookie = setCookie.split(";")[0];
                const data = (await response.json()) as {
                    plan: { actions: unknown[] };
                };
                assert.equal(data.plan.actions.length, 9);
                assert.equal(upstreamCalls, 1);
                const blocked = await send({ instruction: "再整理一次" });
                assert.equal(blocked.status, 429);
                const remaining = Number(blocked.headers.get("Retry-After"));
                assert.ok(remaining > 0 && remaining <= 15);
                assert.match(await blocked.text(), /请等待\d+秒/);
                assert.equal(upstreamCalls, 1);
            }
        );
        await t.test("同一网络的不同浏览器互不占用冷却", async () => {
            const other = await send(
                { instruction: "收拾房间" },
                "https://example.test",
                ""
            );
            assert.equal(other.status, 200);
            const otherCookie = other.headers.get("Set-Cookie")!.split(";")[0];
            assert.notEqual(otherCookie, visitorCookie);
            assert.equal(
                (
                    await send(
                        { instruction: "收拾房间" },
                        "https://example.test",
                        otherCookie
                    )
                ).status,
                429
            );
            assert.equal((await send({ instruction: "收拾房间" })).status, 429);
        });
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
                            retryAfter?: number;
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
        await t.test("同一访客并发请求只有一条通过", async () => {
            const outcomes = await Promise.all(
                Array.from({ length: 10 }, () => call("concurrency", {}))
            );
            assert.equal(outcomes.filter((x) => x.allowed).length, 1);
        });
        await t.test("不同访客可同时提交，全站每日上限仍不能超放", async () => {
            const independent = await Promise.all(
                Array.from({ length: 10 }, (_, i) =>
                    call("independent", {
                        visitorId: i.toString(16).repeat(64),
                    })
                )
            );
            assert.equal(independent.filter((x) => x.allowed).length, 10);
            const capped = await Promise.all(
                Array.from({ length: 10 }, (_, i) =>
                    call("capped", {
                        visitorId: i.toString(16).repeat(64),
                        dailyRequestLimit: 2,
                    })
                )
            );
            assert.equal(capped.filter((x) => x.allowed).length, 2);
        });
        await t.test("十五秒后恢复；被拒绝的重试不延长冷却", async () => {
            assert.equal((await call("expiry", {})).allowed, true);
            await new Promise((resolve) => setTimeout(resolve, 1000));
            const blocked = await call("expiry", {});
            assert.equal(blocked.allowed, false);
            assert.ok(blocked.retryAfter! > 0 && blocked.retryAfter! <= 14);
            await new Promise((resolve) => setTimeout(resolve, 14100));
            assert.equal((await call("expiry", {})).allowed, true);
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
