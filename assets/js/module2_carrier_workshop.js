/* A prediction-first material workshop. No charts, axes, bars or slider dashboard. */
(function(){
 'use strict';
 const KEY='electronic_circuits.carrier.activity.module2',$=id=>document.getElementById(id);
 let state={},current=null,signature='';try{state=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(_){}
 const save=()=>localStorage.setItem(KEY,JSON.stringify(state));
 const sci=v=>Number(v).toExponential(3).replace(/e([+-]?\d+)/,(_,e)=>' × 10<sup>'+Number(e)+'</sup>');
 const signatureOf=s=>[s.T,s.ND,s.NA,s.mun,s.mup].join('|');
 function values(net,ni){const major=(Math.abs(net)+Math.hypot(net,2*ni))/2,minor=ni*(ni/major);return net>=0?[major,minor]:[minor,major];}
 function diagram(){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 310" role="img" aria-label="Fixed ionized donors and acceptors in silicon, with mobile electrons and holes. Symbols illustrate roles, not particle counts.">
 <title>Fixed ions and mobile carriers have different roles</title>
 <rect x="12" y="14" width="736" height="280" rx="22" fill="var(--panel2)" stroke="var(--line)"/>
 <g stroke="var(--line)" stroke-width="2"><path d="M95 88H665M95 155H665M95 222H665M95 88V222M190 88V222M285 88V222M380 88V222M475 88V222M570 88V222M665 88V222"/></g>
 <g fill="var(--panel)" stroke="var(--muted)" stroke-width="1.5"><circle cx="95" cy="88" r="10"/><circle cx="190" cy="88" r="10"/><circle cx="285" cy="88" r="10"/><circle cx="380" cy="88" r="10"/><circle cx="475" cy="88" r="10"/><circle cx="570" cy="88" r="10"/><circle cx="665" cy="88" r="10"/><circle cx="95" cy="155" r="10"/><circle cx="285" cy="155" r="10"/><circle cx="380" cy="155" r="10"/><circle cx="475" cy="155" r="10"/><circle cx="665" cy="155" r="10"/><circle cx="95" cy="222" r="10"/><circle cx="190" cy="222" r="10"/><circle cx="285" cy="222" r="10"/><circle cx="380" cy="222" r="10"/><circle cx="475" cy="222" r="10"/><circle cx="570" cy="222" r="10"/><circle cx="665" cy="222" r="10"/></g>
 <circle cx="190" cy="155" r="29" fill="#ddf4ec" stroke="#087b65" stroke-width="3"/><circle cx="570" cy="155" r="29" fill="#fff0d9" stroke="#956000" stroke-width="3"/>
 <g font-family="system-ui,sans-serif" text-anchor="middle" font-size="21" font-weight="600"><text x="190" y="162" fill="#08614f">D⁺</text><text x="570" y="162" fill="#815000">A⁻</text></g>
 <circle cx="317" cy="119" r="20" fill="#126ab7"/><text x="317" y="126" fill="white" text-anchor="middle" font-family="system-ui" font-size="24">−</text>
 <circle cx="443" cy="195" r="20" fill="var(--panel)" stroke="#b52370" stroke-width="3"/><text x="443" y="202" fill="#b52370" text-anchor="middle" font-family="system-ui" font-size="24">+</text>
 <g font-family="system-ui,sans-serif" text-anchor="middle" font-size="17" fill="var(--ink)"><text x="190" y="49">Ionized donor: fixed</text><text x="570" y="49">Ionized acceptor: fixed</text><text x="317" y="79">Electron: mobile</text><text x="443" y="247">Hole: mobile</text><text x="380" y="280" font-size="14" fill="var(--muted)">Silicon lattice · symbols show roles, not numbers or concentrations</text></g></svg>`;}
 function typeset(el){window.MathJax?.typesetPromise?.([el]).catch(()=>{});}
 function render(s){
  if(!s.n)return;current=s;const next=signatureOf(s);
  if(next!==signature){signature=next;if(state.signature!==next){state={signature:next,prediction:'',attempts:0,revealed:false};save();}}
  const fields={recipeDonors:s.ND,recipeAcceptors:s.NA,recipeTemp:s.T,recipeElectronMobility:s.mun,recipeHoleMobility:s.mup};
  for(const [id,value]of Object.entries(fields))if(document.activeElement!==$(id))$(id).value=id==='recipeDonors'||id==='recipeAcceptors'?value.toExponential(2):value;
  $('recipeCaption').innerHTML=`At <b>${s.T} K</b>, add <b>${sci(s.ND)} donors/cm³</b> and <b>${sci(s.NA)} acceptors/cm³</b>. Both dopant species remain fixed in the lattice.`;
  document.querySelectorAll('[data-carrier-predict]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.carrierPredict===state.prediction)));
  $('carrierReveal').disabled=!state.attempts;$('carrierReveal').textContent=state.revealed?'Hide the charge balance':'Reveal the charge balance';
  $('carrierReasoning').hidden=!state.revealed;
  const expected=s.n>s.p?'electrons':s.p>s.n?'holes':'equal';
  $('carrierPredictionFeedback').textContent=state.attempts?(state.correct?'Your prediction matches the equilibrium model.':'Revisit the balance: donors contribute positive fixed ions; acceptors contribute negative fixed ions. Mobile charge must balance them.'):'Choose a prediction, then check it. The numerical solution stays hidden until you attempt the question.';
  $('carrierStory').innerHTML=`<span class="carrier-step-tag">What this recipe produces</span><h3>${s.ND===s.NA?'Compensated silicon: both carriers remain':s.ND>s.NA?'Donors exceed acceptors: electrons are the majority':'Acceptors exceed donors: holes are the majority'}</h3><p>${s.ND===s.NA?'The fixed donor and acceptor charges balance. Thermal generation still supplies electrons and holes, so n = p = nᵢ. Equal doping does not mean there are no carriers, and it does not mean the silicon is undoped.':`The excess fixed ${s.ND>s.NA?'positive donor':'negative acceptor'} charge is balanced by excess mobile ${expected}. The minority carrier concentration is small but nonzero.`}</p>`;
  $('carrierLedger').innerHTML=`<article><h4>1. Count the net fixed charge</h4><p>Donors minus acceptors</p><strong>N<sub>D</sub> − N<sub>A</sub> = ${sci(s.ND-s.NA)} cm⁻³</strong><p>Charge neutrality requires n − p to have exactly this value.</p></article><article><h4>2. Keep both carriers</h4><p>Use neutrality together with np = nᵢ².</p><p class="carrier-electron">n = <b>${sci(s.n)} cm⁻³</b></p><p class="carrier-hole">p = <b>${sci(s.p)} cm⁻³</b></p><p>nᵢ = ${sci(s.ni)} cm⁻³ at ${s.T} K.</p></article><article><h4>3. Connect carriers to conduction</h4><p>σ = q(nμ<sub>n</sub> + pμ<sub>p</sub>)</p><strong>σ = ${sci(s.sigma)} S/cm</strong><p>ρ = ${sci(s.rho)} Ω·cm</p><p>Mobility changes conduction; it does not change n or p in this model.</p></article>`;
  $('carrierDerivation').textContent=String.raw`\[\Delta=N_D-N_A,\quad M=\frac{|\Delta|+\sqrt{\Delta^2+4n_i^2}}{2},\quad m=\frac{n_i^2}{M}.\]`;
  $('carrierDerivationMeaning').textContent='For donor excess, n = M and p = m. For acceptor excess, p = M and n = m. At equal doping, M = m = nᵢ. This form avoids subtracting nearly equal large numbers.';
  $('carrierModelLimit').textContent=Math.abs(s.ef)>.5?'At this setting, the estimated Fermi level is near a band edge. The nondegenerate approximation may be inaccurate.':'';
  $('carrierChallenge').textContent=s.ND===s.NA?'Next experiment: keep donors and acceptors equal and raise temperature. Predict whether both carrier populations rise or fall.':'Next experiment: choose “Match acceptors to donors.” Predict what happens to the majority and minority populations before revealing the new solution.';
  if(state.revealed)typeset($('carrierReasoning'));
 }
 function init(){
  const shell=document.querySelector('#view-carriers .sim-shell');if(!shell)return;
  // Keep original model controls and reporting targets for compatible coursework restore.
  const model=document.createElement('div');model.hidden=true;model.className='carrier-model-storage';model.append(...shell.childNodes);shell.append(model);shell.classList.add('carrier-workshop');
  model.querySelector('.carrier-latex-grid')?.remove();
  const activity=document.createElement('div');activity.className='carrier-workshop-body';activity.innerHTML=`
  <header class="carrier-workshop-header"><span class="carrier-step-tag">Material workshop · predict, then explain</span><h2>Build a semiconductor. Explain its charge.</h2><p>Choose a recipe, identify which carriers should dominate, then check the balance. No graphs are needed.</p></header>
  <section class="carrier-recipe"><h3><span class="carrier-step">1</span> Choose a material recipe</h3><div class="carrier-case-buttons"><button type="button" data-carrier-case="donors">More donors</button><button type="button" data-carrier-case="acceptors">More acceptors</button><button type="button" data-carrier-case="balanced">Match acceptors to donors</button></div>
  <div class="carrier-recipe-fields"><label>Donors N<sub>D</sub> (cm⁻³)<input id="recipeDonors" type="text" inputmode="decimal" spellcheck="false"></label><label>Acceptors N<sub>A</sub> (cm⁻³)<input id="recipeAcceptors" type="text" inputmode="decimal" spellcheck="false"></label><label>Temperature (K)<input id="recipeTemp" type="number" min="250" max="450" step="1"></label><button type="button" id="carrierApply">Use this recipe</button></div><p class="carrier-recipe-help">Enter concentrations in scientific notation, such as 1e16. Supported range: 1e6–1e19 cm⁻³; temperature: 250–450 K.</p><p id="carrierRecipeError" role="status"></p></section>
  <div class="carrier-discovery"><section class="carrier-material-scene"><h3>Inside the material</h3><p id="recipeCaption"></p>${diagram()}<div class="carrier-role-notes"><p><b>Donor → D⁺ + electron.</b> The ion stays in the lattice; the electron can move.</p><p><b>Acceptor → A⁻ + hole.</b> Capturing a bonding electron leaves a mobile hole.</p></div></section>
  <section class="carrier-prediction"><h3><span class="carrier-step">2</span> Predict the carrier balance</h3><p>At equilibrium, which population will be larger?</p><div class="carrier-prediction-options" role="group" aria-label="Predict majority carriers"><button type="button" data-carrier-predict="electrons">Electrons: n &gt; p</button><button type="button" data-carrier-predict="holes">Holes: p &gt; n</button><button type="button" data-carrier-predict="equal">Equal: n = p</button></div><button type="button" id="carrierCheckPrediction">Check prediction</button><p id="carrierPredictionFeedback" role="status"></p><button type="button" id="carrierReveal" disabled>Reveal the charge balance</button></section></div>
  <section id="carrierReasoning" hidden><div id="carrierStory"></div><div id="carrierLedger" class="carrier-ledger"></div><details class="carrier-calculation"><summary>See the exact calculation and model assumptions</summary><div id="carrierDerivation"></div><p id="carrierDerivationMeaning"></p><p>Assume thermal equilibrium, complete ionization and nondegenerate silicon. The approximate nᵢ(T) model equals 10¹⁰ cm⁻³ at 300 K. Mobility is specified independently of doping.</p><p id="carrierModelLimit"></p><div class="carrier-mobility-fields"><label>Electron mobility (cm²/V·s)<input id="recipeElectronMobility" type="number" min="100" max="1600" step="10"></label><label>Hole mobility (cm²/V·s)<input id="recipeHoleMobility" type="number" min="50" max="700" step="10"></label><button type="button" id="carrierApplyMobility">Update mobilities</button></div><p id="carrierMobilityError" role="status"></p></details><p id="carrierChallenge" class="carrier-next-experiment"></p><p>Record your equation, result with units, and explanation in the <b>Explain</b> canvas.</p></section>`;
  shell.append(activity);
  const inputValue=id=>Number($(id).value.trim());
  function applyRecipe(){
   const nd=inputValue('recipeDonors'),na=inputValue('recipeAcceptors'),t=inputValue('recipeTemp');
   if(![nd,na,t].every(Number.isFinite)||nd<1e6||nd>1e19||na<1e6||na>1e19||t<250||t>450){$('carrierRecipeError').textContent='Use concentrations from 1e6 to 1e19 cm⁻³ and a temperature from 250 to 450 K.';return;}
   $('carrierRecipeError').textContent='';$('ndExp').value=Math.log10(nd);$('naExp').value=Math.log10(na);$('carT').value=t;updateCarriers();
  }
  // Number controls retain arbitrary log values; there is no visible slider UI.
  for(const id of ['ndExp','naExp','carT','mun','mup']){$(id).type='number';$(id).step='any';}
  $('carrierApply').onclick=applyRecipe;
  for(const id of ['recipeDonors','recipeAcceptors','recipeTemp'])$(id).onkeydown=e=>{if(e.key==='Enter')applyRecipe();};
  document.querySelectorAll('[data-carrier-case]').forEach(b=>b.onclick=()=>{const kind=b.dataset.carrierCase;if(kind==='balanced')$('naExp').value=$('ndExp').value;else{$('ndExp').value=kind==='donors'?16:8;$('naExp').value=kind==='donors'?8:16;}$('carrierRecipeError').textContent='';updateCarriers();});
  document.querySelectorAll('[data-carrier-predict]').forEach(b=>b.onclick=()=>{state.prediction=b.dataset.carrierPredict;state.attempts=0;state.revealed=false;state.correct=false;save();render(current);});
  $('carrierCheckPrediction').onclick=()=>{if(!state.prediction){$('carrierPredictionFeedback').textContent='Choose electrons, holes, or equal populations first.';return;}const expected=current.ND===current.NA?'equal':current.ND>current.NA?'electrons':'holes';state.attempts=(state.attempts||0)+1;state.correct=state.prediction===expected;save();render(current);};
  $('carrierReveal').onclick=()=>{state.revealed=!state.revealed;save();render(current);};
  $('carrierApplyMobility').onclick=()=>{const n=inputValue('recipeElectronMobility'),p=inputValue('recipeHoleMobility');if(![n,p].every(Number.isFinite)||n<100||n>1600||p<50||p>700){$('carrierMobilityError').textContent='Use electron mobility 100–1600 and hole mobility 50–700 cm²/(V·s).';return;}$('carrierMobilityError').textContent='';$('mun').value=n;$('mup').value=p;state.signature=[current.T,current.ND,current.NA,n,p].join('|');save();updateCarriers();};
  // Preserve prior material state on reload; portable imports restore model controls as well.
  if(state.signature){const v=state.signature.split('|').map(Number);if(v.length===5&&v.every(Number.isFinite)&&v[1]>0&&v[2]>0){$('carT').value=v[0];$('ndExp').value=Math.log10(v[1]);$('naExp').value=Math.log10(v[2]);$('mun').value=v[3];$('mup').value=v[4];}}
  window.Module2CarrierViews={renderPopulations:render,renderEnergy:()=>{},values};window.Module2CarrierWorkshop={state:()=>JSON.parse(JSON.stringify(state))};updateCarriers();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
