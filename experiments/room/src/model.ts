import {
    initialState,
    type State,
    type Plan,
    type ItemId,
    type Event as MoveEvent,
} from "./room";

export type Attempt = {
    id: number;
    instruction: string;
    plan: Plan;
    state: State;
    events: MoveEvent[];
    score: number;
    source: "live" | "offline";
};

export type AppState = {
    room: State;
    draft: string;
    phase: "idle" | "requesting" | "playing";
    connection: "checking" | "online" | "offline";
    message: string;
    actionText: string;
    selected: ItemId | null;
    current: Attempt | null;
    history: Attempt[];
    examplesOpen: boolean;
    expanded: number | null;
    showingComparison: boolean;
};

export function initialAppState(): AppState {
    return {
        room: initialState(),
        draft: "",
        phase: "idle",
        connection: "checking",
        message: "",
        actionText: "每件物品，都有自己的位置。",
        selected: null,
        current: null,
        history: [],
        examplesOpen: false,
        expanded: null,
        showingComparison: false,
    };
}

export function revisionCount(history: Attempt[]): number {
    return history.filter(
        (attempt, index) =>
            index > 0 && attempt.instruction !== history[index - 1].instruction
    ).length;
}

export type AppActions = {
    selectItem(id: ItemId): void;
    changeInstruction(event: Event): void;
    submit(event: Event): void;
    submitShortcut(event: KeyboardEvent): void;
    resetRoom(): void;
    clearHistory(): void;
    toggleExamples(): void;
    playExample(index: number): void;
    focusInput(): void;
    toggleAttempt(id: number): void;
    replay(attempt: Attempt): void;
    showComparison(): void;
    skipAnimation(): void;
};
