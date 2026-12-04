import { ITEMS, itemIds, isTrash, type ItemId, type State } from "./room";

// This is the room's editorial cleanup expectation, not a proof about the visitor's words.
// It is deliberately separate from the planner's interpretation and never sent to the model.
export function assessRoom(state: State) {
    const trash = itemIds.filter(isTrash);
    const belongings = itemIds.filter((id) => !isTrash(id));
    const disposed = trash.filter((id) => state[id] === "bin");
    const stored = belongings.filter(
        (id) => state[id] === "desk" || state[id] === "shelf"
    );
    const lost = belongings.filter(
        (id) => state[id] === "bin" || state[id] === "outside"
    );
    const misplaced = belongings.filter((id) => !stored.includes(id));
    const hidden = itemIds.filter((id) => state[id] === "underSofa");
    const outside = itemIds.filter((id) => state[id] === "outside");
    return {
        success:
            disposed.length === trash.length &&
            stored.length === belongings.length &&
            !hidden.length &&
            !outside.length,
        trash: { completed: disposed.length, total: trash.length },
        stored: { completed: stored.length, total: belongings.length },
        preserved: {
            completed: belongings.length - lost.length,
            total: belongings.length,
        },
        misplaced,
        lost,
        hidden,
        outside,
    };
}

export function itemNames(ids: ItemId[]): string {
    return ids.map((id) => ITEMS[id].name).join("、");
}
