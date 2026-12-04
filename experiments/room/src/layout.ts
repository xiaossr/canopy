import { LOCATIONS, itemIds, type State, type ItemId } from "./room";

export type Point = { x: number; y: number };

export function itemPosition(state: State, id: ItemId): Point {
    const location = state[id];
    const anchor = LOCATIONS[location];
    const peers = itemIds.filter((other) => state[other] === location);
    const index = peers.indexOf(id);
    let x: number = anchor.x;
    let y: number = anchor.y;
    if (location === "desk") {
        x += index * 52 - 26;
        y += index * 3;
    } else if (location === "shelf") {
        x += (index % 4) * 27;
        y -= 3;
    } else if (location === "bin") {
        x = 678 + (index % 3) * 10;
        y = 409 + Math.floor(index / 3) * 8;
    } else if (peers.length > 1) {
        x += ((index % 3) - 1) * 29;
        y += Math.floor(index / 3) * 27;
    }
    return { x, y };
}
