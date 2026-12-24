// cono di luppolo disegnato a scaglie: usato per etichette e logo. col=[lato,sotto,centro], col.f = fondo, col.v = nervatura
export function cono(w,h,righe,col){
  let s='';const passo=h/(righe+.95);
  for(let r=righe-1;r>=0;r--){const t=(r+.5)/righe, larg=w*Math.pow(Math.sin(Math.PI*Math.min(.96,.24+.68*t)),.75), y=r*passo;
    const tre=r%2===0, sw=tre?larg/2.1:larg/1.75, sh=passo*1.95;
    (tre?[-1,1,0]:[-.5,.5]).forEach((k)=>{const x=k*sw*(tre?.56:.86), c=tre?(k?col[0]:col[2]):col[1], q=k*13, a=sw*.68;
      s+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-q).toFixed(1)})"><path d="M0 0C${a} 0 ${a} ${sh*.6} 0 ${sh}C${-a} ${sh*.6} ${-a} 0 0 0Z" fill="${c}" stroke="${col.f}" stroke-width="${w*.017}" stroke-linejoin="round"/>${col.v?`<path d="M0 ${sh*.5}V${sh*.84}" stroke="${col.v}" stroke-width="${w*.012}" stroke-linecap="round"/>`:''}</g>`;});}
  return s;}
