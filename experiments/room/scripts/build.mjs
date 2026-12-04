import { build as viteBuild } from 'vite';
import { build } from 'esbuild';
import { readFile, readdir, mkdir, cp } from 'node:fs/promises';
import path from 'node:path';
await viteBuild();
const assets={};
const mime={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function collect(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await collect(file);else assets['/'+path.relative('dist/client',file).split(path.sep).join('/')]={body:(await readFile(file)).toString('base64'),type:mime[path.extname(file)]??'application/octet-stream'};}}
await collect('dist/client');
await build({entryPoints:['worker/index.ts'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,external:['cloudflare:workers'],plugins:[{name:'embedded-assets',setup(build){build.onResolve({filter:/^virtual:assets$/},()=>({path:'assets',namespace:'embedded'}));build.onLoad({filter:/.*/,namespace:'embedded'},()=>({contents:`export default ${JSON.stringify(assets)}`,loader:'js'}));}}]});
try { await mkdir('dist/.openai',{recursive:true});await cp('.openai/hosting.json','dist/.openai/hosting.json'); } catch (error) { if(error.code!=='ENOENT')throw error; }
await build({entryPoints:['worker/service.ts'],outfile:'dist/service/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,external:['cloudflare:workers']});
console.log('静态页面与轻量代理已构建。');
