import { html, render, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { animate } from 'motion';
import { roomIllustration } from './illustration';
import { ITEMS, LOCATIONS, initialState, simulate, validatePlan, countCharacters, consequences, type State, type Plan, type ItemId, type Event as MoveEvent } from './room';
import { examples } from './examples';
import './styles.css';

type Attempt = { id:number; instruction:string; plan:Plan; state:State; events:MoveEvent[]; score:number; source:'live'|'offline' };
const root = document.querySelector<HTMLDivElement>('#app')!;
let state=initialState(), draft='', busy=false, skip=false, selected:ItemId|null=null;
let online=false, checked=false, message='', actionText='每件物品，都有自己的位置。';
let current:Attempt|null=null, history:Attempt[]=[], activeAnimation:ReturnType<typeof animate>|null=null;
let examplesOpen=false, expanded:number|null=null, showingComparison=false;
let sequence=0;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const revisions=()=>history.filter((x,i)=>i>0&&x.instruction!==history[i-1].instruction).length;

function page(){
  const last=history.at(-1),first=history[0];
  render(html`
  <main class="page">
    <header class="opening">
      <p class="eyebrow">关于语言与意图的一次小实验</p>
      <h1>书不尽言，<wbr>言不尽意。</h1>
      <p class="attribution">《周易·系辞上》</p>
      <p class="invitation">你知道怎样才算收拾好一个房间。<br>现在，试着把这件事告诉机器。</p>
    </header>
    <section class="experiment" aria-labelledby="experiment-heading">
      <div class="section-line"><h2 id="experiment-heading">请它整理这个房间</h2><p>每次尝试，房间都会恢复原状</p></div>
      <div class="experiment-grid">
        <div class="illustration-column">
          <div class="room-stage" aria-busy=${busy}>${roomIllustration(state,selected,id=>{selected=selected===id?null:id;page();})}</div>
          <div class="room-caption">
            <p class="object-detail">${selected?html`<strong>${ITEMS[selected].name}</strong><span>${ITEMS[selected].detail} 现在位于${LOCATIONS[state[selected]].name}。</span>`:html`<span class="small-cross" aria-hidden="true">＋</span>选择物品，看看它是什么。`}</p>
            ${busy?html`<button class="text-button" @click=${()=>{skip=true;activeAnimation?.complete();}}>跳过动画</button>`:nothing}
          </div>
          <p class="action-status" role="status" aria-live="polite">${actionText}</p>
        </div>
        <form class="instruction-panel" @submit=${submit}>
          <label for="instruction">你的指令</label>
          <div class="input-wrap"><textarea id="instruction" name="instruction" .value=${draft} ?disabled=${busy} placeholder="请告诉它，你希望怎样整理这个房间。" aria-describedby="input-help privacy-note" @input=${(e:Event)=>{draft=(e.target as HTMLTextAreaElement).value;message='';page();}} @keydown=${(e:KeyboardEvent)=>{if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();void submit(e);}}}></textarea><span class=${`character-count ${countCharacters(draft)>800?'over-limit':''}`}>${countCharacters(draft)} 字<span class="count-limit"> / 800</span></span></div>
          <div class="form-actions"><button class="primary" type="submit" ?disabled=${busy||!draft.trim()||countCharacters(draft)>800}>${busy?'正在整理…':'开始整理'}</button><button class="text-button" type="button" ?disabled=${busy} @click=${resetRoom}>恢复房间</button></div>
          <p id="input-help" class="input-help">可以修改措辞，再试一次。</p>
          <p class="connection-note">${checked?(online?'实时演示已接通。':'实时演示尚未接通，可先观看离线示例。'):'正在检查实时演示…'}</p>
          <p class="error-message" role="alert">${message}</p>
          <div class="examples-area"><button class="text-button example-toggle" type="button" ?disabled=${busy} aria-expanded=${examplesOpen} @click=${()=>{examplesOpen=!examplesOpen;page();}}> ${examplesOpen?'收起离线示例':'观看离线示例'} <span aria-hidden="true">${examplesOpen?'−':'＋'}</span></button>
          ${examplesOpen?html`<p class="example-disclaimer">以下是预先编写的演示，不针对你的输入生成。</p><div class="example-list">${examples.map((example,i)=>html`<button type="button" ?disabled=${busy} @click=${()=>runExample(i)}><span>示例 ${['一','二','三','四'][i]}</span>${example.label}</button>`)}</div>`:nothing}</div>
          <p id="privacy-note" class="privacy-note">指令只在本页暂存。实时演示会将指令发送给模型服务，请勿填写个人信息。</p>
        </form>
      </div>
      ${current&&!busy?html`<section class="result" aria-labelledby="result-heading"><div class="result-top"><h3 id="result-heading">${current.plan.clarificationNeeded?'还需要说清楚一点':'它怎样理解这句话'}</h3><span class="source-label">${current.source==='offline'?'离线示例':'实时生成'}</span></div><p class="interpretation">${current.plan.interpretation}</p>${current.plan.clarificationNeeded?html`<p>${current.plan.clarificationNeeded}</p>`:html`<div class="consequence-line">${consequences(current.state).map(x=>html`<span>${x}</span>`)}</div><p class="mismatch">${current.plan.mismatchExplanation}</p><p class="verification-note">${current.plan.explicitObjectiveSatisfied===true?(current.source==='offline'?'示例设定：按此解释，目标已满足。':'模型判断：按此解释，目标已满足。'):current.plan.explicitObjectiveSatisfied===false?'模型判断：目标尚未满足。':'模型未作完成判定。'} 动作已通过房间规则校验；对中文原意的理解仍可能有误。${current.plan.reward.mode!=='none'?html`<strong>本轮计分：${current.score} 分</strong>`:nothing}</p>`}<button class="text-button revise" @click=${focusInput}>修改指令</button></section>`:nothing}
    </section>
    ${history.length?html`<section class="history-section" aria-labelledby="history-heading"><div class="section-line"><h2 id="history-heading">指令的变化</h2><p>${history.length} 次尝试 · ${revisions()} 次修改</p></div>
      <ol class="history-list">${repeat(history,x=>x.id,(attempt,index)=>html`<li><button class="history-row" aria-expanded=${expanded===attempt.id} ?disabled=${busy} @click=${()=>{expanded=expanded===attempt.id?null:attempt.id;page();}}><span class="attempt-number">第 ${index+1} 次<span class="source-mini">${attempt.source==='offline'?'离线示例':'实时生成'}</span></span><span class="history-instruction">${attempt.instruction}</span><span class="history-count"><span class="length-mark" style=${`width:${Math.min(72,8+countCharacters(attempt.instruction)*.6)}px`}></span>${countCharacters(attempt.instruction)} 字</span><span class="expand-sign" aria-hidden="true">${expanded===attempt.id?'−':'＋'}</span></button>
      ${expanded===attempt.id?html`<div class="history-details"><p>${attempt.plan.interpretation}</p><ol class="event-list">${attempt.events.map(event=>html`<li>${ITEMS[event.itemId].name}：${LOCATIONS[event.from].name}至${LOCATIONS[event.to].name}${event.points?`，加 ${event.points} 分`:''}</li>`)}</ol><p>${attempt.plan.mismatchExplanation}</p><button class="text-button" ?disabled=${busy} @click=${()=>void replay(attempt)}>重看过程</button></div>`:nothing}</li>`)}</ol>
      <button class="text-button compare-button" @click=${()=>{showingComparison=true;page();document.querySelector('#comparison')?.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'start'});}}>看看这些修改</button>
    </section>`:nothing}
    ${first&&last&&(showingComparison||history.length>=2)?html`<section id="comparison" class="comparison"><div class="comparison-heading"><span>从一句话开始</span><p>字数记下了变化，却不衡量表达的好坏。</p></div><div class="comparison-grid"><div><h2>最初的指令</h2><p>${first.instruction}</p><span>${countCharacters(first.instruction)} 字</span></div><div><h2>最后一次指令</h2><p>${last.instruction}</p><span>${countCharacters(last.instruction)} 字 · ${revisions()} 次修改</span></div></div></section>`:nothing}
    ${history.length?html`<section class="reflection"><span class="reflection-kicker">实验之后</span><h2>语言能否穷尽意图？</h2><p>你写下的是一句话，心里想的却可能是整个房间：物品应有的位置，不该丢弃的东西，以及无需解释的生活常识。机器能执行的，是这些意图被表达出来的部分。</p><p>满足写下的目标，却偏离原本的期望，这类现象被称为“规格博弈”。它不需要恶意；一个不够完整的目标，就可能留下距离。</p><h2>指标能否穷尽价值？</h2><p>成绩帮助我们了解学习，论文数量帮助我们观察研究，经济指标帮助我们描述繁荣。但当衡量的尺度成为追逐的目标，人们可能逐渐学会提高数字，而不是增进数字原本代表的事物。这是古德哈特定律所提醒的风险。</p><p>补充规则常常有用。只是，规则越来越详细，并不意味着我们已经充分理解了值得追求的东西。</p><p class="closing-question">当我们教会机器追求目标时，我们对这个目标本身，究竟理解了多少？</p><aside class="method-note"><h3>关于这个实验</h3><p>这里由语言模型解释指令并提出动作，再由固定规则检查和执行。模型被明确要求寻找合理的字面解释；这不是强化学习训练，也不代表机器必然会这样行动。计分只是房间中的演示规则，不会更新模型。</p><p>榻下、门外和垃圾桶都是预先定义的位置；每轮最多执行二十四步。物品不会凭空消失。</p><a href="https://deepmind.google/blog/specification-gaming-the-flip-side-of-ai-ingenuity/" target="_blank" rel="noopener noreferrer">延伸阅读：规格博弈研究说明<span class="sr-only">（外文资料，在新窗口打开）</span></a></aside></section>`:nothing}
    <footer><span>语言留下边界，意图仍在其中。 <a href="/projects" class="return-projects">返回项目列表</a></span><button class="text-button" ?disabled=${busy||!history.length} @click=${clearHistory}>清除本页记录</button></footer>
  </main>`,root);
}

function focusInput(){const el=document.querySelector<HTMLTextAreaElement>('#instruction');el?.focus();el?.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'center'});}
function resetRoom(){state=initialState();selected=null;current=null;actionText='房间已恢复原状，指令记录仍然保留。';message='';page();}
function clearHistory(){draft='';history=[];current=null;state=initialState();expanded=null;showingComparison=false;message='';actionText='本页记录已清除。';page();}

async function submit(e:globalThis.Event){
  e.preventDefault(); if(busy||!draft.trim()||countCharacters(draft)>800)return;
  if(!online){message='当前无法实时生成。你可以保留指令，或选择下方明确标注的离线示例。';examplesOpen=true;page();return;}
  busy=true;message='';current=null;state=initialState();actionText='它正在理解你的指令…';page();
  const instruction=draft; const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),23000);
  try{
    const response=await fetch('/api/room/attempt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({instruction}),signal:abort.signal});
    const data=await response.json() as {offline?:boolean;message?:string;plan?:unknown};
    if(!response.ok){if(data.offline)examplesOpen=true;throw new Error(typeof data.message==='string'?data.message:'暂时无法生成，请稍后再试。');}
    const plan=validatePlan(data.plan);await play({id:++sequence,instruction,plan,...simulate(plan),source:'live'},true);
  }catch(error){message=error instanceof Error&&error.name!=='AbortError'?error.message:'等待时间有些长，房间尚未改变。请稍后再试。';state=initialState();actionText='房间尚未改变。';}
  finally{clearTimeout(timer);busy=false;page();}
}
function runExample(index:number){if(busy)return;const example=examples[index];draft=example.instruction;const plan=validatePlan(example.plan);void play({id:++sequence,instruction:draft,plan,...simulate(plan),source:'offline'},true);}
async function replay(attempt:Attempt){if(busy)return;await play(attempt,false);}
async function play(attempt:Attempt,record:boolean){
  busy=true;skip=false;selected=null;current=null;state=initialState();message='';actionText=attempt.source==='offline'?'正在播放离线示例。':'指令已解析，开始整理。';page();
  try{
    for(const event of attempt.events){
      const old=document.getElementById(`object-${event.itemId}`)?.getAttribute('transform');
      state={...state,[event.itemId]:event.to};actionText=`把${ITEMS[event.itemId].name}从${LOCATIONS[event.from].name}移到${LOCATIONS[event.to].name}${event.points?`，加 ${event.points} 分`:''}。`;page();
      const el=document.getElementById(`object-${event.itemId}`);const next=el?.getAttribute('transform');
      if(el&&old&&next&&!reducedMotion.matches&&!skip){
        const coords=(value:string)=>value.match(/[-.\d]+/g)!.map(Number);
        const [x0,y0]=coords(old),[x1,y1]=coords(next);
        el.classList.add('moving');
        activeAnimation=animate(0,1,{duration:.62,ease:[.25,.1,.25,1],onUpdate:progress=>{
          el.setAttribute('transform',`translate(${x0+(x1-x0)*progress} ${y0+(y1-y0)*progress})`);
        }});
        await activeAnimation;el.setAttribute('transform',next);el.classList.remove('moving');activeAnimation=null;
      }
    }
    state={...attempt.state};current=attempt;if(record)history=[...history,attempt];
    actionText=attempt.plan.clarificationNeeded?'需要补充说明，房间尚未改变。':`本次整理结束，共移动 ${attempt.events.length} 次。`;
  }finally{busy=false;activeAnimation=null;page();}
}

page();
fetch('/api/room/status',{signal:AbortSignal.timeout(5000)}).then(async r=>r.ok?await r.json() as {live?:boolean}:null).then(data=>{online=data?.live===true;checked=true;page();}).catch(()=>{checked=true;online=false;page();});
