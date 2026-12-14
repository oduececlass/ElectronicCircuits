/*
 * Electronic Circuits · Module 8 Configuration Studio · drawings for the single-transistor stages
 * One layout serves every stage: the device sits at (330, 200) with the drain/collector above and the
 * source/emitter below; the input enters at the gate/base (left) or at the source/emitter node; the
 * output capacitor C_C2 leaves from the drain/collector node or the source/emitter node.
 * Needs m8_studio_kit.js. Part keys: VDD, top, M, bot, Ibias, VG, Rsig, vsig, CC1, CC2, RL (full circuit);
 * dep, rint, rpi, ro, top, bot, RL, Rsig, vsig (small-signal model).
 */
(function (root) {
  'use strict';

  const K = () => root.M8StudioKit;
  const X = 330, Y = 200, YT = 118, YN = 252;
  const SYM = Object.freeze({ RD: 'R_D', RS: 'R_S', RC: 'R_C', RE: 'R_E' });

  function names(s) {
    return s.dev === 'nmos'
      ? { top: 'D', bot: 'S', ctl: 'G', I: 'I_D', supply: 'V_DD', bias: 'V_G', gx: 298.8, ctlAt: [286, 190, 'end'], dep: 'g_m v_gs', rint: '1/g_m', dev: 'MOSFET' }
      : { top: 'C', bot: 'E', ctl: 'B', I: 'I_C', supply: 'V_CC', bias: 'V_B', gx: 290, ctlAt: [302, 190, 'middle'], dep: 'α i_e', rint: 'r_e', dev: 'BJT' };
  }
  const yBot = s => (s.bot === 'gnd' ? 234 : YN);
  const yOut = s => (s.out === 'top' ? YT : yBot(s));
  const outName = s => { const n = names(s); return s.out === 'top' ? n.top : n.bot; };

  const gndUp = (x, y) =>
    `<path d="M${x} ${y}v-9M${x - 12} ${y - 9}h24M${x - 7.5} ${y - 14}h15M${x - 3} ${y - 19}h6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;
  const fmtmA = mA => `${+mA.toPrecision(3)} mA`;

  function colorFor(key, o) {
    if (o.mark && o.mark.part === key) return K().C.fault;
    return (o.colors && o.colors[key]) || 'inherit';
  }
  const markSpot = (s, key) => ({
    VG: s.input === 'gate' ? [132, 270] : [150, 176], CC2: [442, yOut(s) + 28], CC1: [272, 276], top: [262, 64],
    bot: [236, 284], Ibias: [404, 332], RL: [620, 250]
  }[key] || [600, 30]);

  /* ------------------------------------------------------------------ full circuit */
  function supplyAndTop(k, st, step, ctx, o) {
    const s = st.spec, n = names(s), d = ctx.design;
    const sup = step === 0
      ? k.part('VDD', k.supply(X, 48, n.supply, `= ${d.supply} V`), { color: colorFor('VDD', o) })
      : k.part('VDD', gndUp(X, 48) + k.tag(404, 34, `{${n.supply}} → AC ground`, k.C.amber), { color: k.C.amber });
    if (!s.top) return sup + k.path([[X, 48], [X, 166]]);
    return sup + k.part('top', k.zigV(X, 48, YT) + k.sym(312, 80, SYM[s.top], { anchor: 'end' }) + k.val(312, 100, k.fmtR(ctx.p[s.top]), { anchor: 'end' }), { color: colorFor('top', o) })
      + k.dot(X, YT) + k.path([[X, YT], [X, 166]]);
  }

  function device(k, st, o) {
    const s = st.spec, n = names(s), [lx, ly, la] = n.ctlAt;
    return k.part('M', (s.dev === 'nmos' ? k.nmos(X, Y) : k.npn(X, Y)) + k.val(342, 178, n.top) + k.val(342, 232, n.bot) + k.val(lx, ly, n.ctl, { anchor: la }), { color: colorFor('M', o) });
  }

  function bottom(k, st, step, ctx, o) {
    const s = st.spec, p = ctx.p;
    if (s.bot === 'gnd') return k.path([[X, 234], [X, 282]]) + k.gnd(X, 282);
    const head = k.path([[X, 234], [X, YN]]) + k.dot(X, YN);
    if (s.bot !== 'I') {
      return head + k.part('bot', k.zigV(X, YN, 312) + k.gnd(X, 312) + k.sym(312, 276, SYM[s.bot], { anchor: 'end' })
        + k.val(312, 296, k.fmtR(p[s.bot]), { anchor: 'end' }), { color: colorFor('bot', o) });
    }
    if (step === 0) {
      return head + k.part('Ibias', k.path([[X, YN], [X, 270]]) + k.isrc(X, 286) + k.path([[X, 302], [X, 312]]) + k.gnd(X, 312)
        + k.sym(352, 284, 'I_bias', { anchor: 'start' }) + k.val(352, 304, fmtmA(ctx.design.Ibias)), { color: colorFor('Ibias', o) });
    }
    return head + k.part('Ibias', k.path([[X, YN], [X, 266]]) + k.path([[X, 306], [X, 312]]) + k.gnd(X, 312)
      + k.tag(404, 292, '{I_bias} → open', k.C.amber), { color: k.C.amber });
  }

  function biasCell(k, st, step, ctx, o, x, y, lab) {
    const n = names(st.spec);
    if (step > 0) return k.part('VG', k.path([[x, y - 4], [x, y + 4]]) + k.tag(...lab.tag, `{${n.bias}} → short`, k.C.amber), { color: k.C.amber });
    return k.part('VG', k.battery(x, y) + k.sym(...lab.sym, n.bias, { anchor: 'end' }) + k.val(...lab.val, ctx.design.Vg.toFixed(2) + ' V', { anchor: 'end' }), { color: colorFor('VG', o) });
  }

  function input(k, st, step, ctx, o) {
    const s = st.spec, n = names(s), p = ctx.p, c = key => colorFor(key, o);
    if (s.input === 'gate') {
      return k.path([[n.gx, Y], [230, Y]]) + k.part('Rsig', k.zigH(130, 230, Y) + k.sym(180, 182, 'R_sig') + k.val(180, 228, k.fmtR(p.Rsig), { anchor: 'middle' }), { color: c('Rsig') })
        + k.path([[130, Y], [70, Y], [70, 214]]) + k.part('vsig', k.acSrc(70, 232) + k.sym(42, 238, 'v_sig', { anchor: 'end' }), { color: c('vsig') })
        + k.path([[70, 250], [70, 264]]) + biasCell(k, st, step, ctx, o, 70, 268, { sym: [42, 276], val: [42, 296], tag: [132, 270] })
        + k.path([[70, 272], [70, 282]]) + k.gnd(70, 282);
    }
    const cc = step < 2
      ? k.part('CC1', k.capH(250, 294, YN) + k.sym(272, 232, 'C_C1'), { color: c('CC1') })
      : k.part('CC1', k.path([[250, YN], [294, YN]]) + k.tag(272, 276, '{C_C1} → short', k.C.teal), { color: k.C.teal });
    // gate/base held at a DC bias: drawn as a labelled supply bar, an AC ground for the signal
    const bias = step === 0
      ? k.part('VG', k.supply(240, 172, n.bias, `= ${ctx.design.Vg.toFixed(2)} V`), { color: c('VG') })
      : k.part('VG', gndUp(240, 172) + k.tag(150, 176, `{${n.bias}} → AC ground`, k.C.amber), { color: k.C.amber });
    return k.path([[n.gx, Y], [240, Y], [240, 172]]) + bias
      + k.path([[X, YN], [294, YN]]) + cc + k.path([[250, YN], [210, YN]])
      + k.part('Rsig', k.zigH(110, 210, YN) + k.sym(160, 284, 'R_sig') + k.val(160, 304, k.fmtR(p.Rsig), { anchor: 'middle' }), { color: c('Rsig') })
      + k.path([[110, YN], [70, YN], [70, 270]]) + k.part('vsig', k.acSrc(70, 288) + k.sym(42, 294, 'v_sig', { anchor: 'end' }), { color: c('vsig') })
      + k.path([[70, 306], [70, 312]]) + k.gnd(70, 312);
  }

  function output(k, st, step, ctx, o) {
    const s = st.spec, yo = yOut(s), yg = s.out === 'top' ? 282 : 312, open = ctx.p.RL === Infinity, mid = (yo + yg) / 2;
    const cc = step < 2
      ? k.part('CC2', k.capH(420, 464, yo) + k.sym(442, yo - 24, 'C_C2'), { color: colorFor('CC2', o) })
      : k.part('CC2', k.path([[420, yo], [464, yo]]) + k.tag(442, yo - 24, '{C_C2} → short', k.C.teal), { color: k.C.teal });
    return k.path([[X, yo], [420, yo]]) + cc + k.path([[464, yo], [640, yo]]) + k.term(640, yo) + k.sym(640, yo - 18, 'v_o')
      + k.part('RL', k.dot(560, yo) + k.zigV(560, yo, yg) + k.gnd(560, yg) + k.sym(576, mid - 4, 'R_L', { anchor: 'start' })
        + k.val(576, mid + 16, open ? 'open' : k.fmtR(ctx.p.RL), { anchor: 'start' }), { color: colorFor('RL', o), fade: open });
  }

  function dcLabel(k, st, ctx) {
    const s = st.spec, at = s.out === 'top' ? [346, 145] : [352, 274];
    return k.sym(at[0], at[1], 'V_' + outName(s), { anchor: 'start', size: 17, fill: k.C.teal })
      + k.val(at[0] + 24, at[1], '= ' + ctx.r.VD.toFixed(2) + ' V', { fill: k.C.teal });
  }

  // ctx: { p, r, design }; o: { mark, colors, hideDC, extra }
  function drawFull(st, title, step, ctx, o = {}) {
    const k = K(), opt = { ...o };
    const body = supplyAndTop(k, st, step, ctx, opt) + device(k, st, opt) + bottom(k, st, step, ctx, opt)
      + input(k, st, step, ctx, opt) + output(k, st, step, ctx, opt)
      + (step === 0 && !o.hideDC ? dcLabel(k, st, ctx) : '')
      + (o.mark ? k.tag(...markSpot(st.spec, o.mark.part), o.mark.text, k.C.fault) : '') + (o.extra || '');
    return k.svg(`${title}, ${['full circuit', 'DC supplies zeroed', 'capacitors shorted'][step]}`, body, 680, 340, 10);
  }

  /* ------------------------------------------------------------------ small-signal model */
  const S = Object.freeze({ yT: 150, yX: 215, yB: 280, yG: 345 });

  function ssDevice(k, st, ctx, pi, c) {
    const s = st.spec, n = names(s), p = ctx.p, { yT, yX, yB } = S;
    if (!pi) {
      const rint = s.dev === 'nmos' ? 1 / p.gm : (p.beta / (p.beta + 1)) / p.gm;
      return k.part('dep', k.path([[X, yT], [X, 165]]) + k.depSrc(X, 185) + k.path([[X, 205], [X, yX]])
        + k.sym(354, 182, n.dep, { anchor: 'start', size: 17 }) + k.val(354, 202, s.dev === 'nmos' ? `${p.gm} mS` : `α = ${(p.beta / (p.beta + 1)).toFixed(3)}`), { color: c('dep') })
        + k.dot(X, yX) + k.part('rint', k.zigV(X, yX, yB) + k.sym(346, 246, n.rint, { anchor: 'start' }) + k.val(346, 266, k.fmtR(rint)), { color: c('rint') })
        + k.path([[204, yX], [X, yX]]);
    }
    return k.part('dep', k.path([[X, yT], [X, 195]]) + k.depSrc(X, 215) + k.path([[X, 235], [X, yB]])
      + k.sym(354, 212, 'g_m v_π', { anchor: 'start', size: 17 }) + k.val(354, 232, `${p.gm} mS`), { color: c('dep') })
      + k.part('rpi', k.path([[204, yX], [240, yX]]) + k.zigV(240, yX, yB) + k.path([[240, yB], [X, yB]])
        + k.sym(226, 246, 'r_π', { anchor: 'end' }) + k.val(226, 266, k.fmtR(p.beta / p.gm), { anchor: 'end' }), { color: c('rpi') });
  }

  function ssSides(k, st, ctx, c) {
    const s = st.spec, n = names(s), p = ctx.p, { yT, yX, yB, yG } = S;
    let b = s.top
      ? k.part('top', k.zigV(X, 70, yT) + gndUp(X, 70) + k.sym(346, 104, SYM[s.top], { anchor: 'start' }) + k.val(346, 124, k.fmtR(p[s.top])), { color: c('top') }) + k.dot(X, yT)
      : gndUp(X, yT);
    if (s.ro) {
      b += k.part('ro', k.dot(450, yT) + k.zigV(450, yT, yB) + k.dot(450, yB) + k.path([[X, yB], [450, yB]])
        + k.sym(464, 212, 'r_o', { anchor: 'start' }) + k.val(464, 232, k.fmtR(p.ro)), { color: c('ro'), fade: p.ro === Infinity });
    }
    if (s.bot === 'gnd') b += k.gnd(X, yB);
    else if (s.bot !== 'I') b += k.dot(X, yB) + k.part('bot', k.zigV(X, yB, yG) + k.gnd(X, yG) + k.sym(346, 312, SYM[s.bot], { anchor: 'start' }) + k.val(346, 332, k.fmtR(p[s.bot])), { color: c('bot') });
    else b += k.dot(X, yB);
    b += k.term(200, yX) + k.val(200, yX - 14, n.ctl, { anchor: 'middle' });
    if (s.input === 'gate') {
      b += k.path([[184, yX], [196, yX]]) + k.part('Rsig', k.zigH(80, 184, yX) + k.sym(132, 197, 'R_sig') + k.val(132, 243, k.fmtR(p.Rsig), { anchor: 'middle' }), { color: c('Rsig') })
        + k.path([[60, 232], [60, yX], [80, yX]]) + k.part('vsig', k.acSrc(60, 250) + k.sym(34, 256, 'v_sig', { anchor: 'end' }), { color: c('vsig') })
        + k.path([[60, 268], [60, yB]]) + k.gnd(60, yB);
    } else {
      b += k.path([[200, yX + 4], [200, 232]]) + k.gnd(200, 232)
        + k.path([[X, yB], [250, yB]]) + k.part('Rsig', k.zigH(150, 250, yB) + k.sym(200, 308, 'R_sig') + k.val(200, 328, k.fmtR(p.Rsig), { anchor: 'middle' }), { color: c('Rsig') })
        + k.path([[150, yB], [60, yB], [60, 298]]) + k.part('vsig', k.acSrc(60, 316) + k.sym(34, 322, 'v_sig', { anchor: 'end' }), { color: c('vsig') })
        + k.path([[60, 334], [60, yG]]) + k.gnd(60, yG);
    }
    const yo = s.out === 'top' ? yT : yB, yg = s.out === 'top' ? yB : yG, open = p.RL === Infinity;
    return b + k.path([[X, yo], [640, yo]]) + k.term(640, yo) + k.sym(640, yo - 18, 'v_o')
      + k.part('RL', k.dot(560, yo) + k.zigV(560, yo, yg) + k.gnd(560, yg) + k.sym(574, (yo + yg) / 2 - 3, 'R_L', { anchor: 'start' })
        + k.val(574, (yo + yg) / 2 + 17, open ? 'open' : k.fmtR(p.RL)), { color: c('RL'), fade: open });
  }

  function smallBody(st, model, ctx, o = {}) {
    const k = K(), c = key => (o.colors && o.colors[key]) || 'inherit';
    return ssSides(k, st, ctx, c) + ssDevice(k, st, ctx, model === 'pi', c) + (o.extra || '');
  }
  const drawSmall = (st, model, title, ctx, o) => K().svg(`${title}, small-signal model`, smallBody(st, model, ctx, o), 680, 330, 40);

  // gain path: the small-signal circuit with the chain v_sig → v_i → i → v_o underneath
  function drawPath(st, model, title, txt, ctx) {
    const k = K(), C = k.C, p = ctx.p, g = st.path(p);
    const vi = p.vsig * g.divider, i = g.Gm * vi, vo = g.sign * i * g.Rload;
    const nodes = [['v_sig', k.fmtmV(p.vsig), C.teal], ['v_i', k.fmtmV(vi), C.teal], [txt.i, `${+i.toPrecision(3)} µA`, C.violet], ['v_o', k.fmtmV(vo), C.rose]];
    const links = [[txt.div, `= ${+g.divider.toPrecision(3)}`], [txt.gm, `= ${+g.Gm.toPrecision(3)} mS`], [txt.load, `= ${g.sign < 0 ? '−' : ''}${k.fmtR(g.Rload)}`]];
    const xs = [72, 252, 432, 612];
    const chain = nodes.map(([s, v, col], j) =>
      `<rect x="${xs[j] - 52}" y="426" width="104" height="50" rx="9" fill="var(--panel,#fff)" stroke="${col}" stroke-width="1.8"/>`
      + k.sym(xs[j], 448, s, { fill: col, size: 18 }) + k.mix(xs[j], 467, v, { anchor: 'middle', size: 13, weight: 650 })).join('')
      + links.map(([f, v], j) => {
        const x = (xs[j] + xs[j + 1]) / 2;
        return k.arrow(xs[j] + 54, 451, xs[j + 1] - 54, 451, { w: 1.8 }) + k.mix(x, 396, f, { anchor: 'middle', size: 12.5 })
          + k.mix(x, 418, v, { anchor: 'middle', size: 12.5, fill: C.muted });
      }).join('');
    const colors = { vsig: C.teal, Rsig: C.teal, dep: C.violet, rint: C.violet, rpi: C.violet, bot: C.violet, top: C.rose, ro: C.rose, RL: C.rose };
    return k.svg(`${title}, gain path`, smallBody(st, model, ctx, { colors }) + chain, 680, 450, 40);
  }

  /* ------------------------------------------------------------------ X-ray edges (full-circuit coordinates) */
  function xrayEdges(st, txt) {
    const s = st.spec, n = names(s), yN = yBot(s), yo = yOut(s), E = [];
    const devPath = s.dev === 'nmos'
      ? [[X, 166], [X, 183.2], [308.4, 183.2], [308.4, 216.8], [X, 216.8], [X, yN]]
      : [[X, 166], [X, 180], [314, 193], [314, 207], [X, 220], [X, yN]];
    if (s.top) E.push({ key: 'iTop', sym: 'i_' + SYM[s.top].replace('_', ''), where: `through ${SYM[s.top]}`, pts: [[X, 52], [X, YT]], arrowAt: 60, label: [350, 80] });
    E.push({ key: 'iT', sym: 'i_' + n.top, where: s.dev === 'nmos' ? 'through the transistor' : 'into the collector', pts: [[X, s.top ? YT : 52], ...devPath], arrowAt: s.top ? 30 : 90, label: [362, 198] });
    if (s.bot === 'gnd') E.push({ key: 'iBot', sym: 'i_E', where: 'out of the emitter', pts: [[X, 234], [X, 282]], arrowAt: 30, label: [346, 262] });
    else if (s.bot === 'I') E.push({ key: 'iBot', sym: 'i_bias', where: 'through the bias source', pts: [[X, YN], [X, 312]], arrowAt: 12, label: [262, 290] });
    else E.push({ key: 'iBot', sym: 'i_' + SYM[s.bot].replace('_', ''), where: `through ${SYM[s.bot]}`, pts: [[X, YN], [X, 312]], arrowAt: 12, label: s.out === 'bot' ? [346, 298] : [346, 292] });
    const yg = s.out === 'top' ? 282 : 312;
    E.push({ key: 'iL', sym: 'i_L', where: 'through C_C2 and R_L', pts: [[X, yo], [560, yo], [560, yg]], gap: [442, yo], arrowAt: 180,
      label: s.out === 'top' ? [576, 244] : [482, 212] });
    if (s.input === 'bot') E.push({ key: 'iIn', sym: 'i_sig', where: 'through R_sig and C_C1', pts: [[70, 270], [70, YN], [X, YN]], gap: [272, YN], arrowAt: 110, label: [180, 292] });
    if (s.dev === 'npn' && s.input === 'gate') E.push({ key: 'iB', sym: 'i_B', where: 'into the base', pts: [[70, 214], [70, Y], [n.gx, Y]], arrowAt: 100, label: [236, 176] });
    if (s.dev === 'npn' && s.input === 'bot') E.push({ key: 'iB', sym: 'i_B', where: 'into the base', pts: [[240, 176], [240, Y], [n.gx, Y]], arrowAt: 40, label: [160, 190] });
    return Object.freeze(E.map(Object.freeze));
  }
  const xrayGate = s => (s.dev !== 'nmos' ? null : s.input === 'gate' ? [262, 228] : [268, 214]);

  root.M8StageDraw = Object.freeze({ names, outName, drawFull, drawSmall, drawPath, smallBody, xrayEdges, xrayGate, SYM });
})(typeof window !== 'undefined' ? window : globalThis);
