/*
 * Electronic Circuits · Module 8 · Design-section tools
 *   cascade — chain two or three stages, see each loading step and the total G_v
 *   trouble — a stage on the bench has one fault; read the meters and the scope, then name it
 * Registers into window.M8SectionSpecs; m8_section_tools.js mounts them.
 */
(function (root) {
  'use strict';

  const K = () => root.M8StudioKit, CALC = () => root.M8SectionCalc, UI = () => root.M8SectionUI;
  const H = s => K().html(s);
  const pct = f => `${(100 * f).toFixed(f < 0.995 ? 0 : 1)} %`;

  /* ------------------------------------------------------------ cascade builder */
  const PRESETS = Object.freeze([
    { label: 'CS alone', slots: ['cs', '', ''] },
    { label: 'CS → SF', slots: ['cs', 'sf', ''] },
    { label: 'CE → EF', slots: ['ce', 'ef', ''] },
    { label: 'CE → CE → EF', slots: ['ce', 'ce', 'ef'] },
    { label: 'CB → CE', slots: ['cb', 'ce', ''] }
  ]);
  const chosen = slots => slots.filter(Boolean);

  // each place the signal can be lost: the input divider and the divider at every stage's output
  function losses(c, Rsig) {
    const first = { where: `input (R_sig = ${K().fmtR(Rsig)} into R_in = ${K().fmtR(c.stages[0].Rin)})`, keep: c.stages[0].divider };
    return [first, ...c.stages.map((st, i) => ({
      where: `output of stage ${i + 1} (R_out = ${K().fmtR(st.Ro)} into ${st.RL === Infinity ? 'an open load' : K().fmtR(st.RL)})`,
      keep: st.Avo === 0 ? 1 : Math.abs(st.Av / st.Avo)
    }))];
  }

  function slotSelect(i, v) {
    const C = CALC(), none = i === 0 ? '' : `<option value=""${v ? '' : ' selected'}>(none)</option>`;
    const opts = C.IDS.map(id => `<option value="${id}"${id === v ? ' selected' : ''}>${K().esc(C.NAMES[id].replace(/_/g, ''))}</option>`).join('');
    return `<label class="m8x-slot"><span>Stage ${i + 1}</span><select data-slot="${i}" aria-label="Stage ${i + 1}">${none}${opts}</select></label>`;
  }

  function chainHtml(c, L, Rsig, RL) {
    const k = K(), C = CALC(), link = f => `<div class="m8x-link${f < 0.5 ? ' lossy' : ''}"><span>keeps</span><b>${pct(f)}</b></div>`;
    const cards = c.stages.map((st, i) => '<div class="m8x-hop">' + link(L[i].keep) + `<div class="m8x-card ${UI().BJT.has(st.id) ? 'bjt' : 'mos'}">`
      + `<b>${H(C.NAMES[st.id])}</b><span>${H('R_in')} ${k.fmtR(st.Rin)}</span><span>${H('A_vo')} ${k.fmtGain(st.Avo)}</span><span>${H('R_out')} ${k.fmtR(st.Ro)}</span></div></div>`).join('');
    return `<div class="m8x-chain"><div class="m8x-card src"><b>Source</b><span>${H('R_sig')} ${k.fmtR(Rsig)}</span></div>${cards}`
      + `<div class="m8x-hop">${link(L[L.length - 1].keep)}<div class="m8x-card src"><b>Load</b><span>${H('R_L')} ${RL === Infinity ? 'open' : k.fmtR(RL)}</span></div></div></div>`;
  }

  function cascadeBody(s) {
    const k = K(), ids = chosen(s.slots), c = CALC().cascade(ids, s.Rsig, s.RL), L = losses(c, s.Rsig);
    const worst = L.reduce((a, b) => (b.keep < a.keep ? b : a));
    const ideal = c.stages.reduce((g, st) => g * st.Avo, 1);
    const presets = `<div class="m8s-pills" role="group" aria-label="Presets">${PRESETS.map((p, i) => UI().btn('preset', i, H(p.label), { on: p.slots.join() === s.slots.join() })).join('')}</div>`;
    return presets + `<div class="m8x-slots">${s.slots.map((v, i) => slotSelect(i, v)).join('')}</div>` + chainHtml(c, L, s.Rsig, s.RL)
      + `<div class="m8s-meters m8x-meters">${UI().meter('Total G_v', k.fmtGain(c.Gv))}${UI().meter('In dB', `${(20 * Math.log10(Math.abs(c.Gv) || 1e-9)).toFixed(1)} dB`)}`
      + `${UI().meter('Unloaded product of A_vo', k.fmtGain(ideal))}${UI().meter('Signal kept by dividers', pct(Math.abs(c.Gv / ideal) || 0))}</div>`
      + `<p class="m8s-note ${worst.keep < 0.5 ? 'warn' : 'ok'}">${H(`Biggest loss: the ${worst.where} keeps only ${pct(worst.keep)}.`)}`
      + `${worst.keep < 0.5 ? ' Put a stage with a lower output resistance or a higher input resistance at that point.' : ''}</p>`;
  }
  function cascadeReduce(s, act, v) {
    if (act === 'preset') return { slots: [...PRESETS[+v].slots] };
    if (act === 'param') return { [v[0]]: v[1] };
    if (act === 'slot') {
      const [i, id] = v, next = s.slots.map((x, j) => (j === i ? id : x));
      return { slots: next[0] ? next : [s.slots[0], ...next.slice(1)] };
    }
    return {};
  }

  /* ------------------------------------------------------------ troubleshooting challenge */
  const benchP = cfg => ({ ...cfg.BASE, RL: 10 });
  function cases() {
    const out = [];
    CALC().IDS.forEach(id => {
      const cfg = root.M8StudioConfigs[id];
      cfg.faults.forEach(f => { if (root.M8StudioViews.visible(cfg, benchP(cfg), f.key)) out.push({ id, key: f.key }); });
    });
    return out;
  }
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function readingRows(cfg, healthy, w) {
    const k = K(), S = root.M8StudioScope, n = cfg.names || { I: 'I_D', V: 'V_D' }, m0 = S.measure(healthy), m = S.measure(w);
    const row = (label, a, b) => `<tr><td>${H(label)}</td><td>${a}</td><td>${b}</td></tr>`;
    return `<div class="m8x-tablewrap"><table class="m8x-table"><thead><tr><th>Reading</th><th>Expected</th><th>On the bench</th></tr></thead><tbody>`
      + row('DC ' + n.V, `${healthy.dc.VD.toFixed(2)} V`, `${w.dc.VD.toFixed(2)} V`)
      + row('DC ' + n.I, `${healthy.dc.ID.toFixed(2)} mA`, `${w.dc.ID.toFixed(2)} mA`)
      + row('Output peak', k.fmtmV(m0.outPeak), k.fmtmV(m.outPeak))
      + row('Measured gain', k.fmtGain(m0.gain), k.fmtGain(m.gain)) + '</tbody></table></div>';
  }
  function troubleBody(s) {
    const C = CALC(), c = s.deck[s.round % s.deck.length], cfg = root.M8StudioConfigs[c.id], p = benchP(cfg);
    const f = cfg.faults.find(x => x.key === c.key), w = cfg.wave(p, c.key), healthy = cfg.wave(p);
    const done = s.guess !== null, ok = s.guess === c.key;
    const fig = cfg.drawFull(0, { p, r: w.dc }, done ? { mark: f.mark } : {})
      + root.M8StudioScope.scope(w, { title: 'Oscilloscope on the bench', linearLabel: 'expected (healthy)' });
    const choices = cfg.faults.map(x => UI().btn('guess', x.key, H(x.label), { on: s.guess === x.key, disabled: done,
      cls: done && x.key === c.key ? 'is-answer' : '' })).join('');
    const reveal = done ? `<div class="m8s-reveal ${ok ? 'ok' : 'warn'}"><b>${ok ? 'Correct.' : `Not quite. The fault was: ${H(f.label)}.`}</b> <span>${H(f.symptom)}</span></div>`
      + UI().btn('next', 0, 'Next stage on the bench →', { cls: 'm8s-go' }) : '';
    return `<p class="m8x-note">${H(`Bench ${s.round + 1}: ${C.NAMES[c.id]} stage, built to its section's worked example, with R_L = 10 kΩ and one fault. Compare the readings with the expected values, then name the fault.`)}</p>`
      + `<div class="m8s-grid"><div class="m8s-main"><div class="m8s-fig">${fig}</div></div>`
      + `<aside class="m8s-side"><div class="m8s-panel">${readingRows(cfg, healthy, w)}<p class="m8s-kicker">Which fault is it?</p>`
      + `<div class="m8s-list">${choices}</div>${reveal}<p class="m8s-score">Score: ${s.right} of ${s.tries}</p></div></aside></div>`;
  }
  function troubleReduce(s, act, v) {
    if (act === 'guess') {
      if (s.guess !== null) return {};
      const c = s.deck[s.round % s.deck.length];
      return { guess: v, tries: s.tries + 1, right: s.right + (v === c.key ? 1 : 0) };
    }
    if (act === 'next') return { round: s.round + 1, guess: null };
    return {};
  }

  const registry = root.M8SectionSpecs = root.M8SectionSpecs || {};
  Object.assign(registry, {
    cascade: () => ({ badge: 'Studio 8.11', title: 'Cascade Builder', initial: { slots: ['cs', 'sf', ''], Rsig: 5, RL: 1 },
      sliders: [['Rsig', 'Source resistance R_sig', UI().RSIG], ['RL', 'Load R_L', UI().RLOAD]], body: cascadeBody, reduce: cascadeReduce }),
    trouble: () => {
      const deck = shuffle(cases());
      if (!deck.length) throw new Error('No visible faults to build the troubleshooting deck');
      return { badge: 'Challenge', title: 'Troubleshoot the Bench', initial: { deck, round: 0, guess: null, right: 0, tries: 0 }, body: troubleBody, reduce: troubleReduce };
    }
  });
  root.M8SectionDesign = Object.freeze({ PRESETS, losses, cases, cascadeReduce, troubleReduce });
})(window);
