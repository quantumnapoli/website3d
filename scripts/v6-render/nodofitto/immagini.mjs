// immagini dei tappeti prodotte dal motore del sito (nessun render esterno)
import {createRequire} from 'module';const {chromium}=createRequire('/opt/')('playwright');
import fs from 'fs';const D='/tmp/claude-0/s/628897985262/scratchpad/v6/nodofitto/gen/';fs.mkdirSync(D,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const F=['#f3eee2','#ffc914','#ff7a1a','#e2331f','#e0246f','#ff8fb8','#7a2a6b','#17224a','#1f4fc4','#7fc4ee','#8fdcc0','#0f9a5f'];
const L=[...['onde','ritagli','tessere','strisce','soli','vele'].map(n=>[n,900,1300,{w:150,h:212,da:n,asse:'y',alfa:1,dpr:1.5,s:{k:5.7,tilt:0,steso:1e4,pavimento:false}}]),
 ...['piattoRighe','piattoRombi','piattoScale'].map(n=>[n,600,1300,{w:90,h:198,da:n,asse:'y',alfa:1,dpr:1.5,s:{k:6.2,tilt:0,steso:1e4,piatto:true,pavimento:false}}]),
 ['campioni',1600,330,{w:288,h:56,campione:F,alfa:1,dpr:1.5,s:{k:5.5,tilt:.0,steso:1e4,frange:false,pavimento:false}}],
 ['rotto',1200,900,{w:150,h:120,da:'onde',buco:1,dpr:1.5,s:{k:22,tilt:.32,x:0,y:-2,pavimento:false}}],
 ['sano',1200,900,{w:150,h:120,da:'onde',dpr:1.5,s:{k:22,tilt:.32,x:0,y:-2,pavimento:false}}],
 ['rotolo-a',1700,300,{w:290,h:300,da:'strisce',asse:'y',alfa:1,dpr:1.3,s:{k:5.5,tilt:0,x:0,y:120,steso:26,frange:true,pavimento:false}}],
 ['rotolo-b',1700,300,{w:290,h:300,da:'soli',asse:'y',alfa:1,dpr:1.3,s:{k:5.5,tilt:0,x:0,y:120,steso:26,frange:true,pavimento:false}}],
['insegna',1800,820,{alfa:1,dpr:1.2,s:{k:5.2,tilt:.12,steso:1e4,pavimento:false}}],
];
const solo=process.argv.slice(2);
for(const [n,W,H,o] of L){if(solo.length&&!solo.includes(n))continue;const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,600)));
await p.goto('http://127.0.0.1:8840/scripts/v6-render/nodofitto/banco.html');await p.waitForFunction('window.pronto');
await p.evaluate(o=>fai(o),o);const u=await p.evaluate(()=>P.tela.toDataURL('image/png'));fs.writeFileSync(D+n+'.png',Buffer.from(u.split(',')[1],'base64'));console.log(n);await p.close()}
await b.close()
