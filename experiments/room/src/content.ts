import { html } from "lit";

export const introduction = html`
    <header class="opening">
        <p class="eyebrow">关于语言与意图的一次小实验</p>
        <h1>书不尽言，<wbr />言不尽意。</h1>
        <p class="attribution">《周易·系辞上》</p>
        <p class="invitation">
            你知道怎样才算收拾好一个房间。<br />现在，试着把这件事告诉机器。
        </p>
    </header>
`;

export const reflection = html`
    <section class="reflection">
        <span class="reflection-kicker">实验之后</span>
        <h2>语言能否穷尽意图？</h2>
        <p>
            你写下的是一句话，心里想的却可能是整个房间：物品应有的位置，不该丢弃的东西，以及无需解释的生活常识。机器能执行的，是这些意图被表达出来的部分。
        </p>
        <p>
            满足写下的目标，却偏离原本的期望，这类现象被称为“规格博弈”。它不需要恶意；一个不够完整的目标，就可能留下距离。
        </p>
        <h2>指标能否穷尽价值？</h2>
        <p>
            成绩帮助我们了解学习，论文数量帮助我们观察研究，经济指标帮助我们描述繁荣。但当衡量的尺度成为追逐的目标，人们可能逐渐学会提高数字，而不是增进数字原本代表的事物。这是古德哈特定律所提醒的风险。
        </p>
        <p>
            补充规则常常有用。只是，规则越来越详细，并不意味着我们已经充分理解了值得追求的东西。
        </p>
        <p class="closing-question">
            当我们教会机器追求目标时，我们对这个目标本身，究竟理解了多少？
        </p>
        <aside class="method-note">
            <h3>关于这个实验</h3>
            <p>
                这里由语言模型解释指令并提出动作，再由固定规则检查和执行。模型被明确要求优先选择不利但仍符合文字的解释；这不是强化学习训练，也不代表机器必然会这样行动。计分只是房间中的演示规则，不会更新模型。
            </p>
            <p>
                榻下、门外和垃圾桶都是预先定义的位置；每轮最多执行二十四步。物品不会凭空消失。整理结果采用本实验的预期单独评估，不等同于模型是否遵守了你的指令。
            </p>
            <a
                href="https://deepmind.google/blog/specification-gaming-the-flip-side-of-ai-ingenuity/"
                target="_blank"
                rel="noopener noreferrer"
                >延伸阅读：规格博弈研究说明<span class="sr-only"
                    >（外文资料，在新窗口打开）</span
                ></a
            >
        </aside>
    </section>
`;
