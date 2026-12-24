import {createRequire} from 'module'; const {chromium}=createRequire('/opt/')('playwright');
const [,,vw='1440x810',modo='scena',...f]=process.argv; const [w,h]=vw.split('x').map(Number); const mob=w<500||w==820;
const O='/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga/occhio/';
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:w,height:h},isMobile:mob,hasTouch:mob,deviceScaleFactor:1,reducedMotion:modo.startsWith('fermo')?'reduce':'no-preference'}); const p=await c.newPage();
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
await p.goto('http://127.0.0.1:8840/sites/cordalunga/?pronto'); await p.waitForTimeout(2500);
const info=await p.evaluate(()=>({H:document.documentElement.scrollHeight,W:document.documentElement.scrollWidth,iw:innerWidth})); console.log(JSON.stringify(info));
const punti=modo==='scena'?[0,.10,.28,.55,.65,.75,.85,.97].map(x=>['s'+Math.round(x*100),x]):null;
const vai=async(y)=>{await p.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(1500)};
if(punti)for(const[n,x]of punti){const L=await p.evaluate(()=>document.querySelector('#scena').offsetHeight-innerHeight);await vai(L*x);await p.screenshot({path:`${O}${vw}-${n}.png`})}
else {const y0=modo==='sotto'?await p.evaluate(()=>document.querySelector('#scena').offsetHeight-innerHeight*.6):0;let i=0;for(let y=y0;y<info.H-h*.5;y+=h*(+f[0]||.85)){await vai(y);await p.screenshot({path:`${O}${vw}-${modo}${String(i++).padStart(2,'0')}.png`})}console.log(i)}
await b.close();
