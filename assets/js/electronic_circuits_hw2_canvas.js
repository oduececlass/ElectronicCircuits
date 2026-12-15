/* HW2 unified canvas, adapted for module editors. Drawing/table/image engine is extracted from HW2. */
(function(global){
 'use strict';
 const instances=new Map();let serial=0;
 function mount(editor,options={}){
  if(editor._hw2Canvas)return editor._hw2Canvas;
  installStyles();
  const legacyRibbon=editor.closest('.ece-nb-editor-wrap')?.querySelector(':scope > .ece-nb-ribbon');
  const legacyGroups=legacyRibbon?[...legacyRibbon.children]:[];
  const card=document.createElement('div');card.className='module-hw-canvas';card.id='ece-nb-module-canvas-'+(++serial);
  const wrap=document.createElement('div');wrap.className='ece-nb-editor-wrap';card.append(wrap);
  editor.before(card);editor.classList.add('ece-nb-editor');
  const tools=document.createElement('div');tools.className='hw-compact-toolbar';tools.setAttribute('role','toolbar');tools.setAttribute('aria-label','Homework canvas tools');
  const ribbon=document.createElement('div');ribbon.className='ece-nb-ribbon';tools.append(ribbon);wrap.append(tools,editor);
  const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='hw-dr-btn';b.textContent=label;b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=action;ribbon.append(b);return b;};
  const convertButton=button('Convert to equations',()=>{editor.focus();global.ElectronicCircuitsEquationInput.convert(editor,true);});convertButton.classList.add('primary');
  const equationButton=button('Σ Equation',()=>{
    editor.focus();
    const selection=global.getSelection();
    const saved=selection?.rangeCount&&editor.contains(selection.anchorNode)?selection.getRangeAt(0).cloneRange():null;
    const dialog=document.createElement('dialog');
    dialog.dataset.typedEquation='true';
    dialog.style.cssText='border:1px solid #bbcbd6;border-radius:12px;padding:20px;max-width:90vw';
    dialog.innerHTML='<form method="dialog"><label>Type an equation or LaTeX<br><input autofocus required autocomplete="off" style="font:16px monospace;padding:9px;width:min(380px,68vw)"></label><p>Type directly. Paste is disabled.</p><button value="insert">Insert</button> <button formnovalidate value="cancel">Cancel</button></form>';
    document.body.append(dialog);
    dialog.addEventListener('close',()=>{
      const raw=dialog.querySelector('input').value.trim(),insert=dialog.returnValue==='insert';
      dialog.remove();editor.focus();
      if(saved&&editor.contains(saved.commonAncestorContainer)){selection.removeAllRanges();selection.addRange(saved);}
      if(!insert||!raw)return;
    const tex=raw.includes('\\')?raw:(global.ElectronicCircuitsHW2Math.parse(raw,0,true)?.latex||global.MathBox.toLatex(raw));
    const chip=document.createElement('span');chip.className='ece-nb-eq';chip.contentEditable='false';chip.dataset.latex=tex;chip.textContent='\\('+tex+'\\)';
    document.execCommand('insertHTML',false,chip.outerHTML+'&#160;');editor.dispatchEvent(new Event('input',{bubbles:true}));global.MathJax?.typesetPromise?.([editor]).catch(()=>{});
    },{once:true});
    dialog.showModal();
  });
  for(const [label,cmd] of [['Bold','bold'],['Italic','italic'],['Underline','underline'],['Subscript','subscript'],['Superscript','superscript'],['Bullets','insertUnorderedList'],['Numbered list','insertOrderedList']])button(label,()=>{editor.focus();document.execCommand(cmd);editor.dispatchEvent(new Event('input',{bubbles:true}));});
  const tableButton=button('Table',()=>{editor.focus();document.execCommand('insertHTML',false,'<table><tbody><tr><td>Quantity</td><td>Value / units</td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>');editor.dispatchEvent(new Event('input',{bubbles:true}));});
  const expandButton=button('⤢ Expand',()=>{const on=card.classList.toggle('canvas-expanded');expandButton.textContent=on?'⤡ Shrink':'⤢ Expand';api?.resizeAndRender();});
  let ready=false,pending=false,disposed=false;const removers=[],observers=[];
  function listen(target,name,fn,opts){target.addEventListener(name,fn,opts);removers.push(()=>target.removeEventListener(name,fn,opts));}
  class TrackedResizeObserver extends ResizeObserver{constructor(fn){super(fn);observers.push(this);}}
  class TrackedMutationObserver extends MutationObserver{constructor(fn){super(fn);observers.push(this);}}
  const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>{storage.set(k,v);queueSave();}};
  const inkStore={},canvasInstances=new Map();
  const saveInkStore=()=>queueSave(),saveNotice=()=>queueSave();
  function queueSave(){if(!ready||pending||disposed)return;pending=true;queueMicrotask(()=>{pending=false;if(!disposed)options.onChange?.(api.pageData());});}
  // HW2_ENGINE
  function attachUnifiedCanvas(card){
    const pid = (card.id || '').replace(/^ece-nb-/, '') || 'hw1-p1';
    let historyReady=false;
    const wrap = card.querySelector('.ece-nb-editor-wrap');
    const editor = wrap && wrap.querySelector('.ece-nb-editor');
    const ribbon = wrap && wrap.querySelector('.ece-nb-ribbon');
    if(!wrap || !editor || !ribbon || wrap.querySelector('.hw-draw-ribbon')) return;

    // 2a. Insert compact OneNote-style Draw Ribbon directly below the Rich-Text / Equation ribbon
    const drawBar = document.createElement('div');
    drawBar.className = 'hw-draw-ribbon';
    drawBar.setAttribute('role', 'toolbar');
    drawBar.setAttribute('aria-label', 'Drawing canvas tools');
    drawBar.innerHTML = `
      <button type="button" class="hw-dr-btn active" data-tool="type" title="Type text &amp; insert LaTeX equations">🖱 Type / Eq</button>
      <span class="hw-dr-sep" aria-hidden="true"></span>
      <div class="hw-dr-wrap" data-pop-group="pen">
        <button type="button" class="hw-dr-btn" data-pop-trigger="pen" data-active-sub="pen" title="Pen tool &amp; ink colors"><span class="hw-dr-dot" data-pen-dot style="background:#172b3c"></span>Pen <span class="hw-dr-caret">▾</span></button>
        <div class="hw-dr-pop" data-pop="pen" style="min-width:190px">
          <div class="hw-dr-pop-title">Pen Color</div>
          <div class="hw-dr-colors" style="border-top:0;margin-top:0;padding:4px;flex-wrap:wrap">
            <button type="button" class="hw-dr-swatch active" data-scolor="#172b3c" style="background:#172b3c" title="Black"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#dc2626" style="background:#dc2626" title="Red"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#2563eb" style="background:#2563eb" title="Blue"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#08795c" style="background:#08795c" title="Green"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#d97706" style="background:#d97706" title="Orange"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#7c3aed" style="background:#7c3aed" title="Purple"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#0891b2" style="background:#0891b2" title="Teal"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#78350f" style="background:#78350f" title="Brown"></button>
          </div>
          <div class="hw-dr-pop-hint">Click a swatch to switch ink color</div>
        </div>
      </div>
      <button type="button" class="hw-dr-btn" data-tool="pencil" data-color="#475569" title="Pencil">✏️ Pencil</button>
      <button type="button" class="hw-dr-btn" data-tool="highlighter" data-color="#facc15" title="Yellow Highlighter">🖍️ Highlight</button>
      <span class="hw-dr-sep" aria-hidden="true"></span>
      <div class="hw-dr-wrap" data-pop-group="line">
        <button type="button" class="hw-dr-btn" data-pop-trigger="line" data-active-sub="line" title="Line styles &amp; axes">╱ Line <span class="hw-dr-caret">▾</span></button>
        <div class="hw-dr-pop" data-pop="line">
          <div class="hw-dr-pop-title">Lines &amp; Axes</div>
          <div class="hw-dr-pop-grid">
            <button type="button" class="hw-dr-opt active" data-shape="line" data-label="╱ Line">╱ Solid Line</button>
            <button type="button" class="hw-dr-opt" data-shape="line-dashed" data-label="╌ Dashed">╌ Dashed</button>
            <button type="button" class="hw-dr-opt" data-shape="line-dotted" data-label="┈ Dotted">┈ Dotted</button>
            <button type="button" class="hw-dr-opt" data-shape="axes" data-label="∟ XY Axes">∟ XY Axes</button>
          </div>
          <div class="hw-dr-colors">
            <button type="button" class="hw-dr-swatch active" data-scolor="#172b3c" style="background:#172b3c" title="Black"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#dc2626" style="background:#dc2626" title="Red"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#2563eb" style="background:#2563eb" title="Blue"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#08795c" style="background:#08795c" title="Green"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#d97706" style="background:#d97706" title="Orange"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#7c3aed" style="background:#7c3aed" title="Purple"></button>
          </div>
          <div class="hw-dr-pop-hint">Hold Shift to snap to 45°</div>
        </div>
      </div>
      <div class="hw-dr-wrap" data-pop-group="arrow">
        <button type="button" class="hw-dr-btn" data-pop-trigger="arrow" data-active-sub="arrow" title="Arrow &amp; vector styles">↗ Arrow <span class="hw-dr-caret">▾</span></button>
        <div class="hw-dr-pop" data-pop="arrow">
          <div class="hw-dr-pop-title">Arrows &amp; Vectors</div>
          <div class="hw-dr-pop-grid">
            <button type="button" class="hw-dr-opt active" data-shape="arrow" data-label="↗ Arrow">↗ Single</button>
            <button type="button" class="hw-dr-opt" data-shape="arrow-both" data-label="↔ Double">↔ Double</button>
            <button type="button" class="hw-dr-opt" data-shape="arrow-dashed" data-label="⇢ Dashed">⇢ Dashed</button>
            <button type="button" class="hw-dr-opt" data-shape="arrow-curved" data-label="↷ Curved">↷ Curved</button>
          </div>
          <div class="hw-dr-colors">
            <button type="button" class="hw-dr-swatch" data-scolor="#172b3c" style="background:#172b3c" title="Black"></button>
            <button type="button" class="hw-dr-swatch active" data-scolor="#dc2626" style="background:#dc2626" title="Red"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#2563eb" style="background:#2563eb" title="Blue"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#08795c" style="background:#08795c" title="Green"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#d97706" style="background:#d97706" title="Orange"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#7c3aed" style="background:#7c3aed" title="Purple"></button>
          </div>
          <div class="hw-dr-pop-hint">Hold Shift to snap angle</div>
        </div>
      </div>
      <div class="hw-dr-wrap" data-pop-group="shape">
        <button type="button" class="hw-dr-btn" data-pop-trigger="shape" data-active-sub="rect" title="Boxes, circles &amp; circuit symbols">▭ Shapes <span class="hw-dr-caret">▾</span></button>
        <div class="hw-dr-pop" data-pop="shape" style="min-width:224px">
          <div class="hw-dr-pop-title">Shapes &amp; EE Symbols</div>
          <div class="hw-dr-pop-grid">
            <button type="button" class="hw-dr-opt active" data-shape="rect" data-label="▭ Box">▭ Box</button>
            <button type="button" class="hw-dr-opt" data-shape="rect-fill" data-label="▤ Shaded">▤ Shaded Box</button>
            <button type="button" class="hw-dr-opt" data-shape="rrect" data-label="▢ Rounded">▢ Rounded</button>
            <button type="button" class="hw-dr-opt" data-shape="ellipse" data-label="◯ Circle">◯ Circle/Oval</button>
            <button type="button" class="hw-dr-opt" data-shape="triangle" data-label="△ Triangle">△ Triangle</button>
            <button type="button" class="hw-dr-opt" data-shape="diode" data-label="▷| Diode">▷| Diode</button>
            <button type="button" class="hw-dr-opt" data-shape="resistor" data-label="⏛ Resistor">⏛ Resistor</button>
          </div>
          <div class="hw-dr-colors">
            <button type="button" class="hw-dr-swatch" data-scolor="#172b3c" style="background:#172b3c" title="Black"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#dc2626" style="background:#dc2626" title="Red"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#2563eb" style="background:#2563eb" title="Blue"></button>
            <button type="button" class="hw-dr-swatch active" data-scolor="#08795c" style="background:#08795c" title="Green"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#d97706" style="background:#d97706" title="Orange"></button>
            <button type="button" class="hw-dr-swatch" data-scolor="#7c3aed" style="background:#7c3aed" title="Purple"></button>
          </div>
          <div class="hw-dr-pop-hint">Hold Shift for square / circle</div>
        </div>
      </div>
      <button type="button" class="hw-dr-btn" data-tool="eraser" title="Stroke Eraser (click or drag across ink)">🧹 Eraser</button>
      <button type="button" class="hw-dr-btn" data-insert-img title="Insert image (or paste Ctrl+V / drag-and-drop onto canvas)">🖼️ Image</button>
      <button type="button" class="hw-dr-btn" data-insert-circuit title="Insert this problem's circuit diagram onto the canvas for annotation">📐 Circuit</button>
      <input type="file" data-img-input accept="image/*" style="display:none">
      <span class="hw-dr-sep" aria-hidden="true"></span>
      <div class="hw-dr-size" role="group" aria-label="Stroke size">
        <button type="button" class="hw-dr-szbtn" data-sz="2" title="Fine">S</button>
        <button type="button" class="hw-dr-szbtn active" data-sz="3.2" title="Medium">M</button>
        <button type="button" class="hw-dr-szbtn" data-sz="5.5" title="Thick">L</button>
      </div>
      <div class="hw-dr-right">
        <button type="button" class="hw-dr-btn" data-bg-cycle title="Cycle paper background: Blank / Grid / Ruled">⊞ Grid</button>
        <button type="button" class="hw-dr-btn" data-taller title="Add more vertical drawing/writing room">+ Taller</button>
        <button type="button" class="hw-dr-btn" data-undo title="Undo ink (Ctrl+Z)">↶</button>
        <button type="button" class="hw-dr-btn" data-redo title="Redo ink">↷</button>
        <button type="button" class="hw-dr-btn" data-clear-ink title="Clear all ink on this problem">🗑 Clear Ink</button>
      </div>
    `;
    const eqBar = wrap.querySelector('[data-nb-eqbar]');
    if(eqBar) eqBar.insertAdjacentElement('afterend', drawBar);
    else ribbon.insertAdjacentElement('afterend', drawBar);


    const compact=tools;
    compact.append(drawBar);
    const groups=legacyGroups;
    const equationBtn=legacyRibbon?.querySelector('[data-nb-eq-btn]')||equationButton;
    const convertBtn=convertButton;
    const selectBtn=button('Selection',()=>global.ElectronicCircuitsEquationInput.convert(editor));
    const formatButtons=[...ribbon.children].filter(el=>![convertBtn,equationButton,tableButton,expandButton,selectBtn].includes(el));
    ribbon.replaceChildren();
    if(legacyRibbon){legacyRibbon.hidden=true;legacyRibbon.style.setProperty('display','none','important');}
    const expandGroup=expandButton;
    const menus = [];
    function closeCompactMenus(except){
      menus.forEach(m=>{
        if(m===except)return;
        if(typeof m.panel.hidePopover==='function' && m.panel.matches(':popover-open'))m.panel.hidePopover();
        m.panel.hidden=true;
        m.trigger.setAttribute('aria-expanded','false');
        m.panel.querySelectorAll('.hw-dr-pop.open').forEach(p=>p.classList.remove('open'));
      });
    }
    function positionCompactMenu(m){
      const r=m.trigger.getBoundingClientRect(), p=m.panel.getBoundingClientRect();
      m.panel.style.left=Math.max(8,Math.min(r.left,window.innerWidth-p.width-8))+'px';
      m.panel.style.top=Math.max(8, r.bottom+p.height+10<=window.innerHeight ? r.bottom+5 : r.top-p.height-5)+'px';
    }
    function compactMenu(parent,label,heading){
      const trigger=document.createElement('button');trigger.type='button';trigger.className='hw-compact-trigger';
      trigger.innerHTML=label+' <span class="hw-dr-caret" aria-hidden="true">▾</span>';
      trigger.setAttribute('aria-label',heading);trigger.setAttribute('aria-expanded','false');
      const panel=document.createElement('div');panel.className='hw-compact-menu';panel.hidden=true;
      panel.setAttribute('popover','manual');panel.setAttribute('aria-label',heading);panel.setAttribute('role','group');
      const menuTitle=document.createElement('div');menuTitle.className='hw-compact-menu-title';menuTitle.textContent=heading;
      const items=document.createElement('div');items.className='hw-compact-items';panel.append(menuTitle,items);
      parent.append(trigger,panel);
      const m={trigger,panel,items};menus.push(m);
      panel.id=pid+'-menu-'+menus.length;
      trigger.setAttribute('aria-controls',panel.id);
      trigger.addEventListener('keydown',e=>{
        if(e.key!=='ArrowDown')return;
        e.preventDefault();if(panel.hidden)trigger.click();
        panel.querySelector('button:not(:disabled),select:not(:disabled)')?.focus();
      });
      panel.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();closeCompactMenus();trigger.focus()}
      });
      trigger.addEventListener('mousedown',e=>e.preventDefault());
      trigger.addEventListener('click',e=>{
        e.stopPropagation();const wasOpen=!panel.hidden;closeCompactMenus();
        if(wasOpen)return;
        panel.hidden=false;if(typeof panel.showPopover==='function')panel.showPopover();positionCompactMenu(m);trigger.setAttribute('aria-expanded','true');
      });
      // Simple menu actions close the menu; drawing style submenus remain open for color/shape choices.
      panel.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(b&&!b.closest('.hw-dr-wrap'))closeCompactMenus();
      });
      panel.addEventListener('change',e=>{if(e.target.matches('select:not([data-text-format])'))closeCompactMenus();});
      return m;
    }
    const formatMenu=compactMenu(ribbon,'Aa Format','Text formatting');

    formatMenu.items.append(...(legacyRibbon?groups.slice(0,3):formatButtons));
    let savedRange=null;
    editor.captureFormatSelection=()=>{
      const sel=getSelection();
      if(sel.rangeCount&&editor.contains(sel.anchorNode))savedRange=sel.getRangeAt(0).cloneRange();
    };
    for(const [name,cmd,values] of [['Font','fontName',['Arial','Calibri','Cambria','Georgia','Times New Roman','Verdana','Courier New','Consolas']],['Size','fontSize',[12,14,16,18,20,24,32]]]){
      const field=document.createElement('select');field.dataset.textFormat=cmd;field.setAttribute('aria-label',name);
      field.add(new Option(name,''));
      values.forEach((v,i)=>field.add(new Option(v,cmd==='fontSize'?String(i+1):v)));
      field.onchange=()=>{
        if(!field.value)return;
        editor.focus();
        if(savedRange&&editor.contains(savedRange.commonAncestorContainer)){const sel=getSelection();sel.removeAllRanges();sel.addRange(savedRange)}
        document.execCommand(cmd,false,field.value);editor.dispatchEvent(new Event('input',{bubbles:true}));
      };
      formatMenu.items.prepend(field);
    }
    editor.addEventListener('keydown',()=>{if(!formatMenu.panel.hidden)closeCompactMenus()});
    formatMenu.trigger.addEventListener('mousedown',()=>{
      const sel=getSelection();
      if(!sel.rangeCount||!editor.contains(sel.anchorNode))return;
      editor.captureFormatSelection?.();
      for(const input of formatMenu.items.querySelectorAll('[data-text-format]')){
        const cmd=input.dataset.textFormat;
        const value=document.queryCommandValue(cmd).replace(/["']/g,'');
        const match=Array.from(input.options).find(o=>o.value===value||
          (o.value.startsWith('#')&&value==='rgb('+o.value.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')'));
        input.value=match?.value||'';
      }
    });
    equationBtn.textContent='∑ Equation';
    selectBtn.textContent='Selection';
    selectBtn.setAttribute('aria-label','Convert selection');
    ribbon.append(equationBtn);

    ribbon.append(convertBtn,selectBtn);
    const mathMenu=compactMenu(ribbon,'More','More math and insertion tools');
    mathMenu.items.append(legacyRibbon?.querySelector('[data-nb-tbl-btn]')||tableButton);
    if(groups[4])mathMenu.items.append(groups[4]);
    const typeBtn=drawBar.querySelector('[data-tool="type"]');
    const penWrap=drawBar.querySelector('[data-pop-group="pen"]');
    const pageTools=drawBar.querySelector('.hw-dr-right');
    const drawItems=Array.from(drawBar.children).filter(el=>el!==typeBtn&&el!==pageTools&&!el.matches('.hw-dr-sep'));
    drawBar.querySelectorAll(':scope > .hw-dr-sep').forEach(el=>el.remove());
    typeBtn.textContent='Type / Eq';
    const quickPen=document.createElement('button');quickPen.type='button';quickPen.className='hw-dr-btn';quickPen.dataset.tool='pen';quickPen.title='Start drawing with the pen; colors in Draw menu';quickPen.textContent='✎ Pen';
    drawBar.append(quickPen);
    const drawMenu=compactMenu(drawBar,'Draw','Drawing tools & stroke size');
    drawMenu.items.append(...drawItems);
    const pageMenu=compactMenu(drawBar,'Page','Canvas background, size & ink history');
    pageMenu.items.append(pageTools);
    const gridToggle=document.createElement('button');
    gridToggle.type='button';gridToggle.className='hw-dr-btn hw-grid-toggle';
    gridToggle.setAttribute('data-grid-toggle','');
    gridToggle.setAttribute('aria-label','Canvas grid');
    gridToggle.setAttribute('aria-pressed','false');
    gridToggle.title='Toggle canvas grid on or off';
    gridToggle.textContent='⊞ Grid Off';
    gridToggle.addEventListener('mousedown',e=>e.preventDefault());
    drawBar.insertBefore(gridToggle,pageMenu.trigger);
    compact.append(expandGroup);const feedback=card.querySelector('.hw-conversion-feedback');if(feedback)compact.after(feedback);
    listen(document,'click',e=>{if(!menus.some(m=>m.trigger.contains(e.target)||m.panel.contains(e.target)))closeCompactMenus();});
    listen(document,'keydown',e=>{if(e.key==='Escape'&&menus.some(m=>!m.panel.hidden)){const active=menus.find(m=>!m.panel.hidden);e.preventDefault();e.stopImmediatePropagation();closeCompactMenus();active?.trigger.focus();}},true);
    listen(window,'resize',()=>menus.forEach(m=>{if(!m.panel.hidden)positionCompactMenu(m);}));
    listen(window,'scroll',()=>menus.forEach(m=>{if(!m.panel.hidden)positionCompactMenu(m);}),true);
    // Keep one row at small widths by placing the less frequent selection action in More.
    function adaptCompact(){
      if(compact.clientWidth===0)return;
      const narrow=compact.clientWidth<880;
      if(narrow&&selectBtn.parentNode===ribbon)mathMenu.items.prepend(selectBtn);
      else if(!narrow&&selectBtn.parentNode!==ribbon)ribbon.insertBefore(selectBtn,mathMenu.trigger);
      if(narrow)selectBtn.textContent='Convert selection';else selectBtn.textContent='Selection';
    }
    if(typeof ResizeObserver==='function')new TrackedResizeObserver(()=>requestAnimationFrame(adaptCompact)).observe(compact);
    adaptCompact();


    // 2b. Wrap the existing .ece-nb-editor inside .hw-page-stage with an overlaid transparent ink canvas + dot cursor
    const DEFAULT_STAGE_H = 280;
    const stage = document.createElement('div');
    stage.className = 'hw-page-stage';
    stage.dataset.bg = (inkStore[pid] && inkStore[pid].bg) || 'grid';
    const initStageH = (inkStore[pid] && inkStore[pid].minH) ? inkStore[pid].minH : DEFAULT_STAGE_H;
    stage.style.minHeight = initStageH + 'px';
    editor.style.minHeight = initStageH + 'px';
    const stageViewport = document.createElement('div');
    stageViewport.className = 'hw-stage-viewport';
    editor.parentNode.insertBefore(stageViewport, editor);
    stageViewport.appendChild(stage);
    stage.appendChild(editor);
    editor.addEventListener('input',()=>requestAnimationFrame(resizeAndRender));

    // Bottom drag-to-resize bar + bottom-right corner grip + live W x H px readout
    const resizer = document.createElement('div');
    resizer.className = 'hw-stage-resizer';
    resizer.title = 'Drag up or down to resize canvas height';
    resizer.innerHTML = `
      <span class="hw-stage-grip-pill" aria-hidden="true"></span>
      <span class="hw-stage-size-badge" data-stage-size>—</span>
      <span class="hw-stage-corner" aria-hidden="true">◢</span>
    `;
    stageViewport.insertAdjacentElement('afterend', resizer);
    const sizeBadge = resizer.querySelector('[data-stage-size]');

    function updateSizeBadge(){
      if(!sizeBadge) return;
      const r = stage.getBoundingClientRect();
      if(r.width > 0 && r.height > 0){
        sizeBadge.textContent = `${Math.round(r.width)} × ${Math.round(r.height)} px`;
      }
    }

    resizer.addEventListener('pointerdown', e => {
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      resizer.classList.add('dragging');
      const startY = e.clientY;
      const startH = stage.getBoundingClientRect().height;
      const onMove = ev => {
        const nextH = Math.max(160, Math.min(2400, Math.round(startH + (ev.clientY - startY))));
        stage.style.minHeight = nextH + 'px';
        editor.style.minHeight = nextH + 'px';
        resizeAndRender();
        updateSizeBadge();
      };
      const onUp = () => {
        resizer.classList.remove('dragging');
        resizer.removeEventListener('pointermove', onMove);
        resizer.removeEventListener('pointerup', onUp);
        resizer.removeEventListener('pointercancel', onUp);
        persist();
      };
      resizer.addEventListener('pointermove', onMove);
      resizer.addEventListener('pointerup', onUp);
      resizer.addEventListener('pointercancel', onUp);
    });

    const canvas = document.createElement('canvas');
    canvas.className = 'hw-ink-layer';
    stage.appendChild(canvas);
    const cacheCanvas = document.createElement('canvas');
    const cacheCtx = cacheCanvas.getContext('2d');
    let cacheDirty = true;

    const dot = document.createElement('div');
    dot.className = 'hw-dot-cursor';
    stage.appendChild(dot);

    let ctx = canvas.getContext('2d');
    let strokes = (inkStore[pid] && Array.isArray(inkStore[pid].strokes)) ? inkStore[pid].strokes : [];
    let imgItems = [];
    let eraseSnapshot = null;
    let eraseDirty = false;
    function cloneStrokes(arr){ return JSON.parse(JSON.stringify(arr)); }
    let tool = 'type';
    let color = '#172b3c';
    let size = 3.2;
    let drawing = false;
    let current = null;

    function persist(){
      followPins();
      resizeAndRender();
      inkStore[pid] = {
        width:stage.clientWidth || inkStore[pid]?.width,
        bg: stage.dataset.bg || 'grid',
        minH: parseInt(stage.style.minHeight, 10) || DEFAULT_STAGE_H,
        strokes
      };
      saveInkStore(pid);
      recordSoon('ink');

    }

    function updateDotStyle(){
      if(tool === 'type'){
        dot.classList.remove('visible');
        return;
      }
      const d = tool === 'highlighter' ? Math.max(18, size * 5) : (tool === 'eraser' ? 18 : Math.max(7, size * 2.2));
      dot.style.width = d + 'px';
      dot.style.height = d + 'px';
      if(tool === 'eraser'){
        dot.style.background = 'rgba(255,255,255,.75)';
        dot.style.border = '2px solid #dc2626';
      } else if(tool === 'highlighter'){
        dot.style.background = 'rgba(250,204,21,.45)';
        dot.style.border = '1.5px solid #ca8a04';
      } else {
        dot.style.background = color;
        dot.style.border = '1.5px solid rgba(255,255,255,.85)';
      }
    }

    const SHAPE_TOOLS = new Set([
      'line','line-dashed','line-dotted','axes',
      'arrow','arrow-both','arrow-dashed','arrow-curved',
      'rect','rect-fill','rrect','ellipse','triangle','diode','resistor'
    ]);
    const GROUP_OF = {
      'pen':'pen',
      'line':'line','line-dashed':'line','line-dotted':'line','axes':'line',
      'arrow':'arrow','arrow-both':'arrow','arrow-dashed':'arrow','arrow-curved':'arrow',
      'rect':'shape','rect-fill':'shape','rrect':'shape','ellipse':'shape','triangle':'shape','diode':'shape','resistor':'shape'
    };
    const groupColor = { pen: '#172b3c', line: '#172b3c', arrow: '#dc2626', shape: '#08795c' };

    function closeAllPops(){
      drawBar.querySelectorAll('.hw-dr-pop.open').forEach(p => p.classList.remove('open'));
    }

    function setTool(newTool, newColor){
      readyToSelect=false;hoverFrame.hidden=true;
      if(drawing&&newTool!==tool)endContact();
      const inking=['pen','pencil','highlighter','eraser'].includes(newTool);
      if((inking||newTool==='select')&&editor.contains(document.activeElement))document.activeElement.blur();
      editor.inert=inking;
      stage.classList.toggle('ee-inking',inking);
      stage.style.touchAction=inking?'none':'';
      canvas.style.touchAction=(newTool!=='type')?'none':'';
      tool = newTool;
      refresh();
      if(newColor) color = newColor;
      stage.classList.toggle('is-drawing', tool !== 'type');
      drawBar.querySelectorAll('[data-tool]').forEach(b => {
        const match = b.dataset.tool === tool && (!b.dataset.color || b.dataset.color === color || (tool !== 'pen'));
        b.classList.toggle('active', match);
      });
      const grp = GROUP_OF[tool] || '';
      drawBar.querySelectorAll('[data-pop-trigger]').forEach(b => {
        b.classList.toggle('active', b.dataset.popTrigger === grp);
      });
      updateDotStyle();
      if(tool === 'type') editor.focus();
    }

    function drawArrowHead(x, y, ang, head){
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - head * Math.cos(ang - 0.44), y - head * Math.sin(ang - 0.44));
      ctx.moveTo(x, y);
      ctx.lineTo(x - head * Math.cos(ang + 0.44), y - head * Math.sin(ang + 0.44));
      ctx.stroke();
    }

    function drawOne(s){
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if(s.tool === 'highlighter'){
        ctx.globalAlpha = 0.36;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * 5;
      } else if(s.tool === 'pencil'){
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1.4, s.size * 0.7);
      } else {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
      }

      const pts = s.pts || [];
      if(s.tool==='wire'){
        ctx.beginPath();for(const p of pts)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();return;
      }

      if(s.tool==='symbol' && Object.hasOwn(symbols,s.name) && pts.length===2){
        const [a,b]=pts;
        const vertical=s.rot===90||s.rot===270;
        ctx.translate((a.x+b.x)/2,(a.y+b.y)/2);ctx.rotate((Number(s.rot)||0)*Math.PI/180);

        if(Object.hasOwn(devices,s.name)){
          const device=devices[s.name],sx=(vertical?b.y-a.y:b.x-a.x)/48,sy=(vertical?b.x-a.x:b.y-a.y)/64;
          ctx.scale(sx,sy);ctx.translate(-24,-32);
          if(sx>0&&sy>0)ctx.lineWidth*=Math.min(1,Math.min(sx,sy)/Math.max(sx,sy)*1.6);
          ctx.stroke(new Path2D(device.body));ctx.fillStyle=s.color;ctx.fill(new Path2D(device.arrow));ctx.restore();return;
        }
        ctx.scale((vertical?b.y-a.y:b.x-a.x)/80,(vertical?b.x-a.x:b.y-a.y)/40);ctx.translate(-40,-20);
        const path=new Path2D(symbols[s.name]);
        if(s.name==='Junction'){ctx.fillStyle=s.color;ctx.fill(path)}else ctx.stroke(path);ctx.restore();return;
      }
      const penWidthAt = p => {
        const clamped = Math.max(0.05, Math.min(1, Number.isFinite(p) ? p : 0.5));
        return Math.max(0.75, s.size * (0.55 + 0.85 * Math.pow(clamped, 0.75)));
      };
      if(pts.length < 2){
        if(pts.length === 1){
          ctx.fillStyle = s.color;
          const r = s.tool === 'pen' && Number.isFinite(pts[0].pressure)
            ? penWidthAt(pts[0].pressure) / 2
            : Math.max(1.5, s.size / 2);
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      const a = pts[0], b = pts[pts.length - 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const head = Math.max(10, s.size * 3.4);

      if(s.tool === 'line' || s.tool === 'line-dashed' || s.tool === 'line-dotted'){
        if(s.tool === 'line-dashed') ctx.setLineDash([8, 6]);
        else if(s.tool === 'line-dotted') ctx.setLineDash([2, 6]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      } else if(s.tool === 'axes'){
        // Draw clean L-shaped XY coordinate axes with arrowheads
        const ox = Math.min(a.x, b.x), oy = Math.max(a.y, b.y);
        const topY = Math.min(a.y, b.y), rightX = Math.max(a.x, b.x);
        ctx.beginPath();
        ctx.moveTo(ox, topY); ctx.lineTo(ox, oy); ctx.lineTo(rightX, oy);
        ctx.stroke();
        drawArrowHead(ox, topY, -Math.PI / 2, head * 0.85);
        drawArrowHead(rightX, oy, 0, head * 0.85);
      } else if(s.tool === 'arrow' || s.tool === 'arrow-both' || s.tool === 'arrow-dashed'){
        if(s.tool === 'arrow-dashed') ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
        const ang = Math.atan2(dy, dx);
        drawArrowHead(b.x, b.y, ang, head);
        if(s.tool === 'arrow-both') drawArrowHead(a.x, a.y, ang + Math.PI, head);
      } else if(s.tool === 'arrow-curved'){
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const len = Math.hypot(dx, dy) || 1;
        const bulge = Math.min(70, len * 0.35);
        const cx = mx - (dy / len) * bulge;
        const cy = my + (dx / len) * bulge;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cx, cy, b.x, b.y);
        ctx.stroke();
        const ang = Math.atan2(b.y - cy, b.x - cx);
        drawArrowHead(b.x, b.y, ang, head);
      } else if(s.tool === 'rect' || s.tool === 'rect-fill'){
        if(s.tool === 'rect-fill'){
          ctx.save();
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = s.color;
          ctx.fillRect(a.x, a.y, dx, dy);
          ctx.restore();
        }
        ctx.strokeRect(a.x, a.y, dx, dy);
      } else if(s.tool === 'rrect'){
        const rx = Math.min(a.x, b.x), ry = Math.min(a.y, b.y);
        const rw = Math.abs(dx), rh = Math.abs(dy);
        const r = Math.min(14, rw / 4, rh / 4);
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(rx, ry, rw, rh, r) : ctx.rect(rx, ry, rw, rh);
        ctx.stroke();
      } else if(s.tool === 'ellipse'){
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(dx) / 2, Math.abs(dy) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if(s.tool === 'triangle'){
        ctx.beginPath();
        ctx.moveTo(a.x + dx / 2, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(a.x, b.y);
        ctx.closePath();
        ctx.stroke();
      } else if(s.tool === 'diode'){
        // Horizontal/angled pn-diode symbol (leads + triangle + cathode bar)
        const len = Math.hypot(dx, dy);
        if(len > 12){
          const ang = Math.atan2(dy, dx);
          ctx.translate(a.x, a.y);
          ctx.rotate(ang);
          const mid = len / 2;
          const dw = Math.min(26, len * 0.34);
          const dh = Math.min(18, len * 0.28);
          ctx.beginPath();
          // Anode lead
          ctx.moveTo(0, 0); ctx.lineTo(mid - dw / 2, 0);
          // Triangle
          ctx.moveTo(mid - dw / 2, -dh);
          ctx.lineTo(mid - dw / 2, dh);
          ctx.lineTo(mid + dw / 2, 0);
          ctx.closePath();
          // Cathode bar
          ctx.moveTo(mid + dw / 2, -dh);
          ctx.lineTo(mid + dw / 2, dh);
          // Cathode lead
          ctx.moveTo(mid + dw / 2, 0);
          ctx.lineTo(len, 0);
          ctx.stroke();
        }
      } else if(s.tool === 'resistor'){
        // Engineering zigzag resistor symbol
        const len = Math.hypot(dx, dy);
        if(len > 16){
          const ang = Math.atan2(dy, dx);
          ctx.translate(a.x, a.y);
          ctx.rotate(ang);
          const lead = len * 0.22;
          const body = len - 2 * lead;
          const peaks = 6;
          const amp = Math.min(12, Math.max(6, body * 0.16));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(lead, 0);
          for(let i = 0; i < peaks; i++){
            const x = lead + ((i + 0.5) / peaks) * body;
            const y = (i % 2 === 0 ? -amp : amp);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(len - lead, 0);
          ctx.lineTo(len, 0);
          ctx.stroke();
        }
      } else if(s.tool === 'pen' && pts.some(p => Number.isFinite(p.pressure))){
        // Pressure-sensitive variable-width quadratic ink for Apple Pencil / stylus
        const smoothedP = new Array(pts.length);
        let sp = Number.isFinite(pts[0].pressure) ? pts[0].pressure : 0.5;
        smoothedP[0] = sp;
        for(let i = 1; i < pts.length; i++){
          const raw = Number.isFinite(pts[i].pressure) ? pts[i].pressure : sp;
          sp = sp * 0.55 + raw * 0.45;
          smoothedP[i] = sp;
        }
        let sx = pts[0].x, sy = pts[0].y, sw = penWidthAt(smoothedP[0]);
        for(let i = 1; i < pts.length; i++){
          const isLast = i === pts.length - 1;
          const cx = pts[i].x, cy = pts[i].y;
          const ex = isLast ? cx : (cx + pts[i + 1].x) / 2;
          const ey = isLast ? cy : (cy + pts[i + 1].y) / 2;
          const ew = penWidthAt(isLast ? smoothedP[i] : (smoothedP[i] + smoothedP[i + 1]) / 2);
          const dist = Math.hypot(cx - sx, cy - sy) + Math.hypot(ex - cx, ey - cy);
          const steps = Math.max(1, Math.min(8, Math.ceil(dist / 3.5)));
          let px = sx, py = sy;
          for(let k = 1; k <= steps; k++){
            const t = k / steps, u = 1 - t;
            const nx = u * u * sx + 2 * u * t * cx + t * t * ex;
            const ny = u * u * sy + 2 * u * t * cy + t * t * ey;
            ctx.lineWidth = sw + (ew - sw) * t;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(nx, ny);
            ctx.stroke();
            px = nx; py = ny;
          }
          sx = ex; sy = ey; sw = ew;
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for(let i = 1; i < pts.length - 1; i++){
          const mx = (pts[i].x + pts[i+1].x) / 2;
          const my = (pts[i].y + pts[i+1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    let predictedPts = [];
    function render(){
      const dpr = window.devicePixelRatio || 1;
      if(!drawing) cacheDirty = true;
      if(cacheDirty || cacheCanvas.width !== canvas.width || cacheCanvas.height !== canvas.height){
        if(cacheCanvas.width !== canvas.width || cacheCanvas.height !== canvas.height){
          cacheCanvas.width = canvas.width;
          cacheCanvas.height = canvas.height;
        }
        if(cacheCanvas.width && cacheCanvas.height){
          const prevCtx = ctx;
          ctx = cacheCtx;
          try {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, cacheCanvas.width / dpr, cacheCanvas.height / dpr);
            strokes.forEach(drawOne);
          } finally {
            ctx = prevCtx;
          }
        }
        cacheDirty = false;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      if(cacheCanvas.width && cacheCanvas.height){
        ctx.drawImage(cacheCanvas, 0, 0, canvas.width / dpr, canvas.height / dpr);
      }
      if(current){
        if(predictedPts.length && current.tool === 'pen' && !ruler.visible){
          drawOne({ ...current, pts: current.pts.concat(predictedPts) });
        } else {
          drawOne(current);
        }
      }
      eeOverlay();
    }

    function resizeAndRender(){
      // Reflow only untouched starter diagrams. Never move ink or a placed image.
      const room=stage.parentElement.clientWidth;
      if(room>180&&stage.offsetParent&&!editor.querySelector('[data-ee-box],[data-ee-text]')&&!strokes.length&&!current&&imgItems.length===1){
        const rec=imgItems[0];
        if(rec.isCircuitTemplate&&rec.x===20&&!rec.rot&&!rec.locked&&rec.autoFit!==false&&rec.id!==selectedImgId){
          const target=Math.min(662,room-48);
          if(rec.y===156||rec.y===rec.autoY){
            const text=document.createRange();text.selectNodeContents(editor);
            const bottom=(text.getBoundingClientRect().bottom-stage.getBoundingClientRect().top)/zoom;
            const y=Math.max(156,Math.ceil(bottom)+30);
            if(rec.w!==target||rec.y!==y){
              rec.h=Math.round(rec.h*target/rec.w);rec.w=target;rec.y=rec.autoY=y;
              const item=imgLayer.querySelector('.hw-img-item');
              if(item)Object.assign(item.style,{width:target+'px',height:rec.h+'px',top:y+'px'});
            }
          }
        }
      }
      // Do not clip fixed-position handwritten work or images when a pane narrows.
      let minW = 0;
      for(const box of editor.querySelectorAll('[data-ee-box],[data-ee-text]'))minW=Math.max(minW,box.offsetLeft+box.offsetWidth*(Number(box.dataset.eeScale)||1)+4);
      for(const stroke of strokes) for(const pt of stroke.pts || []) minW = Math.max(minW, pt.x + (stroke.size || 3)*3 + 8);
      for(const im of imgItems){
        const a = (Number(im.rot)||0)*Math.PI/180;
        const w = Number(im.w)||0, h = Number(im.h)||0;
        minW = Math.max(minW, (Number(im.x)||0)+w/2+(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*h)/2+8);
      }
      const minWidth = Math.ceil(minW)+'px';
      if(stage.style.minWidth !== minWidth) stage.style.minWidth = minWidth;
      const rect={width:stage.offsetWidth,height:stage.offsetHeight};
      if(!rect.width || !rect.height) return;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if(canvas.width !== w || canvas.height !== h){
        canvas.width = w;
        canvas.height = h;
      }
      render();
      updateSizeBadge();
    }

    function ptFromEvent(e,r=canvas.getBoundingClientRect()){
      const pt = {
        x: Math.round((e.clientX - r.left) / zoom * 100) / 100,
        y: Math.round((e.clientY - r.top) / zoom * 100) / 100
      };
      if(e.pointerType === 'pen' && Number.isFinite(e.pressure) && e.pressure > 0){
        pt.pressure = Math.round(Math.min(1, e.pressure) * 100) / 100;
      }
      return pt;
    }

    function distToSeg(p, a, b){
      const vx = b.x - a.x, vy = b.y - a.y;
      const l2 = vx * vx + vy * vy;
      if(l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2));
      return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
    }

    function eraseAt(pt){
      const hitR = 14;
      const before = strokes.length;
      strokes = strokes.filter(s => {
        if(s.eePinned||s.eeSet||s.eeGroup)return true;
        if(s.tool==='wire')return !s.pts.some((q,i)=>i&&distToSeg(pt,s.pts[i-1],q)<=hitR);
        const pts = s.pts || [];
        if(pts.length >= 2 && SHAPE_TOOLS.has(s.tool)){
          const a = pts[0], b = pts[pts.length - 1];
          const minX = Math.min(a.x, b.x) - hitR, maxX = Math.max(a.x, b.x) + hitR;
          const minY = Math.min(a.y, b.y) - hitR, maxY = Math.max(a.y, b.y) + hitR;
          if(pt.x < minX || pt.x > maxX || pt.y < minY || pt.y > maxY) return true;
          if(s.tool.startsWith('line') || s.tool.startsWith('arrow') || s.tool === 'diode' || s.tool === 'resistor'){
            return distToSeg(pt, a, b) > hitR;
          }
          // Box / ellipse / triangle / axes: hit anywhere near border or inside shaded box
          if(s.tool === 'rect-fill') return false;
          const onEdge =
            Math.abs(pt.x - Math.min(a.x, b.x)) <= hitR ||
            Math.abs(pt.x - Math.max(a.x, b.x)) <= hitR ||
            Math.abs(pt.y - Math.min(a.y, b.y)) <= hitR ||
            Math.abs(pt.y - Math.max(a.y, b.y)) <= hitR;
          return !onEdge;
        }
        for(let i = 0; i < pts.length; i++){
          const dx = pts[i].x - pt.x, dy = pts[i].y - pt.y;
          if(dx * dx + dy * dy <= hitR * hitR) return false;
        }
        return true;
      });
      if(strokes.length !== before){
        eraseDirty = true;
        render();
        persist();
      }
    }


    // EE Canvas v3.2: keep one native stroke history per problem.
    const bar=document.createElement('div');
    bar.className='ee-tools';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','EE Canvas v3.2');
    stageViewport.before(bar);
    const icons={
      pen:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
      lasso:'M7 16C-2 11 5 3 13 3s13 12 0 14M7 16c-3 4 4 6 5 1s-7-4-5 1q1 4 9 3',
      cut:'M3 14L14 3l7 7-10 11H9zM8 9l7 7M11 21h10',
      ruler:'M2 15L15 2l7 7L9 22zM6 11l3 3m0-6 2 2m1-5 3 3',
      snap:'M4 3v18M20 3v18M1 12h22M8 8l-4 4 4 4m8-8 4 4-4 4',
      label:'M3 8V4h14v4M10 4v16M6 20h8m1-6h8m-4-4v8',
      palm:'M7 13V5a1.5 1.5 0 013 0v6-8a1.5 1.5 0 013 0v8-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7a7 7 0 01-13 4l-4-7q1-3 5 1',
      minus:'M5 12h14',plus:'M5 12h14M12 5v14',remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
    };
    function control(tag,title){
      const el=document.createElement(tag);
      el.title=title;el.setAttribute('aria-label',title);bar.append(el);return el;
    }
    const buttons={};
    function action(id,name,title,fn){
      const b=buttons[id]=control('button',title);
      b.type='button';b.dataset.ee=id;b.onclick=fn;
      if(icons[id]) b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
      b.append(name);return b;
    }
    const presets=[['#172b3c',2],['#2255c3',3],['#bc3434',4]];
    let slot=0;
    action('pen','','Draw with the selected pen',()=>usePen(slot));
    for(let i=0;i<3;i++){
      const b=action('p'+i,'','Pen '+(i+1)+' • customize using color and width',()=>applyColor(presets[i][0],i));
      b.style.setProperty('--swatch',presets[i][0]);
    }
    const picker=control('input','Pen color');picker.type='color';picker.value=presets[0][0];
    const width=control('input','Pen width');width.type='range';width.min=1;width.max=10;width.value=2;
    function usePen(i){
      slot=i;[picker.value,width.value]=presets[i];
      size=Number(width.value);groupColor.pen=picker.value;setTool('pen',picker.value);
    }

    let textColor='#172b3c',customRange=null;
    const swatches=[buttons.p0,buttons.p1,buttons.p2];
    function colorContext(){
      if(tool==='type')return 'Text';
      if(picked?.items)return 'Selection';
      if(tool==='select'&&picked&&!picked.image)return picked.ink?'Ink':'Text';
      if(tool==='lasso'&&selected.size)return 'Ink';
      if(tool==='wire')return 'Wire';if(tool==='symbol')return 'Symbol';
      return 'Pen';
    }
    function syncColors(){
      const mode=colorContext();
      const value=mode==='Text'?textColor:mode==='Pen'?presets[slot][0]:picked?.ink?.color||selected.values().next().value?.color||color;
      picker.value=value;
      picker.title=mode+' color';picker.setAttribute('aria-label',picker.title);
      swatches.forEach((b,i)=>{
        const c=presets[i][0];
        b.title=mode+' color '+c;b.setAttribute('aria-label',b.title);
        b.classList.toggle('ee-current-color',c===value);
      });
    }
    function applyColor(value,index){
      if(picked?.items){
        const targets=picked.items.filter(t=>t.el||t.ink);
        if(!targets.length)return;
        
        for(const t of targets){
          if(t.ink)t.ink.color=value;
          if(t.el)t.el.style.color=value;
        }
        saveImageLayout();canvas.focus({preventScroll:true});return;
      }
      if(tool==='type'){
        textColor=value;
        editor.focus({preventScroll:true});
        const sel=getSelection();
        if(customRange&&editor.contains(customRange.commonAncestorContainer)){
          sel.removeAllRanges();sel.addRange(customRange.cloneRange());
        }
        if(!sel.rangeCount||!editor.contains(sel.anchorNode))sel.collapse(editor,editor.childNodes.length);
        document.execCommand('foreColor',false,value);
        editor.captureFormatSelection?.();
        customRange=null;syncColors();return;
      }
      if(tool==='select'&&picked&&!picked.image&&!picked.ink){
        const o=picked;
        if(o.flow){
          const n=o.flow[0];
          if(n.nodeType===3){
            const wrap=document.createElement('span');n.replaceWith(wrap);wrap.append(n);o.flow=[wrap];
          }
          const target=o.flow[0];
          target.style.color=value;
          if(target.matches('.ece-nb-eq'))target.dataset.color=value;
          textColor=value;saveLabels();syncColors();return;
        }
        o.el.style.color=value;textColor=value;
        for(const span of o.el.querySelectorAll('font,[style*="color"],.ece-nb-eq')){
          if(span.matches('.ece-nb-eq'))span.dataset.color=value;
          if(span.hasAttribute('color'))span.removeAttribute('color');
          if(span.style.color||span.matches('font,.ece-nb-eq'))span.style.color=value;
        }
        saveLabels();syncColors();return;
      }
      if(picked?.ink||selected.size){
        
        for(const s of picked?.ink?[picked.ink]:selected)s.color=value;
        persist();syncColors();return;
      }
      if(tool==='symbol'||tool==='wire'){color=value;syncColors();return}
      if(index===undefined){
        presets[slot][0]=value;swatches[slot].style.setProperty('--swatch',value);
      }
      usePen(index??slot);
    }
    for(const b of swatches)b.addEventListener('mousedown',e=>{customRange=null;e.preventDefault()});
    picker.addEventListener('pointerdown',()=>{
      const sel=getSelection();
      customRange=sel.rangeCount&&editor.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null;
    });
    picker.onchange=()=>applyColor(picker.value);
    width.oninput=()=>{presets[slot][1]=Number(width.value);usePen(slot)};
    icons.select='M4 3l16 10-7 1 4 6-3 2-4-7-5 5z';
    action('select','Select','Drag a box to select objects. Shift-click to toggle or Shift-drag to add. Drag corners to resize.',()=>{deselectImages();setTool('select')});
    action('lasso','Lasso','Circle ink, then drag inside to move or drag the corner to resize',()=>setTool('lasso'));
    action('cut','Trim','Erase part of a freehand stroke',()=>setTool('cut'));

    function deleteSelection(){
      if(picked&&immovable())return;
      if(!gesture&&picked)return deleteObject();
      if(gesture||!selected.size)return;
      
      strokes=strokes.filter(s=>!selected.has(s));
      resetSelection();persist();
      canvas.focus({preventScroll:true});
    }
    action('remove','','Delete selection (Delete or Backspace)',deleteSelection).disabled=true;
    const deleteInk=document.createElement('button');
    deleteInk.className='ee-delete-ink';
    deleteInk.type='button';
    deleteInk.textContent='Delete ink';
    deleteInk.hidden=true;
    deleteInk.onclick=deleteSelection;
    stage.append(deleteInk);
    canvas.tabIndex=-1;
    canvas.setAttribute('aria-label','Drag a rectangle to select objects. Shift-click to toggle. Delete removes the selection. Escape deselects.');
    function selectionKeys(e){
      if(!['select','lasso'].includes(tool)||gesture||e.isComposing||e.altKey)return;
      const key=e.key.toLowerCase();
      if((e.ctrlKey||e.metaKey)&&key==='g'&&picked){
        e.preventDefault();e.stopImmediatePropagation();arrangeSelection(e.shiftKey?'ungroup':'group');return;
      }
      if(picked&&immovable()&&key.startsWith('arrow')){e.preventDefault();return}
      if(picked&&key.startsWith('arrow')){
        const step=e.shiftKey?10:1;
        const g={o:picked,p:{x:0,y:0},corner:-1,a:objectRect(picked),state:objectState(picked),pts:picked.ink?.pts,scale:Number(picked.el?.dataset.eeScale)||picked.baseScale||1};
        dragObject(g,{x:key==='arrowleft'?-step:key==='arrowright'?step:0,y:key==='arrowup'?-step:key==='arrowdown'?step:0});
        endObject(g,false);e.preventDefault();e.stopImmediatePropagation();return;
      }
      if((e.ctrlKey||e.metaKey)&&(key==='z'||key==='y')){
        drawBar.querySelector(key==='y'||e.shiftKey?'[data-redo]':'[data-undo]').click();
      }else if((selected.size||picked)&&!e.ctrlKey&&!e.metaKey&&['delete','backspace','escape'].includes(key)){
        if(key==='escape'){resetSelection();render();buttons.select.focus({preventScroll:true})}
        else deleteSelection();
      }else return;
      e.preventDefault();e.stopImmediatePropagation();
    }
    for(const target of [canvas,deleteInk,buttons.select,buttons.lasso,buttons.remove])target.addEventListener('keydown',selectionKeys,true);
    const symbols={
      Resistor:'M0 20H14L18 10 26 30 34 10 42 30 50 10 58 30 64 20H80',
      Capacitor:'M0 20H36M36 4V36M44 4V36M44 20H80',
      Diode:'M0 20H28M28 5L52 20 28 35Z M52 5V35M52 20H80',
      'N-MOSFET':'M0 20H30M30 7V33M36 6V14M36 17V23M36 26V34M36 10H56V0M36 30H56V40M36 20H56V30M45 16L38 20 45 24',
      'NPN BJT':'M0 20H30M30 5V35M30 16L55 5V0M30 24L55 35V40M46 35L55 35 50 28',
      'Op-amp':'M0 10H20M0 30H20M20 0V40L62 20ZM62 20H80M24 10H32M24 30H32M28 26V34'
    };

    Object.assign(symbols,{
      Inductor:'M0 20H12a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0H80',
      Ground:'M40 0V20M23 20H57M29 27H51M35 34H45',
      Supply:'M40 40V7M24 7H56',
      'DC voltage':'M0 20H22M58 20H80M22 20a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M28 20H37M32.5 15.5V24.5M44 20H52',
      'AC voltage':'M0 20H22M58 20H80M22 20a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M28 20C32 5 36 5 40 20S48 35 52 20',
      'Current source':'M0 20H22M58 20H80M22 20a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M29 20H51M44 14L51 20 44 26',
      'Dependent voltage':'M0 20H17L40 1 63 20 40 39 17 20M63 20H80M28 20H36M32 16V24M44 20H52',
      'Dependent current':'M0 20H17L40 1 63 20 40 39 17 20M63 20H80M30 20H50M44 15L50 20 44 25',
      'P-MOSFET':'M0 20H30M30 7V33M36 6V14M36 17V23M36 26V34M36 10H56V0M36 30H56V40M36 20H56V10M46 16L54 20 46 24',
      'PNP BJT':'M0 20H30M30 5V35M30 16L55 5V0M30 24L55 35V40M40 6L32 15 44 15',
      'Zener diode':'M0 20H28M28 5L52 20 28 35Z M46 1L52 5V35L58 39M52 20H80',
      'Open switch':'M0 20H21M27 20a3 3 0 1 0 -6 0a3 3 0 1 0 6 0M26 18L54 3M59 20a3 3 0 1 0 -6 0a3 3 0 1 0 6 0H80',
      'Current arrow':'M4 20H76M63 10L76 20 63 30',
      'Voltage + −':'M5 20H21M13 12V28M59 20H75',
      'Junction':'M44 20a4 4 0 1 0 -8 0a4 4 0 1 0 8 0',
      'Axes':'M2 27H79M73 23L79 27 73 31M11 39V1M7 7L11 1 15 7',
      'Sine wave':'M0 20C7 -3 13 -3 20 20S33 43 40 20S53 -3 60 20S73 43 80 20',
      'Square wave':'M0 36H8V4H24V36H40V4H56V36H72V4H80',
      'Triangle wave':'M0 20L10 3 30 37 50 3 70 37 80 20'
    });
    const devices={
      'NPN BJT':{body:'M0 32H24M24 17V47M24 24L48 10V0M24 40L48 54V64',arrow:'M46 53L33 52L39 42Z',pins:[[0,20],[80,0],[80,40]]},
      'PNP BJT':{body:'M48 32H24M24 17V47M24 24L0 10V0M24 40L0 54V64',arrow:'M20 22L7 21L13 11Z',pins:[[80,20],[0,0],[0,40]]},
      NMOS:{body:'M0 32H23M23 16V48M31 10V54M31 18H48V0M31 46H48V64',arrow:'M46 46L35 40V52Z',pins:[[0,20],[80,0],[80,40]]},
      PMOS:{body:'M0 32H23M23 16V48M31 10V54M31 18H48V0M31 46H48V64',arrow:'M33 18L44 12V24Z',pins:[[0,20],[80,0],[80,40]]}
    };
    for(const [key,d] of Object.entries(devices))symbols[key]=d.body;
    devices['N-MOSFET']=devices.NMOS;devices['P-MOSFET']=devices.PMOS;
    symbols['N-MOSFET']=symbols.NMOS;symbols['P-MOSFET']=symbols.PMOS;
    const library={
      'Components':['Resistor','Capacitor','Inductor','Open switch','Diode','Zener diode','NPN BJT','PNP BJT','NMOS','PMOS','Op-amp'],
      'Sources and nodes':['Ground','Supply','DC voltage','AC voltage','Current source','Dependent voltage','Dependent current','Junction'],
      'Annotations':['Current arrow','Voltage + −','Axes','Sine wave','Square wave','Triangle wave']
    };
    function fillLibrary(select){
      for(const [name,entries] of Object.entries(library)){
        const group=document.createElement('optgroup');group.label=name;
        for(const entry of entries)group.append(new Option(entry,entry));
        select.append(group);
      }
    }
    const palette=control('select','Place a component or waveform. Use Select to move, resize or rotate.');
    palette.add(new Option('Symbols',''));
    fillLibrary(palette);
    palette.onchange=()=>setTool(palette.value?'symbol':'pen');

    const gallery=compactMenu(bar,'Symbols','Circuit symbols and waveforms');
    gallery.panel.classList.add('ee-gallery');
    gallery.trigger.dataset.symbolGallery='';
    bar.insertBefore(gallery.trigger,palette);
    palette.hidden=true;
    for(const [section,keys] of Object.entries(library)){
      const title=document.createElement('strong');title.textContent=section;gallery.items.append(title);
      for(const key of keys){
        const b=document.createElement('button'),d=devices[key];
        b.type='button';b.dataset.part=key;b.title='Place '+key;
        b.innerHTML='<svg aria-hidden="true" viewBox="'+(d?'-5 -4 58 72':'-4 -4 88 48')+'" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(d?2.6:2.4)+'"><path d="'+symbols[key]+'"'+(key==='Junction'?' fill="currentColor"':'')+'/>'+(d?'<path d="'+d.arrow+'" stroke="none" fill="currentColor"/>':'')+'</svg>';
        b.append(key);
        b.onclick=()=>{palette.value=key;palette.onchange()};
        gallery.items.append(b);
      }
    }
    function galleryState(){
      const key=tool==='symbol'?palette.value:'';
      gallery.trigger.textContent=(key||'Symbols')+' ▾';
      gallery.trigger.setAttribute('aria-pressed',!!key);
      gallery.items.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.part===key));
    }
    action('label','Label','Type a label in place. Enter to finish, Shift+Enter for a new line.',()=>editLabel());
    const ruler={visible:false,angle:0,cx:160,cy:84,len:260,h:36};
    action('ruler','Ruler','Drag the middle to move, drag an end to rotate. Draw near either edge.',()=>{
      ruler.visible=!ruler.visible;
      if(ruler.visible){ruler.cx=(stageViewport.scrollLeft+stageViewport.clientWidth/2)/zoom;ruler.cy=stageViewport.scrollTop/zoom+84;usePen(slot)}
      refresh();
    });
    let snapping=false,penOnly=false,zoom=1;
    let stylusPreferenceSet=false, palmUntil=0;
    action('snap','Snap','Align to nearby endpoints or the 24 px grid',()=>{snapping=!snapping;refresh()});
    action('palm','Stylus','Stylus draws, one finger pans, two fingers zoom',()=>{stylusPreferenceSet=true;penOnly=!penOnly;refresh()});
    action('minus','','Zoom out',()=>magnify(zoom-.25));
    action('zoom','100%','Reset drawing zoom',()=>magnify(1));
    action('plus','','Zoom in',()=>magnify(zoom+.25));
    const zoomGroup=document.createElement('span');
    zoomGroup.className='ee-zoom';zoomGroup.append(buttons.minus,buttons.zoom,buttons.plus);bar.append(zoomGroup);

    icons.wire='M6 6h7v12h5M2 4h4v4H2zM18 16h4v4h-4z';
    icons.pan='M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3';
    let wireAnchor=null,wireEnd=null,panOffset=null;
    const wireButton=action('wire','Wire','Drag or tap two terminals to connect. Escape cancels.',()=>{wireAnchor=wireEnd=null;setTool('wire')});
    const elbow=control('select','Wire bend direction');
    elbow.className='ee-bend';
    elbow.add(new Option('Horizontal first','x'));elbow.add(new Option('Vertical first','y'));
    elbow.onchange=()=>render();
    const cancelWire=action('cancelWire','Cancel','Cancel unfinished wire',()=>{wireAnchor=wireEnd=null;render()});
    const panButton=action('pan','Pan','Drag the page without drawing. Pinch with two fingers to zoom.',()=>setTool('pan'));
    const terminalMap={
      'N-MOSFET':[[0,20],[56,0],[56,40]],'P-MOSFET':[[0,20],[56,0],[56,40]],
      'NPN BJT':[[0,20],[55,0],[55,40]],'PNP BJT':[[0,20],[55,0],[55,40]],
      'Op-amp':[[0,10],[0,30],[80,20]],Ground:[[40,0]],Supply:[[40,40]],Junction:[[40,20]]
    };
    function terminals(s){
      if(s.tool==='wire')return s.pts;
      if(s.tool!=='symbol'||s.pts.length!==2)return [];
      const loc=devices[s.name]?.pins||terminalMap[s.name]||(library.Annotations.includes(s.name)?[]:[[0,20],[80,20]]);
      const [a,b]=s.pts,theta=(s.rot||0)*Math.PI/180,cs=Math.round(Math.cos(theta)),sn=Math.round(Math.sin(theta));
      return loc.map(([u,v])=>{
        const dx=(u-40)*(sn?b.y-a.y:b.x-a.x)/80,dy=(v-20)*(sn?b.x-a.x:b.y-a.y)/40;
        return {x:(a.x+b.x)/2+cs*dx-sn*dy,y:(a.y+b.y)/2+sn*dx+cs*dy};
      });
    }
    function wirePoint(p){
      let nearest=null,distance=(coarse()?19:12)/zoom;
      for(const s of strokes)for(const q of terminals(s)){
        const d=Math.hypot(p.x-q.x,p.y-q.y);
        if(d<distance){nearest=q;distance=d}
      }
      if(nearest)return {x:nearest.x,y:nearest.y};
      if(snapping&&stage.dataset.bg==='grid')return {x:24*Math.round(p.x/24),y:24*Math.round(p.y/24)};
      return p;
    }
    function wirePath(a,b,bend=elbow.value){
      if(a.x===b.x||a.y===b.y)return [a,b];
      return [a,bend==='x'?{x:b.x,y:a.y}:{x:a.x,y:b.y},b];
    }
    function wireOverlay(){
      if(tool!=='wire')return;
      ctx.save();ctx.lineWidth=1.5/zoom;ctx.strokeStyle='#04766b';ctx.fillStyle='#fff';
      function node(q,r){ctx.beginPath();ctx.arc(q.x,q.y,r/zoom,0,2*Math.PI);ctx.fill();ctx.stroke()}
      for(const s of strokes)for(const q of terminals(s))node(q,coarse()?6:4);
      if(wireAnchor){
        if(wireEnd){
          ctx.beginPath();ctx.setLineDash([5,3]);
          for(const p of wirePath(wireAnchor,wireEnd))ctx.lineTo(p.x,p.y);
          ctx.stroke();ctx.setLineDash([]);
        }
        ctx.fillStyle='#04766b';node(wireAnchor,5);
      }
      if(wireEnd){ctx.fillStyle='#80f0cc';node(wireEnd,5)}
      ctx.restore();
    }
    function finishWire(g,cancel){
      if(cancel){wireAnchor=g.prior;wireEnd=null;return}
      if(!g.prior&&Math.hypot(g.down.x-g.last.x,g.down.y-g.last.y)<5/zoom)return;
      if(!wireAnchor||!wireEnd||Math.hypot(wireEnd.x-wireAnchor.x,wireEnd.y-wireAnchor.y)<1){wireAnchor=wireEnd=null;return}
      const s={tool:'wire',color,size:Math.min(3,size),pts:wirePath(wireAnchor,wireEnd),bend:elbow.value};
      for(const part of strokes){
        if(part.tool!=='symbol')continue;
        terminals(part).forEach((q,i)=>{
          for(const [name,p] of [['startPin',wireAnchor],['endPin',wireEnd]]){
            if(!s[name]&&p.x===q.x&&p.y===q.y){
              if(!part.partId)part.partId=crypto.randomUUID();
              s[name]={part:part.partId,index:i,x:p.x,y:p.y};
            }
          }
        });
      }
      const host=imgItems.find(im=>im.eeGroup&&s.pts.every(p=>inside(p,objectRect({image:im}))));
      if(host)s.eeGroup=host.eeGroup;
      strokes.push(s);wireAnchor=wireEnd=null;persist();
    }
    function coarse(){return matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0}
    listen(document,'keydown',e=>{
      if(tool!=='wire'||!card.contains(document.activeElement)||e.key!=='Escape')return;
      e.preventDefault();wireAnchor=wireEnd=null;render();
    });
    canvas.addEventListener('pointerleave',()=>{if(tool==='wire'&&!gesture){wireEnd=null;render()}});
    function panTo(e){
      const dx=e.clientX-panOffset.x,dy=e.clientY-panOffset.y;
      const oldY=stageViewport.scrollTop;
      stageViewport.scrollBy(-dx,-dy);
      const extra=-dy-(stageViewport.scrollTop-oldY);
      if(Math.abs(extra)>1){
        const pane=stage.closest('.hw-answer-pane');
        if(pane&&pane.scrollHeight>pane.clientHeight&&getComputedStyle(pane).overflowY==='auto')pane.scrollBy(0,extra);
        else window.scrollBy(0,extra);
      }
      panOffset={x:e.clientX,y:e.clientY};
    }

    // Keep wires attached to the same physical terminal, even after a quarter turn.
    function followPins(){
      const parts=new Map(strokes.filter(s=>s.tool==='symbol'&&s.partId).map(s=>[s.partId,s]));
      for(const s of strokes){
        if(s.tool!=='wire'||!s.pts?.length||s.eePinned)continue;
        let a=s.pts[0],b=s.pts.at(-1),changed=false;
        for(const name of ['startPin','endPin']){
          const pin=s[name];if(!pin)continue;
          const part=parts.get(pin.part),q=part&&terminals(part)[pin.index],p=name==='startPin'?a:b;
          if(!q){delete s[name];continue}
          if(q.x===pin.x&&q.y===pin.y){
            if(Math.hypot(p.x-q.x,p.y-q.y)>.01)delete s[name];
            continue;
          }
          if(name==='startPin')a=q;else b=q;
          pin.x=q.x;pin.y=q.y;changed=true;
        }
        if(changed)s.pts=wirePath(a,b,s.bend);
      }
    }
    const badge=document.createElement('small');badge.textContent='EE Canvas v3.2';bar.append(badge);

function drawRulerSnap(p, d) {
    const r = ruler;
    if (!r || !r.visible || !p || !d) return;
    const th = r.angle * Math.PI / 180, ux = Math.cos(th), uy = Math.sin(th), nx = -uy, ny = ux;
    const dx = p.x - r.cx, dy = p.y - r.cy, along = dx * ux + dy * uy, across = dx * nx + dy * ny;
    if (d.rulerEdge === undefined) {
      d.rulerEdge = 0;
      if (Math.abs(along) <= r.len / 2 + 10) {
        for (const sign of [1, -1]) {
          const outside = sign * across - r.h / 2;
          if (outside > -r.h / 2 && outside < 36) { d.rulerEdge = sign; break; }
        }
      }
    }
    if (!d.rulerEdge) return;
    const off = d.rulerEdge * (r.h / 2 + (d.strokeWidth || 2) / 2 + 1);
    p.x = r.cx + ux * along + nx * off; p.y = r.cy + uy * along + ny * off;
  }
function drawDensify(pts, spacing) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / spacing);
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1);
        out.push({ ...b, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
          pressure: Number.isFinite(a.pressure) && Number.isFinite(b.pressure) ? a.pressure + (b.pressure - a.pressure) * t : b.pressure });
      }
      out.push(b);
    }
    return out;
  }
function pointInPolygon(p, vs) {
    let inside = false;
    for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
      const intersect = ((vs[i].y > p.y) !== (vs[j].y > p.y)) && (p.x < (vs[j].x - vs[i].x) * (p.y - vs[i].y) / (vs[j].y - vs[i].y + 1e-9) + vs[i].x);
      if (intersect) inside = !inside;
    }
    return inside;
  }

    const selected=new Set(), touches=new Map();
    let gesture=null,pinch=null,stylus=false,guide={},edge={},owner=null;

    // Select uses logical page coordinates, independent of zoom and screen resolution.
    let picked=null;
    function pageRect(el){
      const r=el.getBoundingClientRect(),c=canvas.getBoundingClientRect();
      return {x:(r.left-c.left)/zoom,y:(r.top-c.top)/zoom,r:(r.right-c.left)/zoom,b:(r.bottom-c.top)/zoom};
    }
    function inside(p,a,pad=0){
      return p.x>=a.x-pad&&p.x<=a.r+pad&&p.y>=a.y-pad&&p.y<=a.b+pad;
    }
    function inkRect(s){
      let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
      for(const q of s.pts){x=Math.min(x,q.x);r=Math.max(r,q.x);y=Math.min(y,q.y);b=Math.max(b,q.y)}
      return {x,y,r,b};
    }


    // Free groups share an ID. Image annotations still use the image as their owner.
    function properties(o){return o.el?.dataset||o.ink||o.image||{}}
    function setId(o){return properties(o).eeSet}
    function pinned(o){return properties(o).eePinned==='yes'}
    function immovable(){return selectionItems().some(pinned)}
    function unitsFor(items){
      const units=new Map();
      for(const o of items){
        const id=setId(o)||itemKey(o);
        if(!units.has(id))units.set(id,[]);
        units.get(id).push(o);
      }
      return Array.from(units.values());
    }
    function expandGroups(items){
      const keys=new Set(items.map(setId).filter(Boolean));
      if(!keys.size)return items;
      const complete=new Map(items.map(o=>[itemKey(o),o]));
      for(const {o} of pageObjects())if(keys.has(setId(o)))complete.set(itemKey(o),o);
      return [...complete.values()];
    }
    function anchorFlow(o){
      if(!o.flow)return;
      const a=objectRect(o);
      applyObjectGeometry({o,a,scale:o.baseScale||1},a.x,a.y,1);
    }
    function arrangeUnits(command,units){
      const horizontal=['left','center','right','across'].includes(command);
      const first=horizontal?'x':'y',last=horizontal?'r':'b';
      const all=objectRect(picked),list=units.map(items=>({items,a:collectionBounds(items)}));
      const extent=a=>a[last]-a[first];
      const state=layoutState();
      const spacing=command==='across'||command==='down';
      list.sort((u,v)=>u.a[first]-v.a[first]);
      const free=extent(all)-list.reduce((n,u)=>n+extent(u.a),0);
      const gap=free/(list.length-1);
      let cursor=all[first];
      const plans=[];
      for(const {items,a} of list){
        const factor=['left','top'].includes(command)?0:['right','bottom'].includes(command)?1:.5;
        const offset=(spacing?cursor:all[first]+factor*(extent(all)-extent(a)))-a[first];
        cursor+=extent(a)+gap;
        for(const o of items){
          const r=objectRect(o);
          plans.push({o,a:r,pts:o.ink?.pts,scale:Number(o.el?.dataset.eeScale)||o.baseScale||1,state,
            x:r.x+(horizontal?offset:0),y:r.y+(horizontal?0:offset)});
        }
      }
      for(const plan of plans)applyObjectGeometry(plan,plan.x,plan.y,1);
    }
    function reorderLayers(items,front){
      const chosen=new Set(items.map(itemKey));
      const groups=new Set(items.map(o=>o.image?.eeGroup).filter(Boolean));
      const rank=v=>(chosen.has(v)||groups.has(v.eeGroup||v.dataset?.eeGroup))?1:0;
      const order=(a,b)=>(front?1:-1)*(rank(a)-rank(b));
      strokes.sort(order);imgItems.sort(order);
      const labels=annotations(),sorted=labels.slice().sort(order);
      if(sorted.some((el,i)=>el!==labels[i]))for(const el of sorted)editor.append(el);
    }
    function rotateQuarter(o,direction){
      const a=objectRect(o),w=a.b-a.y,h=a.r-a.x;
      const x=Math.max(0,Math.min(stage.clientWidth-w,(a.x+a.r-w)/2));
      const y=Math.max(0,(a.y+a.b-h)/2);
      const target=o.ink||o.image;
      target.rot=((Number(target.rot)||0)+direction*90+360)%360;
      if(o.ink)o.ink.pts=[{x,y},{x:x+w,y:y+h}];
      else Object.assign(o.image,{x:x+(w-o.image.w)/2,y:y+(h-o.image.h)/2,autoFit:false});
      if(y+h+20>stage.clientHeight)editor.style.minHeight=stage.style.minHeight=Math.ceil(y+h+20)+'px';
    }
    function arrangeSelection(cmd){
      if(!picked||gesture)return;
      const items=selectionItems(),units=unitsFor(items),locked=immovable();
      if(locked&&cmd!=='pin')return;
      if(cmd==='delete'){deleteSelection();return}
      if(cmd==='pin'){
        for(const o of items){
          anchorFlow(o);const meta=properties(o);
          if(locked)delete meta.eePinned;else meta.eePinned='yes';
        }
      }else if(cmd==='group'){
        if(items.length<2)return;
        const key='set-'+crypto.randomUUID();
        for(const o of items){anchorFlow(o);properties(o).eeSet=key}
      }else if(cmd==='ungroup'){
        for(const o of items)delete properties(o).eeSet;
      }else if(cmd==='front'||cmd==='back'){
        items.forEach(anchorFlow);reorderLayers(items,cmd==='front');
      }else if(cmd==='cw'||cmd==='ccw'){
        if(items.length!==1||!(picked.ink?.tool==='symbol'||(picked.image&&!picked.image.eeGroup)))return;
        rotateQuarter(picked,cmd==='cw'?1:-1);
      }else{
        if(units.length<(['across','down'].includes(cmd)?3:2))return;
        arrangeUnits(cmd,units);
      }
      buttons.remove.disabled=immovable();
      saveImageLayout();canvas.focus({preventScroll:true});
    }
    function installArrange(){
      const menu=compactMenu(bar,'Arrange','Arrange selected objects');
      menu.panel.classList.add('ee-arrange-menu');
      menu.trigger.dataset.arrangeMenu='';
      bar.insertBefore(menu.trigger,buttons.remove);
      const commands={};
      function section(name,pairs){
        const row=document.createElement('div');row.className='ee-arrange-row';
        const label=document.createElement('strong');label.textContent=name;row.append(label);
        for(const [cmd,title] of pairs){
          const b=document.createElement('button');b.type='button';b.dataset.arrange=cmd;b.textContent=title;
          b.onclick=()=>arrangeSelection(cmd);commands[cmd]=b;row.append(b);
        }
        menu.items.append(row);
      }
      section('Selection',[['group','Group'],['ungroup','Ungroup'],['pin','Lock position']]);
      section('Align',[['left','Left'],['center','Center'],['right','Right'],['top','Top'],['middle','Middle'],['bottom','Bottom']]);
      section('Space evenly',[['across','Horizontally'],['down','Vertically']]);
      section('Rotate',[['ccw','90° left'],['cw','90° right']]);
      section('Order within layer',[['front','Bring to front'],['back','Send to back']]);
      section('Edit',[['delete','Delete selection']]);
      function updateMenu(){
        const items=selectionItems(),n=unitsFor(items).length,locked=immovable();
        for(const [cmd,b] of Object.entries(commands)){
          const eligible=cmd==='pin'||cmd==='delete'||cmd==='front'||cmd==='back'?true:
            cmd==='ungroup'?items.some(setId):
            cmd==='cw'||cmd==='ccw'?!!(picked?.ink?.tool==='symbol'||(picked?.image&&!picked.image.eeGroup)):
            n>=(cmd==='across'||cmd==='down'?3:2);
          b.disabled=!picked||!eligible||(locked&&cmd!=='pin');
        }
        commands.pin.textContent=locked?'Unlock position':'Lock position';
      }
      menu.trigger.addEventListener('click',updateMenu,true);
      canvas.addEventListener('contextmenu',e=>{
        if(tool!=='select')return;
        e.preventDefault();
        const p=ptFromEvent(e);
        if(!picked||!inside(p,objectRect(picked),5)){
          const hit=objectAt(p);chooseItems(hit?[hit]:[]);render();
        }
        if(!picked)return;
        closeCompactMenus();menu.trigger.click();
        const r=menu.panel.getBoundingClientRect();
        menu.panel.style.left=Math.max(6,Math.min(innerWidth-r.width-6,e.clientX))+'px';
        menu.panel.style.top=Math.max(6,Math.min(innerHeight-r.height-6,e.clientY))+'px';
      });
      return menu;
    }

    function turnHandle(){
      if(!picked||immovable()||!(picked.ink?.tool==='symbol'||(picked.image&&!picked.image.eeGroup)))return null;
      const {x,y,r,b}=objectRect(picked),cx=(x+r)/2,cy=(y+b)/2;
      const horizontal=!!picked.image||y<32;
      if(horizontal&&(r+32<stage.clientWidth||x>32)){
        const side=r+32<stage.clientWidth?1:-1;
        const base=side>0?r+5:x-5;
        return {x:base+side*19,y:cy,baseX:base,baseY:cy,cx,cy};
      }
      const side=y<32?1:-1,base=side>0?b+5:y-5;
      return {x:cx,y:base+side*19,baseX:cx,baseY:base,cx,cy};
    }
    function turnAt(p){
      const h=turnHandle();return h&&Math.hypot(h.x-p.x,h.y-p.y)<(coarse()?16:11)?h:null;
    }
    function drawTurn(){
      const h=turnHandle();if(!h)return;
      const turning=gesture?.kind==='turn';
      const theta=(turning?gesture.turns:0)*Math.PI/2;
      const x=h.cx+(h.x-h.cx)*Math.cos(theta)-(h.y-h.cy)*Math.sin(theta);
      const y=h.cy+(h.x-h.cx)*Math.sin(theta)+(h.y-h.cy)*Math.cos(theta);
      ctx.save();ctx.setLineDash([]);ctx.strokeStyle='#1363ce';ctx.fillStyle='white';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(turning?h.cx:h.baseX,turning?h.cy:h.baseY);ctx.lineTo(x,y);ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,9,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,4,.2,5.6);ctx.lineTo(0,-3);ctx.moveTo(3,-3);ctx.lineTo(3,-6);ctx.stroke();
      if(turning){
        ctx.fillStyle='#134482';ctx.fillRect(-23,12,46,20);ctx.fillStyle='white';ctx.font='12px system-ui';ctx.textAlign='center';
        ctx.fillText((gesture.turns*90)+'°',0,26);
      }
      ctx.restore();
    }
    function turnPreview(g,p){
      const {cx,cy}=g.handle;
      const delta=Math.atan2(p.y-cy,p.x-cx)-g.angle;
      g.turns=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))*2/Math.PI);
    }
    // A marquee selects complete objects in page coordinates. A grouped image is one item.
    function itemKey(o){return o.ink||o.image||o.el||o.flow[0]}
    function selectionItems(){return picked?.items||(picked?[picked]:[])}
    function chooseItems(items){
      items=expandGroups(items);
      picked=items.length>1?{items}:items[0]||null;
      buttons.remove.disabled=!picked||immovable();
      syncColors();
    }
    function collectionBounds(items){
      const a={x:Infinity,y:Infinity,r:-Infinity,b:-Infinity};
      for(const item of items){
        const q=objectRect(item);
        a.x=Math.min(a.x,q.x);a.y=Math.min(a.y,q.y);
        a.r=Math.max(a.r,q.r);a.b=Math.max(a.b,q.b);
      }
      return a;
    }
    function pageObjects(){
      const items=[];
      for(const ink of strokes)if(ink.pts?.length&&!groupOwner(ink.eeGroup))items.push({ink});
      for(const el of annotations())if(!groupOwner(el.dataset.eeGroup)&&el.textContent.trim())items.push({el});
      for(const node of editor.childNodes){
        if(node.nodeType===1&&node.matches('[data-ee-text],[data-ee-box],br,table'))continue;
        if(node.textContent.trim())items.push({flow:[node]});
      }
      for(const image of imgItems)if(!image.locked)items.push({image});
      return items.map(o=>({o,a:objectRect(o)}));
    }
    function beginMarquee(p,add,hit){
      const base=add?selectionItems():[];
      if(!add)chooseItems([]);
      render();
      return {kind:'marquee',p,base,hit,entries:pageObjects(),matches:[]};
    }
    function stretchMarquee(g,p){
      if(!g.rect&&Math.hypot(p.x-g.p.x,p.y-g.p.y)<3/zoom)return;
      const x=Math.min(g.p.x,p.x),y=Math.min(g.p.y,p.y),r=Math.max(g.p.x,p.x),b=Math.max(g.p.y,p.y);
      g.rect={x,y,r,b};
      g.matches=g.entries.filter(({a})=>a.x>=x-1&&a.y>=y-1&&a.r<=r+1&&a.b<=b+1);
    }
    function finishMarquee(g,cancel){
      if(cancel)return;
      const map=new Map(g.base.map(o=>[itemKey(o),o]));
      if(g.rect){
        for(const {o} of g.matches)map.set(itemKey(o),o);
      }else if(g.hit){
        if(setId(g.hit)&&map.has(itemKey(g.hit))){
          for(const [k,m] of map)if(setId(m)===setId(g.hit))map.delete(k);
          chooseItems([...map.values()]);return;
        }
        const key=itemKey(g.hit);
        if(map.has(key))map.delete(key);else map.set(key,g.hit);
      }
      chooseItems([...map.values()]);
    }
    function drawMarquee(){
      const g=gesture?.kind==='marquee'?gesture:null;
      const count=g?.rect?new Set([...g.base.map(itemKey),...g.matches.map(m=>itemKey(m.o))]).size:picked?.items?.length;
      badge.textContent=count?count+' selected':'EE Canvas v3.2';
      badge.classList.toggle('ee-count',!!count);
      if(!g?.rect&&!picked?.items)return;
      ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#3479db';ctx.fillStyle='rgba(45,120,234,.09)';
      if(g?.rect){
        const {x,y,r,b}=g.rect;
        ctx.fillRect(x,y,r-x,b-y);ctx.strokeRect(x,y,r-x,b-y);
      }
      ctx.setLineDash([3,3]);
      function outline(a){ctx.strokeRect(a.x-2,a.y-2,a.r-a.x+4,a.b-a.y+4)}
      if(g?.rect)for(const {a} of g.matches)outline(a);
      if(picked?.items)for(const o of picked.items)outline(objectRect(o));
      ctx.restore();
    }
    function captureMixed(o){
      const state=layoutState();
      state.members=o.items.map(item=>({o:item,a:item.flow&&!item.flow[0].isConnected?null:objectRect(item),pts:item.ink?.pts,
        scale:Number(item.el?.dataset.eeScale)||item.baseScale||1}));
      // Inline runs may become positioned blocks on the first drag. Preserve their original DOM locations.
      state.runs=o.items.filter(item=>item.flow||item.originalRun).map(item=>{
        if(!item.originalRun)item.originalRun=item.flow.slice();
        const nodes=item.flow||[item.el];
        return {item,nodes,parent:nodes[0].parentNode,next:nodes.at(-1).nextSibling,wrapper:item.el};
      });
      return state;
    }
    function restoreRuns(state){
      for(const {item,nodes,parent,next,wrapper} of (state.runs||[]).slice().reverse()){
        if(item.el&&item.el!==wrapper)item.el.remove();
        for(const n of nodes)n.remove();
        if(wrapper){wrapper.append(...item.originalRun);item.el=wrapper;delete item.flow}
        else{item.flow=nodes;delete item.el}
        if(parent)for(const n of nodes)parent.insertBefore(n,next?.parentNode===parent?next:null);
      }
    }
    function deleteMixed(o,state){
      
      const removed=new Set(o.items.map(itemKey));
      const ids=new Set(o.items.map(t=>t.image?.eeGroup).filter(Boolean));
      strokes=strokes.filter(s=>!removed.has(s)&&!ids.has(s.eeGroup));
      imgItems=imgItems.filter(im=>!removed.has(im));
      for(const el of annotations())if(removed.has(el)||ids.has(el.dataset.eeGroup))el.remove();
      for(const item of o.items)if(item.flow)for(const node of item.flow)node.remove();
      resetSelection();saveImageLayout();canvas.focus({preventScroll:true});
    }
    function transformMixed(g,x,y,k){
      for(const member of g.state.members){
        const a=member.a;
        applyObjectGeometry({...member,state:g.state},x+(a.x-g.a.x)*k,y+(a.y-g.a.y)*k,k);
      }
    }
    function objectRect(o){
      if(o.items)return collectionBounds(o.items);
      if(o.ink)return inkRect(o.ink);
      if(o.image){
        const {x,y,w,h}=o.image;
        if(Math.abs(o.image.rot||0)%180===90)return {x:x+(w-h)/2,y:y+(h-w)/2,r:x+(w+h)/2,b:y+(h+w)/2};
        return {x,y,r:x+w,b:y+h};
      }
      if(o.flow){
        const range=document.createRange();
        if(o.flow.length===1&&o.flow[0].nodeType===1&&o.flow[0].matches('div,p,li,h1,h2,h3')){
          range.selectNodeContents(o.flow[0]);
        }else{range.setStartBefore(o.flow[0]);range.setEndAfter(o.flow.at(-1))}
        return pageRect(range);
      }
      return pageRect(o.el);
    }

    // The image owns the group. Annotations stay editable in their native layers.
    const imageTools=document.createElement('div');
    imageTools.className='ee-image-tools';imageTools.hidden=true;
    imageTools.setAttribute('role','group');imageTools.setAttribute('aria-label','Image annotations');
    imageTools.innerHTML='<button type="button" data-add-text title="Click a spot on the image to type">+ Text</button><select aria-label="Add symbol to image"><option value="">+ Symbol</option></select><label><input type="checkbox" checked data-kind="text">Text</label><label><input type="checkbox" checked data-kind="symbols">Symbols</label><button type="button" data-group>Group</button>';
    stage.append(imageTools);
    const groupBtn=imageTools.querySelector('[data-group]'),textBtn=imageTools.querySelector('[data-add-text]'),symbolChoice=imageTools.querySelector('select');
    const textCheck=imageTools.querySelector('[data-kind=text]'),symbolCheck=imageTools.querySelector('[data-kind=symbols]');
    fillLibrary(symbolChoice);
    let placeOn=null;
    function groupOwner(key){return key&&imgItems.find(im=>im.eeGroup===key)}
    function annotations(){
      return Array.from(editor.querySelectorAll('[data-ee-text],[data-ee-box]'));
    }
    function candidates(im){
      const rect=objectRect({image:im});
      const centered=r=>inside({x:(r.x+r.r)/2,y:(r.y+r.b)/2},rect);
      return {
        text:annotations().filter(el=>!el.dataset.eeSet&&!el.dataset.eePinned&&!el.dataset.eeGroup&&el.textContent.trim()&&centered(pageRect(el))),
        symbols:strokes.filter(s=>['symbol','wire'].includes(s.tool)&&!s.eePinned&&!s.eeSet&&!s.eeGroup&&centered(inkRect(s)))
      };
    }
    function imagePanel(){
      const im=picked?.image;
      imageTools.hidden=!im||im.eePinned||im.rot||tool!=='select'||!!gesture;
      if(imageTools.hidden)return;
      const grouped=!!im.eeGroup;
      const sets=candidates(im);
      textCheck.parentElement.hidden=symbolCheck.parentElement.hidden=grouped;
      textCheck.disabled=!sets.text.length;symbolCheck.disabled=!sets.symbols.length;
      groupBtn.disabled=!grouped&&!(textCheck.checked&&sets.text.length||symbolCheck.checked&&sets.symbols.length);
      groupBtn.textContent=grouped?'Ungroup':'Group';
      groupBtn.title=grouped?'Keep the current layout and edit items separately':'Group checked items centered on this image';
      textBtn.textContent=placeOn?'Click on image…':'+ Text';
      const left=Math.max(2,Math.min(im.x,stage.clientWidth-imageTools.offsetWidth-2));
      const above=im.y-imageTools.offsetHeight-11;
      imageTools.style.left=left+'px';
      imageTools.style.top=(above>0?above:Math.min(stage.clientHeight-imageTools.offsetHeight-2,im.y+im.h+10))+'px';
    }
    textCheck.onchange=symbolCheck.onchange=imagePanel;
    textBtn.onclick=()=>{
      placeOn=placeOn?null:picked.image;canvas.style.cursor=placeOn?'crosshair':'default';
      imagePanel();canvas.focus({preventScroll:true});
    };
    symbolChoice.onchange=()=>{
      if(!symbolChoice.value)return;
      palette.value=symbolChoice.value;symbolChoice.value='';palette.onchange();
    };
    function saveImageLayout(){
      saveImgStore();renderImages();saveLabels();
    }
    function layoutState(){
      return {images:imgItems.map(im=>({...im})),ink:cloneStrokes(strokes),
        labels:annotations().map(el=>({el,next:el.nextSibling,style:el.style.cssText,
          x:parseFloat(el.style.left)||0,y:parseFloat(el.style.top)||0,scale:el.dataset.eeScale,group:el.dataset.eeGroup}))};
    }
    function restoreLayout(state){
      restoreRuns(state);
      imgItems=state.images;strokes=state.ink;
      for(const entry of state.labels.slice().reverse()){
        const {el,next,style,scale,group}=entry;
        if(!el.parentNode)editor.insertBefore(el,next?.parentNode===editor?next:null);
        el.style.cssText=style;
        if(scale)el.dataset.eeScale=scale;else delete el.dataset.eeScale;
        if(group)el.dataset.eeGroup=group;else delete el.dataset.eeGroup;
      }
      saveImageLayout();
    }
    groupBtn.onclick=()=>{
      const im=picked?.image;if(!im)return;
      const sets=candidates(im),before=layoutState();
      if(im.eeGroup){
        for(const el of annotations())if(el.dataset.eeGroup===im.eeGroup)delete el.dataset.eeGroup;
        for(const s of strokes)if(s.eeGroup===im.eeGroup)delete s.eeGroup;
        delete im.eeGroup;
      }else{
        if(groupBtn.disabled)return;
        im.eeGroup='group-'+crypto.randomUUID();im.autoFit=false;
        if(textCheck.checked)for(const el of sets.text)el.dataset.eeGroup=im.eeGroup;
        if(symbolCheck.checked)for(const s of sets.symbols)s.eeGroup=im.eeGroup;
      }
      placeOn=null;
      saveImageLayout();canvas.focus({preventScroll:true});
    };
    function transformMembers(g,x,y,k){
      const id=g.o.image.eeGroup;if(!id)return;
      const tx=v=>x+(v-g.a.x)*k,ty=v=>y+(v-g.a.y)*k;
      for(const t of g.state.labels){
        if(t.group!==id)continue;
        const scale=+(k*(Number(t.scale)||1)).toFixed(4);
        t.el.dataset.eeScale=String(scale);
        Object.assign(t.el.style,{left:tx(t.x)+'px',top:ty(t.y)+'px',transformOrigin:'0 0',
          transform:'scale('+scale+')',maxWidth:'calc((100% - '+tx(t.x)+'px) / '+scale+')'});
      }
      g.state.ink.forEach((s,i)=>{
        if(s.eeGroup===id)strokes[i].pts=s.pts.map(pt=>({...pt,x:tx(pt.x),y:ty(pt.y)}));
      });
    }
    function imageText(im,p){
      placeOn=null;deselectImages();
      editLabel(null,null,{x:Math.max(im.x,Math.min(im.x+im.w-26,p.x)),y:Math.max(im.y,Math.min(im.y+im.h-26,p.y-12))});
      if(im.eeGroup)editingLabel.dataset.eeGroup=im.eeGroup;
    }
    stage.addEventListener('dblclick',e=>{
      const item=e.target.closest('.hw-img-item');
      if(!item||tool!=='type'||e.target.closest('.hw-img-bar,.hw-img-handle'))return;
      const im=imgItems.find(m=>String(m.id)===item.dataset.imgId);
      if(im&&!im.rot){e.preventDefault();imageText(im,ptFromEvent(e))}
    });
    function objectAt(p){
      for(let i=strokes.length-1;i>=0;i--){
        const ink=strokes[i],pts=ink.pts;
        if(!pts.length)continue;
        const hit=ink.size/2+5/zoom;
        if(!inside(p,inkRect(ink),hit))continue;
        if(ink.tool==='symbol'||SHAPE_TOOLS.has(ink.tool)&&!ink.tool.startsWith('line')&&!ink.tool.startsWith('arrow')||
          pts.some((q,j)=>distToSeg(p,q,pts[j-1]||q)<=hit))return groupOwner(ink.eeGroup)?{image:groupOwner(ink.eeGroup)}:{ink};
      }
      for(const el of Array.from(editor.querySelectorAll('[data-ee-text],[data-ee-box]')).reverse()){
        if(!inside(p,pageRect(el),3))continue;
        if(groupOwner(el.dataset.eeGroup))return {image:groupOwner(el.dataset.eeGroup)};
        if(el.dataset.eeSet||el.dataset.eePinned)return {el};
        if(el.hasAttribute('data-ee-text')){
          for(const eq of el.querySelectorAll('.ece-nb-eq')){
            if(inside(p,pageRect(eq))&&Array.from(el.childNodes).some(n=>!n.contains(eq)&&n.textContent.trim()))return {flow:[eq],baseScale:Number(el.dataset.eeScale)||1};
          }
        }
        return {el};
      }
      for(const child of editor.childNodes){
        if(child.nodeType===1&&child.matches('[data-ee-text],[data-ee-box],br,table'))continue;
        if(!child.textContent.trim())continue;
        const range=document.createRange();range.selectNodeContents(child);
        if(inside(p,pageRect(range),3))return {flow:[child]};
      }
      for(let i=imgItems.length-1;i>=0;i--){
        const image=imgItems[i];
        if(!image.locked&&inside(p,objectRect({image})))return {image};
      }
      return null;
    }
    function corners(a){
      return [[a.x-5,a.y-5],[a.r+5,a.y-5],[a.r+5,a.b+5],[a.x-5,a.b+5]];
    }
    const cursors=['nwse-resize','nesw-resize','nwse-resize','nesw-resize'];
    function cornerAt(p){
      if(immovable())return -1;
      if(!picked)return -1;
      return corners(objectRect(picked)).findIndex(([x,y])=>Math.abs(x-p.x)<=(coarse()?15:8)&&Math.abs(y-p.y)<=(coarse()?15:8));
    }
    function showObject(){
      if(!picked)return;
      const a=objectRect(picked);
      ctx.save();ctx.setLineDash([]);ctx.strokeStyle=immovable()?'#a05a12':'#1363ce';ctx.lineWidth=1.5;
      ctx.strokeRect(a.x-5,a.y-5,a.r-a.x+10,a.b-a.y+10);
      ctx.fillStyle='#fff';
      if(!immovable())for(const [x,y] of corners(a)){const d=coarse()?6:4;ctx.fillRect(x-d,y-d,2*d,2*d);ctx.strokeRect(x-d,y-d,2*d,2*d)}
      ctx.restore();
    }
    function saveObject(o){
      if(o.image||o.items){saveImageLayout();return}
      if(o.el||o.flow)saveLabels();else persist();
    }
    // Store reversible object changes alongside the existing ink undo entries.
    function objectState(o){
      if(o.items)return captureMixed(o);
      if(o.ink)return cloneStrokes(strokes);
      if(o.image)return layoutState();
      const nodes=o.flow||[o.el];
      return {nodes,parent:nodes[0].parentNode,next:nodes.at(-1).nextSibling,el:o.el,style:o.el?.style.cssText,scale:o.el?.dataset.eeScale};
    }
    function applyState(state,o){
      if(Array.isArray(state)){strokes=state;persist();return}
      if(state.images){restoreLayout(state);return}
      if(o.el&&o.el!==state.el)o.el.remove();
      for(const node of state.nodes)node.remove();
      if(state.parent){
        const anchor=state.next?.parentNode===state.parent?state.next:null;
        for(const node of state.nodes)state.parent.insertBefore(node,anchor);
      }
      if(state.el){
        if(o.flow&&state.parent)state.el.append(...o.flow);
        state.el.style.cssText=state.style;
        if(state.scale)state.el.dataset.eeScale=state.scale;else delete state.el.dataset.eeScale;
        o.el=state.el;delete o.flow;
      }else{o.flow=state.nodes;delete o.el}
      saveLabels();
    }
    function deleteObject(){
      const o=picked,state=objectState(o);
      if(o.items)return deleteMixed(o,state);
      if(o.ink){strokes=strokes.filter(s=>s!==o.ink)}
      else{
        
        if(o.image){
          const id=o.image.eeGroup;
          if(id){
            for(const el of annotations())if(el.dataset.eeGroup===id)el.remove();
            strokes=strokes.filter(s=>s.eeGroup!==id);
          }
          imgItems=imgItems.filter(m=>m!==o.image);
        }
        else for(const n of state.nodes)n.remove();
      }
      resetSelection();saveObject(o);canvas.focus({preventScroll:true});
    }
    function beginObject(p,shift){
      const h=turnAt(p);
      if(h&&!shift)return {kind:'turn',turns:0,handle:h,angle:Math.atan2(p.y-h.cy,p.x-h.cx)};
      if(shift)return beginMarquee(p,true,objectAt(p));
      const corner=cornerAt(p);
      if(corner<0){
        const hit=objectAt(p);
        const inBatch=picked?.items&&inside(p,objectRect(picked),5);
        if(!inBatch&&(hit||!picked||!inside(p,objectRect(picked),5)))chooseItems(hit?[hit]:[]);
      }
      buttons.remove.disabled=!picked||immovable();
      render();
      if(!picked)return beginMarquee(p,false,null);
      if(immovable())return {kind:'fixed'};
      return {kind:'object',o:picked,p,corner,a:objectRect(picked),state:objectState(picked),
        pts:picked.ink?.pts,scale:Number(picked.el?.dataset.eeScale)||picked.baseScale||1};
    }
    function dragObject(g,p){
      const {o,a,corner}=g,w=a.r-a.x,h=a.b-a.y;
      let x=a.x,y=a.y,k=1;
      const dx=p.x-g.p.x,dy=p.y-g.p.y;
      if(!g.changed&&!dx&&!dy)return;
      if(corner<0){
        const q=align({x:x+dx,y:y+dy});x=q.x;y=q.y;
      }else{
        const left=corner===0||corner===3,top=corner<2;
        const limitX=left?a.r:stage.clientWidth-a.x,limitY=top?a.b:stage.clientHeight-a.y;
        k=1+((left?-dx:dx)*w+(top?-dy:dy)*h)/(w*w+h*h||1);
        k=Math.max(.2/g.scale,Math.min(6/g.scale,k,limitX/(w||1),limitY/(h||1)));
        if(o.image?.eeGroup||o.items){
          for(const entry of g.state.labels)if(o.items?o.items.some(t=>t.el===entry.el||(entry.group&&t.image?.eeGroup===entry.group)):entry.group===o.image.eeGroup){
            const base=Number(entry.scale)||1;k=Math.min(6/base,Math.max(.2/base,k));
          }
        }
        if(left)x=a.r-w*k;if(top)y=a.b-h*k;
      }
      x=Math.max(0,Math.min(stage.clientWidth-w*k,x));y=Math.max(0,Math.min(stage.clientHeight-h*k,y));
      if(o.items)transformMixed(g,x,y,k);
      else applyObjectGeometry(g,x,y,k);
      g.changed=true;
    }
    function applyObjectGeometry(g,x,y,k){
      const {o,a}=g,w=a.r-a.x,h=a.b-a.y;
      if(o.ink)o.ink.pts=g.pts.map(q=>({...q,x:x+(q.x-a.x)*k,y:y+(q.y-a.y)*k}));
      else if(o.image){
        transformMembers(g,x,y,k);
        const vertical=Math.abs(o.image.rot||0)%180===90;
        const iw=(vertical?h:w)*k,ih=(vertical?w:h)*k;
        Object.assign(o.image,{x:x+(w*k-iw)/2,y:y+(h*k-ih)/2,w:iw,h:ih,autoFit:false});
        const box=imgLayer.querySelectorAll('.hw-img-item')[imgItems.indexOf(o.image)];
        if(box)Object.assign(box.style,{left:o.image.x+'px',top:o.image.y+'px',width:iw+'px',height:ih+'px'});
      }else{
        if(o.flow){
          const el=document.createElement('div');el.dataset.eeText='';
          el.style.cssText='position:absolute;width:max-content;white-space:pre-wrap';
          el.append(...o.flow);editor.append(el);o.el=el;delete o.flow;
        }
        const scale=Math.round(g.scale*k*1000)/1000;
        o.el.dataset.eeScale=String(scale);
        Object.assign(o.el.style,{left:x+'px',top:y+'px',transformOrigin:'0 0',transform:'scale('+scale+')',
          maxWidth:'calc((100% - '+x+'px) / '+scale+')'});
      }
    }
    function endObject(g,cancel){
      if(!g.changed)return;
      if(cancel){resetSelection();applyState(g.state,g.o);return}
      
      saveObject(g.o);
    }
    canvas.addEventListener('dblclick',e=>{
      if(picked?.items)return;
      if(immovable()||picked?.image?.rot)return;
      if(tool==='select'&&picked?.image&&!picked.image.eeGroup){imageText(picked.image,ptFromEvent(e));return}
      if(tool!=='select'||!picked||picked.ink||picked.image)return;
      const o=picked;setTool('type');
      if(o.el?.hasAttribute('data-ee-box')){editLabel(o.el,e);return}
      const range=document.caretRangeFromPoint?.(e.clientX,e.clientY);
      if(range&&editor.contains(range.startContainer))getSelection().collapse(range.startContainer,range.startOffset);
    });
    let readyToSelect=false;
    function resetSelection(){placeOn=null;imageTools.hidden=true;picked=null;selected.clear();buttons.remove.disabled=true;deleteInk.hidden=true;syncColors()}
    function refresh(){
      if(tool!=='wire')wireAnchor=wireEnd=null;
      wireButton.setAttribute('aria-pressed',tool==='wire');panButton.setAttribute('aria-pressed',tool==='pan');
      stage.classList.toggle('ee-special',tool==='wire'||tool==='pan');
      for(const [key,value] of Object.entries({select:tool==='select',pen:tool==='pen',lasso:tool==='lasso',cut:tool==='cut',snap:snapping,palm:penOnly,ruler:ruler.visible}))
        buttons[key].setAttribute('aria-pressed',value);
      if(tool!=='symbol')palette.value='';
      galleryState();
      if((tool!=='select'&&picked)||(tool!=='lasso'&&selected.size))resetSelection();
      syncColors();stage.classList.remove('ee-over-object');
      stage.classList.toggle('ee-selecting',tool==='select');
      canvas.style.cursor=tool==='select'?'default':'';
      if(tool==='type'&&zoom!==1)magnify(1);
      if(tool==='wire'||tool==='pan')canvas.style.cursor=tool==='wire'?'crosshair':'grab';
      if(historyReady)arrangeTools();
      guide={};render();
    }
    function magnify(z){
      if(tool==='type'&&z>1)usePen(slot);
      zoom=Math.max(1,Math.min(3,z));
      stage.style.transformOrigin='0 0';
      stage.style.transform=zoom===1?'':'scale('+zoom+')';
      stageViewport.style.maxHeight=zoom===1?'':'65vh';
      buttons.zoom.textContent=Math.round(100*zoom)+'%';
      buttons.minus.disabled=zoom===1;buttons.plus.disabled=zoom===3;
    }
    function bounds(){
      let x=Infinity,y=Infinity,r=0,b=0;
      for(const s of selected)for(const p of s.pts){
        x=Math.min(x,p.x);r=Math.max(r,p.x);y=Math.min(y,p.y);b=Math.max(b,p.y);
      }
      return {x,y,r,b};
    }
    function eeOverlay(){
      imagePanel();
      if(historyReady){
        arrangeMenu.trigger.disabled=!picked;
        const label=immovable()?'Unlock ▾':'Arrange ▾';if(arrangeMenu.trigger.textContent!==label)arrangeMenu.trigger.textContent=label;
      }
      ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#2563eb';ctx.fillStyle='#2563eb';
      if(ruler.visible&&tool!=='type'){
        ctx.save();ctx.translate(ruler.cx,ruler.cy);ctx.rotate(ruler.angle*Math.PI/180);
        ctx.fillStyle='rgba(100,170,225,.23)';ctx.fillRect(-130,-18,260,36);ctx.strokeRect(-130,-18,260,36);
        ctx.fillStyle='#175793';
        for(let x=-120;x<=120;x+=6)ctx.fillRect(x,-18,1,x%24?5:10);
        ctx.fillText(Math.round(ruler.angle)+'°',-10,9);
        for(const x of [-120,120])ctx.fillRect(x-3,-3,6,6);
        ctx.restore();
      }
      drawMarquee();
      showObject();drawTurn();
      ctx.setLineDash([5,4]);
      if(gesture?.path){ctx.beginPath();for(const p of gesture.path)ctx.lineTo(p.x,p.y);ctx.closePath();ctx.stroke()}
      deleteInk.hidden=!selected.size||!!gesture;
      if(selected.size){
        const {x,y,r,b}=bounds();
        deleteInk.style.left=Math.max(2,Math.min(stage.clientWidth-88,r-76))+'px';
        deleteInk.style.top=Math.max(0,y>42?y-40:Math.min(stage.clientHeight-32,b+16))+'px';ctx.strokeRect(x-6,y-6,r-x+12,b-y+12);ctx.fillRect(r+1,b+1,10,10);
      }
      ctx.beginPath();
      if(guide.x!=null){ctx.moveTo(guide.x,0);ctx.lineTo(guide.x,stage.clientHeight)}
      if(guide.y!=null){ctx.moveTo(0,guide.y);ctx.lineTo(stage.clientWidth,guide.y)}
      ctx.stroke();ctx.restore();
      wireOverlay();
    }
    function align(p){
      guide={};
      if(snapping)for(const k of ['x','y']){
        let best=6;
        function check(v){const d=Math.abs(v-p[k]);if(d<best){guide[k]=v;best=d}}
        if(stage.dataset.bg==='grid')check(24*Math.round(p[k]/24));
        for(const s of strokes)if(s!==picked?.ink&&!selected.has(s)&&s.pts.length){check(s.pts[0][k]);check(s.pts.at(-1)[k])}
      }
      return {...p,...guide};
    }
    function trim(a,b){
      strokes=strokes.flatMap(s=>{
        if(s.eePinned||s.eeSet||s.eeGroup)return [s];
        if(!['pen','pencil','highlighter'].includes(s.tool)||!s.pts.length)return [s];
        const radius=7+s.size/2;
        const pts=drawDensify(s.pts,3);
        for(const pt of pts)if(pt.pressure===undefined)delete pt.pressure;
        let part=[],parts=[],hit=false;
        for(const p of pts){
          if(distToSeg(p,a,b)>radius){part.push(p);continue}
          hit=true;if(part.length)parts.push({...s,pts:part});part=[];
        }
        if(!hit)return [s];
        gesture.dirty=true;
        if(part.length)parts.push({...s,pts:part});
        return parts;
      });
    }
    function startTool(p,shift){
      if(tool==='wire'){
        const prior=wireAnchor;
        wireEnd=wirePoint(p);wireAnchor=prior||wireEnd;render();
        return {kind:'wire',prior,down:p,last:p};
      }
      if(tool==='select'&&placeOn){
        const im=placeOn;placeOn=null;
        if(inside(p,objectRect({image:im})))return {kind:'addLabel',im,p};
      }
      if(tool==='select')return beginObject(p,shift);
      const dx=p.x-ruler.cx,dy=p.y-ruler.cy,t=ruler.angle*Math.PI/180;
      const along=dx*Math.cos(t)+dy*Math.sin(t);
      if(ruler.visible&&Math.abs(along)<130&&Math.abs(dy*Math.cos(t)-dx*Math.sin(t))<10){
        return {kind:Math.abs(along)>100?'rotate':'slide',dx,dy,reverse:along<0};
      }
      if(tool==='symbol'&&palette.value){
        return {kind:'component',name:palette.value};
      }
      if(tool==='cut')return {kind:'cut',last:p,before:cloneStrokes(strokes)};
      if(tool!=='lasso')return null;
      const {x,y,r,b}=bounds();
      if(selected.size&&p.x>=x-9&&p.x<=r+16&&p.y>=y-9&&p.y<=b+16){
        return {kind:p.x>=r-3&&p.y>=b-3?'scale':'move',p,x,y,r,b,before:cloneStrokes(strokes),
          items:Array.from(selected,s=>[s,s.pts])};
      }
      resetSelection();return {kind:'circle',path:[p]};
    }
    function placeComponent(p,name){
      p=align(p);
      const [w,h]=devices[name]?[48,64]:[80,40];
      const x=Math.max(2,Math.min(stage.clientWidth-w-2,p.x-w/2)),y=Math.max(2,Math.min(stage.clientHeight-h-2,p.y-h/2));
      const s={tool:'symbol',name,color,size:Math.min(size,3),pts:[{x,y},{x:x+w,y:y+h}]};
      const host=imgItems.slice().reverse().find(im=>im.eeGroup&&inside(p,objectRect({image:im})));
      if(host)s.eeGroup=host.eeGroup;
      strokes.push(s);guide={};persist();
    }
    function moveTool(p){
      const g=gesture;
      if(g.kind==='wire'){g.last=p;wireEnd=wirePoint(p);render();return}
      switch(g.kind){
        case 'turn':turnPreview(g,p);break;
        case 'marquee':stretchMarquee(g,p);break;
        case 'object':dragObject(g,p);break;
        case 'circle':g.path.push(p);break;
        case 'cut':trim(g.last,p);g.last=p;break;
        case 'slide':ruler.cx=p.x-g.dx;ruler.cy=p.y-g.dy;break;
        case 'rotate':ruler.angle=Math.round(Math.atan2(p.y-ruler.cy,p.x-ruler.cx)*180/Math.PI)+(g.reverse?180:0);break;
        case 'move':case 'scale':{
          const w=g.r-g.x,h=g.b-g.y;
          let k=1,dx=0,dy=0;
          if(g.kind==='scale'){
            k=Math.max(.1,Math.min((stage.clientWidth-g.x-2)/(w||1),(stage.clientHeight-g.y-2)/(h||1),
              ((p.x-g.x-6)*w+(p.y-g.y-6)*h)/(w*w+h*h||1)));
          }else{
            const q=align({x:g.x+p.x-g.p.x,y:g.y+p.y-g.p.y});
            dx=Math.max(-g.x,Math.min(stage.clientWidth-g.r,q.x-g.x));dy=Math.max(-g.y,Math.min(stage.clientHeight-g.b,q.y-g.y));
          }
          for(const [s,pts] of g.items)s.pts=pts.map(v=>({...v,x:g.x+dx+(v.x-g.x)*k,y:g.y+dy+(v.y-g.y)*k}));
          g.dirty=true;break;
        }
      }
      render();
    }
    function finishTool(cancel){
      const g=gesture;gesture=null;guide={};
      if(g?.kind==='wire')finishWire(g,cancel);
      if((tool==='lasso'||tool==='select')&&g&&!cancel)canvas.focus({preventScroll:true});
      if(!cancel&&g?.kind==='turn'&&g.turns){rotateQuarter(picked,g.turns);saveImageLayout()}
      if(g?.kind==='marquee')finishMarquee(g,cancel);
      if(g?.kind==='object')endObject(g,cancel);
      if(g?.dirty){
        if(cancel){strokes=g.before;resetSelection()}
        else {persist()}
      }
      if(!cancel&&g?.path?.length>=3){
        for(const s of strokes){
          if(s.eeSet||s.eePinned||groupOwner(s.eeGroup))continue;
          const pts=s.pts;
          if(pts.length&&pts.filter(v=>pointInPolygon(v,g.path)).length>=.6*pts.length)selected.add(s);
        }
        buttons.remove.disabled=!selected.size;
      }
      render();
    }
    function touchPair(){
      const [a,b]=touches.values(),r=stageViewport.getBoundingClientRect();
      return {x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1};
    }
    let hoverFrames = 0;
    function pointer(e){
      if(e.type==='pointerdown'&&e.button===2&&tool==='select'){e.preventDefault();e.stopImmediatePropagation();return}
      const id=e.pointerId,up=['pointerup','pointercancel'].includes(e.type);
      const penInk=e.pointerType==='pen'&&stage.classList.contains('ee-inking');
      const resume=penInk&&tool!=='eraser'&&e.type==='pointermove'&&(e.buttons&1)&&owner===null;
      const down=e.type==='pointerdown'||resume;
      if(penInk&&down&&owner!==null)endContact();
      if(penInk&&owner===id&&e.type==='pointermove'){
        if(!e.buttons&&!e.pressure){
          if(++hoverFrames>=3)endContact();
          return consume();
        }
        hoverFrames=0;
      }else if(down||up){
        hoverFrames=0;
      }
      function consume(){e.preventDefault();e.stopImmediatePropagation()}
      if(down)try{canvas.setPointerCapture(id)}catch{}
      if(penInk&&(down||owner===id||up)){
        palmUntil=performance.now()+650;
        if(down){
          panOffset=null;
          if(!stylusPreferenceSet&&!penOnly){penOnly=true;refresh()}
        }
      }
      if(e.pointerType==='pen'&&down&&touches.size){
        if(eraseSnapshot)strokes=eraseSnapshot;
        drawing=false;current=eraseSnapshot=null;predictedPts=[];owner=null;finishTool(true);
        touches.clear();pinch=null;
      }
      if(gesture && e.type==='pointermove'){
        const q=ptFromEvent(e);
        dot.style.left=q.x+'px';dot.style.top=q.y+'px';
      }
      if(e.pointerType==='touch'){
        const isPalm=(e.width&&e.width>28)||(e.height&&e.height>28);
        if(stylus||performance.now()<palmUntil||(penInk&&isPalm)){
          if(up)touches.delete(id);
          return consume();
        }
        if(!down&&!touches.has(id))return consume();
        if(down||touches.has(id))touches.set(id,e);
        if(touches.size>=2){
          const q=touchPair();
          if(!pinch){
            if(eraseSnapshot)strokes=eraseSnapshot;
            drawing=false;current=eraseSnapshot=null;predictedPts=[];owner=null;finishTool(true);
            panOffset=null;
            pinch={...q,z:zoom,x:(stageViewport.scrollLeft+q.x)/zoom,y:(stageViewport.scrollTop+q.y)/zoom};
          }
          magnify(pinch.z*q.d/pinch.d);
          stageViewport.scrollTo(pinch.x*zoom-q.x,pinch.y*zoom-q.y);
        }
        if(up)touches.delete(id);
        if(pinch){if(!touches.size)pinch=null;return consume()}
      }
      if(tool==='pan'||(penOnly&&tool!=='select'&&e.pointerType==='touch')){
        if(down){panOffset={x:e.clientX,y:e.clientY};canvas.style.cursor='grabbing'}
        else if(up){panOffset=null;canvas.style.cursor=tool==='pan'?'grab':tool==='wire'?'crosshair':''}
        else if(panOffset)panTo(e);
        return consume();
      }
      if(down){
        if(owner!==null)return consume();
        owner=id;stylus=e.pointerType==='pen';edge={strokeWidth:size};
        if(resume){beginStroke(e);return consume()}
        gesture=startTool(ptFromEvent(e),e.shiftKey);
        if(gesture){if(tool==='select')canvas.style.cursor=gesture.kind==='marquee'?'crosshair':cursors[gesture.corner]||'grabbing';if(gesture.kind==='cut')moveTool(gesture.last);return consume()}
        if(!isDrawTool(tool))return consume();
      }
      if(owner!==null&&owner!==id)return consume();
      if(up){
        owner=null;stylus=false;guide={};
        if(gesture?.kind==='component'&&e.type==='pointerup')placeComponent(ptFromEvent(e),gesture.name);
        if(gesture?.kind==='wire'&&e.type==='pointerup'){gesture.last=ptFromEvent(e);wireEnd=wirePoint(gesture.last)}
        if(gesture?.kind==='addLabel'){
          const g=gesture;gesture=null;if(e.type==='pointerup')imageText(g.im,g.p);return consume();
        }
        if(gesture?.kind==='turn'&&e.type==='pointerup')turnPreview(gesture,ptFromEvent(e));
        if(gesture?.kind==='marquee'&&e.type==='pointerup')stretchMarquee(gesture,ptFromEvent(e));
        if(gesture){finishTool(e.type==='pointercancel');syncColors();return consume()}
      }else if(gesture){moveTool(ptFromEvent(e));return consume()}
      if(tool==='wire'&&!down&&!up){
        wireEnd=wirePoint(ptFromEvent(e));render();return consume();
      }
      if(tool==='select'&&!down&&!up){
        const p=ptFromEvent(e),i=cornerAt(p);
        const inBatch=picked?.items&&inside(p,objectRect(picked),5);
        if(turnAt(p)){hoverFrame.hidden=true;canvas.style.cursor='grab';return consume()}
        const hit=i<0&&!inBatch?objectAt(p):null;previewObject(hit);
        canvas.style.cursor=placeOn||e.shiftKey?'crosshair':i>=0?cursors[i]:(inBatch||hit)?'move':'crosshair';consume();
      }
    }
    for(const event of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.addEventListener(event,pointer,true);
    drawBar.addEventListener('click',()=>{resetSelection();render()},true);
    function constrain(p){
      if(SHAPE_TOOLS.has(tool)||(!drawing&&tool==='pen'))p=align(p);
      if(['pen','highlighter','pencil'].includes(tool))drawRulerSnap(p,edge);
      return p;
    }


    // Use the same editing host for free-positioned text and ordinary paragraphs.
    // Keep equation conversion, the input guard and notebook persistence on that host.
    function activeText(){
      const node=getSelection()?.anchorNode;
      const el=node?.nodeType===1?node:node?.parentElement;
      return el&&editor.contains(el)?el.closest('[data-ee-text],[data-ee-box].ee-editing'):null;
    }
    function removeEmptyText(keep){
      for(const block of editor.querySelectorAll('[data-ee-text]')){
        if(block!==keep&&!block.textContent&&!block.querySelector('.ece-nb-eq,table,img'))block.remove();
      }
    }
    let gridPress=null;
    editor.addEventListener('pointerdown',e=>{gridPress={x:e.clientX,y:e.clientY}},true);
    function placeText(e){
      if(tool!=='type'||e.button!==0||e.detail!==1||e.shiftKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
      if(e.target!==editor&&!e.target.matches('p,div'))return;
      if(e.target.closest('[data-ee-box],[data-ee-text],table,.ece-nb-eq,[contenteditable=false]'))return;
      const selection=getSelection();
      if(!selection||!gridPress||Math.hypot(gridPress.x-e.clientX,gridPress.y-e.clientY)>4)return;
      gridPress=null;
      const r=editor.getBoundingClientRect(),x=e.clientX-r.left+editor.scrollLeft,y=e.clientY-r.top+editor.scrollTop;
      if(x<0||y<0||x>editor.clientWidth+editor.scrollLeft||y>editor.clientHeight+editor.scrollTop)return;
      // Leave native caret placement near existing lines and at the normal start.
      if(x<64&&y<48&&!editor.querySelector('[data-ee-text]'))return;
      const range=document.createRange();
      const nodes=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
      while(nodes.nextNode()){
        const n=nodes.currentNode;
        if(n.nodeType===1&&!n.matches('br,.ece-nb-eq,table'))continue;
        if(n.nodeType===1)range.selectNode(n);else range.selectNodeContents(n);
        for(const rect of range.getClientRects()){
          if(e.clientY>=rect.top-5&&e.clientY<=rect.bottom+5&&e.clientX>=rect.left-6&&e.clientX<=rect.right+16)return;
        }
      }
      removeEmptyText();
      const block=document.createElement('div');
      block.dataset.eeText='';
      block.style.position='absolute';
      block.style.left=Math.max(0,Math.min(Math.round(x),editor.clientWidth-28))+'px';
      block.style.top=Math.max(0,Math.min(Math.round(y-13),editor.clientHeight-30))+'px';
      block.style.maxWidth='calc(100% - '+(parseInt(block.style.left)+4)+'px)';
      block.style.width='max-content';
      block.style.whiteSpace='pre-wrap';
      block.append(document.createElement('br'));
      editor.append(block);
      editor.focus({preventScroll:true});
      selection.collapse(block,0);
    }
    editor.addEventListener('click',placeText,true);
    editor.addEventListener('keydown',e=>{
      if(editingLabel&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'&&activeText()===editingLabel){
        e.preventDefault();e.stopImmediatePropagation();getSelection().selectAllChildren(editingLabel);return;
      }
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
      const block=activeText();if(!block)return;
      if(block===editingLabel&&(e.key==='Escape'||(e.key==='Enter'&&!e.shiftKey))){
        e.preventDefault();e.stopImmediatePropagation();finishLabel();editor.blur();setTool("select");return;
      }
      if(e.key==='Enter'){
        e.preventDefault();document.execCommand('insertLineBreak');return;
      }
      // Do not let the browser merge an isolated text block into another answer.
      if((e.key==='Backspace'||e.key==='Delete')&&getSelection().isCollapsed){
        const range=getSelection().getRangeAt(0).cloneRange();
        if(e.key==='Backspace')range.setStart(block,0);else range.setEnd(block,block.childNodes.length);
        const part=range.cloneContents();
        if(!part.textContent&&!part.querySelector('br,.ece-nb-eq,img'))e.preventDefault();
      }
    },true);
    editor.addEventListener('focusout',e=>{if(!bar.contains(e.relatedTarget)&&!e.relatedTarget?.closest('.hw-compact-menu,.hw-compact-toolbar,.ece-nb-ribbon'))removeEmptyText()});

    function saveLabels(){
      editor.dispatchEvent(new Event('input',{bubbles:true}));
      persist();
    }

    // Labels share the notebook editing host, selection and clipboard policy.
    let editingLabel=null;
    function finishLabel(){
      const box=editingLabel;
      if(!box)return;
      editingLabel=null;
      box.classList.remove('ee-editing');
      if(!editor.contains(box))return;
      if(!box.textContent.trim()&&!box.querySelector('.ece-nb-eq'))box.remove();
      else{
        for(const item of global.ElectronicCircuitsHW2Math.plan(box,[]).items.reverse()){
          if(!item.latex||item.rejected)continue;
          const chip=document.createElement('span');chip.className='ece-nb-eq';chip.contentEditable='false';
          chip.dataset.latex=item.latex;chip.dataset.equationSource=item.source;chip.dataset.size='100';
          chip.textContent='\\('+item.latex+'\\)';queueMicrotask(()=>global.MathJax?.typesetPromise?.([chip]).catch(()=>{}));
          item.range.deleteContents();item.range.insertNode(chip);

        }
        box.contentEditable='false';
        box.dataset.eeBox='';
      }
      saveLabels();
    }
    function editLabel(box,event,position){
      if(editingLabel&&editingLabel!==box)finishLabel();
      if(tool!=='type')setTool('type');
      if(!box){
        box=document.createElement('div');
        const y=position?.y??stageViewport.scrollTop+68+32*editor.querySelectorAll('[data-ee-box]').length;
        const x=position?.x??stageViewport.scrollLeft+24;
        box.style.cssText='position:absolute;left:'+x+'px;top:'+Math.min(stage.clientHeight-46,y)+'px;width:max-content;max-width:calc(100% - '+(x+4)+'px);white-space:pre-wrap;z-index:3';
        box.dataset.eeBox='';
        box.append(document.createElement('br'));
        editor.append(box);
      }
      editingLabel=box;
      box.removeAttribute('contenteditable');
      box.classList.add('ee-editing');
      editor.focus({preventScroll:true});
      const range=event&&document.caretRangeFromPoint?.(event.clientX,event.clientY);
      const sel=getSelection();
      if(range&&box.contains(range.startContainer)&&!event.target.closest('.ece-nb-eq')){
        sel.collapse(range.startContainer,range.startOffset);
      }else sel.collapse(box,box.textContent?box.childNodes.length:0);
    }

    // Hover affordances live outside the editor and the exported ink.
    const hoverFrame=document.createElement('div');
    hoverFrame.className='ee-hover-frame';hoverFrame.hidden=true;stage.append(hoverFrame);
    function previewObject(o){
      if(!o||gesture||picked&&(o.el&&o.el===picked.el||o.ink&&o.ink===picked.ink||o.image&&o.image===picked.image||o.flow&&o.flow[0]===picked.flow?.[0])){
        hoverFrame.hidden=true;return;
      }
      const a=objectRect(o);
      Object.assign(hoverFrame.style,{left:(a.x-4)+'px',top:(a.y-4)+'px',width:(a.r-a.x+8)+'px',height:(a.b-a.y+8)+'px'});
      hoverFrame.hidden=false;
    }
    function editableHit(e){
      if(tool!=='type'||e.pointerType==='touch'||e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('table,input,button,select,.hw-img-item,.ece-nb-eq-inline'))return null;
      const hit=objectAt(ptFromEvent(e));
      if(!hit||hit.image)return null;
      const active=document.activeElement===editor?activeText():null;
      if(active&&(active===hit.el||active.contains(hit.flow?.[0]||null)))return null;
      if(hit.flow&&document.activeElement===editor&&!active)return null;
      return hit;
    }
    stage.addEventListener('pointermove',e=>{
      if(tool!=='type'||e.buttons||e.pointerType==='touch')return;
      const hit=editableHit(e);
      if(hit&&readyToSelect){
        setTool('select');canvas.style.cursor='move';
      }
      previewObject(hit);
      stage.classList.toggle('ee-over-object',!!hit&&tool==='type');
    },true);
    stage.addEventListener('pointerleave',()=>{hoverFrame.hidden=true;stage.classList.remove('ee-over-object')});
    stage.addEventListener('pointerdown',e=>{
      hoverFrame.hidden=true;stage.classList.remove('ee-over-object');
      if(e.button!==0||tool!=='type')return;
      const annotation=e.target.closest('[data-ee-set],[data-ee-pinned],.hw-img-item');
      if(annotation&&!editingLabel){
        const im=imgItems.find(im=>String(im.id)===annotation.dataset.imgId);
        if(annotation.dataset.eeSet||annotation.dataset.eePinned||im?.eeSet||im?.eePinned||im?.rot){
          deselectImages();setTool('select');pointer(e);return;
        }
      }
      const grouped=e.target.closest('[data-ee-group],.hw-img-item');
      if(grouped&&!editingLabel&&groupOwner(grouped.dataset.eeGroup||imgItems.find(im=>String(im.id)===grouped.dataset.imgId)?.eeGroup)){
        deselectImages();setTool('select');pointer(e);return;
      }
      const hit=editableHit(e);
      if(hit){
        setTool('select');pointer(e);return;
      }
      readyToSelect=!!(editingLabel||activeText()?.textContent||editor.textContent.trim())&&e.target===editor;
    },true);
    editor.addEventListener('input',()=>{readyToSelect=false});
    editor.addEventListener('keydown',()=>{readyToSelect=false});
    listen(document,'pointerdown',e=>{
      if(swatches.includes(e.target)||e.target===picker)return;
      if(!editingLabel||editingLabel.contains(e.target))return;
      if(e.target.closest('.hw-compact-menu,.ece-nb-ribbon,.ece-nb-eq-bar,.ece-nb-eq-inline')&&card.contains(e.target)&&!e.target.closest('[data-tool]'))return;
      finishLabel();
      if(!stage.contains(e.target)&&!card.contains(e.target))setTool('select');
    },true);
    let dragLabel;
    stage.addEventListener('pointerdown',e=>{
      const box=e.target.closest('[data-ee-box]');
      if(!box||box===editingLabel||tool!=='type')return;
      e.preventDefault();e.stopImmediatePropagation();box.setPointerCapture(e.pointerId);
      dragLabel={box,x:e.clientX-box.offsetLeft,y:e.clientY-box.offsetTop};
    },true);
    stage.addEventListener('pointermove',e=>{
      if(!dragLabel)return;
      const {box,x,y}=dragLabel;
      const p=align({x:e.clientX-x,y:e.clientY-y});
      box.style.left=Math.max(0,Math.min(stage.clientWidth-box.offsetWidth,p.x))+'px';
      box.style.top=Math.max(0,Math.min(stage.clientHeight-box.offsetHeight,p.y))+'px';
      render();
    },true);
    for(const ev of ['pointerup','pointercancel'])stage.addEventListener(ev,()=>{
      if(dragLabel){dragLabel=null;guide={};saveLabels()}
    },true);
    for(const ev of ['click','dblclick'])stage.addEventListener(ev,e=>{
      const box=e.target.closest('[data-ee-box]');
      if(!box||box===editingLabel)return;
      e.preventDefault();e.stopImmediatePropagation();if(ev==='dblclick')editLabel(box,e);
    },true);
    magnify(1);refresh();
    const INK_TOOLS = new Set(['pen', 'pencil', 'highlighter', 'eraser']);
    function isDrawTool(t){ return INK_TOOLS.has(t) || SHAPE_TOOLS.has(t); }

    for(const tev of ['touchstart','touchmove']){
      canvas.addEventListener(tev,e=>{
        if(stage.classList.contains('ee-inking')||tool!=='type')e.preventDefault();
      },{passive:false});
    }
    stage.addEventListener('touchstart',e=>{
      if(tool==='type'&&e.touches?.length&&e.touches[0].touchType==='stylus')e.preventDefault();
    },{passive:false,capture:true});

    stage.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='pen'||tool!=='type'||e.button!==0)return;
      if(!editor.contains(e.target)||e.target.closest('button,input,select,textarea,a,[data-ee-box] input'))return;
      e.preventDefault();e.stopImmediatePropagation();
      setTool('pen');
      pointer(e);
      if(owner===e.pointerId&&!gesture)beginStroke(e);
    },true);

    function beginStroke(e){
      if(!isDrawTool(tool)) return;
      closeAllPops();
      e.preventDefault();
      predictedPts = [];
      try{canvas.setPointerCapture(e.pointerId);}catch{}
      const pt = constrain(ptFromEvent(e.getCoalescedEvents?.()?.[0]||e));
      drawing = true;
      if(tool === 'eraser'){
        eraseSnapshot = cloneStrokes(strokes);
        eraseDirty = false;
        eraseAt(pt);
        return;
      }
      current = { tool, color, size, pts: [pt] };
      render();
    }
    function flushPen(){
      if(stylus&&drawing)endContact();
    }
    listen(window,'blur',flushPen);
    listen(window,'pagehide',flushPen);
    listen(document,'visibilitychange',()=>{if(document.hidden)flushPen()});
    listen(window,'pointerup',e=>{if(owner===e.pointerId)finishStroke(e)});
    listen(window,'pointercancel',e=>{if(owner===e.pointerId)endContact()});
    canvas.addEventListener('pointerdown', beginStroke);

    function appendInkPoint(pt,force){
      const pts=current.pts,last=pts[pts.length-1];
      if(pt.x===last.x&&pt.y===last.y)return;
      if(!force&&Math.hypot(pt.x-last.x,pt.y-last.y)<0.55/zoom)return;
      pts.push(pt);
    }

    let inkFrame=0;
    function scheduleInkRender(){
      if(!inkFrame)inkFrame=requestAnimationFrame(()=>{inkFrame=0;if(drawing)render()});
    }
    function collectSamples(e,r){
      if(!drawing||(!current&&tool!=='eraser')||SHAPE_TOOLS.has(tool))return;
      for(const sample of e.getCoalescedEvents?.()||[]){
        const q=constrain(ptFromEvent(sample,r));
        if(tool==='eraser')eraseAt(q);else appendInkPoint(q,false);
      }
    }

    canvas.addEventListener('pointermove', e => {
      const r=canvas.getBoundingClientRect();
      collectSamples(e,r);
      let pt = drawing?constrain(ptFromEvent(e,r)):ptFromEvent(e,r);
      if(tool !== 'type'){
        dot.style.left = pt.x + 'px';
        dot.style.top = pt.y + 'px';
        dot.classList.add('visible');
      }
      if(!drawing) return;
      e.preventDefault();
      if(tool === 'eraser'){
        eraseAt(pt);
        return;
      }
      if(!current) return;
      if(SHAPE_TOOLS.has(tool)){
        const a = current.pts[0];
        if(e.shiftKey){
          const dx = pt.x - a.x, dy = pt.y - a.y;
          if(tool.startsWith('line') || tool.startsWith('arrow') || tool === 'diode' || tool === 'resistor'){
            const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
            const len = Math.hypot(dx, dy);
            pt = { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len };
          } else {
            const side = Math.max(Math.abs(dx), Math.abs(dy));
            pt = { x: a.x + Math.sign(dx || 1) * side, y: a.y + Math.sign(dy || 1) * side };
          }
        }
        current.pts = [a, pt];
        predictedPts = [];
      } else {
        appendInkPoint(pt,false);
        if(tool==='pen'&&!ruler.visible&&e.pointerType==='pen'&&e.getPredictedEvents){
          predictedPts = e.getPredictedEvents().map(p=>constrain(ptFromEvent(p,r)));
        }else{
          predictedPts = [];
        }
      }
      scheduleInkRender();
    });

    function finishStroke(e){
      if(!drawing) return;
      predictedPts = [];
      if(e?.type==='pointerup'){
        const r=canvas.getBoundingClientRect();
        collectSamples(e,r);
        if(tool==='eraser')eraseAt(ptFromEvent(e,r));
        else if(current&&!SHAPE_TOOLS.has(tool))appendInkPoint(constrain(ptFromEvent(e,r)),true);
      }
      drawing = false;
      if(inkFrame){cancelAnimationFrame(inkFrame);inkFrame=0}
      if(tool === 'eraser'){
        eraseSnapshot = null;
        if(eraseDirty)persist();
        eraseDirty = false;
        return;
      }
      if(current){
        strokes.push(current);
        current = null;
        persist();
      }
    }
    function endContact(){
      owner=null;stylus=false;guide={};predictedPts=[];hoverFrames=0;
      if(gesture)finishTool(true);else finishStroke();
      dot.classList.remove('visible');
    }
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('lostpointercapture', e => {
      touches.delete(e.pointerId);
      if(!touches.size)pinch=null;
      if(owner!==e.pointerId)return;
      endContact();
    });
    canvas.addEventListener('pointerleave', e => {
      dot.classList.remove('visible');
      if(owner===e.pointerId&&drawing&&!canvas.hasPointerCapture(e.pointerId))endContact();
    });

    // Ribbon controls + Shape/Line/Arrow Popovers (with viewport clamping)
    drawBar.querySelectorAll('[data-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeAllPops();
        setTool(btn.dataset.tool, btn.dataset.tool === 'pen' ? groupColor.pen : btn.dataset.color);
      });
    });

    drawBar.querySelectorAll('[data-pop-trigger]').forEach(trigger => {
      const grp = trigger.dataset.popTrigger;
      const pop = drawBar.querySelector(`[data-pop="${grp}"]`);
      if(!pop) return;

      trigger.addEventListener('click', e => {
        e.stopPropagation();
        const wasOpen = pop.classList.contains('open');
        closeAllPops();
        setTool(trigger.dataset.activeSub || grp, groupColor[grp]);
        if(!wasOpen){
          pop.style.left = grp === 'pen' ? 'calc(100% + 6px)' : '0px';
          pop.style.right = 'auto';
          pop.classList.add('open');
          // Clamp popover inside viewport so right-edge buttons never clip
          const pr = pop.getBoundingClientRect();
          const overflow = pr.right - (window.innerWidth - 12);
          if(overflow > 0){
            pop.style.left = Math.max(-pr.left + 12, -overflow) + 'px';
          }
        }
      });

      pop.querySelectorAll('[data-shape]').forEach(opt => {
        opt.addEventListener('click', e => {
          e.stopPropagation();
          const sh = opt.dataset.shape;
          trigger.dataset.activeSub = sh;
          trigger.innerHTML = `${opt.dataset.label} <span class="hw-dr-caret">▾</span>`;
          pop.querySelectorAll('[data-shape]').forEach(o => o.classList.toggle('active', o === opt));
          setTool(sh, groupColor[grp]);
          pop.classList.remove('open');
        });
      });

      pop.querySelectorAll('[data-scolor]').forEach(sw => {
        sw.addEventListener('click', e => {
          e.stopPropagation();
          groupColor[grp] = sw.dataset.scolor;
          pop.querySelectorAll('[data-scolor]').forEach(s => s.classList.toggle('active', s === sw));
          if(grp === 'pen'){
            const pdot = trigger.querySelector('[data-pen-dot]');
            if(pdot) pdot.style.background = sw.dataset.scolor;
            pop.classList.remove('open');
          }
          setTool(trigger.dataset.activeSub || grp, groupColor[grp]);
        });
      });
    });

    listen(document,'click', e => {
      if(!e.target.closest('.hw-dr-wrap')) closeAllPops();
    });
    drawBar.querySelectorAll('[data-sz]').forEach(btn => {
      btn.addEventListener('click', () => {
        size = Number(btn.dataset.sz) || 3.2;
        drawBar.querySelectorAll('[data-sz]').forEach(b => b.classList.toggle('active', b === btn));
        updateDotStyle();
      });
    });

    // Clicking any rich-text / equation button automatically switches back to Type mode
    ribbon.addEventListener('click', () => {
      if(tool !== 'type') setTool('type');
    });

    const bgBtn = drawBar.querySelector('[data-bg-cycle]');
    const bgOrder = ['grid', 'ruled', 'blank'];
    const bgLabels = { blank: '⊞ Blank', grid: '⊞ Grid', ruled: '≡ Ruled' };
    function syncBackgroundControls(){
      const bg=stage.dataset.bg || 'grid';
      const enabled=bg==='grid';
      bgBtn.textContent=bgLabels[bg] || '⊞ Grid';
      gridToggle.textContent=enabled?'⊞ Grid On':'⊞ Grid Off';
      gridToggle.setAttribute('aria-pressed',String(enabled));
      gridToggle.title=enabled?'Turn grid off (blank canvas)':'Turn grid on';
    }
    function setCanvasBackground(bg){
      stage.dataset.bg=bg;
      syncBackgroundControls();
      persist();
    }
    syncBackgroundControls();
    gridToggle.addEventListener('click',()=>setCanvasBackground(stage.dataset.bg==='grid'?'blank':'grid'));
    bgBtn.addEventListener('click', () => {
      const next = bgOrder[(bgOrder.indexOf(stage.dataset.bg || 'grid') + 1) % bgOrder.length];
      setCanvasBackground(next);
    });

    drawBar.querySelector('[data-taller]').addEventListener('click', () => {
      const curH = parseInt(stage.style.minHeight, 10) || 420;
      const nextH = curH + 200;
      stage.style.minHeight = nextH + 'px';
      editor.style.minHeight = nextH + 'px';
      resizeAndRender();
      persist();
    });

    drawBar.querySelector('[data-clear-ink]').addEventListener('click', () => {
      if(!strokes.length) return;
      if(!confirm('Clear all ink drawings on this problem page? (Your typed text & equations stay safe.)')) return;
      
      strokes = [];
      render();
      persist();
    });

    if(typeof ResizeObserver === 'function'){
      const resizeObserver = new TrackedResizeObserver(() => requestAnimationFrame(resizeAndRender));
      resizeObserver.observe(stage); resizeObserver.observe(stageViewport);
    }
    listen(window,'resize', resizeAndRender);
    setTimeout(resizeAndRender, 60);

    /* ---------- 2c. Microsoft Word-Style Table Manager (Move, Resize, Col/Row Drag, +Row/+Col) ---------- */
    const TBL_GEO_KEY = 'electronic_circuits_hw1_tbl_geo_v1';
    let tblGeoStore = {};
    try { tblGeoStore = JSON.parse(localStorage.getItem(TBL_GEO_KEY) || '{}') || {}; } catch(_){ tblGeoStore = {}; }

    const overlay = document.createElement('div');
    overlay.className = 'hw-tbl-overlay';
    overlay.innerHTML = `
      <div class="hw-tbl-bar" role="toolbar" aria-label="Table layout tools">
        <button type="button" data-ta="row-above" title="Insert row above">+ Row ↑</button>
        <button type="button" data-ta="row-below" title="Insert row below">+ Row ↓</button>
        <button type="button" data-ta="row-del" title="Delete current row">− Row</button>
        <span class="hw-tbl-sep"></span>
        <button type="button" data-ta="col-left" title="Insert column left">+ Col ←</button>
        <button type="button" data-ta="col-right" title="Insert column right">+ Col →</button>
        <button type="button" data-ta="col-del" title="Delete current column">− Col</button>
        <span class="hw-tbl-sep"></span>
        <button type="button" data-ta="tbl-reset" title="Reset table width &amp; position">↺ Fit</button>
        <button type="button" data-ta="tbl-del" class="danger" title="Delete entire table">✕</button>
      </div>
      <div class="hw-tbl-move" title="Drag to move table">✥</div>
      <div class="hw-tbl-resize" title="Drag to resize table"></div>
      <button type="button" class="hw-tbl-add-col" title="Add a column">+</button>
      <button type="button" class="hw-tbl-add-row" title="Add a row">+</button>
      <div class="hw-tbl-grips"></div>
    `;
    stage.appendChild(overlay);

    const tblBar = overlay.querySelector('.hw-tbl-bar');
    const moveHandle = overlay.querySelector('.hw-tbl-move');
    const resizeHandle = overlay.querySelector('.hw-tbl-resize');
    const addColBtn = overlay.querySelector('.hw-tbl-add-col');
    const addRowBtn = overlay.querySelector('.hw-tbl-add-row');
    const gripsBox = overlay.querySelector('.hw-tbl-grips');

    let activeTable = null;
    let activeCell = null;

    function triggerEditorInput(){
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function saveTableGeometries(){
      const tables = Array.from(editor.querySelectorAll('table'));
      tblGeoStore[pid] = tables.map(t => {
        const firstRow = t.rows && t.rows[0];
        const colWidths = firstRow ? Array.from(firstRow.cells).map(c => c.style.width || '') : [];
        const rowHeights = Array.from(t.rows || []).map(r => r.style.height || '');
        return {
          width: t.style.width || '',
          marginLeft: t.style.marginLeft || '',
          marginTop: t.style.marginTop || '',
          colWidths,
          rowHeights
        };
      });
      try { const stored = JSON.parse(localStorage.getItem(TBL_GEO_KEY) || '{}'); stored[pid] = tblGeoStore[pid]; localStorage.setItem(TBL_GEO_KEY, JSON.stringify(stored)); saveNotice(true, TBL_GEO_KEY); } catch(_){ saveNotice(false, TBL_GEO_KEY); }
      recordSoon('tables');
    }

    function restoreTableGeometries(){
      const list = tblGeoStore[pid];
      if(!Array.isArray(list)) return;
      const tables = Array.from(editor.querySelectorAll('table'));
      tables.forEach((t, idx) => {
        const g = list[idx];
        if(!g) return;
        if(g.width) t.style.width = g.width;
        if(g.marginLeft) t.style.marginLeft = g.marginLeft;
        if(g.marginTop) t.style.marginTop = g.marginTop;
        if(Array.isArray(g.colWidths) && t.rows && t.rows[0]){
          Array.from(t.rows[0].cells).forEach((c, ci) => {
            if(g.colWidths[ci]) c.style.width = g.colWidths[ci];
          });
        }
        if(Array.isArray(g.rowHeights) && t.rows){
          Array.from(t.rows).forEach((r, ri) => {
            if(g.rowHeights[ri]) r.style.height = g.rowHeights[ri];
          });
        }
      });
    }

    function hideTableUI(){
      if(activeTable) activeTable.classList.remove('hw-tbl-selected');
      activeTable = null;
      activeCell = null;
      tblBar.classList.remove('visible');
      moveHandle.classList.remove('visible');
      resizeHandle.classList.remove('visible');
      addColBtn.classList.remove('visible');
      addRowBtn.classList.remove('visible');
      gripsBox.innerHTML = '';
    }

    function positionTableUI(){
      if(!activeTable || !editor.contains(activeTable) || tool !== 'type'){
        hideTableUI();
        return;
      }
      const sr = stage.getBoundingClientRect();
      const tr = activeTable.getBoundingClientRect();
      const left = tr.left - sr.left;
      const top = tr.top - sr.top;
      const w = tr.width;
      const h = tr.height;

      // Floating toolbar cleanly below table (never covers typed text above the table)
      tblBar.classList.add('visible');
      const barTop = (top + h + 32 + 38 < sr.height) ? (top + h + 32) : Math.max(4, top - 38);
      tblBar.style.left = Math.max(8, Math.min(left, sr.width - tblBar.offsetWidth - 8)) + 'px';
      tblBar.style.top = barTop + 'px';

      // Move handle (top-left corner)
      moveHandle.classList.add('visible');
      moveHandle.style.left = Math.max(2, left - 11) + 'px';
      moveHandle.style.top = Math.max(2, top - 11) + 'px';

      // Corner resize handle (bottom-right)
      resizeHandle.classList.add('visible');
      resizeHandle.style.left = (left + w - 7) + 'px';
      resizeHandle.style.top = (top + h - 7) + 'px';

      // Word-style quick '+' buttons on right & bottom edges
      addColBtn.classList.add('visible');
      addColBtn.style.left = Math.min(left + w + 6, sr.width - 26) + 'px';
      addColBtn.style.top = (top + h / 2 - 11) + 'px';

      addRowBtn.classList.add('visible');
      addRowBtn.style.left = (left + w / 2 - 11) + 'px';
      addRowBtn.style.top = (top + h + 6) + 'px';

      // Column & Row border drag grips
      gripsBox.innerHTML = '';
      const firstRow = activeTable.rows && activeTable.rows[0];
      if(firstRow && firstRow.cells.length > 1){
        for(let ci = 0; ci < firstRow.cells.length - 1; ci++){
          const cr = firstRow.cells[ci].getBoundingClientRect();
          const grip = document.createElement('div');
          grip.className = 'hw-tbl-col-grip';
          grip.style.left = (cr.right - sr.left - 4) + 'px';
          grip.style.top = top + 'px';
          grip.style.height = h + 'px';
          grip.title = 'Drag to resize column';
          grip.addEventListener('pointerdown', ev => startColResize(ev, ci, grip));
          gripsBox.appendChild(grip);
        }
      }
      if(activeTable.rows){
        for(let ri = 0; ri < activeTable.rows.length; ri++){
          const rr = activeTable.rows[ri].getBoundingClientRect();
          const grip = document.createElement('div');
          grip.className = 'hw-tbl-row-grip';
          grip.style.left = left + 'px';
          grip.style.top = (rr.bottom - sr.top - 4) + 'px';
          grip.style.width = w + 'px';
          grip.title = 'Drag to resize row';
          grip.addEventListener('pointerdown', ev => startRowResize(ev, ri, grip));
          gripsBox.appendChild(grip);
        }
      }
    }

    function selectTable(tbl, cell){
      if(tool !== 'type') return;
      if(activeTable && activeTable !== tbl) activeTable.classList.remove('hw-tbl-selected');
      activeTable = tbl;
      activeCell = cell || (tbl.rows && tbl.rows[0] && tbl.rows[0].cells[0]) || null;
      activeTable.classList.add('hw-tbl-selected');
      positionTableUI();
    }

    // Drag to MOVE table
    moveHandle.addEventListener('pointerdown', e => {
      if(!activeTable) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      const initML = parseFloat(activeTable.style.marginLeft) || 0;
      const initMT = parseFloat(activeTable.style.marginTop) || 0;
      const maxML = Math.max(0, editor.clientWidth - activeTable.offsetWidth - 16);
      const onMove = ev => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const nextML = Math.max(0, Math.min(maxML, Math.round(initML + dx)));
        const nextMT = Math.max(0, Math.round(initMT + dy));
        activeTable.style.marginLeft = nextML + 'px';
        activeTable.style.marginTop = nextMT + 'px';
        positionTableUI();
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        saveTableGeometries();
        resizeAndRender();
      };
      listen(window,'pointermove', onMove);
      listen(window,'pointerup', onUp);
    });

    // Drag corner handle to RESIZE entire table
    resizeHandle.addEventListener('pointerdown', e => {
      if(!activeTable) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      const initW = activeTable.offsetWidth;
      const initH = activeTable.offsetHeight;
      const initML = parseFloat(activeTable.style.marginLeft) || 0;
      const maxW = Math.max(220, editor.clientWidth - initML - 24);
      const rows = Array.from(activeTable.rows || []);
      const initRowHs = rows.map(r => r.getBoundingClientRect().height);
      const onMove = ev => {
        const nextW = Math.max(180, Math.min(maxW, Math.round(initW + (ev.clientX - startX))));
        activeTable.style.width = nextW + 'px';
        const scaleY = Math.max(0.6, (initH + (ev.clientY - startY)) / Math.max(40, initH));
        rows.forEach((r, i) => {
          r.style.height = Math.max(26, Math.round(initRowHs[i] * scaleY)) + 'px';
        });
        positionTableUI();
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        saveTableGeometries();
        resizeAndRender();
      };
      listen(window,'pointermove', onMove);
      listen(window,'pointerup', onUp);
    });

    // Drag internal vertical border to resize columns
    function startColResize(e, colIdx, grip){
      if(!activeTable || !activeTable.rows || !activeTable.rows[0]) return;
      e.preventDefault();
      grip.classList.add('dragging');
      const cells = Array.from(activeTable.rows[0].cells);
      const cA = cells[colIdx], cB = cells[colIdx + 1];
      if(!cA || !cB) return;
      const startX = e.clientX;
      // Lock all column widths to px before dragging
      const initWs = cells.map(c => c.getBoundingClientRect().width);
      cells.forEach((c, i) => { c.style.width = Math.round(initWs[i]) + 'px'; });
      const wA = initWs[colIdx], wB = initWs[colIdx + 1];
      const onMove = ev => {
        const dx = ev.clientX - startX;
        const nA = Math.max(48, Math.round(wA + dx));
        const nB = Math.max(48, Math.round(wB - dx));
        if(nA + nB === Math.round(wA + wB) || Math.abs((nA + nB) - (wA + wB)) <= 2){
          cA.style.width = nA + 'px';
          cB.style.width = nB + 'px';
        }
        positionTableUI();
      };
      const onUp = () => {
        grip.classList.remove('dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        saveTableGeometries();
        resizeAndRender();
      };
      listen(window,'pointermove', onMove);
      listen(window,'pointerup', onUp);
    }

    // Drag horizontal border to resize row height
    function startRowResize(e, rowIdx, grip){
      if(!activeTable || !activeTable.rows || !activeTable.rows[rowIdx]) return;
      e.preventDefault();
      grip.classList.add('dragging');
      const row = activeTable.rows[rowIdx];
      const startY = e.clientY;
      const initH = row.getBoundingClientRect().height;
      const onMove = ev => {
        row.style.height = Math.max(26, Math.round(initH + (ev.clientY - startY))) + 'px';
        positionTableUI();
      };
      const onUp = () => {
        grip.classList.remove('dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        saveTableGeometries();
        resizeAndRender();
      };
      listen(window,'pointermove', onMove);
      listen(window,'pointerup', onUp);
    }

    function insertRowAt(tbl, rowIndex){
      const colCount = (tbl.rows[0] && tbl.rows[0].cells.length) || 3;
      const tr = tbl.insertRow(rowIndex);
      for(let i = 0; i < colCount; i++){
        const td = tr.insertCell(i);
        td.innerHTML = '<br>';
      }
      triggerEditorInput();
      saveTableGeometries();
      positionTableUI();
      resizeAndRender();
      return tr;
    }

    function insertColAt(tbl, colIndex){
      const rows = Array.from(tbl.rows || []);
      rows.forEach((r, ri) => {
        const isHead = ri === 0 && r.cells[0] && r.cells[0].tagName === 'TH';
        const cell = document.createElement(isHead ? 'th' : 'td');
        cell.innerHTML = isHead ? `Col ${r.cells.length + 1}` : '<br>';
        if(colIndex >= r.cells.length) r.appendChild(cell);
        else r.insertBefore(cell, r.cells[colIndex]);
      });
      // Redistribute width smoothly if fixed px widths were set
      if(tbl.rows[0]){
        Array.from(tbl.rows[0].cells).forEach(c => { c.style.width = ''; });
      }
      triggerEditorInput();
      saveTableGeometries();
      positionTableUI();
      resizeAndRender();
    }

    addRowBtn.addEventListener('click', () => {
      if(!activeTable) return;
      const tr = insertRowAt(activeTable, activeTable.rows.length);
      if(tr && tr.cells[0]) tr.cells[0].focus?.();
    });
    addColBtn.addEventListener('click', () => {
      if(!activeTable) return;
      const colCount = (activeTable.rows[0] && activeTable.rows[0].cells.length) || 0;
      insertColAt(activeTable, colCount);
    });

    tblBar.querySelectorAll('[data-ta]').forEach(btn => {
      btn.addEventListener('click', () => {
        if(!activeTable) return;
        const act = btn.dataset.ta;
        const rIdx = activeCell && activeCell.parentElement ? activeCell.parentElement.rowIndex : activeTable.rows.length - 1;
        const cIdx = activeCell ? activeCell.cellIndex : ((activeTable.rows[0]?.cells.length || 1) - 1);

        if(act === 'row-above') insertRowAt(activeTable, Math.max(0, rIdx));
        else if(act === 'row-below') insertRowAt(activeTable, rIdx + 1);
        else if(act === 'row-del'){
          if(activeTable.rows.length <= 1) return;
          activeTable.deleteRow(Math.max(0, rIdx));
          activeCell = activeTable.rows[Math.min(rIdx, activeTable.rows.length - 1)]?.cells[0] || null;
          triggerEditorInput(); saveTableGeometries(); positionTableUI(); resizeAndRender();
        }
        else if(act === 'col-left') insertColAt(activeTable, Math.max(0, cIdx));
        else if(act === 'col-right') insertColAt(activeTable, cIdx + 1);
        else if(act === 'col-del'){
          const colCount = activeTable.rows[0]?.cells.length || 0;
          if(colCount <= 1) return;
          Array.from(activeTable.rows).forEach(r => { if(r.cells[cIdx]) r.deleteCell(cIdx); });
          activeCell = activeTable.rows[Math.min(rIdx, activeTable.rows.length - 1)]?.cells[Math.max(0, cIdx - 1)] || null;
          triggerEditorInput(); saveTableGeometries(); positionTableUI(); resizeAndRender();
        }
        else if(act === 'tbl-reset'){
          activeTable.style.width = '100%';
          activeTable.style.marginLeft = '0px';
          activeTable.style.marginTop = '0px';
          if(activeTable.rows[0]) Array.from(activeTable.rows[0].cells).forEach(c => { c.style.width = ''; });
          Array.from(activeTable.rows).forEach(r => { r.style.height = ''; });
          saveTableGeometries(); positionTableUI(); resizeAndRender();
        }
        else if(act === 'tbl-del'){
          if(!confirm('Delete this table?')) return;
          activeTable.remove();
          hideTableUI();
          triggerEditorInput();
          saveTableGeometries();
          resizeAndRender();
        }
      });
    });

    // Click inside editor selects/deselects table
    editor.addEventListener('mousedown', e => {
      const cell = e.target.closest('td, th');
      const tbl = e.target.closest('table');
      if(tbl && editor.contains(tbl)) selectTable(tbl, cell);
      else hideTableUI();
    });
    editor.addEventListener('keyup', () => {
      if(activeTable) positionTableUI();
    });
    // Microsoft Word-style Tab in last cell adds a new row automatically
    editor.addEventListener('keydown', e => {
      if(e.key !== 'Tab' || e.shiftKey) return;
      const sel = window.getSelection();
      const node = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
      const cell = node && node.closest('td, th');
      const tbl = cell && cell.closest('table');
      if(!cell || !tbl || !editor.contains(tbl)) return;
      const row = cell.parentElement;
      const isLastCell = row.rowIndex === tbl.rows.length - 1 && cell.cellIndex === row.cells.length - 1;
      if(isLastCell){
        e.preventDefault();
        selectTable(tbl, cell);
        const newRow = insertRowAt(tbl, tbl.rows.length);
        const firstNewCell = newRow.cells[0];
        if(firstNewCell){
          const range = document.createRange();
          range.selectNodeContents(firstNewCell);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          selectTable(tbl, firstNewCell);
        }
      }
    });

    // Auto-select any newly inserted table immediately (works with electronic_circuits_eval.js Table Insert modal)
    const tblObserver = new TrackedMutationObserver(muts => {
      for(const m of muts){
        for(const node of m.addedNodes){
          if(node.nodeType !== 1) continue;
          const tbl = node.tagName === 'TABLE' ? node : (node.querySelector && node.querySelector('table'));
          if(tbl && editor.contains(tbl)){
            setTimeout(() => {
              const firstCell = tbl.rows && tbl.rows[0] && tbl.rows[0].cells[0];
              selectTable(tbl, firstCell || null);
              if(firstCell){
                const range = document.createRange();
                range.selectNodeContents(firstCell);
                range.collapse(false);
                const sel = window.getSelection();
                if(sel){ sel.removeAllRanges(); sel.addRange(range); }
              }
            }, 30);
            return;
          }
        }
      }
    });
    tblObserver.observe(editor, { childList: true, subtree: true });

    // Hide table UI when switching into a drawing tool
    drawBar.addEventListener('click', () => {
      if(tool !== 'type') hideTableUI();
    });

    restoreTableGeometries();

    /* ---------- 2d. Interactive Image Layer (Insert, Paste, Drop, Move, Resize, Rotate, Flip, Opacity, Lock) ---------- */
    const IMG_STORE_KEY = 'electronic_circuits_hw1_images_v1';
    let imgStore = {};
    try { imgStore = JSON.parse(localStorage.getItem(IMG_STORE_KEY) || '{}') || {}; } catch(_){ imgStore = {}; }

    imgItems = Array.isArray(imgStore[pid]) ? imgStore[pid] : [];
    let selectedImgId = null;

    const imgLayer = document.createElement('div');
    imgLayer.className = 'hw-img-layer';
    stage.insertBefore(imgLayer, canvas);

    function saveImgStore(){
      const bottom = imgItems.reduce((mx, it) => Math.max(mx, it.y + it.h + 44), DEFAULT_STAGE_H);
      const minH = Math.max(parseInt(stage.style.minHeight, 10) || DEFAULT_STAGE_H, bottom);
      stage.style.minHeight = editor.style.minHeight = minH + 'px';
      resizeAndRender();
      imgStore[pid] = imgItems;

      try { const stored = JSON.parse(localStorage.getItem(IMG_STORE_KEY) || '{}'); stored[pid] = imgStore[pid]; localStorage.setItem(IMG_STORE_KEY, JSON.stringify(stored)); saveNotice(true, IMG_STORE_KEY); } catch(_){
      recordSoon('images');
        saveNotice(false, IMG_STORE_KEY);
        alert('Browser storage is full — try inserting a smaller image.');
      }
    }

    function deselectImages(){
      selectedImgId = null;
      imgLayer.querySelectorAll('.hw-img-item.selected').forEach(el => el.classList.remove('selected'));
    }

    function selectImage(id){
      selectedImgId = id;
      imgLayer.querySelectorAll('.hw-img-item').forEach(el => {
        el.classList.toggle('selected', el.dataset.imgId === id);
      });
    }

    function applyImgTransform(imgEl, rec){
      const sx = rec.flipX ? -1 : 1;
      imgEl.style.transform = `rotate(${rec.rot || 0}deg) scaleX(${sx})`;
      imgEl.style.opacity = String(rec.opacity != null ? rec.opacity : 1);
    }

    function renderImages(){
      imgLayer.innerHTML = '';
      imgItems.forEach(rec => {
        const box = document.createElement('div');
        box.className = 'hw-img-item' + (rec.id === selectedImgId ? ' selected' : '') + (rec.locked ? ' locked' : '');
        box.dataset.imgId = rec.id;
        box.style.left = rec.x + 'px';
        box.style.top = rec.y + 'px';
        if(!rec.rot)box.title='Double-click to type here. Use Select to group annotations.';
        box.style.width = rec.w + 'px';
        box.style.height = rec.h + 'px';

        const opPct = Math.round((rec.opacity != null ? rec.opacity : 1) * 100);
        box.innerHTML = `
          <div class="hw-img-bar" role="toolbar" aria-label="Image tools">
            <button type="button" data-annotate title="Add text and symbols or group annotations">Annotate</button>
            <button type="button" data-ia="rot-l" title="Rotate 90° left">↺</button>
            <button type="button" data-ia="rot-r" title="Rotate 90° right">↻</button>
            <button type="button" data-ia="flip" title="Flip horizontally">⇄ Flip</button>
            <button type="button" data-ia="opacity" title="Cycle opacity (100% / 70% / 40% for tracing)">${opPct}%</button>
            <button type="button" data-ia="lock" class="${rec.locked ? 'active' : ''}" title="${rec.locked ? 'Unlock image' : 'Lock image in place to draw over it'}">${rec.locked ? '🔒' : '🔓'}</button>
            <button type="button" data-ia="dup" title="Duplicate image">📋</button>
            <button type="button" data-ia="del" class="danger" title="Delete image">✕</button>
          </div>
          <img alt="Inserted homework image" draggable="false">
          <div class="hw-img-handle nw" data-ih="nw" title="Drag to resize (Shift for free resize)"></div>
          <div class="hw-img-handle ne" data-ih="ne" title="Drag to resize (Shift for free resize)"></div>
          <div class="hw-img-handle sw" data-ih="sw" title="Drag to resize (Shift for free resize)"></div>
          <div class="hw-img-handle se" data-ih="se" title="Drag to resize (Shift for free resize)"></div>
        `;
        const imgEl = box.querySelector('img');
        if(rec.isCircuitTemplate)imgEl.alt='Circuit diagram for '+(card.querySelector('.ece-sec-nb-title')?.textContent||pid);
        if (typeof rec.src === 'string' && /^data:image\/[\w.+-]+;base64,[\w+/=\s]+$/i.test(rec.src)) imgEl.src = rec.src;
        applyImgTransform(imgEl, rec);

        // Position toolbar below image if near top of canvas
        const bar = box.querySelector('.hw-img-bar');
        const annotate=bar.querySelector('[data-annotate]');
        annotate.disabled=!!(rec.rot||rec.locked);
        annotate.onclick=e=>{
          e.stopPropagation();deselectImages();setTool('select');picked={image:rec};
          buttons.remove.disabled=false;render();canvas.focus({preventScroll:true});
        };
        if(rec.y < 46){ bar.style.top = 'auto'; bar.style.bottom = '-40px'; }

        // Select & Move image
        box.addEventListener('pointerdown', e => {
          if(tool !== 'type') return;
          if(e.target.closest('.hw-img-bar') || e.target.closest('.hw-img-handle')) return;
          e.stopPropagation();
          e.preventDefault();
          hideTableUI();
          selectImage(rec.id);
          if(rec.locked) return;
          const startX = e.clientX, startY = e.clientY;
          const origX = rec.x, origY = rec.y;
          const maxX = Math.max(0, stage.clientWidth - rec.w);
          const onMove = ev => {
            rec.x = Math.max(0, Math.min(maxX, Math.round(origX + (ev.clientX - startX))));
            rec.y = Math.max(0, Math.round(origY + (ev.clientY - startY)));
            box.style.left = rec.x + 'px';
            box.style.top = rec.y + 'px';
            bar.style.top = rec.y < 46 ? 'auto' : '-40px';
            bar.style.bottom = rec.y < 46 ? '-40px' : 'auto';
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            // Grow stage if image moved below bottom
            const needH = rec.y + rec.h + 36;
            if(needH > stage.clientHeight){
              stage.style.minHeight = needH + 'px';
              editor.style.minHeight = needH + 'px';
              resizeAndRender();
              persist();
            }
            saveImgStore();
          };
          listen(window,'pointermove', onMove);
          listen(window,'pointerup', onUp);
        });

        // 4-Corner Resize (aspect-locked by default, Shift = free)
        box.querySelectorAll('.hw-img-handle').forEach(h => {
          h.addEventListener('pointerdown', e => {
            if(rec.locked) return;
            e.stopPropagation();
            e.preventDefault();
            const dir = h.dataset.ih;
            const startX = e.clientX, startY = e.clientY;
            const origX = rec.x, origY = rec.y, origW = rec.w, origH = rec.h;
            const ratio = origW / Math.max(1, origH);
            const onMove = ev => {
              const dx = ev.clientX - startX, dy = ev.clientY - startY;
              let nw = origW, nh = origH, nx = origX, ny = origY;
              if(dir.includes('e')) nw = Math.max(60, origW + dx);
              if(dir.includes('w')){ nw = Math.max(60, origW - dx); nx = origX + (origW - nw); }
              if(ev.shiftKey){
                if(dir.includes('s')) nh = Math.max(45, origH + dy);
                if(dir.includes('n')){ nh = Math.max(45, origH - dy); ny = origY + (origH - nh); }
              } else {
                nh = Math.max(45, Math.round(nw / ratio));
                if(dir.includes('n')) ny = origY + (origH - nh);
              }
              rec.x = Math.max(0, Math.round(nx));
              rec.y = Math.max(0, Math.round(ny));
              rec.w = Math.round(Math.min(stage.clientWidth - rec.x, nw));
              rec.h = Math.round(nh);
              box.style.left = rec.x + 'px';
              box.style.top = rec.y + 'px';
              box.style.width = rec.w + 'px';
              box.style.height = rec.h + 'px';
            };
            const onUp = () => {
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
              const needH = rec.y + rec.h + 36;
              if(needH > stage.clientHeight){
                stage.style.minHeight = needH + 'px';
                editor.style.minHeight = needH + 'px';
                resizeAndRender();
                persist();
              }
              saveImgStore();
            };
            listen(window,'pointermove', onMove);
            listen(window,'pointerup', onUp);
          });
        });

        // Floating Image Toolbar actions
        bar.querySelectorAll('[data-ia]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            const act = btn.dataset.ia;
            if(act === 'rot-l'){ rec.rot = ((rec.rot || 0) - 90) % 360; applyImgTransform(imgEl, rec); saveImgStore(); }
            else if(act === 'rot-r'){ rec.rot = ((rec.rot || 0) + 90) % 360; applyImgTransform(imgEl, rec); saveImgStore(); }
            else if(act === 'flip'){ rec.flipX = !rec.flipX; applyImgTransform(imgEl, rec); saveImgStore(); }
            else if(act === 'opacity'){
              const cycle = [1, 0.7, 0.4];
              const idx = cycle.findIndex(v => Math.abs(v - (rec.opacity != null ? rec.opacity : 1)) < 0.05);
              rec.opacity = cycle[(idx + 1) % cycle.length];
              applyImgTransform(imgEl, rec);
              btn.textContent = Math.round(rec.opacity * 100) + '%';
              saveImgStore();
            }
            else if(act === 'lock'){
              rec.locked = !rec.locked;
              saveImgStore();
              renderImages();
            }
            else if(act === 'dup'){
              const copy = Object.assign({}, rec, {
                id: 'img_' + Date.now() + '_' + Math.floor(Math.random() * 999),
                x: Math.min(Math.max(0, stage.clientWidth - rec.w), rec.x + 24),
                y: rec.y + 24,
                locked: false
              });
              imgItems.push(copy);
              selectedImgId = copy.id;
              saveImgStore();
              renderImages();
            }
            else if(act === 'del'){
              imgItems = imgItems.filter(it => it.id !== rec.id);
              selectedImgId = null;
              saveImgStore();
              renderImages();
            }
          });
        });

        imgLayer.appendChild(box);
      });
    }

    function insertImageFile(file){
      if(!file || !file.type || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const tmpImg = new Image();
        tmpImg.onload = () => {
          // Downscale very large images to max 1200px wide for fast rendering & localStorage fit
          let natW = tmpImg.naturalWidth || 400;
          let natH = tmpImg.naturalHeight || 300;
          let dataUrl = reader.result;
          if(natW > 1200){
            const scale = 1200 / natW;
            const c = document.createElement('canvas');
            c.width = Math.round(natW * scale);
            c.height = Math.round(natH * scale);
            c.getContext('2d').drawImage(tmpImg, 0, 0, c.width, c.height);
            dataUrl = c.toDataURL('image/png');
            natW = c.width; natH = c.height;
          }
          const maxDispW = Math.min(460, Math.max(220, stage.clientWidth - 60));
          const dispW = Math.min(natW, maxDispW);
          const dispH = Math.round(dispW * (natH / Math.max(1, natW)));
          const offset = (imgItems.length % 5) * 20;
          const rec = {
            id: 'img_' + Date.now() + '_' + Math.floor(Math.random() * 999),
            src: dataUrl,
            x: 28 + offset,
            y: 48 + offset,
            w: Math.round(dispW),
            h: Math.round(dispH),
            rot: 0,
            flipX: false,
            opacity: 1,
            locked: false
          };
          imgItems.push(rec);
          selectedImgId = rec.id;
          const needH = rec.y + rec.h + 44;
          if(needH > stage.clientHeight){
            stage.style.minHeight = needH + 'px';
            editor.style.minHeight = needH + 'px';
            resizeAndRender();
            persist();
          }
          if(tool !== 'type') setTool('type');
          saveImgStore();
          renderImages();
        };
        tmpImg.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    // Wire 🖼️ Image button
    const imgBtn = drawBar.querySelector('[data-insert-img]');
    const imgInput = drawBar.querySelector('[data-img-input]');
    if(imgBtn && imgInput){
      imgBtn.addEventListener('click', () => imgInput.click());
      imgInput.addEventListener('change', () => {
        if(imgInput.files && imgInput.files[0]) insertImageFile(imgInput.files[0]);
        imgInput.value = '';
      });
    }

    // Wire 📐 Circuit template (auto-seed unlocked & draggable on first open + re-insert button)
    function getProblemCircuitSpec(){return null;}
    function insertProblemCircuit(isAutoSeed){
      const spec = getProblemCircuitSpec();
      if(!spec) return;
      const targetW = Math.min(662, Math.max(220, (stage.clientWidth || 760) - 48));
      const targetH = Math.round(targetW * spec.vh / spec.vw);
      const inkBottom = strokes.reduce((mx, stroke) => Math.max(mx, ...(stroke.pts || []).map(pt => pt.y + (stroke.size || 3) * 3)), 0);
      const textBottom = editor.textContent.trim() || editor.querySelector('table,[data-latex],math-field') ? editor.scrollHeight : 0;
      const yOff = Math.max(156, inkBottom + 32, textBottom + 32, ...imgItems.map(it => it.y + it.h + 24));
      const rec = {
        id: 'cir_' + pid + '_' + Date.now(),
        src: spec.src,
        x: 20, y: yOff, w: targetW, h: targetH,
        rot: 0, flipX: false, opacity: 1,
        locked: false,
        circuitRevision: spec.revision || "module-ee32",
        isCircuitTemplate: !!isAutoSeed,
        unlockedMigrated: true
      };
      imgItems.push(rec);
      if(!isAutoSeed) selectedImgId = rec.id;
      saveImgStore();
      renderImages();
      if(!isAutoSeed){
        document.dispatchEvent(new Event('hw-progress-update'));
      }
    }
    function refreshAssignmentCircuitImages(){
      const spec = getProblemCircuitSpec();
      if(!spec) return;
      let changed = false;
      imgItems.forEach(rec => {
        const supplied = rec.isCircuitTemplate || String(rec.id || '').startsWith('cir_' + pid + '_');
        const revision = spec.revision || 'module-ee32';
        if(supplied && rec.circuitRevision !== revision){
          rec.src = spec.src;
          rec.h = Math.round(rec.w * spec.vh / spec.vw);
          rec.circuitRevision = revision;
          changed = true;
        }
      });
      if(changed){ saveImgStore(); renderImages(); }
    }
    refreshAssignmentCircuitImages();
    const diagramSeedKey = 'electronic_circuits_hw1_diagram_seed_' + pid;
    let diagramWasSeeded = false;
    try { diagramWasSeeded = localStorage.getItem(diagramSeedKey) === '1'; } catch(_){}
    if(!diagramWasSeeded && getProblemCircuitSpec()){
      if(!imgItems.some(it => it.isCircuitTemplate || String(it.id || '').startsWith('cir_' + pid + '_'))) insertProblemCircuit(true);
      try { localStorage.setItem(diagramSeedKey, '1'); } catch(_){}
    }
    const circuitBtn = drawBar.querySelector('[data-insert-circuit]');
    if(circuitBtn){
      if(!getProblemCircuitSpec()) circuitBtn.style.display = 'none';
      else circuitBtn.addEventListener('click', () => insertProblemCircuit(false));
    }

    // Paste image (Ctrl+V) directly onto the problem page
    stage.addEventListener('paste', e => {
      const items = e.clipboardData && e.clipboardData.items;
      if(!items) return;
      for(const it of items){
        if(it.type && it.type.startsWith('image/')){
          e.preventDefault();
          insertImageFile(it.getAsFile());
          return;
        }
      }
    });

    // Drag & Drop image file onto canvas
    stage.addEventListener('dragover', e => {
      if(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')){
        e.preventDefault();
        stage.classList.add('drag-over');
      }
    });
    stage.addEventListener('dragleave', () => stage.classList.remove('drag-over'));
    stage.addEventListener('drop', e => {
      stage.classList.remove('drag-over');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if(file && file.type && file.type.startsWith('image/')){
        e.preventDefault();
        insertImageFile(file);
      }
    });

    // Deselect images when clicking editor or switching to draw tool
    editor.addEventListener('mousedown', () => deselectImages());
    drawBar.addEventListener('click', () => { if(tool !== 'type') deselectImages(); });

    // Delete / Backspace removes selected image
    listen(document,'keydown', e => {
      if(!selectedImgId) return;
      if(e.key !== 'Delete' && e.key !== 'Backspace') return;
      const activeEl = document.activeElement;
      if(activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)) return;
      e.preventDefault();
      imgItems = imgItems.filter(it => it.id !== selectedImgId);
      selectedImgId = null;
      saveImgStore();
      renderImages();
    });

    renderImages();
    function pageData() {
      const width = Math.max(1,stage.clientWidth || inkStore[pid]?.width || document.querySelector('.prob-panel.active .hw-page-stage')?.clientWidth || 760);
      const height = stage.clientHeight || parseInt(stage.style.minHeight,10) || DEFAULT_STAGE_H;
      let inkPng = '';
      if (strokes.length) {
        const copy = document.createElement('canvas');
        let right = width, bottom = height;
        for (const stroke of strokes) for (const point of stroke.pts || []) {
          right = Math.max(right, point.x + stroke.size * 3);
          bottom = Math.max(bottom, point.y + stroke.size * 3);
        }
        copy.width = Math.ceil(right); copy.height = Math.ceil(bottom);
        const original = ctx;
        try { ctx = copy.getContext('2d'); strokes.forEach(drawOne); inkPng = copy.toDataURL(); }
        finally { ctx = original; }
      }
      return {diagramRevision:'module-ee32',width,height,bg:(stage.dataset.bg || 'grid'),strokes,images:imgItems,tables:tblGeoStore[pid] || [],inkPng};
    }
    function restorePage(data) {
      strokes = Array.isArray(data.strokes) ? data.strokes : [];
      resetSelection();
      imgItems = (Array.isArray(data.images) ? data.images : []).filter(r=>r && typeof r.src === 'string' && /^data:image\/[\w.+-]+;base64,[\w+/=\s]+$/i.test(r.src));
      refreshAssignmentCircuitImages();
      if(!data.diagramRevision && !imgItems.some(it => it.isCircuitTemplate || String(it.id || '').startsWith('cir_' + pid + '_'))) insertProblemCircuit(true);
      stage.dataset.bg = bgOrder.includes(data.bg) ? data.bg : 'grid';
      syncBackgroundControls();
      stage.style.minHeight = editor.style.minHeight = (Number(data.height) || DEFAULT_STAGE_H)+'px';
      tblGeoStore[pid] = Array.isArray(data.tables) ? data.tables : [];
      restoreTableGeometries(); saveTableGeometries(); saveImgStore(); persist(); renderImages(); resizeAndRender();
      if(historyReady)startHistory();
    }
    canvasInstances.set(pid, {pageData,restorePage,hasWork:()=>!!(strokes.length || imgItems.some(it => !it.isCircuitTemplate) || editor.textContent.trim() || editor.querySelector('table,[data-latex],math-field')), resizeAndRender: () => { resizeAndRender(); if(activeTable) positionTableUI(); } });

    // One chronological history per problem. Save only changed layers and share image data URLs.
    const past=[],future=[];
    let latest=null,replaying=false,queued=false,lastTyping=0,textDirty=true,inkDirty=true;
    const historyBar=document.createElement('div');
    historyBar.className='ee-history';
    function historyButton(redo){
      const b=document.createElement('button');
      b.type='button';b.className='hw-dr-btn';b.disabled=true;
      b.title=redo?'Redo (Ctrl+Y or Ctrl+Shift+Z)':'Undo (Ctrl+Z)';
      b.dataset.history=redo?'redo':'undo';b.setAttribute('aria-label',redo?'Redo':'Undo');
      b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 6 6v3"/></svg>';
      if(redo)b.firstChild.style.transform='scaleX(-1)';
      b.onmousedown=e=>e.preventDefault();
      b.onclick=()=>travel(redo);historyBar.append(b);return b;
    }
    const back=historyButton(false),forward=historyButton(true);
    const oldBack=drawBar.querySelector('[data-undo]'),oldForward=drawBar.querySelector('[data-redo]');
    function refreshActions(){
      back.disabled=!past.length;forward.disabled=!future.length;
      oldBack.disabled=back.disabled;oldForward.disabled=forward.disabled;
    }
    function readPage(){
      const html=textDirty||!latest?global.ElectronicCircuitsEquationInput.getHTML(editor):latest.html;
      const ink=inkDirty||!latest?JSON.stringify(strokes):latest.ink;
      const images=imgItems.map(im=>({...im}));
      const geometry=JSON.stringify(images.map(({src,...layout})=>layout));
      const tables=JSON.stringify(tblGeoStore[pid]||[]);
      const bg=stage.dataset.bg,height=stage.style.minHeight;
      textDirty=inkDirty=false;
      if(latest&&latest.html===html&&latest.ink===ink&&latest.geometry===geometry&&latest.tables===tables&&latest.bg===bg&&latest.height===height&&images.every((im,i)=>im.src===latest.images[i]?.src))return latest;
      return {html,ink,images,geometry,tables,bg,height};
    }
    function record(typing=false){
      if(replaying||!latest)return;
      const next=readPage();
      if(next===latest)return;
      const now=performance.now();
      if(!typing||!lastTyping||now-lastTyping>850||future.length)past.push(latest);
      if(past.length>60)past.shift();
      lastTyping=typing?now:0;
      latest=next;future.length=0;refreshActions();
      document.dispatchEvent(new Event('hw-progress-update'));
    }
    function recordSoon(layer){
      if(!historyReady||!latest||replaying)return;
      if(layer==='ink')inkDirty=true;
      if(layer==='text')textDirty=true;
      if(queued)return;
      queued=true;queueMicrotask(()=>{queued=false;record()});
    }
    function startHistory(){
      textDirty=inkDirty=true;latest=readPage();
      past.length=future.length=lastTyping=0;
      refreshActions();
    }
    function travel(redo){
      if(drawing||gesture||replaying)return;
      record();
      const src=redo?future:past,dst=redo?past:future;
      if(!src.length)return;
      const next=src.pop(),prev=latest;
      dst.push(prev);lastTyping=0;replaying=true;
      try{
        resetSelection();deselectImages();hideTableUI();closeCompactMenus();
        hoverFrame.hidden=true;
        const hadCaret=document.activeElement===editor;
        if(next.html!==prev.html){
          editingLabel=null;
          try{window.MathJax?.typesetClear?.([editor])}catch{}
          editor.innerHTML=next.html;
          editor.dispatchEvent(new Event('input',{bubbles:true}));
          if(hadCaret){
            const last=editor.lastChild;
            const target=last?.isContentEditable?last:editor;
            const range=document.createRange();range.selectNodeContents(target);range.collapse(false);
            const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
          }
        }
        strokes=JSON.parse(next.ink);imgItems=next.images.map(im=>({...im}));
        stage.dataset.bg=next.bg;syncBackgroundControls();
        tblGeoStore[pid]=JSON.parse(next.tables);restoreTableGeometries();saveTableGeometries();
        stage.style.minHeight=editor.style.minHeight=next.height;
        renderImages();saveImgStore();persist();
        latest=next;textDirty=inkDirty=false;document.dispatchEvent(new Event('hw-progress-update'));
      }finally{replaying=false;refreshActions()}
    }
    listen(document,'keydown',e=>{
      if(!card.isConnected||!card.contains(document.activeElement)||!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing||document.querySelector('dialog[open]'))return;
      if(e.target.closest('input,textarea,select,math-field,.ece-nb-eq-inline')||(!wrap.contains(e.target)&&e.target!==document.body))return;
      const key=e.key.toLowerCase();if(key!=='z'&&key!=='y')return;
      e.preventDefault();e.stopImmediatePropagation();travel(key==='y'||e.shiftKey);
    },true);
    editor.addEventListener('input',e=>{
      if(replaying)return;
      textDirty=true;
      if(e.inputType)record(['insertText','deleteContentBackward','deleteContentForward'].includes(e.inputType));
      else recordSoon('text');
    },true);
    wrap.addEventListener('pointerdown',()=>{lastTyping=0},true);
    for(const b of [oldBack,oldForward]){
      b.hidden=true;
      b.addEventListener('click',e=>{e.stopImmediatePropagation();travel(b===oldForward)},true);
    }
    // Keep modes in fixed positions and expose only the relevant secondary controls.
    compact.classList.add('ee-primary');
    bar.classList.add('ee-context');
    compact.prepend(historyBar,buttons.select);
    quickPen.remove();
    drawBar.insertBefore(buttons.pen,drawMenu.trigger);
    buttons.pen.append('Pen');
    buttons.pen.title='Draw freehand';
    drawBar.insertBefore(buttons.lasso,drawMenu.trigger);
    drawBar.insertBefore(buttons.cut,drawMenu.trigger);
    bar.prepend(ribbon);
    bar.append(gridToggle,zoomGroup,badge);
    typeBtn.textContent='Text';
    typeBtn.title='Type text or equations';
    formatMenu.trigger.title='Format text';
    equationBtn.textContent='Equation';
    convertBtn.textContent='Convert';
    editor.dataset.placeholder='Type your answer here. Use Convert or Ctrl+Shift+Enter to format equations.';
    convertBtn.title='Convert equations (Ctrl+Shift+Enter)';
    compact.setAttribute('role','group');compact.setAttribute('aria-label','Page tools');
    for(const b of [buttons.pen,buttons.lasso,buttons.cut,buttons.select])b.classList.add('hw-dr-btn');
    const swatchRow=document.createElement('div');
    swatchRow.className='ee-colors';bar.insertBefore(swatchRow,swatches[0]);swatchRow.append(...swatches,picker);
    const arrangeMenu=installArrange();

    const notice=document.createElement('div');
    notice.className='ee-screen-message';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
    notice.id=pid+'-selection-status';wrap.append(notice);
    canvas.setAttribute('aria-label','Select objects. Use Tab or Shift plus Tab to browse objects, arrows to move, Delete to remove, and Escape to return to Select.');
    canvas.setAttribute('aria-describedby',notice.id);
    function browseItems(){
      return unitsFor(pageObjects().map(entry=>entry.o)).sort((a,b)=>{
        const x=collectionBounds(a),y=collectionBounds(b);
        return x.y-y.y||x.x-y.x;
      });
    }
    function focusItem(units,i){
      const items=units[i];
      chooseItems(items);render();
      const first=items[0];
      const label=items.length>1?'Group of '+items.length:first.image?'Image':first.ink?
        (first.ink.name||first.ink.tool):'Text '+(first.el||first.flow[0]).textContent.slice(0,60);
      notice.textContent=label+', object '+(i+1)+' of '+units.length+(immovable()?', position locked':'');
      const r=objectRect(picked);
      if(r.x*zoom<stageViewport.scrollLeft||(r.r*zoom)>stageViewport.scrollLeft+stageViewport.clientWidth)
        stageViewport.scrollLeft=Math.max(0,r.x*zoom-12);
      if(stageViewport.scrollHeight>stageViewport.clientHeight)stageViewport.scrollTop=Math.max(0,r.y*zoom-12);
    }
    buttons.select.addEventListener('click',event=>{
      if(event.detail!==0)return;
      const units=browseItems();if(!units.length){notice.textContent='No selectable objects.';return}
      canvas.focus({preventScroll:true});focusItem(units,0);
    });
    canvas.addEventListener('keydown',event=>{
      if(tool!=='select'||gesture||event.defaultPrevented)return;
      if(event.key==='Escape'){buttons.select.focus();return}
      if(event.key==='Tab'&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
        const units=browseItems(),head=selectionItems()[0];
        const i=head?units.findIndex(unit=>unit.some(o=>itemKey(o)===itemKey(head))):-1;
        const next=i+(event.shiftKey?-1:1);
        if(next<0||next>=units.length)return;
        event.preventDefault();focusItem(units,next);
      }
      if(event.key==='F10'&&event.shiftKey&&picked){
        event.preventDefault();arrangeMenu.trigger.click();
        arrangeMenu.items.querySelector('button:not(:disabled)')?.focus();
      }
    });
    bar.insertBefore(wireButton,gallery.trigger);bar.insertBefore(elbow,palette.nextSibling);bar.insertBefore(cancelWire,elbow.nextSibling);bar.insertBefore(panButton,zoomGroup);
    function arrangeTools(){
      const typing=tool==='type',selecting=tool==='select'||tool==='lasso';
      const pen=['pencil','pen','highlighter'].includes(tool);
      const drawing=!typing&&!selecting&&!['symbol','wire','pan'].includes(tool);
      const wiring=tool==='wire',panning=tool==='pan';
      elbow.classList.toggle('ee-suppressed',!wiring);
      cancelWire.classList.toggle('ee-suppressed',!wiring);
      panButton.classList.toggle('ee-suppressed',typing);
      swatchRow.classList.toggle('ee-suppressed',panning);
      arrangeMenu.trigger.classList.toggle('ee-suppressed',tool!=='select');
      for(const [el,show] of [[ribbon,typing],[width,drawing],[buttons.ruler,drawing],[buttons.palm,!typing&&!panning&&!selecting],
        [buttons.snap,!panning&&tool!=='cut'&&tool!=='eraser'],[buttons.label,typing||selecting],[palette,true],
        [zoomGroup,!typing],[buttons.remove,selecting],[gridToggle,!typing&&!selecting&&!wiring]]){
        el.classList.toggle('ee-suppressed',!show);
      }
      bar.dataset.context=typing?'text':selecting?'select':pen?'pen':'drawing';
      typeBtn.setAttribute('aria-pressed',String(typing));
      bar.setAttribute('aria-label',typing?'Text and equations':selecting?'Object selection':'Drawing settings');
    }
    arrangeTools();
    historyReady=true;
    editor.recordTextChange=()=>recordSoon('text');
    startHistory();
  }
  attachUnifiedCanvas(card);
  const api=canvasInstances.values().next().value;
  if(!api)throw Error('HW2 canvas failed to mount');
  if(options.page)api.restorePage(options.page);
  ready=true;
  api.destroy=()=>{disposed=true;removers.forEach(f=>f());observers.forEach(o=>o.disconnect());instances.delete(editor);delete editor._hw2Canvas;};
  editor._hw2Canvas=api;instances.set(editor,api);
  listen(document,'keydown',e=>{if(e.key==='Escape'&&card.classList.contains('canvas-expanded')){card.classList.remove('canvas-expanded');expandButton.textContent='⤢ Expand';api.resizeAndRender();}});
  return api;
 }
 // Dispose document listeners when a walkthrough changes tabs and removes its editor.
 new MutationObserver(()=>{for(const [el,api] of instances)if(!el.isConnected)api.destroy();}).observe(document.documentElement,{childList:true,subtree:true});
function installStyles(){if(document.getElementById("module-hw2-canvas-css"))return;const s=document.createElement("style");s.id="module-hw2-canvas-css";s.textContent=".hw-draw-ribbon{\n  display:flex;align-items:center;gap:4px;flex-wrap:wrap;\n  padding:6px 10px;background:var(--surface-2);\n  border-bottom:1px solid var(--line);\n}\n.hw-dr-sep{width:1px;height:22px;background:var(--line);margin:0 3px;flex-shrink:0}\n.hw-dr-btn{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  padding:5px 8px;border-radius:8px;font-size:11.5px;font-weight:700;\n  cursor:pointer;display:inline-flex;align-items:center;gap:5px;\n  transition:background .12s,border-color .12s,transform .08s;\n  white-space:nowrap;\n}\n.hw-dr-btn:hover{background:var(--surface);border-color:var(--line)}\n.hw-dr-btn.active{\n  background:var(--surface);border-color:var(--accent);color:var(--accent);\n  box-shadow:0 1px 5px rgba(8,121,92,.16);\n}\n.hw-dr-dot{\n  width:13px;height:13px;border-radius:50%;display:inline-block;\n  border:1.5px solid rgba(0,0,0,.22);flex-shrink:0;\n}\n.hw-dr-size{\n  display:inline-flex;align-items:center;gap:2px;\n  background:var(--surface);border:1px solid var(--line);border-radius:7px;padding:2px;\n}\n.hw-dr-szbtn{\n  border:0;background:transparent;color:var(--muted);font-size:10.5px;font-weight:800;\n  padding:3px 6px;border-radius:5px;cursor:pointer;\n}\n.hw-dr-szbtn.active{background:var(--accent);color:#fff}\n[data-theme=\"dark\"] .hw-dr-szbtn.active{color:#06231b}\n.hw-dr-right{margin-left:auto;display:flex;align-items:center;gap:4px;flex-wrap:wrap}\n\n/* Shape & Line Popover Menus on Draw Ribbon */\n.hw-dr-wrap{position:relative;display:inline-flex;align-items:center}\n.hw-dr-caret{font-size:9px;opacity:.65;margin-left:1px}\n.hw-dr-pop{\n  position:absolute;left:0;top:calc(100% + 5px);z-index:40;\n  min-width:196px;padding:8px;border-radius:11px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 10px 28px rgba(16,45,64,.18);\n  display:none;flex-direction:column;gap:4px;\n}\n.hw-dr-pop.open{display:flex}\n.hw-dr-pop[data-pop=\"pen\"]{left:calc(100% + 6px);top:-4px;z-index:60}\n.hw-dr-pop-title{\n  font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;\n  color:var(--muted);padding:2px 6px 4px;\n}\n.hw-dr-pop-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}\n.hw-dr-opt{\n  border:1px solid var(--line);background:var(--paper);color:var(--ink);\n  padding:6px 8px;border-radius:7px;font-size:11.5px;font-weight:700;\n  cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;\n  white-space:nowrap;transition:border-color .12s,background .12s;\n}\n.hw-dr-opt:hover{border-color:var(--accent);background:var(--surface)}\n.hw-dr-opt.active{\n  border-color:var(--accent);background:var(--tint);color:var(--accent);\n}\n.hw-dr-colors{\n  display:flex;align-items:center;gap:6px;padding:6px 4px 2px;\n  margin-top:4px;border-top:1px solid var(--line);\n}\n.hw-dr-swatch{\n  width:18px;height:18px;border-radius:50%;border:2px solid transparent;\n  cursor:pointer;padding:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);\n}\n.hw-dr-swatch.active{border-color:var(--ink);transform:scale(1.12)}\n.hw-dr-pop-hint{font-size:10px;color:var(--muted);padding:2px 4px 0}\n\n/* Unified Stage: Rich Text + LaTeX + Transparent Ink Canvas on ONE Page */\n.hw-page-stage{\n  position:relative;min-height:280px;background:var(--surface);\n  overflow:hidden;\n}\n.hw-page-stage[data-bg=\"grid\"]{\n  background-image:\n    linear-gradient(to right,color-mix(in srgb,var(--line) 55%,transparent) 1px,transparent 1px),\n    linear-gradient(to bottom,color-mix(in srgb,var(--line) 55%,transparent) 1px,transparent 1px);\n  background-size:24px 24px;\n}\n.hw-page-stage[data-bg=\"ruled\"]{\n  background-image:linear-gradient(to bottom,transparent 27px,color-mix(in srgb,var(--line) 68%,transparent) 28px);\n  background-size:100% 28px;\n}\n.hw-page-stage .ece-nb-editor{\n  min-height:280px!important;background:transparent!important;\n  position:relative;z-index:1;padding:16px 18px 34px!important;\n  resize:none!important;\n}\n/* Bottom & Bottom-Right Drag-to-Resize Handle + Live Canvas Size Badge */\n.hw-stage-resizer{\n  position:relative;z-index:6;height:14px;\n  background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--surface-2) 85%,transparent));\n  border-top:1px dashed var(--line);\n  cursor:ns-resize;display:flex;align-items:center;justify-content:center;\n  user-select:none;touch-action:none;\n}\n.hw-stage-resizer:hover,.hw-stage-resizer.dragging{\n  background:color-mix(in srgb,var(--tint) 75%,var(--surface));\n  border-top-color:var(--accent);\n}\n.hw-stage-grip-pill{\n  width:46px;height:4px;border-radius:99px;background:var(--line);\n  transition:background .12s,width .12s;\n}\n.hw-stage-resizer:hover .hw-stage-grip-pill,.hw-stage-resizer.dragging .hw-stage-grip-pill{\n  background:var(--accent);width:64px;\n}\n.hw-stage-size-badge{\n  position:absolute;right:26px;top:50%;transform:translateY(-50%);\n  font-family:var(--mono);font-size:10px;font-weight:700;color:var(--muted);\n  pointer-events:none;\n}\n.hw-stage-corner{\n  position:absolute;right:3px;bottom:1px;width:18px;height:14px;\n  cursor:nwse-resize;display:grid;place-items:center;color:var(--muted);\n  font-size:11px;line-height:1;\n}\n.hw-stage-resizer:hover .hw-stage-corner,.hw-stage-resizer.dragging .hw-stage-corner{\n  color:var(--accent);\n}\n.hw-ink-layer{\n  position:absolute;inset:0;width:100%;height:100%;\n  z-index:2;pointer-events:none;touch-action:none;\n}\n.hw-page-stage.is-drawing .hw-ink-layer{\n  pointer-events:auto;cursor:none;\n}\n.hw-page-stage.is-drawing .ece-nb-editor{\n  user-select:none;-webkit-user-select:none;\n}\n.hw-dot-cursor{\n  position:absolute;left:0;top:0;z-index:5;pointer-events:none;\n  border-radius:50%;transform:translate(-50%,-50%);\n  display:none;box-sizing:border-box;\n}\n.hw-page-stage.is-drawing .hw-dot-cursor.visible{display:block}\n.hw-mode-pill{\n  font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;\n  background:var(--tint);color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));\n}\n\n/* Microsoft Word-Style Table Controls (Move, Resize, Col/Row Drag, Quick +Row/+Col) */\n.hw-page-stage .ece-nb-editor table{\n  table-layout:fixed;\n  border-collapse:collapse;\n  position:relative;\n  max-width:calc(100% - 26px);\n}\n.hw-page-stage .ece-nb-editor table.hw-tbl-selected{\n  outline:2px solid var(--accent);\n  outline-offset:1px;\n}\n.hw-tbl-overlay{\n  position:absolute;inset:0;z-index:4;pointer-events:none;\n}\n.hw-tbl-bar{\n  position:absolute;display:none;align-items:center;gap:3px;flex-wrap:wrap;\n  padding:4px 6px;border-radius:9px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 6px 18px rgba(16,45,64,.16);\n  pointer-events:auto;z-index:7;\n}\n.hw-tbl-bar.visible{display:flex}\n.hw-tbl-bar button{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  font-size:11px;font-weight:700;padding:3px 7px;border-radius:6px;\n  cursor:pointer;white-space:nowrap;\n}\n.hw-tbl-bar button:hover{background:var(--surface-2);border-color:var(--line);color:var(--accent)}\n.hw-tbl-bar button.danger:hover{color:#c81e1e;background:#fee2e2;border-color:#fca5a5}\n.hw-tbl-sep{width:1px;height:16px;background:var(--line);margin:0 2px}\n\n.hw-tbl-move{\n  position:absolute;display:none;width:22px;height:22px;border-radius:6px;\n  background:var(--accent);color:#fff;font-size:13px;line-height:22px;text-align:center;\n  cursor:move;pointer-events:auto;z-index:8;user-select:none;\n  box-shadow:0 2px 6px rgba(16,45,64,.25);\n}\n.hw-tbl-move.visible{display:block}\n\n.hw-tbl-resize{\n  position:absolute;display:none;width:14px;height:14px;border-radius:3px;\n  background:var(--surface);border:2.5px solid var(--accent);\n  cursor:nwse-resize;pointer-events:auto;z-index:8;\n  box-shadow:0 2px 6px rgba(16,45,64,.22);\n}\n.hw-tbl-resize.visible{display:block}\n\n.hw-tbl-add-col,.hw-tbl-add-row{\n  position:absolute;display:none;place-items:center;\n  width:22px;height:22px;border-radius:50%;border:1.5px solid var(--accent);\n  background:var(--surface);color:var(--accent);font-size:15px;font-weight:800;line-height:1;\n  cursor:pointer;pointer-events:auto;z-index:8;\n  box-shadow:0 2px 6px rgba(16,45,64,.16);\n  transition:background .12s,color .12s,transform .12s;\n}\n.hw-tbl-add-col:hover,.hw-tbl-add-row:hover{background:var(--accent);color:#fff;transform:scale(1.1)}\n.hw-tbl-add-col.visible,.hw-tbl-add-row.visible{display:grid}\n\n.hw-tbl-col-grip{\n  position:absolute;width:8px;cursor:col-resize;pointer-events:auto;z-index:6;\n}\n.hw-tbl-col-grip:hover::after,.hw-tbl-col-grip.dragging::after{\n  content:\"\";position:absolute;left:3px;top:0;bottom:0;width:2px;background:var(--accent);\n}\n.hw-tbl-row-grip{\n  position:absolute;height:8px;cursor:row-resize;pointer-events:auto;z-index:6;\n}\n.hw-tbl-row-grip:hover::after,.hw-tbl-row-grip.dragging::after{\n  content:\"\";position:absolute;top:3px;left:0;right:0;height:2px;background:var(--accent);\n}\n\n/* Interactive Image Layer (Insert, Paste, Drag-Drop, Move, Resize, Rotate, Flip, Opacity, Lock) */\n.hw-img-layer{\n  position:absolute;inset:0;z-index:1;pointer-events:none;\n}\n.hw-img-item{\n  position:absolute;pointer-events:auto;cursor:grab;user-select:none;\n  border:2px solid transparent;border-radius:6px;\n  transition:border-color .12s,box-shadow .12s;\n}\n.hw-img-item:hover{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}\n.hw-img-item.selected{\n  border-color:var(--accent);\n  box-shadow:0 6px 20px rgba(16,45,64,.16);\n  z-index:3;\n}\n.hw-img-item.locked{cursor:default}\n.hw-img-item.locked.selected{border-style:dashed;border-color:#d97706}\n.hw-img-item:active:not(.locked){cursor:grabbing}\n.hw-page-stage.is-drawing .hw-img-item{pointer-events:none}\n.hw-img-item img{\n  display:block;width:100%;height:100%;object-fit:fill;\n  border-radius:4px;pointer-events:none;\n}\n.hw-img-handle{\n  position:absolute;width:12px;height:12px;border-radius:3px;\n  background:var(--surface);border:2px solid var(--accent);\n  display:none;z-index:4;box-shadow:0 1px 4px rgba(0,0,0,.22);\n}\n.hw-img-item.selected:not(.locked) .hw-img-handle{display:block}\n.hw-img-handle.nw{left:-6px;top:-6px;cursor:nwse-resize}\n.hw-img-handle.ne{right:-6px;top:-6px;cursor:nesw-resize}\n.hw-img-handle.sw{left:-6px;bottom:-6px;cursor:nesw-resize}\n.hw-img-handle.se{right:-6px;bottom:-6px;cursor:nwse-resize}\n\n.hw-img-bar{\n  position:absolute;left:50%;top:-40px;transform:translateX(-50%);\n  display:none;align-items:center;gap:3px;padding:4px 6px;border-radius:9px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 6px 18px rgba(16,45,64,.18);white-space:nowrap;z-index:10;\n}\n.hw-img-item.selected .hw-img-bar{display:flex}\n.hw-img-bar button{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  font-size:11px;font-weight:700;padding:3px 6px;border-radius:6px;cursor:pointer;\n}\n.hw-img-bar button:hover{background:var(--surface-2);border-color:var(--line);color:var(--accent)}\n.hw-img-bar button.active{background:var(--tint);border-color:var(--accent);color:var(--accent)}\n.hw-img-bar button.danger:hover{color:#c81e1e;background:#fee2e2;border-color:#fca5a5}\n.hw-page-stage.drag-over{outline:2.5px dashed var(--accent);outline-offset:-4px;background:color-mix(in srgb,var(--tint) 45%,var(--surface))}\n\n\n\n.module-hw-canvas{--surface:var(--panel,#fff);--surface-2:var(--wash,#f3f7f6);--line:var(--rule,#ccd6d4);--accent:var(--trace,#08796b);--ink:#172b3c;--muted:#526774;--radius:8px;margin:8px 0;border:1px solid var(--line);border-radius:8px;background:var(--surface);min-width:0}\n/* Dark mode: light toolbar and menu text on the dark canvas surfaces. */\nbody.dark .module-hw-canvas,[data-theme=\"dark\"] .module-hw-canvas{--ink:#e3ece9;--muted:#9fb3ae}\n.module-canvas-tools>summary{cursor:pointer;font:600 13px system-ui;padding:8px;color:var(--accent)}\n.module-canvas-tools .ece-nb-ribbon{display:flex;flex-wrap:wrap;padding:4px}\n.module-hw-canvas .ece-nb-editor{box-sizing:border-box;white-space:pre-wrap;font:15px/1.5 system-ui;min-height:220px;padding:12px;color:var(--ink);background:transparent;margin:0;border:0;border-radius:0}\n.module-hw-canvas .ece-nb-editor table{border-collapse:collapse}.module-hw-canvas td,.module-hw-canvas th{border:1px solid #94a3b8;padding:6px;min-width:45px}\n.module-hw-canvas.canvas-expanded{position:fixed;inset:8px;z-index:10000;overflow:auto;margin:0}\n@media print{.module-canvas-tools,.hw-stage-resizer,.hw-tbl-overlay,.hw-img-bar,.hw-img-handle{display:none!important}.module-hw-canvas{break-inside:avoid}}\n@media print{.module-hw-canvas .practice-canvas{display:block!important}.practice-work:has(.module-hw-canvas) .practice-preview{display:none!important}}\n\n/* Compact toolbar shared with homework */\n.module-hw-canvas .ece-nb-editor [data-latex],\n.module-hw-canvas .ece-nb-editor [data-latex]:hover{\n  background:transparent!important;\n  border-color:transparent!important;\n  box-shadow:none!important;\n}\n.hw-compact-toolbar[hidden]{display:none!important}\n.hw-compact-toolbar{display:flex;align-items:center;gap:4px;padding:5px 8px;background:var(--surface-2,#edf2f4);border-bottom:1px solid var(--line,#cfd8d4);border-radius:10px 10px 0 0;overflow-x:auto;overflow-y:hidden;white-space:nowrap;flex:0 0 auto;scrollbar-width:thin;}\nbody.dark .hw-compact-toolbar{background:#162625;}\n.hw-compact-toolbar .ece-nb-ribbon,.hw-compact-toolbar .hw-draw-ribbon{display:flex;align-items:center;flex-wrap:nowrap;gap:4px;padding:0;background:transparent;border:0;flex:0 0 auto;}\n.hw-compact-toolbar .ece-nb-ribbon{padding-right:6px;border-right:1px solid var(--line,#cfd8d4);}\n.hw-compact-toolbar .ece-nb-rbtn,.hw-compact-toolbar .hw-dr-btn,.hw-compact-toolbar .hw-compact-trigger{min-height:28px;padding:4px 6px;white-space:nowrap;font-size:11.5px;box-sizing:border-box;}\n.hw-compact-toolbar .ece-nb-rright{margin-left:auto;flex:0 0 auto;}\n.hw-compact-toolbar [data-nb-expand]{white-space:nowrap;}\n.hw-compact-trigger{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:1px solid var(--line,#c8d5cf);border-radius:7px;background:var(--surface,#fff);color:var(--ink,#172524);font:600 11.5px var(--display,sans-serif);cursor:pointer;}\n.hw-compact-trigger:hover,.hw-compact-trigger[aria-expanded=true]{border-color:var(--accent,#0e6a5e);background:rgba(14,106,94,.09);}\n.hw-compact-trigger:focus-visible{outline:2px solid #159c89;outline-offset:1px;}\n.hw-compact-menu{position:fixed;inset:auto;margin:0;box-sizing:border-box;min-width:200px;max-width:calc(100vw - 16px);padding:9px;border:1px solid var(--line,#c8d5cf);border-radius:10px;background:var(--surface,#fff);color:var(--ink,#172524);box-shadow:0 8px 28px #142e4028;overflow:visible;z-index:10050;white-space:normal;}\n.hw-compact-menu[hidden]{display:none!important;}\n.hw-compact-menu:not([hidden]){display:flex;flex-direction:column;gap:6px;}\n.hw-compact-menu::backdrop{background:transparent;pointer-events:none;}\n.hw-compact-menu .ece-nb-rgroup,.hw-compact-menu .hw-dr-right{display:flex;flex-wrap:wrap;align-items:center;gap:5px;border:0;padding:0;margin:0;}\n.hw-compact-menu .hw-compact-menu-title{font:700 10px var(--display,sans-serif);letter-spacing:.045em;text-transform:uppercase;color:var(--muted,#64748b);padding:2px 2px 4px;border-bottom:1px solid var(--line,#d5dfda);}\n.hw-compact-menu .hw-compact-items{display:flex;align-items:center;flex-wrap:wrap;gap:5px;}\n.hw-compact-menu .hw-dr-pop{z-index:2;}\n.hw-compact-menu .hw-dr-btn{border-color:var(--line,#c8d5cf);}\n.hw-compact-menu .hw-dr-size{margin:2px 0;}\n.hw-compact-menu [data-nb-undo-convert]:disabled{opacity:.5;cursor:not-allowed;}\n.hw-compact-toolbar .hw-compact-trigger .hw-dr-caret{margin:0;}\n@media print{.hw-compact-toolbar,.hw-compact-menu{display:none!important;}}\n\n.hw-compact-toolbar .hw-dr-btn{border:1px solid var(--line);background:var(--surface);border-radius:6px}.hw-compact-toolbar .hw-dr-btn.primary{background:var(--accent);color:#fff;font-weight:700}.module-hw-canvas .hw-compact-toolbar{border-radius:8px 8px 0 0}\n\n/* Persistent selected-tool feedback, including compact shortcut buttons. */\n.hw-compact-toolbar .hw-dr-btn[aria-pressed=\"true\"],\n.hw-compact-toolbar .hw-compact-trigger[aria-pressed=\"true\"],\n.hw-compact-toolbar .hw-compact-trigger[aria-expanded=\"true\"],\n.hw-compact-menu .hw-dr-btn[aria-pressed=\"true\"]{\n background:#0e7166;color:#fff;border-color:#09564e;box-shadow:inset 0 0 0 1px #ffffff30;\n}\n.hw-compact-toolbar button:focus-visible,.hw-compact-menu button:focus-visible{outline:2px solid #238bce;outline-offset:2px;}\n"+ "\n@scope (.module-hw-canvas){\n.ee-tools small.ee-count{color:#fff;background:#155bb6;border-radius:5px;padding:3px 7px;bottom:-24px;opacity:1;font:600 12px system-ui;z-index:7}\n\n.ee-image-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;position:absolute;z-index:12;max-width:calc(100% - 8px);padding:5px 7px;box-sizing:border-box;background:var(--surface,#fff);color:var(--ink,#172b3c);border:1px solid #94b3d3;border-radius:9px;box-shadow:0 3px 12px #173e6524;font:500 12px system-ui}\n.ee-image-tools[hidden],.ee-image-tools [hidden]{display:none!important}\n.ee-image-tools label{display:flex;align-items:center;gap:2px;cursor:pointer}\n.ee-image-tools input{accent-color:#166a61}\n.ee-image-tools button,.ee-image-tools select{border:1px solid #bacddd;background:var(--surface,#fff);color:inherit;border-radius:5px;font:inherit;padding:5px 7px;cursor:pointer}\n.ee-image-tools [data-group]{background:#12695f;color:white;border-color:transparent}\n.ee-image-tools button:disabled{opacity:.5;cursor:default}\n.hw-page-stage .ece-nb-editor:has([data-ee-text]){z-index:auto}\n.hw-page-stage [data-ee-text]{z-index:2}\n.hw-page-stage.is-drawing [data-ee-text]{z-index:1;pointer-events:none}\n@media print{.ee-image-tools{display:none!important}}\n\n.ee-hover-frame{position:absolute;box-sizing:border-box;z-index:6;pointer-events:none;border:1px solid #397add;background:rgba(59,130,246,.055);border-radius:3px}\n.hw-page-stage.ee-over-object .ece-nb-editor,.hw-page-stage.ee-over-object .ece-nb-editor *{cursor:move!important}\n.ee-tools button.ee-current-color:after{outline:1.5px solid #5978a8;outline-offset:2px}\n@media print{.ee-hover-frame{display:none!important}}\n\n.hw-page-stage.ee-selecting .hw-dot-cursor{display:none!important}\n.hw-page-stage.ee-selecting .hw-ink-layer{z-index:5;outline:none}\n.ee-tools [data-ee=select]{font-weight:600}\n.ee-tools [data-ee=select] svg{fill:currentColor}\n.ee-tools{column-gap:1px}\n.ee-tools button{min-width:26px}\n.hw-compact-toolbar:has(+ .ee-tools){min-width:0}\n.ee-tools.ee-tools{gap:1px;padding-inline:4px}\n.ee-tools.ee-tools button{min-width:24px;padding-inline:3px}\n.ee-tools.ee-tools button[style*=\"--swatch\"]{min-width:18px;padding-inline:1px}\n.ee-tools.ee-tools input[type=range]{width:44px}\n.ee-tools.ee-tools .ee-zoom button{min-width:22px}\n\n.hw-compact-menu[aria-label=\"Text formatting\"]{width:340px}\n.hw-compact-menu[aria-label=\"Text formatting\"] .hw-compact-items{gap:9px}\n.hw-compact-menu[aria-label=\"Text formatting\"] .ece-nb-rgroup:first-child{display:grid;grid-template-columns:1.25fr 1fr;width:100%;gap:8px}\n.ee-font-control{display:grid;gap:3px;font:600 11px system-ui;color:var(--muted,#536675)}\n.ee-font-control select{min-width:0;width:100%;height:32px;padding:3px 6px;background:var(--surface,#fff);color:var(--ink,#172b3c);border:1px solid var(--line,#c1d3d1);border-radius:6px;font:400 13px system-ui}\n.ece-nb-editor font[size=\"1\"],.hw-submission-text font[size=\"1\"]{font-size:12px}.ece-nb-editor font[size=\"2\"],.hw-submission-text font[size=\"2\"]{font-size:14px}.ece-nb-editor font[size=\"3\"],.hw-submission-text font[size=\"3\"]{font-size:16px}.ece-nb-editor font[size=\"4\"],.hw-submission-text font[size=\"4\"]{font-size:18px}.ece-nb-editor font[size=\"5\"],.hw-submission-text font[size=\"5\"]{font-size:20px}.ece-nb-editor font[size=\"6\"],.hw-submission-text font[size=\"6\"]{font-size:24px}.ece-nb-editor font[size=\"7\"],.hw-submission-text font[size=\"7\"]{font-size:32px}\n.ee-tools{display:flex;flex-wrap:wrap;gap:2px;align-items:center;padding:5px 6px;background:var(--surface,#fff);border-block:1px solid var(--line,#ddd);font:500 12px system-ui;color:var(--text,#18304d)}\n.ee-tools button,.ee-tools select{display:inline-flex;align-items:center;justify-content:center;gap:4px;color:inherit;background:transparent;border:1px solid transparent;border-radius:6px;font:inherit;min-height:32px;min-width:30px;padding:4px 6px;cursor:pointer}\n.ee-tools button{padding-inline:4px}\n.ee-tools .ee-zoom{display:inline-flex;align-items:center;gap:1px}\n.ee-tools .ee-zoom button{min-width:26px}\n\n.hw-page-stage .ee-delete-ink{position:absolute;z-index:6;color:#fff;background:#ad2538;border:1px solid #8c1b2a;border-radius:6px;padding:5px 9px;font:600 12px system-ui;cursor:pointer;box-shadow:0 2px 5px #172b3c33}\n.hw-page-stage .ee-delete-ink:hover{background:#8c1b2a}\n.ee-tools button[data-ee=remove]:enabled{color:#ad2538;background:#fff0f2}\n@media print{.ee-delete-ink{display:none!important}}\n.ee-tools button[hidden],.ee-delete-ink[hidden]{display:none}\n.ee-tools button:hover,.ee-tools select{border-color:#97abc2}\n.ee-tools button[aria-pressed=true]{background:#2455b8;color:white}\n.ee-tools button:disabled{opacity:.4}\n.ee-tools svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}\n.ee-tools button[style*=\"--swatch\"]{min-width:21px;padding:2px}\n.ee-tools button[style*=\"--swatch\"]:after{content:\"\";background:var(--swatch);border-radius:50%;width:14px;height:14px}\n.ee-tools input[type=color]{width:26px;height:26px;padding:1px;background:none;border:0}\n.ee-tools input[type=range]{width:52px;accent-color:#2455b8}\n.ee-tools{position:relative}.ee-tools small{position:absolute;right:8px;bottom:-17px;z-index:4;pointer-events:none;opacity:.65}\n\n.hw-page-stage [data-ee-box].ee-editing{\n  outline:1.5px solid #2563eb;outline-offset:3px;cursor:text;user-select:text;touch-action:auto;\n  min-width:24px;min-height:1.4em;caret-color:#2563eb;overflow-wrap:anywhere\n}\n.hw-page-stage [data-ee-box].ee-editing:has(>br:only-child)::before{\n  content:\"Type here\";color:#718198;pointer-events:none;position:absolute;white-space:nowrap\n}\n.hw-page-stage [data-ee-text]{min-width:22px;min-height:1.5em;cursor:text;overflow-wrap:anywhere}\n.hw-page-stage [data-ee-text]:hover{outline:1px dashed #7a9dbd;outline-offset:2px}\n.hw-page-stage .ece-nb-editor:has([data-ee-box]){z-index:auto}\n.hw-page-stage.is-drawing [data-ee-box],.hw-page-stage.is-drawing [data-ee-text]{pointer-events:none;z-index:2!important}\n.hw-page-stage.is-drawing .hw-ink-layer{z-index:4}\n.hw-page-stage [data-ee-box]{touch-action:none;cursor:move;user-select:none}\n.hw-page-stage [data-ee-box]:hover{outline:1px dashed #2455b8}\n@media print{.ee-tools{display:none}.hw-page-stage{transform:none!important}.hw-stage-viewport{max-height:none!important}}\n\n/* EE Canvas: high-contrast paper, adaptive tool rows */\n.hw-page-stage,.hw-page-stage .ece-nb-editor{\n  color-scheme:light;--surface:#fff;--paper:#fff;--ink:#172b3c;--text:#172b3c;--muted:#506376;--line:#c5d4e0;\n}\nbody .hw-page-stage{background-color:#fff!important;color:#172b3c}\nbody .hw-page-stage .ece-nb-editor{color:#172b3c!important;caret-color:#1452ac}\nbody .hw-page-stage .ece-nb-editor:empty:before{color:#526679!important}\n.ee-primary.hw-compact-toolbar,.ee-context.ee-tools{\n display:flex;flex-wrap:wrap;align-items:center;overflow:visible;gap:4px;padding:5px 8px;\n color:var(--ink,#183349);background:var(--surface,#fff);border-color:var(--line,#d3dde4);\n}\n.ee-context.ee-tools{background:var(--surface-2,#f3f7fa);border-top:none;gap:3px}\n.ee-history{display:flex;gap:2px;border-right:1px solid var(--line,#cddbe2);padding-right:5px}\n.ee-primary.hw-compact-toolbar .hw-draw-ribbon,.ee-context.ee-tools .ece-nb-ribbon{display:contents!important}\n.ee-context.ee-tools .ee-suppressed,.ee-context.ee-tools .ece-nb-ribbon.ee-suppressed,.ee-primary [hidden],.ee-context [hidden]{display:none!important}\n.ee-primary.hw-compact-toolbar :is(button,select):not(.hw-compact-menu *),.ee-context.ee-tools :is(button,select):not(.hw-compact-menu *){\n display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;min-width:32px;min-height:34px;\n padding:5px 7px;color:inherit;font:600 12px/1.2 system-ui;border-radius:6px;background:transparent;border:1px solid transparent;cursor:pointer;\n}\n.ee-primary [data-ee] svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n.ee-primary [data-ee=select] svg{fill:currentColor}\n.ee-primary [data-history]:disabled{opacity:.38;cursor:default}\n.ee-primary button:focus-visible,.ee-context :is(button,select,input):focus-visible{outline:2px solid #4c91e5;outline-offset:1px}\n.ee-primary button:not(:disabled):hover,.ee-context button:not(:disabled):hover{box-shadow:inset 0 0 0 1px #82a5bd}\n.ee-primary.hw-compact-toolbar button[aria-pressed=true],.ee-context.ee-tools button[aria-pressed=true],\n.ee-context.ee-tools [data-nb-convert],.ee-context.ee-tools .hw-convert-split button{background:#106b60!important;color:#fff!important}\n.ee-context.ee-tools select,.ee-primary.hw-compact-toolbar [data-nb-expand]{border:1px solid var(--line,#cddbe2)!important}\n.ee-context.ee-tools .hw-convert-split{display:flex;gap:1px}\n.ee-context.ee-tools .hw-convert-split button:first-child{border-radius:6px 0 0 6px}\n.ee-context.ee-tools .hw-convert-split button:nth-child(2){border-radius:0 6px 6px 0;min-width:25px}\n.ee-context.ee-tools .hw-compact-menu{color:var(--ink,#172b3c)}\n.ee-context.ee-tools .hw-compact-menu .ee-font-control{color:inherit}\n.ee-context.ee-tools .ee-zoom{margin-left:auto}\n.ee-context.ee-tools input[type=color]{width:30px;height:30px}\n.ee-context.ee-tools small{color:#526879;opacity:1;font-size:10px}\n.ee-context.ee-tools small.ee-count{color:white}\nbody.dark .ee-context.ee-tools,body.dark .ee-primary.hw-compact-toolbar{color:#e6edf5;background:#172e40}\nbody.dark .ee-context.ee-tools{background:#102232}\nbody.dark .ee-context.ee-tools select{background:#172e40!important;color:#f1f7fc!important}\nbody.dark .ee-context.ee-tools button[style*=\"--swatch\"]:after{box-shadow:0 0 0 1px #b3c2d2}\n.ee-context.ee-tools .ee-zoom button{padding:3px;min-width:28px}\n@media(max-width:850px),(pointer:coarse){\n .ee-primary.hw-compact-toolbar,.ee-context.ee-tools{padding:4px;gap:3px}\n .ee-primary.hw-compact-toolbar :is(button,select):not(.hw-compact-menu *),.ee-context.ee-tools :is(button,select):not(.hw-compact-menu *){min-height:44px;min-width:44px;padding:5px 7px}\n .ee-context.ee-tools input[type=color]{width:42px;height:42px}\n .ee-context.ee-tools .ee-zoom button{min-width:42px}\n}\n@media print{.ee-primary,.ee-context{display:none!important}}\n\n.ee-colors{display:flex;align-items:center;gap:2px}\nbody.dark .prob-tab:not(.active){color:#cfdeea}\nbody.dark .prob-tab.active{color:#102f36;background:#f4fbfa}\nbody.dark .hw-page-stage .ece-nb-editor .ece-nb-eq{color:#18324a}\n.ee-context.ee-tools small{pointer-events:none}\n.ee-context.ee-tools .ee-colors button{padding:0}\n@media(max-width:1150px){\n .ee-context[data-context=text] [data-ee=snap]{display:none!important}\n}\n@media(max-width:540px){\n .ee-primary.hw-compact-toolbar button[data-ee] svg{display:none}\n .ee-context.ee-tools .ee-colors{gap:0}\n .ee-context.ee-tools .ee-colors input[type=color]{width:38px}\n .ee-context.ee-tools [data-ee=label] svg{display:none}\n .ee-context.ee-tools [data-ee=label]{padding-inline:3px!important}\n .ee-context.ee-tools .hw-convert-split button:nth-child(2){min-width:34px}\n}\n\n.hw-review-coverage{margin:10px 0;padding:10px 13px;font:500 14px/1.5 system-ui;color:#11574d;background:#e6f6f2;border-left:4px solid #157d69;border-radius:5px}\n.hw-review-coverage[data-blank=true]{color:#734409;background:#fff5db;border-left-color:#c17d1e}\n\n.ee-arrange-menu{width:302px;max-height:min(510px,85dvh);overflow-y:auto}\n.ee-arrange-menu .hw-compact-items{display:grid;width:100%;gap:7px}\n.ee-arrange-row{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}\n.ee-arrange-row:nth-child(n+3){grid-template-columns:repeat(2,1fr)}\n.ee-arrange-row strong{grid-column:1/-1;font:600 11px system-ui;color:var(--muted,#536775);margin-top:3px}\n.ee-arrange-menu .ee-arrange-row button{font:500 12px system-ui;border:1px solid var(--line,#cddbe2);background:var(--surface,#fff);color:inherit;min-height:32px;border-radius:5px;cursor:pointer}\n.ee-arrange-row [data-arrange=delete]{grid-column:1/-1;color:#b72838!important}\n.ee-arrange-row button:disabled,[data-arrange-menu]:disabled{opacity:.42;cursor:default}\n.ee-context [data-arrange-menu]{border:1px solid var(--line,#cddbe2)!important;min-width:84px!important}\n@media(pointer:coarse){.ee-arrange-menu .ee-arrange-row button{min-height:44px}}\n\n.ee-context .ee-gallery{width:min(356px,calc(100vw - 18px));max-height:min(68dvh,600px);overflow-y:auto;overscroll-behavior:contain}\n.ee-context .ee-gallery .hw-compact-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}\n.ee-gallery strong{grid-column:1/-1;font:600 12px system-ui;margin:4px 0}\n.ee-context.ee-tools .ee-gallery button[data-part]{width:100%;height:72px;flex-direction:column;gap:3px;border:1px solid #90aeb680;border-radius:8px;font:500 11px system-ui;line-height:1.1;white-space:normal}\n.ee-context.ee-tools .ee-gallery button[data-part] svg{width:58px;height:36px;stroke-width:2.5;flex-shrink:0}\n.ee-context.ee-tools [data-symbol-gallery]{border:1px solid var(--line,#cddbe2)!important}\n.ee-context.ee-tools select[hidden]{display:none!important}\n.hw-page-stage.ee-special .hw-dot-cursor{display:none!important}\n.ee-context.ee-tools select[aria-label^=\"Place a component\"]{max-width:125px}\n.ee-context.ee-tools .ee-bend{max-width:145px}\n.ee-context.ee-tools [data-ee=\"wire\"]{border:1px solid var(--line,#bdcfe0)!important}\n.ee-context.ee-tools [data-ee=\"pan\"]{margin-left:auto}\n.ee-context.ee-tools [data-ee=\"pan\"]+.ee-zoom{margin-left:2px}\n@media(pointer:coarse){.hw-page-stage .hw-img-handle{width:22px;height:22px}.ee-image-tools :is(button,select){min-height:44px}}\n\n.ee-screen-message{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n.ee-checks{display:grid;gap:9px;padding:14px;margin:12px 0;background:#f2f7fa;color:#182f42;border:1px solid #cbdce4;border-radius:10px}\n.ee-check-summary,.ee-id-warning{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:space-between;align-items:center;font:14px system-ui}\n.ee-id-warning{background:#fff1d9;color:#7a400a;padding:10px;border-radius:6px}\n.ee-checks small{color:#40576a;font:13px/1.45 system-ui}\n.ee-problems{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}\ndialog.hw-submission .ee-checks button{padding:7px 5px;background:#fff;color:#154d49;border:1px solid #98c4bb;border-radius:6px;font:13px/1.4 system-ui;min-height:44px}\ndialog.hw-submission .ee-checks button[data-empty=true]{background:#fff9ed;color:#814109;border-color:#d6af6c}\n.ee-problems button span,.ee-problems button strong{display:block}\ndialog.hw-submission .ee-checks button:hover{box-shadow:inset 0 0 0 1px currentColor}\nbody :is(button,input,select,[tabindex],[contenteditable=true]):focus-visible{outline:3px solid #2373ce!important;outline-offset:2px}\nbody .hw-page-stage canvas:focus-visible{outline-offset:-3px!important}\nbody .hw-page-stage .ece-nb-editor:focus-visible{outline-offset:-2px!important}\ndialog.hw-submission h2:focus{outline:none!important}\n@media(max-width:880px){.ee-problems{grid-template-columns:repeat(4,minmax(0,1fr))}}\n@media(max-width:470px){.ee-problems{grid-template-columns:repeat(2,minmax(0,1fr))}.ee-problems button span,.ee-problems button strong{display:inline}.ee-problems button span:before{content:' \u00b7 '}}\n@media(prefers-reduced-motion:reduce){html,body,*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}\n\n}\n";document.head.append(s);}
 global.ElectronicCircuitsHW2Canvas={mount};
})(window);
