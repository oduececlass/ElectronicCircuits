/* Shared learning sequence. Move existing activities; never replace their controls or state. */
(function(global){
 'use strict';
 const moduleKey=global.ElectronicCircuitsModuleFiles?.key;if(!moduleKey)return;
 const number=Number(moduleKey.replace('module','')),topics=global.ElectronicCircuitsLearningTopics?.[number];if(!topics)return;
 const storageKey='electronic_circuits.learning_path.'+moduleKey;let state={};
 try{state=JSON.parse(localStorage.getItem(storageKey)||'{}');}catch(_){}
 const paths=new Map(),stages=['Learn','Predict','Explore','Explain','Check'];
 const save=()=>localStorage.setItem(storageKey,JSON.stringify(state));
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
 const typeset=node=>{global.MathJax?.typesetPromise?.([node]).catch(()=>{});};
 function note(sectionId,kind,parent,prompt){
  const rec=state[sectionId][kind]||(state[sectionId][kind]={});const box=el('div','elp-task elp-note');box.dataset.noteKind=kind;
  box.append(el('h3','',kind==='prediction'?'Make a prediction':'Explain what changed'),el('p','',prompt));
  const editor=el('div','elp-note-placeholder');editor.contentEditable='true';editor.setAttribute('role','textbox');editor.setAttribute('aria-label',kind==='prediction'?'Your prediction':'Your explanation');editor.setAttribute('aria-multiline','true');box.append(editor);
  global.ElectronicCircuitsEquationInput.hydrate(editor,rec.workHtml,rec.work||'');
  global.ElectronicCircuitsEquationInput.attach(editor,{onChange:(text,html)=>{rec.work=text;rec.workHtml=html;save();}});
  global.ElectronicCircuitsHW2Canvas.mount(editor,{page:rec.canvasPage,onChange:page=>{rec.canvasPage=page;save();}});
  box.append(el('p','elp-note-help','Use text, equations or a sketch. Ctrl + Shift + Enter converts typed equations. Your work is saved with this module for instructor review.'));parent.append(box);
 }
 function checkpoint(id,topic,parent){
  const rec=state[id].check||(state[id].check={}),box=el('div','elp-check');
  if(topic.checkVersion&&rec.version!==topic.checkVersion){rec.version=topic.checkVersion;rec.correct=false;rec.independent=false;rec.feedback='This practice check has been updated. Recheck your answer and verification reasoning.';}
  box.append(el('div','elp-kicker','Independent practice'),el('h3','','Try a fresh example'),el('p','',topic.question));
  let concept;
  if(topic.concept){const label=el('label','',topic.concept.prompt);concept=el('select');concept.setAttribute('aria-label',topic.concept.prompt);concept.append(new Option('Choose your reasoning',''));topic.concept.options.forEach((text,i)=>concept.append(new Option(text,String(i))));concept.value=rec.concept??'';label.append(concept);box.append(label);concept.onchange=()=>{rec.concept=concept.value;rec.conceptText=concept.selectedOptions[0]?.textContent;rec.correct=false;rec.feedback='';save();paths.get(id)?.update();};}
  const label=el('label','','Your answer'),input=el('input');input.type='text';input.inputMode='decimal';input.autocomplete='off';input.value=rec.answer||'';input.setAttribute('aria-label','Practice answer in '+topic.unit);label.append(input,el('span','',topic.unit));box.append(label);
  const actions=el('div','elp-check-actions'),check=el('button','','Check answer'),reveal=el('button','','Show worked example');check.type=reveal.type='button';const status=el('p');status.setAttribute('role','status');const solution=el('div','elp-solution',topic.solution);solution.hidden=!rec.solutionOpen;
  const update=()=>{reveal.textContent=solution.hidden?'Show worked example':'Hide worked example';reveal.setAttribute('aria-expanded',String(!solution.hidden));if(rec.attempts)status.textContent=rec.correct?(rec.independent?'Correct. You solved this before viewing the example.':'Correct. Now explain the reasoning in your own words.'):(rec.feedback||'Try again. Check the sign, model assumptions and units.');paths.get(id)?.update();};
  input.oninput=()=>{rec.answer=input.value;rec.correct=false;status.textContent='';save();paths.get(id)?.update();};
  check.onclick=()=>{const raw=input.value.trim();const value=Number(raw);if(!raw||!Number.isFinite(value)){status.textContent='Enter a number in '+topic.unit+'. Scientific notation such as 1.2e-3 is supported.';return;}rec.answer=raw;rec.attempts=(rec.attempts||0)+1;const numeric=Math.abs(value-topic.answer)<=(topic.tolerance??Math.max(.0001,Math.abs(topic.answer)*.015));const reasoning=!concept||concept.value===String(topic.concept.correct);rec.correct=numeric&&reasoning;rec.feedback=concept&&!concept.value?'Choose the reasoning that verifies your answer.':!reasoning?topic.concept.feedback[Number(concept.value)]:!numeric?(value*topic.answer<0?'Check the reference direction: the sign of your answer is reversed.':topic.numericHint||'Check the calculation and enter the answer in '+topic.unit+'.'):'';if(rec.correct&&!rec.viewed)rec.independent=true;save();update();};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check.click();}};
  reveal.onclick=()=>{solution.hidden=!solution.hidden;rec.solutionOpen=!solution.hidden;if(!solution.hidden)rec.viewed=true;save();update();typeset(solution);};
  actions.append(check,reveal);box.append(actions,status,solution,el('p','elp-note-help','This is a practice check. It does not change the module assessment score. Record your method in Explain, then continue to the section assessment.'));parent.append(box);update();
 }
 const activitySelector='.sim-layout,[class*="-studio"],.walkthrough-shell,.walkthrough-stack,.walkthrough-replacement,.walkthrough-embed,.walkthrough-host,.module-walkthrough,.m6-wt-embed,.m8s-host,.lab,.m8-lab,[data-m8-studio],[data-m8-tool],.practice,.practical-checks,.m5-hr-card,.m5x,.ece-cs-card';
 const videoSelector='.lesson-video,.m1-video,.m3-video,.m4-video,.m5-video,.m6-video,.m7-video,.m8-video';
 const navSelector='.m5-sec-nav,.m7-sec-nav,.m8-sec-nav,.module-page-nav,nav[aria-label="Section navigation"]';
 function build(id,topic){
  const section=document.getElementById('view-'+id)||document.getElementById(id);if(!section)return;
  global.ElectronicCircuitsModuleFiles.rememberLayout?.(section);
  const rec=state[id]||(state[id]={}),heading=section.querySelector('h2,h3'),title=(heading?.textContent||id).trim();
  const original=[...section.children],path=el('div','elp');path.dataset.learningSection=id;
  const header=el('div','elp-header'),progress=el('span','elp-progress');header.append(el('h2','',title),progress);path.append(header);
  const tablist=el('div','elp-tabs');tablist.setAttribute('role','tablist');tablist.setAttribute('aria-label',title+' learning stages');path.append(tablist);
  const panes=stages.map((name,i)=>{const pane=el('div','elp-pane');pane.id='elp-'+number+'-'+id+'-'+i;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',pane.id+'-tab');pane.tabIndex=0;path.append(pane);return pane;});
  const tabs=stages.map((name,i)=>{const b=el('button','',(i+1)+'. '+name);b.type='button';b.id=panes[i].id+'-tab';b.setAttribute('role','tab');b.setAttribute('aria-controls',panes[i].id);b.onclick=()=>select(i);b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();let target=e.key==='Home'?0:e.key==='End'?4:(i+(e.key==='ArrowRight'?1:4))%5;select(target);tabs[target].focus();};tablist.append(b);return b;});
  const intro=el('article','elp-intro');intro.append(el('div','elp-kicker','Read the visual, then explain the mechanism'),el('h3','','The central idea'),el('p','',topic.idea));const eq=el('div','elp-key-equation','\\['+topic.eq+'\\]');intro.append(eq);
  panes[0].append(global.ElectronicCircuitsLearningVisuals.create(number,id,section),intro);
  // Keep original videos and direct YouTube links in Learn, with the player visible.
  section.querySelectorAll(videoSelector).forEach(video=>{if(video.closest('iframe'))return;if(video.tagName==='DETAILS')video.open=true;panes[0].append(video);});
  const nav=[];let followsActivity=false;
  for(const node of original){
   if(node.parentElement!==section||node.matches('script,style'))continue;
   if(node.matches(navSelector)){nav.push(node);continue;}
   if(node.matches('.ece-sec-nb')){panes[3].append(node);continue;}
   if(node.matches('.ece-poe')){panes[1].append(node);continue;}
   if(node.matches('.learning-flow')){node.hidden=true;panes[0].append(node);continue;}
   if(node.matches('.section-title,.chapter-head,.m7-sec-head,.sectionhead,.practice-transition')&&!node.querySelector('button,input,select,canvas,iframe')){
    if(node.contains(heading)){header.replaceChild(node,header.firstChild);continue;}
    const nextContent=original.slice(original.indexOf(node)+1).find(item=>!item.matches('.section-title,.practice-transition,script,style'));
    (nextContent&&(nextContent.matches(activitySelector)||nextContent.querySelector('input,canvas,iframe'))?panes[2]:panes[0]).append(node);continue;
   }
   const lesson=node.matches('.lesson,.theory-panel,.beginner,.m8-theory,.source-figure,.ece-plate-card,.concept-circuit-card,.opamp-foundation-card,.ece-ref-drawer');
   const interactive=node.matches(activitySelector)||node.querySelector(activitySelector+',input,select,canvas,iframe')||(!lesson&&node.querySelector('button'))||(followsActivity&&node.matches('.good,.note,.hint,.practice-transition'));
   (interactive?panes[2]:panes[0]).append(node);
   followsActivity=!!interactive;
  }
  const exploreIntro=el('div','elp-task');exploreIntro.append(el('div','elp-kicker','Test one change at a time'),el('h3','','Compare prediction with evidence'),el('p','',topic.predict),el('p','','Use the activity below to test your reasoning. Record the starting conditions, one change, and the observed result. For a worked circuit, attempt the next step before revealing its solution.'));panes[2].prepend(exploreIntro);
  if(panes[2].children.length===1){const reference=panes[0].querySelector('.lesson,.theory-panel,.wx,.practical-checks,article.practice');if(reference)panes[2].append(reference);else panes[2].append(el('p','elp-task','Work through the circuit or device example in Learn, then solve the fresh example in Check. Show the assumptions, equation and units in Explain.'));}
  note(id,'prediction',panes[1],topic.predict);
  const explainIntro=el('div','elp-task');explainIntro.append(el('h3','','Connect the model to your evidence'),el('p','','State whether the result supported your prediction. Include a labeled equation or sketch, one numerical observation with units, and the assumption that limits your conclusion.'));panes[3].prepend(explainIntro);
  checkpoint(id,topic,panes[4]);
  const next=el('div','elp-next'),back=el('button','','Previous stage'),forward=el('button','','Next: Predict');back.type=forward.type='button';next.append(back,forward);path.append(next);
  let selected=0;
  function select(i){selected=i;rec.tab=i;save();panes.forEach((p,j)=>{p.hidden=i!==j;tabs[j].setAttribute('aria-selected',String(i===j));tabs[j].tabIndex=i===j?0:-1;});back.disabled=i===0;forward.disabled=i===4;forward.textContent=i===4?'End of section':'Next: '+stages[i+1];typeset(panes[i]);requestAnimationFrame(()=>{global.dispatchEvent(new Event('resize'));});}
  back.onclick=()=>{select(Math.max(0,selected-1));path.scrollIntoView({block:'start'});tabs[selected].focus({preventScroll:true});};forward.onclick=()=>{select(Math.min(4,selected+1));path.scrollIntoView({block:'start'});tabs[selected].focus({preventScroll:true});};
  const api={section,panes,select,update:()=>{progress.textContent=rec.check?.correct?'Practice check: correct':'Learn → Predict → Explore → Explain → Check';}};paths.set(id,api);
  section.append(path,...nav);api.update();select(Number.isInteger(rec.tab)&&rec.tab>=0&&rec.tab<5?rec.tab:0);
 }
 function collectNotebooks(){
  for(const [id,api] of paths){
   for(const notebook of api.section.querySelectorAll('.ece-sec-nb'))if(notebook.parentElement!==api.panes[3])api.panes[3].append(notebook);
   // Existing POE controls stay in their original activity to retain control-lock relationships.
   if(!api.panes[3].querySelector('.ece-sec-nb,.elp-note'))note(id,'explanation',api.panes[3],'Use an equation, a sketch and a measured or calculated value to explain your result. State the operating-region or model assumptions.');
  }
 }
 async function boot(){
  if(!global.ElectronicCircuitsEquationInput||!global.ElectronicCircuitsHW2Canvas){setTimeout(boot,50);return;}
  Object.entries(topics).forEach(([id,topic])=>build(id,topic));collectNotebooks();
  global.ElectronicCircuitsLearningPath.ready=true;
  let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;for(const [,api] of paths)for(const nb of api.section.querySelectorAll('.ece-sec-nb'))if(nb.parentElement!==api.panes[3])api.panes[3].append(nb);});}).observe(document.body,{subtree:true,childList:true});
  document.dispatchEvent(new CustomEvent('electronic_circuits:learning-ready'));typeset(document.querySelector('main')||document.body);
 }
 global.ElectronicCircuitsLearningPath={ready:false,state:()=>JSON.parse(JSON.stringify(state)),sections:()=>[...paths.keys()],select:(id,stage)=>paths.get(id)?.select(stage)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})(window);
