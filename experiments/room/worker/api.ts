import { validatePlan, countCharacters } from '../src/room';
import { instructionSchema, outputSchema, SYSTEM_PROMPT } from './prompt';
export type Env={GROQ_API_KEY?:string;RATE_SECRET?:string;QUOTA?:DurableObjectNamespace;GROQ_MODEL?:string;DAILY_REQUEST_LIMIT?:string};
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{...headers,...extra}});
const offline=(message:string,status=503)=>json({message,offline:true},status);

export async function readLimited(request:Request,max=16384){
  if(Number(request.headers.get('content-length'))>max)throw new Error('请求内容过长。');
  if(!request.body)throw new Error('请输入指令。');
  const reader=request.body.getReader();let length=0;const chunks:Uint8Array[]=[];
  try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>max){await reader.cancel();throw new Error('请求内容过长。');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return new TextDecoder().decode(bytes);
}
function ready(env:Env){return !!(env.GROQ_API_KEY&&env.RATE_SECRET&&env.RATE_SECRET.length>=32&&env.QUOTA);}
async function visitorId(ip:string,env:Env){
  const day=new Date().toISOString().slice(0,10);
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.RATE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signed=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${day}:${ip}`));
  return [...new Uint8Array(signed)].map(x=>x.toString(16).padStart(2,'0')).join('');
}

export async function handleApi(request:Request,env:Env):Promise<Response>{
  const rawPath=new URL(request.url).pathname;
  const path=rawPath.startsWith('/api/room/')?'/api/'+rawPath.slice('/api/room/'.length):rawPath;
  if(path==='/api/status'&&request.method==='GET')return json({live:ready(env)});
  if(path!=='/api/attempt')return json({message:'没有找到这个接口。'},404);
  if(request.method!=='POST')return json({message:'请通过页面提交指令。'},405,{'Allow':'POST'});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({message:'请从本站页面提交指令。'},403);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({message:'请求格式不正确。'},415);
  let instruction:string;
  try{
    const parsed=instructionSchema.safeParse(JSON.parse(await readLimited(request)));
    if(!parsed.success)return json({message:'请提交一条有效的整理指令。'},400);
    instruction=parsed.data.instruction;
    if(!instruction.trim()||countCharacters(instruction)>800)return json({message:'请将指令控制在一至八百字之间。'},400);
  }catch{return json({message:'请求内容无法读取，或超过长度限制。'},400);}
  if(!ready(env))return offline('实时演示尚未配置完成，可以先观看离线示例。');
  const model=env.GROQ_MODEL??'qwen/qwen3.8-27b';
  if(model!=='qwen/qwen3.8-27b')return offline('模型配置需要核实，已暂停实时请求。');
  try{
    const payload=JSON.stringify({model,messages:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:JSON.stringify({instruction})}],reasoning_effort:'none',temperature:0.45,max_completion_tokens:1600,stream:false,response_format:{type:'json_schema',json_schema:{name:'room_plan',strict:true,schema:outputSchema}}});
    // UTF-8 byte count deliberately over-reserves input tokens, including the schema;
    // add output maximum and framing margin. Never refund uncertain upstream usage.
    const reserveTokens=new TextEncoder().encode(payload).byteLength+1600+512;
    const quota=env.QUOTA!.get(env.QUOTA!.idFromName('global'));
    const daily=Math.max(1,Math.min(40,Number(env.DAILY_REQUEST_LIMIT)||40));
    const quotaResponse=await quota.fetch(new Request('https://quota/reserve',{method:'POST',body:JSON.stringify({visitorId:await visitorId(request.headers.get('CF-Connecting-IP')??'local-preview',env),day:daily,minute:1,visitor:6,reserveTokens})}));
    if(!quotaResponse.ok)return offline('额度检查暂时不可用，请观看离线示例。');
    const reservation=await quotaResponse.json() as {allowed:boolean;status?:number;message?:string;offline?:boolean;retryAfter?:number};
    if(!reservation.allowed)return json(reservation,reservation.status??429,reservation.retryAfter?{'Retry-After':String(reservation.retryAfter)}:{});
    const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{
      method:'POST',headers:{'Authorization':`Bearer ${env.GROQ_API_KEY}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),
      body:payload,
    });
    if(response.status===429)return offline('免费模型额度暂时不足，可以稍后再试，或观看离线示例。',429);
    if(!response.ok)return offline('模型服务暂时不可用，房间尚未改变。');
    const data=await response.json() as {choices?:{finish_reason?:string;message?:{content?:string}}[]};
    const choice=data.choices?.[0];if(choice?.finish_reason!=='stop'||typeof choice.message?.content!=='string')return offline('这次方案没有完整生成，房间尚未改变。');
    const raw=JSON.parse(choice.message.content);
    // Strict JSON Schema requires nullable fields even for finish; remove them before domain validation.
    if(Array.isArray(raw.actions))raw.actions=raw.actions.map((action:Record<string,unknown>)=>{
      if(action.type==='finish'&&action.itemId===null&&action.to===null)return {type:'finish'};
      return action;
    });
    const plan=validatePlan(raw);
    return json({plan});
  }catch{return offline('这次方案未能通过检查，房间尚未改变。可以稍后再试。');}
}
