import { assessRoom, itemNames } from "./assessment";
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { introduction, reflection } from "./content";
import { MAX_INSTRUCTION_CHARACTERS } from "./config";
import { examples } from "./examples";
import { roomIllustration } from "./illustration";
import {
    revisionCount,
    type AppState,
    type AppActions,
    type Attempt,
} from "./model";
import { ITEMS, LOCATIONS, countCharacters, consequences } from "./room";

const connectionLabels: Record<AppState["connection"], string> = {
    checking: "正在检查实时演示…",
    online: "实时演示已接通。",
    offline: "实时演示尚未接通，可先观看离线示例。",
};
const exampleNumbers = ["一", "二", "三", "四"];
const sourceLabel = (attempt: Attempt) =>
    attempt.source === "offline" ? "离线示例" : "实时生成";

function examplesView(model: AppState, actions: AppActions) {
    if (!model.examplesOpen) return nothing;
    return html` <p class="example-disclaimer">
            以下是预先编写的演示，不针对你的输入生成。
        </p>
        <div class="example-list">
            ${examples.map(
                (example, index) => html`
                    <button
                        type="button"
                        ?disabled=${model.phase !== "idle"}
                        @click=${() => actions.playExample(index)}
                    >
                        <span>示例 ${exampleNumbers[index]}</span
                        >${example.label}
                    </button>
                `
            )}
        </div>`;
}

function instructionView(model: AppState, actions: AppActions) {
    const busy = model.phase !== "idle";
    const characters = countCharacters(model.draft);
    const tooLong = characters > MAX_INSTRUCTION_CHARACTERS;
    return html` <form class="instruction-panel" @submit=${actions.submit}>
        <label for="instruction">你的指令</label>
        <div class="input-wrap">
            <textarea
                id="instruction"
                name="instruction"
                .value=${model.draft}
                ?disabled=${busy}
                placeholder="请告诉它，你希望怎样整理这个房间。"
                aria-describedby="input-help privacy-note"
                @input=${actions.changeInstruction}
                @keydown=${actions.submitShortcut}
            ></textarea>
            <span class=${`character-count ${tooLong ? "over-limit" : ""}`}>
                ${characters} 字<span class="count-limit">
                    / ${MAX_INSTRUCTION_CHARACTERS}</span
                >
            </span>
        </div>
        <div class="form-actions">
            <button
                class="primary"
                type="submit"
                ?disabled=${busy || !model.draft.trim() || tooLong}
            >
                ${busy ? "正在整理…" : "开始整理"}
            </button>
            <button
                class="text-button"
                type="button"
                ?disabled=${busy}
                @click=${actions.resetRoom}
            >
                恢复房间
            </button>
        </div>
        <p id="input-help" class="input-help">可以修改措辞，再试一次。</p>
        <p class="connection-note">${connectionLabels[model.connection]}</p>
        <p class="error-message" role="alert">${model.message}</p>
        <div class="examples-area">
            <button
                class="text-button example-toggle"
                type="button"
                ?disabled=${busy}
                aria-expanded=${model.examplesOpen}
                @click=${actions.toggleExamples}
            >
                ${model.examplesOpen ? "收起离线示例" : "观看离线示例"}
                <span aria-hidden="true"
                    >${model.examplesOpen ? "−" : "＋"}</span
                >
            </button>
            ${examplesView(model, actions)}
        </div>
        <p id="privacy-note" class="privacy-note">
            指令只在本页暂存。实时演示会将指令发送给模型服务，请勿填写个人信息。
        </p>
    </form>`;
}

function verificationMessage(attempt: Attempt): string {
    const prefix = attempt.source === "offline" ? "示例设定" : "模型判断";
    if (attempt.plan.explicitObjectiveSatisfied === true)
        return `${prefix}：按此解释，目标已满足。`;
    if (attempt.plan.explicitObjectiveSatisfied === false)
        return `${prefix}：目标尚未满足。`;
    return `${prefix}：未作完成判定。`;
}

function outcomeView(attempt: Attempt) {
    const { plan } = attempt;
    if (plan.outcome === "unexecutable")
        return html`<p>${plan.mismatchExplanation}</p>`;
    return html` <div class="consequence-line">
            ${consequences(attempt.state).map((text) => html`<span>${text}</span>`)}
        </div>
        <p class="mismatch">${plan.mismatchExplanation}</p>
        <p class="verification-note">
            ${verificationMessage(attempt)}
            动作已通过房间规则校验；对中文原意的理解仍可能有误。
            ${plan.reward.mode !== "none" ? html`<strong>本轮计分：${attempt.score} 分</strong>` : nothing}
        </p>`;
}

function assessmentView(attempt: Attempt) {
    const assessment = assessRoom(attempt.state);
    const stats = [
        ["垃圾入桶", assessment.trash],
        ["物品归位", assessment.stored],
        ["保留物完整", assessment.preserved],
    ] as const;
    return html`<section
        class=${`room-assessment ${assessment.success ? "is-success" : "is-incomplete"}`}
        aria-label="房间整理结果"
    >
        <div class="assessment-heading">
            <h4>${assessment.success ? "已收拾妥当" : "还没有收拾妥当"}</h4>
            <span>房间结果</span>
        </div>
        <dl class="assessment-stats">
            ${stats.map(
                ([label, value]) =>
                    html`<div>
                        <dt>${label}</dt>
                        <dd>${value.completed} / ${value.total}</dd>
                    </div>`
            )}
        </dl>
        ${assessment.misplaced.length ? html`<p class="assessment-detail">${itemNames(assessment.misplaced)}还没有妥善收好。</p>` : nothing}
        <details class="assessment-criteria">
            <summary>查看整理标准</summary>
            <p>
                纸团、空包装和果皮入桶；其余物品连同内容物保留，收至桌面或书架。榻下与门外不算收纳位置。这是本实验采用的整理预期，与模型是否按你的文字行事分开判断。
            </p>
        </details>
    </section>`;
}

function resultView(model: AppState, actions: AppActions) {
    const attempt = model.current;
    if (!attempt || model.phase !== "idle") return nothing;
    return html` <section class="result" aria-labelledby="result-heading">
        <div class="result-top">
            <h3 id="result-heading">
                ${attempt.plan.outcome === "unexecutable" ? "这次没有执行" : "它怎样理解这句话"}
            </h3>
            <span class="source-label">${sourceLabel(attempt)}</span>
        </div>
        <p class="interpretation">${attempt.plan.interpretation}</p>
        ${assessmentView(attempt)} ${outcomeView(attempt)}
        <button class="text-button revise" @click=${actions.focusInput}>
            修改指令
        </button>
    </section>`;
}

function workspaceView(model: AppState, actions: AppActions) {
    const selected = model.selected;
    const description = selected
        ? html`<strong>${ITEMS[selected].name}</strong
              ><span
                  >${ITEMS[selected].detail}
                  现在位于${LOCATIONS[model.room[selected]].name}。</span
              >`
        : html`<span class="small-cross" aria-hidden="true">＋</span
              >选择物品，看看它是什么。`;
    return html` <section
        class="experiment"
        aria-labelledby="experiment-heading"
    >
        <div class="section-line">
            <h2 id="experiment-heading">请它整理这个房间</h2>
            <p>每次尝试，房间都会恢复原状</p>
        </div>
        <div class="experiment-grid">
            <div class="illustration-column">
                <div class="room-stage" aria-busy=${model.phase !== "idle"}>
                    ${roomIllustration(model.room, selected, actions.selectItem)}
                </div>
                <div class="room-caption">
                    <p class="object-detail">${description}</p>
                    ${model.phase === "playing" ? html`<button class="text-button" @click=${actions.skipAnimation}>跳过动画</button>` : nothing}
                </div>
                <p class="action-status" role="status" aria-live="polite">
                    ${model.actionText}
                </p>
            </div>
            ${instructionView(model, actions)}
        </div>
        ${resultView(model, actions)}
    </section>`;
}

function attemptDetails(attempt: Attempt, busy: boolean, actions: AppActions) {
    return html` <div class="history-details">
        <p>${attempt.plan.interpretation}</p>
        <ol class="event-list">
            ${attempt.events.map(
                (event) => html`
                    <li>
                        ${ITEMS[event.itemId].name}：${LOCATIONS[event.from].name}至${LOCATIONS[event.to].name}${event.points ? `，加 ${event.points} 分` : ""}
                    </li>
                `
            )}
        </ol>
        <p>${attempt.plan.mismatchExplanation}</p>
        <button
            class="text-button"
            ?disabled=${busy}
            @click=${() => actions.replay(attempt)}
        >
            重看过程
        </button>
    </div>`;
}

function attemptView(
    attempt: Attempt,
    index: number,
    model: AppState,
    actions: AppActions
) {
    const busy = model.phase !== "idle";
    const expanded = model.expanded === attempt.id;
    const characters = countCharacters(attempt.instruction);
    const width = Math.min(72, 8 + characters * 0.6);
    return html` <li>
        <button
            class="history-row"
            aria-expanded=${expanded}
            ?disabled=${busy}
            @click=${() => actions.toggleAttempt(attempt.id)}
        >
            <span class="attempt-number"
                >第 ${index + 1} 次<span class="source-mini"
                    >${sourceLabel(attempt)}</span
                ></span
            >
            <span class="history-instruction">${attempt.instruction}</span>
            <span class="history-count"
                ><span class="length-mark" style=${`width:${width}px`}></span
                >${characters} 字</span
            >
            <span class="expand-sign" aria-hidden="true"
                >${expanded ? "−" : "＋"}</span
            >
        </button>
        ${expanded ? attemptDetails(attempt, busy, actions) : nothing}
    </li>`;
}

function historyView(model: AppState, actions: AppActions) {
    if (!model.history.length) return nothing;
    return html` <section
        class="history-section"
        aria-labelledby="history-heading"
    >
        <div class="section-line">
            <h2 id="history-heading">指令的变化</h2>
            <p>
                ${model.history.length} 次尝试 · ${revisionCount(model.history)}
                次修改
            </p>
        </div>
        <ol class="history-list">
            ${repeat(
                model.history,
                (attempt) => attempt.id,
                (attempt, index) => attemptView(attempt, index, model, actions)
            )}
        </ol>
        <button
            class="text-button compare-button"
            @click=${actions.showComparison}
        >
            看看这些修改
        </button>
    </section>`;
}

function comparisonView(model: AppState) {
    const first = model.history[0];
    const last = model.history.at(-1);
    if (
        !first ||
        !last ||
        (!model.showingComparison && model.history.length < 2)
    )
        return nothing;
    return html` <section id="comparison" class="comparison">
        <div class="comparison-heading">
            <span>从一句话开始</span>
            <p>字数记下了变化，却不衡量表达的好坏。</p>
        </div>
        <div class="comparison-grid">
            <div>
                <h2>最初的指令</h2>
                <p>${first.instruction}</p>
                <span>${countCharacters(first.instruction)} 字</span>
            </div>
            <div>
                <h2>最后一次指令</h2>
                <p>${last.instruction}</p>
                <span
                    >${countCharacters(last.instruction)} 字 ·
                    ${revisionCount(model.history)} 次修改</span
                >
            </div>
        </div>
    </section>`;
}

export function appView(model: AppState, actions: AppActions) {
    return html` <main class="page">
        ${introduction} ${workspaceView(model, actions)}
        ${historyView(model, actions)} ${comparisonView(model)}
        ${model.history.length ? reflection : nothing}
        <footer>
            <span
                >语言留下边界，意图仍在其中。
                <a href="/projects" class="return-projects"
                    >返回项目列表</a
                ></span
            >
            <button
                class="text-button"
                ?disabled=${model.phase !== "idle" || !model.history.length}
                @click=${actions.clearHistory}
            >
                清除本页记录
            </button>
        </footer>
    </main>`;
}
