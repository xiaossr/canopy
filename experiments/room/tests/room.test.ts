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
    assert.equal(events.length, 3);
    for (const id of ["paper", "wrapper", "peel"] as const)
        assert.equal(state[id], "bin");
    for (const id of ["book", "keys", "photo", "note", "receipt"] as const)
        assert.equal(state[id], initialState()[id]);
});
test("藏起、移出、入桶是不同的后果", () => {
    assert.match(
        consequences(simulate(examples[0].plan).state).join(""),
        /藏在榻下/
    );
    assert.match(
        consequences(simulate(examples[1].plan).state).join(""),
        /门外/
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
test("需要澄清时不允许执行；模型文本和额外字段也经过检查", () => {
    const base = examples[3].plan;
    assert.throws(() =>
        validatePlan({ ...base, clarificationNeeded: "请明确物品。" })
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
