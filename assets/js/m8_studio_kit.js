/*
 * Electronic Circuits · Module 8 Configuration Studio · drawing kit
 * SVG helpers in the Module 8 textbook style: ink wires (1.9), six-peak resistors,
 * Times italic symbols with true subscripts, muted sans values. Colours come from
 * CSS variables (--m8s-*) so light and dark themes both work.
 */
(function (root) {
  'use strict';

  const SW = 1.9;
  const SERIF = "'Times New Roman',Times,'STIX Two Text',serif";
  const SANS = "'Space Grotesk',Arial,sans-serif";
  const C = Object.freeze({
    ink: 'currentColor', muted: 'var(--muted,#5d706d)', line: 'var(--line,#cfd8d4)',
    teal: 'var(--m8s-teal,#0d9488)', rose: 'var(--m8s-rose,#be185d)', amber: 'var(--m8s-amber,#b45309)',
    violet: 'var(--m8s-violet,#6d28d9)', fault: 'var(--m8s-fault,#dc2626)', panel: 'var(--panel,#fff)'
  });

  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // 'v_gs' -> runs: letters italic, digits and symbols upright, text after '_' is a subscript
  function runs(s) {
    const out = [];
    for (let i = 0; i < s.length;) {
      if (s[i] === '_') {
        let j = i + 1;
        while (j < s.length && /[A-Za-z0-9π]/.test(s[j])) j++;
        out.push({ t: s.slice(i + 1, j), sub: true, it: !/^\d+$/.test(s.slice(i + 1, j)) });
        i = j;
        continue;
      }
      const it = /[A-Za-zα-ωπ]/.test(s[i]);
      let j = i + 1;
      while (j < s.length && s[j] !== '_' && /[A-Za-zα-ωπ]/.test(s[j]) === it) j++;
      out.push({ t: s.slice(i, j), sub: false, it });
      i = j;
    }
    return out;
  }

  // symbol tspans at a size; returns markup and the baseline shift still pending after it
  function symParts(s, size) {
    let html = '', low = false;
    for (const r of runs(s)) {
      const dy = r.sub && !low ? size * 0.3 : (!r.sub && low ? -size * 0.3 : 0);
      low = r.sub;
      html += `<tspan${dy ? ` dy="${dy.toFixed(1)}"` : ''} style="font-family:${SERIF};font-style:${r.it ? 'italic' : 'normal'};font-size:${r.sub ? size * 0.7 : size}px">${esc(r.t)}</tspan>`;
    }
    return { html, back: low ? -size * 0.3 : 0 };
  }

  const textEl = (x, y, body, o) =>
    `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}" style="white-space:pre;fill:${o.fill || 'currentColor'}"${o.cls ? ` class="${o.cls}"` : ''}>${body}</text>`;
  const sym = (x, y, s, o = {}) => textEl(x, y, symParts(s, o.size || 19).html, o);

  // sans text with {symbol} segments, e.g. 'Output {v_o} (V)'
  function mix(x, y, s, o = {}) {
    const size = o.size || 14;
    let back = 0;
    const body = String(s).split(/\{([^}]+)\}/).map((part, i) => {
      if (i % 2) { const r = symParts(part, size + 3); back = r.back; return r.html; }
      const dy = back ? ` dy="${back.toFixed(1)}"` : '';
      back = 0;
      return part ? `<tspan${dy} style="font:${o.weight || 500} ${size}px ${SANS}">${esc(part)}</tspan>` : '';
    }).join('');
    return textEl(x, y, body, { anchor: 'start', ...o });
  }
  const val = (x, y, t, o = {}) => mix(x, y, t, { size: 13.5, fill: C.muted, ...o });

  const path = (pts, o = {}) =>
    `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w || SW}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;

  function zig(a, b, fixed, vertical, o) {
    const c = (a + b) / 2, s0 = c - 23, st = 46 / 6, pts = [[a, 0], [s0, 0]];
    for (let i = 0; i < 6; i++) pts.push([s0 + st * (i + 0.5), i % 2 ? -7 : 7]);
    pts.push([c + 23, 0], [b, 0]);
    return path(pts.map(([u, d]) => vertical ? [fixed + d, u] : [u, fixed + d]), o);
  }
  const zigH = (x1, x2, y, o) => zig(x1, x2, y, false, o);
  const zigV = (x, y1, y2, o) => zig(y1, y2, x, true, o);

  const dot = (x, y, fill = 'currentColor') => `<circle cx="${x}" cy="${y}" r="3.3" fill="${fill}"/>`;
  const term = (x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${C.panel}" stroke="currentColor" stroke-width="${SW}"/>`;
  const gnd = (x, y) =>
    `<path d="M${x} ${y}v9M${x - 12} ${y + 9}h24M${x - 7.5} ${y + 14}h15M${x - 3} ${y + 19}h6" stroke="currentColor" stroke-width="${SW}" stroke-linecap="round" fill="none"/>`;
  const plates = d => `<path d="${d}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  function capH(x1, x2, y) {
    const m = (x1 + x2) / 2;
    return path([[x1, y], [m - 5, y]]) + path([[m + 5, y], [x2, y]]) + plates(`M${m - 5} ${y - 13}v26M${m + 5} ${y - 13}v26`);
  }
  function arrow(x1, y1, x2, y2, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, bx = x2 - ux * 8, by = y2 - uy * 8;
    const fill = o.stroke || 'currentColor';
    return path([[x1, y1], [bx, by]], { w: o.w || 1.6, stroke: o.stroke, dash: o.dash })
      + `<path d="M${x2} ${y2}L${bx - uy * 3.8} ${by + ux * 3.8}L${bx + uy * 3.8} ${by - ux * 3.8}Z" fill="${fill}"/>`;
  }
  // independent AC source with + / − marks; cy is the centre
  const acSrc = (x, cy) => `<circle cx="${x}" cy="${cy}" r="18" fill="${C.panel}" stroke="currentColor" stroke-width="${SW}"/>`
    + mix(x, cy - 3, '+', { size: 15, anchor: 'middle' }) + mix(x, cy + 13, '−', { size: 15, anchor: 'middle' });
  // DC cell: long plate (+) on top
  const battery = (x, y) => plates(`M${x - 13} ${y - 4}h26`) + `<path d="M${x - 7} ${y + 4}h14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
    + mix(x + 17, y - 6, '+', { size: 12, fill: C.muted });
  // voltage-controlled current source (diamond) pointing down, centred on (x, cy)
  const depSrc = (x, cy) => `<path d="M${x} ${cy - 20}L${x + 20} ${cy}L${x} ${cy + 20}L${x - 20} ${cy}Z" fill="${C.panel}" stroke="currentColor" stroke-width="${SW}" stroke-linejoin="round"/>`
    + arrow(x, cy - 10, x, cy + 10, { w: 1.7 });
  // supply bar with its symbol above
  const supply = (x, y, s, value) => path([[x - 13, y], [x + 13, y]], { w: 2.4 }) + sym(x - 4, y - 10, s, { anchor: 'end' })
    + (value ? val(x + 2, y - 10, value, { fill: 'currentColor' }) : '');

  // n-channel MOSFET matching the Module 8 figures; drain (x, y-34), source (x, y+34), gate plate at x-31
  function nmos(x, y) {
    return path([[x - 21.6, y - 25.2], [x - 21.6, y + 25.2]], { w: 2.5 }) + path([[x - 31.2, y - 19.2], [x - 31.2, y + 19.2]], { w: 2.5 })
      + path([[x - 21.6, y - 16.8], [x, y - 16.8], [x, y - 34]]) + path([[x - 21.6, y + 16.8], [x, y + 16.8], [x, y + 34]])
      + `<path d="M${x - 6.9} ${y + 16.8}L${x - 15.9} ${y + 12.5}L${x - 15.9} ${y + 21.1}Z" fill="currentColor"/>`;
  }

  // npn BJT: collector (x, y-34), emitter (x, y+34), base terminal (x-40, y); arrow on the emitter points out
  function npn(x, y) {
    return path([[x - 40, y], [x - 16, y]]) + path([[x - 16, y - 17], [x - 16, y + 17]], { w: 2.8 })
      + path([[x - 16, y - 7], [x, y - 20], [x, y - 34]]) + path([[x - 16, y + 7], [x, y + 20], [x, y + 34]])
      + `<path d="M${x} ${y + 20}L${x - 9.6} ${y + 18.7}L${x - 5.5} ${y + 12.9}Z" fill="currentColor"/>`;
  }
  // independent DC current source (circle with a downward arrow), centred on (x, cy)
  const isrc = (x, cy) => `<circle cx="${x}" cy="${cy}" r="16" fill="${C.panel}" stroke="currentColor" stroke-width="${SW}"/>`
    + arrow(x, cy - 9, x, cy + 9, { w: 1.7 });

  // a group whose ink takes a highlight colour; opacity for faded parts
  const part = (key, body, o = {}) =>
    `<g data-part="${key}" style="color:${o.color || 'inherit'}"${o.fade ? ' opacity="0.35"' : ''}>${body}</g>`;
  // small tag for faults and morph changes
  function tag(x, y, text, color) {
    const w = text.replace(/[{}_]/g, '').length * 7 + 16;
    return `<rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="20" rx="6" fill="${C.panel}" stroke="${color}" stroke-width="1.4"/>`
      + mix(x, y + 1.5, text, { size: 12, anchor: 'middle', fill: color, weight: 650 });
  }
  const svg = (title, body, w, h, y0 = 0) =>
    `<svg class="m8s-svg" viewBox="0 ${y0} ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg>`;

  // 'A_v = −g_m' -> italic symbols with subscripts; nota() leaves trusted markup such as <b> intact
  const nota = s => String(s).replace(/(^|[^A-Za-z\\])([A-Za-zβπ])_([A-Za-z0-9π]+)/g, '$1<i>$2<sub>$3</sub></i>');
  const html = s => nota(esc(s));

  // number formatting
  const fmtR = k => (k === Infinity ? '∞' : k < 1 ? `${Math.round(k * 1000)} Ω` : `${+k.toPrecision(3)} kΩ`);
  const minus = t => String(t).replace(/^-/, '−');
  const fmtGain = g => minus(Math.abs(g) >= 100 ? g.toFixed(0) : Math.abs(g) >= 10 ? g.toFixed(1) : g.toFixed(2)) + ' V/V';
  const fmtmV = mv => minus(Math.abs(mv) >= 1000 ? `${(mv / 1000).toFixed(2)} V` : `${+mv.toPrecision(3)} mV`);
  const sign = n => (n < 0 ? '−' : '') + Math.abs(n);

  root.M8StudioKit = Object.freeze({
    SW, SERIF, SANS, C, esc, sym, mix, val, path, zigH, zigV, dot, term, gnd, capH, arrow, acSrc, battery,
    depSrc, supply, nmos, npn, isrc, part, tag, svg, html, nota, fmtR, fmtGain, fmtmV, sign
  });
})(typeof window !== 'undefined' ? window : globalThis);
