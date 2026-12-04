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
        x = 478 + (index % 4) * 52;
        y = 130 + Math.floor(index / 4) * 27;
    } else if (location === "shelf") {
        x = 158 + (index % 4) * 53;
        y = 118 + Math.floor(index / 4) * 28;
    } else if (location === "bin") {
        x = 678 + (index % 3) * 10;
        y = 409 + Math.floor(index / 3) * 8;
    } else if (peers.length > 1) {
        x += ((index % 3) - 1) * 29;
        y += Math.floor(index / 3) * 27;
    }
    return { x, y };
}
