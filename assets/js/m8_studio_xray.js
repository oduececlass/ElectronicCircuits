/*
 * Electronic Circuits · Module 8 Configuration Studio · X-ray (current-flow animation)
 * Modelled on VectraSPICE's X-ray lens: dots travel along each branch in the direction of the
 * current, at a speed that grows with √|i|, and every branch shows its live current.
 * The signal is slowed to a few seconds per cycle. A config supplies xray(p, theta), xrayPeaks(p),
 * xrayEdges and drawFull(); the core calls view() to build the tab and anim() to run it.
 */
(function (root) {
  'use strict';

  const SPACING = 18, MAX_SPEED = 70, GAP = 9, READ_EVERY = 0.1;
  const PERIOD = Object.freeze({ slow: 8, fast: 3 });

  /* ------------------------------------------------------------ geometry (pure, tested in Node) */
  function prepare(edge) {
    const segs = [];
    let len = 0;
    for (let i = 1; i < edge.pts.length; i++) {
      const [x1, y1] = edge.pts[i - 1], [x2, y2] = edge.pts[i], L = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, L, s0: len });
      len += L;
    }
    const gapAt = edge.gap ? segs.reduce((best, g) => {
      const t = Math.max(0, Math.min(1, ((edge.gap[0] - g.x1) * (g.x2 - g.x1) + (edge.gap[1] - g.y1) * (g.y2 - g.y1)) / (g.L * g.L)));
      const d = Math.hypot(g.x1 + t * (g.x2 - g.x1) - edge.gap[0], g.y1 + t * (g.y2 - g.y1) - edge.gap[1]);
      return d < best.d ? { d, s: g.s0 + t * g.L } : best;
    }, { d: Infinity, s: null }).s : null;
    return Object.freeze({ ...edge, segs, len, gapAt });
  }
  function segAt(edge, s) {
    return edge.segs.find(g => s <= g.s0 + g.L) || edge.segs[edge.segs.length - 1];
  }
  function pointAt(edge, s) {
    const g = segAt(edge, s), t = g.L ? (s - g.s0) / g.L : 0;
    return [g.x1 + t * (g.x2 - g.x1), g.y1 + t * (g.y2 - g.y1)];
  }
  const angle = (edge, s) => {
    const g = segAt(edge, s);
    return (Math.atan2(g.y2 - g.y1, g.x2 - g.x1) * 180) / Math.PI;
  };
  const speed = (F, peak) => (F === 0 || !(peak > 0) ? 0 : MAX_SPEED * Math.sqrt(Math.min(1, Math.abs(F) / peak)) * Math.sign(F));

  /* ------------------------------------------------------------ text */
  const kit = () => root.M8StudioKit;
  const fmtI = mA => {
    const a = Math.abs(mA) < 1e-6 ? 0 : mA;
    const t = Math.abs(a) < 1 ? `${+(a * 1000).toPrecision(3)} µA` : `${a.toFixed(3)} mA`;
    return t.replace(/^-/, '−');
  };
  const fmtV = v => `${v.toFixed(3)} V`;
  const btn = (act, v, label, on) =>
    `<button type="button" class="m8s-btn${on ? ' is-on' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${!!on}">${label}</button>`;
  const read = (label, key) => `<div class="m8s-read"><span>${kit().html(label)}</span><b data-xr-read="${key}">–</b></div>`;

  const labels = cfg => cfg.xrayLabels || { vgs: 'Gate signal v_gs', vD: 'Drain voltage v_D' };
  // 'At the drain node: i_RD = i_D + i_L', with live values when pick is given
  function kclText(kcl, pick) {
    const side = (keys, f) => keys.map(f).join(' + ');
    const eq = `${side(kcl.lhs, k => kcl.sym[k])} = ${side(kcl.rhs, k => kcl.sym[k])}`;
    if (!pick) return `${kcl.label}: ${eq}`;
    return `${kcl.label}: ${eq}: ${side(kcl.lhs, k => fmtI(pick(k)))} = ${side(kcl.rhs, k => fmtI(pick(k)))}`.replace(/ \+ −/g, ' − ');
  }

  const initial = () => Object.freeze({
    mode: 'total', electron: false, speed: 'slow',
    playing: !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)
  });

  function figure(cfg, ctx, xr) {
    const k = kit(), col = xr.electron ? k.C.violet : k.C.teal;
    const labels = cfg.xrayEdges.map(e => k.sym(e.label[0], e.label[1], e.sym, { anchor: 'start', size: 17, fill: col })
      + `<g data-xr-label="${e.key}" style="fill:${col}"></g>`).join('');
    const arrows = cfg.xrayEdges.map(e => `<path data-xr-arrow="${e.key}" d="M7 0L-5 -5.5L-5 5.5Z" fill="${col}"/>`).join('');
    const gate = cfg.xrayGate ? k.mix(cfg.xrayGate[0], cfg.xrayGate[1], '{i_G} = 0', { anchor: 'middle', size: 12.5, fill: k.C.muted, weight: 650 }) : '';
    const extra = `<g data-xr-dots fill="${col}"></g><g>${arrows}</g>${labels}${gate}`;
    return cfg.drawFull(0, ctx, { hideDC: true, extra });
  }

  function view(cfg, s, ctx) {
    const xr = s.xr, H = kit().html;
    const sub = `<div class="m8s-pills" role="group" aria-label="Current shown">${btn('xrMode', 'total', 'Total current (DC + signal)', xr.mode === 'total')}${btn('xrMode', 'ac', 'Signal current only', xr.mode === 'ac')}</div>`
      + `<div class="m8s-pills m8s-pills-2" role="group" aria-label="Flow convention">${btn('xrElectron', 0, 'Conventional current', !xr.electron)}${btn('xrElectron', 1, 'Electron flow', xr.electron)}</div>`;
    const panel = `<p class="m8s-kicker">Live readings · <span data-xr-read="phase">0°</span> of the cycle</p>`
      + read(labels(cfg).vgs, 'vgs') + read(labels(cfg).vD, 'vD')
      + cfg.xrayEdges.map(e => read(`${e.sym} ${e.where}`, e.key)).join('')
      + (cfg.xrayGate ? `<div class="m8s-read"><span>${H('Gate current i_G')}</span><b>0</b></div>` : '') + read('Operating region', 'region')
      + `<p class="m8s-note" data-xr-kcl>${H(kclText(cfg.kcl))}</p>`
      + `<div class="m8s-row m8s-xr-ctl">${btn('xrPlay', 0, xr.playing ? '❚❚ Pause' : '▶ Play', false).replace('m8s-btn', 'm8s-btn m8s-go')}`
      + `${btn('xrSpeed', 'slow', 'Slow', xr.speed === 'slow')}${btn('xrSpeed', 'fast', 'Fast', xr.speed === 'fast')}</div>`
      + `<label class="m8s-sl"><span class="m8s-sl-head"><span>Point in the signal cycle</span></span>`
      + `<input type="range" min="0" max="360" step="1" value="0" data-xr-scrub aria-label="Point in the signal cycle, degrees"></label>`
      + (xr.playing ? '' : '<p class="m8s-note warn">Paused. Press Play to set the current moving, or drag the cycle slider to step through it.</p>');
    return { sub, fig: figure(cfg, ctx, xr), panel, cap: cfg.captions.xray, anim: (ui, rt) => animate(cfg, ctx, xr, ui, rt) };
  }

  /* ------------------------------------------------------------ animation */
  function readings(cfg, ui, x, xr, theta) {
    const set = (key, text) => { const el = ui.panel.querySelector(`[data-xr-read="${key}"]`); if (el) el.textContent = text; };
    const pick = key => (xr.mode === 'ac' ? x.ac[key] : x[key]);
    set('phase', `${Math.round((theta * 180) / Math.PI) % 360}°`);
    set('vgs', kit().fmtmV(x.vgs));
    set('vD', xr.mode === 'ac' ? kit().fmtmV(x.ac.vD) : fmtV(x.vD));
    cfg.xrayEdges.forEach(e => {
      set(e.key, fmtI(pick(e.key)));
      const g = ui.fig.querySelector(`[data-xr-label="${e.key}"]`);
      if (g) g.innerHTML = kit().mix(e.label[0], e.label[1] + 18, fmtI(pick(e.key)), { size: 13, weight: 650, fill: 'inherit' });
    });
    set('region', x.region);
    const kcl = ui.panel.querySelector('[data-xr-kcl]');
    if (kcl) kcl.innerHTML = kit().html(kclText(cfg.kcl, pick));
    const scrub = ui.panel.querySelector('[data-xr-scrub]');
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round((theta * 180) / Math.PI) % 360);
  }

  function makeDots(layer, edges) {
    const NS = 'http://www.w3.org/2000/svg';
    return edges.map(e => Array.from({ length: Math.floor(e.len / SPACING) + 1 }, () => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', '3.4');
      layer.appendChild(c);
      return c;
    }));
  }

  function drawFrame(ui, edges, pool, x, xr, peak, rt, dt) {
    edges.forEach((e, i) => {
      const F = (xr.mode === 'ac' ? x.ac[e.key] : x[e.key]) * (xr.electron ? -1 : 1);
      const moving = Math.abs(F) > peak * 0.002;
      if (xr.playing) rt.phases[e.key] = (((rt.phases[e.key] || 0) + speed(F, peak) * dt) % SPACING + SPACING) % SPACING;
      const ph = rt.phases[e.key] || 0;
      pool[i].forEach((c, n) => {
        const s = ph + n * SPACING, show = moving && s <= e.len && !(e.gapAt != null && Math.abs(s - e.gapAt) < GAP);
        c.style.display = show ? '' : 'none';
        if (show) { const [px, py] = pointAt(e, s); c.setAttribute('cx', px.toFixed(1)); c.setAttribute('cy', py.toFixed(1)); }
      });
      const a = ui.fig.querySelector(`[data-xr-arrow="${e.key}"]`);
      if (a) {
        const [px, py] = pointAt(e, e.arrowAt);
        a.style.display = moving ? '' : 'none';
        a.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(angle(e, e.arrowAt) + (F < 0 ? 180 : 0)).toFixed(0)})`);
      }
    });
  }

  // runs until the returned stop() is called; rt keeps the clock and dot phases across re-renders
  function animate(cfg, ctx, xr, ui, rt) {
    const layer = ui.fig.querySelector('[data-xr-dots]'), edges = cfg.xrayEdges.map(prepare);
    if (!layer) return () => {};
    const pool = makeDots(layer, edges), pk = cfg.xrayPeaks(ctx.p), peak = xr.mode === 'ac' ? pk.ac : pk.total;
    const scrub = ui.panel.querySelector('[data-xr-scrub]');
    let last = null, sinceRead = Infinity, raf = 0, scrubbed = true;
    const onScrub = () => { rt.theta = (+scrub.value * Math.PI) / 180; scrubbed = true; };
    if (scrub) scrub.addEventListener('input', onScrub);

    function frame(now) {
      raf = root.requestAnimationFrame(frame);
      if (!ui.fig.isConnected || ui.fig.offsetParent === null) { last = null; return; }
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      if (xr.playing) rt.theta = (rt.theta + (2 * Math.PI * dt) / PERIOD[xr.speed]) % (2 * Math.PI);
      if (!xr.playing && !scrubbed && dt > 0) return;
      const x = cfg.xray(ctx.p, rt.theta);
      drawFrame(ui, edges, pool, x, xr, peak, rt, dt);
      sinceRead += dt;
      if (sinceRead >= READ_EVERY || scrubbed) { readings(cfg, ui, x, xr, rt.theta); sinceRead = 0; }
      scrubbed = false;
    }
    // first frame now, so the figure and readings are right even before (or without) animation frames
    const x0 = cfg.xray(ctx.p, rt.theta);
    drawFrame(ui, edges, pool, x0, xr, peak, rt, 0);
    readings(cfg, ui, x0, xr, rt.theta);
    raf = root.requestAnimationFrame(frame);
    return () => {
      root.cancelAnimationFrame(raf);
      if (scrub) scrub.removeEventListener('input', onScrub);
    };
  }

  const api = Object.freeze({ prepare, pointAt, angle, speed, fmtI, initial, view, PERIOD });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.M8StudioXray = api;
})(typeof window !== 'undefined' ? window : globalThis);
