/*
 * Electronic Circuits · Module 8 Configuration Studio · oscilloscope figure
 * Two stacked panels: the source signal on top, the output below with the dashed
 * small-signal prediction and optional swing-limit lines.
 */
(function (root) {
  'use strict';

  function nice(x) {
    if (!(x > 0)) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
  }
  const unitFor = scale => (scale >= 1000 ? { div: 1000, name: 'V' } : { div: 1, name: 'mV' });
  const tick = (v, u) => `${+(v / u.div).toPrecision(3)}`;

  function trace(k, data, x0, x1, yMid, half, scale, o) {
    const n = data.length;
    const pts = data.map((v, i) => [+(x0 + (x1 - x0) * i / (n - 1)).toFixed(1),
      +(yMid - half * Math.max(-1.05, Math.min(1.05, v / scale))).toFixed(1)]);
    return k.path(pts, o);
  }

  function panel(k, o) {
    const { x0, x1, yMid, half, scale, title } = o, u = unitFor(scale);
    const grid = [-1, 0, 1].map(f => k.path([[x0, yMid - f * half], [x1, yMid - f * half]],
      { stroke: k.C.line, w: f === 0 ? 1.2 : 1, dash: f === 0 ? '' : '3 4' })).join('');
    const ticks = [1, 0, -1].map(f => k.val(x0 - 8, yMid - f * half + 4.5, tick(f * scale, u), { anchor: 'end', size: 12 })).join('');
    return grid + ticks + k.path([[x0, yMid - half - 6], [x0, yMid + half + 6]], { w: 1.4 })
      + k.mix(x0 - 52, yMid - half - 14, `${title} (${u.name})`, { size: 13 });
  }

  function limits(k, w, o) {
    const { x0, x1, yMid, half, scale } = o, out = [];
    const add = (mv, label) => {
      if (Math.abs(mv) > scale * 1.02) return;
      const y = yMid - half * mv / scale;
      out.push(k.path([[x0, y], [x1, y]], { stroke: k.C.amber, w: 1.4, dash: '6 4' })
        + k.mix(x1 - 4, y + (mv > 0 ? -6 : 15), label, { size: 12, anchor: 'end', fill: k.C.amber, weight: 600 }));
    };
    add(w.dc.swing.up * 1000, w.dc.swing.upLabel || 'cutoff limit');
    add(-w.dc.swing.down * 1000, w.dc.swing.downLabel || 'triode limit');
    return out.join('');
  }

  function legend(k, x, y, items) {
    return items.map(([text, stroke, dash], i) => {
      const xi = x + i * 190;
      return k.path([[xi, y - 4], [xi + 24, y - 4]], { stroke, w: 2.4, dash }) + k.mix(xi + 30, y, text, { size: 12.5 });
    }).join('');
  }

  // w: {vin, vo, vlin, dc}; o.showLimits draws the cutoff and triode lines
  function scope(w, o = {}) {
    const k = root.M8StudioKit, C = k.C, x0 = 80, x1 = 650;
    const inScale = nice(Math.max(...w.vin.map(Math.abs)) * 1.05);
    const outMax = Math.max(...w.vo.map(Math.abs), ...(o.hideLinear ? [] : w.vlin.map(Math.abs)));
    const outScale = nice(Math.max(outMax, 1e-3) * 1.1);
    const top = { x0, x1, yMid: 74, half: 38, scale: inScale, title: 'Input {v_sig}' };
    const bot = { x0, x1, yMid: 238, half: 72, scale: outScale, title: 'Output {v_o}' };
    const body = panel(k, top) + trace(k, w.vin, x0, x1, top.yMid, top.half, inScale, { stroke: C.teal, w: 2.2 })
      + panel(k, bot) + (o.showLimits ? limits(k, w, bot) : '')
      + (o.hideLinear ? '' : trace(k, w.vlin, x0, x1, bot.yMid, bot.half, outScale, { stroke: C.muted, w: 1.8, dash: '7 5' }))
      + trace(k, w.vo, x0, x1, bot.yMid, bot.half, outScale, { stroke: C.rose, w: 2.4 })
      + k.mix((x0 + x1) / 2, 330, 'Time (two signal periods)', { anchor: 'middle', size: 12.5, fill: C.muted })
      + legend(k, x0, 356, [['input {v_sig}', C.teal, ''], ['output {v_o}', C.rose, ''],
        ...(o.hideLinear ? [] : [[o.linearLabel || 'small-signal {G_v v_sig}', C.muted, '7 5']])]);
    return k.svg(o.title || 'Input and output waveforms', body, 680, 366);
  }

  // measured gain from a waveform: peak-to-peak ratio, signed by the output at the input peak
  function measure(w) {
    const pp = a => Math.max(...a) - Math.min(...a);
    const iMax = w.vin.indexOf(Math.max(...w.vin));
    const g = pp(w.vin) > 0 ? pp(w.vo) / pp(w.vin) : 0;
    return Object.freeze({ gain: w.vo[iMax] < 0 ? -g : g, outPeak: pp(w.vo) / 2 });
  }

  const api = Object.freeze({ scope, measure, nice });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.M8StudioScope = api;
})(typeof window !== 'undefined' ? window : globalThis);
