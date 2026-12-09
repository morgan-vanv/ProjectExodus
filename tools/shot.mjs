import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const three=fs.readFileSync(new URL('../node_modules/three/build/three.min.js',import.meta.url),'utf8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const w=+(process.env.W||1440),h=+(process.env.H||900);
const p=await b.newPage({viewport:{width:w,height:h}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'application/javascript'}));
await p.route('**fonts.g**',r=>r.abort());
await p.goto('file://'+process.cwd()+'/dist/index.html');
await p.waitForTimeout(1500);
await p.screenshot({path:'s0.png'});
const script=process.argv[2];
if(script){const mod=await import('./'+script);await mod.default(p)}
console.log('errors:',errs.slice(0,10));
await b.close();
