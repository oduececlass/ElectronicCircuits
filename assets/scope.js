(() => {
  'use strict';

  const gain = document.getElementById('gain');
  const plotArea = document.getElementById('scope-plot');
  const peak = document.getElementById('peak');
  const value = document.getElementById('value');
  const answer = document.getElementById('scope-answer');
  const topologyLabel = document.getElementById('topology-label');
  const modeButtons = document.querySelectorAll('.mode-btn');
  const presetButtons = document.querySelectorAll('.preset-btn');
  const input = document.getElementById('input-wave');
  const output = document.getElementById('wave');

  // All voltages are measured from the horizontal center line. SVG y increases downward.
  const unit = 14;
  const zero = 87;
  const left = 16, right = 492;
  const y = volts => zero - volts * unit;
  const grid = [];
  for (let v = -5; v <= 5; v++) grid.push(`M${left} ${y(v)}H${right}`);
  for (let x = left; x <= right; x += 34) grid.push(`M${x} ${y(5)}V${y(-5)}`);
  document.getElementById('grid').setAttribute('d', grid.join(' '));
  document.getElementById('axes').setAttribute('d', `M${left} ${zero}H${right} M254 ${y(5)}V${y(-5)}`);

  function trace(volts) {
    const samples = 280;
    return Array.from({length:samples + 1}, (_, i) => {
      const x = left + (right - left) * i / samples;
      const amplitude = volts * Math.sin(4 * Math.PI * i / samples);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(amplitude).toFixed(1);
    }).join(' ');
  }
  input.setAttribute('d', trace(1));
  let mode = 'inv';

  function plot() {
    const g = Number(gain.value);
    const inverting = mode === 'inv';
    const signed = (inverting ? '−' : '+') + g;
    const overlap = !inverting && g === 1;
    const name = inverting ? 'Inverting' : 'Non-inverting';
    output.setAttribute('d', trace(inverting ? -g : g));
    output.setAttribute('stroke-width', overlap ? '5' : '3');
    value.textContent = signed + ' V/V';
    peak.lastChild.textContent = 'Output · ' + g + ' V peak';
    topologyLabel.textContent = name + ' amplifier';
    answer.textContent = overlap
      ? 'At unity gain the input and output overlap.'
      : 'At +1 V input, the output is ' + signed + ' V.';
    gain.setAttribute('aria-valuetext', name + ', ' + signed + ' volts per volt');
    plotArea.setAttribute('aria-label',
      'Two cycles at 1 volt per division. Dashed input, 1 volt peak. Solid output, ' +
      g + (g === 1 ? ' volt' : ' volts') + ' peak. ' +
      (overlap ? 'The traces overlap.' : inverting ? 'Opposite phase.' : 'In phase.'));
    presetButtons.forEach(btn => {
      const selected = Number(btn.dataset.gain) === g;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
  }


  gain.addEventListener('input', plot);

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      modeButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      plot();
    });
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      gain.value = btn.dataset.gain;
      plot();
    });
  });

  plot();

  // Module track filter
  const filterButtons = document.querySelectorAll('.filter-btn');
  const moduleCards = document.querySelectorAll('.modules .card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const track = btn.dataset.filter;
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      moduleCards.forEach((card) => {
        card.hidden = track !== 'all' && card.dataset.track !== track;
      });
    });
  });
})();
