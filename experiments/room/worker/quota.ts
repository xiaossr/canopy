import { DurableObject } from 'cloudflare:workers';
type Limits={day:number;minute:number;visitor:number;reserveTokens:number};
type Daily={day:string;count:number;tokens:number};
type Minute={times:number[]};
export class Quota extends DurableObject {
  async fetch(request:Request){
    const value=await request.json() as Limits & {visitorId:string};
    if(!/^[a-f0-9]{64}$/.test(value.visitorId))return Response.json({allowed:false,status:503,message:'实时演示暂时不可用。'});
    const now=Date.now();const day=new Date(now).toISOString().slice(0,10);
    const result=await this.ctx.storage.transaction(async storage=>{
      const daily=await storage.get<Daily>('daily')??{day,count:0,tokens:0};
      if(daily.day!==day){daily.day=day;daily.count=0;daily.tokens=0;}
      if(daily.count>=value.day||(daily.tokens??0)+value.reserveTokens>150000)return {allowed:false,status:429,message:'今日实时演示额度已用完，可以观看离线示例。',offline:true};
      const minute=await storage.get<Minute>('minute')??{times:[]};
      minute.times=minute.times.filter(t=>t>now-65000);
      if(minute.times.length>=value.minute)return {allowed:false,status:429,message:'实时演示正忙，请约一分钟后再试。',retryAfter:65};
      const key=`visitor:${value.visitorId}`;
      const visitor=await storage.get<Minute>(key)??{times:[]};visitor.times=visitor.times.filter(t=>t>now-600000);
      if(visitor.times.length>=value.visitor||visitor.times.some(t=>t>now-30000))return {allowed:false,status:429,message:'请稍等片刻，再提交下一条指令。',retryAfter:30};
      daily.count++;daily.tokens=(daily.tokens??0)+value.reserveTokens;minute.times.push(now);visitor.times.push(now);
      await storage.put({'daily':daily,'minute':minute,[key]:visitor});
      const alarm=await storage.getAlarm();if(alarm===null)await storage.setAlarm(now+600000);
      return {allowed:true};
    });
    return Response.json(result);
  }
  async alarm(){
    const entries=await this.ctx.storage.list<Minute>({prefix:'visitor:'});
    const now=Date.now();const expired:string[]=[];
    for(const [key,value] of entries)if(value.times.every(t=>t<now-600000))expired.push(key);
    if(expired.length)await this.ctx.storage.delete(expired);
    if(entries.size>expired.length)await this.ctx.storage.setAlarm(now+600000);
  }
}
