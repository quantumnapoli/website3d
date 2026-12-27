import {createRequire} from 'module';import {cono} from './cono.mjs';import fs from 'fs';
const {chromium}=createRequire('/opt/')('playwright');
const B=[['chiara','Chiara','Pils','#ffcb2e','#0c2a21',['#ffe48a','#f7b200','#fff3c4'],'#0c2a2133'],
['luppolata','Luppolata','IPA','#12a566','#fff',['#7be3a4','#0b8450','#c8f7d6'],'#0c2a2140'],
['rossa','Rossa','Red ale','#e8472f','#fff',['#ff8d74','#c22f1b','#ffc9b8'],'#3a0c0640'],
['scura','Scura','Stout','#14231e','#f4efe4',['#5f7d70','#2b433a','#e9dfc9'],'#06100c55']];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:2184,height:1500}});
const f=fs.readFileSync('lab/onest.woff2').toString('base64');
for(const [id,n,st,bg,ink,c,v] of B){c.v=v;c.f=bg;
 const fronte=x=>`<g transform="translate(${x} 0)"><text y="150" font-size="62" font-weight="600" text-anchor="middle">Birrificio</text><text y="222" font-size="80" font-weight="700" letter-spacing="-2" text-anchor="middle">Cantaluppo</text><path d="M0 268C4 300 -6 318 0 350" stroke="${c[0]}" stroke-width="15" fill="none" stroke-linecap="round"/><g transform="translate(0 338)">${cono(400,720,7,c)}</g><text y="1262" font-size="${n.length>7?124:158}" font-weight="700" letter-spacing="-6" text-anchor="middle">${n}</text><text y="1344" font-size="60" font-weight="500" text-anchor="middle">${st}, 33 cl</text></g>`;
 const lato=x=>`<g transform="translate(${x} 0)" font-size="34" font-weight="500" text-anchor="middle"><text y="620">Acqua, malto d’orzo,</text><text y="666">luppolo, lievito.</text><text y="760">Conservare in piedi,</text><text y="806">al fresco e al buio.</text><circle cy="930" r="62" fill="none" stroke="${ink}" stroke-width="7"/><text y="946" font-size="46" font-weight="700">18+</text></g>`;
 await p.setContent(`<style>@font-face{font-family:O;src:url(data:font/woff2;base64,${f});font-weight:100 900}body{margin:0;background:${bg}}svg{display:block;font-family:O}</style><svg width="2184" height="1500" fill="${ink}">${fronte(546)}${fronte(1638)}${lato(0)}${lato(1092)}${lato(2184)}</svg>`);
 await p.evaluate(()=>document.fonts.load('700 40px O'));await p.screenshot({path:`lab/${id}.png`});}
await b.close();
