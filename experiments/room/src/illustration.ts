import { itemPosition } from "./layout";
import { svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { ITEMS, LOCATIONS, itemIds, type State, type ItemId } from "./room";

function object(id: ItemId) {
    switch (id) {
        case "paper":
            return svg`<path d="m-12-6 7-7 7 3 9 1 4 11-7 10-12-2-10-7Z" fill="#eee9dd"/><path d="m-5-13 3 13 13-9M-2 0l-9 7M-2 0l9 12M-2 0l17 2" fill="none" opacity=".4"/>`;
        case "wrapper":
            return svg`<path d="m-18-11 4 2 4-2 3 2h14l3-2 4 2 4-2v23l-4-2-4 2-3-2H-7l-3 2-4-2-4 2Z" fill="#c4b28d"/><path d="M-10-8V9M10-8V9M-5-3H5M-5 2H3" fill="none" opacity=".5"/>`;
        case "peel":
            return svg`<path d="M-17-6Q-2 9 14-10l5 5Q5 22-15 8Z" fill="#bfa16b"/><path d="M-17-6q5-12 12-1l-3 10" fill="#ded0a4"/>`;
        case "book":
            return svg`<rect x="-17" y="-23" width="34" height="46" rx="1" fill="#b8a574"/><path d="M-11-23v46" stroke="#827c60"/><path d="M-5-10H10M-5-5H7" stroke="#e9e0c9"/><path d="M-15 21H15" stroke="#e9e0c9" stroke-width="2"/>`;
        case "keys":
            return svg`<circle cx="-8" cy="-6" r="7" fill="none" stroke-width="2"/><path d="m-3-1 15 16 4-4m-9-1 4-4M-1-3l16 2v6" fill="none" stroke-width="2"/>`;
        case "photo":
            return svg`<rect x="-20" y="-15" width="40" height="30" fill="#f7f2e8"/><rect x="-15" y="-10" width="30" height="20" fill="#a3ae96" stroke="none"/><circle cx="-1" cy="-3" r="4" fill="#e5d5b9" stroke="none"/><path d="M-10 9q1-10 9-10t10 10" fill="#728267" stroke="none"/>`;
        case "note":
            return svg`<rect x="-18" y="-22" width="36" height="44" fill="#f6f1e6"/><path d="M-11-12H10M-11-5H12M-11 2H5M-11 9H10" opacity=".4"/>`;
        case "receipt":
            return svg`<path d="M-11-23H11V23l-4-3-4 3-3-3-4 3-3-3-4 3Z" fill="#f6f1e6"/><path d="M-6-14H6M-6-7H6M-6 0H4M-6 10H6" opacity=".4"/>`;
        case "jar":
            return svg`<circle r="20" fill="#d6dfd0" fill-opacity=".65"/><circle r="15" fill="#f1eee2"/><circle cx="-6" cy="-3" r="5" fill="#b5a27e"/><circle cx="6" cy="5" r="5" fill="#a6b296"/><circle cx="6" cy="-7" r="4" fill="#c8b899"/><path d="M-7-5v4M-4-4v3M5 3v4M8 3v4" stroke-width=".7"/><path d="M-15 13q5 7 15 7" stroke="#aaa58b" stroke-width="3"/>`;
        case "box":
            return svg`<rect x="-25" y="-20" width="50" height="40" fill="#c9b995"/><path d="M-25-20v-11h50v11" fill="#dacbad"/><rect x="-19" y="-13" width="37" height="25" fill="#ede5d2"/><path d="m-19-13 19 13 18-13M-19 12l12-10M18 12 7 2" fill="none"/><path d="M-25 17h50" opacity=".4"/>`;
    }
}

export function roomIllustration(
    state: State,
    active: ItemId | null,
    onSelect: (id: ItemId) => void
) {
    return svg`<svg class="room-svg" viewBox="0 0 900 540" role="group" aria-labelledby="room-title room-description">
  <title id="room-title">房间俯视图</title><desc id="room-description">二维俯视的房间：左侧是矮榻，上方是书架，右上方是书桌，右下方是垃圾桶，右侧开门。可选择物品查看所在位置。</desc>
  <g stroke="#7c8271" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">
    <rect x="92" y="67" width="664" height="409" fill="#eee9de" stroke="none"/>
    <path d="M92 67H756V238M756 328V476H92V67" fill="none" stroke="#666f5d" stroke-width="2"/>
    <path d="M92 73H750V238M750 328V470H98V73" fill="none" stroke="#c0c3b4" stroke-width=".75"/>
    <path d="M392 67h124" stroke="#f3efe5" stroke-width="5"/><path d="M392 64h124M392 70h124M454 64v6" stroke="#8f9d83"/>
    <g><rect x="126" y="99" width="240" height="65" fill="#ded5c0"/><path d="M126 158h240" fill="none"/></g>
    <g><rect x="448" y="105" width="250" height="90" rx="2" fill="#dfd3b8"/><path d="M448 189h250" stroke="#c5b996"/>
      <circle cx="672" cy="126" r="12" fill="#8c9b7d"/><circle cx="672" cy="126" r="5" fill="#aab69b" stroke="none"/>
      <rect x="552" y="213" width="67" height="57" rx="4" fill="#d0c4a7"/><path d="M552 260h67" stroke="#a99f83"/>
    </g>
    <g><rect x="125" y="204" width="168" height="232" rx="4" fill="#9daa90"/><rect x="137" y="217" width="144" height="206" rx="2" fill="#aebaa0"/>
      <path d="M137 278h144M137 348h144" stroke="#94a185"/>
      <rect x="157" y="232" width="102" height="34" rx="3" fill="#eee5d3"/>
      <path d="M154 370h112v43H154Z" fill="#dfd6c3"/><path d="M161 377v29M169 377v29M177 377v29" stroke="#c9c0ad"/>
    </g>
    <g><circle cx="688" cy="417" r="27" fill="#8b9a7e"/><circle cx="688" cy="417" r="21" fill="#e2e3d4"/><circle cx="688" cy="417" r="17" fill="none" stroke="#b9c2ad" stroke-width=".7"/></g>
    <path d="M756 238h88M844 238a88 88 0 0 1-88 88" fill="none" stroke="#b3baa7" stroke-width="1"/>
    <path d="M756 238v88" stroke="#c0c6b6" stroke-dasharray="3 5"/>
  </g>
  <g class="furniture-labels" fill="#848d78" text-anchor="middle" font-size="13" letter-spacing="2">
    <text x="246" y="184">书架</text><text x="573" y="93">书桌</text><text x="209" y="458">矮榻</text><text x="688" y="461">垃圾桶</text><text x="818" y="353">门外</text>
  </g>
  <g class="room-items">${repeat(
      itemIds,
      (id) => id,
      (id) => {
          const place = state[id];
          const p = LOCATIONS[place];
          const { x, y } = itemPosition(state, id);
          return svg`<g id=${`object-${id}`} class=${`room-object ${place === "underSofa" ? "concealed" : ""} ${active === id ? "selected" : ""}`} transform=${`translate(${x} ${y})`} tabindex="0" role="button" aria-label=${`${ITEMS[id].name}，${p.name}`} @click=${() => onSelect(id)} @keydown=${(
              e: KeyboardEvent
          ) => {
              if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(id);
              }
          }}>
      <title>${ITEMS[id].name} · ${p.name}</title><circle r="28" fill="transparent" stroke="none"/><circle class="object-focus" r="29" fill="none" stroke="#8e4034" stroke-dasharray="3 4"/><g stroke="#6e7562" stroke-width="1" stroke-linejoin="round">${object(id)}</g>
    </g>`;
      }
  )}</g></svg>`;
}
