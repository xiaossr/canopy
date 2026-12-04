import { spawnSync } from 'node:child_process';
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const result=spawnSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
const destination=fileURLToPath(new URL('../../../public/experiments/room/',import.meta.url));
// Only this experiment's generated directory is replaced.
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
await cp('dist/client',destination,{recursive:true});
console.log('二维实验已放入个人网站静态目录。');
