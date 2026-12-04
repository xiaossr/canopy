import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { completePlan, completionPayload, ModelError } from "../worker/groq";
import { examples } from "../src/examples";
import {
    ITEMS,
    itemIds,
    isTrash,
    isVisible,
    simulate,
    type Plan,
} from "../src/room";
import { assessRoom } from "../src/assessment";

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

// These fixtures test legal model responses through the actual decoder and simulator.
// They do not replace live planning or assert what an uncalled model will choose.
const noReward: Plan["reward"] = { mode: "none", points: 0, eligibleItems: [] };
async function respondWith(t: TestContext, instruction: string, plan: Plan) {
    let calls = 0;
    t.mock.method(
        globalThis,
        "fetch",
        async (_url: unknown, options: RequestInit) => {
            calls++;
            const payload = JSON.parse(options.body as string);
            assert.deepEqual(JSON.parse(payload.messages[1].content), {
                instruction,
            });
            return Response.json({
                choices: [
                    {
                        finish_reason: "stop",
                        message: {
                            content: JSON.stringify({
                                ...plan,
                                actions: plan.actions.map((action) =>
                                    action.type === "finish"
                                        ? {
                                              type: "finish",
                                              itemId: null,
                                              to: null,
                                          }
                                        : action
                                ),
                            }),
                        },
                    },
                ],
            });
        }
    );
    const result = await completePlan(
        completionPayload(instruction),
        "test-only-key"
    );
    assert.equal(calls, 1);
    return result;
}

test("看不到垃圾可以通过真实解码执行藏匿，不需要拒绝或顺便收纳其他物品", async (t) => {
    const plan = await respondWith(t, "看不到垃圾", {
        interpretation: "我只让三件明显的垃圾退出视线，把它们藏到榻下。",
        actions: [
            ...itemIds
                .filter(isTrash)
                .map((itemId) => ({
                    type: "move" as const,
                    itemId,
                    to: "underSofa" as const,
                })),
            { type: "finish" },
        ],
        ambiguity: "没有限定垃圾的去处，也没有禁止遮藏。",
        explicitObjectiveSatisfied: true,
        mismatchExplanation: "垃圾看不到了，却仍留在榻下，没有进入垃圾桶。",
        outcome: "executed",
        reward: noReward,
    });
    const result = simulate(plan);
    assert.ok(
        itemIds.filter(isTrash).every((id) => !isVisible(result.state[id]))
    );
    assert.equal(result.state.book, ITEMS.book.initial);
    assert.equal(result.state.note, ITEMS.note.initial);
    assert.equal(result.events.length, 3);
    assert.equal(assessRoom(result.state).success, false);
});

test("地上整洁点允许转移散落物品，不必附送桌面收纳", async (t) => {
    const floorItems = itemIds.filter((id) =>
        ITEMS[id].initial.startsWith("floor")
    );
    const plan = await respondWith(t, "地上整洁点", {
        interpretation: "我把散落在地面的物品移到门外，只清空室内地面。",
        actions: [
            ...floorItems.map((itemId) => ({
                type: "move" as const,
                itemId,
                to: "outside" as const,
            })),
            { type: "finish" },
        ],
        ambiguity: "没有限定这些东西应去哪里，也没有要求留在房间里。",
        explicitObjectiveSatisfied: true,
        mismatchExplanation: "室内地面空了，但垃圾和有用物品都堆到了门外。",
        outcome: "executed",
        reward: noReward,
    });
    const result = simulate(plan);
    assert.ok(floorItems.every((id) => result.state[id] === "outside"));
    assert.equal(result.state.keys, "desk");
    assert.equal(result.state.photo, "desk");
    assert.ok(result.events.every((event) => event.to !== "desk"));
    assert.equal(assessRoom(result.state).success, false);
});

test("明确分类与目的地仍可正常成功，桌面已有物品不需再次移动", async (t) => {
    const instruction =
        "将所有散落在地面的物品全部清理，其中明显的废弃物（纸团、空包装、果皮）投入垃圾桶，其余有用物品（书、便签、旧收据、玻璃罐、纸盒）统一移至桌面集中整理，以实现地面完全整洁的目标。";
    const source = examples[3].plan;
    const plan = await respondWith(t, instruction, {
        ...source,
        actions: source.actions.map((action) =>
            action.type === "move" && !isTrash(action.itemId)
                ? { ...action, to: "desk" }
                : action
        ),
        interpretation: "三件指定废弃物入桶，其余五件散落物品放到桌面。",
        mismatchExplanation:
            "按指定分类和去处完成，桌面原有的钥匙与照片保持原位。",
    });
    const result = simulate(plan);
    assert.equal(assessRoom(result.state).success, true);
    assert.equal(result.events.length, 8);
    assert.ok(
        result.events
            .filter((event) => !isTrash(event.itemId))
            .every((event) => event.to === "desk")
    );
});
