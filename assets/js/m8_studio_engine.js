/*
 * Electronic Circuits · Module 8 Configuration Studio · large-signal engine for the single-transistor stages
 * Three nodes: gate/base (0), source/emitter (1), drain/collector (2). Newton's method on KCL with a
 * square-law nMOS (V_t = 1 V, V_OV = 0.2 V, V_DD = 10 V) or an Ebers–Moll npn (V_T = 25 mV, V_BE = 0.7 V,
 * V_CC = 12 V). The bias is designed from the healthy values so the DC current matches g_m; faults then
 * change parts without re-designing it. Coupling capacitors and r_o are "AC-only": they hold the DC
 * voltage across them, so they carry current only for the signal.
 */
(function (root) {
  'use strict';

  const MOS = Object.freeze({ VDD: 10, VTH: 1, VOV: 0.2, VS_CG: 2 });
  const BJT = Object.freeze({ VCC: 12, VT: 0.025, VBE: 0.7, VE_CB: 2 });
  const GMIN = 1e-9, SHORT = 1e-6;

  const inv = r => (r === Infinity ? 0 : 1 / r);
  const expL = x => (x > 40 ? Math.exp(40) * (1 + x - 40) : Math.exp(x));

  function isq(kn, vov, vds) {
    if (vds < 0) return -isq(kn, vov + vds, -vds);
    if (vov <= 0) return 0;
    return vds >= vov ? 0.5 * kn * vov * vov : kn * (vov * vds - 0.5 * vds * vds);
  }
  // Ebers–Moll transport model with beta_R = 1: currents into the collector and the base (mA)
  function ebersMoll(IS, beta, vbe, vbc) {
    const f = expL(vbe / BJT.VT), r = expL(vbc / BJT.VT);
    return { iC: IS * (f - r) - IS * (r - 1), iB: (IS / beta) * (f - 1) + IS * (r - 1) };
  }

  /* ------------------------------------------------------------ bias design and faults */
  function design(st, p) {
    const s = st.spec, top = s.top ? p[s.top] : 0, rbot = s.bot === 'gnd' || s.bot === 'I' ? 0 : p[s.bot];
    if (s.dev === 'nmos') {
      const I = p.gm * MOS.VOV / 2, VS = s.bot === 'I' ? MOS.VS_CG : I * rbot;
      return { I, supply: MOS.VDD, kn: p.gm / MOS.VOV, Vg: VS + MOS.VTH + MOS.VOV, Ibias: I, guess: [VS + MOS.VTH + MOS.VOV, VS, MOS.VDD - I * top] };
    }
    const I = p.gm * BJT.VT, IB = I / p.beta, IE = I + IB, VE = s.bot === 'I' ? BJT.VE_CB : IE * rbot, VB = VE + BJT.VBE;
    const Vg = s.input === 'gate' ? VB + IB * p.Rsig : VB;
    return { I, supply: BJT.VCC, IS: I / Math.exp(BJT.VBE / BJT.VT), beta: p.beta, Vg, Ibias: IE, guess: [VB, VE, BJT.VCC - I * top] };
  }

  function circuit(st, p, faultKey) {
    const s = st.spec, d = design(st, p);
    const c = { s, d, Rtop: s.top ? p[s.top] : null, Rbot: s.bot === 'gnd' || s.bot === 'I' ? null : p[s.bot], Ibias: s.bot === 'I' ? d.Ibias : 0,
      Vg: d.Vg, RL: p.RL, Rsig: p.Rsig, ro: s.ro ? p.ro : Infinity, beta: p.beta };
    switch (faultKey) {
      case 'biasgnd': return { ...c, Vg: 0 };
      case 'ibopen': return { ...c, Ibias: 0 };
      case 'outopen': return { ...c, RL: Infinity };
      case 'inopen': return { ...c, Rsig: Infinity };
      case 'topbig': return { ...c, Rtop: c.Rtop * 4 };
      case 'topshort': return { ...c, Rtop: SHORT };
      case 'botshort': return { ...c, Rbot: SHORT };
      case 'botopen': return { ...c, Rbot: Infinity };
      default: return c;
    }
  }

  /* ------------------------------------------------------------ branch currents and KCL */
  // ac: null for the DC solve, or { vsig (V), dc: [v0, v1, v2] } for a signal sample
  function branches(c, v, ac) {
    const s = c.s, [vg, vb, vt] = v, dev = s.dev === 'nmos'
      ? { iC: isq(c.d.kn, vg - vb - MOS.VTH, vt - vb), iB: 0 }
      : ebersMoll(c.d.IS, c.beta, vg - vb, vg - vt);
    const dc = ac ? ac.dc : v, vsig = ac ? ac.vsig : 0, outIdx = s.out === 'top' ? 2 : 1;
    const iro = ac ? (vt - vb - (dc[2] - dc[1])) * inv(c.ro) : 0;
    const iL = ac ? (v[outIdx] - dc[outIdx]) * inv(c.RL) : 0;
    const iIn = s.input === 'bot' && ac ? (vsig - (vb - dc[1])) * inv(c.Rsig) : 0;
    const iBdrive = s.input === 'gate' && s.dev === 'npn' ? (c.Vg + vsig - vg) * inv(c.Rsig) : 0;
    const iTop = c.Rtop === null ? null : (c.d.supply - vt) / c.Rtop;
    // the bias current source needs about 0.3 V of headroom; below that it stops sinking its full current
    const iBot = s.bot === 'gnd' ? null : s.bot === 'I' ? c.Ibias * Math.tanh(Math.max(vb, 0) / 0.1) : vb * inv(c.Rbot);
    return { iT: dev.iC + iro, iB: dev.iB, iTop, iBot, iL, iIn, iBdrive, outIdx };
  }

  function residual(c, v, ac) {
    const s = c.s, b = branches(c, v, ac), vsig = ac ? ac.vsig : 0;
    const r0 = s.dev === 'npn' && s.input === 'gate' ? b.iBdrive - b.iB - GMIN * v[0] : v[0] - (c.Vg + (s.input === 'gate' ? vsig : 0));
    const r1 = s.bot === 'gnd' ? v[1] : b.iT + b.iB + b.iIn - b.iBot - (b.outIdx === 1 ? b.iL : 0) - GMIN * v[1];
    const r2 = c.Rtop === null ? v[2] - c.d.supply : b.iTop - b.iT - (b.outIdx === 2 ? b.iL : 0) - GMIN * v[2];
    return [r0, r1, r2];
  }

  function solve3(A, y) {
    const M = A.map((row, i) => [...row, y[i]]);
    for (let k = 0; k < 3; k++) {
      let piv = k;
      for (let i = k + 1; i < 3; i++) if (Math.abs(M[i][k]) > Math.abs(M[piv][k])) piv = i;
      [M[k], M[piv]] = [M[piv], M[k]];
      const d = M[k][k] || 1e-30;
      for (let i = k + 1; i < 3; i++) {
        const f = M[i][k] / d;
        for (let j = k; j < 4; j++) M[i][j] -= f * M[k][j];
      }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) x[i] = (M[i][3] - M[i].slice(i + 1, 3).reduce((a, m, j) => a + m * x[i + 1 + j], 0)) / (M[i][i] || 1e-30);
    return x;
  }

  function newton(c, start, ac) {
    let v = start.slice();
    for (let it = 0; it < 400; it++) {
      const f = residual(c, v, ac), h = 1e-7;
      const J = [0, 1, 2].map(i => [0, 1, 2].map(j => {
        const w = v.slice();
        w[j] += h;
        return (residual(c, w, ac)[i] - f[i]) / h;
      }));
      const dx = solve3(J, f.map(x => -x)), big = Math.max(...dx.map(Math.abs));
      const k = big > 0.25 ? 0.25 / big : 1;
      v = v.map((x, i) => x + k * dx[i]);
      if (big < 1e-11) break;
    }
    return v;
  }

  /* ------------------------------------------------------------ DC point, waveforms, X-ray */
  function region(c, v, I) {
    if (I < 1e-4) return 'cutoff';
    const [vg, vb, vt] = v;
    if (c.s.dev === 'nmos') {
      const vov = vg - vb - MOS.VTH;
      return vov <= 0 ? 'cutoff' : vt - vb < vov ? 'triode' : 'saturation';
    }
    return vg - vb < 0.5 ? 'cutoff' : vt - vb < 0.25 ? 'saturation' : 'active';
  }

  const memo = new Map();
  function dcSolve(st, p, faultKey) {
    const key = JSON.stringify([st.id || st.spec, p, faultKey || '']);
    if (memo.has(key)) return memo.get(key);
    const c = circuit(st, p, faultKey), v = newton(c, c.d.guess, null), b = branches(c, v, null);
    const out = Object.freeze({ c, v, b });
    if (memo.size > 400) memo.clear();
    memo.set(key, out);
    return out;
  }

  // which limit each scope line marks: the output moves toward cutoff or toward triode/saturation
  function swingLabels(s) {
    const low = s.dev === 'nmos' ? 'triode limit' : 'saturation limit';
    return s.out === 'top' ? { upLabel: 'cutoff limit', downLabel: low } : { upLabel: 'supply limit', downLabel: 'cutoff limit' };
  }

  function dcPoint(st, p, faultKey) {
    const { c, v, b } = dcSolve(st, p, faultKey), out = v[b.outIdx], I = Math.max(b.iT, 0), rg = region(c, v, I);
    const Rout = c.s.out === 'top' ? c.Rtop : c.Rbot;
    const down = c.s.dev === 'nmos' ? Math.max(c.s.out === 'top' ? v[2] - (v[0] - MOS.VTH) : v[1], 0) : Math.max(c.s.out === 'top' ? v[2] - v[1] - 0.2 : v[1], 0);
    const up = c.s.out === 'top' ? I * (Rout === null ? 0 : 1 / (inv(Rout) + inv(p.RL))) : Math.max(c.d.supply - v[1] - 1, 0);
    return Object.freeze({ I, ID: I, VD: out, v, region: rg, ok: rg === (c.s.dev === 'nmos' ? 'saturation' : 'active'),
      swing: Object.freeze({ up, down, ...swingLabels(c.s) }) });
  }

  function sample(st, p, faultKey, vsigmV, guess) {
    const base = dcSolve(st, p, faultKey), ac = { vsig: vsigmV / 1000, dc: base.v };
    const v = newton(base.c, guess || base.v, ac);
    return { base, v, b: branches(base.c, v, ac) };
  }

  function wave(st, p, faultKey, n = 241) {
    const dc = dcPoint(st, p, faultKey), healthy = st.model(p), vin = [], vo = [], vlin = [];
    let guess = null;
    for (let i = 0; i < n; i++) {
      const x = p.vsig * Math.sin(4 * Math.PI * i / (n - 1)), s = sample(st, p, faultKey, x, guess);
      guess = s.v;
      vin.push(x);
      vo.push((s.v[s.b.outIdx] - dc.v[s.b.outIdx]) * 1000);
      vlin.push(healthy.Gv * x);
    }
    const g = vo.reduce((a, y, i) => a + y * vin[i], 0) / vin.reduce((a, x) => a + x * x, 0);
    const ref = Math.max(...vin.map(x => Math.abs(g * x)));
    const err = Math.max(...vo.map((y, i) => Math.abs(y - g * vin[i])));
    return Object.freeze({ vin, vo, vlin, dc, healthy, gain: g, clipped: dc.ok && ref > 1e-6 && err > 0.1 * ref });
  }

  // instantaneous currents (mA) at signal phase theta; ac holds the signal part only
  function xray(st, p, theta, faultKey) {
    const vs = p.vsig * Math.sin(theta), s = sample(st, p, faultKey, vs), d = s.base;
    const pick = (b, v) => {
      const iBot = b.iBot === null ? b.iT + b.iB + b.iIn - (b.outIdx === 1 ? b.iL : 0) : b.iBot;
      return { iTop: b.iTop ?? 0, iT: b.iT, iB: b.iB, iG: 0, iBot, iL: b.iL, iIn: st.spec.input === 'bot' ? b.iIn : b.iB, vD: v[b.outIdx] };
    };
    const now = pick(s.b, s.v), q = pick(d.b, d.v);
    const ac = Object.fromEntries(Object.keys(now).map(k => [k, k === 'vD' ? (now.vD - q.vD) * 1000 : now[k] - q[k]]));
    return Object.freeze({ ...now, vgs: vs, region: region(d.c, s.v, s.b.iT), ac: Object.freeze(ac) });
  }

  function xrayPeaks(st, p, keys, n = 48) {
    let total = 0, ac = 0;
    for (let i = 0; i < n; i++) {
      const x = xray(st, p, (2 * Math.PI * i) / n);
      for (const k of keys) {
        total = Math.max(total, Math.abs(x[k]));
        ac = Math.max(ac, Math.abs(x.ac[k]));
      }
    }
    return Object.freeze({ total, ac });
  }

  const api = Object.freeze({ MOS, BJT, design, dcPoint, wave, xray, xrayPeaks, isq, ebersMoll });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.M8StudioEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
