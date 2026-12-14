/* Rich HW2 work areas for existing POE reflection fields; preserve legacy grading inputs. */
(function(global){
 'use strict';if(global.ElectronicCircuitsModuleCanvasNotes)return;
 const key='electronic_circuits.canvas_notes.'+global.ElectronicCircuitsModuleFiles.key;let saved={};
 try{saved=JSON.parse(localStorage.getItem(key)||'{}');}catch(_){}
 function save(){localStorage.setItem(key,JSON.stringify(saved));}
 const mounted=new Map();
 function scan(){
  document.querySelectorAll('textarea.ece-poe-ref,textarea[data-poe-input]').forEach((input,index)=>{
   if(input.dataset.canvasReady)return;input.dataset.canvasReady='true';
   const id=input.closest('[data-poe-id]')?.dataset.poeId||input.closest('[id]')?.id||'reflection-'+index;
   const rec=saved[id]||(saved[id]={work:input.value,title:input.closest('section,.chapter')?.querySelector('h2,h3')?.textContent||'POE reflection'});
   const editor=document.createElement('div');editor.contentEditable='true';editor.className='module-poe-canvas';editor.setAttribute('role','textbox');editor.setAttribute('aria-label','Observe and explain');editor.setAttribute('aria-multiline','true');
   input.after(editor);input.hidden=true;
   global.ElectronicCircuitsEquationInput.hydrate(editor,rec.workHtml,rec.work||input.value);
   global.ElectronicCircuitsEquationInput.attach(editor,{onChange:(text,html)=>{rec.work=text;rec.workHtml=html;input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));save();}});
   mounted.set(id,{editor,input,rec});
   global.ElectronicCircuitsHW2Canvas.mount(editor,{page:rec.canvasPage,onChange:page=>{rec.canvasPage=page;save();}});
  });
 }
 function restore(notes){
  for(const [id,{editor,input,rec}] of mounted){
   const data=notes?.[id];
   if(!editor.isConnected||!data||typeof data!=='object')continue;
   Object.assign(rec,{work:'',workHtml:'',canvasPage:null},data);
   global.ElectronicCircuitsEquationInput.hydrate(editor,rec.workHtml,rec.work);
   editor._hw2Canvas?.restorePage(rec.canvasPage||{diagramRevision:'empty',height:220});
   input.value=rec.work;
  }
  save();
 }
 global.ElectronicCircuitsModuleCanvasNotes={scan,restore};scan();
 let queued=false;new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;scan();});}}).observe(document.body,{subtree:true,childList:true});
})(window);
