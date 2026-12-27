import {createRequire} from 'node:module'; const {chromium}=createRequire('/opt/')('playwright');
const [,,url,out,w=1440,h=810]=process.argv; const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+w,height:+h}}); await p.goto(url); await p.waitForTimeout(700); await p.screenshot({path:out,fullPage:true}); await b.close();
