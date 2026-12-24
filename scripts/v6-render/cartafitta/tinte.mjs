import {createRequire} from 'node:module'; const {chromium}=createRequire('/opt/')('playwright');
const [,,dir,w,h]=process.argv; const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}}); p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto('http://127.0.0.1:8840/sites/cartafitta/'); await p.waitForSelector('html[data-pronto]'); await p.waitForTimeout(3600); await p.screenshot({path:`${dir}/${w}-hero.png`});
await p.evaluate(()=>{document.documentElement.dataset.libero=1; scrollTo(0,document.querySelector('.tuo__v').closest('section').getBoundingClientRect().top+scrollY)}); await p.waitForTimeout(1200); await p.screenshot({path:`${dir}/${w}-tuo.png`});
const n=await p.evaluate(()=>{const g={};document.querySelectorAll('.tuo input[type=radio],#tuo input[type=radio]').forEach(i=>(g[i.name]??=[]).push(i.id||i.value));return g}); console.log(JSON.stringify(n));
const k=Object.keys(n).slice(0,3); for(let i=0;i<6;i++){ await p.evaluate(([k,i])=>k.forEach((q,j)=>{const l=document.querySelectorAll(`input[name="${q}"]`); l[(i+j*2)%l.length].click()}),[k,i]); await p.waitForTimeout(900); await p.locator('.tuo__v').screenshot({path:`${dir}/${w}-t${i}.png`}); }
await b.close();
