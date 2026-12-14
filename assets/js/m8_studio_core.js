/*
 * Electronic Circuits · Module 8 Configuration Studio · core
 * Mounts a studio into every [data-m8-studio="<id>"] host using window.M8StudioConfigs[id].
 * Tabs follow VectraSPICE's VOLT visual-aid categories (Vision, Operation, Law, Troubleshoot).
 * Needs m8_studio_kit.js, m8_studio_scope.js, m8_studio_views.js and m8_studio_xray.js loaded first.
 */
(function (root) {
  'use strict';

  const TABS = Object.freeze([
    { key: 'morph', label: 'DC → AC Morph', cat: 'L' },
    { key: 'xray', label: 'X-ray Current Flow', cat: 'V' },
    { key: 'path', label: 'Gain Path', cat: 'O' },
    { key: 'wave', label: 'Waveforms', cat: 'O' },
    { key: 'predict', label: 'Predict → Reveal', cat: 'O' },
    { key: 'fault', label: 'Fault Bench', cat: 'T' },
    { key: 'eqmap', label: 'Equation Map', cat: 'L' }
  ]);
  const CAT = Object.freeze({ V: 'Vision', O: 'Operation', L: 'Law', T: 'Troubleshoot' });
  const kit = () => root.M8StudioKit;

  const initialState = cfg => ({
    tab: 'morph', step: 0, p: { ...cfg.BASE }, eq: null,
    pred: { i: 0, pick: null, right: 0, done: 0 },
    fault: { mode: 'explore', key: '', mystery: null, guess: null },
    xr: root.M8StudioXray.initial()
  });

  function shell(cfg) {
    const H = kit().html;
    const tabs = TABS.map(t => `<button type="button" role="tab" class="m8s-tab" data-act="tab" data-v="${t.key}" aria-selected="false">`
      + `<span class="m8s-cat" title="${CAT[t.cat]}">${t.cat}</span>${t.label}</button>`).join('');
    return `<section class="m8s" aria-label="${H(cfg.title)}">
  <header class="m8s-head"><h3 class="m8-studio-title"><span class="m8-badge">${cfg.badge}</span> ${H(cfg.title)}</h3>
    <button type="button" class="m8s-btn" data-act="reset" data-v="0">Reset values</button></header>
  <div class="m8s-tabs" role="tablist" aria-label="Visual aids" data-tabs>${tabs}</div>
  <div class="m8s-grid">
    <div class="m8s-main"><div class="m8s-sub" data-sub></div><div class="m8s-fig" data-fig></div><p class="m8s-cap" data-cap></p></div>
    <aside class="m8s-side"><div class="m8s-panel" data-panel aria-live="polite"></div>
      <div class="m8s-meters" data-meters></div><p class="m8s-bias" data-bias></p><div class="m8s-sliders" data-sliders></div></aside>
  </div></section>`;
  }

  /* ------------------------------------------------------------ sliders and meters */
  function paramText(prm, v) {
    if (v === Infinity) return prm.inf || '∞';
    return prm.unit === 'kΩ' ? kit().fmtR(v) : `${v} ${prm.unit}`;
  }
  function slidersHtml(cfg, p) {
    return cfg.params.map(prm => {
      const i = Math.max(0, prm.values.indexOf(p[prm.key]));
      return `<label class="m8s-sl"><span class="m8s-sl-head"><span>${kit().html(prm.label)}</span><output data-out="${prm.key}">${paramText(prm, p[prm.key])}</output></span>`
        + `<input type="range" min="0" max="${prm.values.length - 1}" step="1" value="${i}" data-param="${prm.key}" aria-label="${prm.label.replace(/_/g, '')}"`
        + ` data-sx-options="${kit().esc(prm.values.map(v => paramText(prm, v)).join('|'))}"></label>`;
    }).join('');
  }
  function metersHtml(r) {
    const k = kit(), m = (label, v) => `<div class="m8-meter"><div class="k">${k.html(label)}</div><div class="v">${v}</div></div>`;
    return m('R_in', k.fmtR(r.Rin)) + m('A_vo', k.fmtGain(r.Avo)) + m('R_out', k.fmtR(r.Ro)) + m('A_v', k.fmtGain(r.Av)) + m('G_v', k.fmtGain(r.Gv));
  }
  const biasHtml = (cfg, r) => {
    const n = cfg.names || { I: 'I_D', V: 'V_D' };
    return kit().html(`Bias: ${n.I} = ${r.ID.toFixed(2)} mA, ${n.V} = ${r.VD.toFixed(2)} V, ${r.region}`);
  };

  /* ------------------------------------------------------------ state changes */
  function pickPrediction(cfg, s, v) {
    if (s.pred.pick) return {};
    const q = cfg.predictions[s.pred.i];
    const ans = root.M8StudioViews.direction(q.metric(cfg.model(q.from(s.p))), q.metric(cfg.model(q.to(s.p))));
    return { pred: { ...s.pred, pick: v, right: s.pred.right + (v === ans ? 1 : 0), done: s.pred.done + 1 } };
  }
  function newMystery(cfg, s) {
    const shown = cfg.faults.map(f => f.key).filter(k => root.M8StudioViews.visible(cfg, s.p, k));
    const keys = shown.length > 1 ? shown.filter(k => k !== s.fault.mystery) : shown.length ? shown : cfg.faults.map(f => f.key);
    return { fault: { ...s.fault, mystery: keys[Math.floor(Math.random() * keys.length)], guess: null } };
  }
  function reduce(cfg, s, act, v) {
    switch (act) {
      case 'tab': return { tab: v };
      case 'step': return { step: +v };
      case 'reset': return { p: { ...cfg.BASE } };
      case 'predPick': return pickPrediction(cfg, s, v);
      case 'predNext': return { pred: { ...s.pred, i: s.pred.i + 1, pick: null } };
      case 'predReset': return { pred: initialState(cfg).pred };
      case 'faultMode': return { fault: { ...s.fault, mode: v } };
      case 'faultPick': return { fault: { ...s.fault, key: v } };
      case 'mysteryNew': return newMystery(cfg, s);
      case 'mysteryGuess': return s.fault.guess ? {} : { fault: { ...s.fault, guess: v } };
      case 'eq': return { eq: s.eq === v ? null : v };
      case 'xrMode': return { xr: { ...s.xr, mode: v } };
      case 'xrElectron': return { xr: { ...s.xr, electron: v === '1' } };
      case 'xrPlay': return { xr: { ...s.xr, playing: !s.xr.playing } };
      case 'xrSpeed': return { xr: { ...s.xr, speed: v } };
      default: return {};
    }
  }

  /* ------------------------------------------------------------ mount */
  function mount(host, cfg) {
    host.innerHTML = shell(cfg);
    const q = sel => host.querySelector(sel);
    const ui = { tabs: q('[data-tabs]'), sub: q('[data-sub]'), fig: q('[data-fig]'), cap: q('[data-cap]'), panel: q('[data-panel]'),
      meters: q('[data-meters]'), bias: q('[data-bias]'), sliders: q('[data-sliders]') };
    let state = initialState(cfg), stopAnim = null;
    const rt = { theta: 0, phases: {} }; // animation clock and dot phases: runtime only, survives re-renders

    function render() {
      const r = cfg.model(state.p), build = state.tab === 'xray' ? root.M8StudioXray.view : root.M8StudioViews[state.tab];
      const view = build(cfg, state, { p: state.p, r });
      if (stopAnim) stopAnim();
      ui.tabs.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === state.tab)));
      ui.sub.innerHTML = view.sub || '';
      ui.sub.hidden = !view.sub;
      ui.fig.innerHTML = view.fig;
      ui.cap.innerHTML = kit().nota(view.cap || '');
      ui.panel.innerHTML = view.panel || '';
      ui.meters.innerHTML = metersHtml(r);
      ui.bias.innerHTML = biasHtml(cfg, r);
      ui.bias.classList.toggle('warn', r.region !== (cfg.okRegion || 'saturation'));
      stopAnim = view.anim ? view.anim(ui, rt) : null;
    }
    function update(patch, resetSliders) {
      state = { ...state, ...patch };
      if (resetSliders) ui.sliders.innerHTML = slidersHtml(cfg, state.p);
      render();
    }

    ui.sliders.innerHTML = slidersHtml(cfg, state.p);
    ui.sliders.addEventListener('input', e => {
      const prm = cfg.params.find(x => x.key === e.target.dataset.param);
      if (!prm) return;
      const v = prm.values[+e.target.value];
      host.querySelector(`[data-out="${prm.key}"]`).textContent = paramText(prm, v);
      update({ p: { ...state.p, [prm.key]: v } });
    });
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || !host.contains(b) || b.disabled) return;
      update(reduce(cfg, state, b.dataset.act, b.dataset.v), b.dataset.act === 'reset');
    });
    render();
    host.ecePortable = { getState: () => state, restore: saved => { state = saved; ui.sliders.innerHTML = slidersHtml(cfg, state.p); render(); } };
    return Object.freeze(host.ecePortable);
  }

  function mountAll() {
    document.querySelectorAll('[data-m8-studio]').forEach(host => {
      const cfg = (root.M8StudioConfigs || {})[host.dataset.m8Studio];
      try {
        if (!cfg) throw new Error('No studio configuration named ' + host.dataset.m8Studio);
        mount(host, cfg);
      } catch (error) {
        console.error('Module 8 studio failed to start:', error);
        host.innerHTML = '<p class="m8s-note warn">This interactive studio could not start. Reload the page to try again.</p>';
      }
    });
  }

  root.M8Studio = Object.freeze({ mount, mountAll, TABS });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else mountAll();
})(window);
