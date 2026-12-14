/*
 * Electronic Circuits · Module 8 Configuration Studio · stage models for Topics 8.2–8.6
 * Small-signal formulas exactly as each section derives them, the section's worked example as BASE,
 * the circuit layout (spec) the engine and the drawings share, faults and predictions.
 * Pure data and arithmetic: testable in Node. Units: g_m in mS, resistances in kΩ, v_sig in mV.
 *
 * spec: dev nmos|npn · top: resistor key above the device or null (drain/collector at the supply)
 *       bot: resistor key below the device, 'gnd' or 'I' (bias current source) · input: 'gate' or 'bot'
 *       out: 'top' or 'bot' (node the output capacitor connects to) · ro: r_o included
 */
(function (root) {
  'use strict';

  const par = (...rs) => {
    const g = rs.reduce((s, r) => s + (r === Infinity ? 0 : 1 / r), 0);
    return g === 0 ? Infinity : 1 / g;
  };
  const freeze = o => Object.freeze(o);
  const result = (Rin, Avo, Ro, Av, divider) => freeze({ Rin, Avo, Ro, Av, Gv: Av * divider });
  const divOf = (Rin, Rsig) => (Rin === Infinity ? 1 : Rin / (Rin + Rsig));
  const pred = (prompt, part, label, from, to, metric, explain) => freeze({ prompt, part, label, from, to, metric, explain });
  const absAv = r => Math.abs(r.Av), absGv = r => Math.abs(r.Gv), Rin = r => r.Rin, Ro = r => r.Ro;
  const fault = (key, label, part, text, symptom) => freeze({ key, label, mark: freeze({ part, text }), symptom });

  const V = freeze({
    mosGm: [1, 2, 3, 4, 5, 6, 8, 10], bjtGm: [10, 20, 40, 60, 80], beta: [50, 100, 150, 200, 300],
    RD: [2, 3.3, 4.7, 6.8, 8.2, 10, 12, 15, 20], RC: [2, 3.3, 4.7, 6.8, 8, 10, 12],
    RLdrain: [1, 2, 5, 10, 20, 50, 100, Infinity], RLfollow: [0.1, 0.2, 0.5, 1, 2, 5, 10, Infinity],
    RsigMos: [0.05, 1, 5, 10, 50], RsigBjt: [0.05, 0.5, 1, 5, 10, 50]
  });
  const P = (key, label, unit, values, inf) => freeze({ key, label, unit, values, ...(inf ? { inf } : {}) });
  const pGmMos = P('gm', 'Transconductance g_m', 'mS', V.mosGm);
  const pGmBjt = P('gm', 'Transconductance g_m', 'mS', V.bjtGm);
  const pBeta = P('beta', 'Current gain β', '', V.beta);
  const pRL = values => P('RL', 'Load R_L', 'kΩ', values, 'open');
  const pRsig = values => P('Rsig', 'Source resistance R_sig', 'kΩ', values);
  const pVsig = values => P('vsig', 'Signal amplitude v_sig', 'mV', values);

  /* ------------------------------------------------------------ CS with source degeneration (8.2) */
  const csrs = {
    spec: freeze({ dev: 'nmos', top: 'RD', bot: 'RS', input: 'gate', out: 'top', ro: false }),
    BASE: freeze({ gm: 5, RD: 10, RS: 1, RL: Infinity, Rsig: 5, vsig: 10 }),
    params: freeze([pGmMos, P('RD', 'Drain resistor R_D', 'kΩ', V.RD), P('RS', 'Source resistor R_S', 'kΩ', [0.1, 0.2, 0.5, 1, 2, 5]),
      pRL(V.RLdrain), pRsig(V.RsigMos), pVsig([1, 2, 5, 10, 20, 50, 100, 200, 500, 1000])]),
    model: p => result(Infinity, -p.gm * p.RD / (1 + p.gm * p.RS), p.RD, -p.gm * par(p.RD, p.RL) / (1 + p.gm * p.RS), 1),
    path: p => freeze({ divider: 1, Gm: p.gm / (1 + p.gm * p.RS), Rload: par(p.RD, p.RL), sign: -1 }),
    faults: freeze([
      fault('biasgnd', 'Gate bias shorted to ground', 'VG', '{V_G} = 0', 'No drain current: V_D sits at V_DD and the output is flat.'),
      fault('outopen', 'Output coupling capacitor C_C2 open', 'CC2', 'open', 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.'),
      fault('topbig', 'R_D fitted four times too large', 'top', '× 4', 'V_D falls below V_G − V_t, so the transistor is in triode and the gain collapses.'),
      fault('botshort', 'R_S shorted', 'bot', 'short', 'The source is grounded, so V_GS jumps and the drain current rises until the transistor is in triode.')
    ]),
    predictions: freeze([
      pred('Double R_S from 1 kΩ to 2 kΩ. What happens to |A_v|?', 'RS', '|A_v|', p => ({ ...p, RS: 1 }), p => ({ ...p, RS: 2 }), absAv,
        'R_S adds to 1/g_m in the denominator: A_v = −R_D / (1/g_m + R_S).'),
      pred('Connect a 10 kΩ load R_L. What happens to |A_v|?', 'RL', '|A_v|', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 10 }), absAv,
        'The drain signal current now flows into R_D ∥ R_L instead of R_D alone.'),
      pred('Double g_m from 5 mS to 10 mS with R_S = 1 kΩ. What happens to |A_v|?', 'gm', '|A_v|', p => ({ ...p, gm: 5, RS: 1 }), p => ({ ...p, gm: 10, RS: 1 }), absAv,
        'It rises, but only from 8.3 to 9.1: with g_m R_S ≫ 1 the gain approaches −R_D / R_S and hardly depends on g_m.'),
      pred('Raise R_sig from 5 kΩ to 50 kΩ. What happens to |G_v|?', 'Rsig', '|G_v|', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 50 }), absGv,
        'The gate draws no current, so there is no drop across R_sig.')
    ]),
    kcl: freeze({ lhs: ['iTop'], rhs: ['iT', 'iL'] })
  };

  /* ------------------------------------------------------------ common gate (8.3) */
  const cg = {
    spec: freeze({ dev: 'nmos', top: 'RD', bot: 'I', input: 'bot', out: 'top', ro: false }),
    BASE: freeze({ gm: 5, RD: 10, RL: Infinity, Rsig: 5, vsig: 10 }),
    params: freeze([pGmMos, P('RD', 'Drain resistor R_D', 'kΩ', V.RD), pRL(V.RLdrain), pRsig(V.RsigMos),
      pVsig([1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000])]),
    model: p => result(1 / p.gm, p.gm * p.RD, p.RD, p.gm * par(p.RD, p.RL), divOf(1 / p.gm, p.Rsig)),
    path: p => freeze({ divider: divOf(1 / p.gm, p.Rsig), Gm: p.gm, Rload: par(p.RD, p.RL), sign: 1 }),
    faults: freeze([
      fault('ibopen', 'Bias current source open', 'Ibias', 'open', 'No bias current: the transistor is off, V_D sits at V_DD and the output is flat.'),
      fault('outopen', 'Output coupling capacitor C_C2 open', 'CC2', 'open', 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.'),
      fault('topbig', 'R_D fitted four times too large', 'top', '× 4', 'V_D falls below V_G − V_t, so the transistor is in triode and the gain collapses.'),
      fault('inopen', 'Input coupling capacitor C_C1 open', 'CC1', 'open', 'No signal reaches the source: the DC readings are normal but the output is flat.')
    ]),
    predictions: freeze([
      pred('Drive the stage from a 50 Ω source instead of 5 kΩ. What happens to |G_v|?', 'Rsig', '|G_v|', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 0.05 }), absGv,
        'R_in = 1/g_m = 200 Ω. From 5 kΩ only 4 % of v_sig reaches the source; from 50 Ω, 80 % does.'),
      pred('Double g_m from 5 mS to 10 mS. What happens to R_in?', 'gm', 'R_in', p => ({ ...p, gm: 5 }), p => ({ ...p, gm: 10 }), Rin,
        'R_in = 1/g_m, so it halves.'),
      pred('Connect a 10 kΩ load R_L. What happens to |A_v|?', 'RL', '|A_v|', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 10 }), absAv,
        'A_v = g_m (R_D ∥ R_L): the load shares the drain signal current.'),
      pred('Double R_D from 10 kΩ to 20 kΩ. What happens to R_in?', 'RD', 'R_in', p => ({ ...p, RD: 10 }), p => ({ ...p, RD: 20 }), Rin,
        'With r_o → ∞ the drain side cannot affect the source: R_in stays 1/g_m.')
    ]),
    kcl: freeze({ lhs: ['iTop'], rhs: ['iT', 'iL'] })
  };

  /* ------------------------------------------------------------ common emitter (8.4) */
  const rpi = p => p.beta / p.gm;
  const ce = {
    spec: freeze({ dev: 'npn', top: 'RC', bot: 'gnd', input: 'gate', out: 'top', ro: true }),
    BASE: freeze({ gm: 40, beta: 100, RC: 8, ro: 100, RL: Infinity, Rsig: 5, vsig: 10 }),
    params: freeze([pGmBjt, pBeta, P('RC', 'Collector resistor R_C', 'kΩ', V.RC), P('ro', 'Output resistance r_o', 'kΩ', [20, 50, 100, 200, Infinity], '∞'),
      pRL(V.RLdrain), pRsig(V.RsigBjt), pVsig([0.5, 1, 2, 5, 10, 20, 50, 100])]),
    model: p => result(rpi(p), -p.gm * par(p.RC, p.ro), par(p.RC, p.ro), -p.gm * par(p.RC, p.ro, p.RL), divOf(rpi(p), p.Rsig)),
    path: p => freeze({ divider: divOf(rpi(p), p.Rsig), Gm: p.gm, Rload: par(p.RC, p.ro, p.RL), sign: -1 }),
    faults: freeze([
      fault('biasgnd', 'Base bias shorted to ground', 'VG', '{V_B} = 0', 'The base–emitter junction is off: no collector current, V_C sits at V_CC and the output is flat.'),
      fault('outopen', 'Output coupling capacitor C_C2 open', 'CC2', 'open', 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.'),
      fault('topbig', 'R_C fitted four times too large', 'top', '× 4', 'The collector falls to about 0.2 V: the transistor saturates and the gain collapses.'),
      fault('topshort', 'R_C shorted', 'top', 'short', 'The collector is tied to V_CC, an AC ground: the DC current is normal but the output is flat.')
    ]),
    predictions: freeze([
      pred('Drive the stage from a 50 Ω source instead of 5 kΩ. What happens to |G_v|?', 'Rsig', '|G_v|', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 0.05 }), absGv,
        'The input divider r_π / (r_π + R_sig) rises from 1/3 to almost 1.'),
      pred('Connect a 10 kΩ load R_L. What happens to |A_v|?', 'RL', '|A_v|', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 10 }), absAv,
        'R_L joins R_C ∥ r_o, so the same collector signal current flows into a smaller resistance.'),
      pred('Use a transistor with β = 200 instead of 100, at the same g_m. What happens to R_in?', 'beta', 'R_in', p => ({ ...p, beta: 100 }), p => ({ ...p, beta: 200 }), Rin,
        'R_in = r_π = β / g_m doubles: the same collector current needs half the base current.'),
      pred('Ignore the Early effect (r_o → ∞). What happens to R_out?', 'ro', 'R_out', p => ({ ...p, ro: 100 }), p => ({ ...p, ro: Infinity }), Ro,
        'r_o sits in parallel with R_C. Removing it raises R_out from 7.4 kΩ to R_C = 8 kΩ.')
    ]),
    kcl: freeze({ lhs: ['iTop'], rhs: ['iT', 'iL'] })
  };

  /* ------------------------------------------------------------ CE with emitter resistance (8.4B) */
  const alpha = p => p.beta / (p.beta + 1), re = p => alpha(p) / p.gm;
  const cereRin = p => (p.beta + 1) * (re(p) + p.RE);
  const cere = {
    spec: freeze({ dev: 'npn', top: 'RC', bot: 'RE', input: 'gate', out: 'top', ro: false }),
    BASE: freeze({ gm: 40, beta: 100, RC: 8, RE: 0.2, RL: Infinity, Rsig: 5, vsig: 10 }),
    params: freeze([pGmBjt, pBeta, P('RC', 'Collector resistor R_C', 'kΩ', V.RC), P('RE', 'Emitter resistor R_E', 'kΩ', [0.05, 0.1, 0.2, 0.5, 1, 2]),
      pRL(V.RLdrain), pRsig(V.RsigBjt), pVsig([1, 2, 5, 10, 20, 50, 100, 200, 500])]),
    model: p => result(cereRin(p), -alpha(p) * p.RC / (re(p) + p.RE), p.RC, -alpha(p) * par(p.RC, p.RL) / (re(p) + p.RE), divOf(cereRin(p), p.Rsig)),
    path: p => freeze({ divider: divOf(cereRin(p), p.Rsig), Gm: alpha(p) / (re(p) + p.RE), Rload: par(p.RC, p.RL), sign: -1 }),
    faults: freeze([
      fault('biasgnd', 'Base bias shorted to ground', 'VG', '{V_B} = 0', 'The base–emitter junction is off: no collector current, V_C sits at V_CC and the output is flat.'),
      fault('outopen', 'Output coupling capacitor C_C2 open', 'CC2', 'open', 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.'),
      fault('botshort', 'R_E shorted', 'bot', 'short', 'V_BE jumps by I_E R_E: the collector current soars and the transistor saturates.'),
      fault('topbig', 'R_C fitted four times too large', 'top', '× 4', 'The collector falls to about 0.2 V: the transistor saturates and the gain collapses.')
    ]),
    predictions: freeze([
      pred('Raise R_E from 200 Ω to 500 Ω. What happens to |A_v|?', 'RE', '|A_v|', p => ({ ...p, RE: 0.2 }), p => ({ ...p, RE: 0.5 }), absAv,
        'A_v ≈ −R_C / R_E: more degeneration, less gain.'),
      pred('Use a transistor with β = 200 instead of 100, at the same g_m. What happens to |A_v|?', 'beta', '|A_v|', p => ({ ...p, beta: 100 }), p => ({ ...p, beta: 200 }), absAv,
        'It stays almost the same (−35.2 → −35.4): the gain is set by α R_C / (r_e + R_E), and α barely moves.'),
      pred('Raise R_sig from 5 kΩ to 50 kΩ. What happens to |G_v|?', 'Rsig', '|G_v|', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 50 }), absGv,
        'R_in = 22.7 kΩ now competes with a larger R_sig, so less of v_sig reaches the base.'),
      pred('Connect a 10 kΩ load R_L. What happens to |A_v|?', 'RL', '|A_v|', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 10 }), absAv,
        'The collector signal current now flows into R_C ∥ R_L.')
    ]),
    kcl: freeze({ lhs: ['iTop'], rhs: ['iT', 'iL'] })
  };

  /* ------------------------------------------------------------ common base (8.4B) */
  const cb = {
    spec: freeze({ dev: 'npn', top: 'RC', bot: 'I', input: 'bot', out: 'top', ro: false }),
    BASE: freeze({ gm: 40, beta: 100, RC: 8, RL: Infinity, Rsig: 0.05, vsig: 5 }),
    params: freeze([pGmBjt, pBeta, P('RC', 'Collector resistor R_C', 'kΩ', V.RC), pRL(V.RLdrain), pRsig(V.RsigBjt),
      pVsig([0.5, 1, 2, 5, 10, 20, 50, 100])]),
    model: p => result(re(p), p.gm * p.RC, p.RC, p.gm * par(p.RC, p.RL), divOf(re(p), p.Rsig)),
    path: p => freeze({ divider: divOf(re(p), p.Rsig), Gm: p.gm, Rload: par(p.RC, p.RL), sign: 1 }),
    faults: freeze([
      fault('ibopen', 'Bias current source open', 'Ibias', 'open', 'No emitter current: the transistor is off, V_C sits at V_CC and the output is flat.'),
      fault('outopen', 'Output coupling capacitor C_C2 open', 'CC2', 'open', 'Compare both sides of C_C2 relative to ground. The transistor side has the unloaded signal swing. Across a finite grounded load the AC signal is zero. DC bias stays the same.'),
      fault('inopen', 'Input coupling capacitor C_C1 open', 'CC1', 'open', 'No signal reaches the emitter: the DC readings are normal but the output is flat.'),
      fault('topbig', 'R_C fitted four times too large', 'top', '× 4', 'The collector falls to about 0.2 V: the transistor saturates and the gain collapses.')
    ]),
    predictions: freeze([
      pred('Drive the stage from a 5 kΩ source instead of 50 Ω. What happens to |G_v|?', 'Rsig', '|G_v|', p => ({ ...p, Rsig: 0.05 }), p => ({ ...p, Rsig: 5 }), absGv,
        'R_in = r_e ≈ 25 Ω. From 5 kΩ almost all of v_sig drops across R_sig: G_v falls from 106 to about 1.6.'),
      pred('Double g_m from 40 mS to 80 mS. What happens to R_in?', 'gm', 'R_in', p => ({ ...p, gm: 40 }), p => ({ ...p, gm: 80 }), Rin,
        'R_in = r_e = α / g_m, so it halves.'),
      pred('Use a transistor with β = 200 instead of 100, at the same g_m. What happens to |A_v|?', 'beta', '|A_v|', p => ({ ...p, beta: 100 }), p => ({ ...p, beta: 200 }), absAv,
        'A_v = g_m R_C does not contain β.'),
      pred('Connect a 10 kΩ load R_L. What happens to |A_v|?', 'RL', '|A_v|', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 10 }), absAv,
        'A_v = g_m (R_C ∥ R_L): the load shares the collector signal current.')
    ]),
    kcl: freeze({ lhs: ['iTop'], rhs: ['iT', 'iL'] })
  };

  /* ------------------------------------------------------------ source follower (8.5) */
  const sfAv = (p, R) => (p.gm * R) / (1 + p.gm * R);
  const sf = {
    spec: freeze({ dev: 'nmos', top: null, bot: 'RS', input: 'gate', out: 'bot', ro: false }),
    BASE: freeze({ gm: 5, RS: 1, RL: Infinity, Rsig: 5, vsig: 100 }),
    params: freeze([pGmMos, P('RS', 'Source resistor R_S', 'kΩ', [0.2, 0.5, 1, 2, 5, 10]), pRL(V.RLfollow), pRsig(V.RsigMos),
      pVsig([10, 20, 50, 100, 200, 500, 1000, 2000])]),
    model: p => result(Infinity, sfAv(p, p.RS), par(p.RS, 1 / p.gm), sfAv(p, par(p.RS, p.RL)), 1),
    path: p => freeze({ divider: 1, Gm: p.gm / (1 + p.gm * par(p.RS, p.RL)), Rload: par(p.RS, p.RL), sign: 1 }),
    faults: freeze([
      fault('biasgnd', 'Gate bias shorted to ground', 'VG', '{V_G} = 0', 'V_GS = 0: no current flows, the source sits at 0 V and the output is flat.'),
      fault('botopen', 'R_S open', 'bot', 'open', 'There is no path for the drain current: the transistor is off and the output is flat.'),
      fault('botshort', 'R_S shorted', 'bot', 'short', 'The output node is tied to ground: the output is flat and the drain current is far too large.')
    ]),
    predictions: freeze([
      pred('Connect a 1 kΩ load R_L. What happens to A_v?', 'RL', 'A_v', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 1 }), absAv,
        'R_S ∥ R_L = 0.5 kΩ: A_v = g_m R / (1 + g_m R) falls from 0.83 to 0.71.'),
      pred('Double g_m from 5 mS to 10 mS. What happens to R_out?', 'gm', 'R_out', p => ({ ...p, gm: 5 }), p => ({ ...p, gm: 10 }), Ro,
        'R_out = R_S ∥ 1/g_m, and 1/g_m halves.'),
      pred('Double R_S from 1 kΩ to 2 kΩ. What happens to A_v?', 'RS', 'A_v', p => ({ ...p, RS: 1 }), p => ({ ...p, RS: 2 }), absAv,
        'g_m R_S rises from 5 to 10, so A_v moves closer to 1: from 0.83 to 0.91.'),
      pred('Raise R_sig from 5 kΩ to 50 kΩ. What happens to G_v?', 'Rsig', 'G_v', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 50 }), absGv,
        'R_in → ∞, so the source is not loaded and G_v = A_v.')
    ]),
    kcl: freeze({ lhs: ['iT'], rhs: ['iBot', 'iL'] })
  };

  /* ------------------------------------------------------------ emitter follower (8.6) */
  const efRin = p => rpi(p) + (p.beta + 1) * par(p.RE, p.RL);
  const efAv = (p, R) => ((p.beta + 1) * R) / (rpi(p) + (p.beta + 1) * R);
  const ef = {
    spec: freeze({ dev: 'npn', top: null, bot: 'RE', input: 'gate', out: 'bot', ro: false }),
    BASE: freeze({ gm: 40, beta: 100, RE: 1, RL: Infinity, Rsig: 5, vsig: 100 }),
    params: freeze([pGmBjt, pBeta, P('RE', 'Emitter resistor R_E', 'kΩ', [0.2, 0.5, 1, 2, 5]), pRL(V.RLfollow), pRsig(V.RsigBjt),
      pVsig([10, 20, 50, 100, 200, 500, 1000, 2000])]),
    model: p => result(efRin(p), efAv(p, p.RE), par(p.RE, (rpi(p) + p.Rsig) / (p.beta + 1)), efAv(p, par(p.RE, p.RL)), divOf(efRin(p), p.Rsig)),
    path: p => freeze({ divider: divOf(efRin(p), p.Rsig), Gm: (p.beta + 1) / (rpi(p) + (p.beta + 1) * par(p.RE, p.RL)), Rload: par(p.RE, p.RL), sign: 1 }),
    faults: freeze([
      fault('biasgnd', 'Base bias shorted to ground', 'VG', '{V_B} = 0', 'The base–emitter junction is off: the emitter sits at 0 V and the output is flat.'),
      fault('botopen', 'R_E open', 'bot', 'open', 'There is no path for the emitter current: the transistor is off and the output is flat.'),
      fault('botshort', 'R_E shorted', 'bot', 'short', 'The output node is tied to ground: the output is flat and the current is far too large.')
    ]),
    predictions: freeze([
      pred('Raise R_sig from 5 kΩ to 50 kΩ. What happens to R_out?', 'Rsig', 'R_out', p => ({ ...p, Rsig: 5 }), p => ({ ...p, Rsig: 50 }), Ro,
        'Looking into the emitter, base-side resistance is divided by β + 1: (r_π + R_sig)/(β + 1) rises from 74 Ω to 520 Ω.'),
      pred('Use a transistor with β = 200 instead of 100, at the same g_m. What happens to R_in?', 'beta', 'R_in', p => ({ ...p, beta: 100 }), p => ({ ...p, beta: 200 }), Rin,
        'R_in = r_π + (β + 1) R_E: both terms grow with β.'),
      pred('Double g_m from 40 mS to 80 mS at the same β. What happens to R_out?', 'gm', 'R_out', p => ({ ...p, gm: 40 }), p => ({ ...p, gm: 80 }), Ro,
        'r_π = β / g_m halves, so (r_π + R_sig)/(β + 1) falls from 74 Ω to 62 Ω.'),
      pred('Connect a 100 Ω load R_L. What happens to A_v?', 'RL', 'A_v', p => ({ ...p, RL: Infinity }), p => ({ ...p, RL: 0.1 }), absAv,
        'R_E ∥ R_L = 91 Ω, comparable with r_π / (β + 1) = 25 Ω, so the follower gain drops to 0.79.')
    ]),
    kcl: freeze({ lhs: ['iT', 'iB'], rhs: ['iBot', 'iL'] })
  };

  const STAGES = freeze({ csrs: freeze(csrs), cg: freeze(cg), ce: freeze(ce), cere: freeze(cere), cb: freeze(cb), sf: freeze(sf), ef: freeze(ef) });
  const api = freeze({ STAGES, par });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.M8StageModels = api;
})(typeof window !== 'undefined' ? window : globalThis);
