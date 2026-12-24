import { createRequire } from 'module'; const { chromium } = createRequire('/opt/')('playwright');
const b = await chromium.launch(); const D='/tmp/claude-0/s/628897985262/scratchpad/v6/salidritto/shot/';
const mob = process.argv[2]==='m';
const c = await b.newContext(mob?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1440,height:810}});
const p = await c.newPage(); p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8840/sites/salidritto/'); await p.waitForFunction(()=>document.body.dataset.pronto==='1'); await p.waitForTimeout(3000);
const st=()=>p.evaluate(()=>{const v=[...document.querySelectorAll('.cartello')].filter(c=>c.style.visibility==='visible').map(c=>c.id).join();return {piano:document.querySelector('#dPiano').textContent,v,cab:document.querySelector('#cabina').style.transform,y:+(scrollY/innerHeight).toFixed(2),ann:document.querySelector('#annuncio').textContent}});
let n=0; const foto=async()=>p.screenshot({path:D+(mob?'gm':'g')+(++n)+'.jpg',type:'jpeg',quality:80});
const mis=async(t)=>console.log(t,JSON.stringify(await st()));
const premi=async(sel)=>mob?p.tap(sel):p.click(sel);
await premi('#colonna [data-i="3"]'); await p.waitForTimeout(1500); await mis('durante T->3'); await foto(); await p.waitForTimeout(5000); await mis('arrivo 3'); await foto();
// trascinamento
const box=async()=>{const r=await p.locator('#cabina').boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
let [x,y]=await box(); const g=await p.evaluate(()=>{const a=document.querySelector('[data-i="4"]').getBoundingClientRect(),b=document.querySelector('[data-i="0"]').getBoundingClientRect();return (b.top-a.top)/4});
if(mob){const cd=await c.newCDPSession(p);const t=(type,yy)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:yy}]});await t('touchStart',y);for(let i=1;i<=14;i++){await t('touchMove',y+g*1.75*i/14);await p.waitForTimeout(35)}await foto();await mis('tiro');await t('touchEnd');}
else{await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=14;i++){await p.mouse.move(x,y+g*1.75*i/14);await p.waitForTimeout(35)}await foto();await mis('tiro');await p.mouse.up();}
await p.waitForTimeout(4500); await mis('rilascio, atteso 1'); await foto();
await p.focus('#cabina'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(5000); await mis('freccia su, atteso 2'); await p.keyboard.press('4'); await p.waitForTimeout(6000); await mis('tasto 4'); await foto(); await p.keyboard.press('Home'); await p.waitForTimeout(7500); await mis('Home'); await foto();
if(!mob){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(2500);await p.mouse.click(240,300);await p.waitForTimeout(6000);await mis('porta hotel');await p.mouse.wheel(0,300);await p.waitForTimeout(1500);await mis('ruota dopo');}
// sezioni
const vai=async(id,o=0)=>{await p.evaluate(([id,o])=>scrollTo(0,document.getElementById(id).getBoundingClientRect().top+scrollY+o*innerHeight),[id,o]);await p.waitForTimeout(1200)};
await vai('montascale',.45);for(const i of [2,3]){await premi(`#sceltaScale button:nth-child(${i})`);await p.waitForTimeout(2300);await foto();}
await vai(mob?'pianta':'misure',mob?-.15:.05);for(const i of [1,3,4,5,6]){await p.evaluate(i=>document.querySelector(`#carichi button:nth-child(${i})`).click(),i);await p.waitForTimeout(1600);await foto();}
await vai('manutenzione',.1);await premi('#allarme');await p.waitForTimeout(3300);await foto();await p.waitForTimeout(3500);await foto();
await vai('modulo');await p.evaluate(()=>{document.querySelectorAll('[name=luogo]')[1].click();document.querySelectorAll('[name=lavoro]')[2].click();document.querySelector('.invia').click()});await p.waitForTimeout(400);console.log(await p.textContent('#demo'),await p.textContent('#scheda'));
// target piccoli
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,a,summary,.tasti label')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<43.5)}).map(e=>e.className+'|'+e.textContent.trim().slice(0,20)+'|'+Math.round(e.getBoundingClientRect().height)).join('; ')));
await b.close();
