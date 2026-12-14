/*
 * Electronic Circuits · Module 8 Configuration Studio · VectraSPICE link
 * Remembers the studio tab last used in each section and passes the matching VectraSPICE
 * visual aid as lens=<key> when "Open in VectraSPICE" is pressed. VectraSPICE's module
 * loader turns that aid on after the circuit loads (keys are VectraSPICE's LENS_META names).
 */
(function (root) {
  'use strict';

  const LENS = Object.freeze({ morph: 'morph', xray: 'xray', path: 'gainpath', wave: 'waveform', predict: 'predict', fault: 'whatif', eqmap: 'eqmap' });
  const LABEL = Object.freeze({ morph: 'DC ↔ AC', xray: 'X-ray', gainpath: 'Gain path', waveform: 'Waves', predict: 'Predict', whatif: 'What-If', eqmap: 'Equation map' });
  const DEFAULT = 'gainpath';

  const lensFor = el => {
    const sec = el.closest('section.view');
    return (sec && LABEL[sec.dataset.m8Lens] && sec.dataset.m8Lens) || DEFAULT;
  };
  const param = btn => '&lens=' + encodeURIComponent(lensFor(btn));

  function hint(sec) {
    sec.querySelectorAll('.m8-cs-strip').forEach(strip => {
      let h = strip.querySelector('[data-m8-cs-lens]');
      if (!h) {
        h = document.createElement('div');
        h.className = 'm8-cs-lens';
        h.setAttribute('data-m8-cs-lens', '');
        (strip.firstElementChild || strip).appendChild(h);
      }
      h.textContent = `Opens with the ${LABEL[lensFor(strip)]} visual aid on. Choose a studio tab above to change it.`;
    });
  }

  document.addEventListener('click', e => {
    const tab = e.target.closest && e.target.closest('.m8s-tab');
    const sec = tab && tab.closest('section.view');
    if (!sec || !LENS[tab.dataset.v]) return;
    sec.dataset.m8Lens = LENS[tab.dataset.v];
    hint(sec);
  });

  function init() {
    document.querySelectorAll('section.view').forEach(sec => {
      if (sec.querySelector('[data-m8-studio]') && sec.querySelector('.m8-cs-strip')) hint(sec);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  root.M8StudioLink = Object.freeze({ param, LENS });
})(window);
