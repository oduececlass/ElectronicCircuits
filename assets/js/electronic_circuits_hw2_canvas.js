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
    editor.focus();const raw=global.prompt('Enter an equation (plain text or LaTeX):');if(!raw)return;
    const tex=raw.includes('\\')?raw:(global.ElectronicCircuitsHW2Math.parse(raw,0,true)?.latex||global.MathBox.toLatex(raw));
    const chip=document.createElement('span');chip.className='ece-nb-eq';chip.contentEditable='false';chip.dataset.latex=tex;chip.textContent='\\('+tex+'\\)';
    document.execCommand('insertHTML',false,chip.outerHTML+'&#160;');editor.dispatchEvent(new Event('input',{bubbles:true}));global.MathJax?.typesetPromise?.([editor]).catch(()=>{});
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
    const pid = (card.id || '').replace(/^ece-nb-/, '') || 'hw2-p1';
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
      <button type="button" class="hw-dr-btn" data-insert-circuit title="Insert this problem’s 2D diagram">Diagram</button>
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

    const gridToggle=document.createElement('button');gridToggle.type='button';gridToggle.className='hw-dr-btn';gridToggle.dataset.gridToggle='';drawBar.append(gridToggle);
    // 2b. Wrap the existing .ece-nb-editor inside .hw-page-stage with an overlaid transparent ink canvas + dot cursor
    const DEFAULT_STAGE_H = 220;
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

    const dot = document.createElement('div');
    dot.className = 'hw-dot-cursor';
    stage.appendChild(dot);

    let ctx = canvas.getContext('2d');
    let strokes = (inkStore[pid] && Array.isArray(inkStore[pid].strokes)) ? inkStore[pid].strokes : [];
    let imgItems = [];
    let undoStack = [];
    let redoStack = [];
    let eraseSnapshot = null;
    let eraseDirty = false;
    function cloneStrokes(arr){ return JSON.parse(JSON.stringify(arr)); }
    function pushUndo(snapshot){
      undoStack.push(snapshot);
      if(undoStack.length > 60) undoStack.shift();
      redoStack = [];
    }
    let tool = 'type';
    let color = '#172b3c';
    let size = 3.2;
    let drawing = false;
    let current = null;

    function persist(){
      resizeAndRender();
      inkStore[pid] = {
        width:stage.clientWidth || inkStore[pid]?.width,
        bg: stage.dataset.bg || 'grid',
        minH: parseInt(stage.style.minHeight, 10) || DEFAULT_STAGE_H,
        strokes
      };
      saveInkStore(pid);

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
      tool = newTool;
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
      drawBar.dispatchEvent(new CustomEvent('canvas-tool-change',{detail:{tool}}));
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
      if(pts.length < 2){
        if(pts.length === 1){
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, Math.max(1.5, s.size / 2), 0, Math.PI * 2);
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

    function render(){
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      strokes.forEach(drawOne);
      if(current) drawOne(current);
    }

    function resizeAndRender(){
      // Do not clip fixed-position handwritten work or images when a pane narrows.
      let minW = 0;
      for(const stroke of strokes) for(const pt of stroke.pts || []) minW = Math.max(minW, pt.x + (stroke.size || 3)*3 + 8);
      for(const im of imgItems){
        const a = (Number(im.rot)||0)*Math.PI/180;
        const w = Number(im.w)||0, h = Number(im.h)||0;
        minW = Math.max(minW, (Number(im.x)||0)+w/2+(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*h)/2+8);
      }
      const minWidth = Math.ceil(minW)+'px';
      if(stage.style.minWidth !== minWidth) stage.style.minWidth = minWidth;
      const rect = stage.getBoundingClientRect();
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

    function ptFromEvent(e){
      const r = canvas.getBoundingClientRect();
      return { x: Math.round((e.clientX - r.left) * 10) / 10, y: Math.round((e.clientY - r.top) * 10) / 10 };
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

    canvas.addEventListener('pointerdown', e => {
      if(tool === 'type') return;
      closeAllPops();
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const pt = ptFromEvent(e);
      drawing = true;
      if(tool === 'eraser'){
        eraseSnapshot = cloneStrokes(strokes);
        eraseDirty = false;
        eraseAt(pt);
        return;
      }
      current = { tool, color, size, pts: [pt] };
      render();
    });

    canvas.addEventListener('pointermove', e => {
      let pt = ptFromEvent(e);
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
      } else {
        current.pts.push(pt);
      }
      render();
    });

    function finishStroke(){
      if(!drawing) return;
      drawing = false;
      if(tool === 'eraser'){
        if(eraseDirty && eraseSnapshot) pushUndo(eraseSnapshot);
        eraseSnapshot = null;
        eraseDirty = false;
        return;
      }
      if(current){
        pushUndo(cloneStrokes(strokes));
        strokes.push(current);
        current = null;
        render();
        persist();
      }
    }
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('pointerleave', () => dot.classList.remove('visible'));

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

    drawBar.querySelector('[data-undo]').addEventListener('click', () => {
      if(!undoStack.length) return;
      redoStack.push(cloneStrokes(strokes));
      strokes = undoStack.pop();
      render();
      persist();
    });
    drawBar.querySelector('[data-redo]').addEventListener('click', () => {
      if(!redoStack.length) return;
      undoStack.push(cloneStrokes(strokes));
      strokes = redoStack.pop();
      render();
      persist();
    });
    drawBar.querySelector('[data-clear-ink]').addEventListener('click', () => {
      if(!strokes.length) return;
      if(!confirm('Clear all ink drawings on this problem page? (Your typed text & equations stay safe.)')) return;
      pushUndo(cloneStrokes(strokes));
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
    const TBL_GEO_KEY = 'electronic_circuits_hw2_tbl_geo_v1';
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
    const IMG_STORE_KEY = 'electronic_circuits_hw2_images_v1';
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
        box.style.width = rec.w + 'px';
        box.style.height = rec.h + 'px';

        const opPct = Math.round((rec.opacity != null ? rec.opacity : 1) * 100);
        box.innerHTML = `
          <div class="hw-img-bar" role="toolbar" aria-label="Image tools">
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
        if (typeof rec.src === 'string' && /^data:image\/[\w.+-]+;base64,[\w+/=\s]+$/i.test(rec.src)) imgEl.src = rec.src;
        applyImgTransform(imgEl, rec);

        // Position toolbar below image if near top of canvas
        const bar = box.querySelector('.hw-img-bar');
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
        circuitRevision: spec.revision || "hw2-2d-foundations-20261209",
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
        const revision = spec.revision || 'hw2-2d-foundations-20261209';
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
    const diagramSeedKey = 'electronic_circuits_hw2_diagram_seed_' + pid;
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
      return {diagramRevision:'hw2-2d-foundations-20261209',width,height,bg:(stage.dataset.bg || 'grid'),strokes,images:imgItems,tables:tblGeoStore[pid] || [],inkPng};
    }
    function restorePage(data) {
      strokes = Array.isArray(data.strokes) ? data.strokes : [];
      undoStack=[]; redoStack=[];
      imgItems = (Array.isArray(data.images) ? data.images : []).filter(r=>r && typeof r.src === 'string' && /^data:image\/[\w.+-]+;base64,[\w+/=\s]+$/i.test(r.src));
      refreshAssignmentCircuitImages();
      if(!data.diagramRevision && !imgItems.some(it => it.isCircuitTemplate || String(it.id || '').startsWith('cir_' + pid + '_'))) insertProblemCircuit(true);
      stage.dataset.bg = bgOrder.includes(data.bg) ? data.bg : 'grid';
      syncBackgroundControls();
      stage.style.minHeight = editor.style.minHeight = (Number(data.height) || DEFAULT_STAGE_H)+'px';
      tblGeoStore[pid] = Array.isArray(data.tables) ? data.tables : [];
      restoreTableGeometries(); saveTableGeometries(); saveImgStore(); persist(); renderImages(); resizeAndRender();
    }
    canvasInstances.set(pid, {pageData,restorePage,hasWork:()=>!!(strokes.length || imgItems.some(it => !it.isCircuitTemplate) || editor.textContent.trim() || editor.querySelector('table,[data-latex],math-field')), resizeAndRender: () => { resizeAndRender(); if(activeTable) positionTableUI(); } });
  }

  attachUnifiedCanvas(card);
  const api=canvasInstances.values().next().value;
  if(!api)throw Error('HW2 canvas failed to mount');
  if(options.page)api.restorePage(options.page);
  // Replace both previous ribbons with the compact homework control arrangement.
  const drawBar=wrap.querySelector('.hw-draw-ribbon'),menus=[];
  function closeMenus(){for(const m of menus){if(m.panel.matches(':popover-open'))m.panel.hidePopover();m.panel.hidden=true;m.trigger.setAttribute('aria-expanded','false');}}
  function menu(parent,label,title){
    const trigger=document.createElement('button');trigger.type='button';trigger.className='hw-compact-trigger';trigger.textContent=label+' ▾';trigger.setAttribute('aria-label',title);trigger.setAttribute('aria-expanded','false');
    const panel=document.createElement('div');panel.className='hw-compact-menu';panel.hidden=true;panel.setAttribute('popover','manual');panel.setAttribute('role','group');panel.setAttribute('aria-label',title);
    const heading=document.createElement('div');heading.className='hw-compact-menu-title';heading.textContent=title;const items=document.createElement('div');items.className='hw-compact-items';panel.append(heading,items);parent.append(trigger,panel);
    trigger.addEventListener('mousedown',e=>e.preventDefault());trigger.onclick=e=>{e.stopPropagation();const open=!panel.hidden;closeMenus();if(open)return;panel.hidden=false;panel.showPopover?.();const r=trigger.getBoundingClientRect(),p=panel.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(r.left,innerWidth-p.width-8))+'px';panel.style.top=Math.max(8,r.bottom+p.height+8<innerHeight?r.bottom+4:r.top-p.height-4)+'px';trigger.setAttribute('aria-expanded','true');};
    panel.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.hw-dr-wrap'))closeMenus();});menus.push({trigger,panel});return items;
  }
  const formatButtons=[...ribbon.children].filter(el=>![convertButton,equationButton,tableButton,expandButton].includes(el));ribbon.replaceChildren();
  const format=menu(ribbon,'Aa Format','Text formatting');
  if(legacyRibbon){format.append(...legacyGroups.slice(0,3));legacyRibbon.hidden=true;legacyRibbon.style.setProperty('display','none','important');}
  else format.append(...formatButtons);
  const equation=legacyRibbon?.querySelector('[data-nb-eq-btn]')||equationButton;ribbon.append(equation,convertButton);
  const selection=button('Selection',()=>{const sel=getSelection();if(sel?.rangeCount&&!sel.isCollapsed&&editor.contains(sel.getRangeAt(0).commonAncestorContainer)){editor.focus();global.ElectronicCircuitsEquationInput.convert(editor);}});selection.setAttribute('aria-label','Convert selection');
  const more=menu(ribbon,'More','More math and insertion tools');more.append(legacyRibbon?.querySelector('[data-nb-tbl-btn]')||tableButton);
  if(legacyGroups[4])more.append(legacyGroups[4]);
  for(const [label,redo] of [['Undo conversion',false],['Redo conversion',true]]){
    const b=button(label,()=>{editor.focus();const handled=!editor.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,shiftKey:redo,bubbles:true,cancelable:true}));if(!handled)document.execCommand(redo?'redo':'undo');});more.append(b);
  }
  const type=drawBar.querySelector('[data-tool="type"]'),pageTools=drawBar.querySelector('.hw-dr-right'),grid=drawBar.querySelector('[data-grid-toggle]');
  const drawItems=[...drawBar.children].filter(el=>![type,pageTools,grid].includes(el)&&!el.matches('.hw-dr-sep'));
  drawBar.replaceChildren(type);type.textContent='Type / Eq';
  const pen=document.createElement('button');pen.type='button';pen.className='hw-dr-btn';pen.textContent='✎ Pen';pen.dataset.quickPen='';pen.onclick=()=>{drawBar.querySelector('[data-pop-trigger="pen"]').click();drawBar.querySelectorAll('.hw-dr-pop.open').forEach(p=>p.classList.remove('open'));};drawBar.append(pen);
  const draw=menu(drawBar,'Draw','Drawing tools and stroke size');draw.append(...drawItems);drawBar.append(grid);
  const drawTrigger=menus[menus.length-1].trigger;
  function syncToolHighlight(tool){
    pen.classList.toggle('active',tool==='pen');
    pen.setAttribute('aria-pressed',String(tool==='pen'));
    drawTrigger.classList.toggle('active',tool!=='type'&&tool!=='pen');
    drawTrigger.setAttribute('aria-pressed',String(tool!=='type'&&tool!=='pen'));
    drawBar.querySelectorAll('[data-tool],[data-pop-trigger]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
  }
  listen(drawBar,'canvas-tool-change',e=>syncToolHighlight(e.detail.tool));
  syncToolHighlight('type');
  const page=menu(drawBar,'Page','Canvas page and ink history');if(pageTools)page.append(pageTools);
  tools.append(expandButton);expandButton.style.marginLeft='auto';
  listen(document,'click',e=>{if(!menus.some(m=>m.trigger.contains(e.target)||m.panel.contains(e.target)))closeMenus();});
  listen(document,'keydown',e=>{if(e.key==='Escape')closeMenus();});
  ready=true;
  api.destroy=()=>{disposed=true;removers.forEach(f=>f());observers.forEach(o=>o.disconnect());instances.delete(editor);delete editor._hw2Canvas;};
  editor._hw2Canvas=api;instances.set(editor,api);
  listen(document,'keydown',e=>{if(e.key==='Escape'&&card.classList.contains('canvas-expanded')){card.classList.remove('canvas-expanded');expandButton.textContent='⤢ Expand';api.resizeAndRender();}});
  return api;
 }
 // Dispose document listeners when a walkthrough changes tabs and removes its editor.
 new MutationObserver(()=>{for(const [el,api] of instances)if(!el.isConnected)api.destroy();}).observe(document.documentElement,{childList:true,subtree:true});
function installStyles(){if(document.getElementById("module-hw2-canvas-css"))return;const s=document.createElement("style");s.id="module-hw2-canvas-css";s.textContent=".hw-draw-ribbon{\n  display:flex;align-items:center;gap:4px;flex-wrap:wrap;\n  padding:6px 10px;background:var(--surface-2);\n  border-bottom:1px solid var(--line);\n}\n.hw-dr-sep{width:1px;height:22px;background:var(--line);margin:0 3px;flex-shrink:0}\n.hw-dr-btn{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  padding:5px 8px;border-radius:8px;font-size:11.5px;font-weight:700;\n  cursor:pointer;display:inline-flex;align-items:center;gap:5px;\n  transition:background .12s,border-color .12s,transform .08s;\n  white-space:nowrap;\n}\n.hw-dr-btn:hover{background:var(--surface);border-color:var(--line)}\n.hw-dr-btn.active{\n  background:var(--surface);border-color:var(--accent);color:var(--accent);\n  box-shadow:0 1px 5px rgba(8,121,92,.16);\n}\n.hw-dr-dot{\n  width:13px;height:13px;border-radius:50%;display:inline-block;\n  border:1.5px solid rgba(0,0,0,.22);flex-shrink:0;\n}\n.hw-dr-size{\n  display:inline-flex;align-items:center;gap:2px;\n  background:var(--surface);border:1px solid var(--line);border-radius:7px;padding:2px;\n}\n.hw-dr-szbtn{\n  border:0;background:transparent;color:var(--muted);font-size:10.5px;font-weight:800;\n  padding:3px 6px;border-radius:5px;cursor:pointer;\n}\n.hw-dr-szbtn.active{background:var(--accent);color:#fff}\n[data-theme=\"dark\"] .hw-dr-szbtn.active{color:#06231b}\n.hw-dr-right{margin-left:auto;display:flex;align-items:center;gap:4px;flex-wrap:wrap}\n\n/* Shape & Line Popover Menus on Draw Ribbon */\n.hw-dr-wrap{position:relative;display:inline-flex;align-items:center}\n.hw-dr-caret{font-size:9px;opacity:.65;margin-left:1px}\n.hw-dr-pop{\n  position:absolute;left:0;top:calc(100% + 5px);z-index:40;\n  min-width:196px;padding:8px;border-radius:11px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 10px 28px rgba(16,45,64,.18);\n  display:none;flex-direction:column;gap:4px;\n}\n.hw-dr-pop.open{display:flex}\n.hw-dr-pop[data-pop=\"pen\"]{left:calc(100% + 6px);top:-4px;z-index:60}\n.hw-dr-pop-title{\n  font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;\n  color:var(--muted);padding:2px 6px 4px;\n}\n.hw-dr-pop-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}\n.hw-dr-opt{\n  border:1px solid var(--line);background:var(--paper);color:var(--ink);\n  padding:6px 8px;border-radius:7px;font-size:11.5px;font-weight:700;\n  cursor:pointer;display:flex;align-items:center;gap:6px;text-align:left;\n  white-space:nowrap;transition:border-color .12s,background .12s;\n}\n.hw-dr-opt:hover{border-color:var(--accent);background:var(--surface)}\n.hw-dr-opt.active{\n  border-color:var(--accent);background:var(--tint);color:var(--accent);\n}\n.hw-dr-colors{\n  display:flex;align-items:center;gap:6px;padding:6px 4px 2px;\n  margin-top:4px;border-top:1px solid var(--line);\n}\n.hw-dr-swatch{\n  width:18px;height:18px;border-radius:50%;border:2px solid transparent;\n  cursor:pointer;padding:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);\n}\n.hw-dr-swatch.active{border-color:var(--ink);transform:scale(1.12)}\n.hw-dr-pop-hint{font-size:10px;color:var(--muted);padding:2px 4px 0}\n\n/* Unified Stage: Rich Text + LaTeX + Transparent Ink Canvas on ONE Page */\n.hw-page-stage{\n  position:relative;min-height:280px;background:var(--surface);\n  overflow:hidden;\n}\n.hw-page-stage[data-bg=\"grid\"]{\n  background-image:\n    linear-gradient(to right,color-mix(in srgb,var(--line) 55%,transparent) 1px,transparent 1px),\n    linear-gradient(to bottom,color-mix(in srgb,var(--line) 55%,transparent) 1px,transparent 1px);\n  background-size:24px 24px;\n}\n.hw-page-stage[data-bg=\"ruled\"]{\n  background-image:linear-gradient(to bottom,transparent 27px,color-mix(in srgb,var(--line) 68%,transparent) 28px);\n  background-size:100% 28px;\n}\n.hw-page-stage .ece-nb-editor{\n  min-height:280px!important;background:transparent!important;\n  position:relative;z-index:1;padding:16px 18px 34px!important;\n  resize:none!important;\n}\n/* Bottom & Bottom-Right Drag-to-Resize Handle + Live Canvas Size Badge */\n.hw-stage-resizer{\n  position:relative;z-index:6;height:14px;\n  background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--surface-2) 85%,transparent));\n  border-top:1px dashed var(--line);\n  cursor:ns-resize;display:flex;align-items:center;justify-content:center;\n  user-select:none;touch-action:none;\n}\n.hw-stage-resizer:hover,.hw-stage-resizer.dragging{\n  background:color-mix(in srgb,var(--tint) 75%,var(--surface));\n  border-top-color:var(--accent);\n}\n.hw-stage-grip-pill{\n  width:46px;height:4px;border-radius:99px;background:var(--line);\n  transition:background .12s,width .12s;\n}\n.hw-stage-resizer:hover .hw-stage-grip-pill,.hw-stage-resizer.dragging .hw-stage-grip-pill{\n  background:var(--accent);width:64px;\n}\n.hw-stage-size-badge{\n  position:absolute;right:26px;top:50%;transform:translateY(-50%);\n  font-family:var(--mono);font-size:10px;font-weight:700;color:var(--muted);\n  pointer-events:none;\n}\n.hw-stage-corner{\n  position:absolute;right:3px;bottom:1px;width:18px;height:14px;\n  cursor:nwse-resize;display:grid;place-items:center;color:var(--muted);\n  font-size:11px;line-height:1;\n}\n.hw-stage-resizer:hover .hw-stage-corner,.hw-stage-resizer.dragging .hw-stage-corner{\n  color:var(--accent);\n}\n.hw-ink-layer{\n  position:absolute;inset:0;width:100%;height:100%;\n  z-index:2;pointer-events:none;touch-action:none;\n}\n.hw-page-stage.is-drawing .hw-ink-layer{\n  pointer-events:auto;cursor:none;\n}\n.hw-page-stage.is-drawing .ece-nb-editor{\n  user-select:none;-webkit-user-select:none;\n}\n.hw-dot-cursor{\n  position:absolute;left:0;top:0;z-index:5;pointer-events:none;\n  border-radius:50%;transform:translate(-50%,-50%);\n  display:none;box-sizing:border-box;\n}\n.hw-page-stage.is-drawing .hw-dot-cursor.visible{display:block}\n.hw-mode-pill{\n  font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;\n  background:var(--tint);color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));\n}\n\n/* Microsoft Word-Style Table Controls (Move, Resize, Col/Row Drag, Quick +Row/+Col) */\n.hw-page-stage .ece-nb-editor table{\n  table-layout:fixed;\n  border-collapse:collapse;\n  position:relative;\n  max-width:calc(100% - 26px);\n}\n.hw-page-stage .ece-nb-editor table.hw-tbl-selected{\n  outline:2px solid var(--accent);\n  outline-offset:1px;\n}\n.hw-tbl-overlay{\n  position:absolute;inset:0;z-index:4;pointer-events:none;\n}\n.hw-tbl-bar{\n  position:absolute;display:none;align-items:center;gap:3px;flex-wrap:wrap;\n  padding:4px 6px;border-radius:9px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 6px 18px rgba(16,45,64,.16);\n  pointer-events:auto;z-index:7;\n}\n.hw-tbl-bar.visible{display:flex}\n.hw-tbl-bar button{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  font-size:11px;font-weight:700;padding:3px 7px;border-radius:6px;\n  cursor:pointer;white-space:nowrap;\n}\n.hw-tbl-bar button:hover{background:var(--surface-2);border-color:var(--line);color:var(--accent)}\n.hw-tbl-bar button.danger:hover{color:#c81e1e;background:#fee2e2;border-color:#fca5a5}\n.hw-tbl-sep{width:1px;height:16px;background:var(--line);margin:0 2px}\n\n.hw-tbl-move{\n  position:absolute;display:none;width:22px;height:22px;border-radius:6px;\n  background:var(--accent);color:#fff;font-size:13px;line-height:22px;text-align:center;\n  cursor:move;pointer-events:auto;z-index:8;user-select:none;\n  box-shadow:0 2px 6px rgba(16,45,64,.25);\n}\n.hw-tbl-move.visible{display:block}\n\n.hw-tbl-resize{\n  position:absolute;display:none;width:14px;height:14px;border-radius:3px;\n  background:var(--surface);border:2.5px solid var(--accent);\n  cursor:nwse-resize;pointer-events:auto;z-index:8;\n  box-shadow:0 2px 6px rgba(16,45,64,.22);\n}\n.hw-tbl-resize.visible{display:block}\n\n.hw-tbl-add-col,.hw-tbl-add-row{\n  position:absolute;display:none;place-items:center;\n  width:22px;height:22px;border-radius:50%;border:1.5px solid var(--accent);\n  background:var(--surface);color:var(--accent);font-size:15px;font-weight:800;line-height:1;\n  cursor:pointer;pointer-events:auto;z-index:8;\n  box-shadow:0 2px 6px rgba(16,45,64,.16);\n  transition:background .12s,color .12s,transform .12s;\n}\n.hw-tbl-add-col:hover,.hw-tbl-add-row:hover{background:var(--accent);color:#fff;transform:scale(1.1)}\n.hw-tbl-add-col.visible,.hw-tbl-add-row.visible{display:grid}\n\n.hw-tbl-col-grip{\n  position:absolute;width:8px;cursor:col-resize;pointer-events:auto;z-index:6;\n}\n.hw-tbl-col-grip:hover::after,.hw-tbl-col-grip.dragging::after{\n  content:\"\";position:absolute;left:3px;top:0;bottom:0;width:2px;background:var(--accent);\n}\n.hw-tbl-row-grip{\n  position:absolute;height:8px;cursor:row-resize;pointer-events:auto;z-index:6;\n}\n.hw-tbl-row-grip:hover::after,.hw-tbl-row-grip.dragging::after{\n  content:\"\";position:absolute;top:3px;left:0;right:0;height:2px;background:var(--accent);\n}\n\n/* Interactive Image Layer (Insert, Paste, Drag-Drop, Move, Resize, Rotate, Flip, Opacity, Lock) */\n.hw-img-layer{\n  position:absolute;inset:0;z-index:1;pointer-events:none;\n}\n.hw-img-item{\n  position:absolute;pointer-events:auto;cursor:grab;user-select:none;\n  border:2px solid transparent;border-radius:6px;\n  transition:border-color .12s,box-shadow .12s;\n}\n.hw-img-item:hover{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}\n.hw-img-item.selected{\n  border-color:var(--accent);\n  box-shadow:0 6px 20px rgba(16,45,64,.16);\n  z-index:3;\n}\n.hw-img-item.locked{cursor:default}\n.hw-img-item.locked.selected{border-style:dashed;border-color:#d97706}\n.hw-img-item:active:not(.locked){cursor:grabbing}\n.hw-page-stage.is-drawing .hw-img-item{pointer-events:none}\n.hw-img-item img{\n  display:block;width:100%;height:100%;object-fit:fill;\n  border-radius:4px;pointer-events:none;\n}\n.hw-img-handle{\n  position:absolute;width:12px;height:12px;border-radius:3px;\n  background:var(--surface);border:2px solid var(--accent);\n  display:none;z-index:4;box-shadow:0 1px 4px rgba(0,0,0,.22);\n}\n.hw-img-item.selected:not(.locked) .hw-img-handle{display:block}\n.hw-img-handle.nw{left:-6px;top:-6px;cursor:nwse-resize}\n.hw-img-handle.ne{right:-6px;top:-6px;cursor:nesw-resize}\n.hw-img-handle.sw{left:-6px;bottom:-6px;cursor:nesw-resize}\n.hw-img-handle.se{right:-6px;bottom:-6px;cursor:nwse-resize}\n\n.hw-img-bar{\n  position:absolute;left:50%;top:-40px;transform:translateX(-50%);\n  display:none;align-items:center;gap:3px;padding:4px 6px;border-radius:9px;\n  background:var(--surface);border:1px solid var(--line);\n  box-shadow:0 6px 18px rgba(16,45,64,.18);white-space:nowrap;z-index:10;\n}\n.hw-img-item.selected .hw-img-bar{display:flex}\n.hw-img-bar button{\n  border:1px solid transparent;background:transparent;color:var(--ink);\n  font-size:11px;font-weight:700;padding:3px 6px;border-radius:6px;cursor:pointer;\n}\n.hw-img-bar button:hover{background:var(--surface-2);border-color:var(--line);color:var(--accent)}\n.hw-img-bar button.active{background:var(--tint);border-color:var(--accent);color:var(--accent)}\n.hw-img-bar button.danger:hover{color:#c81e1e;background:#fee2e2;border-color:#fca5a5}\n.hw-page-stage.drag-over{outline:2.5px dashed var(--accent);outline-offset:-4px;background:color-mix(in srgb,var(--tint) 45%,var(--surface))}\n\n\n\n.module-hw-canvas{--surface:var(--panel,#fff);--surface-2:var(--wash,#f3f7f6);--line:var(--rule,#ccd6d4);--accent:var(--trace,#08796b);--ink:#172b3c;--muted:#526774;--radius:8px;margin:8px 0;border:1px solid var(--line);border-radius:8px;background:var(--surface);min-width:0}\n/* Dark mode: light toolbar and menu text on the dark canvas surfaces. */\nbody.dark .module-hw-canvas,[data-theme=\"dark\"] .module-hw-canvas{--ink:#e3ece9;--muted:#9fb3ae}\n.module-canvas-tools>summary{cursor:pointer;font:600 13px system-ui;padding:8px;color:var(--accent)}\n.module-canvas-tools .ece-nb-ribbon{display:flex;flex-wrap:wrap;padding:4px}\n.module-hw-canvas .ece-nb-editor{box-sizing:border-box;white-space:pre-wrap;font:15px/1.5 system-ui;min-height:220px;padding:12px;color:var(--ink);background:transparent;margin:0;border:0;border-radius:0}\n.module-hw-canvas .ece-nb-editor table{border-collapse:collapse}.module-hw-canvas td,.module-hw-canvas th{border:1px solid #94a3b8;padding:6px;min-width:45px}\n.module-hw-canvas.canvas-expanded{position:fixed;inset:8px;z-index:10000;overflow:auto;margin:0}\n@media print{.module-canvas-tools,.hw-stage-resizer,.hw-tbl-overlay,.hw-img-bar,.hw-img-handle{display:none!important}.module-hw-canvas{break-inside:avoid}}\n@media print{.module-hw-canvas .practice-canvas{display:block!important}.practice-work:has(.module-hw-canvas) .practice-preview{display:none!important}}\n\n/* Compact toolbar shared with homework */\n.module-hw-canvas .ece-nb-editor [data-latex],\n.module-hw-canvas .ece-nb-editor [data-latex]:hover{\n  background:transparent!important;\n  border-color:transparent!important;\n  box-shadow:none!important;\n}\n.hw-compact-toolbar[hidden]{display:none!important}\n.hw-compact-toolbar{display:flex;align-items:center;gap:4px;padding:5px 8px;background:var(--surface-2,#edf2f4);border-bottom:1px solid var(--line,#cfd8d4);border-radius:10px 10px 0 0;overflow-x:auto;overflow-y:hidden;white-space:nowrap;flex:0 0 auto;scrollbar-width:thin;}\nbody.dark .hw-compact-toolbar{background:#162625;}\n.hw-compact-toolbar .ece-nb-ribbon,.hw-compact-toolbar .hw-draw-ribbon{display:flex;align-items:center;flex-wrap:nowrap;gap:4px;padding:0;background:transparent;border:0;flex:0 0 auto;}\n.hw-compact-toolbar .ece-nb-ribbon{padding-right:6px;border-right:1px solid var(--line,#cfd8d4);}\n.hw-compact-toolbar .ece-nb-rbtn,.hw-compact-toolbar .hw-dr-btn,.hw-compact-toolbar .hw-compact-trigger{min-height:28px;padding:4px 6px;white-space:nowrap;font-size:11.5px;box-sizing:border-box;}\n.hw-compact-toolbar .ece-nb-rright{margin-left:auto;flex:0 0 auto;}\n.hw-compact-toolbar [data-nb-expand]{white-space:nowrap;}\n.hw-compact-trigger{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:1px solid var(--line,#c8d5cf);border-radius:7px;background:var(--surface,#fff);color:var(--ink,#172524);font:600 11.5px var(--display,sans-serif);cursor:pointer;}\n.hw-compact-trigger:hover,.hw-compact-trigger[aria-expanded=true]{border-color:var(--accent,#0e6a5e);background:rgba(14,106,94,.09);}\n.hw-compact-trigger:focus-visible{outline:2px solid #159c89;outline-offset:1px;}\n.hw-compact-menu{position:fixed;inset:auto;margin:0;box-sizing:border-box;min-width:200px;max-width:calc(100vw - 16px);padding:9px;border:1px solid var(--line,#c8d5cf);border-radius:10px;background:var(--surface,#fff);color:var(--ink,#172524);box-shadow:0 8px 28px #142e4028;overflow:visible;z-index:10050;white-space:normal;}\n.hw-compact-menu[hidden]{display:none!important;}\n.hw-compact-menu:not([hidden]){display:flex;flex-direction:column;gap:6px;}\n.hw-compact-menu::backdrop{background:transparent;pointer-events:none;}\n.hw-compact-menu .ece-nb-rgroup,.hw-compact-menu .hw-dr-right{display:flex;flex-wrap:wrap;align-items:center;gap:5px;border:0;padding:0;margin:0;}\n.hw-compact-menu .hw-compact-menu-title{font:700 10px var(--display,sans-serif);letter-spacing:.045em;text-transform:uppercase;color:var(--muted,#64748b);padding:2px 2px 4px;border-bottom:1px solid var(--line,#d5dfda);}\n.hw-compact-menu .hw-compact-items{display:flex;align-items:center;flex-wrap:wrap;gap:5px;}\n.hw-compact-menu .hw-dr-pop{z-index:2;}\n.hw-compact-menu .hw-dr-btn{border-color:var(--line,#c8d5cf);}\n.hw-compact-menu .hw-dr-size{margin:2px 0;}\n.hw-compact-menu [data-nb-undo-convert]:disabled{opacity:.5;cursor:not-allowed;}\n.hw-compact-toolbar .hw-compact-trigger .hw-dr-caret{margin:0;}\n@media print{.hw-compact-toolbar,.hw-compact-menu{display:none!important;}}\n\n.hw-compact-toolbar .hw-dr-btn{border:1px solid var(--line);background:var(--surface);border-radius:6px}.hw-compact-toolbar .hw-dr-btn.primary{background:var(--accent);color:#fff;font-weight:700}.module-hw-canvas .hw-compact-toolbar{border-radius:8px 8px 0 0}\n\n/* Persistent selected-tool feedback, including compact shortcut buttons. */\n.hw-compact-toolbar .hw-dr-btn[aria-pressed=\"true\"],\n.hw-compact-toolbar .hw-compact-trigger[aria-pressed=\"true\"],\n.hw-compact-toolbar .hw-compact-trigger[aria-expanded=\"true\"],\n.hw-compact-menu .hw-dr-btn[aria-pressed=\"true\"]{\n background:#0e7166;color:#fff;border-color:#09564e;box-shadow:inset 0 0 0 1px #ffffff30;\n}\n.hw-compact-toolbar button:focus-visible,.hw-compact-menu button:focus-visible{outline:2px solid #238bce;outline-offset:2px;}\n";document.head.append(s);}
 global.ElectronicCircuitsHW2Canvas={mount};
})(window);
