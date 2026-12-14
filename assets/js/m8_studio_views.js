/*
 * Electronic Circuits · Module 8 Configuration Studio · tab views
 * Each view returns {sub, fig, panel, cap} for the current state. Pure string builders:
 * the core (m8_studio_core.js) owns state and events (data-act buttons).
 */
(function (root) {
  'use strict';

  const kit = () => root.M8StudioKit;
  const H = s => kit().html(s);
  const btn = (act, v, label, o = {}) =>
    `<button type="button" class="m8s-btn${o.on ? ' is-on' : ''}${o.cls ? ' ' + o.cls : ''}" data-act="${act}" data-v="${v}"${o.disabled ? ' disabled' : ''}${o.on !== undefined ? ` aria-pressed="${!!o.on}"` : ''}>${label}</button>`;
  const row = (k, v, cls = '') => `<div class="m8s-read${cls ? ' ' + cls : ''}"><span>${k}</span><b>${v}</b></div>`;
  const gainOf = (q, r) => (q.label.startsWith('R') ? kit().fmtR(q.metric(r)) : `${q.metric(r).toFixed(1)} V/V`);

  function direction(before, after) {
    const tol = 0.02 * Math.max(Math.abs(before), Math.abs(after), 1e-9);
    return Math.abs(after - before) <= tol ? 'same' : after > before ? 'up' : 'down';
  }
  const DIR_TEXT = { up: 'Increase', same: 'Stay the same', down: 'Decrease' };

  /* ---------------------------------------------------------------- morph */
  function morph(cfg, s, ctx) {
    const steps = cfg.morph, last = steps.length - 1, C = kit().C;
    const model = Object.fromEntries((cfg.modelParts || ['gm', 'ro']).map(key => [key, C.violet]));
    const fig = s.step < last ? cfg.drawFull(s.step, ctx) : cfg.drawSmall(ctx, { colors: model });
    return {
      sub: `<div class="m8s-pills" role="group" aria-label="Conversion steps">${steps.map((st, i) => btn('step', i, st.label, { on: i === s.step })).join('')}</div>`,
      fig, cap: `<b>${steps[s.step].label.replace(/^\d+ · /, '')}.</b> ${steps[s.step].caption}`,
      panel: `<p class="m8s-kicker">Step ${s.step + 1} of ${steps.length}</p><ol class="m8s-steps">${steps.map((st, i) =>
        `<li class="${i === s.step ? 'is-on' : i < s.step ? 'is-done' : ''}">${kit().nota(st.label.replace(/^\d+ · /, ''))}</li>`).join('')}</ol>`
        + `<div class="m8s-row">${btn('step', Math.max(s.step - 1, 0), '← Back', { disabled: s.step === 0 })}${btn('step', Math.min(s.step + 1, last), 'Next step →', { disabled: s.step === last, cls: 'm8s-go' })}</div>`
    };
  }

  /* ---------------------------------------------------------------- gain path */
  function path(cfg, s, ctx) {
    return {
      fig: cfg.drawPath(ctx), cap: cfg.captions.path,
      panel: `<p class="m8s-kicker">Follow the signal</p><ol class="m8s-steps">${cfg.pathNotes(ctx).map(t => `<li>${H(t)}</li>`).join('')}</ol>`
    };
  }

  /* ---------------------------------------------------------------- waveforms */
  function status(cfg, w) {
    const ok = cfg.okRegion || 'saturation';
    if (w.dc.region !== ok) return ['warn', `The transistor is in ${w.dc.region}, not ${ok}. The small-signal gain no longer applies: ${cfg.biasFix || 'lower R_D or g_m to restore the bias.'}`];
    if (w.clipped) return ['warn', 'Clipping: the output no longer follows the small-signal prediction. Reduce v_sig or move the Q-point toward the middle of the swing.'];
    const sw = w.dc.swing, word = l => (l || '').replace(' limit', '');
    return ['ok', `Linear: the output follows G_v v_sig. Headroom is +${sw.up.toFixed(2)} V toward ${word(sw.upLabel) || 'cutoff'} and −${sw.down.toFixed(2)} V toward ${word(sw.downLabel) || 'triode'}.`];
  }
  function wave(cfg, s, ctx) {
    const w = cfg.wave(ctx.p), m = root.M8StudioScope.measure(w), [cls, text] = status(cfg, w);
    return {
      fig: root.M8StudioScope.scope(w, { showLimits: true, title: cfg.waveTitle || 'Common-source input and output waveforms' }), cap: cfg.captions.wave,
      panel: `<p class="m8s-kicker">Oscilloscope readings</p>` + row('Measured gain', kit().fmtGain(m.gain)) + row(H('Small-signal G_v'), kit().fmtGain(ctx.r.Gv))
        + row('Output peak', kit().fmtmV(m.outPeak)) + `<p class="m8s-note ${cls}">${H(text)}</p>`
    };
  }

  /* ---------------------------------------------------------------- predict → reveal */
  function predictDone(cfg, s) {
    return {
      fig: cfg.drawSmall({ p: s.p, r: cfg.model(s.p) }, {}), cap: cfg.captions.predict,
      panel: `<p class="m8s-kicker">All predictions made</p><p class="m8s-score">${s.pred.right} of ${s.pred.done} correct</p>`
        + `<p>Change the sliders and try the set again: the reveals use your current values.</p>${btn('predReset', 0, 'Start again', { cls: 'm8s-go' })}`
    };
  }
  function predict(cfg, s, ctx) {
    const qs = cfg.predictions, q = qs[s.pred.i];
    if (!q) return predictDone(cfg, s);
    const before = cfg.model(q.from(ctx.p)), after = cfg.model(q.to(ctx.p)), ans = direction(q.metric(before), q.metric(after));
    const shown = s.pred.pick ? q.to(ctx.p) : q.from(ctx.p);
    const choices = ['up', 'same', 'down'].map(d => btn('predPick', d, DIR_TEXT[d], { on: s.pred.pick === d, disabled: !!s.pred.pick })).join('');
    const reveal = !s.pred.pick ? '' : `<div class="m8s-reveal ${s.pred.pick === ans ? 'ok' : 'warn'}"><b>${s.pred.pick === ans ? 'Correct.' : `Not quite: it will ${DIR_TEXT[ans].toLowerCase()}.`}</b>`
      + `<p>${H(q.label)}: ${gainOf(q, before)} → ${gainOf(q, after)}</p><p>${H(q.explain)}</p>`
      + btn('predNext', 0, s.pred.i + 1 < qs.length ? 'Next prediction →' : 'See your score', { cls: 'm8s-go' }) + '</div>';
    return {
      fig: cfg.drawSmall({ p: shown, r: cfg.model(shown) }, { colors: { [q.part]: kit().C.amber } }), cap: cfg.captions.predict,
      panel: `<p class="m8s-kicker">Prediction ${s.pred.i + 1} of ${qs.length}</p><p class="m8s-prompt">${H(q.prompt)}</p>`
        + `<div class="m8s-row" role="group" aria-label="Your prediction">${choices}</div>${reveal}`
    };
  }

  /* ---------------------------------------------------------------- fault bench */
  const openOutput = key => key === 'cc2open' || key === 'outopen';
  function readings(cfg, w, key) {
    const m = root.M8StudioScope.measure(w), n = cfg.names || { I: 'I_D', V: 'V_D' };
    return row(H('DC meter ' + n.V), `${w.dc.VD.toFixed(2)} V`) + row(H('DC meter ' + n.I), `${w.dc.ID.toFixed(2)} mA`)
      + row('Transistor output peak (before C₂)', kit().fmtmV(m.outPeak)) + row('Peak across a connected load', kit().fmtmV(openOutput(key) ? 0 : m.outPeak)) + row('Generator to transistor output gain', kit().fmtGain(m.gain));
  }
  // true when a fault changes a bench reading at the current slider values
  function visible(cfg, p, key) {
    const a = cfg.wave(p), b = cfg.wave(p, key), ga = root.M8StudioScope.measure(a).gain, gb = root.M8StudioScope.measure(b).gain;
    const differs = (x, y, tol) => Math.abs(x - y) > tol * Math.max(Math.abs(x), Math.abs(y), 1e-3);
    return (openOutput(key) && Math.abs(ga) > 0) || differs(ga, gb, 0.03) || differs(a.dc.VD, b.dc.VD, 0.03) || differs(a.dc.ID, b.dc.ID, 0.03);
  }
  function bench(cfg, ctx, key, mark) {
    const w = cfg.wave(ctx.p, key);
    const fig = cfg.drawFull(0, { p: ctx.p, r: w.dc }, { mark })
      + root.M8StudioScope.scope(w, { title: 'Generator and transistor output before the coupling capacitor', linearLabel: 'expected (healthy)' });
    return { w, fig };
  }
  function faultExplore(cfg, s, ctx) {
    const f = cfg.faults.find(x => x.key === s.fault.key), { w, fig } = bench(cfg, ctx, f && f.key, f && f.mark);
    const list = [btn('faultPick', '', 'No fault', { on: !f })].concat(cfg.faults.map(x => btn('faultPick', x.key, H(x.label), { on: f === x }))).join('');
    return {
      fig, panel: `<p class="m8s-kicker">Inject a fault</p><div class="m8s-list">${list}</div>${readings(cfg, w, f && f.key)}`
        + `<p class="m8s-note ${f ? 'warn' : 'ok'}">${H(!f ? (cfg.healthyNote || 'Healthy stage: V_D is mid-supply and the measured gain matches G_v.')
          : visible(cfg, ctx.p, f.key) ? f.symptom : 'This fault changes nothing at the current settings. ' + f.symptom)}</p>`
    };
  }
  function faultMystery(cfg, s, ctx) {
    const key = s.fault.mystery;
    if (!key) return { fig: bench(cfg, ctx).fig, panel: `<p>A fault will be hidden in the circuit. Use the DC meter and the oscilloscope to name it.</p>${btn('mysteryNew', 0, 'Start a mystery fault', { cls: 'm8s-go' })}` };
    const f = cfg.faults.find(x => x.key === key), guessed = s.fault.guess;
    const { w, fig } = bench(cfg, ctx, key, guessed ? f.mark : null);
    const opts = cfg.faults.map(x => btn('mysteryGuess', x.key, H(x.label), { on: guessed === x.key, disabled: !!guessed })).join('');
    const verdict = !guessed ? '' : `<div class="m8s-reveal ${guessed === key ? 'ok' : 'warn'}"><b>${guessed === key ? 'Diagnosed.' : 'Not this one.'}</b> <span>${H('The fault was: ' + f.label + '. ' + f.symptom)}</span>${btn('mysteryNew', 0, 'Next mystery →', { cls: 'm8s-go' })}</div>`;
    return { fig, panel: `<p class="m8s-kicker">Mystery fault · measurements</p>${readings(cfg, w, f && f.key)}<p class="m8s-prompt">Which fault explains these readings?</p><div class="m8s-list">${opts}</div>${verdict}` };
  }
  function fault(cfg, s, ctx) {
    const v = s.fault.mode === 'mystery' ? faultMystery(cfg, s, ctx) : faultExplore(cfg, s, ctx);
    return { ...v, cap: cfg.captions.fault,
      sub: `<div class="m8s-pills" role="group" aria-label="Fault bench mode">${btn('faultMode', 'explore', 'Explore faults', { on: s.fault.mode === 'explore' })}${btn('faultMode', 'mystery', 'Mystery fault', { on: s.fault.mode === 'mystery' })}</div>` };
  }

  /* ---------------------------------------------------------------- equation map */
  function split(cfg, ctx) {
    const parts = cfg.branches(ctx.p).filter(([, r]) => r !== Infinity), g = parts.reduce((a, [, r]) => a + 1 / r, 0);
    const term = key => cfg.eqTerms.find(t => t.key === key);
    return parts.map(([key, r]) => {
      const share = 100 / r / g, t = term(key) || { sym: key, color: 'muted' };
      return `<div class="m8s-bar"><span>${H(t.sym)}</span><i><b style="width:${share.toFixed(1)}%;background:${kit().C[t.color]}"></b></i><em>${share.toFixed(0)}%</em></div>`;
    }).join('');
  }
  function eqNote(cfg, s, ctx) {
    if (cfg.eqNote) return s.eq ? cfg.eqNote(ctx, s.eq) : '<p>Select a coloured term in the equation to isolate its part.</p>';
    const t = cfg.eqTerms.find(x => x.key === s.eq);
    if (!t) return '<p>Select a coloured term in the equation to isolate its part.</p>';
    const without = t.key === 'gm' ? null : cfg.model({ ...ctx.p, [t.key]: Infinity });
    const what = without ? `Take ${t.sym} out of the parallel combination and |A_v| would be ${Math.abs(without.Av).toFixed(1)} instead of ${Math.abs(ctx.r.Av).toFixed(1)}.` : 'A_v is proportional to g_m: doubling g_m doubles the gain, as long as the bias stays in saturation.';
    return `<p><b>${H(t.sym)}</b> · ${H(t.note)}</p><p>${H(what)}</p>`;
  }
  function eqmap(cfg, s, ctx) {
    const chip = t => `<button type="button" class="m8s-chip" data-act="eq" data-v="${t.key}" aria-pressed="${s.eq === t.key}" style="--chip:${kit().C[t.color]}">${H(t.sym)}</button>`;
    const terms = Object.fromEntries(cfg.eqTerms.map(t => [t.key, chip(t)]));
    return {
      sub: `<div class="m8s-eq" role="group" aria-label="Equation terms">${cfg.equationHtml(terms)}</div>`,
      fig: cfg.drawEq(ctx, s.eq), cap: cfg.captions.eqmap,
      panel: `<p class="m8s-kicker">Selected term</p>${eqNote(cfg, s, ctx)}<p class="m8s-kicker">${H(cfg.splitTitle || 'Where the drain signal current goes')}</p>${split(cfg, ctx)}`
    };
  }

  root.M8StudioViews = Object.freeze({ morph, path, wave, predict, fault, eqmap, direction, visible });
})(typeof window !== 'undefined' ? window : globalThis);
