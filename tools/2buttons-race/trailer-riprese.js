// trailer: node trailer.js CARTELLA MONDO CAMERA S LAT DERAPATA(0/1) FOTOGRAMMI [mondoPremuto]
const {chromium}=require('playwright');(async()=>{const [,,dir,world,cam,s0,lat,drift,n,press]=process.argv;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:8801/index.html');await p.waitForFunction('window.__race&&__race.attract.on',null,{timeout:50000});
await p.evaluate(async([world,cam,s0,lat,drift])=>{const R=__race;R.hold=true;await R.track.scenery.ready;R.worlds.set(world);const T=R.T,A=R.attract;document.querySelectorAll('.menu,.nav,.loader,.code,.wipe,.cursor,[class*=cursor]').forEach(e=>e.style.display='none');
 R.players.forEach((q,i)=>{const c=q.sim,k=Math.floor(((+s0-i*9+T.length)%T.length)/T.ds);c.s=k*T.ds;c.i=c.idx=k;c.x=T.x[k]+T.tz[k]*(i?(i%2?2.4:-2.4):+lat);c.z=T.z[k]-T.tx[k]*(i?(i%2?2.4:-2.4):+lat);c.h=Math.atan2(-T.tz[k],T.tx[k]);c.v=drift==='1'?30:46;c.charge=1});
 A.who=0;A.shot=+cam;A.shotT=99;A.camS=null;A.side=1;A.snap=true;A.worldT=99;window.K=0;for(let i=0;i<24;i++){R.skip=i<23;R.frame(K++/60,1/60)}},[world,cam,s0,lat,drift]);
for(let f=0;f<+n;f++){await p.evaluate(([f,n,press])=>{const R=__race;if(press&&f===Math.floor(n*.35)){const c=R.players[0].sim;R.worlds.press(press,c.x+Math.cos(c.h)*16,c.z-Math.sin(c.h)*16,f%2?[1,.06,.12]:[.08,.18,1])}R.skip=true;R.frame(K++/60,1/60);R.skip=false;R.frame(K++/60,1/60)},[f,+n,press]);await p.screenshot({path:`${dir}/${String(f).padStart(3,'0')}.jpg`,type:'jpeg',quality:93})}
console.log(dir,'ok');await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})
