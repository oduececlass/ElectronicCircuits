(function(global){
 'use strict';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function chip(tex){return '<span class="ece-nb-eq" contenteditable="false" data-latex="'+esc(tex)+'" title="Double-click to edit equation">'+esc('\\('+tex+'\\)')+'</span>';}
 function clean(node,plain){
  if(node.nodeType===3)return plain?node.data:esc(node.data);
  if(node.nodeType!==1)return '';
  if(node.hasAttribute('data-latex'))return plain?'\\('+node.dataset.latex+'\\)':chip(node.dataset.latex);
  if(/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH)$/.test(node.tagName))return '';
  if(node.tagName==='BR')return plain?'\n':'<br>';
  const text=[...node.childNodes].map(n=>clean(n,plain)).join('');
  if(plain)return text+(/^(DIV|P|LI)$/.test(node.tagName)?'\n':'');
  const tag=/^(B|STRONG|I|EM|U|SUB|SUP|DIV|P|UL|OL|LI|TABLE|THEAD|TBODY|TR|TH|TD)$/.test(node.tagName)?node.tagName.toLowerCase():'';
  return tag?'<'+tag+'>'+text+'</'+tag+'>':text;
 }
 const getText=el=>[...el.childNodes].map(n=>clean(n,true)).join('').replace(/\n$/,'');
 const getHTML=el=>global.ElectronicCircuitsEval?.sanitizeRichHtml?.(el.innerHTML)??[...el.childNodes].map(n=>clean(n,false)).join('');
 const histories=new WeakMap();
 function rememberConversion(el,before){const h=histories.get(el)||{undo:[],redo:[]};h.undo.push({before,after:getHTML(el)});h.undo=h.undo.slice(-5);h.redo=[];histories.set(el,h);}
 function hydrate(el,html,text){
  if(html){const doc=new DOMParser().parseFromString(html,'text/html');el.innerHTML=getHTML(doc.body);}
  else el.innerHTML=String(text||'').split(/(\\\([\s\S]*?\\\))/).map(s=>s.startsWith('\\(')?chip(s.slice(2,-2)):esc(s)).join('');
  typeset(el);
 }
 function typeset(el){if(global.MathJax?.typesetPromise)global.MathJax.typesetPromise([el]).catch(()=>{});}
 function convert(el,all=false){
  const sel=global.getSelection();if(!sel?.rangeCount)return false;
  const r=sel.getRangeAt(0).cloneRange();if(!el.contains(r.commonAncestorContainer))return false;
  const before=getHTML(el);
  if(global.ElectronicCircuitsHW2Math){
   const plan=global.ElectronicCircuitsHW2Math.plan(el,[],r.collapsed?null:r);
   if(plan.items.length){
    for(const item of [...plan.items].sort((a,b)=>b.range.compareBoundaryPoints(Range.START_TO_START,a.range))){sel.removeAllRanges();sel.addRange(item.range);document.execCommand('insertHTML',false,chip(item.latex)+'&#160;');}
    rememberConversion(el,before);el.dispatchEvent(new Event('input',{bubbles:true}));typeset(el);return true;
   }
   // Keep explicit LaTeX editing supported; leave incomplete plain expressions untouched.
   if(!getText(el).includes('\\'))return false;
  }
  if(r.collapsed){
   const n=r.startContainer;if(n.nodeType!==3||n.parentElement.closest('[data-latex]'))return false;
   const pos=r.startOffset,start=n.data.lastIndexOf('\n',pos-1)+1,end=n.data.indexOf('\n',pos);
   r.setStart(n,start);r.setEnd(n,end<0?n.length:end);
  }
  if(r.cloneContents().querySelector?.('[data-latex]'))return false;
  const raw=r.toString();if(!raw.trim())return false;
  const segments=global.MathBox.segment(raw,{autodetect:true,quotes:true});
  if(!segments.some(s=>s.t!=='text'))return false;
  const html=segments.map(s=>s.t==='text'?esc(s.body):chip(segments.length===1&&s.auto?global.MathBox.toLatex(raw.trim()):s.t==='ascii'?global.MathBox.toLatex(s.body):s.body)).join('');
  sel.removeAllRanges();sel.addRange(r);document.execCommand('insertHTML',false,html+'&#160;');
  rememberConversion(el,before);el.dispatchEvent(new Event('input',{bubbles:true}));typeset(el);return true;
 }
 function attach(el,{onChange,editOnDoubleClick=true}={}){
  if(el.dataset.equationInput)return;el.dataset.equationInput='true';
  el.setAttribute('aria-keyshortcuts','Control+Shift+Enter Meta+Shift+Enter');
  el.addEventListener('keydown',e=>{
   if(!el.isContentEditable)return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    const h=histories.get(el),redo=e.shiftKey,stack=redo?h?.redo:h?.undo,item=stack?.at(-1);
    if(item&&getHTML(el)===(redo?item.before:item.after)){
     e.preventDefault();e.stopPropagation();stack.pop();(redo?h.undo:h.redo).push(item);hydrate(el,redo?item.after:item.before,'');el.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
   }
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))e.stopPropagation();
   if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key==='Enter'){
    e.preventDefault();e.stopPropagation();convert(el);
   }
  });
  el.addEventListener('input',()=>onChange?.(getText(el),getHTML(el)));
  if(editOnDoubleClick)el.addEventListener('dblclick',e=>{
   const eq=e.target.closest('[data-latex]');if(!eq||!el.contains(eq)||el.contentEditable==='false')return;
   const range=document.createRange();range.selectNode(eq);const sel=global.getSelection();sel.removeAllRanges();sel.addRange(range);
   document.execCommand('insertText',false,'$'+eq.dataset.latex+'$');el.dispatchEvent(new Event('input',{bubbles:true}));
  });
 }
 global.ElectronicCircuitsEquationInput={attach,convert,hydrate,getText,getHTML};
})(window);
