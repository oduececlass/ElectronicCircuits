/*
 * Electronic Circuits · VectraSPICE links
 * Adds "Build it in VectraSPICE" cards to module sections from a per-module
 * config (window.ElectronicCircuits_STUDIO_LINKS), using VectraSPICE's deep-link parameters.
 *
 * Config shape:
 *   { module: 1,
 *     overview: 'view-overview',            // section that gets the full list (optional)
 *     sections: { 'view-inverting': [['Inverting amplifier', 'problem=opamp/inverting'], ...] } }
 */
(function (global) {
  'use strict';

  // Single place to change where VectraSPICE lives, relative to modules/.
  const DEFAULT_STUDIO_URL = '../vectraspice/VectraSPICE.html';

  // Parameters VectraSPICE's router reads (see linkParams() in VectraSPICE).
  const ALLOWED_KEYS = Object.freeze(['module', 'problem', 'chapter', 'lab', 'explore', 'sim',
    'mode', 'solutions', 'reveal', 'course', 'topic', 'find']);

  const KIND_LABELS = Object.freeze({
    problem: 'Guided problem',
    chapter: 'Visual lesson',
    sim: 'Simulation',
    lab: 'Learning lab',
    explore: 'Explorer',
    module: 'Course map',
    course: 'Course map',
    find: 'Search',
    topic: 'Course map'
  });

  function buildStudioUrl(base, query) {
    const params = new URLSearchParams(String(query || ''));
    const keys = [...params.keys()];
    if (!keys.length) throw new Error('VectraSPICE link has no parameters');
    const unknown = keys.filter(key => !ALLOWED_KEYS.includes(key));
    if (unknown.length) throw new Error('Unknown VectraSPICE parameter: ' + unknown.join(', '));
    return String(base) + '?' + params.toString();
  }

  function describeLink(entry, base) {
    if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Link entry must be [label, query]');
    const [label, query] = entry;
    const firstKey = [...new URLSearchParams(String(query)).keys()][0];
    return Object.freeze({
      label: String(label),
      kind: KIND_LABELS[firstKey] || 'Activity',
      href: buildStudioUrl(base, query)
    });
  }

  function sectionTitle(section) {
    const heading = section.querySelector('h2, h1');
    return heading ? heading.textContent.replace(/\s+/g, ' ').trim() : section.id;
  }

  function linkItem(doc, link, primary) {
    const item = doc.createElement('li');
    const anchor = doc.createElement('a');
    anchor.className = 'ece-cs-link' + (primary ? ' is-primary' : '');
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    anchor.setAttribute('aria-label', `${link.label} (${link.kind}, opens VectraSPICE in a new tab)`);
    const kind = doc.createElement('span');
    kind.className = 'ece-cs-kind';
    kind.textContent = link.kind;
    const text = doc.createElement('span');
    text.className = 'ece-cs-label';
    text.textContent = link.label;
    const arrow = doc.createElement('span');
    arrow.className = 'ece-cs-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    anchor.append(kind, text, arrow);
    item.append(anchor);
    return item;
  }

  function card(doc, heading, groups, extraClass) {
    const aside = doc.createElement('aside');
    aside.className = 'ece-cs-card' + (extraClass ? ' ' + extraClass : '');
    aside.setAttribute('aria-label', heading);
    const kicker = doc.createElement('p');
    kicker.className = 'ece-cs-kicker';
    kicker.textContent = heading;
    aside.append(kicker);
    groups.forEach(group => {
      if (group.title) {
        const title = doc.createElement('p');
        title.className = 'ece-cs-group';
        title.textContent = group.title;
        aside.append(title);
      }
      const list = doc.createElement('ul');
      list.className = 'ece-cs-links';
      group.links.forEach((link, i) => list.append(linkItem(doc, link, group.primary && i === 0)));
      aside.append(list);
    });
    const note = doc.createElement('p');
    note.className = 'ece-cs-note';
    note.textContent = 'Opens VectraSPICE in a new tab. Your studio progress is saved in this browser.';
    aside.append(note);
    return aside;
  }

  const STYLE = `
.ece-cs-card{margin:28px 0 8px;padding:16px 18px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-left:4px solid #1c7f8c;border-radius:12px;background:color-mix(in srgb,currentColor 4%,transparent);font-family:inherit;line-height:1.45}
.ece-cs-kicker{margin:0 0 10px;font-size:12px;font-weight:750;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
.ece-cs-group{margin:12px 0 6px;font-size:13px;font-weight:700;opacity:.8}
.ece-cs-links{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.ece-cs-link{display:inline-flex;align-items:baseline;gap:8px;max-width:100%;padding:8px 12px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);border-radius:9px;color:inherit;text-decoration:none;font-size:14px}
.ece-cs-link:hover{border-color:#1c7f8c;background:color-mix(in srgb,#1c7f8c 10%,transparent)}
.ece-cs-link:focus-visible{outline:3px solid #2aa3b3;outline-offset:2px}
.ece-cs-link.is-primary{background:#155e6b;border-color:#155e6b;color:#fff}
.ece-cs-link.is-primary:hover{background:#0f4a55}
.ece-cs-kind{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;opacity:.75}
.ece-cs-label{font-weight:650;overflow-wrap:anywhere}
.ece-cs-note{margin:10px 0 0;font-size:12px;opacity:.7}
@media print{.ece-cs-card{display:none}}`;

  function injectStyle(doc) {
    if (doc.getElementById('electronic_circuits-studio-links-style')) return;
    const style = doc.createElement('style');
    style.id = 'electronic_circuits-studio-links-style';
    style.textContent = STYLE;
    doc.head.append(style);
  }

  function resolveSections(doc, config, base) {
    return Object.entries(config.sections || {}).map(([id, entries]) => ({
      id,
      section: doc.getElementById(id),
      links: entries.map(entry => describeLink(entry, base))
    }));
  }

  function init(doc, config) {
    if (!config || typeof config !== 'object') return { added: 0, missing: [] };
    const base = config.studioUrl || DEFAULT_STUDIO_URL;
    const resolved = resolveSections(doc, config, base);
    const present = resolved.filter(r => r.section);
    const missing = resolved.filter(r => !r.section).map(r => r.id);
    injectStyle(doc);
    present.forEach(r => r.section.append(card(doc, 'Build it in VectraSPICE', [{ links: r.links, primary: true }])));
    const overview = config.overview && doc.getElementById(config.overview);
    if (overview && present.length) {
      const groups = present.map(r => ({ title: sectionTitle(r.section), links: r.links }));
      overview.append(card(doc, `Module ${config.module} · VectraSPICE practice`, groups, 'ece-cs-overview'));
    }
    if (missing.length) console.warn('[ElectronicCircuits studio links] sections not found:', missing.join(', '));
    return { added: present.length, missing };
  }

  function openProject(project, base = DEFAULT_STUDIO_URL) {
    global.ElectronicCircuitsModuleFiles?.addCircuit(project);
    const bytes = new TextEncoder().encode(JSON.stringify(project));
    const encoded = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    global.open(base + '#moduleProject=' + encoded, '_blank', 'noopener');
  }

  global.ElectronicCircuitsStudioLinks = Object.freeze({ openProject, buildStudioUrl, describeLink, init, DEFAULT_STUDIO_URL });

  if (global.document) {
    const start = () => {
      try {
        init(global.document, global.ElectronicCircuits_STUDIO_LINKS);
      } catch (error) {
        console.error('[ElectronicCircuits studio links] could not add VectraSPICE links:', error);
      }
    };
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})(typeof window !== 'undefined' ? window : globalThis);
