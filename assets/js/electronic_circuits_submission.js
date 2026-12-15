/* ElectronicCircuits local submission export. Libraries are bundled into each standalone homework. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ElectronicCircuitsSubmission = api;
})(typeof window === 'undefined' ? globalThis : window, function (root) {
  'use strict';
  function baseName(value) {
    let name = String(value || '').trim().replace(/\.(zip|json|pdf)$/i, '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/^[. ]+|[. ]+$/g, '').slice(0, 120);
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = '_' + name;
    return name || 'ElectronicCircuits_Submission';
  }
  function defaultName(payload) {
    const student = payload.student || {};
    return baseName('ElectronicCircuits_' + (payload.moduleKey || 'HW') + '_' +
      (payload.sectionSubmission ? payload.sectionSubmission.sectionId : 'FULL') + '_' +
      (student.id || student.name || 'student') + '_SUBMIT');
  }

  async function verifyPackage(bytes,signed,pdf,name){
    // Check the actual archive in memory before requesting a writable stream.
    let zip;
    try{zip=await root.JSZip.loadAsync(bytes,{checkCRC32:true})}
    catch{throw Error('The ZIP failed its integrity check. Reopen the preview and try again.')}
    const stem=baseName(name);
    const jsonFile=zip.file(stem+'.json'),pdfFile=zip.file(stem+'.pdf');
    if(!jsonFile||!pdfFile||Object.keys(zip.files).length!==2)throw Error('The ZIP must contain one answer file and one PDF.');
    const raw=await jsonFile.async('string'),copy=JSON.parse(raw);
    if(copy.integrityChecksum!==signed.integrityChecksum||!copy.integrityChecksum||
       !(await root.ElectronicCircuitsEval.verifySignedPayload(copy)).valid)
      throw Error('The answer file failed its checksum check. Reopen the preview and try again.');
    const ids=entries(copy).map(a=>a.sectionId);
    const expected=entries(signed).map(a=>a.sectionId);
    if(!ids.length||ids.length!==expected.length||expected.some((id,i)=>ids[i]!==id))
      throw Error('The answer file is missing a section record. Reopen the preview.');
    const data=await pdfFile.async('uint8array');
    const original=pdf instanceof Blob?new Uint8Array(await pdf.arrayBuffer()):new Uint8Array(pdf);
    if(data.length<10||String.fromCharCode(...data.slice(0,5))!=='%PDF-'||
       !String.fromCharCode(...data.slice(-128)).includes('%%EOF')||
       original.length!==data.length||!data.every((v,i)=>v===original[i]))
      throw Error('The PDF did not pass the export check. Reopen the preview and try again.');
  }

  async function packageFiles(payload, pdf, name, Zip = root.JSZip) {
    const zip = new Zip(), stem = baseName(name);
    zip.file(stem + '.json', JSON.stringify(payload, null, 2));
    zip.file(stem + '.pdf', pdf);
    return zip.generateAsync({type:'uint8array', compression:'DEFLATE', compressionOptions:{level:6}});
  }
  function downloadBlob(blob, filename) {
    const url = root.URL.createObjectURL(blob), a = root.document.createElement('a');
    a.href = url; a.download = filename; root.document.body.append(a); a.click(); a.remove();
    root.setTimeout(() => root.URL.revokeObjectURL(url), 60000);
  }
  let selectedFolder = null;
  async function saveFile({filename, extension='zip', mime='application/zip', description='Coursework submission ZIP (JSON and PDF)', folder, validate, build, platform = root, download = downloadBlob, confirmReplace=message=>platform.confirm(message)}) {
    if (validate && !validate()) return {mode:'invalid'};
    let name = baseName(filename), handle = null;
    if(folder) {
      if(typeof folder.queryPermission==='function' && await folder.queryPermission({mode:'readwrite'})!=='granted') {
        if(typeof folder.requestPermission!=='function' || await folder.requestPermission({mode:'readwrite'})!=='granted') throw new Error('Folder access was denied. Choose another folder or use Save As.');
      }
      try {handle=await folder.getFileHandle(name+'.'+extension);}
      catch(error) {if(error.name!=='NotFoundError')throw error;}
      if(handle && !confirmReplace('Replace "'+name+'.'+extension+'" in "'+folder.name+'"?')) return {mode:'cancelled'};
    // Must precede generation: native pickers require the student's click.
    } else if (typeof platform.showSaveFilePicker === 'function') {
      try {
        handle = await platform.showSaveFilePicker({
          id:'electronic_circuits-homework-files', suggestedName:name + '.'+extension, excludeAcceptAllOption:true,
          types:[{description, accept:{[mime]:['.'+extension]}}]
        });
      } catch (error) {
        if (error.name === 'AbortError') return {mode:'cancelled'};
        throw error;
      }
      name = baseName(handle.name);
    }
    const blob = await build(name);
    if (!blob) return {mode:'cancelled'};
    if(folder && !handle) handle=await folder.getFileHandle(name+'.'+extension,{create:true});
    if (handle) {
      const stream = await handle.createWritable();
      try { await stream.write(blob); await stream.close(); }
      catch (error) { try { await stream.abort(); } catch (_) {} throw error; }
      return {mode:'saved', filename:handle.name, ...(folder?{folder:folder.name}:{})};
    }
    download(blob, name + '.'+extension);
    return {mode:'downloaded', filename:name + '.'+extension};
  }
  function saveSubmission(options) {
    return saveFile({...options,extension:'zip',mime:'application/zip',description:'Coursework submission ZIP (JSON and PDF)'});
  }
  function savePdf(options) {
    return saveFile({...options,extension:'pdf',mime:'application/pdf',description:'Final submission PDF'});
  }

  const css = `
    .hw-submission{font:15px/1.5 system-ui,sans-serif;color:#193041;background:#fff;border:1px solid #cbd9dd;border-radius:12px;padding:22px;width:min(1100px,94vw);max-height:88vh;box-sizing:border-box}
    .hw-submission .hw-preview-heading{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;background:inherit;margin:-22px -22px 12px;padding:14px 22px;border-bottom:1px solid #dbe5ea}
    .hw-submission .hw-preview-heading h2{margin:0;line-height:1.25}
    .hw-submission .hw-preview-heading button{white-space:nowrap;padding:9px 14px;min-height:40px}
    .hw-submission .hw-preview-heading button:hover:not(:disabled){background:#edf7f5;color:#075e54;border-color:#0e6a5e}
    .hw-submission::backdrop{background:#15212a99}.hw-submission h2{margin:0 0 12px}.hw-submission h3{font-size:18px;margin:24px 0 12px}
    .hw-submission-actions{display:flex;flex-wrap:wrap;align-items:end;gap:10px;padding:12px 0}
    .hw-submission-actions label{display:flex;flex:1 1 280px;max-width:540px;flex-direction:column;gap:4px;font-weight:600}
    .hw-submission-actions input{font:inherit;padding:9px;border:1px solid #b6c9ce;border-radius:6px;min-width:0;color:#193041;background:white}
    .hw-submission button{font:600 14px system-ui;padding:11px 18px;border:1px solid #b6c9ce;border-radius:6px;cursor:pointer;color:#193041;background:white}
    .hw-submission button[data-submit]{background:#0e6a5e;color:white;border-color:#0e6a5e}.hw-submission button:disabled{opacity:.6;cursor:wait}
    .hw-submission-status{min-height:1.5em;margin:6px 0;color:#325a62}.hw-submission-help{font-size:13px;color:#506771;margin:4px 0}
    .hw-save-location{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 12px;background:#f1f7f6;border:1px solid #d3e1de;border-radius:7px;margin:8px 0}
    .hw-save-location span{flex:1 1 260px;overflow-wrap:anywhere}.hw-save-location button{padding:8px 12px}.hw-save-location small{flex-basis:100%;font-size:12px;color:#506771}
    .hw-json-save{max-width:700px}
    .hw-submission-viewport{overflow:auto;border:1px solid #d5e1e5;border-radius:6px}
    .hw-submission-sheet{position:relative;overflow:visible;background:white;color:#162b3c;box-sizing:content-box}
    .hw-submission-sheet[data-bg=grid]{background-image:linear-gradient(#e4edf5 1px,transparent 1px),linear-gradient(90deg,#e4edf5 1px,transparent 1px);background-size:24px 24px}
    .hw-submission-sheet[data-bg=lines]{background-image:linear-gradient(#e4edf5 1px,transparent 1px);background-size:100% 28px}
    .hw-submission-sheet[data-bg=dots]{background-image:radial-gradient(#d3dfec 1px,transparent 1px);background-size:24px 24px}
    .hw-submission-text{position:relative;z-index:2;min-height:0!important;padding:16px 18px;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;font:16px/1.6 Georgia,'Times New Roman',serif;color:#162b3c}
    .ece-nb-editor font[size="1"],.hw-submission-text font[size="1"]{font-size:12px}.ece-nb-editor font[size="2"],.hw-submission-text font[size="2"]{font-size:14px}.ece-nb-editor font[size="3"],.hw-submission-text font[size="3"]{font-size:16px}.ece-nb-editor font[size="4"],.hw-submission-text font[size="4"]{font-size:18px}.ece-nb-editor font[size="5"],.hw-submission-text font[size="5"]{font-size:20px}.ece-nb-editor font[size="6"],.hw-submission-text font[size="6"]{font-size:24px}.ece-nb-editor font[size="7"],.hw-submission-text font[size="7"]{font-size:32px}
.ee-checks{display:grid;gap:9px;padding:14px;margin:12px 0;background:#f2f7fa;color:#182f42;border:1px solid #cbdce4;border-radius:10px}
.ee-check-summary,.ee-id-warning{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:space-between;align-items:center;font:14px system-ui}
.ee-id-warning{background:#fff1d9;color:#7a400a;padding:10px;border-radius:6px}
.ee-checks small{color:#40576a;font:13px/1.45 system-ui}
.ee-problems{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}
dialog.hw-submission .ee-checks button{padding:7px 5px;background:#fff;color:#154d49;border:1px solid #98c4bb;border-radius:6px;font:13px/1.4 system-ui;min-height:44px}
dialog.hw-submission .ee-checks button[data-empty=true]{background:#fff9ed;color:#814109;border-color:#d6af6c}
.ee-problems button span,.ee-problems button strong{display:block}
dialog.hw-submission .ee-checks button:hover{box-shadow:inset 0 0 0 1px currentColor}
    .hw-submission-text p{margin:0 0 .7em}.hw-submission-text table{border-collapse:collapse;white-space:normal}
    .hw-submission-text td,.hw-submission-text th{border:1px solid #879eaa;padding:6px;min-width:30px}
    .hw-submission-text .ece-nb-eq{display:inline-block;white-space:normal;padding:2px 4px;color:#162b3c}
    .hw-submission-text img{max-width:100%}.hw-submission-image{position:absolute;max-width:none!important;object-fit:contain;z-index:1}
    .hw-submission-ink{position:absolute;left:0;top:0;max-width:none!important;z-index:3;pointer-events:none}
    .hw-submission-evidence{white-space:pre-wrap;font:15px/1.5 Georgia,serif;padding:16px 18px;background:#fff}
    .hw-pdf-page{background:#fff;color:#193041;overflow:hidden;font:16px/1.5 system-ui,sans-serif}
    .hw-pdf-header{padding:0 0 14px;border-bottom:1px solid #cbd9dd;margin-bottom:14px;overflow-wrap:anywhere}
    .hw-pdf-header h3{font-size:21px;line-height:1.3;margin:5px 0}.hw-pdf-header p{font-size:14px;margin:2px 0}
    .hw-pdf-clip{position:relative;overflow:hidden}.hw-pdf-footer{font:12px system-ui;color:#526975;padding-top:8px}
    .hw-activity{font:13px/1.45 ui-monospace,Consolas,monospace!important}.hw-activity p{margin:0 0 .35em}.hw-activity hr{border:0;border-top:1px solid #cbd9dd;margin:.6em 0}
  `;
  function element(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function injectStyle(doc) {
    if (doc.getElementById('electronic_circuits-submission-style')) return;
    const style = element(doc,'style'); style.id = 'electronic_circuits-submission-style'; style.textContent = css; doc.head.append(style);
  }
  function folderControls(doc, parent, onBusy) {
    const box=element(doc,'div','hw-save-location'),label=element(doc,'span');
    label.setAttribute('aria-live','polite');label.dataset.saveFolder='';
    const choose=element(doc,'button','','Choose folder');choose.type='button';choose.dataset.chooseFolder='';
    const reset=element(doc,'button','','Use Save As');reset.type='button';
    const hint=element(doc,'small');box.append(label,choose,reset,hint);parent.append(box);
    const directorySupported=typeof root.showDirectoryPicker==='function';
    function refresh(){
      label.textContent=selectedFolder?'Save folder: '+selectedFolder.name:'Save folder: choose a folder or select one when saving.';
      choose.textContent=selectedFolder?'Change folder':'Choose folder';reset.hidden=!selectedFolder;
      choose.disabled=!directorySupported;
      hint.textContent=selectedFolder?'JSON and submission ZIP files will use this folder while this page stays open.':directorySupported?'Choose a folder now, or use Save As when you save.':typeof root.showSaveFilePicker==='function'?'Choose the folder in the Save As dialog when saving.':'Folder selection is not supported in this browser. Enable “Ask where to save each file” in your browser’s download settings.';
    }
    choose.onclick=async()=>{
      onBusy(true);choose.disabled=reset.disabled=true;
      try {
        const options={id:'electronic_circuits-homework-folder',mode:'readwrite'};
        if(selectedFolder)options.startIn=selectedFolder;
        const folder=await root.showDirectoryPicker(options);
        selectedFolder=folder;refresh();
      } catch(error) {
        if(error.name==='AbortError')hint.textContent='Folder selection cancelled. The previous save location is unchanged.';
        else hint.textContent='Could not choose a folder: '+error.message;
      } finally {onBusy(false);choose.disabled=!directorySupported;reset.disabled=false;}
    };
    reset.onclick=()=>{selectedFolder=null;refresh();};refresh();
    return {getFolder:()=>selectedFolder,setBusy:value=>{choose.disabled=value||!directorySupported;reset.disabled=value;}};
  }
  function savedMessage(result) {
    return (result.mode==='saved'?'Saved ':'Download started: ')+result.filename+(result.folder?' in '+result.folder:'');
  }
  /* Short confirmation shown after the save dialog closes itself. */
  function savedToast(doc,text) {
    const t=element(doc,'div','hw-save-toast',text);t.setAttribute('role','status');
    t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;max-width:min(560px,92vw);padding:12px 18px;border-radius:10px;background:#0c6b61;color:#fff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px #0003;';
    doc.body.append(t);root.setTimeout(()=>t.remove(),4500);
  }
  function openJson({filename,payload,prepare,onSaved,context='homework'}) {
    const doc=root.document;injectStyle(doc);
    const modal=element(doc,'dialog','hw-submission hw-json-save');modal.setAttribute('aria-label','Save JSON');
    modal.append(element(doc,'h2','','Save JSON'),element(doc,'p','','Save an editable progress backup to continue later.'));
    const actions=element(doc,'div','hw-submission-actions'),label=element(doc,'label','','JSON filename');
    const input=element(doc,'input');input.type='text';input.maxLength=140;input.value=baseName(filename)+'.json';input.setAttribute('aria-label','JSON filename');label.append(input);
    const save=element(doc,'button','','Save JSON');save.type='button';save.dataset.saveJson='';
    const back=element(doc,'button','','Back to '+context);back.type='button';back.onclick=()=>modal.close();
    actions.append(label,save,back);modal.append(actions);
    let busy=false;
    function setBusy(value){busy=value;save.disabled=back.disabled=input.disabled=value;modal.setAttribute('aria-busy',String(value));}
    const location=folderControls(doc,modal,setBusy),status=element(doc,'p','hw-submission-status');status.setAttribute('role','status');modal.append(status);
    modal.addEventListener('cancel',event=>{if(busy)event.preventDefault();});modal.addEventListener('close',()=>modal.remove(),{once:true});
    save.onclick=async()=>{
      if(busy)return;setBusy(true);location.setBusy(true);status.textContent='Preparing to save…';
      try {
        const result=await saveFile({filename:input.value,extension:'json',mime:'application/json',description:'Coursework progress JSON',folder:location.getFolder(),build:async()=>{
          const data=prepare?await prepare():payload;
          if(!data)return null;
          return new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
        }});
        if(result.mode==='cancelled')status.textContent='Save cancelled. Your work is unchanged.';
        else {if(onSaved)onSaved(result);savedToast(doc,'✓ '+savedMessage(result)+'. Load this JSON to continue later.');busy=false;modal.close();}
      } catch(error) {status.textContent='Could not save the JSON: '+error.message+' Your work remains open.';}
      finally {setBusy(false);location.setBusy(false);}
    };
    doc.body.append(modal);modal.showModal();return modal;
  }
  function makeSheet(doc, answer, page, sanitize) {
    const sheet = element(doc,'div','hw-submission-sheet'); sheet.dataset.bg = page.bg || 'grid';
    const width = Math.max(320, Number(page.width) || 720);
    sheet.style.width = width + 'px';
    const text = element(doc,'div','hw-submission-text');
    text.innerHTML = sanitize(answer.essayHtml || '');
    if (!answer.essayHtml) text.textContent = answer.essay || '';
    // Rich-text sanitation removes layout styles; the portable canvas keeps them separately.
    text.querySelectorAll('table').forEach((table,index)=>{
      const geometry=page.tables?.[index];if(!geometry)return;
      for(const key of ['width','marginLeft','marginTop']) if(geometry[key]) table.style[key]=geometry[key];
      Array.from(table.rows[0]?.cells || []).forEach((cell,col)=>{if(geometry.colWidths?.[col])cell.style.width=geometry.colWidths[col];});
      Array.from(table.rows).forEach((row,i)=>{if(geometry.rowHeights?.[i])row.style.height=geometry.rowHeights[i];});
    });
    if (!text.textContent.trim() && !(page.strokes || []).length && !(page.images || []).length && !text.querySelector('table,[data-latex]')) text.textContent = 'No answer recorded';
    if(answer.simulationSnapshot?.summary) text.append(element(doc,'p','','Captured evidence: '+answer.simulationSnapshot.summary));
    sheet.append(text);
    for (const rec of page.images || []) {
      const img = element(doc,'img','hw-submission-image'); img.src = rec.src; img.alt = 'Homework circuit or student image';
      Object.assign(img.style, {left:(Number(rec.x)||0)+'px', top:(Number(rec.y)||0)+'px', width:rec.w+'px', height:rec.h+'px', opacity:String(rec.opacity??1), transform:'rotate('+(Number(rec.rot)||0)+'deg) scaleX('+(rec.flipX?-1:1)+')'});
      sheet.append(img);
    }
    if (page.inkPng) {
      const ink = element(doc,'img','hw-submission-ink'); ink.src = page.inkPng; ink.alt = 'Handwritten work'; sheet.append(ink);
    }
    let bottom = 280, right = width;
    for(const box of text.querySelectorAll('[data-ee-box],[data-ee-text]')){
      bottom=Math.max(bottom,box.offsetTop+box.offsetHeight*(Number(box.dataset.eeScale)||1)+20);right=Math.max(right,box.offsetLeft+box.offsetWidth*(Number(box.dataset.eeScale)||1)+20);
    }

    for (const rec of page.images || []) {
      const angle = (Number(rec.rot)||0)*Math.PI/180, w=Number(rec.w)||0, h=Number(rec.h)||0;
      const rotatedW=Math.abs(w*Math.cos(angle))+Math.abs(h*Math.sin(angle));
      const rotatedH=Math.abs(h*Math.cos(angle))+Math.abs(w*Math.sin(angle));
      right=Math.max(right,(Number(rec.x)||0)+(w+rotatedW)/2+18);
      bottom=Math.max(bottom,(Number(rec.y)||0)+(h+rotatedH)/2+18);
    }
    for (const stroke of page.strokes || []) for (const pt of stroke.pts || []) {
      bottom=Math.max(bottom,pt.y+(Number(stroke.size)||2)*3+18);
      right=Math.max(right,pt.x+(Number(stroke.size)||2)*3+18);
    }
    sheet.dataset.contentBottom = bottom; sheet.dataset.contentRight = right;
    sheet.style.minHeight = bottom + 'px';
    return sheet;
  }
  // AI tutor feedback prints right after the student's answer, labeled, never mixed into it.
  function feedbackSheet(container, answer, feedback) {
    const doc=container.ownerDocument, label=(answer.title || answer.sectionId)+' — AI tutor feedback received (not student work)';
    const sheet=element(doc,'div','hw-submission-sheet');sheet.style.width='720px';
    const body=element(doc,'div','hw-submission-text'); sheet.append(body);
    feedback.forEach((f,i)=>{
      const at=new Date(f.at), when=f.at && !isNaN(at) ? ' · '+at.toLocaleString() : '';
      body.append(element(doc,'h4','','Feedback '+(i+1)+' of '+feedback.length+when));
      for(const para of String(f.text).split(/\n{2,}/)) body.append(element(doc,'p','',para.replace(/\*\*/g,'')));
    });
    container.append(element(doc,'h3','',label),sheet);
    return {answer:{title:label},sheet};
  }
  function entries(payload) { return [...(payload.sectionSubmission ? [payload.sectionSubmission] : payload.sectionSubmissions || []),...(payload.reportSections || [])]; }
  function renderAnswers(container, payload, sanitize) {
    container.replaceChildren();
    const records=[];
    for (const answer of entries(payload)) {
      const title=element(container.ownerDocument,'h3','',answer.title || answer.sectionId);
      const viewport=element(container.ownerDocument,'div','hw-submission-viewport');
      title.tabIndex=-1;title.dataset.eeAnswer=String(container.querySelectorAll('[data-ee-answer]').length);
      const page=payload.portableState?.pages?.[answer.sectionId] || {};
      const sheet=makeSheet(container.ownerDocument,answer,page,sanitize);
      viewport.append(sheet); container.append(title,viewport); records.push({answer,sheet});
      const feedback=Array.isArray(answer.tutorFeedback) ? answer.tutorFeedback.filter(f=>f && typeof f.text==='string' && f.text.trim()) : [];
      if(feedback.length) records.push(feedbackSheet(container,answer,feedback));
    }
    // Include recorded POE text in the PDF as well as the complete JSON evidence.
    const evidence=(payload.poeEntries || []).filter(p=>p.prediction || p.explanation || p.observation);
    if(evidence.length) {
      const sheet=element(container.ownerDocument,'div','hw-submission-sheet');sheet.style.width='720px';
      const body=element(container.ownerDocument,'div','hw-submission-text'); sheet.append(body);
      for(const p of evidence) {
        body.append(element(container.ownerDocument,'h4','',p.title || p.scenarioId || 'POE activity'));
        for(const [key,label] of [['prediction','Prediction'],['observation','Observation'],['explanation','Explanation']]) if(p[key]) body.append(element(container.ownerDocument,'p','',label+': '+p[key]));
      }
      container.append(element(container.ownerDocument,'h3','','Recorded POE evidence'),sheet);
      records.push({answer:{title:'Recorded POE evidence'},sheet});
    }
    // Timestamps and the hash-chained module log (see electronic_circuits_activity.js).
    const activity=payload.activityRecord;
    if(activity && Array.isArray(activity.lines) && activity.lines.length) {
      const doc=container.ownerDocument,sheet=element(doc,'div','hw-submission-sheet');sheet.style.width='720px';
      const body=element(doc,'div','hw-submission-text hw-activity'); sheet.append(body);
      for(const line of activity.lines) body.append(line ? element(doc,'p','',line) : element(doc,'hr'));
      container.append(element(doc,'h3','',activity.title || 'Activity record'),sheet);
      records.push({answer:{title:activity.title || 'Activity record'},sheet});
    }
    return records;
  }
  async function readyImages(node) {
    await Promise.all(Array.from(node.querySelectorAll('img'), img => new Promise((resolve,reject) => {
      if(img.complete) return img.naturalWidth ? resolve() : reject(new Error('An image could not be loaded. Return to your work and check your inserted images.'));
      const timer=root.setTimeout(()=>reject(new Error('An image timed out. Check your images and try again.')),15000);
      img.onload=()=>{root.clearTimeout(timer);resolve();};
      img.onerror=()=>{root.clearTimeout(timer);reject(new Error('An image could not be included in the PDF.'));};
    })));
  }
  async function typeset(node) {
    if(root.MathJax?.startup?.promise) await root.MathJax.startup.promise;
    if(root.MathJax?.typesetPromise) await root.MathJax.typesetPromise([node]);
    await node.ownerDocument.fonts?.ready;
    await readyImages(node);
  }
  function sizeSheet(sheet) {
    const text=sheet.querySelector('.hw-submission-text');
    const height=Math.ceil(Math.max(Number(sheet.dataset.contentBottom)||280,text?.scrollHeight||0)+18);
    const width=Math.ceil(Math.max(Number(sheet.dataset.contentRight)||0,parseFloat(sheet.style.width)||720,text?.scrollWidth||0));
    sheet.style.minHeight=height+'px';
    return {width,height};
  }
  // html2canvas cannot reliably paint MathML or MathJax web fonts.
  // Render each expression into its own SVG in the print copy only.
  const printMathURL = typeof document!=='undefined' && document.currentScript?.src
    ? new URL('../vendor/mathjax/tex-mml-svg.js',document.currentScript.src).href : '';
  async function printMathEngine(frame) {
    if (root.MathJax?.tex2svgPromise) return root.MathJax;
    const win=frame.contentWindow, doc=frame.contentDocument;
    if (win.MathJax?.tex2svgPromise) return win.MathJax;
    if(!printMathURL)throw Error('Equation rendering is still loading. Wait a moment and try again.');
    win.MathJax={startup:{typeset:false},svg:{fontCache:'none'},options:{enableMenu:false}};
    await new Promise((ok,fail)=>{
      const script=doc.createElement('script');
      script.onload=ok;script.onerror=()=>fail(Error('The local equation renderer is missing. Restore the course assets and retry.'));
      script.src=printMathURL;doc.head.append(script);
    });
    await win.MathJax.startup.promise;
    return win.MathJax;
  }
  async function printEquations(frame,original,copy) {
    const selector='[data-latex],mjx-container';
    const outer=node=>Array.from(node.querySelectorAll(selector)).filter(e=>!e.parentElement.closest(selector));
    const from=outer(original),to=outer(copy);
    if(!from.length)return;
    const engine=await printMathEngine(frame);
    const sources=new Map(Array.from(root.MathJax?.startup?.document?.getMathItemsWithin?.(original)||[],it=>[it.typesetRoot,it.math]));
    for (let i=0;i<from.length;i++){
      const el=from[i],target=to[i],tex=el.dataset.latex||sources.get(el);
      if(!tex && el.querySelector('svg'))continue;
      if(!tex)throw Error('An equation is missing its source. Check the preview and retry.');
      const wrap=await engine.tex2svgPromise(tex,{display:el.getAttribute('display')==='true'});
      const svg=wrap.querySelector('svg');
      if(!svg || svg.querySelector('[data-mjx-error],[data-mml-node="merror"]'))throw Error('Review this equation before saving the PDF — '+tex.slice(0,90));
      // Expand references to glyphs in a document-wide font cache if present.
      for(const use of svg.querySelectorAll('use')){
        const id=(use.getAttribute('xlink:href')||use.getAttribute('href')||'').slice(1);
        const path=svg.querySelector('[id="'+CSS.escape(id)+'"]')||svg.ownerDocument.getElementById(id);
        if(!path)throw Error('An equation could not be drawn. Check '+tex.slice(0,60));
        const clone=path.cloneNode(true);clone.removeAttribute('id');
        clone.setAttribute('transform','translate('+(use.getAttribute('x')||0)+' '+(use.getAttribute('y')||0)+') '+(use.getAttribute('transform')||'')+' '+(clone.getAttribute('transform')||''));
        use.replaceWith(clone);
      }
      const box=svg.getAttribute('viewBox')?.split(/\s+/).map(Number);
      if(!box||!(box[2]>0&&box[3]>0)){target.textContent=tex;continue;}
      const em=parseFloat(root.getComputedStyle(el).fontSize)||16, scale=em/1000;
      const w=Math.ceil(box[2]*scale)+2,h=Math.ceil(box[3]*scale)+2;
      svg.setAttribute('width',String(w*3));svg.setAttribute('height',String(h*3));
      svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
      svg.style.cssText='color:#172b3c;background:transparent';
      const img=copy.ownerDocument.createElement('img');img.alt=tex;
      img.style.cssText='display:inline-block;max-width:none;width:'+w+'px;height:'+h+'px;vertical-align:'+(-Math.max(0,box[1]+box[3])*scale-1)+'px';
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
      target.replaceWith(img);
    }
  }


  async function createPdf(payload, records, progress=()=>{}) {
    if(!records.length) throw new Error('There are no pages to export.');
    const doc=root.document, frame=element(doc,'iframe');
    frame.title='Preparing submission PDF';frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:fixed;left:-100000px;top:0;width:1200px;height:1600px;border:0;pointer-events:none';
    doc.body.append(frame);
    const fd=frame.contentDocument;
    fd.open();fd.write('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:white"></body></html>');fd.close();
    injectStyle(fd);
    // Carry the already typeset MathJax glyph/font definitions into the isolated renderer.
    for(const style of doc.querySelectorAll('style[id*="MJX"],style[id*="MathJax"]')) fd.head.append(style.cloneNode(true));
    for(const defs of doc.querySelectorAll('svg#MJX-SVG-global-cache')) fd.body.append(defs.cloneNode(true));
    const pdf=new root.jspdf.jsPDF({unit:'pt',format:'letter',compress:true});
    pdf.setProperties({title:payload.moduleTitle || 'Electronic Circuits Homework',author:payload.student?.name || 'Student',subject:payload.moduleTitle || 'Course submission'});
    let count=0;
    try {
      for(let i=0;i<records.length;i++) {
        progress('Creating PDF: '+(i+1)+' of '+records.length+' sections…');
        const {answer,sheet}=records[i],dimensions=sizeSheet(sheet),width=dimensions.width;
        const page=element(fd,'div','hw-pdf-page');page.style.width=width+'px';
        const header=element(fd,'header','hw-pdf-header');
        header.append(element(fd,'p','',payload.moduleTitle || 'Electronic Circuits Homework'),element(fd,'p','',(payload.student?.name || 'Student')+' · ID: '+(payload.student?.id || 'Not entered')));
        const title=element(fd,'h3','',answer.title || answer.sectionId);header.append(title);
        const clip=element(fd,'div','hw-pdf-clip'),copy=sheet.cloneNode(true);
        copy.style.position='absolute';copy.style.left='0';clip.append(copy);
        const footer=element(fd,'div','hw-pdf-footer');page.append(header,clip,footer);fd.body.append(page);
        await printEquations(frame,sheet,copy);
        await readyImages(copy); await fd.fonts?.ready;
        dimensions.height=Math.max(dimensions.height,copy.scrollHeight+8);
        const pageHeight=Math.floor(width*720/540),footerHeight=28;
        frame.style.width=width+'px';frame.style.height=(pageHeight+60)+'px';
        let offset=0,part=0;
        do {
          title.textContent=(answer.title || answer.sectionId)+(part?' (continued)':'');
          const available=pageHeight-Math.ceil(header.getBoundingClientRect().height)-28-footerHeight;
          if(available<100) throw new Error('The page heading is too long to fit the PDF. Shorten the student name and try again.');
          const crop=Math.min(available,dimensions.height-offset);
          clip.style.height=crop+'px';copy.style.top=-offset+'px';
          footer.textContent='Electronic Circuits · Page '+(count+1)+' · '+(payload.exportedAt || '')+(payload.footerNote?' · '+payload.footerNote:'');
          const canvas=await root.html2canvas(page,{backgroundColor:'#ffffff',scale:Math.min(2,2400/width),logging:false,useCORS:false,allowTaint:false,windowWidth:width,windowHeight:pageHeight+60});
          if(!canvas.width || !canvas.height) throw new Error('The PDF page could not be rendered.');
          if(count) pdf.addPage();
          pdf.addImage(canvas.toDataURL('image/jpeg',.95),'JPEG',36,36,540,canvas.height*540/canvas.width,undefined,'FAST');
          canvas.width=canvas.height=1;count++;part++;
          if(offset+crop>=dimensions.height) break;
          offset+=crop-16; // Small overlap preserves ink/text crossing a page boundary.
        } while(offset<dimensions.height);
        page.remove();
      }
      return new Uint8Array(pdf.output('arraybuffer'));
    } finally {frame.remove();}
  }
  // Both files come from the same final snapshot. Progress backups use openJson.
  function open({payload,sanitize,validate,prepare,onSaved,context='homework'}) {
    const doc=root.document;injectStyle(doc);
    const modal=element(doc,'dialog','hw-submission');modal.setAttribute('aria-label','Submission preview');
    const heading=element(doc,'div','hw-preview-heading');
    const close=element(doc,'button','','Close ×');
    close.type='button';close.setAttribute('aria-label','Close submission preview');
    close.onclick=()=>modal.close();
    heading.append(element(doc,'h2','','Submission preview'),close);
    modal.append(heading,element(doc,'p','',(payload.moduleTitle || 'Electronic Circuits Homework')+' · '+(payload.student?.name || 'Student name not entered')+' · ID: '+(payload.student?.id || 'Not entered')),element(doc,'p','',payload.sectionSubmission ? 'Problem copy: this is not the full homework submission.' : (context==='module'?'Review your module work, then save the ZIP and upload it to your module assignment in Canvas.':'Review all eight problems. Save the ZIP, then upload the ZIP to your homework assignment in Canvas. Saving does not submit your work.')));
    const actions=element(doc,'div','hw-submission-actions'),label=element(doc,'label','','ZIP filename');
    const input=element(doc,'input');input.type='text';input.value=defaultName(payload)+'.zip';input.setAttribute('aria-label','ZIP filename');input.maxLength=140;label.append(input);
    const submit=element(doc,'button','',payload.sectionSubmission?'Save problem ZIP':'Save submission ZIP');submit.type='button';submit.dataset.submit='';
    const back=element(doc,'button','','Back to '+context);back.type='button';back.onclick=()=>modal.close();
    actions.append(label,submit,back);modal.append(actions);
    let busy=false;
    function setBusy(value){busy=value;submit.disabled=back.disabled=close.disabled=input.disabled=value;modal.setAttribute('aria-busy',String(value));}
    const location=folderControls(doc,modal,setBusy);
    modal.append(element(doc,'p','hw-submission-help','The ZIP includes your editable JSON and a PDF of your work. Upload the ZIP without extracting it. Saving does not submit your work.'));
    const status=element(doc,'p','hw-submission-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');modal.append(status);
    const contents=element(doc,'div');modal.append(contents);doc.body.append(modal);modal.showModal();
    let records=renderAnswers(contents,payload,sanitize);
    const checks=element(doc,'nav','ee-checks');
    checks.setAttribute('aria-label','Review answers');
    const list=element(doc,'div','ee-problem-grid');
    list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:6px';
    let started=0;
    entries(payload).forEach((answer,i)=>{
      const page=payload.portableState?.pages?.[answer.sectionId]||{};
      const filled=Boolean(answer.essay?.trim()||page.strokes?.length||page.images?.length||answer.simulationSnapshot);
      if(filled)started++;
      const b=element(doc,'button','',(i+1)+' · '+(filled?'Started':'Blank'));
      b.type='button';b.dataset.empty=String(!filled);b.title=answer.title||answer.sectionId||'Section '+(i+1);
      b.setAttribute('aria-label',b.title+', '+(filled?'started':'blank'));
      b.onclick=()=>{const target=contents.querySelectorAll('[data-ee-answer]')[i];target?.focus();target?.scrollIntoView({block:'center'})};
      list.append(b);
    });
    if(list.childElementCount){
      checks.append(element(doc,'strong','',started+' of '+list.childElementCount+' sections started'),list,element(doc,'small','','Choose a section to review it below. Return to the module to edit your work.'));
      modal.insertBefore(checks,actions);
    }
    heading.firstChild.tabIndex=-1;heading.firstChild.focus({preventScroll:true});
    const ready=typeset(contents).then(()=>records.forEach(r=>sizeSheet(r.sheet)));
    ready.catch(error=>{status.textContent='Preview: '+error.message;});
    modal.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
    modal.addEventListener('close',()=>{root.MathJax?.typesetClear?.([contents]);modal.remove();},{once:true});
    submit.onclick=async()=>{
      if(busy)return;
      setBusy(true);location.setBusy(true);
      status.textContent='Choose a folder and filename…';
      try {
        const result=await saveSubmission({filename:input.value,folder:location.getFolder(),validate,build:async name=>{
          status.textContent='Preparing your submission…';await ready;
          const signed=prepare ? await prepare() : payload;if(!signed)return null;
          root.MathJax?.typesetClear?.([contents]);records=renderAnswers(contents,signed,sanitize);await typeset(contents);
          const pdf=await createPdf(signed,records,message=>{status.textContent=message;});
          status.textContent='Packaging JSON and PDF…';
          const bytes=await packageFiles(signed,pdf,name);
          await verifyPackage(bytes,signed,pdf,name);
          return new Blob([bytes],{type:'application/zip'});
        }});
        if(result.mode==='cancelled')status.textContent='Save cancelled. Your work is unchanged.';
        else if(result.mode==='invalid')status.textContent='Return to your work to complete the required information.';
        else {
          input.value=result.filename;
          status.textContent=savedMessage(result)+(payload.sectionSubmission?' — problem copy only.':' — upload this ZIP to Canvas.');
          if(onSaved)onSaved(result);
        }
      } catch(error) {
        console.error('Course submission export:',error);
        status.textContent='Could not save the ZIP: '+(error.message || 'Please try again.')+' Your work remains open.';
      } finally {setBusy(false);location.setBusy(false);}
    };
    return modal;
  }
  return {baseName,defaultName,packageFiles,saveFile,saveSubmission,savePdf,open,openJson,createPdf,folderControls};
});
