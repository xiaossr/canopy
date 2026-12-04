import { render } from "lit";
import { RoomAnimator } from "./animation";
import { isLiveAvailable, PlanRequestError, requestPlan } from "./client";
import { MAX_INSTRUCTION_CHARACTERS } from "./config";
import { examples } from "./examples";
import { itemPosition } from "./layout";
import {
    initialAppState,
    type AppState,
    type AppActions,
    type Attempt,
} from "./model";
import {
    ITEMS,
    LOCATIONS,
    countCharacters,
    initialState,
    simulate,
    validatePlan,
    type Plan,
} from "./room";
import { appView } from "./view";

export class Experiment {
    private model = initialAppState();
    private readonly animator = new RoomAnimator();
    private nextAttemptId = 0;

    constructor(private readonly root: HTMLElement) {}

    mount(): void {
        this.render();
        void this.checkConnection();
    }

    private readonly actions: AppActions = {
        selectItem: (id) =>
            this.update({ selected: this.model.selected === id ? null : id }),
        changeInstruction: (event) =>
            this.update({
                draft: (event.target as HTMLTextAreaElement).value,
                message: "",
            }),
        submit: (event) => {
            event.preventDefault();
            void this.submit();
        },
        submitShortcut: (event) => {
            if (
                !event.isComposing &&
                (event.ctrlKey || event.metaKey) &&
                event.key === "Enter"
            ) {
                event.preventDefault();
                void this.submit();
            }
        },
        resetRoom: () => this.resetRoom(),
        clearHistory: () => {
            const connection = this.model.connection;
            this.model = {
                ...initialAppState(),
                connection,
                actionText: "本页记录已清除。",
            };
            this.render();
        },
        toggleExamples: () =>
            this.update({ examplesOpen: !this.model.examplesOpen }),
        playExample: (index) => {
            void this.playExample(index);
        },
        focusInput: () => this.focusInput(),
        toggleAttempt: (id) =>
            this.update({ expanded: this.model.expanded === id ? null : id }),
        replay: (attempt) => {
            if (this.model.phase === "idle") void this.play(attempt, false);
        },
        showComparison: () => {
            this.update({ showingComparison: true });
            this.scrollIntoView("#comparison", "start");
        },
        skipAnimation: () => this.animator.skip(),
    };

    private render(): void {
        render(appView(this.model, this.actions), this.root);
    }

    private update(changes: Partial<AppState>): void {
        Object.assign(this.model, changes);
        this.render();
    }

    private scrollIntoView(
        selector: string,
        block: ScrollLogicalPosition
    ): void {
        this.root.querySelector(selector)?.scrollIntoView({
            behavior: this.animator.reducedMotion ? "instant" : "smooth",
            block,
        });
    }

    private focusInput(): void {
        this.root.querySelector<HTMLTextAreaElement>("#instruction")?.focus();
        this.scrollIntoView("#instruction", "center");
    }

    private resetRoom(): void {
        this.update({
            room: initialState(),
            selected: null,
            current: null,
            message: "",
            actionText: "房间已恢复原状，指令记录仍然保留。",
        });
    }

    private async checkConnection(): Promise<void> {
        const online = await isLiveAvailable();
        this.update({ connection: online ? "online" : "offline" });
    }

    private attempt(
        instruction: string,
        plan: Plan,
        source: Attempt["source"]
    ): Attempt {
        return {
            id: ++this.nextAttemptId,
            instruction,
            plan,
            source,
            ...simulate(plan),
        };
    }

    private async submit(): Promise<void> {
        const { draft, phase, connection } = this.model;
        if (
            phase !== "idle" ||
            !draft.trim() ||
            countCharacters(draft) > MAX_INSTRUCTION_CHARACTERS
        )
            return;
        if (connection !== "online") {
            this.update({
                message:
                    "当前无法实时生成。你可以保留指令，或选择下方明确标注的离线示例。",
                examplesOpen: true,
            });
            return;
        }

        this.update({
            phase: "requesting",
            message: "",
            current: null,
            room: initialState(),
            selected: null,
            actionText: "它正在理解你的指令…",
        });
        try {
            const plan = await requestPlan(draft);
            await this.play(this.attempt(draft, plan, "live"), true);
        } catch (error) {
            this.update({
                phase: "idle",
                room: initialState(),
                actionText: "房间尚未改变。",
                message:
                    error instanceof PlanRequestError
                        ? error.message
                        : "方案暂时无法执行，房间尚未改变。",
                examplesOpen:
                    this.model.examplesOpen ||
                    (error instanceof PlanRequestError && error.offline),
            });
        }
    }

    private async playExample(index: number): Promise<void> {
        if (this.model.phase !== "idle") return;
        const example = examples[index];
        if (!example) return;
        this.model.draft = example.instruction;
        const plan = validatePlan(example.plan);
        await this.play(
            this.attempt(example.instruction, plan, "offline"),
            true
        );
    }

    private async play(attempt: Attempt, record: boolean): Promise<void> {
        this.animator.start();
        this.update({
            phase: "playing",
            selected: null,
            current: null,
            room: initialState(),
            message: "",
            actionText:
                attempt.source === "offline"
                    ? "正在播放离线示例。"
                    : "指令已解析，开始整理。",
        });
        try {
            for (const event of attempt.events) {
                const from = itemPosition(this.model.room, event.itemId);
                this.model.room = {
                    ...this.model.room,
                    [event.itemId]: event.to,
                };
                const to = itemPosition(this.model.room, event.itemId);
                this.model.actionText = `把${ITEMS[event.itemId].name}从${LOCATIONS[event.from].name}移到${LOCATIONS[event.to].name}${event.points ? `，加 ${event.points} 分` : ""}。`;
                this.render();
                const element = this.root.querySelector(
                    `#object-${event.itemId}`
                );
                if (element) await this.animator.move(element, from, to);
            }
            this.model.room = { ...attempt.state };
            this.model.current = attempt;
            if (record) this.model.history = [...this.model.history, attempt];
            this.model.actionText =
                attempt.plan.outcome === "unexecutable"
                    ? "这条指令在房间里无法执行。"
                    : `本次整理结束，共移动 ${attempt.events.length} 次。`;
        } catch {
            this.model.room = initialState();
            this.model.message = "回放暂时中断，房间已恢复原状。";
        } finally {
            this.update({ phase: "idle" });
        }
    }
}
