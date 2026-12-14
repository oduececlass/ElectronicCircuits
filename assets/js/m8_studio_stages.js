/*
 * Electronic Circuits · Module 8 Configuration Studio · studio configurations for Topics 8.2–8.6
 * Joins the stage models (m8_studio_stage_models.js), the large-signal engine (m8_studio_engine.js)
 * and the drawings (m8_studio_stage_draw.js) into one config per stage, with the words each tab shows.
 * Registers window.M8StudioConfigs.{csrs, cg, ce, cere, cb, sf, ef}.
 */
(function (root) {
  'use strict';

  const M = root.M8StageModels, E = root.M8StudioEngine, D = root.M8StageDraw;
  const K = () => root.M8StudioKit;
  const term = (key, sym, color, note, extra = {}) => Object.freeze({ key, sym, color, note, ...extra });
  const halveGm = p => ({ ...p, gm: p.gm / 2 });

  const TEXT = {
    csrs: { badge: 'Studio 8.3', title: 'CS with Source Degeneration Studio', model: 'T',
      path: { div: '× {R_in}/({R_in} + {R_sig})', gm: '× {g_m}/(1 + {g_m}{R_S})', load: '× −({R_D} ∥ {R_L})', i: 'i_d' },
      morph4: 'Replace the MOSFET with its T-model (r_o → ∞). The current i flows through 1/g_m and R_S in series, and the same i is drawn through R_D ∥ R_L.',
      eqTerms: [term('gm', 'g_m', 'teal', 'Turns gate voltage into drain current. With degeneration it matters less, because 1 + g_m R_S grows with it.'),
        term('RD', 'R_D', 'amber', 'Turns the drain signal current into the output voltage.'),
        term('RS', 'R_S', 'violet', 'Degeneration: v_gs = v_i − i_d R_S, so R_S feeds back part of the output current.'),
        term('RL', 'R_L', 'rose', 'The load shares the drain signal current with R_D.')],
      equation: t => `<span>${h('A_v')} = −</span>${t.gm}<span>(</span>${t.RD}<span>∥</span>${t.RL}<span>) / (1 +</span>${t.gm}${t.RS}<span>)</span>`,
      xrayEnd: 'R_S carries the same current as the transistor, so the source voltage rises and falls with the signal.' },
    cg: { badge: 'Studio 8.4', title: 'Common-Gate Configuration Studio', model: 'T',
      path: { div: '× (1/{g_m})/({R_sig} + 1/{g_m})', gm: '× {g_m}', load: '× ({R_D} ∥ {R_L})', i: 'i_d' },
      morph4: 'Replace the MOSFET with its T-model. The gate is at AC ground, so v_sig drives 1/g_m through R_sig: R_in = 1/g_m, and the same current reaches the drain.',
      eqTerms: [term('gm', 'g_m', 'teal', 'Sets both the gain g_m R_D and the input resistance 1/g_m.'),
        term('RD', 'R_D', 'amber', 'Turns the drain signal current into the output voltage.'),
        term('RL', 'R_L', 'rose', 'The load shares the drain signal current with R_D.'),
        term('Rsig', 'R_sig', 'violet', 'Forms a divider with the small R_in = 1/g_m, so it controls G_v.', { metric: 'Gv' })],
      equation: t => `<span>${h('A_v')} =</span>${t.gm}<span>(</span>${t.RD}<span>∥</span>${t.RL}<span>),&nbsp; ${h('G_v')} = ${h('A_v')} · (1/</span>${t.gm}<span>) / (</span>${t.Rsig}<span>+ 1/</span>${t.gm}<span>)</span>`,
      xrayEnd: 'The signal current enters at the source and the same current leaves at the drain: the gate carries none.' },
    ce: { badge: 'Studio 8.5', title: 'Common-Emitter Configuration Studio', model: 'pi',
      path: { div: '× {r_π}/({r_π} + {R_sig})', gm: '× {g_m}', load: '× −({R_C} ∥ {r_o} ∥ {R_L})', i: 'i_c' },
      morph4: 'Replace the BJT with its hybrid-π model. r_π loads the input, and g_m v_π flows into R_C ∥ r_o ∥ R_L.',
      eqTerms: [term('gm', 'g_m', 'teal', 'Set by the bias: g_m = I_C / V_T. It also sets r_π = β / g_m.'),
        term('RC', 'R_C', 'amber', 'Turns the collector signal current into the output voltage.'),
        term('ro', 'r_o', 'violet', 'The Early effect. Usually larger than R_C, so it trims the gain slightly.'),
        term('RL', 'R_L', 'rose', 'The load shares the collector signal current.')],
      equation: t => `<span>${h('A_v')} = −</span>${t.gm}<span>(</span>${t.RC}<span>∥</span>${t.ro}<span>∥</span>${t.RL}<span>)</span>`,
      xrayEnd: 'Unlike the MOSFET, the base draws current: i_B = i_C / β flows in through R_sig.' },
    cere: { badge: 'Studio 8.6', title: 'CE with Emitter Resistance Studio', model: 'T',
      path: { div: '× {R_in}/({R_in} + {R_sig})', gm: '× α/({r_e} + {R_E})', load: '× −({R_C} ∥ {R_L})', i: 'i_c' },
      morph4: 'Replace the BJT with its T-model. i_e flows through r_e and R_E in series, and the collector current α i_e is drawn through R_C ∥ R_L.',
      eqTerms: [term('gm', 'r_e', 'teal', 'r_e = α / g_m is small next to R_E, so it hardly matters.', { vary: halveGm, what: 'Double r_e (halve g_m)' }),
        term('RC', 'R_C', 'amber', 'Turns the collector signal current into the output voltage.'),
        term('RE', 'R_E', 'violet', 'Degeneration: with R_E ≫ r_e the gain is about −R_C / R_E.'),
        term('RL', 'R_L', 'rose', 'The load shares the collector signal current.')],
      equation: t => `<span>${h('A_v')} = −α (</span>${t.RC}<span>∥</span>${t.RL}<span>) / (</span>${t.gm}<span>+</span>${t.RE}<span>)</span>`,
      xrayEnd: 'R_E carries the emitter current i_C + i_B; the base current is about 1 % of it.' },
    cb: { badge: 'Studio 8.7', title: 'Common-Base Configuration Studio', model: 'T',
      path: { div: '× {r_e}/({r_e} + {R_sig})', gm: '× {g_m}', load: '× ({R_C} ∥ {R_L})', i: 'i_c' },
      morph4: 'Replace the BJT with its T-model. The base is at AC ground, so the input sees r_e, and the collector current α i_e flows into R_C ∥ R_L.',
      eqTerms: [term('gm', 'g_m', 'teal', 'Sets the gain g_m R_C and the input resistance r_e = α / g_m.'),
        term('RC', 'R_C', 'amber', 'Turns the collector signal current into the output voltage.'),
        term('RL', 'R_L', 'rose', 'The load shares the collector signal current.'),
        term('Rsig', 'R_sig', 'violet', 'Forms a divider with the tiny R_in = r_e, so it controls G_v.', { metric: 'Gv' })],
      equation: t => `<span>${h('A_v')} =</span>${t.gm}<span>(</span>${t.RC}<span>∥</span>${t.RL}<span>),&nbsp; ${h('G_v')} = ${h('A_v')} · ${h('r_e')} / (${h('r_e')} +</span>${t.Rsig}<span>)</span>`,
      xrayEnd: 'Almost all of the input current reappears at the collector: the current gain is α.' },
    sf: { badge: 'Studio 8.8', title: 'Source-Follower Configuration Studio', model: 'T',
      path: { div: '× {R_in}/({R_in} + {R_sig})', gm: '× {g_m}/(1 + {g_m}({R_S} ∥ {R_L}))', load: '× ({R_S} ∥ {R_L})', i: 'i_d' },
      morph4: 'Replace the MOSFET with its T-model. The drain is at AC ground and the output is the source: 1/g_m and R_S ∥ R_L form a voltage divider.',
      eqTerms: [term('gm', 'g_m', 'teal', 'A larger g_m makes 1/g_m smaller, so the gain moves closer to 1 and R_out falls.'),
        term('RS', 'R_S', 'amber', 'The lower arm of the divider with 1/g_m.'),
        term('RL', 'R_L', 'rose', 'Appears in parallel with R_S: a heavy load pulls the gain down.')],
      equation: t => `<span>${h('A_v')} =</span>${t.gm}<span>R / (1 +</span>${t.gm}<span>R),&nbsp; R =</span>${t.RS}<span>∥</span>${t.RL}`,
      xrayEnd: 'The source follows the gate: the drain current changes just enough to move the source with the input.' },
    ef: { badge: 'Studio 8.9', title: 'Emitter-Follower Configuration Studio', model: 'pi',
      path: { div: '× {R_in}/({R_in} + {R_sig})', gm: '× (β+1)/({r_π} + (β+1)R)', load: '× ({R_E} ∥ {R_L})', i: 'i_e' },
      morph4: 'Replace the BJT with its hybrid-π model. The collector is at AC ground; r_π and (β + 1)(R_E ∥ R_L) divide the input.',
      eqTerms: [term('beta', 'β', 'teal', 'Reflects R_E ∥ R_L into the base, multiplied by β + 1.'),
        term('RE', 'R_E', 'amber', 'With R_L, the emitter load R = R_E ∥ R_L.'),
        term('RL', 'R_L', 'rose', 'A small load lowers R and pulls the gain below 1.'),
        term('gm', 'r_π', 'violet', 'r_π = β / g_m sits in series with the reflected load.', { vary: halveGm, what: 'Double r_π (halve g_m)' })],
      equation: t => `<span>${h('A_v')} = (</span>${t.beta}<span>+ 1) R / (</span>${t.gm}<span>+ (</span>${t.beta}<span>+ 1) R),&nbsp; R =</span>${t.RE}<span>∥</span>${t.RL}`,
      xrayEnd: 'The base current is small, but it is not zero: the emitter carries i_C + i_B.' }
  };
  const h = s => K().html(s);

  // part keys in the drawings for a parameter key
  function partsOf(st, key) {
    const s = st.spec;
    if (key === s.top) return ['top'];
    if (key === s.bot) return ['bot'];
    if (key === 'gm') return ['dep', 'rint', 'rpi'];
    if (key === 'beta') return ['dep', 'rpi'];
    return [key];
  }
  const recolor = (st, colors) => colors && Object.fromEntries(Object.entries(colors).flatMap(([key, c]) => partsOf(st, key).map(k => [k, c])));

  function words(st, t) {
    const s = st.spec, n = D.names(s), out = D.outName(s), node = { D: 'drain', S: 'source', C: 'collector', E: 'emitter' }[out];
    const inNode = s.dev === 'nmos' ? 'source' : 'emitter', okRegion = s.dev === 'nmos' ? 'saturation' : 'active';
    return {
      okRegion, node, inNode,
      names: { I: n.I, V: 'V_' + out },
      morph: [
        { label: '1 · Full circuit', caption: `The complete stage: ${n.bias} sets the DC bias${s.input === 'gate' ? ' and v_sig rides on top' : `, and C_C1 couples v_sig into the ${inNode}`}. C_C2 couples the ${node} to the load. The teal label is the DC ${node} voltage.` },
        { label: '2 · Zero DC sources', caption: `For the signal every DC source is a constant: ${n.supply} becomes an AC ground and ${n.bias} a short${s.bot === 'I' ? ', and the bias current source becomes an open circuit' : ''} (amber).` },
        { label: '3 · Short capacitors', caption: `At the signal frequency the coupling capacitors are shorts (teal), so R_L hangs directly on the ${node}${s.input === 'bot' ? ` and v_sig drives the ${inNode} through R_sig` : ''}.` },
        { label: '4 · Small-signal model', caption: t.morph4 }
      ],
      captions: {
        path: `<b>Gain path.</b> Follow the signal from v_sig to v_o: the input divider, the transistor's transconductance, then the resistance the output current flows into.${t.path.load.includes('−') ? ' The minus sign is the inversion.' : ' There is no inversion.'}`,
        wave: `<b>Input and output from the large-signal model</b> (${s.dev === 'nmos' ? 'square-law MOSFET, V_DD = 10 V, V_t = 1 V, V_OV = 0.2 V' : 'Ebers–Moll BJT, V_CC = 12 V, V_BE ≈ 0.7 V'}). The dashed trace is the small-signal prediction G_v v_sig. Raise v_sig to see where the output leaves the prediction.`,
        predict: '<b>Commit a prediction, then reveal it.</b> The highlighted part is the one that changes. Each reveal compares the formula before and after the change.',
        fault: `<b>Fault bench.</b> Pick a fault to see the DC ${node} voltage, the current and the output the oscilloscope would show, or try a mystery fault and diagnose it from the measurements.`,
        eqmap: '<b>Colour-coded equation map.</b> Each term has the colour of its part in the circuit. Select a term to isolate it and see what changing it would do.',
        xray: `<b>X-ray: current flow, slowed down.</b> Dots move with the current and go faster where it is larger. In total-current mode the bias current flows all the time, while C_C2 passes only the signal, back and forth. ${t.xrayEnd}`
      },
      kclLabel: `At the ${s.out === 'top' ? node : inNode} node`,
      xrayLabels: { vgs: 'Signal v_sig', vD: `${node[0].toUpperCase()}${node.slice(1)} voltage v_${out}` }
    };
  }

  function pathNotes(st, t, ctx) {
    const k = K(), p = ctx.p, r = st.model(p), g = st.path(p), vi = p.vsig * g.divider, i = +(g.Gm * vi).toPrecision(3), vo = g.sign * i * g.Rload;
    return [
      r.Rin === Infinity ? `Input: R_in = ∞, so all of v_sig = ${k.fmtmV(p.vsig)} reaches the input.` : `Input: R_in = ${k.fmtR(r.Rin)} against R_sig = ${k.fmtR(p.Rsig)}, so v_i = ${(+g.divider.toPrecision(3))} × v_sig = ${k.fmtmV(vi)}.`,
      `Transistor: ${t.path.i} = ${+g.Gm.toPrecision(3)} mS × ${k.fmtmV(vi)} = ${i} µA.`,
      `Output: v_o = ${g.sign < 0 ? '−' : ''}${t.path.i} × ${k.fmtR(g.Rload)} = ${k.fmtmV(vo)}.`,
      `Overall: G_v = v_o / v_sig = ${k.fmtGain(r.Gv)}.`
    ];
  }

  function eqNote(st, t, ctx, key) {
    const tm = t.eqTerms.find(x => x.key === key);
    if (!tm) return '<p>Select a coloured term in the equation to isolate its part.</p>';
    const metric = tm.metric || 'Av', p = ctx.p, now = st.model(p)[metric];
    if (p[tm.key] === Infinity) return `<p><b>${h(tm.sym)}</b> · ${h(tm.note)}</p><p>${h(tm.sym)} is open now: set it with the slider to see its effect.</p>`;
    const next = st.model(tm.vary ? tm.vary(p) : { ...p, [tm.key]: p[tm.key] * 2 })[metric];
    return `<p><b>${h(tm.sym)}</b> · ${h(tm.note)}</p><p>${h(`${tm.what || 'Double ' + tm.sym} and |${metric === 'Av' ? 'A_v' : 'G_v'}| would be ${Math.abs(next).toFixed(2)} instead of ${Math.abs(now).toFixed(2)}.`)}</p>`;
  }

  function makeConfig(id) {
    const st = { ...M.STAGES[id], id }, t = TEXT[id], w = words(st, t), title = t.title.replace(/ Studio$/, '').replace(/ Configuration$/, '');
    const ctxOf = ctx => ({ ...ctx, design: E.design(st, ctx.p) });
    const model = p => {
      const dc = E.dcPoint(st, p);
      return Object.freeze({ ...st.model(p), ID: dc.I, VD: dc.VD, region: dc.region });
    };
    const edges = D.xrayEdges(st, t), keys = edges.map(e => e.key), sym = Object.fromEntries(edges.map(e => [e.key, e.sym]));
    return Object.freeze({
      id, badge: t.badge, title: t.title, BASE: st.BASE, params: st.params, faults: st.faults, predictions: st.predictions,
      morph: Object.freeze(w.morph), captions: Object.freeze(w.captions), eqTerms: Object.freeze(t.eqTerms),
      names: w.names, okRegion: w.okRegion, biasFix: 'move the sliders back toward the section\'s values to restore the bias.',
      healthyNote: `Healthy stage: the bias is as designed and the measured gain matches G_v.`,
      waveTitle: `${title} input and output waveforms`, modelParts: ['dep', 'rint', 'rpi', 'ro'],
      model, wave: (p, f) => E.wave(st, p, f),
      drawFull: (step, ctx, o = {}) => D.drawFull(st, title, step, ctxOf(ctx), o),
      drawSmall: (ctx, o = {}) => D.drawSmall(st, t.model, title, ctx, { ...o, colors: recolor(st, o.colors) }),
      drawPath: ctx => D.drawPath(st, t.model, title, t.path, ctx),
      drawEq: (ctx, focus) => {
        const all = Object.fromEntries(t.eqTerms.map(x => [x.key, K().C[x.color]]));
        const colors = focus ? Object.fromEntries(Object.keys(all).map(key => [key, key === focus ? all[key] : 'var(--line,#cfd8d4)'])) : all;
        return D.drawSmall(st, t.model, title, ctx, { colors: recolor(st, colors) });
      },
      pathNotes: ctx => pathNotes(st, t, ctx),
      equationHtml: t.equation, eqNote: (ctx, key) => eqNote(st, t, ctx, key),
      branches: p => (st.spec.out === 'top' ? [[st.spec.top, p[st.spec.top]], ...(st.spec.ro ? [['ro', p.ro]] : []), ['RL', p.RL]] : [[st.spec.bot, p[st.spec.bot]], ['RL', p.RL]]),
      splitTitle: `Where the ${w.node} signal current goes`,
      xray: (p, th) => E.xray(st, p, th), xrayPeaks: p => E.xrayPeaks(st, p, keys), xrayEdges: edges, xrayGate: D.xrayGate(st.spec),
      xrayLabels: w.xrayLabels,
      kcl: Object.freeze({ label: w.kclLabel, lhs: st.kcl.lhs, rhs: st.kcl.rhs, sym })
    });
  }

  const configs = root.M8StudioConfigs = root.M8StudioConfigs || {};
  Object.keys(TEXT).forEach(id => { configs[id] = makeConfig(id); });
})(window);
