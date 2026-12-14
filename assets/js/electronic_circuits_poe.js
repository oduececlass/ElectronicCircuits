/*!
 * Electronic Circuits Shared Interactive POE (Predict-Observe-Explain) Card Engine
 * Persists to electronic_circuits_poe_v1_<modKey> (automatically scored by electronic_circuits_eval.js)
 * Connects to electronic_circuits:ask-tutor for Socratic AI feedback.
 */
(function (global) {
  'use strict';

  function injectPoeStyles() {
    if (document.getElementById('electronic_circuits-shared-poe-css')) return;
    const s = document.createElement('style');
    s.id = 'electronic_circuits-shared-poe-css';
    s.textContent = `
      .ece-poe{
        margin:18px 0;border-radius:var(--radius,14px);border:1px solid var(--line,#d5dfda);
        border-left:4px solid #a31d64;background:var(--surface,#fff);box-shadow:var(--shadow,0 4px 14px rgba(0,0,0,.04));
        overflow:hidden;
      }
      body.dark .ece-poe,[data-theme="dark"] .ece-poe{background:#152322;border-color:#2a3f3d;border-left-color:#f472b6;}
      .ece-poe-head{
        padding:12px 16px;background:rgba(163,29,100,.06);border-bottom:1px solid var(--line,#d5dfda);
        display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
      }
      .ece-poe-pill{display:inline-block;padding:3px 8px;border-radius:5px;background:rgba(163,29,100,.14);color:#a31d64;font-family:var(--mono,monospace);font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-right:8px;}
      body.dark .ece-poe-pill,[data-theme="dark"] .ece-poe-pill{color:#f472b6;background:rgba(244,114,182,.16);}
      .ece-poe-title{font-family:var(--display,"Space Grotesk",sans-serif);font-size:15.5px;font-weight:700;color:var(--ink,#172524);}
      .ece-poe-status{font-family:var(--mono,monospace);font-size:11px;color:var(--muted,#5d706d);}
      .ece-poe-body{padding:14px 16px;}
      .ece-poe-q{margin:0 0 10px;font-family:var(--body,"Source Serif 4",serif);font-size:15px;line-height:1.55;color:var(--ink,#172524);}
      .ece-poe-opts{display:grid;gap:7px;margin-bottom:10px;}
      .ece-poe-opt{
        text-align:left;padding:9px 12px;border-radius:9px;border:1px solid var(--line,#c8d4cf);
        background:var(--surface-2,#f4f7f5);color:var(--ink,#172524);
        font-family:var(--body,"Source Serif 4",serif);font-size:14px;cursor:pointer;transition:border-color .15s,background .15s;
      }
      body.dark .ece-poe-opt,[data-theme="dark"] .ece-poe-opt{background:#1a2b2a;color:#e8f1ee;border-color:#324a47;}
      .ece-poe-opt:hover{border-color:#0e6a5e;}
      .ece-poe-opt.selected{border-color:#0e6a5e;background:rgba(14,106,94,.12);font-weight:600;}
      .ece-poe-rubric{display:none;margin:10px 0;padding:10px 12px;border-radius:9px;background:rgba(14,106,94,.08);border:1px solid #0e6a5e;font-family:var(--body,serif);font-size:14px;line-height:1.5;}
      .ece-poe-rubric.show{display:block;}
      .ece-poe-ref{width:100%;box-sizing:border-box;min-height:62px;padding:9px 11px;border-radius:9px;border:1px solid var(--line,#c8d4cf);background:var(--surface,#fff);color:var(--ink,#172524);font-family:var(--body,serif);font-size:14px;margin-top:8px;}
      body.dark .ece-poe-ref,[data-theme="dark"] .ece-poe-ref{background:#0e1817;color:#e8f1ee;border-color:#324a47;}
      .ece-poe-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;}
      .ece-poe-btn{padding:7px 12px;border-radius:8px;border:1px solid var(--line,#b9c8c1);background:var(--surface,#fff);color:var(--ink,#172524);font-family:var(--display,sans-serif);font-size:12.5px;font-weight:600;cursor:pointer;}
      .ece-poe-btn.primary{background:#0e6a5e;color:#fff;border-color:#0e6a5e;}
      .ece-poe-btn.accent{background:#a31d64;color:#fff;border-color:#a31d64;}
    `;
    document.head.appendChild(s);
  }

  function mountPoeCards(modKey, cardsCfg) {
    if (!modKey || !Array.isArray(cardsCfg) || !cardsCfg.length) return;
    injectPoeStyles();
    const STORE_KEY = 'electronic_circuits_poe_v1_' + modKey;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (_) {}
    function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (_) {} }

    cardsCfg.forEach(c => {
      const sec = document.getElementById(c.sectionId);
      if (!sec || document.getElementById('poe-' + c.id)) return;
      const rec = saved[c.id] || { choiceIdx: null, choiceText: '', observed: false, reflection: '' };
      saved[c.id] = rec;

      const el = document.createElement('div');
      el.className = 'ece-poe';
      el.id = 'poe-' + c.id;
      el.setAttribute('data-poe-id', c.id);
      el.innerHTML = `
        <div class="ece-poe-head">
          <div><span class="ece-poe-pill">POE Challenge</span><span class="ece-poe-title">${c.title}</span></div>
          <span class="ece-poe-status" data-poe-st>Step 1/3 · Predict first</span>
        </div>
        <div class="ece-poe-body">
          <p class="ece-poe-q">${c.questionHtml}</p>
          <div class="ece-poe-opts">
            ${c.options.map((o, i) => `<button type="button" class="ece-poe-opt" data-opt="${i}">${o}</button>`).join('')}
          </div>
          <div class="ece-poe-rubric" data-poe-rub>${c.rubricHtml}</div>
          <textarea class="ece-poe-ref" data-poe-ref placeholder="Observe & Explain: What did you verify in the circuit/equations above, and why?"></textarea>
          <div class="ece-poe-actions">
            <button type="button" class="ece-poe-btn primary" data-poe-reveal>Reveal Physical Check</button>
            <button type="button" class="ece-poe-btn accent" data-poe-ai>✨ Check My Explanation with AI Tutor</button>
          </div>
        </div>
      `;

      // Place before the Section Notebook if present, else near the bottom of the section
      const nb = sec.querySelector('.ece-sec-nb');
      if (nb) nb.before(el);
      else sec.appendChild(el);

      const stEl = el.querySelector('[data-poe-st]');
      const rubEl = el.querySelector('[data-poe-rub]');
      const refEl = el.querySelector('[data-poe-ref]');
      const optBtns = Array.from(el.querySelectorAll('.ece-poe-opt'));

      function syncUI() {
        optBtns.forEach((b, i) => b.classList.toggle('selected', rec.choiceIdx === i));
        refEl.value = rec.reflection || '';
        rubEl.classList.toggle('show', Boolean(rec.observed));
        if (rec.observed && (rec.reflection || '').trim().length >= 15) stEl.textContent = 'Completed ✓';
        else if (rec.observed) stEl.textContent = 'Step 3/3 · Write explanation';
        else if (rec.choiceIdx !== null) stEl.textContent = 'Step 2/3 · Observe & verify';
        else stEl.textContent = 'Step 1/3 · Predict first';
      }

      optBtns.forEach((btn, i) => {
        btn.addEventListener('click', () => {
          rec.choiceIdx = i;
          rec.choiceText = btn.textContent.trim();
          persist();
          syncUI();
        });
      });

      el.querySelector('[data-poe-reveal]').addEventListener('click', () => {
        if (rec.choiceIdx === null) {
          stEl.textContent = 'Select a prediction option first!';
          return;
        }
        rec.observed = true;
        persist();
        syncUI();
      });

      refEl.addEventListener('input', () => {
        rec.reflection = refEl.value;
        persist();
        syncUI();
      });

      el.querySelector('[data-poe-ai]').addEventListener('click', () => {
        const prompt = `POE Check ("${c.title}"):\nMy prediction: "${rec.choiceText || 'Not selected yet'}"\nMy explanation: "${rec.reflection || '(asking for guidance)'}"\nPlease evaluate my reasoning using Socratic feedback.`;
        global.dispatchEvent(new CustomEvent('electronic_circuits:ask-tutor', { detail: { prompt, mode: 'socratic' } }));
      });

      syncUI();
    });

    if (global.MathJax && global.MathJax.typesetPromise) {
      const els = Array.from(document.querySelectorAll('.ece-poe'));
      if (els.length) global.MathJax.typesetPromise(els).catch(() => {});
    }
  }

  global.ElectronicCircuitsPoe = { mountPoeCards };
})(window);
