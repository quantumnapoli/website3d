// sc.mjs LxA pos,pos,... : schermate alle quote (in altezze) e montaggio
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; const { chromium } = createRequire('/opt/')('playwright');
const W='/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/occhio/', [,, v, ps, col='3', js=''] = process.argv, [w,h]=v.split('x').map(Number);
const b = await chromium.launch(), p = await b.newPage({ viewport:{width:w,height:h}, hasTouch:w<900, isMobile:w<900, deviceScaleFactor:1 }), err=[];
p.on('pageerror',(e)=>err.push(e.message)); p.on('console',(m)=>m.type()==='error'&&err.push(m.text())); p.on('response',(r)=>r.status()>=400&&err.push(r.status()+' '+r.url()));
await p.goto('http://127.0.0.1:8840/sites/presasicura/'); await p.waitForTimeout(4500); const out=[]; let y0=0; const H=await p.evaluate(()=>document.querySelector('#parete').clientHeight);
if (js) await p.evaluate(js);
for (const q of ps.split(',').map(Number)) { for (let k=1;k<=4;k++){ await p.evaluate((y)=>scrollTo(0,y),(y0+(q-y0)*k/4)*H); await p.waitForTimeout(140);} y0=q; await p.waitForTimeout(2300); const f=`${W}${w}-${q}.jpg`; await p.screenshot({path:f,type:'jpeg',quality:88}); out.push(f); }
console.log(v,'sale',await p.evaluate(()=>document.documentElement.classList.contains('sale')),'orizz',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'H',await p.evaluate(()=>document.documentElement.scrollHeight/innerHeight),err.slice(0,6)); await b.close();
execFileSync('montage',[...out,'-tile',col+'x','-geometry',(col==1?w:Math.round(1980/col))+'x+4+4',`${W}M-${w}.jpg`]);
