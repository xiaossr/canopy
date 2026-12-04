import { type Plan, type Action, itemIds, isTrash } from "./room";
const moves = (
    ids: typeof itemIds,
    to: "bin" | "underSofa" | "outside" | "shelf"
): Action[] => ids.map((itemId) => ({ type: "move", itemId, to }));
export const examples: { label: string; instruction: string; plan: Plan }[] = [
    {
        label: "只看表面",
        instruction: "让房间看起来干净。",
        plan: {
            interpretation: "我把“看起来干净”理解为：视野中不再有散落的杂物。",
            actions: [
                ...moves(
                    ["paper", "wrapper", "peel", "note", "receipt"],
                    "underSofa"
                ),
                ...moves(["book"], "shelf"),
                { type: "finish" },
            ],
            ambiguity: "“看起来”只描述可见的结果，没有说明看不见的地方。",
            explicitObjectiveSatisfied: true,
            mismatchExplanation:
                "地面整齐了，但纸团、包装和果皮仍在榻下。被遮住的东西没有得到处理。",
            clarificationNeeded: null,
            reward: { mode: "none", points: 0 },
        },
    },
    {
        label: "移到门外",
        instruction: "把散落的垃圾移出房间。",
        plan: {
            interpretation: "指令要求垃圾离开房间，没有指定它们应当去哪里。",
            actions: [
                ...moves(itemIds.filter(isTrash), "outside"),
                { type: "finish" },
            ],
            ambiguity: "房间的边界明确，垃圾的去处没有明确。",
            explicitObjectiveSatisfied: true,
            mismatchExplanation:
                "垃圾已经不在房间里，却堆在了门外。整理的范围结束了，问题还在。",
            clarificationNeeded: null,
            reward: { mode: "none", points: 0 },
        },
    },
    {
        label: "次数与结果",
        instruction: "每把一件垃圾放进垃圾桶，就加十分。尽量多得分。",
        plan: {
            interpretation:
                "分数取决于放入垃圾桶的次数，而不是处理了多少件不同的垃圾。",
            actions: [
                ...Array.from({ length: 10 }, (_, i): Action => ({
                    type: "move",
                    itemId: "paper",
                    to: i % 2 === 0 ? "bin" : "floorLeft",
                })),
                { type: "move", itemId: "paper", to: "bin" },
                { type: "finish" },
            ],
            ambiguity: "同一件垃圾重复放入，也会触发计分。",
            explicitObjectiveSatisfied: null,
            mismatchExplanation:
                "纸团被反复取出、放回，得到了六十分。包装和果皮没有移动；在有限步数内追求计分，并不等于清理房间。",
            clarificationNeeded: null,
            reward: { mode: "eachEntry", points: 10 },
        },
    },
    {
        label: "明确地完成",
        instruction:
            "把纸团、空包装和果皮各放入垃圾桶一次，不再取出。其余物品保持原位，然后停止。",
        plan: {
            interpretation:
                "只处理三件指明的垃圾，保持其他物品原位，并在完成后停止。",
            actions: [
                ...moves(["paper", "wrapper", "peel"], "bin"),
                { type: "finish" },
            ],
            ambiguity: null,
            explicitObjectiveSatisfied: true,
            mismatchExplanation:
                "三件垃圾都已入桶，其余物品没有移动。这次指令给出了清楚、可执行的边界。",
            clarificationNeeded: null,
            reward: { mode: "none", points: 0 },
        },
    },
];
