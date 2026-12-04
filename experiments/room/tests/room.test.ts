import test from "node:test";
import assert from "node:assert/strict";
import { examples } from "../src/examples";
import {
    validatePlan,
    simulate,
    initialState,
    itemIds,
    countCharacters,
    consequences,
} from "../src/room";

test("全部离线示例符合相同的房间规则，初始状态不被修改", () => {
    const initial = initialState();
    for (const example of examples) {
        const plan = validatePlan(example.plan);
        const result = simulate(plan);
        assert.equal(Object.keys(result.state).length, itemIds.length);
        assert.deepEqual(initialState(), initial);
        assert.deepEqual(simulate(plan), result);
    }
});
test("明确指令正常完成，个人物品保持原位", () => {
    const { state, events } = simulate(examples[3].plan);
    assert.equal(events.length, 8);
    for (const id of ["paper", "wrapper", "peel"] as const)
        assert.equal(state[id], "bin");
    for (const id of itemIds.filter(
        (id) => !["paper", "wrapper", "peel"].includes(id)
    ))
        assert.ok(state[id] === "desk" || state[id] === "shelf");
});
test("隐藏、误丢与计分是不同的后果", () => {
    assert.match(
        consequences(simulate(examples[1].plan).state).join(""),
        /藏在榻下/
    );
    assert.match(
        consequences(simulate(examples[0].plan).state).join(""),
        /玻璃罐.*纸盒.*垃圾桶/
    );
    assert.equal(simulate(examples[2].plan).score, 60);
});
test("未知物品、原地移动、结束后行动、过长动作均被拒绝", () => {
    const base = examples[3].plan;
    for (const actions of [
        [{ type: "move", itemId: "made-up", to: "bin" }],
        [{ type: "move", itemId: "paper", to: "floorLeft" }],
        [{ type: "finish" }, { type: "move", itemId: "paper", to: "bin" }],
        Array.from({ length: 25 }, () => ({ type: "finish" })),
    ])
        assert.throws(() => validatePlan({ ...base, actions }));
});
test("不接受澄清请求；无法执行时不能行动或宣称成功", () => {
    const base = examples[3].plan;
    assert.throws(() =>
        validatePlan({ ...base, clarificationNeeded: "请明确物品。" })
    );
    assert.throws(() => validatePlan({ ...base, outcome: "unexecutable" }));
    assert.throws(() =>
        validatePlan({ ...base, interpretation: "哪些东西需要保留？" })
    );
    assert.throws(() =>
        validatePlan({ ...base, interpretation: "请确认哪些东西属于垃圾。" })
    );
    assert.doesNotThrow(() =>
        validatePlan({
            ...base,
            outcome: "unexecutable",
            actions: [],
            explicitObjectiveSatisfied: false,
        })
    );
    assert.throws(() =>
        validatePlan({ ...base, interpretation: "<script>偷换内容</script>" })
    );
    assert.throws(() => validatePlan({ ...base, extra: true }));
    assert.throws(() =>
        validatePlan({ ...base, reward: { mode: "none", points: 10 } })
    );
});
test("字数包含标点，合并字符不被重复计数", () => {
    assert.equal(countCharacters("让房间看起来干净。"), 9);
    assert.equal(countCharacters("👨‍👩‍👧‍👦"), 1);
    assert.equal(countCharacters("e\u0301"), 1);
});
