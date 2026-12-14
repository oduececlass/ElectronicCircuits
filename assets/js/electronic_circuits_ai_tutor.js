// Electronic Circuits floating tutor for Modules 1–8. Keep module-specific prompts in the module configuration.
(function(){
'use strict';
function mountAiTutor(cfg){
 if(!cfg?.modKey||document.getElementById('eatLaunch'))return;
 const MOD_ID=cfg.modKey,MOD_TITLE=cfg.moduleTitle.replace(/^Module (\d+): /,'Module $1 · '),SEDRA_CH=cfg.textbook||'Sedra & Smith Microelectronic Circuits';
 const style=document.createElement('style');
 style.id='electronic_circuits-ai-tutor-style';
 style.textContent="\n/* Electronic Circuits Floating Socratic AI Tutor (MAESTRA-style Google AI / Gemini API) */\n.eat-root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",sans-serif;color:var(--ink)}\n.eat-launch{\n  position:fixed;right:22px;bottom:22px;z-index:2147483000;\n  display:inline-flex;align-items:center;gap:8px;\n  padding:11px 17px;border:0;border-radius:999px;cursor:pointer;\n  background:linear-gradient(135deg,#1d5fd1,#1496a8);color:#fff;\n  font:700 14px/1 Inter,system-ui,sans-serif;letter-spacing:-.01em;\n  box-shadow:0 10px 28px rgba(16,45,85,.34),0 0 0 1px rgba(255,255,255,.18) inset;\n  transition:transform .16s,box-shadow .16s,filter .16s;user-select:none;touch-action:none;\n}\n.eat-launch:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 14px 32px rgba(16,45,85,.42)}\n.eat-launch[aria-expanded=\"true\"]{opacity:0;pointer-events:none;transform:scale(.9)}\n.eat-launch svg{width:17px;height:17px;flex:none}\n.eat-panel{\n  position:fixed;right:22px;bottom:22px;z-index:2147483001;\n  width:min(440px,calc(100vw - 24px));height:min(660px,calc(100vh - 28px));\n  display:flex;flex-direction:column;overflow:hidden;\n  border-radius:18px;border:1px solid color-mix(in srgb,var(--blue) 32%,var(--line));\n  background:var(--panel);color:var(--ink);\n  box-shadow:0 22px 60px rgba(8,22,44,.34);\n  transition:width .18s ease,opacity .15s ease,transform .15s ease;\n}\n.eat-panel.wide{width:min(780px,calc(100vw - 28px))}\n.eat-panel[hidden]{display:none!important}\n.eat-head{\n  display:flex;align-items:center;justify-content:space-between;gap:10px;\n  padding:12px 14px;cursor:grab;user-select:none;touch-action:none;\n  background:linear-gradient(135deg,#102d55,#154672);color:#fff;\n  border-bottom:1px solid rgba(255,255,255,.12);\n}\n.eat-head:active{cursor:grabbing}\n.eat-title{min-width:0;display:flex;align-items:center;gap:9px}\n.eat-badge{\n  width:30px;height:30px;border-radius:9px;flex:none;display:grid;place-items:center;\n  background:linear-gradient(135deg,#61a3ff,#27d2c4);color:#07203d;font-weight:900;font-size:13px;\n}\n.eat-title-text{min-width:0}\n.eat-title-text strong{display:block;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.eat-title-text small{display:block;font-size:11px;color:#b9d4ee;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.eat-head-btns{display:flex;gap:4px;flex:none}\n.eat-icon-btn{\n  width:30px;height:30px;border-radius:8px;border:1px solid rgba(255,255,255,.16);\n  background:rgba(255,255,255,.08);color:#fff;cursor:pointer;display:grid;place-items:center;\n  font-size:14px;line-height:1;padding:0;transition:background .15s;\n}\n.eat-icon-btn:hover{background:rgba(255,255,255,.2)}\n.eat-icon-btn[aria-pressed=\"true\"]{background:rgba(97,163,255,.35);border-color:#8cc8ff}\n.eat-context{\n  display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;\n  padding:8px 13px;font-size:11.5px;line-height:1.35;\n  background:var(--panel2,var(--panel-2,#edf3fb));\n  border-bottom:1px solid var(--line);color:var(--muted);\n}\n.eat-ctx-pill{\n  display:inline-flex;align-items:center;gap:5px;max-width:100%;\n  padding:3px 8px;border-radius:999px;font-weight:650;\n  background:color-mix(in srgb,var(--blue) 12%,var(--panel));\n  color:var(--blue);border:1px solid color-mix(in srgb,var(--blue) 25%,var(--line));\n  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\n}\n.eat-ctx-pill.lab{\n  background:color-mix(in srgb,var(--cyan) 12%,var(--panel));\n  color:var(--cyan);border-color:color-mix(in srgb,var(--cyan) 28%,var(--line));\n}\n.eat-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}\n.eat-view{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}\n.eat-view[hidden]{display:none!important}\n.eat-msgs{flex:1;min-height:0;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px;scroll-behavior:smooth}\n.eat-msg{max-width:92%;display:flex;flex-direction:column;gap:5px}\n.eat-msg.user{align-self:flex-end}\n.eat-msg.assistant,.eat-msg.error{align-self:flex-start}\n.eat-bubble{\n  padding:10px 13px;border-radius:14px;font-size:13.5px;line-height:1.58;\n  word-wrap:break-word;overflow-wrap:anywhere;\n}\n.eat-msg.user .eat-bubble{\n  background:var(--blue);color:#fff;border-bottom-right-radius:4px;\n}\n.eat-msg.assistant .eat-bubble{\n  background:var(--panel2,var(--panel-2,#edf3fb));color:var(--ink);\n  border:1px solid var(--line);border-bottom-left-radius:4px;\n}\n.eat-msg.error .eat-bubble{\n  background:color-mix(in srgb,var(--red,#d63f3f) 11%,var(--panel));\n  color:var(--ink);border:1px solid color-mix(in srgb,var(--red,#d63f3f) 38%,var(--line));\n}\n.eat-bubble p{margin:0 0 8px}.eat-bubble p:last-child{margin-bottom:0}\n.eat-bubble ul,.eat-bubble ol{margin:4px 0 8px;padding-left:20px}\n.eat-bubble li{margin:2px 0}\n.eat-bubble code{font-family:ui-monospace,Consolas,monospace;font-size:12px;padding:1px 5px;border-radius:4px;background:color-mix(in srgb,var(--ink) 8%,transparent)}\n.eat-bubble pre{margin:6px 0;padding:9px 10px;border-radius:8px;overflow-x:auto;background:color-mix(in srgb,var(--ink) 8%,var(--panel));font-size:12px}\n.eat-bubble pre code{padding:0;background:transparent}\n.eat-bubble blockquote{margin:6px 0;padding:4px 10px;border-left:3px solid var(--blue);color:var(--muted)}\n.eat-bubble h4,.eat-bubble h5{margin:8px 0 4px;font-size:13.5px}\n.eat-bubble mjx-container{max-width:100%;overflow-x:auto;overflow-y:hidden}\n.eat-msg-actions{display:flex;gap:6px;flex-wrap:wrap}\n.eat-mini-btn{\n  border:1px solid var(--line);background:var(--panel);color:var(--muted);\n  border-radius:6px;padding:3px 8px;font-size:11px;font-weight:650;cursor:pointer;\n}\n.eat-mini-btn:hover{color:var(--ink);border-color:var(--blue)}\n.eat-chips{\n  display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px 4px;\n  border-top:1px solid var(--line);background:var(--panel);\n}\n.eat-chip{\n  border:1px solid var(--line);background:var(--panel2,var(--panel-2,#edf3fb));color:var(--ink);\n  border-radius:999px;padding:5px 10px;font-size:11.5px;font-weight:650;cursor:pointer;\n  transition:border-color .15s,background .15s,color .15s;\n}\n.eat-chip:hover{border-color:var(--blue);color:var(--blue)}\n.eat-chip.highlight{\n  border-color:color-mix(in srgb,var(--cyan) 45%,var(--line));\n  background:color-mix(in srgb,var(--cyan) 10%,var(--panel));\n  color:var(--cyan);\n}\n.eat-composer{\n  padding:8px 12px 10px;background:var(--panel);display:flex;flex-direction:column;gap:8px;\n}\n.eat-input-row{display:flex;gap:8px;align-items:flex-end}\n.eat-input{\n  flex:1;min-height:40px;max-height:110px;resize:none;padding:9px 11px;\n  border-radius:11px;border:1px solid var(--line);\n  background:var(--panel2,var(--panel-2,#edf3fb));color:var(--ink);\n  font:13.5px/1.45 Inter,system-ui,sans-serif;\n}\n.eat-input:focus{outline:2px solid var(--blue);outline-offset:1px}\n.eat-send{\n  flex:none;height:40px;padding:0 15px;border:0;border-radius:11px;cursor:pointer;\n  background:var(--blue);color:#fff;font:700 13px/1 Inter,system-ui,sans-serif;\n}\n.eat-send:hover{filter:brightness(1.08)}\n.eat-send.stop{background:var(--red,#d63f3f)}\n.eat-foot{\n  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;\n  font-size:11px;color:var(--muted);\n}\n.eat-mode-seg{\n  display:inline-flex;padding:2px;border-radius:8px;\n  background:var(--panel2,var(--panel-2,#edf3fb));border:1px solid var(--line);\n}\n.eat-mode-btn{\n  border:0;background:transparent;color:var(--muted);padding:4px 9px;border-radius:6px;\n  font-size:11px;font-weight:700;cursor:pointer;\n}\n.eat-mode-btn[aria-pressed=\"true\"]{background:var(--blue);color:#fff}\n.eat-scroll-pane{flex:1;min-height:0;overflow-y:auto;padding:15px;display:flex;flex-direction:column;gap:12px}\n.eat-field{display:flex;flex-direction:column;gap:5px}\n.eat-field label{font-size:12px;font-weight:700;color:var(--ink)}\n.eat-field small{font-size:11.5px;color:var(--muted);line-height:1.45}\n.eat-field input[type=\"password\"],.eat-field input[type=\"text\"],.eat-field select{\n  width:100%;padding:9px 10px;border-radius:9px;border:1px solid var(--line);\n  background:var(--panel2,var(--panel-2,#edf3fb));color:var(--ink);font-size:13px;\n}\n.eat-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.eat-btn{\n  border:1px solid var(--line);background:var(--panel2,var(--panel-2,#edf3fb));color:var(--ink);\n  padding:8px 12px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;\n}\n.eat-btn:hover{border-color:var(--blue)}\n.eat-btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}\n.eat-btn.danger{color:var(--red,#d63f3f);border-color:color-mix(in srgb,var(--red,#d63f3f) 38%,var(--line))}\n.eat-check{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.4;cursor:pointer}\n.eat-check input{margin-top:3px;accent-color:var(--blue)}\n.eat-status{\n  padding:9px 11px;border-radius:9px;font-size:12.5px;line-height:1.45;\n  background:var(--panel2,var(--panel-2,#edf3fb));border:1px solid var(--line);color:var(--ink);\n}\n.eat-status.ok{border-color:var(--green);color:var(--green)}\n.eat-status.err{border-color:var(--red,#d63f3f);color:var(--red,#d63f3f)}\n.eat-hist-item{\n  padding:10px 12px;border-radius:10px;border:1px solid var(--line);\n  background:var(--panel2,var(--panel-2,#edf3fb));display:flex;flex-direction:column;gap:6px;\n}\n.eat-hist-item strong{font-size:13px;color:var(--ink)}\n.eat-hist-item small{font-size:11px;color:var(--muted)}\n.eat-typing{display:inline-flex;gap:4px;align-items:center;padding:2px 0}\n.eat-typing i{width:6px;height:6px;border-radius:50%;background:var(--blue);opacity:.4;animation:eatDot 1.1s infinite}\n.eat-typing i:nth-child(2){animation-delay:.18s}\n.eat-typing i:nth-child(3){animation-delay:.36s}\n@keyframes eatDot{0%,80%,100%{opacity:.25;transform:scale(.85)}40%{opacity:1;transform:scale(1.15)}}\n@media(max-width:640px){\n  .eat-panel,.eat-panel.wide{left:0!important;top:0!important;right:0!important;bottom:0!important;width:100vw;height:100dvh;border-radius:0}\n  .eat-launch{right:14px;bottom:14px;padding:10px 14px;font-size:13px}\n}\n@media print{.eat-root{display:none!important}}\n\n.eat-action-btn{\n  display:inline-flex;\n  align-items:center;\n  gap:6px;\n  margin:8px 6px 2px 0;\n  padding:6px 11px;\n  border-radius:9px;\n  border:1px solid rgba(33,102,209,.35);\n  background:rgba(33,102,209,.10);\n  color:var(--blue, #1d4ed8);\n  font-size:.80rem;\n  font-weight:700;\n  cursor:pointer;\n  transition:background .15s, transform .12s;\n}\n.eat-action-btn:hover{ background:rgba(33,102,209,.18); transform:translateY(-1px); }\nbody.dark .eat-action-btn{\n  background:rgba(110,168,255,.15);\n  color:#93c5fd;\n  border-color:rgba(110,168,255,.35);\n}\n.eat-quiz-ask-btn{\n  margin-top:8px;\n  display:inline-flex;\n  align-items:center;\n  gap:6px;\n  padding:5px 10px;\n  border-radius:8px;\n  border:1px solid rgba(124,58,237,.32);\n  background:rgba(124,58,237,.09);\n  color:var(--purple, #6d28d9);\n  font-size:.78rem;\n  font-weight:700;\n  cursor:pointer;\n}\n.eat-quiz-ask-btn:hover{ background:rgba(124,58,237,.17); }\nbody.dark .eat-quiz-ask-btn{\n  background:rgba(182,156,255,.14);\n  color:#d8b4fe;\n  border-color:rgba(182,156,255,.34);\n}\n\n.eat-root{--ink:#172640;--muted:#506581;--line:#cbd9eb;--panel:#fff;--panel2:#eef4fb;--panel-2:#eef4fb;--blue:#195ac5;--cyan:#097c83;--green:#096e61;--purple:#7245a4;--red:#b52349;font:14px/1.5 system-ui,sans-serif}\nbody.dark .eat-root,[data-theme=\"dark\"] .eat-root{--ink:#eef5ff;--muted:#b5c7db;--line:#415674;--panel:#142236;--panel2:#1c3049;--panel-2:#1c3049;--blue:#8ebcff;--cyan:#6ddddd;--green:#65d6bb;--purple:#c7b5fc;--red:#ffa6ad}\n.eat-root *{box-sizing:border-box}\n.eat-root .eat-bubble{font:15px/1.5 Georgia,serif;overflow-wrap:anywhere}\n.eat-root .eat-bubble p{font:inherit;color:inherit}\n.eat-root .eat-panel{height:min(660px,100dvh - 28px)}\n.eat-root .eat-chips{max-height:110px;overflow:auto}\n.eat-root .eat-input{min-width:0}\n.eat-root [hidden]{display:none!important}\n@media(max-width:540px){.eat-root .eat-panel{inset:auto 12px 12px;width:calc(100vw - 24px)}.eat-root .eat-icon-btn{min-width:26px;padding:3px}}\n@media print{.eat-root{display:none!important}}\n.eat-root{ font-family:system-ui,sans-serif; }\n.eat-launch{\n  background:linear-gradient(135deg, var(--blue), var(--cyan)) !important;\n  color:#ffffff !important;\n  box-shadow:0 10px 24px rgba(14,106,94,.28) !important;\n}\nbody.dark .eat-launch{ color:#0c1722 !important; }\n.eat-head{ background:linear-gradient(135deg, #0d4f47, #146a6e) !important; }\n.eat-bubble{ font-family:Georgia,serif; font-size:15px; line-height:1.55; }\n.eat-msg.user .eat-bubble{ background:var(--blue) !important; color:#ffffff !important; }\nbody.dark .eat-msg.user .eat-bubble{ color:#0c1722 !important; }\n.eat-chip{ font-family:system-ui,sans-serif; font-size:12px; }\n.eat-chip.highlight{\n  border-color:color-mix(in srgb, var(--blue) 45%, transparent) !important;\n  color:var(--blue) !important;\n  background:color-mix(in srgb, var(--blue) 10%, transparent) !important;\n}\n.eat-send,\n.eat-btn-primary{\n  background:var(--blue) !important;\n  border-color:var(--blue) !important;\n  color:#ffffff !important;\n}\nbody.dark .eat-send,\nbody.dark .eat-btn-primary{ color:#0c1722 !important; }\n.eat-quiz-ask-btn,\n.eat-action-btn{\n  font-family:system-ui,sans-serif;\n  font-size:12.5px;\n  color:var(--blue);\n  background:color-mix(in srgb, var(--blue) 10%, transparent);\n  border-color:color-mix(in srgb, var(--blue) 32%, transparent);\n}\n.eat-root .eat-launch{background:linear-gradient(135deg,#0d645a,#14777b)!important;color:white!important}.eat-root .eat-head{position:static;flex:none}.eat-root .eat-bubble p{line-height:inherit}.eat-root .eat-head-btns{flex-shrink:0}.eat-root .eat-send{font-size:14px}";
 document.head.appendChild(style);
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const SETTINGS_KEY = 'electronic_circuits_ai_settings_v1';

const CHATS_KEY = 'electronic_circuits_ai_chats_v1';
const LAUNCH_POS_KEY = 'electronic_circuits_ai_launch_pos_v1';
const PANEL_POS_KEY = 'electronic_circuits_ai_panel_pos_v1';

const DEFAULT_MODELS = [
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview (Recommended · Fast)' },
  { id: 'gemini-3.1-flash-lite-preview', label: 'Gemini 3.1 Flash-Lite Preview (Fastest)' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (Deep Reasoning)' },
  { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro Preview (Reasoning)' },
  { id: 'gemini-flash-latest', label: 'Gemini Flash Latest (Auto-updated alias)' },
  { id: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest (Auto-updated alias)' },
  { id: 'gemini-pro-latest', label: 'Gemini Pro Latest (Auto-updated alias)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Legacy)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Legacy)' }
];

const DEFAULTS = {
  apiKey: '',
  model: 'gemini-3-flash-preview',
  temperature: 0.5,
  maxTokens: 2048,
  mode: 'socratic',
  remember: false
};

function safeParse(raw, fb){ try{ return raw ? JSON.parse(raw) : fb; }catch(_){ return fb; } }

function loadSettings(){
  return Object.assign({}, DEFAULTS, window.ElectronicCircuitsEval.loadAiSettings());
}
async function saveSettings(next){
  const E=window.ElectronicCircuitsEval;
  return (E.saveTutorSettings||E.saveAiSettings)({
    apiKey:String(next.apiKey||'').trim(),model:next.model||DEFAULTS.model,
    temperature:Number(next.temperature??DEFAULTS.temperature),
    maxTokens:Number(next.maxTokens??DEFAULTS.maxTokens),
    mode:next.mode==='explain'?'explain':'socratic',remember:!!next.remember
  });
}
function keyStatus(){
  if(!settings.apiKey)return 'No key saved';
  if(settings._storageFallback==='memory')return 'This page only';
  return settings.remember?'Saved locally':'Session only';
}

function loadChats(){
  try {
    const arr = safeParse(localStorage.getItem(CHATS_KEY), []);
    return Array.isArray(arr) ? arr.map(c=>{
      if(!c?.modKey || c.id || !Array.isArray(c.messages))return c;
      return {...c,id:'legacy_'+c.modKey,modId:c.modKey,modTitle:c.title,updatedAt:null};
    }) : [];
  } catch(_){ return []; }
}

function saveChats(arr){
  try { localStorage.setItem(CHATS_KEY, JSON.stringify(arr.slice(0, 40))); } catch(_){}
}

/* ---------- Context & Live Studio State Capture ---------- */
function extractCleanText(el, maxChars){
  if(!el) return '';
  const clone = el.cloneNode(true);
  // Restore MathJax containers to raw TeX if available
  try {
    if(window.MathJax && window.MathJax.startup && window.MathJax.startup.document && window.MathJax.startup.document.getMathItemsWithin){
      const liveItems = window.MathJax.startup.document.getMathItemsWithin(el);
      const cloneContainers = clone.querySelectorAll('mjx-container');
      liveItems.forEach((item, idx)=>{
        const node = cloneContainers[idx];
        if(node && item && typeof item.math === 'string'){
          const tex = item.display ? '\\[' + item.math + '\\]' : '\\(' + item.math + '\\)';
          node.replaceWith(document.createTextNode(' ' + tex + ' '));
        }
      });
    }
  } catch(_){}
  clone.querySelectorAll('script,style,svg,canvas,iframe,button,select,input,textarea,[contenteditable],.ece-sec-nb,.eat-root,.visual-tools,.figure-tools').forEach(n=>n.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim().slice(0, maxChars);
}

function captureStudioState(activeView){
  if(!activeView) return null;
  // Prefer our new synchronized Physics Animation Studios (.m2-studio, .m4-studio, .m6-studio)
  const studios = [...activeView.querySelectorAll('.m2-studio, .m4-studio, .m6-studio')];
  let chosen = null;
  const midY = Math.min(window.innerHeight * 0.45, 380);
  for(const st of studios){
    const r = st.getBoundingClientRect();
    if(r.bottom > 40 && r.top < window.innerHeight - 40){
      chosen = st;
      if(r.top <= midY && r.bottom >= midY) break;
    }
  }
  if(!chosen && studios.length) chosen = studios[0];

  if(chosen){
    const titleEl = chosen.querySelector('h4');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g,' ').trim() : 'Physics Animation Studio';
    const activeLensBtn = chosen.querySelector('[data-lens][aria-pressed="true"]');
    const lens = activeLensBtn ? activeLensBtn.textContent.trim() : 'Split';
    const activePresets = [...chosen.querySelectorAll('.m2-chip-btn[aria-pressed="true"], .m4-chip-btn[aria-pressed="true"], .m6-chip-btn[aria-pressed="true"]')]
      .map(b => b.textContent.replace(/\s+/g,' ').trim());
    const sliders = [...chosen.querySelectorAll('label.m2-slider-wrap, label.m4-slider-wrap, label.m6-slider-wrap')].map(lbl=>{
      const spans = lbl.querySelectorAll('span');
      const k = spans[0] ? spans[0].textContent.replace(/\s+/g,' ').trim() : 'Control';
      const v = spans[spans.length - 1] ? spans[spans.length - 1].textContent.trim() : '';
      return k + ' = ' + v;
    });
    const metrics = [...chosen.querySelectorAll('.m2-metric, .m4-metric, .m6-metric')].map(m=>{
      const sp = m.querySelector('span');
      const st = m.querySelector('strong');
      return (sp ? sp.textContent.replace(/\s+/g,' ').trim() : '') + ': ' + (st ? st.textContent.trim() : '');
    });
    const capEl = chosen.querySelector('.m2-studio-caption, .m4-studio-caption, .m6-studio-caption');
    const caption = capEl ? capEl.textContent.trim() : '';
    const metaphorEl = chosen.querySelector('.m2-studio-metaphor-bar, .m4-studio-metaphor-bar, .m6-studio-metaphor-bar');
    const metaphor = metaphorEl ? metaphorEl.textContent.replace(/^Metaphor\s*/i,'').replace(/\s+/g,' ').trim() : '';
    const presetActions = [...chosen.querySelectorAll('.m2-chip-btn, .m4-chip-btn, .m6-chip-btn')].slice(0, 8).map(b=>{
      const attr = [...b.attributes].find(a => /^data-(lat|tr|jn|di|th|pi|xf|ld|ex|ea)-/.test(a.name));
      return attr ? { label: b.textContent.replace(/\s+/g,' ').trim(), selector: '[' + attr.name + '="' + attr.value + '"]' } : null;
    }).filter(Boolean);
    return {
      studioId: chosen.id || '',
      title,
      shortBadge: title.split(':')[0].slice(0, 36) + (metrics[0] ? ' · ' + metrics[0].split(': ').pop() : ''),
      lens,
      activePresets,
      sliders,
      metrics,
      metaphor,
      caption,
      presetActions
    };
  }

  // Fallback: capture existing module simulator meters/sliders if present
  const sim = activeView.querySelector('.sim-layout, .sim-shell');
  if(sim){
    const meters = [...sim.querySelectorAll('.meter')].map(m=>{
      const sm = m.querySelector('small,span');
      const st = m.querySelector('strong');
      return (sm ? sm.textContent.trim() : '') + ': ' + (st ? st.textContent.trim() : '');
    });
    const ctrls = [...sim.querySelectorAll('.control-group')].map(g=>{
      const l = g.querySelector('label');
      const v = g.querySelector('.value');
      return (l ? l.textContent.replace(/\s+/g,' ').trim() : '') + ' = ' + (v ? v.textContent.trim() : '');
    });
    if(meters.length || ctrls.length){
      return {
        title: 'Interactive Laboratory',
        shortBadge: meters[0] ? 'Lab · ' + meters[0] : 'Interactive Laboratory',
        lens: 'Physics',
        activePresets: [],
        sliders: ctrls.slice(0, 8),
        metrics: meters.slice(0, 6),
        metaphor: '',
        caption: ''
      };
    }
  }
  return null;
}

function captureSectionProblemState(activeView){
  if(!activeView) return null;
  const nb = activeView.querySelector('.ece-sec-nb');
  if(!nb) return null;
  const titleEl = nb.querySelector('.ece-sec-nb-title');
  const promptEl = nb.querySelector('.ece-sec-nb-prompt');
  const editorEl = nb.querySelector('.ece-nb-editor');
  const snapEl = nb.querySelector('.ece-sec-nb-snap');
  const title = titleEl ? titleEl.textContent.replace(/\s+/g,' ').trim() : 'Section Notebook Problem';
  const prompt = nb.dataset.tutorPrompt || (promptEl ? extractCleanText(promptEl, 2500) : '');
  let draft = '';
  if(editorEl){
    const edClone = editorEl.cloneNode(true);
    edClone.querySelectorAll('.ece-nb-eq[data-latex]').forEach(eq=>{
      const latex = eq.getAttribute('data-latex') || '';
      eq.replaceWith(document.createTextNode(' \\(' + latex + '\\) '));
    });
    edClone.querySelectorAll('br').forEach(br=>br.replaceWith(document.createTextNode('\n')));
    edClone.querySelectorAll('p,div,li,tr').forEach(b=>b.appendChild(document.createTextNode('\n')));
    draft = (edClone.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
  }
  const snapshot = (snapEl && snapEl.style.display !== 'none') ? snapEl.textContent.replace(/\s+/g,' ').trim().slice(0, 500) : '';
  const topics = [...nb.querySelectorAll('.ece-nb-tp')].map(tp=>tp.textContent.replace(/\s+/g,' ').trim()).filter(Boolean);
  let expectedUnits = '';
  try {
    if(nb.dataset.eceExpectedChecks){
      const arr = JSON.parse(nb.dataset.eceExpectedChecks);
      if(Array.isArray(arr)){
        expectedUnits = arr.map(c => (c.fields || []).map((f, i) => `${f} (${(c.units && c.units[i]) || 'unitless'})`).join(', ')).filter(Boolean).join(' ; ');
      }
    }
  } catch(_){}
  return { title, prompt, draft, snapshot, topics, expectedUnits };
}

function capturePoeFallback(activeView){
  if(!activeView) return null;
  const cards = [...activeView.querySelectorAll('.ece-poe')];
  const card = cards.find(c=>{const r=c.getBoundingClientRect();return r.height && r.top<innerHeight && r.bottom>0;}) || cards[0];
  if(!card) return null;
  const title = card.querySelector('.ece-poe-title')?.textContent?.trim() || 'POE Challenge';
  const prompt = extractCleanText(card.querySelector('.ece-poe-q'), 600);
  const sel = card.querySelector('.ece-poe-opt.selected');
  const studentChoice = sel ? extractCleanText(sel,500) : '';
  const observed = Boolean(card.querySelector('.ece-poe-rubric.show'));
  const refEl = card.querySelector('.ece-poe-ref');
  const studentExplanation = refEl ? refEl.value.trim().slice(0, 800) : '';
  return { title, prompt, studentChoice, observed, studentExplanation };
}

function captureContext(){
  const activeView = document.querySelector('section.view.active,section.chapter.is-active') || document.querySelector('.view.active,.chapter.is-active') || document.querySelector('main') || document.body;
  const h2 = activeView.querySelector('h1,h2');
  const sectionTitle = h2 ? h2.textContent.replace(/\s+/g,' ').trim() : MOD_TITLE;
  // Find nearest visible h3/h4 above viewport mid
  let subTitle = '';
  const heads = [...activeView.querySelectorAll('h3, h4')];
  const cutoff = Math.min(window.innerHeight * 0.42, 360);
  for(const hd of heads){
    if(hd.closest('.eat-root') || hd.closest('.ece-sec-nb')) continue;
    const r = hd.getBoundingClientRect();
    if(r.height > 0 && r.top <= cutoff) subTitle = hd.textContent.replace(/\s+/g,' ').trim();
  }
  const studio = captureStudioState(activeView);
  const poe = (typeof window.__electronic_circuitsGetPoeState === 'function') ? window.__electronic_circuitsGetPoeState(activeView) || capturePoeFallback(activeView) : capturePoeFallback(activeView);
  const sectionProblem = captureSectionProblemState(activeView);
  const telemetry=!studio&&window.ElectronicCircuitsEval?.captureSectionTelemetry?.(activeView)?.summary;
  const excerpt = extractCleanText(activeView, 5500)+(telemetry?'\nSimulation: '+telemetry:'');
  return {sectionTitle, subTitle, studio, poe, sectionProblem, excerpt};
}

function buildSystemPrompt(ctx, mode){
  const lines = [
    `You are the Electronic Circuits AI Tutor for "${MOD_TITLE}" (Old Dominion University, textbook: ${SEDRA_CH}).`,
    'You help undergraduate electrical and computer engineering students build deep intuition using visual metaphors, interactive animations, and exact Sedra & Smith equations.',
    '',
    mode === 'socratic'
      ? 'TUTORING STYLE (SOCRATIC): Teach Socratically. Give concise conceptual hints and ask 1 or 2 focused guiding questions instead of giving the full solution or final numerical answer, unless the student explicitly asks for the complete solution. End with one short check-for-understanding question.'
      : 'TUTORING STYLE (EXPLAIN): Explain directly and clearly using Sedra & Smith equations, physical intuition, and a brief numerical example when helpful. End by suggesting one quick experiment the student can try on the active animation sliders.',
    '',
    'FORMATTING & GUARDRAILS:',
    '1. Ground every answer in the active Electronic Circuits section and Sedra & Smith notation (e.g., V_0/V_bi, V_D, V_T, V_GS, V_t, V_OV, k_n, lambda, v_BE, v_BC, v_CE, beta, alpha, V_A, r_o).',
    '2. Write ALL math in LaTeX using \\(...\\) for inline math and \\[...\\] for display equations. NEVER use dollar-sign $ delimiters.',
    '3. Keep responses concise (usually under 200 words), structured with short paragraphs or bullets and **bold** key terms.',
    '4. When live simulation/studio controls and readouts are provided below, interpret the student\'s ACTUAL current numbers and connect to the studio\'s visual metaphor. Never invent measurements.',
    '5. If asked something unrelated to Electronic Circuits / electronics, briefly note it and steer back to the current topic.',
    '6. Actively prevent the #1 Electronic Circuits exam confusion: MOSFET Saturation (high V_DS >= V_OV, amplifier current valve) corresponds to BJT Forward-Active, whereas BJT Saturation (low v_CE ~ 0.2 V, both junctions forward biased, i_C < beta*i_B) corresponds to MOSFET Deep Triode.',
    '7. When recommending an experiment on the active Physics Studio, you may end with ONE clickable action tag in exact format [[ACTION:Short Label|selector]] using one of the Available Studio Preset Selectors listed below.'
  ];
  lines.push('', '=== CURRENT PAGE CONTEXT ===');
  lines.push(`Module: ${MOD_TITLE}`);
  lines.push(`Active Section: ${ctx.sectionTitle}${ctx.subTitle ? ' > ' + ctx.subTitle : ''}`);
  if(ctx.studio){
    lines.push('', '=== ACTIVE INTERACTIVE PHYSICS STUDIO STATE ===');
    lines.push(`Studio: ${ctx.studio.title} (View Lens: ${ctx.studio.lens})`);
    if(ctx.studio.metaphor) lines.push(`Visual Metaphor: ${ctx.studio.metaphor}`);
    if(ctx.studio.activePresets.length) lines.push(`Active Presets/Toggles: ${ctx.studio.activePresets.join(', ')}`);
    if(ctx.studio.sliders.length) lines.push(`Live Sliders: ${ctx.studio.sliders.join(' | ')}`);
    if(ctx.studio.metrics.length) lines.push(`Live Readouts: ${ctx.studio.metrics.join(' | ')}`);
    if(ctx.studio.caption) lines.push(`Studio Caption: ${ctx.studio.caption}`);
    if(ctx.studio.presetActions && ctx.studio.presetActions.length){
      lines.push('Available Studio Preset Selectors: ' + ctx.studio.presetActions.map(a => a.label + ' => ' + a.selector).join(' ; '));
    }
  }
  if(ctx.poe){
    lines.push('', '=== ACTIVE POE (PREDICT-OBSERVE-EXPLAIN) CHALLENGE ===');
    lines.push('Challenge: ' + ctx.poe.title);
    lines.push('Prompt: ' + ctx.poe.prompt);
    if(ctx.poe.studentChoice) lines.push('Student Prediction: ' + ctx.poe.studentChoice);
    lines.push('Experiment Observed: ' + (ctx.poe.observed ? 'Yes' : 'Not yet'));
    if(ctx.poe.studentExplanation) lines.push('Student Explanation: ' + ctx.poe.studentExplanation);
  }
  if(ctx.sectionProblem){
    lines.push('', '=== ACTIVE SECTION PROBLEM & STUDENT WORK ===');
    lines.push('Notebook: ' + ctx.sectionProblem.title);
    if(ctx.sectionProblem.prompt) lines.push('Problem Prompt: ' + ctx.sectionProblem.prompt);
    if(ctx.sectionProblem.snapshot) lines.push('Captured Simulation Data: ' + ctx.sectionProblem.snapshot);
    if(ctx.sectionProblem.topics && ctx.sectionProblem.topics.length) lines.push('Required Topics Status: ' + ctx.sectionProblem.topics.join(' | '));
    if(ctx.sectionProblem.expectedUnits) lines.push('Expected Result Fields & Units: ' + ctx.sectionProblem.expectedUnits);
    lines.push('Student Draft Answer: ' + (ctx.sectionProblem.draft ? ctx.sectionProblem.draft : '(No typed answer yet)'));
    lines.push('Guidance rule for Section Problem: Evaluate the student\'s actual draft against the problem prompt. Identify correct steps with evidence, flag the earliest specific error or missing step, and guide them to the next step without giving away the final answer unless they explicitly ask for the full solution in Explain mode.');
  }
  if(ctx.excerpt){
    lines.push('', '=== SECTION EXCERPT ===', ctx.excerpt);
  }
  return lines.join('\n');
}

/* ---------- Lightweight Markdown + LaTeX-Safe Renderer ---------- */
function escHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderMarkdown(raw){
  const stash = [];
  const hold = s => { const id = '@@EATSTASH' + stash.length + '@@'; stash.push(s); return id; };
  let txt = String(raw || '');
  // Stash fenced code blocks
  txt = txt.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_, lang, code) => hold('<pre><code>' + escHtml(code.trimEnd()) + '</code></pre>'));
  // Keep TeX intact when formatting Markdown.
  txt=txt.replace(/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(?<!\\)\$(?!\s)[^$\n]+?\$/g,m=>hold(window.ElectronicCircuitsEval.formatTutorFeedbackHtml(m)));
  // Safe clickable Studio experiment action tags: [[ACTION:Label|[data-xxx="yyy"]]]
  txt = txt.replace(/\[\[ACTION:([^|\]\n]{2,60})\|(\[data-[a-z0-9-]+="[^"\]\n]{1,30}"\])\]\]/g, (_, lbl, sel) =>
    hold('<button type="button" class="eat-action-btn" data-eat-act="' + escHtml(sel) + '">▶ ' + escHtml(lbl.trim()) + '</button>')
  );
  // Inline code
  txt = txt.replace(/`([^`\n]+)`/g, (_, c) => hold('<code>' + escHtml(c) + '</code>'));

  txt = escHtml(txt);
  // Headings, blockquotes, lists, paragraphs
  const lines = txt.split(/\r?\n/);
  const out = [];
  let inUl = false, inOl = false;
  const closeLists = () => {
    if(inUl){ out.push('</ul>'); inUl = false; }
    if(inOl){ out.push('</ol>'); inOl = false; }
  };
  const inlineFmt = s => s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

  for(const line of lines){
    const tr = line.trim();
    if(!tr){ closeLists(); continue; }
    if(/^#{1,4}\s+/.test(tr)){
      closeLists();
      out.push('<h4>' + inlineFmt(tr.replace(/^#{1,4}\s+/, '')) + '</h4>');
    } else if(/^&gt;\s?/.test(tr)){
      closeLists();
      out.push('<blockquote>' + inlineFmt(tr.replace(/^&gt;\s?/, '')) + '</blockquote>');
    } else if(/^[-*]\s+/.test(tr)){
      if(inOl){ out.push('</ol>'); inOl = false; }
      if(!inUl){ out.push('<ul>'); inUl = true; }
      out.push('<li>' + inlineFmt(tr.replace(/^[-*]\s+/, '')) + '</li>');
    } else if(/^\d+\.\s+/.test(tr)){
      if(inUl){ out.push('</ul>'); inUl = false; }
      if(!inOl){ out.push('<ol>'); inOl = true; }
      out.push('<li>' + inlineFmt(tr.replace(/^\d+\.\s+/, '')) + '</li>');
    } else if(/^---+$/.test(tr)){
      closeLists();
      out.push('<hr>');
    } else {
      closeLists();
      out.push('<p>' + inlineFmt(tr) + '</p>');
    }
  }
  closeLists();
  let html = out.join('');
  stash.forEach((val, idx)=>{ html = html.replace('@@EATSTASH' + idx + '@@', val); });
  return html;
}

function typesetNode(el){
  if(el && window.MathJax && window.MathJax.typesetPromise){
    try { window.MathJax.typesetPromise([el]).catch(()=>{}); } catch(_){}
  }
}

/* ---------- Google AI (Gemini) REST API Helpers ---------- */
function modelRank(id){
  const s = String(id || '').toLowerCase();
  const vm = s.match(/gemini-(\d+)(?:\.(\d+))?/);
  const ver = vm ? (parseInt(vm[1], 10) * 100 + parseInt(vm[2] || '0', 10) * 10) : (s.includes('latest') ? 350 : 100);
  const tier = /flash(?!-lite)/.test(s) ? 18 : (/flash-lite/.test(s) ? 14 : (/pro/.test(s) ? 16 : 10));
  const penalty = /exp/.test(s) ? -6 : (/2\.5-flash$/.test(s) ? -25 : 0);
  return ver + tier + penalty;
}

async function fetchGeminiModels(apiKey){
  const res = await fetch(`${API_BASE}/models?pageSize=200`, {
    headers: { 'x-goog-api-key': apiKey }
  });
  if(!res.ok){
    const errTxt = await res.text().catch(()=>'');
    throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 180) || res.statusText}`);
  }
  const data = await res.json();
  const seen = new Set();
  const list = [];
  for(const m of (data.models || [])){
    if(!Array.isArray(m.supportedGenerationMethods) || !m.supportedGenerationMethods.includes('generateContent')) continue;
    const id = (m.name || '').replace(/^models\//, '');
    if(!/gemini/i.test(id) || /(embed|image|tts|audio|live|vision|aqa|robotics|computer|imagen|veo)/i.test(id)) continue;
    if(seen.has(id)) continue;
    seen.add(id);
    const disp = m.displayName && m.displayName !== id ? `${m.displayName} (${id})` : id;
    list.push({ id, label: disp });
  }
  list.sort((a, b) => modelRank(b.id) - modelRank(a.id));
  return list.length ? list : DEFAULT_MODELS.slice();
}

async function testGeminiKey(apiKey, model){
  const url = `${API_BASE}/models/${encodeURIComponent(model || DEFAULTS.model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
      generationConfig: { maxOutputTokens: 16, temperature: 0 }
    })
  });
  if(!res.ok){
    const j = await res.json().catch(()=>null);
    const msg = j && j.error && j.error.message ? j.error.message : `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return true;
}

async function streamGeminiChat(settings, systemText, history, onChunk, signal){
  const model = settings.model || DEFAULTS.model;
  const url = `${API_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
  const contents = history
    .filter(m => !m.error && (m.role === 'user' || m.role === 'assistant'))
    .slice(-24)
    .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] }));

  const body = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig: {
      temperature: clampNum(settings.temperature, 0, 1, 0.5),
      maxOutputTokens: clampNum(settings.maxTokens, 256, 8192, 2048)
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.apiKey },
    body: JSON.stringify(body),
    signal
  });
  if(!res.ok){
    const j = await res.json().catch(()=>null);
    const detail = j && j.error && j.error.message ? j.error.message.split(settings.apiKey).join('[hidden]') : res.statusText;
    const err = new Error(`Google AI API error (${res.status}): ${detail}`);
    err.status = res.status;
    throw err;
  }
  if(!res.body || !res.body.getReader){
    const text = await res.text();
    onChunk(text);
    return text;
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder('utf-8');
  let buf = '';
  let full = '';
  let finishNote = '';

  while(true){
    const {value, done} = await reader.read();
    if(done && !buf.trim()) break;
    buf += done ? dec.decode()+'\n' : dec.decode(value, {stream: true});
    const parts = buf.split(/\r?\n/);
    buf = parts.pop() || '';
    for(const line of parts){
      const t = line.trim();
      if(!t.startsWith('data:')) continue;
      const payload = t.slice(5).trim();
      if(!payload || payload === '[DONE]') continue;
      let obj;
      try { obj = JSON.parse(payload); } catch(_){ continue; }
      if(obj.promptFeedback && obj.promptFeedback.blockReason){
        throw new Error('Response blocked by safety filter: ' + obj.promptFeedback.blockReason);
      }
      const cand = obj.candidates && obj.candidates[0];
      if(cand && cand.content && Array.isArray(cand.content.parts)){
        for(const p of cand.content.parts){
          if(!p.thought && typeof p.text === 'string') full += p.text;
        }
        onChunk(full);
      }
      if(cand && cand.finishReason && cand.finishReason !== 'STOP'){
        if(cand.finishReason === 'MAX_TOKENS') finishNote = '\n\n*(Answer reached length limit — increase Answer length in AI Setup if needed.)*';
        else if(cand.finishReason === 'SAFETY') finishNote = '\n\n*(Reply paused by safety filter.)*';
      }
    }
  }
  if(finishNote){ full += finishNote; onChunk(full); }
  return full || '(No text returned by model.)';
}

function clampNum(v, a, b, fb){
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : fb;
}

/* ---------- Build Floating UI ---------- */
const root = document.createElement('div');
root.className = 'eat-root';
root.innerHTML = `
<button type="button" class="eat-launch" id="eatLaunch" aria-expanded="false" aria-controls="eatPanel" title="Open Electronic Circuits AI Tutor (drag to move, double-click to reset)">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/></svg>
  <span>AI Tutor</span>
</button>
<section class="eat-panel" id="eatPanel" role="dialog" aria-label="Electronic Circuits AI Tutor" hidden>
  <header class="eat-head" id="eatHead">
    <div class="eat-title">
      <div class="eat-badge" aria-hidden="true">AI</div>
      <div class="eat-title-text">
        <strong>Electronic Circuits AI Tutor</strong>
        <small id="eatSubTitle"></small>
      </div>
    </div>
    <div class="eat-head-btns">
      <button type="button" class="eat-icon-btn" id="eatNewBtn" title="New chat" aria-label="New chat">＋</button>
      <button type="button" class="eat-icon-btn" id="eatHistBtn" title="Chat history" aria-label="Chat history" aria-pressed="false">◷</button>
      <button type="button" class="eat-icon-btn" id="eatSetBtn" title="AI setup (Google AI API key)" aria-label="AI setup" aria-pressed="false">⚙</button>
      <button type="button" class="eat-icon-btn" id="eatWideBtn" title="Expand / shrink panel" aria-label="Expand panel" aria-pressed="false">⇔</button>
      <button type="button" class="eat-icon-btn" id="eatCloseBtn" title="Close AI Tutor" aria-label="Close AI Tutor">✕</button>
    </div>
  </header>

  <div class="eat-context" id="eatContext"></div>

  <div class="eat-body">
    <!-- Chat View -->
    <div class="eat-view" id="eatChatView">
      <div class="eat-msgs" id="eatMsgs" aria-live="polite"></div>
      <div class="eat-chips" id="eatChips"></div>
      <div class="eat-composer">
        <div class="eat-input-row">
          <textarea class="eat-input" id="eatInput" rows="1" placeholder="Ask about this circuit, equation or simulation…"></textarea>
          <button type="button" class="eat-send" id="eatSend">Send</button>
        </div>
        <div class="eat-foot">
          <div class="eat-mode-seg" role="group" aria-label="Tutor style">
            <button type="button" class="eat-mode-btn" data-eat-mode="socratic" aria-pressed="true">Socratic hints</button>
            <button type="button" class="eat-mode-btn" data-eat-mode="explain" aria-pressed="false">Explain</button>
          </div>
          <span id="eatModelPill">Gemini · ready</span>
        </div>
      </div>
    </div>

    <!-- Setup View -->
    <div class="eat-view" id="eatSetupView" hidden>
      <div class="eat-scroll-pane">
        <div class="eat-field">
          <label for="eatKeyInput">Google AI Studio API key</label>
          <strong id="eatKeyStatus" role="status" style="color:var(--green);font-size:13px"></strong>
          <div class="eat-row">
            <input type="password" id="eatKeyInput" placeholder="AIza..." autocomplete="off" style="flex:1">
            <button type="button" class="eat-btn" id="eatToggleKey">Show</button>
          </div>
          <small>Your key stays strictly in your browser and is sent only to Google's Gemini API (<code>generativelanguage.googleapis.com</code>). Get a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio ↗</a>.</small>
        </div>
        <div class="eat-field">
          <label for="eatModelSel">Gemini Model</label>
          <div class="eat-row">
            <select id="eatModelSel" style="flex:1"></select>
            <button type="button" class="eat-btn" id="eatLoadModels">Load live models</button>
          </div>
          <div class="eat-row" id="eatCustomModelRow" hidden style="margin-top:4px">
            <input type="text" id="eatCustomModel" placeholder="Type any model ID, e.g. gemini-3.8-flash" autocomplete="off" style="flex:1">
          </div>
          <small>Click <b>Load live models</b> to fetch the exact newest Gemini models enabled on your API key, or choose <b>Custom model ID…</b>.</small>
        </div>
        <div class="eat-row">
          <div class="eat-field" style="flex:1;min-width:150px">
            <label for="eatTempInput">Creativity (<span id="eatTempVal">0.5</span>)</label>
            <input type="range" id="eatTempInput" min="0" max="1" step="0.1" value="0.5">
          </div>
          <div class="eat-field" style="flex:1;min-width:150px">
            <label for="eatMaxTokSel">Answer length</label>
            <select id="eatMaxTokSel">
              <option value="1024">Short (1024)</option>
              <option value="2048" selected>Medium (2048)</option>
              <option value="4096">Long (4096)</option>
              <option value="8192">Very long (8192)</option>
            </select>
          </div>
        </div>
        <small>Save locally stores the key in this browser profile. Use Session only on shared computers. Testing a connection does not save the key.</small>
        <div class="eat-row">
          <button type="button" class="eat-btn" id="eatTestBtn">Test connection</button>
          <button type="button" class="eat-btn primary" id="eatSaveBtn">Save locally</button>
          <button type="button" class="eat-btn" id="eatSessionBtn">Session only</button>
          <button type="button" class="eat-btn danger" id="eatRemoveBtn" hidden>Remove key</button>
        </div>
        <div class="eat-status" id="eatSetupStatus" hidden></div>
      </div>
    </div>

    <!-- History View -->
    <div class="eat-view" id="eatHistView" hidden>
      <div class="eat-scroll-pane">
        <div class="eat-row" style="justify-content:space-between">
          <strong style="font-size:13.5px">Saved Conversations</strong>
          <div class="eat-row">
            <button type="button" class="eat-mini-btn" id="eatExportMd">Export current (.md)</button>
            <button type="button" class="eat-mini-btn" id="eatExportJson">Export all (.json)</button>
          </div>
        </div>
        <div id="eatHistList" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>
    </div>
  </div>
</section>
`;
document.body.appendChild(root);

const ui = {
  launch: document.getElementById('eatLaunch'),
  panel: document.getElementById('eatPanel'),
  head: document.getElementById('eatHead'),
  subTitle: document.getElementById('eatSubTitle'),
  context: document.getElementById('eatContext'),
  chatView: document.getElementById('eatChatView'),
  setupView: document.getElementById('eatSetupView'),
  histView: document.getElementById('eatHistView'),
  msgs: document.getElementById('eatMsgs'),
  chips: document.getElementById('eatChips'),
  input: document.getElementById('eatInput'),
  send: document.getElementById('eatSend'),
  modelPill: document.getElementById('eatModelPill'),
  newBtn: document.getElementById('eatNewBtn'),
  histBtn: document.getElementById('eatHistBtn'),
  setBtn: document.getElementById('eatSetBtn'),
  wideBtn: document.getElementById('eatWideBtn'),
  closeBtn: document.getElementById('eatCloseBtn'),
  keyInput: document.getElementById('eatKeyInput'),
  toggleKey: document.getElementById('eatToggleKey'),
  modelSel: document.getElementById('eatModelSel'),
  customModelRow: document.getElementById('eatCustomModelRow'),
  customModel: document.getElementById('eatCustomModel'),
  loadModels: document.getElementById('eatLoadModels'),
  tempInput: document.getElementById('eatTempInput'),
  tempVal: document.getElementById('eatTempVal'),
  maxTokSel: document.getElementById('eatMaxTokSel'),
  sessionBtn: document.getElementById('eatSessionBtn'),
  testBtn: document.getElementById('eatTestBtn'),
  saveBtn: document.getElementById('eatSaveBtn'),
  removeBtn: document.getElementById('eatRemoveBtn'),
  setupStatus: document.getElementById('eatSetupStatus'),
  histList: document.getElementById('eatHistList'),
  exportMd: document.getElementById('eatExportMd'),
  exportJson: document.getElementById('eatExportJson')
};

ui.subTitle.textContent = MOD_TITLE;

let settings = loadSettings();
let chats = loadChats();
const previous=chats.find(c=>c?.modId===MOD_ID && c.id && Array.isArray(c.messages));
let currentChatId = previous?.id||null;
let messages = previous?.messages.slice()||[];
let activeSubView = 'chat',switchTimer;
let streaming = false;
let abortCtrl = null;
let lastCtx = captureContext();
let pollTimer = null;

let liveModelsCache = null;

function populateModels(list, selected){
  const norm = (list || []).map(x => typeof x === 'string' ? { id: x, label: x } : x);
  const byKey = new Map();
  for(const item of norm){ if(item && item.id && !byKey.has(item.id)) byKey.set(item.id, item); }
  for(const item of DEFAULT_MODELS){ if(!byKey.has(item.id)) byKey.set(item.id, item); }
  const sel = selected || DEFAULTS.model;
  const isKnown = byKey.has(sel);
  const opts = [...byKey.values()].map(m => `<option value="${escHtml(m.id)}">${escHtml(m.label)}</option>`);
  opts.push('<option value="__custom__">Custom model ID…</option>');
  ui.modelSel.innerHTML = opts.join('');
  if(isKnown){
    ui.modelSel.value = sel;
    if(ui.customModelRow) ui.customModelRow.hidden = true;
  } else {
    ui.modelSel.value = '__custom__';
    if(ui.customModelRow) ui.customModelRow.hidden = false;
    if(ui.customModel) ui.customModel.value = sel;
  }
}

function getSelectedModel(){
  if(ui.modelSel.value === '__custom__'){
    return (ui.customModel && ui.customModel.value.trim()) || DEFAULTS.model;
  }
  return ui.modelSel.value || DEFAULTS.model;
}

function syncSetupForm(){
  document.getElementById('eatKeyStatus').textContent=keyStatus();
  ui.keyInput.type='password';
  ui.toggleKey.textContent='Show';
  ui.keyInput.value = settings.apiKey || '';
  populateModels(liveModelsCache || DEFAULT_MODELS, settings.model);
  ui.tempInput.value = String(settings.temperature);
  ui.tempVal.textContent = Number(settings.temperature).toFixed(1);
  ui.maxTokSel.value = String(settings.maxTokens);

  ui.removeBtn.hidden = !settings.apiKey;
  ui.modelPill.textContent = settings.apiKey ? `${settings.model} · switch ⚙` : 'No API key — click ⚙';
  ui.modelPill.title=keyStatus()+' · '+settings.model;
  ui.modelPill.style.cursor = 'pointer';
  document.querySelectorAll('[data-eat-mode]').forEach(b=>
    b.setAttribute('aria-pressed', String(b.dataset.eatMode === settings.mode))
  );
}

function showSetupStatus(text, kind=''){
  ui.setupStatus.hidden = !text;
  ui.setupStatus.className = 'eat-status' + (kind ? ' ' + kind : '');
  ui.setupStatus.textContent = text;
}

function setSubView(name){
  clearTimeout(switchTimer);
  activeSubView = name;
  ui.chatView.hidden = name !== 'chat';
  ui.setupView.hidden = name !== 'setup';
  ui.histView.hidden = name !== 'history';
  ui.setBtn.setAttribute('aria-pressed', String(name === 'setup'));
  ui.histBtn.setAttribute('aria-pressed', String(name === 'history'));
  if(name === 'setup'){syncSetupForm();showSetupStatus('');ui.setupView.querySelector('.eat-scroll-pane').scrollTop=0;}
  if(name === 'history') renderHistory();
}

function refreshContext(){
  lastCtx = captureContext();
  const secLabel = lastCtx.sectionTitle + (lastCtx.subTitle && lastCtx.subTitle !== lastCtx.sectionTitle ? ' › ' + lastCtx.subTitle : '');
  let html = `<span class="eat-ctx-pill" title="${escHtml(secLabel)}">Viewing: ${escHtml(secLabel.slice(0, 48))}</span>`;
  if(lastCtx.studio){
    html += `<span class="eat-ctx-pill lab" title="${escHtml(lastCtx.studio.title)}">${escHtml(lastCtx.studio.shortBadge)}</span>`;
  }
  ui.context.innerHTML = html;
  renderChips();
}

const MISCONCEPTION_BY_STUDIO = {
  'm2-studio-lattice': { label: 'Why is doped silicon still neutral?', prompt: 'Explain why n-type silicon is electrically neutral even though it has billions of extra free electrons, and connect it to the fixed P+ ions in Studio 2.1.' },
  'm2-studio-transport': { label: 'Why is e⁻ current opposite e⁻ motion?', prompt: 'Why does electron drift current J_{n,drift} point in the same direction as E even though electrons move opposite to E? Use my current Studio 2.2 arrows.' },
  'm2-studio-junction': { label: 'Why is net current 0 at equilibrium?', prompt: 'At V_D = 0 in Studio 2.3, why is net current zero when both drift and diffusion are nonzero? What role do the fixed depletion ions play?' },
  'm2-studio-diode': { label: 'Why does +60 mV give 10× current?', prompt: 'Derive the ~60 mV/decade rule from Sedra’s diode equation and show how it appears on my current Studio 2.4 curve.' },
  'm4-studio-threshold': { label: 'What happens between 0 and V_t?', prompt: 'In Studio 4.1, when 0 < V_GS < V_t, why is there a depletion region of fixed ions instead of a conducting electron channel?' },
  'm4-studio-pinchoff': { label: 'Why doesn’t pinch-off stop I_D?', prompt: 'If the channel pinches off at the drain in Studio 4.2, why does drain current I_D keep flowing instead of dropping to zero?' },
  'm4-studio-transfer': { label: 'MOSFET vs. BJT Saturation?', prompt: 'Compare MOSFET Saturation in Studio 4.3 with BJT Saturation in Module 6 so I never mix them up on an exam.' },
  'm6-studio-landscape': { label: 'Why does i_C < β·i_B in BJT Sat?', prompt: 'Using the Emitter–Base–Collector canyon metaphor in Studio 6.1, explain why forward-biasing the CB junction breaks i_C = β·i_B.' },
  'm6-studio-exponential': { label: 'Why v_BE-controlled, not i_B?', prompt: 'Explain physically why the BJT in Studio 6.2 is fundamentally controlled by v_BE (exponentially) even though we often write i_C = β·i_B.' },
  'm6-studio-early': { label: 'Why does higher v_CE shrink W_eff?', prompt: 'In Studio 6.3, explain how higher v_CE narrows the effective base width W_eff and why the output lines extrapolate back to −V_A.' }
};

function renderChips(){
  const misc = lastCtx.studio && MISCONCEPTION_BY_STUDIO[lastCtx.studio.studioId];
  const chips = [
    ...(cfg.chips||[]).map(label=>({label,prompt:label})),
    ...(lastCtx.studio ? [{ label: 'Explain my current simulation', prompt: 'Look at my current physics studio slider values and readouts, and explain what is happening physically right now.', hl: true }] : []),
    ...(lastCtx.sectionProblem ? [lastCtx.sectionProblem.draft
      ? { label: 'Check my section draft', prompt: 'Review my current Section Notebook draft for this section problem. Tell me what is right so far, flag any earliest error or missing step, and guide me on what to do next.', hl: true }
      : { label: 'Guide me on this section problem', prompt: 'Guide me step by step on how to approach the Section Notebook problem for this section without giving away the final numbers.', hl: true }] : []),
    ...(lastCtx.poe ? [{ label: '✨ Coach my POE explanation', prompt: 'Look at my active POE challenge, prediction, and explanation, and coach me Socratically.', hl: true }] : []),
    ...(misc ? [misc] : [{ label: 'Explain this section simply', prompt: 'Explain the current section simply using Sedra & Smith intuition.' }]),
    ...(lastCtx.studio?[{label:'Connect to the metaphor',prompt:'How does this visual relate to the equations?'}]:[]),
    { label: 'Quiz me', prompt: 'Ask me one quick conceptual question about this section and wait for my answer.' }
  ];
  ui.chips.innerHTML = chips.map((c, i)=>
    `<button type="button" class="eat-chip${c.hl?' highlight':''}" data-eat-chip="${i}">${escHtml(c.label)}</button>`
  ).join('');
  ui.chips.querySelectorAll('[data-eat-chip]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const item = chips[Number(btn.dataset.eatChip)];
      if(item) sendUserMessage(item.prompt);
    });
  });
}

function persistCurrentChat(){
  if(!messages.length) return;
  const firstUser = messages.find(m => m.role === 'user');
  const title = (firstUser ? firstUser.text.slice(0, 46) : lastCtx.sectionTitle) || 'Electronic Circuits Chat';
  const now = new Date().toISOString();
  if(!currentChatId){
    currentChatId = MOD_ID + '_' + Date.now();
    chats.unshift({ id: currentChatId, modId: MOD_ID, modTitle: MOD_TITLE, title, updatedAt: now, messages: messages.slice() });
  } else {
    const idx = chats.findIndex(c => c.id === currentChatId);
    if(idx >= 0){
      chats[idx].messages = messages.slice();
      chats[idx].updatedAt = now;
    } else {
      chats.unshift({ id: currentChatId, modId: MOD_ID, modTitle: MOD_TITLE, title, updatedAt: now, messages: messages.slice() });
    }
  }
  saveChats(chats);
}

function renderChat(){
  if(!messages.length){
    ui.msgs.innerHTML = `
      <div class="eat-msg assistant">
        <div class="eat-bubble">
          <p>Hi! I'm your <strong>Electronic Circuits AI Tutor</strong> for <strong>${escHtml(MOD_TITLE)}</strong>.</p>
          <p>Choose a question below or ask about the circuit, equations or simulation in this section.</p>
        </div>
      </div>`;
    return;
  }
  ui.msgs.innerHTML = messages.map((m, idx)=>{
    const cls = m.error ? 'error' : m.role;
    const isLastAssistant = idx === messages.length - 1 && m.role === 'assistant' && !streaming;
    let bodyHtml = m.pending
      ? '<span class="eat-typing"><i></i><i></i><i></i></span>'
      : (m.role === 'user' ? '<p>' + escHtml(m.text).replace(/\n/g,'<br>') + '</p>' : renderMarkdown(m.text));
    let actions = '';
    if(!m.pending && m.role === 'assistant' && !m.error){
      actions = `<div class="eat-msg-actions"><button type="button" class="eat-mini-btn" data-eat-copy="${idx}">Copy</button>${isLastAssistant ? '<button type="button" class="eat-mini-btn" data-eat-regen="1">Regenerate</button>' : ''}</div>`;
    } else if(m.error){
      actions = '<div class="eat-msg-actions"><button type="button" class="eat-mini-btn" data-eat-regen="1">Try again</button><button type="button" class="eat-mini-btn" data-eat-open-setup="1">AI Setup</button></div>';
    }
    return `<div class="eat-msg ${cls}" data-eat-idx="${idx}"><div class="eat-bubble">${bodyHtml}</div>${actions}</div>`;
  }).join('');

  ui.msgs.querySelectorAll('[data-eat-act]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const sel = btn.dataset.eatAct;
      const target = sel && /^\[data-[a-z0-9-]+="[^"]+"\]$/.test(sel) ? document.querySelector(sel) : null;
      if(target && lastCtx?.studio?.presetActions?.some(action=>action.selector===sel)){
        target.click();
        const st = target.closest('.m2-studio, .m4-studio, .m6-studio');
        if(st) st.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(refreshContext, 80);
      }
    });
  });

  ui.msgs.querySelectorAll('[data-eat-copy]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const m = messages[Number(btn.dataset.eatCopy)];
      if(m && navigator.clipboard){
        navigator.clipboard.writeText(m.text).then(()=>{ btn.textContent = 'Copied'; setTimeout(()=>{ btn.textContent = 'Copy'; }, 1200); }).catch(()=>{});
      }
    });
  });
  ui.msgs.querySelectorAll('[data-eat-regen]').forEach(btn=>{
    btn.addEventListener('click', regenerateLast);
  });
  ui.msgs.querySelectorAll('[data-eat-open-setup]').forEach(btn=>{
    btn.addEventListener('click', ()=> setSubView('setup'));
  });
  ui.msgs.scrollTop = ui.msgs.scrollHeight;
  typesetNode(ui.msgs);
}

function setStreamingUI(on){
  streaming = on;
  ui.send.textContent = on ? 'Stop' : 'Send';
  ui.send.classList.toggle('stop', on);
  ui.input.disabled = on;
}

async function sendUserMessage(rawText){
  const text = String(rawText || '').trim();
  if(!text || streaming) return;
  await window.ElectronicCircuitsEval.settingsReady;
  if(streaming)return;
  settings=loadSettings();
  if(!settings.apiKey){
    messages.push({role:'user',text},{role:'assistant',text:(cfg.offlineHint||'Identify the known quantities in this section and write the equation connecting them to the unknown.')+'\n\nOffline hint · Open ⚙ to enable live feedback.'});
    ui.input.value='';persistCurrentChat();renderChat();return;
  }
  setSubView('chat');
  refreshContext();
  messages.push({ role: 'user', text });
  ui.input.value = '';
  ui.input.style.height = 'auto';
  await runAssistantTurn();
}

async function regenerateLast(){
  if(streaming) return;
  if(messages.length && (messages[messages.length - 1].role === 'assistant' || messages[messages.length - 1].error)){
    messages.pop();
  }
  if(!messages.some(m => m.role === 'user')) return;
  await runAssistantTurn();
}

async function runAssistantTurn(){
  const assistantMsg = { role: 'assistant', text: '', pending: true, error: false };
  messages.push(assistantMsg);
  renderChat();
  setStreamingUI(true);

  const systemText = buildSystemPrompt(lastCtx, settings.mode);
  const historyForApi = messages.slice(0, -1);
  abortCtrl = new AbortController();
  const timeoutId = setTimeout(()=>{ if(abortCtrl) abortCtrl.abort(); }, 60000);
  let lastPaint = 0;

  try {
    const finalText = await streamGeminiChat(
      settings,
      systemText,
      historyForApi,
      partial => {
        assistantMsg.pending = false;
        assistantMsg.text = partial;
        const now = Date.now();
        if(now - lastPaint > 65){
          lastPaint = now;
          const bubble = ui.msgs.querySelector(`[data-eat-idx="${messages.length - 1}"] .eat-bubble`);
          if(bubble){
            bubble.innerHTML = renderMarkdown(partial);
            ui.msgs.scrollTop = ui.msgs.scrollHeight;
          }
        }
      },
      abortCtrl.signal
    );
    assistantMsg.pending = false;
    assistantMsg.text = finalText;
    persistCurrentChat();
  } catch(err){
    // Auto-recover if the chosen model returned 404 (deprecated/unavailable on this key)
    if(err && err.status === 404 && settings.apiKey){
      try {
        const live = await fetchGeminiModels(settings.apiKey);
        liveModelsCache = live;
        const alt = live.find(m => m.id !== settings.model);
        if(alt){
          settings.model = alt.id;
          settings = await saveSettings(settings);
          syncSetupForm();
          const retryText = await streamGeminiChat(
            settings,
            systemText,
            historyForApi,
            partial => {
              assistantMsg.pending = false;
              assistantMsg.text = partial;
              const bubble = ui.msgs.querySelector(`[data-eat-idx="${messages.length - 1}"] .eat-bubble`);
              if(bubble){ bubble.innerHTML = renderMarkdown(partial); ui.msgs.scrollTop = ui.msgs.scrollHeight; }
            },
            abortCtrl.signal
          );
          assistantMsg.pending = false;
          assistantMsg.text = retryText + '\n\n*(Auto-switched to available model: ' + alt.id + '.)*';
          persistCurrentChat();
          return;
        }
      } catch(_){}
    }
    assistantMsg.pending = false;
    if(err && err.name === 'AbortError'){
      assistantMsg.text = assistantMsg.text ? assistantMsg.text + '\n\n*(Stopped.)*' : '*(Request stopped.)*';
    } else {
      assistantMsg.error = true;
      assistantMsg.text = (err && err.message) ? err.message : 'Unable to reach Google AI API. Check your API key and internet connection.';
    }
  } finally {
    clearTimeout(timeoutId);
    abortCtrl = null;
    setStreamingUI(false);
    renderChat();
  }
}

function renderHistory(){
  // The shared tutor script saves differently shaped records under the same key; list only this tutor's own.
  const ownChats = chats.map((c, idx)=>({ c, idx })).filter(({ c })=>c && c.id && c.modId===MOD_ID && Array.isArray(c.messages));
  if(!ownChats.length){
    ui.histList.innerHTML = '<div class="eat-status">No saved conversations yet. Start chatting and your threads will appear here.</div>';
    return;
  }
  ui.histList.innerHTML = ownChats.map(({ c, idx })=>`
    <div class="eat-hist-item">
      <strong>${escHtml(c.title)}</strong>
      <small>${escHtml(c.modTitle || c.modId)} · ${c.messages.length} msgs · ${c.updatedAt?new Date(c.updatedAt).toLocaleString():'Earlier chat'}</small>
      <div class="eat-row">
        <button type="button" class="eat-mini-btn" data-hist-open="${idx}">Open</button>
        <button type="button" class="eat-mini-btn" data-hist-del="${idx}">Delete</button>
      </div>
    </div>
  `).join('');
  ui.histList.querySelectorAll('[data-hist-open]').forEach(b=>b.addEventListener('click', ()=>{
    const c = chats[Number(b.dataset.histOpen)];
    if(!c) return;
    currentChatId = c.id;
    messages = c.messages.slice();
    setSubView('chat');
    renderChat();
  }));
  ui.histList.querySelectorAll('[data-hist-del]').forEach(b=>b.addEventListener('click', ()=>{
    const i = Number(b.dataset.histDel);
    if(chats[i] && chats[i].id === currentChatId){ currentChatId = null; messages = []; }
    chats.splice(i, 1);
    saveChats(chats);
    renderHistory();
  }));
}

function downloadFile(content, filename, mime){
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1500);
}

/* ---------- Drag Support (Desktop) ---------- */
function makeDraggable(handle, target, storageKey){
  try {
    const saved = safeParse(localStorage.getItem(storageKey), null);
    if(saved && typeof saved.left === 'number' && typeof saved.top === 'number' && window.innerWidth > 640){
      target.style.left = clampNum(saved.left, 8, window.innerWidth - 90, 22) + 'px';
      target.style.top = clampNum(saved.top, 8, window.innerHeight - 60, 22) + 'px';
      target.style.right = 'auto'; target.style.bottom = 'auto';
    }
  } catch(_){}
  let drag = null;
  handle.addEventListener('pointerdown', ev=>{
    if(window.innerWidth <= 640 || ev.target.closest('button')) return;
    const r = target.getBoundingClientRect();
    drag = { sx: ev.clientX, sy: ev.clientY, ox: r.left, oy: r.top, moved: false };
    handle.setPointerCapture && handle.setPointerCapture(ev.pointerId);
  });
  handle.addEventListener('pointermove', ev=>{
    if(!drag) return;
    const dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
    if(Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if(!drag.moved) return;
    const nl = clampNum(drag.ox + dx, 8, window.innerWidth - target.offsetWidth - 8, 8);
    const nt = clampNum(drag.oy + dy, 8, window.innerHeight - target.offsetHeight - 8, 8);
    target.style.left = nl + 'px'; target.style.top = nt + 'px';
    target.style.right = 'auto'; target.style.bottom = 'auto';
  });
  handle.addEventListener('pointerup', ()=>{
    if(drag && drag.moved){
      target.dataset.justDragged = '1';
      setTimeout(()=>{ delete target.dataset.justDragged; }, 120);
      try { localStorage.setItem(storageKey, JSON.stringify({left: parseFloat(target.style.left), top: parseFloat(target.style.top)})); } catch(_){}
    }
    drag = null;
  });
  handle.addEventListener('dblclick', ()=>{
    target.style.left = ''; target.style.top = ''; target.style.right = ''; target.style.bottom = '';
    try { localStorage.removeItem(storageKey); } catch(_){}
  });
}

makeDraggable(ui.launch, ui.launch, LAUNCH_POS_KEY);
makeDraggable(ui.head, ui.panel, PANEL_POS_KEY);

/* ---------- Wire Panel Events ---------- */
function openPanel(){
  ui.panel.hidden = false;
  ui.launch.setAttribute('aria-expanded', 'true');
  settings = loadSettings();
  syncSetupForm();
  refreshContext();
  setSubView('chat');
  renderChat();
  setTimeout(()=>{if(!ui.panel.hidden&&activeSubView==='chat')ui.input.focus();},40);
  if(pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(()=>{ if(!ui.panel.hidden && !streaming) refreshContext(); }, 2500);
}

function closePanel(){
  clearTimeout(switchTimer);
  ui.panel.hidden = true;
  ui.launch.setAttribute('aria-expanded', 'false');
  if(pollTimer){ clearInterval(pollTimer); pollTimer = null; }
}

ui.launch.addEventListener('click', ()=>{ if(ui.launch.dataset.justDragged) return; openPanel(); });
ui.closeBtn.addEventListener('click', closePanel);
ui.wideBtn.addEventListener('click', ()=>{
  const wide = ui.panel.classList.toggle('wide');
  ui.wideBtn.setAttribute('aria-pressed', String(wide));
});
ui.newBtn.addEventListener('click', ()=>{
  if(streaming && abortCtrl) abortCtrl.abort();
  currentChatId = null; messages = [];
  setSubView('chat'); renderChat(); refreshContext();
});
ui.histBtn.addEventListener('click', ()=> setSubView(activeSubView === 'history' ? 'chat' : 'history'));
ui.setBtn.addEventListener('click', ()=> setSubView(activeSubView === 'setup' ? 'chat' : 'setup'));

ui.send.addEventListener('click', ()=>{
  if(streaming && abortCtrl){ abortCtrl.abort(); return; }
  sendUserMessage(ui.input.value);
});
ui.input.addEventListener('keydown', ev=>{
  if(ev.key === 'Enter' && !ev.shiftKey){ ev.preventDefault(); sendUserMessage(ui.input.value); }
});
ui.input.addEventListener('input', ()=>{
  ui.input.style.height = 'auto';
  ui.input.style.height = Math.min(110, ui.input.scrollHeight) + 'px';
});

document.querySelectorAll('[data-eat-mode]').forEach(btn=>{
  btn.addEventListener('click', async ()=>{
    settings.mode=btn.dataset.eatMode;
    if(settings.apiKey){
      try{settings=await saveSettings(settings);}
      catch(_){setSubView('setup');showSetupStatus('Could not save that change. Check browser storage.', 'err');return;}
    }
    syncSetupForm();
  });
});

// Setup view controls
ui.modelPill.addEventListener('click', ()=> setSubView('setup'));
ui.modelSel.addEventListener('change', ()=>{
  if(ui.customModelRow) ui.customModelRow.hidden = ui.modelSel.value !== '__custom__';
  if(ui.modelSel.value === '__custom__' && ui.customModel) ui.customModel.focus();
});
ui.toggleKey.addEventListener('click', ()=>{
  const show = ui.keyInput.type === 'password';
  ui.keyInput.type = show ? 'text' : 'password';
  ui.toggleKey.textContent = show ? 'Hide' : 'Show';
});
ui.tempInput.addEventListener('input', ()=>{ ui.tempVal.textContent = Number(ui.tempInput.value).toFixed(1); });

ui.loadModels.addEventListener('click', async ()=>{
  const key = ui.keyInput.value.trim();
  if(!key){ showSetupStatus('Enter your Google AI API key first.', 'err'); return; }
  showSetupStatus('Loading live Gemini models available for your API key…', '');
  try {
    const list = await fetchGeminiModels(key);
    liveModelsCache = list;
    const cur = getSelectedModel();
    const pick = list.some(m => m.id === cur) ? cur : list[0].id;
    populateModels(list, pick);
    showSetupStatus(`Loaded ${list.length} live Gemini models. Selected "${pick}".`, 'ok');
  } catch(e){
    showSetupStatus('Could not list models: ' + e.message, 'err');
  }
});

ui.testBtn.addEventListener('click', async ()=>{
  const key = ui.keyInput.value.trim();
  if(!key){ showSetupStatus('Enter your Google AI API key first.', 'err'); return; }
  const chosen = getSelectedModel();
  showSetupStatus(`Testing "${chosen}"…`, '');
  try {
    await testGeminiKey(key, chosen);
    showSetupStatus(`Connected! Model "${chosen}" responded cleanly.`, 'ok');
  } catch(e){
    if(e && e.status === 404){
      showSetupStatus(`Model "${chosen}" unavailable (404). Fetching live models for your key…`, '');
      try {
        const list = await fetchGeminiModels(key);
        liveModelsCache = list;
        populateModels(list, list[0].id);
        await testGeminiKey(key, list[0].id);
        showSetupStatus(`Switched to live model "${list[0].id}" — connected!`, 'ok');
        return;
      } catch(e2){
        showSetupStatus('Connection failed: ' + e2.message, 'err');
        return;
      }
    }
    showSetupStatus('Connection failed: ' + e.message, 'err');
  }
});

async function saveTutorKey(remember,remove=false){
  clearTimeout(switchTimer);
  const key=remove?'':ui.keyInput.value.trim();
  if(!remove&&!key){showSetupStatus('Enter your Google AI Studio API key first.', 'err');return;}
  ui.saveBtn.disabled=ui.sessionBtn.disabled=ui.removeBtn.disabled=true;
  try{
    settings=await saveSettings(remove?DEFAULTS:{
      apiKey:key,model:getSelectedModel(),temperature:Number(ui.tempInput.value),
      maxTokens:Number(ui.maxTokSel.value),mode:settings.mode,remember
    });
    syncSetupForm();
    if(remove){
      pendingAutoPrompt='';
      showSetupStatus('Key removed from this browser.', 'ok');return;
    }
    if(settings._storageFallback){
      const temporary=settings._storageFallback==='memory'?'this page':'this session';
      showSetupStatus('Could not save the key locally. It is available only for '+temporary+'. Check browser storage permissions and free space.', 'err');
      ui.setupStatus.scrollIntoView({block:'nearest'});
      return;
    }
    showSetupStatus(remember?'Key saved and verified in this browser.':'Key available until you close this tab.', 'ok');
    runQueuedTutorPrompt();
    switchTimer=setTimeout(()=>{
      if(!ui.panel.hidden && activeSubView==='setup'){setSubView('chat');renderChat();}
    },1000);
  }catch(_){
    settings=loadSettings();
    syncSetupForm();
    showSetupStatus('Could not verify the change. Check browser storage permissions.', 'err');
  }finally{
    ui.saveBtn.disabled=ui.sessionBtn.disabled=ui.removeBtn.disabled=false;
  }
}
ui.saveBtn.addEventListener('click',()=>saveTutorKey(true));
ui.sessionBtn.addEventListener('click',()=>saveTutorKey(false));
ui.removeBtn.addEventListener('click',()=>saveTutorKey(false,true));
ui.keyInput.addEventListener('input',()=>{
  clearTimeout(switchTimer);
  document.getElementById('eatKeyStatus').textContent='Unsaved changes';
  showSetupStatus('');
});
ui.keyInput.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ui.saveBtn.focus();}
});

ui.exportMd.addEventListener('click', ()=>{
  if(!messages.length) return;
  const md = [`# Electronic Circuits AI Tutor — ${MOD_TITLE}\n`]
    .concat(messages.map(m => `## ${m.role === 'user' ? 'Student' : 'AI Tutor'}\n\n${m.text}\n`))
    .join('\n');
  downloadFile(md, `electronic_circuits-${MOD_ID}-tutor.md`, 'text/markdown');
});
ui.exportJson.addEventListener('click', ()=>{
  downloadFile(JSON.stringify(chats, null, 2), 'electronic_circuits-ai-tutor-history.json', 'application/json');
});

// Sync key across tabs when remembered in localStorage
window.addEventListener('storage', ev=>{
  if(ev.key === SETTINGS_KEY || ev.key === null){
    settings = loadSettings();
    syncSetupForm();
  }
});


// Bridge for POE cards & Quiz "Ask AI Tutor" buttons
let pendingAutoPrompt = '';
window.addEventListener('electronic_circuits:ask-tutor', async ev=>{
  await window.ElectronicCircuitsEval.settingsReady;
  const prompt = (ev && ev.detail && ev.detail.prompt || '').trim();
  if(!prompt) return;
  openPanel();
  refreshContext();
  if(settings.apiKey){
    setSubView('chat');
    sendUserMessage(prompt);
  } else {
    setSubView('setup');
    pendingAutoPrompt = prompt;
    ui.input.value = prompt;
    showSetupStatus('Enter your Google AI Studio API key once and click Save — your POE/Quiz prompt is queued and ready!', '');
  }
});

// If user saves a key while a POE/Quiz prompt is queued, run it right away
function runQueuedTutorPrompt(){
  if(pendingAutoPrompt && ui.keyInput.value.trim()){
    const queued = pendingAutoPrompt;
    pendingAutoPrompt = '';
    setTimeout(()=>{ setSubView('chat'); sendUserMessage(queued); }, 320);
  }
}

// Attach "✨ Ask AI Tutor" button to Knowledge Check / Mastery Quiz questions across Modules 1–8
function attachQuizTutorButtons(){
  const quizRoots = [
    document.getElementById('quizBox'),
    document.getElementById('quizContainer'),
    document.getElementById('quiz'),
    document.getElementById('view-quiz')
  ].filter(Boolean);
  quizRoots.forEach(root=>{
    const cards = [...root.querySelectorAll('.quiz-q,.quiz-item,.quizq,.quiz-card,.question-card,.q-card,.q')];
    cards.forEach(card=>{
      if(card.querySelector('.eat-quiz-ask-btn')) return;
      const heading = card.querySelector('h3, h4, .q-title, .question-text, .q-prompt, p');
      const hasChoice = card.querySelector('button.choice, input[type="radio"], button[data-opt], button[data-choice], .option-btn, .quiz-opt');
      if(!heading || !hasChoice) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eat-quiz-ask-btn';
      btn.textContent = '✨ Ask AI Tutor about this question';
      btn.addEventListener('click', ()=>{
        const qText = extractCleanText(heading,1400);
        // A wrong attempt can mark both the student's button and the solution.
        const selected = card.querySelector('input[type="radio"]:checked,.choice.selected,.choice.wrong,.option-btn.selected,.quiz-opt.selected')
          || card.querySelector('.choice.correct');
        const chosenText = selected ? extractCleanText(selected.closest('label')||selected,600) : '';
        const fbEl = card.querySelector('.feedback,.quiz-feedback,.explanation');
        const fbText = fbEl?.getClientRects().length ? extractCleanText(fbEl,400) : '';
        const prompt = 'Help me understand this Electronic Circuits Knowledge Check question Socratically: "' + qText + '"'
          + (chosenText ? ' I selected: "' + chosenText + '".' : '')
          + (fbText ? ' Feedback shown: "' + fbText.slice(0, 180) + '".' : '')
          + ' Explain the underlying Sedra & Smith physics without just giving away the letter.';
        window.dispatchEvent(new CustomEvent('electronic_circuits:ask-tutor', { detail: { source: 'quiz', prompt } }));
      });
      card.appendChild(btn);
    });
  });
}
attachQuizTutorButtons();
if('MutationObserver' in window){
  const qObs = new MutationObserver(()=> attachQuizTutorButtons());
  ['quizBox', 'quizContainer', 'quiz', 'view-quiz'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) qObs.observe(el, { childList: true, subtree: true });
  });
}

syncSetupForm();
window.ElectronicCircuitsEval.settingsReady?.then(()=>{
  if(ui.keyInput.value===settings.apiKey){settings=loadSettings();syncSetupForm();}
});

}
window.ElectronicCircuitsTutor={mountAiTutor};
const config=document.currentScript?.dataset;
if(config?.moduleId){
 const init=()=>mountAiTutor({modKey:config.moduleId,moduleTitle:config.moduleTitle,textbook:config.sedraChapter});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
})();
