/*
 * Electronic Circuits · Module 8 Configuration Studio · common-source MOSFET (Topic 8.1)
 * Pure physics (model, wave, applyFault) is testable in Node; drawing code reads
 * window.M8StudioKit only when the studio renders in the browser.
 * Units: g_m in mS, resistances in kΩ, signals in mV, DC in V and mA.
 */
(function (root) {
  'use strict';

  const VDD = 10, VT = 1, VOV = 0.2;
  const BASE = Object.freeze({ gm: 5, RD: 10, ro: 40, RL: Infinity, Rsig: 5, vsig: 10 });

  // parallel combination; Infinity means "open"
  function par(...rs) {
    const g = rs.reduce((sum, r) => sum + (r === Infinity ? 0 : 1 / r), 0);
    return g === 0 ? Infinity : 1 / g;
  }
  const inv = r => (r === Infinity ? 0 : 1 / r);

  // square-law drain current (mA) for overdrive vov and drain-source voltage vds
  function isq(kn, vov, vds) {
    if (vov <= 0 || vds <= 0) return 0;
    return vds >= vov ? 0.5 * kn * vov * vov : kn * (vov * vds - 0.5 * vds * vds);
  }

  // root of a decreasing function on [lo, hi]
  function bisect(f, lo, hi) {
    let a = lo, b = hi;
    for (let i = 0; i < 90; i++) {
      const m = 0.5 * (a + b);
      if (f(m) > 0) a = m; else b = m;
    }
    return 0.5 * (a + b);
  }

  function model(p) {
    const kn = p.gm / VOV, vov = p.vov ?? VOV;
    const VD = bisect(v => (VDD - v) / p.RD - isq(kn, vov, v), 0, VDD);
    const ID = (VDD - VD) / p.RD;
    const region = vov <= 0 ? 'cutoff' : VD >= vov - 1e-9 ? 'saturation' : 'triode';
    const Ro = par(p.RD, p.ro), Av = -p.gm * par(p.RD, p.ro, p.RL);
    return Object.freeze({
      Rin: Infinity, Ro, Avo: -p.gm * Ro, Av, Gv: Av, ID, VD, VG: VT + vov, vov, region,
      swing: Object.freeze({ up: ID * par(p.RD, p.RL, p.ro), down: Math.max(VD - vov, 0) })
    });
  }

  const FAULTS = Object.freeze([
    { key: 'vglow', label: 'Gate bias set below V_t', mark: { part: 'VG', text: '{V_G} = 0.9 V' },
      symptom: 'V_D sits at V_DD and the output is flat. No drain current flows, so g_m = 0.' },
    { key: 'cc2open', label: 'Output coupling capacitor C_C2 open', mark: { part: 'CC2', text: 'open' },
      symptom: 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.' },
    { key: 'rdshort', label: 'R_D shorted', mark: { part: 'RD', text: 'short' },
      symptom: 'V_D = V_DD and the output is flat: the drain is tied straight to an AC ground.' },
    { key: 'rdbig', label: 'R_D fitted four times too large', mark: { part: 'RD', text: '× 4' },
      symptom: 'V_D falls below V_OV, so the transistor is in triode and the gain collapses to below 1.' }
  ].map(Object.freeze));

  function applyFault(p, key) {
    switch (key) {
      case 'vglow': return { p: { ...p, vov: -0.1 }, flags: {} };
      case 'cc2open': return { p: { ...p, RL: Infinity }, flags: {} };
      case 'rdshort': return { p: { ...p, RD: 0.001 }, flags: {} };
      case 'rdbig': return { p: { ...p, RD: p.RD * 4 }, flags: {} };
      default: return { p: { ...p }, flags: {} };
    }
  }

  // drain voltage for one input sample: KCL with RL returned to the coupling-capacitor voltage VD0
  function drainAt(q, kn, vov, VD0, vgs) {
    const gL = inv(q.RL), go = inv(q.ro);
    const kcl = v => (VDD - v) / q.RD + (VD0 - v) * gL - isq(kn, vov + vgs, v) - (v - VD0) * go;
    return bisect(kcl, 0, VDD + 5);
  }

  function wave(p, faultKey, n = 241) {
    const { p: q } = applyFault(p, faultKey);
    const dc = model(q), healthy = model(p), kn = q.gm / VOV;
    const vin = [], vo = [], vlin = [], vexp = [];
    for (let i = 0; i < n; i++) {
      const x = p.vsig * Math.sin(4 * Math.PI * i / (n - 1));
      vin.push(x);
      vo.push((drainAt(q, kn, dc.vov, dc.VD, x / 1000) - dc.VD) * 1000);
      vlin.push(healthy.Gv * x);
      vexp.push(dc.Gv * x);
    }
    const ref = Math.max(...vexp.map(Math.abs));
    const err = Math.max(...vo.map((v, i) => Math.abs(v - vexp[i])));
    return Object.freeze({ vin, vo, vlin, dc, healthy, clipped: dc.region === 'saturation' && err > 0.1 * ref });
  }

  // X-ray: instantaneous branch currents (mA) at signal phase theta. iRD flows down through R_D,
  // iM down through the transistor (channel plus r_o), iL from the drain through C_C2 and R_L to ground.
  // ac holds the signal part only (DC removed); ac.vD is in mV.
  function xray(p, theta) {
    const dc = model(p), kn = p.gm / VOV, vgs = p.vsig * Math.sin(theta), vov = dc.vov + vgs / 1000;
    const vD = drainAt(p, kn, dc.vov, dc.VD, vgs / 1000);
    const iRD = (VDD - vD) / p.RD, iL = (vD - dc.VD) * inv(p.RL);
    const iM = isq(kn, vov, vD) + (vD - dc.VD) * inv(p.ro);
    const region = vov <= 0 ? 'cutoff' : vD < vov ? 'triode' : 'saturation';
    return Object.freeze({
      vgs, vD, iRD, iM, iL, iG: 0, region,
      ac: Object.freeze({ vD: (vD - dc.VD) * 1000, iRD: iRD - dc.ID, iM: iM - dc.ID, iL })
    });
  }
  // largest |current| over one cycle, for scaling the dot speed
  function xrayPeaks(p, n = 48) {
    let total = 0, ac = 0;
    for (let i = 0; i < n; i++) {
      const x = xray(p, (2 * Math.PI * i) / n);
      for (const k of ['iRD', 'iM', 'iL']) {
        total = Math.max(total, Math.abs(x[k]));
        ac = Math.max(ac, Math.abs(x.ac[k]));
      }
    }
    return Object.freeze({ total, ac });
  }

  const absAv = r => Math.abs(r.Av);
  const PREDICTIONS = Object.freeze([
    { prompt: 'Connect a 10 kΩ load R_L to the output. What happens to |A_v|?', part: 'RL', label: '|A_v|',
      from: p => ({ ...p, RL: Infinity }), to: p => ({ ...p, RL: 10 }), metric: absAv,
      explain: 'R_L joins R_D ∥ r_o, so the same drain signal current flows into a smaller resistance.' },
    { prompt: 'Raise the source resistance R_sig from 5 kΩ to 50 kΩ. What happens to |G_v|?', part: 'Rsig', label: '|G_v|',
      from: p => ({ ...p, Rsig: 5 }), to: p => ({ ...p, Rsig: 50 }), metric: r => Math.abs(r.Gv),
      explain: 'The gate draws no current, so there is no drop across R_sig and v_gs = v_sig whatever R_sig is.' },
    { prompt: 'Ignore channel-length modulation (r_o → ∞). What happens to R_out?', part: 'ro', label: 'R_out',
      from: p => ({ ...p, ro: 40 }), to: p => ({ ...p, ro: Infinity }), metric: r => r.Ro,
      explain: 'r_o sits in parallel with R_D. Removing a parallel path can only raise the resistance, here to R_D.' },
    { prompt: 'Double g_m from 5 mS to 10 mS with the same R_D. What does the small-signal formula predict for |A_v|?', part: 'gm', label: '|A_v|',
      from: p => ({ ...p, gm: 5 }), to: p => ({ ...p, gm: 10 }), metric: absAv,
      explain: 'A_v = −g_m (R_D ∥ r_o) doubles. But with V_OV fixed, I_D doubles too, V_D falls to 0 V and the transistor leaves saturation. Check the Waveforms tab.' }
  ].map(Object.freeze));

  /* ------------------------------------------------------------------ drawings */
  const K = () => root.M8StudioKit;

  // inverted ground (AC ground drawn at the top of R_D)
  const gndUp = (x, y) =>
    `<path d="M${x} ${y}v-9M${x - 12} ${y - 9}h24M${x - 7.5} ${y - 14}h15M${x - 3} ${y - 19}h6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;

  function colorFor(key, o) {
    if (o.mark && o.mark.part === key) return K().C.fault;
    return (o.colors && o.colors[key]) || 'inherit';
  }

  function fullSupply(k, step, o) {
    const p = k.part;
    if (step === 0) return p('VDD', k.supply(330, 48, 'V_DD', '= 10 V'), { color: colorFor('VDD', o) });
    return p('VDD', gndUp(330, 48) + k.tag(400, 34, '{V_DD} → AC ground', k.C.amber), { color: k.C.amber });
  }

  function fullGate(k, step, r, o) {
    const p = k.part;
    const cell = step === 0
      ? p('VG', k.battery(70, 268) + k.sym(42, 276, 'V_G', { anchor: 'end' }) + k.val(42, 296, r.VG.toFixed(1) + ' V', { anchor: 'end' }), { color: colorFor('VG', o) })
      : p('VG', k.path([[70, 264], [70, 272]]) + k.tag(132, 270, '{V_G} → short', k.C.amber), { color: k.C.amber });
    return k.path([[298.8, 200], [230, 200]]) + p('Rsig', k.zigH(130, 230, 200) + k.sym(180, 182, 'R_sig') + k.val(180, 228, k.fmtR(o.p.Rsig), { anchor: 'middle' }), { color: colorFor('Rsig', o) })
      + k.path([[130, 200], [70, 200], [70, 214]])
      + p('vsig', k.acSrc(70, 232) + k.sym(42, 238, 'v_sig', { anchor: 'end' }), { color: colorFor('vsig', o) })
      + k.path([[70, 250], [70, 264]]) + cell + k.path([[70, 272], [70, 282]]) + k.gnd(70, 282);
  }

  function fullOutput(k, step, o) {
    const p = k.part, open = o.p.RL === Infinity;
    const cc = step < 2
      ? p('CC2', k.capH(420, 464, 118) + k.sym(442, 94, 'C_C2'), { color: colorFor('CC2', o) })
      : p('CC2', k.path([[420, 118], [464, 118]]) + k.tag(442, 94, '{C_C2} → short', k.C.teal), { color: k.C.teal });
    return k.path([[330, 118], [420, 118]]) + cc + k.path([[464, 118], [640, 118]]) + k.term(640, 118) + k.sym(640, 100, 'v_o')
      + p('RL', k.dot(560, 118) + k.zigV(560, 118, 282) + k.gnd(560, 282) + k.sym(576, 192, 'R_L', { anchor: 'start' })
        + k.val(576, 212, open ? 'open' : k.fmtR(o.p.RL), { anchor: 'start' }), { color: colorFor('RL', o), fade: open });
  }

  // full circuit for morph steps 0–2 and for the fault bench
  function drawFull(step, ctx, o = {}) {
    const k = K(), r = ctx.r, opt = { ...o, p: ctx.p };
    const body = fullSupply(k, step, opt)
      + k.part('RD', k.zigV(330, 48, 118) + k.sym(312, 80, 'R_D', { anchor: 'end' }) + k.val(312, 100, k.fmtR(ctx.p.RD), { anchor: 'end' }), { color: colorFor('RD', opt) })
      + k.dot(330, 118) + k.path([[330, 118], [330, 166]])
      + k.part('M', k.nmos(330, 200) + k.val(342, 178, 'D') + k.val(342, 232, 'S') + k.val(286, 190, 'G', { anchor: 'end' }), { color: colorFor('M', opt) })
      + k.path([[330, 234], [330, 282]]) + k.gnd(330, 282)
      + fullGate(k, step, r, opt) + fullOutput(k, step, opt)
      + (step === 0 && !o.hideDC ? k.sym(346, 145, 'V_D', { anchor: 'start', size: 17, fill: k.C.teal }) + k.val(370, 145, '= ' + r.VD.toFixed(2) + ' V', { fill: k.C.teal }) : '')
      + (o.mark ? k.tag(...markSpot(o.mark.part), o.mark.text, k.C.fault) : '') + (o.extra || '');
    return k.svg('Common-source amplifier, ' + ['full circuit', 'DC supplies zeroed', 'capacitors shorted'][step], body, 680, 320);
  }
  const markSpot = key => ({ VG: [132, 270], CC2: [442, 146], RD: [262, 64], RL: [620, 250] }[key] || [600, 30]);

  // small-signal equivalent; o.colors maps part keys to colours, o.extra adds overlays
  function smallBody(ctx, o = {}) {
    const k = K(), p = k.part, c = key => (o.colors && o.colors[key]) || 'inherit', open = ctx.p.RL === Infinity, roInf = ctx.p.ro === Infinity;
    return `<rect x="238" y="112" width="212" height="190" rx="8" fill="var(--soft,#e3f1ed)" fill-opacity=".45" stroke="var(--muted,#5d706d)" stroke-width="1.2" stroke-dasharray="5 4"/>`
      + k.mix(246, 128, 'MOSFET MODEL', { size: 10.5, fill: k.C.muted, weight: 600 })
      + p('vsig', k.acSrc(60, 215) + k.sym(34, 221, 'v_sig', { anchor: 'end' }), { color: c('vsig') })
      + k.path([[60, 197], [60, 150], [80, 150]]) + k.path([[60, 233], [60, 280]]) + k.gnd(60, 280)
      + p('Rsig', k.zigH(80, 184, 150) + k.sym(132, 132, 'R_sig') + k.val(132, 178, k.fmtR(ctx.p.Rsig), { anchor: 'middle' }), { color: c('Rsig') })
      + k.path([[184, 150], [196, 150]]) + k.term(200, 150) + k.val(200, 134, 'G', { anchor: 'middle' })
      + p('vgs', k.mix(200, 180, '+', { size: 15, anchor: 'middle' }) + k.mix(200, 266, '−', { size: 15, anchor: 'middle' }) + k.sym(208, 226, 'v_gs', { anchor: 'start' }), { color: c('vgs') })
      + k.gnd(200, 280)
      + k.path([[300, 150], [640, 150]]) + k.path([[300, 280], [560, 280]]) + k.gnd(515, 280)
      + p('gm', k.path([[300, 150], [300, 195]]) + k.depSrc(300, 215) + k.path([[300, 235], [300, 280]])
        + k.sym(326, 212, 'g_m v_gs', { anchor: 'start', size: 17 }) + k.val(326, 234, ctx.p.gm + ' mS'), { color: c('gm') })
      + p('ro', k.zigV(390, 150, 280) + k.sym(404, 212, 'r_o', { anchor: 'start' }) + k.val(404, 234, k.fmtR(ctx.p.ro)), { color: c('ro'), fade: roInf })
      + p('RD', k.zigV(470, 150, 280) + k.sym(484, 212, 'R_D', { anchor: 'start' }) + k.val(484, 234, k.fmtR(ctx.p.RD)), { color: c('RD') })
      + p('RL', k.zigV(560, 150, 280) + k.sym(574, 212, 'R_L', { anchor: 'start' }) + k.val(574, 234, open ? 'open' : k.fmtR(ctx.p.RL)), { color: c('RL'), fade: open })
      + [390, 470, 560].map(x => k.dot(x, 150) + k.dot(x, 280)).join('')
      + p('vo', k.term(640, 150) + k.sym(640, 132, 'v_o'), { color: c('vo') })
      + (o.extra || '');
  }
  const drawSmall = (ctx, o) => K().svg('Common-source small-signal equivalent circuit', smallBody(ctx, o), 680, 206, 102);

  // gain path: the small-signal circuit with the signal chain written underneath
  function drawPath(ctx) {
    const k = K(), { p, r } = ctx, C = k.C;
    const vgs = p.vsig, id = p.gm * vgs, vo = r.Gv * p.vsig;
    const nodes = [['v_sig', k.fmtmV(vgs), C.teal], ['v_gs', k.fmtmV(vgs), C.teal], ['i_d', `${+(id).toPrecision(3)} µA`, C.violet], ['v_o', k.fmtmV(vo), C.rose]];
    const links = [['× {R_in} / ({R_in} + {R_sig})', '= 1'], ['× {g_m}', `= ${p.gm} mS`], ['× −({R_D} ∥ {r_o} ∥ {R_L})', `= −${k.fmtR(-r.Av / p.gm)}`]];
    const xs = [72, 252, 432, 612];
    const chain = nodes.map(([s, v, col], i) =>
      `<rect x="${xs[i] - 52}" y="366" width="104" height="50" rx="9" fill="var(--panel,#fff)" stroke="${col}" stroke-width="1.8"/>`
      + k.sym(xs[i], 388, s, { fill: col, size: 18 }) + k.mix(xs[i], 407, v, { anchor: 'middle', size: 13, weight: 650 })).join('')
      + links.map(([f, v], i) => {
        const x = (xs[i] + xs[i + 1]) / 2;
        return k.arrow(xs[i] + 54, 391, xs[i + 1] - 54, 391, { w: 1.8 }) + k.mix(x, 336, f, { anchor: 'middle', size: 12.5 })
          + k.mix(x, 354, v, { anchor: 'middle', size: 12.5, fill: C.muted });
      }).join('');
    const colors = { vsig: C.teal, Rsig: C.teal, vgs: C.teal, gm: C.violet, ro: C.rose, RD: C.rose, RL: C.rose, vo: C.rose };
    const idArrow = k.arrow(276, 168, 276, 196, { stroke: C.violet, w: 1.8 }) + k.sym(270, 186, 'i_d', { anchor: 'end', fill: C.violet, size: 17 });
    return k.svg('Gain path of the common-source stage', smallBody(ctx, { colors, extra: idArrow }) + chain, 680, 324, 102);
  }

  function drawEq(ctx, focus) {
    const C = K().C, colors = { gm: C.teal, RD: C.amber, ro: C.violet, RL: C.rose };
    const dim = focus ? Object.fromEntries(Object.entries(colors).map(([key, col]) => [key, key === focus ? col : 'var(--line,#cfd8d4)'])) : colors;
    return drawSmall(ctx, { colors: dim });
  }

  function pathNotes(ctx) {
    const k = K(), { p, r } = ctx, id = +(p.gm * p.vsig).toPrecision(3), rl = -r.Av / p.gm;
    return [
      `Input: R_in = ∞, so there is no drop across R_sig and v_gs = v_sig = ${k.fmtmV(p.vsig)}.`,
      `Transconductance: i_d = g_m v_gs = ${p.gm} mS × ${k.fmtmV(p.vsig)} = ${id} µA.`,
      `Output: v_o = −i_d (R_D ∥ r_o ∥ R_L) = −${id} µA × ${k.fmtR(rl)} = ${k.fmtmV(r.Gv * p.vsig)}.`,
      `Overall: G_v = v_o / v_sig = ${k.fmtGain(r.Gv)}.`
    ];
  }

  // A_v = −g_m (R_D ∥ r_o ∥ R_L) with each term as a chip
  const equationHtml = t =>
    `<span>${K().html('A_v')} = −</span>${t.gm}<span>(</span>${t.RD}<span>∥</span>${t.ro}<span>∥</span>${t.RL}<span>)</span>`;

  const config = Object.freeze({
    id: 'cs', badge: 'Studio 8.2', title: 'Common-Source Configuration Studio', BASE, faults: FAULTS, predictions: PREDICTIONS,
    params: Object.freeze([
      { key: 'gm', label: 'Transconductance g_m', unit: 'mS', values: [1, 2, 3, 4, 5, 6, 8, 10] },
      { key: 'RD', label: 'Drain resistor R_D', unit: 'kΩ', values: [2, 3.3, 4.7, 6.8, 8.2, 10, 12, 15, 20] },
      { key: 'ro', label: 'Output resistance r_o', unit: 'kΩ', values: [10, 20, 40, 80, 160, Infinity], inf: '∞ (λ = 0)' },
      { key: 'RL', label: 'Load R_L', unit: 'kΩ', values: [1, 2, 5, 10, 20, 50, 100, Infinity], inf: 'open' },
      { key: 'Rsig', label: 'Source resistance R_sig', unit: 'kΩ', values: [0.05, 1, 5, 10, 50] },
      { key: 'vsig', label: 'Signal amplitude v_sig', unit: 'mV', values: [1, 2, 5, 10, 20, 50, 100, 150, 200] }
    ]),
    morph: Object.freeze([
      { label: '1 · Full circuit', caption: 'The complete stage: V_G sets the DC bias, v_sig rides on top, and C_C2 couples the drain to the load. The teal label is the DC drain voltage.' },
      { label: '2 · Zero DC sources', caption: 'For the signal, every DC source is a constant: V_DD becomes an AC ground and V_G becomes a short (amber).' },
      { label: '3 · Short capacitors', caption: 'At the signal frequency C_C2 is a short (teal), so R_L hangs directly on the drain.' },
      { label: '4 · Small-signal model', caption: 'Replace the MOSFET with g_m v_gs and r_o. R_D, r_o and R_L now share the drain and ground nodes, so they combine in parallel.' }
    ]),
    eqTerms: Object.freeze([
      { key: 'gm', sym: 'g_m', color: 'teal', note: 'Converts the gate voltage into drain current. Set by the bias: g_m = 2I_D / V_OV.' },
      { key: 'RD', sym: 'R_D', color: 'amber', note: 'The drain resistor. It also sets the DC drain voltage, so it limits the swing.' },
      { key: 'ro', sym: 'r_o', color: 'violet', note: 'Channel-length modulation. Usually the largest of the three, so it trims the gain only slightly.' },
      { key: 'RL', sym: 'R_L', color: 'rose', note: 'The load. A small R_L takes most of the drain signal current and pulls the gain down.' }
    ]),
    captions: Object.freeze({
      path: '<b>Gain path of the common-source stage.</b> The gate draws no current, so v_gs = v_sig. The transconductance g_m turns v_gs into the drain current i_d, and i_d flowing through R_D ∥ r_o ∥ R_L sets v_o. The minus sign is the inversion.',
      wave: '<b>Input and output from the square-law model</b> (V_DD = 10 V, V_t = 1 V, V_OV = 0.2 V). The dashed trace is the small-signal prediction G_v v_sig. Raise v_sig: the negative half flattens at the triode edge and the positive half compresses toward cutoff.',
      predict: '<b>Commit a prediction, then reveal it.</b> The highlighted part is the one that changes. Each reveal compares the formula before and after the change.',
      fault: '<b>Fault bench.</b> Pick a fault to see the DC drain voltage and the output the oscilloscope would show, or try a mystery fault and diagnose it from the measurements.',
      xray: '<b>X-ray: current flow, slowed down.</b> Dots move with the current and go faster where it is larger. In total-current mode R_D and the transistor always carry the bias current, while C_C2 passes only the signal, back and forth. Switch to signal current only to watch the drain signal current split between R_D and R_L. No current enters the gate.',
      eqmap: '<b>Colour-coded equation map.</b> Each term of A_v = −g_m (R_D ∥ r_o ∥ R_L) has the colour of its part. Select a term to isolate it and see how much signal current that branch takes.'
    }),
    model, wave, applyFault, drawFull, drawSmall, drawPath, drawEq, pathNotes, equationHtml, xray, xrayPeaks,
    branches: p => [['RD', p.RD], ['ro', p.ro], ['RL', p.RL]],
    // current-flow paths on the full-circuit drawing; arrowAt is the distance along the path for the direction arrow
    xrayEdges: Object.freeze([
      { key: 'iRD', sym: 'i_RD', where: 'through R_D', pts: [[330, 52], [330, 118]], arrowAt: 60, label: [350, 80] },
      { key: 'iM', sym: 'i_D', where: 'through the transistor', pts: [[330, 118], [330, 183.2], [308.4, 183.2], [308.4, 216.8], [330, 216.8], [330, 282]], arrowAt: 185, label: [362, 198] },
      { key: 'iL', sym: 'i_L', where: 'through C_C2 and R_L', pts: [[330, 118], [560, 118], [560, 282]], gap: [442, 118], arrowAt: 180, label: [576, 244] }
    ].map(Object.freeze)),
    xrayGate: [262, 228],
    kcl: Object.freeze({ label: 'At the drain node', lhs: ['iRD'], rhs: ['iM', 'iL'], sym: { iRD: 'i_RD', iM: 'i_D', iL: 'i_L' } }),
    csLaunch: 'cs'
  });

  const api = Object.freeze({ VDD, VT, VOV, BASE, par, model, wave, applyFault, xray, xrayPeaks, config });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.M8StudioCS = api;
    (root.M8StudioConfigs = root.M8StudioConfigs || {}).cs = config;
  }
})(typeof window !== 'undefined' ? window : globalThis);
