/*
 * Electronic Circuits · Module 8 · section tools: shared arithmetic for the Overview, Characterizing,
 * Comparison and Design widgets. Uses the studio models: CS (m8_studio_cs.js) and the other
 * stages (m8_studio_stage_models.js), each at its section's worked example values.
 */
(function (root) {
  'use strict';

  const node = typeof module === 'object' && module.exports;
  const CS = node ? require('./m8_studio_cs.js') : root.M8StudioCS;
  const ST = (node ? require('./m8_studio_stage_models.js') : root.M8StageModels).STAGES;

  const IDS = Object.freeze(['cs', 'csrs', 'cg', 'ce', 'cere', 'cb', 'sf', 'ef']);
  const NAMES = Object.freeze({
    cs: 'Common source', csrs: 'CS with R_S', cg: 'Common gate', ce: 'Common emitter',
    cere: 'CE with R_E', cb: 'Common base', sf: 'Source follower', ef: 'Emitter follower'
  });
  const VIEW = Object.freeze({ cs: 'cs', csrs: 'csrs', cg: 'cg', ce: 'ce', cere: 'bjtmore', cb: 'bjtmore', sf: 'sf', ef: 'ef' });

  const stage = id => (id === 'cs' ? { BASE: CS.BASE, model: CS.model } : ST[id]);
  function twoPort(id, Rsig, RL) {
    const st = stage(id);
    if (!st) throw new Error('Unknown stage: ' + id);
    const r = st.model({ ...st.BASE, Rsig, RL });
    return { Rin: r.Rin, Avo: r.Avo, Ro: r.Ro, Av: r.Av, Gv: r.Gv, divider: r.Rin === Infinity ? 1 : r.Rin / (r.Rin + Rsig) };
  }

  // stages left to right; each is loaded by the next stage's R_in and driven by the previous R_out
  function cascade(ids, Rsig, RL) {
    const loads = [];
    for (let i = ids.length - 1; i >= 0; i--) {
      const RLi = i === ids.length - 1 ? RL : twoPort(ids[i + 1], 1, loads[0]).Rin;
      loads.unshift(RLi);
    }
    let Rsrc = Rsig, Gv = 1;
    const stages = ids.map((id, i) => {
      const r = twoPort(id, Rsrc, loads[i]);
      Gv *= i === 0 ? r.Gv : r.Av;
      const out = { id, Rsrc, RL: loads[i], Rin: r.Rin, Ro: r.Ro, Av: r.Av, Avo: r.Avo, divider: r.divider };
      Rsrc = r.Ro;
      return Object.freeze(out);
    });
    return Object.freeze({ stages: Object.freeze(stages), Gv });
  }

  // signal level (relative to v_sig) at v_sig, v_i, the open-circuit output and the loaded output
  function landscape(id, Rsig, RL) {
    const r = twoPort(id, Rsig, RL), inKeep = r.divider, outKeep = Math.abs(r.Av / r.Avo);
    const worse = Math.abs(inKeep - outKeep) < 0.02 ? 'neither' : inKeep < outKeep ? 'input' : 'output';
    return Object.freeze({ levels: [1, inKeep, inKeep * Math.abs(r.Avo), Math.abs(r.Gv)], inKeep, outKeep, worse, r });
  }

  const METRICS = Object.freeze({
    Rin: { label: 'R_in', get: r => r.Rin, unit: 'kΩ' }, Ro: { label: 'R_out', get: r => r.Ro, unit: 'kΩ' },
    Av: { label: '|A_v|', get: r => Math.abs(r.Av), unit: 'V/V' }, Gv: { label: '|G_v|', get: r => Math.abs(r.Gv), unit: 'V/V' }
  });
  function rank(metric, Rsig, RL) {
    const m = METRICS[metric];
    if (!m) throw new Error('Unknown metric: ' + metric);
    return IDS.map((id, i) => ({ id, i, value: m.get(twoPort(id, Rsig, RL)) }))
      .sort((a, b) => (b.value - a.value) || (a.i - b.i)).map(({ id, value }) => Object.freeze({ id, value }));
  }
  // equal values, with ∞ equal only to ∞
  const same = (a, b) => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
  // one point per place whose stage has the right value there (stages with equal values may swap)
  function score(guess, ranked) {
    const value = Object.fromEntries(ranked.map(x => [x.id, x.value]));
    return guess.reduce((n, id, i) => n + (ranked[i] && same(value[id], ranked[i].value) ? 1 : 0), 0);
  }

  const api = Object.freeze({ IDS, NAMES, VIEW, METRICS, twoPort, cascade, landscape, rank, score, same });
  if (node) module.exports = api;
  else root.M8SectionCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
