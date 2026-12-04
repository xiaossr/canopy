import assets from 'virtual:assets';
import { handleApi, type Env } from './api';
export { Quota } from './quota';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});

export default {
  async fetch(request:Request,env:Env):Promise<Response>{
    const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return handleApi(request,env);
    if(request.method!=='GET'&&request.method!=='HEAD')return json({message:'此页面不支持该操作。'},405);
    const key=url.pathname==='/'?'/index.html':url.pathname;
    const asset=assets[key];
    if(!asset)return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>页面未找到</title><body style="background:#f3efe5;color:#292d27;font-family:serif;padding:12vw"><h1>这里没有找到页面。</h1><a href="/">回到房间</a></body></html>',{status:404,headers:{'Content-Type':'text/html;charset=utf-8',...headers}});
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset.type,'Cache-Control':key.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:; base-uri 'self'; frame-ancestors 'self'; form-action 'self'"}});
  },
};
