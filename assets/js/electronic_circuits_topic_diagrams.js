/* Dedicated 2D teaching figures for lessons without an existing source SVG. */
(function(global){
 'use strict';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text=(x,y,s,size=18,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${esc(s)}</text>`;
 const wire=d=>`<path class="td-wire" d="${d}"/>`;
 const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="4" fill="currentColor"/>`;
 const ground=(x,y)=>wire(`M${x} ${y}v10m-15 0h30m-24 7h18m-12 7h6`);
 const resistor=(x1,y1,x2,y2,label)=>{
  const vertical=x1===x2,length=vertical?y2-y1:x2-x1,lead=(length-48)/2;
  const d=vertical?`M${x1} ${y1}v${lead}l-7 4 14 8-14 8 14 8-14 8 14 8-7 4V${y2}`:`M${x1} ${y1}h${lead}l4-7 8 14 8-14 8 14 8-14 8 14 4-7H${x2}`;
  return wire(d)+text(vertical?x1+20:(x1+x2)/2,vertical?(y1+y2)/2+6:y1-18,label,18,vertical?'start':'middle');
 };
 const mos=(x,y,p=false)=>wire(`M${x-30} ${y-33}v66 M${x-40} ${y-26}v52 M${x-70} ${y}h30 M${x-30} ${y-24}H${x}v-31 M${x-30} ${y+24}H${x}v31`)+`<path fill="currentColor" stroke="none" d="${p?`M${x-28} ${y-24}l13-6v12Z`:`M${x-1} ${y+24}l-13-6v12Z`}"/>`;
 const bjt=(x,y)=>wire(`M${x-35} ${y-28}v56 M${x-70} ${y}h35 M${x-35} ${y-15}L${x} ${y-38}v-17 M${x-35} ${y+15}L${x} ${y+38}v17`)+`<path d="M${x-1} ${y+37}l-14-2 6-10Z" fill="currentColor" stroke="none"/>`;
 const source=(x,y,label)=>`<circle class="td-wire" cx="${x}" cy="${y}" r="21"/>`+text(x,y-2,'+',18)+text(x,y+15,'−',18)+text(x-34,y+5,label,18,'end');
 const group=(part,html)=>`<g data-topic-part="${part}">${html}</g>`;
 const svg=(title,html,height=440)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${height}" role="img" aria-label="${esc(title)}" class="td-diagram"><title>${esc(title)}</title>${html}</svg>`;
 function mosBias(mode){
  const dual=mode==='dual',p=mode==='pmos',divider=mode==='divider',diode=mode==='diode-connected',triode=mode==='triode',design=mode==='bias-design';
  let body=group('device',mos(460,215,p)+text(493,219,p?'pMOS':'nMOS',19,'start'));
  if(p){body+=group('supply',wire('M460 160V60')+text(460,40,'VS = +5 V')+dot(460,160));body+=group('load',resistor(460,270,460,365,'RD')+ground(460,365)+dot(460,285)+wire('M460 285H620')+text(640,291,'VD'));}
  else{body+=group('supply',text(460,35,dual?'VDD = +2.5 V':'VDD')+resistor(460,55,460,160,dual?'RD = ?':'RD')+dot(460,150)+wire('M460 150H610')+text(645,156,dual?'VD = +0.5 V':'VD'));
   body+=group('source',dual||divider||design?resistor(460,270,460,370,dual?'RS = ?':'RS')+(dual?text(460,410,'VSS = −2.5 V'):ground(460,370)):wire('M460 270V350')+ground(460,350));}
  if(dual){body+=group('gate',wire('M390 215H280V250')+ground(280,250)+text(280,195,'VG = 0'));body+=text(490,330,'VS',18,'start');}
  else if(divider){body+=group('gate',text(180,35,'VDD')+resistor(180,55,180,190,'R1')+wire('M180 190V215H390')+dot(180,215)+resistor(180,215,180,370,'R2')+ground(180,370)+text(290,195,'VG'));}
  else if(diode){body+=group('gate',wire('M460 150H300V215H390')+dot(460,150)+text(190,198,'Gate = drain',18));}
  else{body+=group('gate',wire('M390 215H230')+source(230,260,p?'VG':triode?'Fixed VG':'Gate bias')+wire('M230 215V239 M230 281V350')+ground(230,350));}
  body+=group('verify',text(430,465,p?'VSD ≥ VSG − |Vtp|':triode?'0 < VDS < VGS − Vt':'Check VDS against VGS − Vt',20));
  return svg(p?'pMOS bias circuit with source at the positive supply':dual?'Dual-supply NMOS resistor design':diode?'Resistor-fed diode-connected NMOS':divider?'Gate-divider NMOS bias with source feedback':triode?'Fixed-gate NMOS triode bias circuit':'NMOS bias circuit and voltage headroom',body,490);
 }
 function complementary(){return svg('Complementary MOS pair with joined drains and a load to ground',
  group('pmos',mos(430,140,true)+wire('M430 85V45')+text(430,27,'+5 V')+text(475,146,'pMOS',18,'start'))+
  group('nmos',mos(430,320)+wire('M430 375V402')+ground(430,402)+text(475,326,'nMOS',18,'start'))+
  group('gate',wire('M360 140H280V320H360 M280 230H120')+dot(280,230)+text(145,208,'VIN = 2.5 V'))+
  group('output',wire('M430 195V265 M430 230H625')+dot(430,230)+text(490,215,'VOUT')+resistor(625,230,625,385,'4 kΩ')+ground(625,385))+
  text(380,480,'IDp = IDn + IL     •     verify both operating regions',19),510);}
 function mosStructure(kind){
  const pinch=kind==='channel',process=kind==='process';
  return svg(pinch?'NMOS channel taper and pinch-off at the drain':process?'MOS geometry and oxide thickness determine device strength':'Insulated gate creates an inversion channel in a p-type body',
   group('body',`<rect x="90" y="180" width="580" height="165" rx="8" fill="#f7e3ed" stroke="#967b88"/>`+text(380,310,'p-type body')+text(380,338,'Body reference: VB = VS',16))+
   group('terminals',`<rect x="90" y="180" width="120" height="75" fill="#d5e9f8" stroke="#37627c"/><rect x="550" y="180" width="120" height="75" fill="#d5e9f8" stroke="#37627c"/>`+text(150,225,'n+ source')+text(610,225,'n+ drain')+wire('M150 180V110 M610 180V110')+text(150,93,'S')+text(610,93,'D'))+
   group('gate',`<rect x="210" y="155" width="340" height="25" fill="#fff5cf" stroke="#b59b40"/><rect x="210" y="123" width="340" height="32" fill="#a8bdc3" stroke="#37627c"/>`+wire('M380 123V70')+text(380,50,'Gate voltage VG')+text(380,144,'metal / polysilicon gate',16)+text(380,173,'oxide (tox)',13))+
   group('channel',`<path d="${pinch?'M210 181H550L210 210Z':'M210 181H550V199H210Z'}" fill="#0f8c82" opacity=".85"/>`+text(380,240,pinch?'Channel narrows toward D':'Mobile electrons form the channel',17))+
   group('geometry',wire('M210 367H550 M210 360v14 M550 360v14')+text(380,395,'Channel length L')+text(380,435,process?'Cox = εox / tox     •     kn = μn Cox (W/L)':pinch?'At pinch-off: VDS = VGS − Vt':'Oxide blocks ideal DC gate current; electric field controls charge',18)),465);
 }
 function mosRegions(){let out='';for(const [i,title,caption,path] of [[0,'Cutoff','VGS ≤ Vt',''],[1,'Triode','0 ≤ VDS < VOV','M275 155H465L465 177H275Z'],[2,'Saturation','VDS ≥ VOV','M520 155H710L520 185Z']]){
  const x=30+245*i;out+=group('region'+i,`<rect x="${x}" y="55" width="210" height="245" rx="12" fill="var(--panel,#fff)" stroke="#a8c6c6"/>`+text(x+105,88,title,21)+`<rect x="${x+10}" y="155" width="190" height="75" fill="#f7e3ed" stroke="#967b88"/><rect x="${x+40}" y="130" width="130" height="20" fill="#a8bdc3"/>`+(path?`<path d="${path}" fill="#0f8c82"/>`:'')+text(x+105,267,caption,17));}
  return svg('MOSFET cutoff, triode and saturation: channel pictures and region inequalities',out+text(380,347,'VOV = VGS − Vt',21)+text(380,389,'Choose the region before choosing the drain-current equation.',18),420);
 }
 function outputCurves(){let curves='';for(const ov of [1,2,3]){let d='';for(let i=0;i<=100;i++){const v=i/20,cur=v<ov?ov*v-v*v/2:ov*ov/2;d+=(i?'L':'M')+(90+v*112).toFixed(1)+' '+(355-cur*58).toFixed(1);}curves+=group('curve'+ov,`<path d="${d}" fill="none" stroke="${['','#159486','#2876ba','#b33e87'][ov]}" stroke-width="3"/>`+text(672,360-ov*ov/2*58,'VOV = '+ov+' V',16));}
  return svg('NMOS output characteristics with triode-to-saturation boundaries',wire('M90 65V355H670')+text(380,412,'Drain–source voltage VDS (V)')+text(90,39,'ID (mA)')+[0,1,2,3,4,5].map(v=>text(90+112*v,382,v,16)).join('')+[0,1,2,3,4,5].map(v=>text(65,360-v*58,v,16)).join('')+curves+text(380,19,'kn = 1 mA/V²; λ = 0',18),440);
 }
 function variableResistor(){return svg('Triode NMOS as a gate-controlled resistor at small drain-source voltage',
  group('device',mos(290,205)+wire('M290 150V85 M290 260V330')+text(290,65,'D')+text(290,355,'S')+wire('M220 205H90')+text(125,183,'VGS control'))+
  group('equivalent',text(400,210,'≈',44)+resistor(550,85,550,330,'rDS')+text(550,65,'D')+text(550,355,'S'))+
  group('condition',text(380,405,'Require |vDS| ≪ VOV; then rDS ≈ 1 / (kn VOV)',20)),440);}
 function diodeApplication(){return svg('LED current limiting with supply, resistor and forward drop',
  group('source',source(165,210,'5 V')+wire('M165 189V95H290 M165 231V340H590'))+
  group('resistor',resistor(290,95,490,95,'R = (5 − VF) / I'))+
  group('led',wire('M490 95H590V165 M568 165h44l-22 37Z M568 202h44 M590 202V340')+text(645,190,'LED',20)+wire('M620 160l25-20m-11 0h11v11 M625 185l25-20m-11 0h11v11')+text(400,285,'VF = 2 V; target I = 10 mA',20)+text(400,320,'R = 300 Ω; PR = I²R = 30 mW',19)),420);}
 function practical(){let sine='',clipped='';for(let i=0;i<=140;i++){const v=Math.sin(i/140*Math.PI*4);sine+=(i?'L':'M')+(80+i*4.2)+' '+(180-105*v);clipped+=(i?'L':'M')+(80+i*4.2)+' '+(180-75*Math.max(-1,Math.min(1,1.4*v)));}
  return svg('Op-amp output limits: requested sinusoid and rail-clipped output',wire('M70 45V330H700')+group('request',`<path d="${sine}" fill="none" stroke="#2876ba" stroke-width="3" stroke-dasharray="7 5"/>`+text(180,30,'Requested output',17))+
   group('rails',wire('M70 105H700 M70 255H700')+text(635,92,'Upper swing limit',16)+text(635,281,'Lower swing limit',16))+
   group('actual',`<path d="${clipped}" fill="none" stroke="#b33e87" stroke-width="4"/>`+text(550,30,'Delivered output',17))+text(380,385,'Also check peak slope: SRrequired = 2π f Vpk',20),420);
 }
 function smallSignal(kind){
  const b=kind==='bjt-model';return svg(b?'BJT hybrid-pi small-signal model':'MOSFET small-signal model with controlled current source and output resistance',
   group('input',wire('M100 120H230 M100 330H670')+text(98,95,b?'B':'G',20)+text(98,355,b?'E':'S',20)+text(150,210,b?'+ vπ −':'+ vgs −',19)+(b?resistor(230,120,230,330,'rπ'):text(235,245,'ig = 0',19)))+
   group('controlled',wire('M460 120H670 M460 120V175 M460 265V330')+`<path class="td-wire" d="M460 175l32 45-32 45-32-45Z"/>`+wire('M460 197v43m-7-10 7 10 7-10')+text(405,215,b?'gm vπ':'gm vgs',18,'end'))+
   group('output',resistor(620,120,620,330,'ro')+text(680,125,b?'C':'D',20)+text(550,385,'Set parameters from the DC bias point',18)),425);
 }
 function decomposition(){let s='';for(let i=0;i<2;i++){const x=240+370*i;s+=group(i?'ac':'dc',mos(x,220)+resistor(x,70,x,165,i?'RD':'RD')+text(x,45,i?'AC ground':'VDD')+(i?wire(`M${x} 70h-70`)+ground(x-70,70):'')+wire(`M${x} 275V335`)+ground(x,335)+wire(`M${x-70} 220H${x-160}`)+text(x-128,200,i?'vi':'VG + vi',18)+wire(`M${x} 145h60`)+text(x+65,135,i?'vo':'VD + vo',18)+text(x-40,395,i?'Midband AC model':'DC bias plus signal',20));}
  return svg('Separate a biased MOSFET circuit into its DC and midband small-signal descriptions',s,430);
 }
 function linearization(){let d='';for(let i=0;i<=100;i++){const x=i/100;d+=(i?'L':'M')+(95+x*540)+' '+(340-270*x*x);}
  return svg('Local linear approximation to a transistor transfer characteristic',wire('M80 45V350H675')+text(385,404,'Controlling voltage (relative to device threshold)',18)+text(100,28,'Device current',18)+
   group('curve',`<path d="${d}" fill="none" stroke="#2876ba" stroke-width="4"/>`)+
  group('tangent',wire('M250 344.4L620 122.4')+dot(419,243)+text(440,225,'Q',20)+text(540,90,'Slope = gm',20))+
   group('small',`<rect x="365" y="210" width="108" height="76" fill="#1aa093" fill-opacity=".12" stroke="#087c79" stroke-dasharray="5 5"/>`+text(260,295,'Small excursion',17)+text(400,440,'A larger excursion samples changing slope and produces distortion.',18)),470);
 }
 function cascade(){return svg('Two capacitively coupled common-source stages with interstage loading',
  group('first',mos(250,220)+text(250,30,'VDD')+resistor(250,50,250,165,'RD1')+wire('M250 275V350')+ground(250,350)+wire('M180 220H70')+text(105,200,'vi')+wire('M250 140H335')+dot(250,140)+text(160,410,'Stage 1: inverts',18))+
  group('coupling',wire('M335 118v44 M347 118v44 M347 140H430V220H500')+text(345,95,'Cc',18)+resistor(430,220,430,350,'RG2')+ground(430,350)+text(380,455,'Stage 2 input loads stage 1',19))+
  group('second',mos(570,220)+text(570,30,'VDD')+resistor(570,50,570,165,'RD2')+wire('M570 275V350')+ground(570,350)+wire('M570 140H680')+dot(570,140)+text(680,119,'vo')+resistor(680,140,680,350,'RL')+ground(680,350)+text(595,410,'Stage 2: inverts again',18)),490);}
 function commonSource(){return svg('Common-source signal circuit with source resistance, gate bias resistance and output load',
  group('input',source(100,250,'vsig')+wire('M100 229V165 M100 271V350')+ground(100,350)+resistor(100,165,270,165,'Rsig')+wire('M270 165H325V220H360')+dot(325,220)+resistor(325,220,325,350,'RG')+ground(325,350)+text(290,204,'vi',18))+
  group('device',mos(430,220)+wire('M430 275V350')+ground(430,350)+text(475,224,'nMOS',19,'start'))+
  group('output',wire('M430 60H500')+ground(500,60)+text(470,30,'Supply at AC ground',18)+resistor(430,60,430,165,'RD')+wire('M430 150H630')+dot(430,150)+text(630,130,'vo',20)+resistor(630,150,630,350,'RL')+ground(630,350))+
  text(380,415,'Gate input → drain output; the source is common (AC ground).',18)+text(380,455,'Av ≈ −gm (RD ∥ RL), with ro neglected',20),485);}
 const diagrams={mosBias,complementary,mosStructure,mosRegions,outputCurves,variableResistor,diodeApplication,practical,smallSignal,decomposition,linearization,cascade,commonSource};
 global.ElectronicCircuitsTopicDiagrams={render:(name,arg)=>{if(!diagrams[name])throw new Error('Unknown lesson diagram: '+name);return diagrams[name](arg);}};
})(window);
