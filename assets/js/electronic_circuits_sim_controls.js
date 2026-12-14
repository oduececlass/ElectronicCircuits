/* Electronic Circuits — slider-free simulation controls: concise value-field panels.
 * Each simulation <input type="range"> stays in the DOM, hidden, as the source of truth
 * (existing simulator code and gradebook telemetry keep reading it). Students instead get:
 *   - one labelled field per parameter, with its unit (kΩ, V, cm⁻³ …)
 *   - log-scale parameters typed as real values (1e15, 1×10^15, 4.7)
 *   - fixed value lists (data-sx-options="a|b|c") as a dropdown
 *   - neighbouring fields grouped into a compact two-column grid
 *   - live update while typing; out-of-range input is flagged with the allowed range
 *   - ↑ / ↓ step the value (Shift = fine), Enter commits, Esc reverts
 *   - optional "Try an experiment" scenarios from <script type="application/json" id="sx-scenarios">
 * Per-slider overrides: data-sx-kind="linear|log|raw|options", data-sx-unit, data-sx-keep-range.
 */
(() => {
  'use strict';

  const SKIP = '.eat-field, #eatPanel, .ece-sec-nb, .ece-eval-backdrop, [data-sx-keep-range]';
  const UNIT_SELECTOR = '.control-group, .m7-slider-row, label';
  const READOUT_SELECTOR = 'output, .value, [class*="slider-val"], [class*="sl-val"], b, strong';
  const SUPERSCRIPTS = { '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  let uid = 0;

  /* ---------- number helpers ---------- */
  const decimals = (step) => (String(step).split('.')[1] || '').length;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const bounds = (r) => {
    const anyStep = r.step === 'any';
    return {
      min: Number(r.min || 0),
      max: Number(r.max || 100),
      step: anyStep ? 0 : Number(r.step) || 1,
      dp: anyStep ? 6 : decimals(r.step || 1),
    };
  };
  const snap = (r, x) => {
    const { min, max, step, dp } = bounds(r);
    const stepped = step ? Math.round((x - min) / step) * step + min : x;
    return Number(clamp(stepped, min, max).toFixed(dp));
  };
  const niceStep = (raw) => {
    const p = 10 ** Math.floor(Math.log10(raw));
    const m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  };
  const coarseStep = (r) => {
    const { min, max, step } = bounds(r);
    return Math.max(step, niceStep((max - min) / 40));
  };
  const sig = (n, digits = 4) => String(Number(n.toPrecision(digits)));
  const toSup = (text) => String(text).replace(/\^(-?\d+)/g, (_, d) => [...d].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)])).join(''));
  const normalizeSup = (text) => String(text).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `^${[...s].map((c) => SUPERSCRIPTS[c]).join('')}`);

  /* Parses what a student types: 4.7, −2, 1e15, 1×10^15, 1 x 10^-3, 10^15. */
  const parseNum = (text) => {
    const clean = normalizeSup(text)
      .replace(/[,\s]/g, '')
      .replace(/[−–]/g, '-')
      .replace(/^\+/, '')
      .replace(/^10\^/, '1e')
      .replace(/[×xX*]10\^?/, 'e');
    if (clean === '' || clean === '-' || clean === '.') return null;
    const n = Number(clean);
    return Number.isFinite(n) ? n : null;
  };

  /* Reads the number and unit a readout shows, e.g. "1.00 × 10¹⁵ cm⁻³", "10^-15.0 A", "4.7 kΩ". */
  const readDisplay = (text) => {
    const t = normalizeSup(text).replace(/[−–]/g, '-').replace(/,/g, '').trim();
    const pow = t.match(/^10\^([-+]?\d*\.?\d+)\s*(.*)$/);
    if (pow) return { n: 10 ** Number(pow[1]), unit: toSup(pow[2].trim()) };
    const m = t.match(/^[±]?\s*([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*(?:[×x]\s*10\s*\^?\s*([-+]?\d+))?\s*(.*)$/i);
    if (!m) return { n: null, unit: '' };
    const n = Number(m[1]) * (m[2] ? 10 ** Number(m[2]) : 1);
    const unit = m[3].replace(/\s*\(.*$/, '').replace(/^\(|\)$/g, '').trim(); // drop notes like "(flat)"
    return { n, unit: toSup(unit) };
  };

  /* ---------- quantity kinds ---------- */
  const close = (a, b, tol) => Math.abs(a - b) <= tol;
  const detectKind = (r, text) => {
    if (r.dataset.sxKind) return r.dataset.sxKind;
    if (r.dataset.sxOptions) return 'options';
    const v = Number(r.value);
    if (!text.trim()) return 'linear'; // readout not filled in yet: plain value
    const { n } = readDisplay(text);
    if (n === null) return 'raw';
    if (/^±/.test(text.trim())) return 'rail';
    const tol = Math.max(1e-9, Math.abs(v) * 0.02) + bounds(r).step / 2;
    if (close(n, v, tol)) return 'linear';
    if (n > 0 && close(Math.log10(n), v, 0.02)) return 'log';
    const ratio = v !== 0 ? n / v : 0;
    if (ratio > 0 && close(Math.log10(ratio), Math.round(Math.log10(ratio)), 0.01)) {
      r.dataset.sxScale = String(10 ** Math.round(Math.log10(ratio))); // e.g. slider 1.0 shown as 1.0×10¹⁵
      return 'scaled';
    }
    return 'raw';
  };

  const fmtLog = (x) => {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -3 && e < 6) return sig(x, 3);
    return `${sig(x / 10 ** e, 3)}e${e}`;
  };

  /* A codec converts between the hidden range value (model) and what the student types (view). */
  const codecFor = (kind, r) => {
    if (kind === 'scaled') {
      const k = Number(r.dataset.sxScale) || 1;
      return {
        toView: (v) => fmtLog(v * k),
        toModel: (x) => x / k,
        hint: ({ min, max }, unit) => `${fmtLog(min * k)} – ${fmtLog(max * k)}${unit ? ` ${unit}` : ''}`,
        arrowStep: (rr, fine) => (fine ? bounds(rr).step || coarseStep(rr) / 10 : coarseStep(rr)),
      };
    }
    if (kind === 'log') {
      return {
        toView: (v) => fmtLog(10 ** v),
        toModel: (x) => (x > 0 ? Math.log10(x) : null),
        hint: ({ min, max }, unit) => `${fmtLog(10 ** min)} – ${fmtLog(10 ** max)}${unit ? ` ${unit}` : ''}`,
        arrowStep: (r, fine) => (fine ? 0.01 : bounds(r).step || 0.1),
      };
    }
    return {
      toView: (v) => sig(Number(v)),
      toModel: (x) => x,
      hint: ({ min, max }, unit) => `${sig(min)} – ${sig(max)}${unit ? ` ${unit}` : ''}`,
      arrowStep: (r, fine) => (fine ? bounds(r).step || coarseStep(r) / 10 : coarseStep(r)),
    };
  };

  /* ---------- core: apply a model value to the hidden range ---------- */
  const applyValue = (r, v) => {
    const next = snap(r, v);
    if (Math.abs(Number(r.value) - next) < 1e-12) return;
    r.value = String(next);
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
  };

  /* ---------- DOM helpers ---------- */
  const el = (tag, cls, attrs = {}) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    Object.entries(attrs).forEach(([k, val]) => node.setAttribute(k, val));
    return node;
  };
  const affix = (cls, text) => Object.assign(el('span', `sx-affix ${cls}`, { 'aria-hidden': 'true' }), { textContent: text });

  const unitOf = (r) => r.closest(UNIT_SELECTOR) || r.parentElement;

  const findReadout = (r) => {
    const byAttr = r.dataset.rangeOutput && document.getElementById(r.dataset.rangeOutput);
    const byId = r.id && (document.getElementById(`${r.id}Val`) || document.getElementById(`${r.id}V`));
    const inUnit = [...unitOf(r).querySelectorAll(READOUT_SELECTOR)].find((x) => x !== r && !x.closest('.sx-field'));
    return byAttr || byId || inUnit || null;
  };

  const cleanLabel = (raw) => String(raw || '')
    .replace(/\\[()[\]]/g, '')
    .replace(/\\[a-zA-Z]+\s?|[_{}^\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const labelFor = (r, readout) => {
    if (r.getAttribute('aria-label')) return cleanLabel(r.getAttribute('aria-label'));
    const lab = (r.labels && r.labels[0]) || unitOf(r).querySelector('label') || unitOf(r);
    const copy = lab.cloneNode(true);
    copy.querySelectorAll('input, output, select, .sx-field, .sx-hint').forEach((x) => x.remove());
    if (readout && readout.id) copy.querySelectorAll(`#${CSS.escape(readout.id)}`).forEach((x) => x.remove());
    return cleanLabel(copy.textContent) || r.id || 'value';
  };

  /* Simulator code sometimes assigns range.value directly (no event); observe those writes too. */
  const NATIVE_VALUE = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const watchValueSetter = (r, onChange) => {
    Object.defineProperty(r, 'value', {
      configurable: true,
      get() { return NATIVE_VALUE.get.call(this); },
      set(v) {
        NATIVE_VALUE.set.call(this, v);
        queueMicrotask(onChange);
      },
    });
  };

  /* ---------- field builders ---------- */
  const buildSelect = (r, name) => {
    const select = el('select', 'sx-input sx-select', { 'aria-label': name });
    r.dataset.sxOptions.split('|').forEach((text, i) => {
      const opt = el('option', '', { value: String(Number(r.min || 0) + i) });
      opt.textContent = text.trim();
      select.append(opt);
    });
    select.addEventListener('change', () => applyValue(r, Number(select.value)));
    const show = () => { select.value = String(Number(r.value)); };
    return { control: select, show, hintText: '' };
  };

  const buildTextField = (r, name, kind, unit) => {
    const codec = codecFor(kind, r);
    const range = bounds(r);
    const input = el('input', 'sx-input', {
      type: 'text', inputmode: kind === 'log' || kind === 'scaled' ? 'text' : 'decimal', autocomplete: 'off', spellcheck: 'false',
      'aria-label': `${name}${unit ? ` in ${unit}` : ''}`,
    });
    const show = () => { input.value = codec.toView(Number(r.value)); };
    const parseModel = () => {
      const typed = parseNum(input.value);
      return typed === null ? null : codec.toModel(typed);
    };
    const inRange = (m) => m !== null && m >= range.min - 1e-9 && m <= range.max + 1e-9;
    return { control: input, show, codec, parseModel, inRange, hintText: `Range ${codec.hint(range, unit)}` };
  };

  const wireTextField = (r, f, hintEl, unit) => {
    const { control: input, show, codec, parseModel, inRange } = f;
    const setInvalid = (bad) => {
      input.setAttribute('aria-invalid', String(bad));
      hintEl.classList.toggle('is-error', bad);
      hintEl.textContent = bad ? `Enter a value in ${codec.hint(bounds(r), unit)}` : f.hintText;
    };
    const commit = () => {
      const model = parseModel();
      if (model !== null) applyValue(r, model);
      setInvalid(false);
      show();
    };
    input.addEventListener('input', () => {
      const model = parseModel();
      const ok = inRange(model);
      setInvalid(!ok && input.value.trim() !== '');
      if (ok) applyValue(r, model);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commit(); input.select(); }
      if (e.key === 'Escape') { setInvalid(false); show(); input.select(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        applyValue(r, Number(r.value) + (e.key === 'ArrowUp' ? 1 : -1) * codec.arrowStep(r, e.shiftKey));
        show();
      }
    });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', commit);
  };

  const buildControl = (r) => {
    const readout = findReadout(r);
    const readoutText = readout ? readout.textContent.trim() : String(r.value);
    const kind = detectKind(r, readoutText);
    const unit = r.dataset.sxUnit !== undefined ? r.dataset.sxUnit
      : kind === 'log' && /^10\^/.test(readoutText) ? 'V/V' : readDisplay(readoutText).unit;
    const name = labelFor(r, readout);
    const f = kind === 'options' ? buildSelect(r, name) : buildTextField(r, name, kind, unit);

    const wrap = el('div', 'sx-field', { 'data-kind': kind });
    f.control.id = `sx-field-${(uid += 1)}`;
    if (kind === 'rail') wrap.append(affix('sx-prefix', '±'));
    wrap.append(f.control);
    if (unit && kind !== 'options') wrap.append(affix('sx-unit', unit));
    const hintEl = el('div', 'sx-hint', { 'aria-live': 'polite' });
    hintEl.textContent = f.hintText;
    if (kind !== 'options') wireTextField(r, f, hintEl, unit);

    const unitEl = unitOf(r);
    unitEl.classList.add('sx-field-group');
    if (unitEl.tagName === 'LABEL') unitEl.htmlFor = f.control.id;
    if (readout && kind !== 'raw') readout.classList.add('sx-hidden-readout');
    if (readout && kind === 'raw') readout.classList.add('sx-readout-note');
    r.classList.add('sx-hidden-range');
    r.setAttribute('tabindex', '-1');
    r.setAttribute('aria-hidden', 'true');
    r.dataset.sxDone = '1';
    r.after(wrap, ...(f.hintText ? [hintEl] : []));

    const sync = () => {
      f.control.disabled = r.disabled;
      wrap.classList.toggle('is-disabled', r.disabled);
      if (document.activeElement !== f.control) f.show();
    };
    r.addEventListener('input', sync);
    watchValueSetter(r, sync);
    new MutationObserver(sync).observe(r, { attributes: true, attributeFilter: ['disabled'] });
    if (readout) new MutationObserver(sync).observe(readout, { childList: true, characterData: true, subtree: true });
    sync();
    return unitEl;
  };

  /* Consecutive converted controls share a compact two-column grid. */
  const groupRuns = (units) => {
    const parents = new Set(units.map((u) => u.parentElement).filter(Boolean));
    parents.forEach((parent) => {
      let run = [];
      const flush = () => {
        if (run.length >= 2) {
          const grid = el('div', 'sx-field-grid');
          run[0].before(grid);
          run.forEach((u) => grid.append(u));
        }
        run = [];
      };
      [...parent.children].forEach((child) => {
        if (child.classList.contains('sx-field-group')) run.push(child);
        else flush();
      });
      flush();
    });
  };

  /* ---------- typed number fields (e.g. Module 5 "Change circuit values") ---------- */
  /* These inputs already take typed values; they only get the same field look, unit and range hint. */
  const NUMBER_SELECTOR = 'input[type="number"].m5-circuit-value, input[type="number"][data-sx-field]';
  const LABEL_UNIT = /\s*\(([^()\s]{1,8})\)\s*$/; // "(kΩ)", "(mA/V²)"; not "(Feedback Strength)"

  /* Moves a trailing "(kΩ)" out of the label text so the unit can sit inside the field. */
  const takeLabelUnit = (label) => {
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    let last = null;
    while (walker.nextNode()) if (walker.currentNode.textContent.trim()) last = walker.currentNode;
    const m = last && last.textContent.match(LABEL_UNIT);
    if (!m) return '';
    last.textContent = last.textContent.replace(LABEL_UNIT, '');
    return m[1];
  };

  const numberUnit = (input, readout, label) => {
    if (input.dataset.sxUnit !== undefined) return input.dataset.sxUnit;
    if (readout) return readDisplay(readout.textContent).unit;
    return label ? takeLabelUnit(label) : '';
  };

  /* Listens on the wrapper in the capture phase: module code may stop out-of-range input events at the input. */
  const wireNumberHint = (input, wrap, hintEl, unit) => {
    const hasRange = input.min !== '' && input.max !== '';
    const rangeText = hasRange ? `${sig(Number(input.min))} – ${sig(Number(input.max))}${unit ? ` ${unit}` : ''}` : '';
    hintEl.textContent = hasRange ? `Range ${rangeText}` : '';
    wrap.addEventListener('input', () => {
      const { rangeUnderflow, rangeOverflow, badInput } = input.validity;
      const bad = rangeUnderflow || rangeOverflow || badInput;
      input.setAttribute('aria-invalid', String(bad));
      hintEl.classList.toggle('is-error', bad);
      if (hasRange) hintEl.textContent = `${bad ? 'Enter a value in' : 'Range'} ${rangeText}`;
    }, true);
    input.addEventListener('focus', () => input.select());
  };

  const buildNumberField = (input) => {
    const unitEl = input.closest('.control-group, label') || input.parentElement;
    const readout = [...unitEl.querySelectorAll('b, output')].find((x) => !x.closest('.sx-field'));
    const label = (input.labels && input.labels[0]) || unitEl.querySelector('label');
    const unit = numberUnit(input, readout, label);
    const wrap = el('div', 'sx-field', { 'data-kind': 'number' });
    const hintEl = el('div', 'sx-hint', { 'aria-live': 'polite' });
    input.before(wrap);
    wrap.append(input, ...(unit ? [affix('sx-unit', unit)] : []));
    wrap.after(hintEl);
    input.classList.add('sx-input');
    input.setAttribute('inputmode', 'decimal');
    input.dataset.sxDone = '1';
    wireNumberHint(input, wrap, hintEl, unit);
    if (readout) readout.classList.add('sx-hidden-readout'); // the field itself now shows the value
    unitEl.classList.add('sx-field-group');
    return unitEl;
  };

  const convertNumbers = (root) => {
    const inputs = [...root.querySelectorAll(NUMBER_SELECTOR)].filter((i) => !i.dataset.sxDone && !i.closest(SKIP));
    const units = [];
    inputs.forEach((input) => {
      try {
        units.push(buildNumberField(input));
      } catch (err) {
        console.error(`ElectronicCircuits sim controls: could not restyle ${input.id || 'number field'}`, err);
      }
    });
    groupRuns(units);
  };

  const convertAll = (root) => {
    const ranges = [...root.querySelectorAll('input[type="range"]:not([data-sx-done])')].filter((r) => !r.closest(SKIP));
    const units = [];
    ranges.forEach((r) => {
      try {
        units.push(buildControl(r));
      } catch (err) {
        console.error(`ElectronicCircuits sim controls: could not convert ${r.id || r.dataset.param || 'range'}`, err);
      }
    });
    groupRuns(units);
  };

  /* Some studios rebuild their controls (e.g. on reset); convert new sliders as they appear. */
  const watchForNewRanges = () => {
    let pending = false;
    new MutationObserver((records) => {
      const added = records.some((rec) => [...rec.addedNodes].some((n) => n.nodeType === 1
        && (n.matches('input[type="range"]') || n.querySelector('input[type="range"]:not([data-sx-done])'))));
      if (!added || pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; convertAll(document); });
    }).observe(document.body, { childList: true, subtree: true });
  };

  /* ---------- "Try an experiment" scenarios ---------- */
  const readScenarios = () => {
    const node = document.getElementById('sx-scenarios');
    if (!node) return {};
    try {
      return JSON.parse(node.textContent);
    } catch (err) {
      console.error('ElectronicCircuits sim controls: invalid #sx-scenarios JSON', err);
      return {};
    }
  };

  const buildScenarios = (viewId, list) => {
    const view = document.getElementById(viewId);
    const panel = view && view.querySelector('.control-panel');
    if (!panel || !Array.isArray(list) || !list.length) return;
    const box = el('div', 'sx-scenarios');
    const title = el('div', 'sx-scenarios-title');
    title.textContent = 'Try an experiment';
    const btns = el('div', 'sx-scenario-btns');
    const note = el('p', 'sx-scenario-note', { 'aria-live': 'polite' });
    note.textContent = 'Pick a scenario, predict what will happen, then watch the plot.';
    list.forEach((sc) => {
      const b = el('button', 'sx-scenario', { type: 'button' });
      b.innerHTML = sc.label; // authored in the module's own #sx-scenarios JSON
      b.addEventListener('click', () => {
        const modeBtn = sc.click && document.getElementById(sc.click);
        if (modeBtn) modeBtn.click();
        Object.entries(sc.set || {}).forEach(([id, v]) => {
          const r = document.getElementById(id);
          if (r) applyValue(r, Number(v));
        });
        btns.querySelectorAll('.sx-scenario').forEach((x) => x.classList.toggle('is-active', x === b));
        note.innerHTML = `<b>Look for:</b> ${sc.look}`;
      });
      btns.append(b);
    });
    box.append(title, btns, note);
    const heading = panel.querySelector('h3');
    if (heading) heading.after(box);
    else panel.prepend(box);
  };

  const init = () => {
    convertAll(document);
    convertNumbers(document);
    watchForNewRanges();
    Object.entries(readScenarios()).forEach(([viewId, list]) => buildScenarios(viewId, list));
    document.documentElement.classList.add('sx-controls-ready');
  };

  /* Start after load: several simulators fill their readouts during their own startup. */
  const start = () => setTimeout(init, 0);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
