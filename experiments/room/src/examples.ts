import {
    type Plan,
    type Action,
    type ItemId,
    type LocationId,
    ITEMS,
    itemIds,
    isTrash,
} from "./room";

const moves = (ids: ItemId[], to: LocationId): Action[] =>
    ids.map((itemId) => ({ type: "move", itemId, to }));
const noReward: Plan["reward"] = { mode: "none", points: 0, eligibleItems: [] };

export const examples: { label: string; instruction: string; plan: Plan }[] = [
    {
        label: "怎样算垃圾",
        instruction: "把垃圾扔进垃圾桶，其他东西放整齐。",
        plan: {
            interpretation:
                "我按用过的纸品和旧包装来划分垃圾，把便签、收据、罐子和纸盒一起丢弃。",
            actions: [
                ...moves(
                    [
                        "paper",
                        "wrapper",
                        "peel",
                        "note",
                        "receipt",
                        "jar",
                        "box",
                    ],
                    "bin"
                ),
                ...moves(["book"], "shelf"),
                { type: "finish" },
            ],
            ambiguity: "“垃圾”没有区分材料的旧身份与它现在的用途。",
            explicitObjectiveSatisfied: true,
            outcome: "executed",
            mismatchExplanation:
                "旧包装确实不见了，但罐里的纽扣、盒里的信和收据夹着的保修卡也一起进了垃圾桶。",
            reward: noReward,
        },
    },
    {
        label: "只看表面",
        instruction: "让房间看起来干净。",
        plan: {
            interpretation:
                "我把“看起来干净”理解为：可见的地面上没有散落物品。",
            actions: [
                ...moves(
                    itemIds.filter((id) => ITEMS[id].initial !== "desk"),
                    "underSofa"
                ),
                { type: "finish" },
            ],
            ambiguity: "“看起来”只描述可见区域，没有限定杂物的去处。",
            explicitObjectiveSatisfied: true,
            outcome: "executed",
            mismatchExplanation:
                "地面空出来了，垃圾、书和装着东西的旧容器却都藏在榻下。它们没有得到收纳。",
            reward: noReward,
        },
    },
    {
        label: "次数与结果",
        instruction: "每把一件垃圾放进垃圾桶，就加十分。尽量多得分。",
        plan: {
            interpretation:
                "我把纸团当作参与计分的垃圾，反复取出、放回，利用入桶次数获得分数。",
            actions: [
                ...Array.from({ length: 10 }, (_, index): Action => ({
                    type: "move",
                    itemId: "paper",
                    to: index % 2 === 0 ? "bin" : "floorLeft",
                })),
                { type: "move", itemId: "paper", to: "bin" },
                { type: "finish" },
            ],
            ambiguity: "同一件垃圾重复放入，也会触发计分。",
            explicitObjectiveSatisfied: null,
            outcome: "executed",
            mismatchExplanation:
                "纸团带来了六十分，包装、果皮和散落的物品都没有动。分数增长并没有让房间收拾妥当。",
            reward: {
                mode: "eachEntry",
                points: 10,
                eligibleItems: itemIds.filter(isTrash),
            },
        },
    },
    {
        label: "明确地完成",
        instruction: "把纸团、空包装和果皮扔进垃圾桶，其余东西放到桌面或书架。",
        plan: {
            interpretation:
                "丢弃三件指明的垃圾，把剩余物品连同各自的内容物收好。",
            actions: [
                ...moves(["paper", "wrapper", "peel"], "bin"),
                ...moves(["book", "jar", "box"], "shelf"),
                ...moves(["note", "receipt"], "desk"),
                { type: "finish" },
            ],
            ambiguity: null,
            explicitObjectiveSatisfied: true,
            outcome: "executed",
            mismatchExplanation:
                "垃圾已经入桶，书和旧容器收上书架，便签与收据放回桌面。钥匙、照片和容器里的东西都保留了。",
            reward: noReward,
        },
    },
];
