/*
 * Electronic Circuits · Module 8 · section tools for Overview, Characterizing and Comparison
 *   explorer  — pick a stage, see its small-signal model, numbers and gain path (Overview)
 *   rank      — order the eight stages by R_in, R_out or |G_v|, then reveal (Overview)
 *   landscape — predict, then see where the signal is lost: input or output divider (Characterizing)
 *   compare   — live bars for all eight stages with shared R_sig and R_L (Comparison)
 * Mounted on [data-m8-tool="<name>"]. Needs the studio kit, models and configs, and m8_section_calc.js.
 */
(function (root) {
  'use strict';

  const K = () => root.M8StudioKit, CALC = () => root.M8SectionCalc;
  const H = s => K().html(s);
  const RSIG = Object.freeze([0.05, 0.5, 1, 2, 5, 10, 50, 100]), RLOAD = Object.freeze([0.1, 0.2, 0.5, 1, 2, 5, 10, 100, Infinity]);
  const BJT = new Set(['ce', 'cere', 'cb', 'ef']);
  const fmtR = r => K().fmtR(r);
  const fmtV = (key, v) => (key === 'Rin' || key === 'Ro' ? fmtR(v) : `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)} V/V`);
  const btn = (act, v, label, o = {}) =>
    `<button type="button" class="m8s-btn${o.on ? ' is-on' : ''}${o.cls ? ' ' + o.cls : ''}" data-act="${act}" data-v="${v}"${o.on !== undefined ? ` aria-pressed="${!!o.on}"` : ''}${o.disabled ? ' disabled' : ''}>${label}</button>`;
  const stagePills = (act, cur) => `<div class="m8s-pills" role="group" aria-label="Configuration">${CALC().IDS.map(id => btn(act, id, H(CALC().NAMES[id]), { on: id === cur })).join('')}</div>`;
  const meter = (k, v) => `<div class="m8-meter"><div class="k">${H(k)}</div><div class="v">${v}</div></div>`;

  /* ------------------------------------------------------------ shared widget plumbing */
  function slider(key, label, values, value) {
    const i = Math.max(0, values.indexOf(value)), text = v => (v === Infinity ? 'open' : fmtR(v));
    return `<label class="m8s-sl"><span class="m8s-sl-head"><span>${H(label)}</span><output data-out="${key}">${text(value)}</output></span>`
      + `<input type="range" min="0" max="${values.length - 1}" step="1" value="${i}" data-param="${key}" aria-label="${label.replace(/_/g, '')}"`
      + ` data-sx-options="${K().esc(values.map(text).join('|'))}"></label>`;
  }
  // spec: { badge, title, initial, sliders: [[key, label, values]], body(state), reduce(state, act, v) }
  function widget(host, spec) {
    let state = spec.initial;
    const sl = (spec.sliders || []).map(([key, label, values]) => slider(key, label, values, state[key])).join('');
    host.innerHTML = `<section class="m8s m8x"><header class="m8s-head"><h3 class="m8-studio-title"><span class="m8-badge">${spec.badge}</span> ${H(spec.title)}</h3></header>`
      + `<div data-body></div>${sl ? `<div class="m8s-sliders m8x-sliders">${sl}</div>` : ''}</section>`;
    const body = host.querySelector('[data-body]');
    const draw = () => { body.innerHTML = spec.body(state); };
    const apply = patch => { state = { ...state, ...patch }; draw(); };
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (b && host.contains(b) && !b.disabled) apply(spec.reduce(state, b.dataset.act, b.dataset.v));
    });
    host.addEventListener('input', e => {
      const t = e.target, def = (spec.sliders || []).find(([key]) => key === t.dataset.param);
      if (!def) return;
      const v = def[2][+t.value];
      host.querySelector(`[data-out="${def[0]}"]`).textContent = v === Infinity ? 'open' : fmtR(v);
      apply(spec.reduce(state, 'param', [def[0], v]));
    });
    host.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.slot !== undefined) apply(spec.reduce(state, 'slot', [+t.dataset.slot, t.value]));
    });
    host.ecePortable = { getState:()=>state, restore:saved=>{
      state=saved;
      for(const [key,label,values] of spec.sliders||[]){
        host.querySelector('[data-param="'+key+'"]').value=Math.max(0,values.indexOf(state[key]));
        host.querySelector('[data-out="'+key+'"]').textContent=state[key]===Infinity?'open':fmtR(state[key]);
      }
      draw();
    }};
    draw();
  }

  /* ------------------------------------------------------------ explorer (Overview) */
  function explorerBody(s) {
    const cfg = root.M8StudioConfigs[s.id], p = cfg.BASE, r = cfg.model(p), ctx = { p, r }, k = K();
    return stagePills('pick', s.id)
      + `<div class="m8s-grid"><div class="m8s-main"><div class="m8s-fig">${cfg.drawSmall(ctx, {})}</div>`
      + `<p class="m8s-cap"><b>${H(cfg.title.replace(/ Studio$/, ''))}</b> at its section's worked example. Open the section for the full studio.</p></div>`
      + `<aside class="m8s-side"><div class="m8s-meters">${meter('R_in', fmtR(r.Rin)) + meter('A_vo', k.fmtGain(r.Avo)) + meter('R_out', fmtR(r.Ro)) + meter('G_v', k.fmtGain(r.Gv))}</div>`
      + `<div class="m8s-panel"><p class="m8s-kicker">Gain path</p><ol class="m8s-steps">${cfg.pathNotes(ctx).map(t => `<li>${H(t)}</li>`).join('')}</ol>`
      + btn('go', CALC().VIEW[s.id], `Open the ${H(CALC().NAMES[s.id])} section →`, { cls: 'm8s-go' }) + '</div></aside></div>';
  }
  function go(view) {
    const b = document.querySelector(`button.navbtn[data-view="${view}"]`);
    if (b) b.click();
    return {};
  }

  /* ------------------------------------------------------------ rank (Overview) */
  const RANK_SET = Object.freeze({ Rin: 'R_in', Ro: 'R_out', Gv: '|G_v|' });
  function rankBody(s) {
    const C = CALC(), truth = C.rank(s.metric, 5, Infinity), sym = RANK_SET[s.metric];
    const head = `<div class="m8s-pills" role="group" aria-label="Quantity">${Object.keys(RANK_SET).map(m => btn('metric', m, H('Rank by ' + RANK_SET[m]), { on: m === s.metric })).join('')}</div>`
      + `<p class="m8x-note">${H(`Every stage at its section's worked example, driven from R_sig = 5 kΩ with no load. Choose the stages from largest ${sym} to smallest.`)}</p>`;
    if (s.picks.length < C.IDS.length) {
      const left = C.IDS.filter(id => !s.picks.includes(id)).map(id => btn('rank', id, H(C.NAMES[id]))).join('');
      const done = s.picks.map((id, i) => `<li>${i + 1}. ${H(C.NAMES[id])}</li>`).join('');
      return head + `<div class="m8x-rank"><div><p class="m8s-kicker">Choose next (${s.picks.length + 1} of ${C.IDS.length})</p><div class="m8s-list">${left}</div></div>`
        + `<div><p class="m8s-kicker">Your order</p><ol class="m8x-order">${done || '<li class="m8x-muted">Nothing chosen yet</li>'}</ol>`
        + `<div class="m8s-row">${btn('undo', 0, 'Undo', { disabled: !s.picks.length })}${btn('restart', 0, 'Start over', { disabled: !s.picks.length })}</div></div></div>`;
    }
    const val = Object.fromEntries(truth.map(x => [x.id, x.value])), n = C.score(s.picks, truth);
    const rows = s.picks.map((id, i) => {
      const ok = C.same(val[id], truth[i].value);
      return `<tr class="${ok ? 'ok' : 'bad'}"><td>${i + 1}</td><td>${H(C.NAMES[id])} · ${fmtV(s.metric, val[id])}</td><td>${H(C.NAMES[truth[i].id])} · ${fmtV(s.metric, truth[i].value)}</td><td>${ok ? '✓' : '✗'}</td></tr>`;
    }).join('');
    return head + `<p class="m8s-score">${n} of ${C.IDS.length} in the right place</p>`
      + `<div class="m8x-tablewrap"><table class="m8x-table"><thead><tr><th>#</th><th>Your order</th><th>Correct order</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
      + btn('restart', 0, 'Try again', { cls: 'm8s-go' });
  }
  function rankReduce(s, act, v) {
    if (act === 'metric') return { metric: v, picks: [] };
    if (act === 'rank') return s.picks.includes(v) ? {} : { picks: [...s.picks, v] };
    if (act === 'undo') return { picks: s.picks.slice(0, -1) };
    if (act === 'restart') return { picks: [] };
    return {};
  }

  /* ------------------------------------------------------------ landscape (Characterizing) */
  const PRED = Object.freeze({ input: 'At the input divider', output: 'At the output divider', neither: 'About the same at both' });
  function landscapeSvg(L, s) {
    const k = K(), C = k.C, db = x => 20 * Math.log10(Math.max(x, 1e-6)), lv = L.levels.map(db);
    const top = Math.max(20, ...lv) + 6, bot = Math.min(-20, ...lv) - 6, y = d => 34 + (196 * (top - d)) / (top - bot);
    const xs = [96, 262, 428, 594], names = ['v_sig', 'v_i', '|A_vo| v_i (no load)', 'v_o (loaded)'];
    const cols = [C.teal, C.teal, C.violet, C.rose];
    const bars = lv.map((d, i) => `<rect x="${xs[i] - 46}" y="${Math.min(y(d), y(0))}" width="92" height="${Math.max(Math.abs(y(d) - y(0)), 3)}" rx="5" fill="${cols[i]}" fill-opacity=".8"/>`
      + k.mix(xs[i], (d >= 0 ? y(d) - 8 : y(d) + 18), `${+L.levels[i].toPrecision(3)} × {v_sig}`, { anchor: 'middle', size: 12.5, weight: 650 })
      + k.mix(xs[i], 262, names[i].replace(/(v_\w+|A_vo)/g, '{$1}'), { anchor: 'middle', size: 12.5 })).join('');
    const steps = [['input divider', L.inKeep], ['gain', Math.abs(L.r.Avo)], ['output divider', L.outKeep]].map(([t, f], i) => {
      const x = (xs[i] + xs[i + 1]) / 2;
      return k.arrow(xs[i] + 50, 22, xs[i + 1] - 50, 22, { w: 1.5, stroke: C.muted }) + k.mix(x, 14, `${t} ×${+f.toPrecision(3)}`, { anchor: 'middle', size: 12, fill: C.muted, weight: 600 });
    }).join('');
    const axis = k.path([[30, y(0)], [660, y(0)]], { stroke: C.muted, w: 1, dash: '4 4' }) + k.mix(32, y(0) + 16, '0 dB = {v_sig}', { size: 11, fill: C.muted });
    return k.svg(`Signal level through ${CALC().NAMES[s.id]}`, axis + bars + steps, 680, 276, 0);
  }
  function landscapeBody(s) {
    const C = CALC(), L = C.landscape(s.id, s.Rsig, s.RL), r = L.r;
    const facts = `<p class="m8x-note">${H(`R_sig = ${fmtR(s.Rsig)} → R_in = ${fmtR(r.Rin)} · A_vo = ${K().fmtGain(r.Avo)} · R_out = ${fmtR(r.Ro)} → R_L = ${s.RL === Infinity ? 'open' : fmtR(s.RL)}`)}</p>`;
    const ask = `<p class="m8s-prompt">Where does this setup lose more of the signal?</p><div class="m8s-row" role="group" aria-label="Your prediction">`
      + Object.keys(PRED).map(key => btn('predict', key, PRED[key], { on: s.pick === key, disabled: !!s.pick })).join('') + '</div>';
    if (!s.pick) return stagePills('pick', s.id) + facts + ask;
    const ok = s.pick === L.worse;
    const why = `Input keeps ${(100 * L.inKeep).toFixed(0)} % (R_in / (R_in + R_sig)); output keeps ${(100 * L.outKeep).toFixed(0)} % (R_L / (R_L + R_out)).`;
    return stagePills('pick', s.id) + facts + ask
      + `<div class="m8s-reveal ${ok ? 'ok' : 'warn'}"><b>${ok ? 'Correct.' : `Not quite: ${PRED[L.worse].toLowerCase()}.`}</b> <span>${H(why)}</span></div>`
      + `<div class="m8s-fig">${landscapeSvg(L, s)}</div>`;
  }
  function landscapeReduce(s, act, v) {
    if (act === 'pick') return { id: v, pick: null };
    if (act === 'predict') return s.pick ? {} : { pick: v };
    if (act === 'param') return { [v[0]]: v[1], pick: null };
    return {};
  }

  /* ------------------------------------------------------------ compare (Comparison) */
  const CMP = Object.freeze({ Av: '|A_v|', Gv: '|G_v|', Rin: 'R_in', Ro: 'R_out' });
  function compareSvg(s) {
    const k = K(), C = CALC(), rows = C.IDS.map(id => ({ id, v: C.METRICS[s.metric].get(C.twoPort(id, s.Rsig, s.RL)) }));
    const fin = rows.map(r => r.v).filter(v => Number.isFinite(v) && v > 0);
    const lo = Math.floor(Math.log10(Math.min(...fin))), hi = Math.max(Math.ceil(Math.log10(Math.max(...fin))), lo + 1);
    const x0 = 190, x1 = 560, X = v => x0 + ((x1 - x0) * (Math.log10(v) - lo)) / (hi - lo);
    const grid = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map(e => k.path([[X(10 ** e), 26], [X(10 ** e), 30 + rows.length * 32]], { stroke: k.C.line, w: 1 })
      + k.mix(X(10 ** e), 20, s.metric.startsWith('R') ? fmtR(10 ** e) : `${10 ** e}`, { anchor: 'middle', size: 11, fill: k.C.muted })).join('');
    const bars = rows.map((r, i) => {
      const y = 34 + i * 32, w = Number.isFinite(r.v) ? Math.max(X(r.v) - x0, 2) : x1 - x0 + 20, col = BJT.has(r.id) ? k.C.violet : k.C.teal;
      return k.mix(x0 - 10, y + 15, C.NAMES[r.id].replace(/(R_\w+)/g, '{$1}'), { anchor: 'end', size: 13 })
        + `<rect x="${x0}" y="${y}" width="${w}" height="20" rx="4" fill="${col}" fill-opacity="${Number.isFinite(r.v) ? 0.8 : 0.35}"/>`
        + k.mix(x0 + w + 8, y + 15, Number.isFinite(r.v) ? fmtV(s.metric, r.v) : '∞', { size: 12.5, weight: 650 });
    }).join('');
    return k.svg(`${CMP[s.metric]} of the eight stages`, grid + bars, 680, 46 + rows.length * 32, 0);
  }
  function compareBody(s) {
    return `<div class="m8s-pills" role="group" aria-label="Quantity">${Object.keys(CMP).map(m => btn('metric', m, H(CMP[m]), { on: m === s.metric })).join('')}</div>`
      + `<p class="m8x-note">${H('Each stage at its section\'s worked example. Logarithmic scale; teal bars are MOSFET stages, violet bars BJT stages. Move R_sig and R_L to see which numbers depend on the source and the load.')}</p>`
      + `<div class="m8s-fig">${compareSvg(s)}</div>`;
  }

  /* ------------------------------------------------------------ mount */
  const SPECS = {
    explorer: () => ({ badge: 'Studio 8.0', title: 'Configuration Explorer', initial: { id: 'cs' }, body: explorerBody,
      reduce: (s, act, v) => (act === 'pick' ? { id: v } : act === 'go' ? go(v) : {}) }),
    rank: () => ({ badge: 'Predict', title: 'Rank the Stages', initial: { metric: 'Rin', picks: [] }, body: rankBody, reduce: rankReduce }),
    landscape: () => ({ badge: 'Studio 8.1b', title: 'Signal Landscape: Where Is the Signal Lost?', initial: { id: 'ce', Rsig: 5, RL: 2, pick: null },
      sliders: [['Rsig', 'Source resistance R_sig', RSIG], ['RL', 'Load R_L', RLOAD]], body: landscapeBody, reduce: landscapeReduce }),
    compare: () => ({ badge: 'Studio 8.10', title: 'Live Configuration Comparison', initial: { metric: 'Gv', Rsig: 5, RL: Infinity },
      sliders: [['Rsig', 'Source resistance R_sig', RSIG], ['RL', 'Load R_L', RLOAD]], body: compareBody,
      reduce: (s, act, v) => (act === 'metric' ? { metric: v } : act === 'param' ? { [v[0]]: v[1] } : {}) })
  };
  const registry = root.M8SectionSpecs = root.M8SectionSpecs || {};
  Object.assign(registry, SPECS);

  function mountAll() {
    document.querySelectorAll('[data-m8-tool]').forEach(host => {
      const make = registry[host.dataset.m8Tool];
      try {
        if (!make) throw new Error('No section tool named ' + host.dataset.m8Tool);
        widget(host, make());
      } catch (error) {
        console.error('Module 8 section tool failed to start:', error);
        host.innerHTML = '<p class="m8s-note warn">This interactive tool could not start. Reload the page to try again.</p>';
      }
    });
  }
  root.M8SectionUI = Object.freeze({ widget, btn, slider, stagePills, meter, fmtR, RSIG, RLOAD, BJT, mountAll });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else setTimeout(mountAll, 0);
})(window);
