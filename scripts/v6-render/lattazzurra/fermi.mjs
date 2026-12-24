import {createRequire} from 'module'; const {chromium}=createRequire('/opt/')('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function pag(w,h,d){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d,isMobile:w<900,hasTouch:w<900});const p=await c.newPage();await p.goto('http://127.0.0.1:8840/sites/lattazzurra/');await p.waitForFunction(()=>document.documentElement.classList.contains('viva'),null,{timeout:60000});await p.waitForTimeout(5000);return p}
const via='header,main>*{visibility:hidden!important}.maniglia{display:none!important}';
let p=await pag(1200,750,1); await p.screenshot({path:'s/thumb.png'}); await p.close();
p=await pag(1440,810,1); await p.addStyleTag({content:via}); await p.screenshot({path:'s/fermo.png'});
for(const [m,n] of [[.597,'mano'],[.69,'sale'],[.835,'olio']]){await p.evaluate(m=>{const P=__latta.pos();scrollTo(0,P.lav+(P.fineLav-P.lav)*m)},m);await p.waitForTimeout(3500);await p.screenshot({path:`s/f-${n}.png`,clip:{x:500,y:105,width:940,height:588}})}
await p.close(); p=await pag(390,844,2); await p.addStyleTag({content:via}); await p.screenshot({path:'s/fermo-p.png'}); await b.close();
