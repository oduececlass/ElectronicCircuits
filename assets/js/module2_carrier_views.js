/* Linked teaching plots for the Module 2.1 equilibrium carrier solver. */
(function(){
 'use strict';
 const C={n:'#1476c9',p:'#b52370',ion:'#078271',acceptor:'#ac6000',muted:'var(--muted)',ink:'var(--ink)',line:'var(--line)'};
 let current=null,view='populations';
 const $=id=>document.getElementById(id);
 const text=(x,y,s,size=18,color=C.ink,anchor='start')=>`<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" fill="${color}" text-anchor="${anchor}">${s}</text>`;
 const line=(x,y,x2,y2,color=C.line,width=1,dash='')=>`<path d="M${x} ${y}L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
 const dot=(x,y,color,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="var(--panel)" stroke-width="2"/>`;
 const sci=v=>v===0?'0':v.toExponential(2).replace(/e([+-]?\d+)/,(_,e)=>` × 10<tspan baseline-shift="super" font-size="75%">${Number(e)}</tspan>`);
 const power=v=>`10<tspan baseline-shift="super" font-size="75%">${v}</tspan>`;
 function svg(title,body,h=400){return `<svg xmlns="http://www.w3.org/2000/svg" class="m2-vector carrier-teaching-svg" viewBox="0 0 900 ${h}" role="img" aria-label="${title}"><title>${title}</title><rect width="900" height="${h}" fill="var(--panel)"/>${body}</svg>`;}
 function values(net,ni){const major=(Math.abs(net)+Math.hypot(net,2*ni))/2,minor=ni*(ni/major);return net>=0?[major,minor]:[minor,major];}
 function populations(s){
  const rows=[['Electrons n',s.n,C.n],['Holes p',s.p,C.p],['Intrinsic nᵢ',s.ni,C.muted],['Donors Nᴅ',s.ND,C.ion],['Acceptors Nᴀ',s.NA,C.acceptor]];
  const lo=Math.floor(Math.log10(Math.min(...rows.map(r=>r[1])))/2)*2-2,hi=Math.ceil(Math.log10(Math.max(...rows.map(r=>r[1])))/2)*2+2,X=v=>190+(Math.log10(v)-lo)/(hi-lo)*490;
  let b=text(190,30,'Concentration (cm⁻³) · logarithmic scale',18)+text(860,30,'Current value',16,C.muted,'end');
  const step=Math.max(2,Math.ceil((hi-lo)/6/2)*2);
  for(let e=lo;e<=hi;e+=step)b+=line(X(10**e),48,X(10**e),325)+text(X(10**e),353,power(e),16,C.muted,'middle');
  b+=line(X(s.ni),48,X(s.ni),325,C.muted,2,'5 5');
  rows.forEach(([name,value,color],i)=>{const y=76+i*53;b+=text(16,y+6,name,18,color)+line(190,y,680,y,C.line)+dot(X(value),y,color,7)+text(866,y+6,sci(value),18,color,'end');});
  b+=line(16,211,880,211,C.line,2)+text(450,388,'Equal horizontal spacing means an equal factor, not an equal amount.',16,C.muted,'middle');
  return svg('Electron, hole, intrinsic and fixed dopant concentrations on a shared logarithmic scale',b);
 }
 function compensation(s){
  const logs=Array.from({length:261},(_,i)=>6+i/20),cross=Math.log10(s.ND);
  for(const d of [-.01,-.001,-.00001,0,.00001,.001,.01])if(cross+d>=6&&cross+d<=19)logs.push(cross+d);
  logs.sort((a,b)=>a-b);
  const samples=logs.map(v=>[v,...values(s.ND-10**v,s.ni)]);
  // At equality use exact neutrality, avoiding cancellation from log round trips.
  samples.push([cross,s.ni,s.ni]);samples.sort((a,b)=>a[0]-b[0]);
  const lo=Math.floor(Math.log10(Math.min(...samples.flatMap(r=>r.slice(1)),s.n,s.p))/4)*4,hi=20;
  const X=x=>90+(x-6)/13*715,Y=v=>300-(Math.log10(v)-lo)/(hi-lo)*235;
  let b=text(90,27,'Carrier concentration (cm⁻³)',18)+text(805,27,'T and Nᴅ held fixed',16,C.muted,'end');
  for(let e=lo;e<=hi;e+=4)b+=line(90,Y(10**e),805,Y(10**e))+text(76,Y(10**e)+5,power(e),15,C.muted,'end');
  for(let e=6;e<=19;e+=2)b+=line(X(e),65,X(e),300)+text(X(e),327,power(e),15,C.muted,'middle');
  b+=line(90,Y(s.ni),805,Y(s.ni),C.muted,1.5,'4 5')+text(817,Y(s.ni)+5,'nᵢ',18,C.muted);
  b+=line(X(cross),58,X(cross),300,C.ion,1.5,'3 4');
  for(const [i,color,dash]of [[1,C.n,''],[2,C.p,'8 5']])b+=`<path d="${samples.map((r,j)=>(j?'L':'M')+X(r[0]).toFixed(3)+' '+Y(r[i]).toFixed(3)).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`;
  const at=X(Math.log10(s.NA));b+=line(at,65,at,300,C.ink,1,'2 5')+dot(at,Y(s.n),C.n,7)+dot(at,Y(s.p),C.p,5);
  b+=dot(X(cross),Y(s.ni),C.ion,5)+text(90,365,'Acceptor concentration Nᴀ (cm⁻³, log scale)',18)+text(90,395,'Solid blue: n   ·   Dashed rose: p   ·   Dots: your current setting',16,C.muted);
  return svg('Electron and hole concentrations as acceptors compensate fixed donors; both equal intrinsic concentration at equal doping',b,420);
 }
 function conductivity(s){
  const sn=1.602176634e-19*s.n*s.mun,sp=1.602176634e-19*s.p*s.mup,f=sn/(sn+sp),w=760;
  const pct=v=>v>0&&v<.01?'&lt;0.01%':v>99.99&&v<100?'&gt;99.99%':v.toFixed(2)+'%';
  let b=text(40,36,'Conductivity adds the two carrier contributions',22)+text(40,72,'σ = qnμₙ + qpμₚ',24);
  b+=`<rect x="40" y="112" width="${w*f}" height="48" fill="${C.n}"/><rect x="${40+w*f}" y="112" width="${w*(1-f)}" height="48" fill="${C.p}"/>`;
  b+=text(40,193,'Electrons: '+pct(100*f),20,C.n)+text(800,193,'Holes: '+pct(100*(1-f)),20,C.p,'end');
  b+=text(40,240,'qnμₙ = '+sci(sn)+' S/cm',21,C.n)+text(40,279,'qpμₚ = '+sci(sp)+' S/cm',21,C.p)+text(40,327,'Total σ = '+sci(sn+sp)+' S/cm',23);
  b+=text(40,375,'Equal carrier populations do not imply equal conductivity contributions.',17,C.muted);
  return svg('Electron and hole shares of total conductivity on a linear percentage scale',b);
 }
 function renderPopulations(s){
  if(!s.n)return;current=s;
  const title={populations:'Which carriers are present?',compensation:'How do acceptors compensate donors?',conductivity:'Which carrier contributes to conductivity?'};
  const note={populations:'Compare n and p with the dashed nᵢ reference. Donors and acceptors are fixed ions; they are not mobile current carriers.',compensation:'Sweep Nᴀ while keeping Nᴅ and temperature fixed. At Nᴀ = Nᴅ, n = p = nᵢ; neither carrier disappears. The narrow transition looks sharp on this wide logarithmic scale.',conductivity:'Change one mobility while holding doping and temperature fixed. The populations stay the same, but their conductivity contributions change.'};
  $('carrierPlotTitle').textContent=title[view];$('carrierPlotGuide').textContent=note[view];
  $('carrierBarsFigure').innerHTML=({populations,compensation,conductivity}[view])(s);
  $('carrierCompensationReadout').textContent=view==='compensation'?`Equal-doping point: Nᴀ = Nᴅ = ${s.ND.toExponential(2)} cm⁻³. Current Nᴀ/Nᴅ = ${(s.NA/s.ND).toPrecision(3)}.`:'';
  document.querySelectorAll('[data-carrier-view]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.carrierView===view));b.tabIndex=b.dataset.carrierView===view?0:-1;});
 }
 function renderEnergy(s){
  if(!s.n)return;const limit=Math.max(.75,Math.abs(s.ef)+.15),Y=e=>190-e/limit*135;
  let b=text(35,30,'Fermi level relative to intrinsic energy',22)+line(95,330,95,52,C.ink,2)+text(73,56,'E',18);
  for(const [e,name,c,d]of [[.56,'E꜀',C.muted,''],[0,'Eᵢ',C.muted,'5 5'],[-.56,'Eᵥ',C.muted,'']])b+=line(130,Y(e),495,Y(e),c,2,d)+text(510,Y(e)+6,name+' = '+e.toFixed(2)+' eV',18,c);
  b+=line(130,Y(s.ef),420,Y(s.ef),C.n,4)+text(715,100,'Eꜰ − Eᵢ',22,C.n,'middle')+text(715,137,s.ef.toFixed(3)+' eV',26,C.n,'middle');
  b+=text(715,190,s.n>s.p?'n-type: Eꜰ above Eᵢ':s.p>s.n?'p-type: Eꜰ below Eᵢ':'Compensated: Eꜰ = Eᵢ',17,C.ink,'middle');
  b+=text(35,374,'Schematic Eɢ = 1.12 eV; Eᵢ placed at midgap. Fully ionized, nondegenerate model.',16,C.muted);
  $('carrierLattice').innerHTML=svg('Schematic band edges and calculated Fermi energy',b);
 }
 function init(){
  const shell=document.querySelector('#view-carriers .sim-shell');if(!shell)return;shell.classList.add('carrier-learning-sim');
  $('niOut').nextElementSibling.textContent='cm⁻³';
  const stack=shell.querySelector('.sim-stack'),cards=stack.querySelectorAll(':scope > .card'),figures=stack.querySelector('.carrier-latex-grid');
  const main=$('carrierBarsFigure').parentElement;main.classList.add('carrier-main-plot');main.querySelector('h4').id='carrierPlotTitle';
  const guide=document.createElement('p');guide.id='carrierPlotGuide';main.querySelector('h4').after(guide);
  const tabs=document.createElement('div');tabs.className='carrier-view-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Carrier solver plots');
  const names=[['populations','1. Populations'],['compensation','2. Compensation'],['conductivity','3. Conductivity']];
  names.forEach(([id,label],index)=>{const b=document.createElement('button');b.type='button';b.dataset.carrierView=id;b.id='carrier-view-'+id;b.textContent=label;b.setAttribute('role','tab');b.setAttribute('aria-controls','carrierBarsFigure');const select=()=>{view=id;renderPopulations(current);$('carrierBarsFigure').setAttribute('aria-labelledby',b.id);};b.onclick=select;b.onkeydown=e=>{let i=index;if(e.key==='ArrowRight')i=(i+1)%3;else if(e.key==='ArrowLeft')i=(i+2)%3;else return;e.preventDefault();tabs.children[i].click();tabs.children[i].focus();};tabs.append(b);});
  main.prepend(tabs);$('carrierBarsFigure').setAttribute('role','tabpanel');$('carrierBarsFigure').setAttribute('aria-labelledby','carrier-view-populations');
  const readout=document.createElement('p');readout.id='carrierCompensationReadout';main.append(readout);
  stack.prepend(main);stack.insertBefore(cards[0],main);cards[0].classList.add('carrier-key-readouts');
  const details=document.createElement('details');details.className='carrier-model-details';details.innerHTML='<summary>Equations, numerical results and energy-band interpretation</summary>';
  const energy=$('carrierLattice').parentElement;energy.querySelector('h4').textContent='Connect carrier balance to the Fermi level';
  details.append(cards[1],stack.querySelector(':scope > .equation'),energy);figures.replaceWith(details);
  const model=shell.querySelector('.theory-note');model.innerHTML+='<br><b>Assumptions:</b> thermal equilibrium, complete ionization and user-set mobilities. Equal doping is compensated silicon, not undoped silicon.';
  $('carPresetI').onclick=()=>{$('naExp').value=$('ndExp').value;updateCarriers();};
  $('carPresetI').textContent='Match acceptors to donors';
  window.Module2CarrierViews={renderPopulations,renderEnergy,values};updateCarriers();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
