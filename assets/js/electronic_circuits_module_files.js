/* Portable coursework for Modules 1.1–8.1. Only module work is exported. */
(function(root){
 'use strict';
 const number=Number(document.currentScript.dataset.module),key='module'+number;
 const storeKeys=['electronic_circuits_eval_mod_v2_'+key,'electronic_circuits_poe_v1_'+key,'electronic_circuits_poe_v1_m'+number,'electronic_circuits.module'+number+'.knowledgeCheck.v1','electronic_circuits.canvas_notes.'+key];
 if(number===2)storeKeys.push('electronic_circuits.learning.module2','electronic_circuits.carrier.activity.module2');
 else storeKeys.push('electronic_circuits.learning_path.'+key);
 storeKeys.push('electronic_circuits.activity.'+key);
 const Identity=root.ElectronicCircuitsIdentity,Activity=root.ElectronicCircuitsActivity;
 const clone=value=>JSON.parse(JSON.stringify(value));
 let controller=null,journal=[],frameStates={},circuits=[],evidence={},frameEvidence={};
 const requests=new Map();let requestCount=0;
 const framesToRestore=new Set();
 Activity?.start(key);
 const excluded='.elp-topic-visual,.elp-tabs,.elp-next,.elp-check,.elp-note,.elp-visual,.m2-path-check,.m2-path-tabs,.m2-path-next,.m2-path-pane > textarea,.module-hw-canvas,.ece-sec-nb,.ece-eval-backdrop,.ece-ai-panel,.ece-ai-backdrop,.ece-poe,.hw-submission,.module-files,.module-files-dialog,[role="dialog"]';
 function safeControl(el){
  if(!el||el.closest(excluded)||el.type==='password'||el.type==='file'||el.type==='hidden')return false;
  if(/api|token|modelSelect|provider|aiSetting|chat/i.test(el.id||''))return false;
  return !!el.closest('main,section.view,.chapter,[data-m8-studio],[data-m8-tool],.view');
 }
 function locator(el){
  if(el.id)return '#'+CSS.escape(el.id);
  const parts=[];while(el&&el!==document.body){
   if(el.id){parts.unshift('#'+CSS.escape(el.id));break;}
   let part=el.localName;const siblings=[...el.parentElement.children].filter(s=>s.localName===el.localName);
   if(siblings.length>1)part+=':nth-of-type('+(siblings.indexOf(el)+1)+')';parts.unshift(part);el=el.parentElement;
  }return parts.join(' > ');
 }
 function record(action){
  const last=journal[journal.length-1];
  if(action.type==='input'&&last?.type==='input'&&last.selector===action.selector)journal[journal.length-1]=action;
  else journal.push(action);
 }
 document.addEventListener('input',event=>{
  const el=event.target;if(!safeControl(el)||!el.matches('input,select,textarea'))return;
  record({type:'input',selector:locator(el),value:el.value,checked:el.checked});
 },true);
 document.addEventListener('change',event=>{
  const el=event.target;if(!safeControl(el)||!el.matches('select,input[type=radio],input[type=checkbox]'))return;
  record({type:'change',selector:locator(el),value:el.value,checked:el.checked});
 },true);
 function safeButton(el){
  return safeControl(el)&&!el.closest('.quiz-q,.quiz-item,.quizq,#quizBox,#quizContainer')&&
   !/save|download|export|submit|print|open.*studio|circuit.*json|upload|load.*file|tutor|chat|clear.*all/i.test(el.textContent+' '+el.id+' '+el.getAttribute('onclick'));
 }
 document.addEventListener('click',event=>{
  const el=event.target.closest('button');if(el&&safeButton(el))record({type:'click',selector:locator(el)});
 },true);
 function frameId(frame,index){return frame.id||frame.getAttribute('data-wt-frame')||frame.getAttribute('data-src-id')||'frame-'+index;}
 function frames(){return [...document.querySelectorAll('iframe')].filter(f=>f.hasAttribute('srcdoc')||f.matches('[data-wt-frame],[data-src-id],[data-m6-wt-b64],.walkthrough-frame')||f.closest('.walkthrough-host'));}
 function captureFrames(){frames().forEach((frame,index)=>{try{const api=frame.contentWindow.ElectronicCircuitsWalkthrough;if(api)frameStates[frameId(frame,index)]=api.getState();}catch(_){}});return clone(frameStates);}
 function restoreFrames(){frames().forEach((frame,index)=>{const id=frameId(frame,index),saved=frameStates[id];if(saved&&framesToRestore.has(id)){frame.contentWindow.postMessage({type:'electronic_circuits-walkthrough-restore',state:saved},'*');}});}
 root.addEventListener('message',event=>{
  if(!['electronic_circuits-walkthrough-state','electronic_circuits-walkthrough-capture'].includes(event.data?.type))return;
  const list=frames(),index=list.findIndex(f=>f.contentWindow===event.source);if(index<0)return;
  const frame=list[index],id=frameId(frame,index);
  if(frameStates[id]&&framesToRestore.has(id)&&event.data.ready){frame.contentWindow.postMessage({type:'electronic_circuits-walkthrough-restore',state:frameStates[id]},'*');return;}
  if(event.data.restored)framesToRestore.delete(id);
  if(event.data.state)frameStates[id]=event.data.state;
  if(event.data.images)frameEvidence[id]=event.data.images;
  const request=requests.get(event.data.requestId);if(request){requests.delete(event.data.requestId);request.complete();}
  if(event.data.ready||event.data.restored)for(const [requestId,waiting] of requests){if(waiting.frame===frame)frame.contentWindow.postMessage({type:'electronic_circuits-walkthrough-get-'+waiting.type,requestId},'*');}
 });
 async function requestFrames(type='state',list=frames()){
  await Promise.all(list.filter(f=>f.src||f.hasAttribute('srcdoc')).map(frame=>new Promise((resolve,reject)=>{
   const requestId='module-'+(++requestCount),timer=setTimeout(()=>{requests.delete(requestId);reject(new Error('A walkthrough is still loading. Wait for it to open, then save again.'));},8000);
   requests.set(requestId,{frame,type,complete:()=>{clearTimeout(timer);resolve();}});
   frame.contentWindow.postMessage({type:'electronic_circuits-walkthrough-get-'+type,requestId},'*');
  })));
 }
 document.addEventListener('load',event=>{if(event.target.tagName==='IFRAME')setTimeout(restoreFrames,50);},true);
 function controls(){return [...document.querySelectorAll('input,select,textarea')].filter(safeControl).map(el=>({selector:locator(el),value:el.value,checked:el.checked,label:el.getAttribute('aria-label')||el.closest('label')?.textContent.trim().slice(0,100)||el.id}));}
 function snapshot(){
  return {version:1,moduleKey:key,identity:Identity?.publicView(Identity.get())||null,layout:root.ElectronicCircuitsLearningPath?.ready?'learning-path-v1':'original',storage:Object.fromEntries(storeKeys.map(k=>[k,localStorage.getItem(k)])),journal:clone(journal),controls:controls(),walkthroughs:captureFrames(),circuits:clone(circuits),evidence:clone(evidence),
   activeView:document.querySelector('section.view.active,.chapter.is-active,.view.active')?.id||'',
   studios:[...document.querySelectorAll('[data-m8-studio],[data-m8-tool]')].filter(el=>el.ecePortable).map(el=>({selector:locator(el),state:el.ecePortable.getState()}))};
 }
 function decodeSpecial(value){if(value==='__ECE_INFINITY__')return Infinity;if(Array.isArray(value))return value.map(decodeSpecial);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decodeSpecial(v)]));return value;}
 function encodeSpecial(value){return JSON.parse(JSON.stringify(value,(_,v)=>v===Infinity?'__ECE_INFINITY__':v));}
 function readPoe(){
  // Modules 2, 4 and 6 have an older inline POE controller using mN.
  let current={},legacy={};try{current=JSON.parse(localStorage.getItem(storeKeys[1])||'{}');legacy=JSON.parse(localStorage.getItem(storeKeys[2])||'{}');}catch(_){}
  return [2,4,6].includes(number)?{...current,...legacy}:{...legacy,...current};
 }
 function report(workspace){
  const sections=[];
  for(const [id,walk] of Object.entries(workspace.walkthroughs||{})){
   const answers=(walk.learn||[]).map((a,i)=>{
    const lines=[];
    if(a.answer)lines.push('Value: '+a.answer);
    if(a.work)lines.push('Written work (instructor review): '+a.work);
    if(a.reasonChoice)lines.push('Verification conclusion: '+a.reasonChoice);
    if(a.work || a.viewed || a.hintUsed || a.reasonRecorded){
     lines.push('Evidence: '+(a.correct?'numeric value checked':'numeric value not checked')+(a.hintUsed?'; hints used':'')+(a.viewed?'; solution viewed':'')+(a.reasonRecorded?'; reasoning recorded, not automatically graded':''));
    }
    return lines.length?`Step ${i+1}:\n${lines.join('\n')}`:'';
   }).filter(Boolean);
   const params=Object.entries(walk.values||{}).map(([k,v])=>k+' = '+v).join('; ');
   if(answers.length)sections.push({sectionId:'walk-'+id,title:walk.title||'Walkthrough work',essay:params+'\n\n'+answers.join('\n')});
  }
  const quiz=workspace.storage['electronic_circuits.module'+number+'.knowledgeCheck.v1'];
  if(quiz){
   const saved=JSON.parse(quiz),answers=Array.isArray(saved)?saved:saved.answers||[],cards=[...document.querySelectorAll('.quiz-q,.quiz-item,.quizq')];
   const lines=answers.map((choice,index)=>{
    if(!Number.isInteger(choice))return '';
    const option=cards[index]?.querySelectorAll('button.choice,input[type=radio]')[choice];
    return 'Question '+(index+1)+' — option '+(choice+1)+': '+(option?.closest('label')?.textContent||option?.textContent||option?.value||'').trim();
   }).filter(Boolean);
   if(lines.length)sections.push({sectionId:'quiz-record',title:'Knowledge check responses',essay:lines.join('\n')});
  }
  const changed=[...new Set(journal.filter(x=>x.type!=='click').map(x=>x.selector))];
  const params=workspace.controls.filter(c=>changed.includes(c.selector)).map(c=>(c.label||c.selector)+': '+c.value);
  if(params.length)sections.push({sectionId:'simulation-settings',title:'Saved simulation settings',essay:params.join('\n')});
  if(circuits.length)sections.push({sectionId:'circuit-projects',title:'Attached circuit projects',essay:circuits.map(c=>c.name).join('\n')+'\nThe editable projects are included in the JSON.'});
  return sections;
 }
 /* Locked identity + activity record go into every saved file and onto the final PDF. */
 async function addIdentityAndActivity(payload){
  const who=Identity?.get()||null,typed=payload.student||{};
  if(who){payload.student={...payload.student,name:who.name,id:who.id};payload.identity=Identity.publicView(who);}
  if(!Activity)return;
  const titles=Object.fromEntries((payload.sectionSubmissions||[]).map(s=>[s.sectionId,s.title]));
  const rep=await Activity.report(titles);
  payload.activity={...rep.record,chain:rep.chain};
  payload.activityRecord={title:'Activity record',lines:[...(!who&&(typed.name||typed.id)?['Student: '+(typed.name||'—')+' · ID '+(typed.id||'—'),'']:[]),...(who?['Student: '+who.name+' · ID '+who.id,'Workspace '+who.workspaceId+' · identity locked '+new Date(who.lockedAt).toLocaleString(),...(who.changes||[]).map(c=>'Name/ID changed by instructor code '+new Date(c.at).toLocaleString()+': '+c.from+' → '+c.to),'']:[]),...rep.lines]};
  payload.footerNote=(who?'ID '+who.id+' · workspace '+String(who.workspaceId).slice(0,8)+' · ':typed.id?'ID '+typed.id+' · ':'')+'log '+rep.chain.head.slice(0,12);
 }
 async function enrich(payload){
  if(payload.moduleKey!==key)return payload;
  await requestFrames();
  const workspace=encodeSpecial(snapshot());
  payload=clone(payload);payload.portableState={...payload.portableState,workspace,poeStorage:readPoe()};
  await addIdentityAndActivity(payload);
  payload.reportSections=report(workspace);
  if(number===2){
   const learning=JSON.parse(workspace.storage['electronic_circuits.learning.module2']||'{}');
   const responses=Object.entries(learning).filter(([id,r])=>r&&typeof r==='object'&&(r.answer||r.text||r.attempts||r.viewed)).map(([id,r])=>id+': '+(r.answer||r.text||'No response')+(r.attempts?' | attempts: '+r.attempts:'')+(r.correct?' | checked correct':'')+(r.independent?' | solved before viewing solution':'')+(r.viewed?' | worked solution viewed':''));
   if(responses.length)payload.reportSections.push({sectionId:'module2-learning-checks',title:'Learning checkpoints and transfer problems',essay:responses.join('\n\n')});
   const material=JSON.parse(workspace.storage['electronic_circuits.carrier.activity.module2']||'{}');
   if(material.prediction)payload.reportSections.push({sectionId:'module2-material-prediction',title:'Material workshop prediction',essay:'Recipe (T, ND, NA, electron mobility, hole mobility): '+material.signature+'\nPrediction: '+material.prediction+'\nAttempts: '+(material.attempts||0)+'\nChecked correct: '+!!material.correct+'\nCharge balance revealed: '+!!material.revealed});
  }
  payload.portableState.pages={...payload.portableState.pages};
  const learningPath=JSON.parse(workspace.storage['electronic_circuits.learning_path.'+key]||'{}');
  for(const [id,rec] of Object.entries(learningPath)){
   for(const kind of ['prediction','explanation']){
    const work=rec[kind];if(!work?.work&&!work?.canvasPage)continue;
    const sectionId='learning-'+id+'-'+kind;
    payload.reportSections.push({sectionId,title:id+' — '+kind,essay:work.work||'',essayHtml:work.workHtml||''});
    payload.portableState.pages[sectionId]=work.canvasPage||{width:720,bg:'plain'};
   }
   if(rec.check?.attempts||rec.check?.viewed){
    const c=rec.check;
    payload.reportSections.push({sectionId:'learning-'+id+'-check',title:id+' — practice check (ungraded)',essay:'Answer: '+(c.answer||'No answer')+(c.conceptText?'\nVerification reasoning: '+c.conceptText:'')+'\nAttempts: '+(c.attempts||0)+'\nCorrect: '+!!c.correct+'\nSolved before viewing example: '+!!c.independent+'\nWorked example viewed: '+!!c.viewed});
   }
  }
  const notebook=JSON.parse(workspace.storage[storeKeys[0]]||'{}');
  for(const [id,rec] of Object.entries(notebook.sectionNotes||{}))if(rec.canvasPage)payload.portableState.pages[id]=rec.canvasPage;
  for(const [id,walk] of Object.entries(workspace.walkthroughs||{}))for(const [i,rec] of (walk.learn||[]).entries()){
   if(!rec.canvasPage)continue;
   const sectionId='canvas-'+id+'-'+i;
   payload.reportSections.push({sectionId,title:(walk.title||'Walkthrough')+' — Step '+(i+1)+' canvas',essay:rec.work||'',essayHtml:rec.workHtml||''});payload.portableState.pages[sectionId]=rec.canvasPage;
  }
  const reflections=JSON.parse(workspace.storage[storeKeys[4]]||'{}');
  for(const [id,rec] of Object.entries(reflections)){
   if(!rec.work&&!rec.canvasPage)continue;
   const sectionId='poe-canvas-'+id;payload.reportSections.push({sectionId,title:rec.title||'POE reflection',essay:rec.work||'',essayHtml:rec.workHtml||''});payload.portableState.pages[sectionId]=rec.canvasPage||{width:720,bg:'plain'};
  }
  for(const [id,label] of [['s1','Physical mechanism'],['s2','Quantitative / simulator evidence'],['s3','Conceptual shift']])if(payload.selfAudit?.[id])payload.reportSections.push({sectionId:'reflection-'+id,title:label,essay:payload.selfAudit[id]});
  for(const answer of payload.sectionSubmissions||[]){
   payload.portableState.pages={...payload.portableState.pages,[answer.sectionId]:payload.portableState.pages[answer.sectionId]||{width:720,bg:'plain'}};
   const images=evidence[answer.sectionId]||[];
   if(images.length){
    for(const [index,src] of images.entries()){
     const sectionId='evidence-'+answer.sectionId+'-'+index;
     const dimensions=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({w:img.naturalWidth,h:img.naturalHeight});img.onerror=()=>reject(new Error('A captured figure could not be opened. Capture the evidence again.'));img.src=src;});
     const scale=Math.min(700/dimensions.w,500/dimensions.h),w=dimensions.w*scale,h=dimensions.h*scale;
     const page={width:720,bg:'plain',images:[{src,x:(720-w)/2,y:10,w,h}]};
     payload.reportSections.push({sectionId,title:'Captured evidence · '+answer.title+(images.length>1?' · Figure '+(index+1):''),essay:''});
     payload.portableState.pages={...payload.portableState.pages,[sectionId]:page};
    }
   }
  }
  return payload;
 }
 async function readFile(file){
  let parsed;
  if(/\.zip$/i.test(file.name)){
   const zip=await root.JSZip.loadAsync(await file.arrayBuffer()),files=Object.values(zip.files).filter(f=>!f.dir&&/\.json$/i.test(f.name));
   if(files.length!==1)throw new Error('Choose a submission ZIP containing exactly one JSON file.');
   parsed=JSON.parse(await files[0].async('string'));
  }else parsed=JSON.parse(await file.text());
  if(parsed.moduleKey!==key)throw new Error('This file belongs to '+(parsed.moduleTitle||parsed.moduleKey||'another activity')+'. Open its matching module.');
  if(parsed.integrityChecksum&&!(await root.ElectronicCircuitsEval.verifySignedPayload(parsed)).valid)throw new Error('The file checksum does not match. Choose an unchanged saved file.');
  return parsed;
 }
 function validateOwner(parsed){
  const normalize=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  const ws=parsed.portableState?.workspace;
  const original=ws?.storage?.[storeKeys[0]];
  const entries=[parsed.student,parsed.identity,parsed.portableState?.evalState?.student,ws?.identity,
    original?JSON.parse(original)?.student:null].filter(v=>v&&(normalize(v.name)||normalize(v.id)));
  const owner=entries.find(v=>normalize(v.name)&&normalize(v.id));
  const conflict=(a,b)=>['name','id'].some(k=>normalize(a?.[k])&&normalize(a[k])!==normalize(b?.[k]));
  if(!owner)throw new Error('This file has no complete student name and ID. Open the original work under its owner and save a new progress file.');
  if(entries.some(v=>conflict(v,owner)))throw new Error('Student details in this file disagree. Choose the original progress file.');
  const mine=controller.student();
  if(conflict(mine,owner)||conflict(Identity?.get(),owner))throw new Error('This file belongs to a different student. Your work is unchanged. Check the name and student ID or open your own file in a separate browser profile.');
  return {name:String(owner.name).trim(),id:String(owner.id).trim(),lockedAt:owner.lockedAt||new Date().toISOString()};
 }
 function approveImport(owner){
  if((controller.progress?.().answered || root.ElectronicCircuitsQuiz?.snapshot().answers.some(Number.isInteger) || circuits.length) &&
     !root.confirm('Load this progress file? It may replace current notebook work and quiz selections. Save your current progress first if you need to keep it.'))return false;
  if(Identity&&!Identity.get())Identity.adopt(owner);
  return true;
 }
 async function importFile(file){
  const parsed=await readFile(file),workspace=parsed.portableState?.workspace;
  const owner=validateOwner(parsed);
  // Never copy unvalidated student fields from legacy or nested records.
  parsed.student=owner;
  if(parsed.portableState?.evalState)parsed.portableState.evalState.student=owner;
  if(!workspace){
   if(!parsed.portableState?.evalState?.sectionNotes&&!parsed.sectionSubmission&&!Array.isArray(parsed.sectionSubmissions))throw new Error('No section work was found in this file.');
   if(!approveImport(owner))return false;
   return controller.importProgress(parsed);
  }
  if(workspace.version!==1||workspace.moduleKey!==key)throw new Error('This workspace version cannot be restored by this module.');


  // Import coursework directly into mounted editors. Navigation and action history
  // belong to the current session and must never be replayed by a file picker.
  const saved=decodeSpecial(workspace);
  const portable=parsed.portableState;
  if(!portable.evalState?.sectionNotes && saved.storage?.[storeKeys[0]]){
   portable.evalState=JSON.parse(saved.storage[storeKeys[0]]);
  }
  if(!portable.evalState?.sectionNotes)throw new Error('No saved section work was found in this file.');
  const notes=JSON.parse(saved.storage?.[storeKeys[4]]||'{}');
  portable.evalState.student=owner;
  const rawQuiz=saved.storage?.[storeKeys[3]];
  const quizRecord=rawQuiz ? JSON.parse(rawQuiz) : null;
  if(quizRecord!=null && !Array.isArray(quizRecord) && !Array.isArray(quizRecord.answers))throw new Error('Invalid quiz data. Choose a complete progress file.');
  if(!approveImport(owner))return false;
  await controller.importProgress(parsed,quizRecord);
  root.ElectronicCircuitsModuleCanvasNotes?.restore?.(notes);
  if(saved.circuits)circuits=saved.circuits;
  if(saved.evidence)evidence=saved.evidence;
  if(saved.walkthroughs){
   for(const [id,state] of Object.entries(saved.walkthroughs)){
    frameStates[id]=state;
    framesToRestore.add(id);
   }
   restoreFrames();
  }
  Activity?.log('loaded','',file.name);
 }
 async function captureEvidence(section){
  const images=[];let docs=[section];
  const children=frames().filter(f=>section.contains(f));await requestFrames('capture',children);
  for(const frame of children){const id=frameId(frame,frames().indexOf(frame));images.push(...(frameEvidence[id]||[]));}
  for(const doc of docs)for(const node of doc.querySelectorAll('svg,canvas')){
   if(node.closest('.ece-sec-nb,mjx-container')||node.getBoundingClientRect().width<160||node.getBoundingClientRect().height<90)continue;
   if(node.tagName.toLowerCase()==='canvas'){try{images.push(node.toDataURL('image/png'));}catch(_){}continue;}
   const copy=node.cloneNode(true),originals=[node,...node.querySelectorAll('*')],copies=[copy,...copy.querySelectorAll('*')];
   originals.forEach((el,i)=>{const cs=el.ownerDocument.defaultView.getComputedStyle(el);for(const prop of ['fill','stroke','stroke-width','font-size','font-family','font-weight','color'])copies[i].style.setProperty(prop,cs.getPropertyValue(prop));});
   copy.setAttribute('xmlns','http://www.w3.org/2000/svg');const box=node.getBoundingClientRect();copy.setAttribute('width',box.width);copy.setAttribute('height',box.height);
   images.push('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy)));
  }
  evidence[section.id]=images;return images.length;
 }
 function addCircuit(project,name){if(!project||typeof project!=='object')return;const rec={name:name||project.name||project.title||'Circuit project',project:clone(project)};const i=circuits.findIndex(c=>c.name===rec.name);if(i<0)circuits.push(rec);else circuits[i]=rec;}
 /* The typed name/ID lock at the first save; a cancelled check stops the save. */
 async function lockName(){
  const before=controller.student().lockedAt;
  if(controller.lockStudent&&!(await controller.lockStudent()))return false;
  const s=controller.student();
  if(!before&&s.lockedAt)await Activity?.log('name-locked','',s.name+' ('+s.id+')');
  return true;
 }
 async function openSave(){if(!await lockName())return null;return root.ElectronicCircuitsSubmission.openJson({filename:'ElectronicCircuits_'+key+'_'+(Identity?.get()?.id||controller.student().id||'student')+'_PROGRESS',context:'module',prepare:async()=>{await Activity?.log('saved');return controller.build('draft');}});}
 /* Final submission: one ZIP containing the full JSON and PDF. Unanswered sections are listed and must be confirmed. */
 async function openSubmission(){
  const progress=controller.progress?.()||{answered:0,total:0,missing:[]};
  if(progress.missing.length&&!root.confirm('You have answered '+progress.answered+' of '+progress.total+' sections.\n\nNot answered yet:\n• '+progress.missing.join('\n• ')+'\n\nPreview the submission ZIP anyway?'))return null;
  if(!await lockName())return null;
  const payload=await controller.build('full');
  return root.ElectronicCircuitsSubmission.open({payload,context:'module',sanitize:controller.sanitize,prepare:async()=>{await Activity?.log('submission-zip-prepared','',progress.answered+'/'+progress.total+' sections answered');return controller.build('full');}});
 }
 function mount(config){
  controller=config;
  const button=document.createElement('button');button.className='module-files';button.textContent='Save / Submit';button.type='button';button.setAttribute('aria-label','Module files: save, resume and submit');
  const style=document.createElement('style');style.textContent='.module-files{position:fixed;left:16px;bottom:16px;z-index:9500;background:#0c6b61;color:white;border:1px solid #a3c7c2;border-radius:9px;padding:11px 18px;font:600 14px system-ui;cursor:pointer;box-shadow:0 3px 15px #0002}.module-files-dialog{width:min(680px,92vw);max-height:85vh;overflow:auto;border:1px solid #b7ceca;border-radius:12px;padding:24px;font:15px/1.5 system-ui;color:#193041;background:white}.module-files-dialog::backdrop{background:#15212a99}.module-files-dialog h2{margin-top:0}.module-files-dialog button{font:600 14px system-ui;padding:10px 14px;margin:4px;border:1px solid #b7ceca;border-radius:6px;background:#f4f9f8;cursor:pointer}.module-files-dialog button[data-submission]{background:#0c6b61;border-color:#0c6b61;color:#fff}.module-files-dialog label{display:block;margin:10px 0}.module-files-dialog input{font:inherit;padding:8px;margin-left:10px;max-width:60%;border:1px solid #b7ceca;border-radius:5px}.module-files-dialog [data-status]{white-space:pre-wrap;color:#385f68}.module-files-dialog small{display:block}';document.head.append(style);document.body.append(button);
  button.onclick=()=>{
   const dialog=document.createElement('dialog');dialog.className='module-files-dialog';dialog.setAttribute('aria-label','Module files');
   dialog.innerHTML='<h2>Module '+number+' · Save and submit</h2><p data-who></p><div data-folder></div><p><button data-progress>Save progress (JSON)</button><button data-open>Open JSON / ZIP</button><button data-submission>Final submission (ZIP)</button></p><p>Save a JSON file to continue later. When you finish, choose <strong>Final submission (ZIP)</strong> and review your work. Upload the entire ZIP containing your JSON and PDF to Canvas.</p><p><button data-circuit>Attach circuit JSON</button><small>Attach a project saved from VectraSPICE to keep your circuit edits with this module.</small></p><div data-projects></div><p data-status role="status"></p><button data-close>Back to module</button>';
   const who=dialog.querySelector('[data-who]');
   if(Identity){who.append(Identity.chip());const fix=document.createElement('button');fix.type='button';fix.textContent='Correct name/ID (instructor code)';fix.onclick=()=>{dialog.close();Identity.openChange();};who.append(' ',fix);}
   root.ElectronicCircuitsSubmission.folderControls(document,dialog.querySelector('[data-folder]'),busy=>dialog.querySelectorAll('button').forEach(b=>b.disabled=busy));
   dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
   dialog.querySelector('[data-progress]').onclick=()=>{dialog.close();openSave();};
   dialog.querySelector('[data-submission]').onclick=async()=>{dialog.close();try{await openSubmission();}catch(e){alert('Could not prepare submission: '+e.message);}};
   const status=dialog.querySelector('[data-status]');
   function pick(accept,fn){const input=document.createElement('input');input.type='file';input.accept=accept;input.onchange=async()=>{if(!input.files[0])return;try{await fn(input.files[0]);}catch(e){status.textContent=e.message;}};input.click();}
   dialog.querySelector('[data-open]').onclick=()=>pick('.json,.zip',async file=>{await importFile(file);dialog.close();});
   function projects(){const box=dialog.querySelector('[data-projects]');box.replaceChildren();for(const c of circuits){const b=document.createElement('button');b.textContent='Save circuit: '+c.name;b.onclick=()=>root.ElectronicCircuitsSubmission.openJson({filename:c.name,payload:c.project,context:'module'});box.append(b);}}
   dialog.querySelector('[data-circuit]').onclick=()=>pick('.json',async file=>{const data=JSON.parse(await file.text());if(!data||!Array.isArray(data.components)||data.moduleKey)throw new Error('Choose a circuit project JSON exported from VectraSPICE.');addCircuit(data,file.name.replace(/\.json$/i,''));projects();status.textContent='Circuit attached. Your next progress JSON will include it.';});projects();document.body.append(dialog);dialog.showModal();
  };
  if(Identity){
   const apply=v=>{if(v)config.setStudent({name:v.name,id:v.id});};
   root.addEventListener('electronic_circuits:identity',e=>{apply(e.detail);Activity?.log('identity-set','',e.detail.name+' ('+e.detail.id+')'+(e.detail.changes?.length?' · instructor change #'+e.detail.changes.length:''));});
   Identity.ensure({prefill:config.student(),onLoadFile:async file=>{await importFile(file);if(Identity.get())document.querySelector('dialog.ece-id-card[open]')?.close();}}).then(apply);
  }
 }
 root.ElectronicCircuitsModuleFiles={key,mount,enrich,readPoe,snapshot,capture:async()=>{await requestFrames();return snapshot();},importFile,readFile,openSave,openSubmission,captureEvidence,addCircuit,get ready(){return !!controller&&(!root.ElectronicCircuitsLearningTopics?.[number]||root.ElectronicCircuitsLearningPath?.ready);}};
})(window);
