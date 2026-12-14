/* Electronic Circuits — activity record for each module.
 * Records, per section notebook: first and last edit, active editing time (idle gaps over
 * 2 minutes are not counted), separate work sessions, and paste events. Module events
 * (opened, saved, loaded, identity changes, final PDF) go into a hash-chained log: every entry
 * includes the hash of the entry before it, so editing or deleting one breaks the chain.
 * Stored in localStorage "electronic_circuits.activity.<moduleKey>", carried inside the progress JSON and
 * printed on the final PDF. It runs in the student's browser: tamper-evident, not tamper-proof.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ElectronicCircuitsActivity = api;
})(typeof window === 'undefined' ? globalThis : window, function (root) {
  'use strict';

  const IDLE_MS = 2 * 60 * 1000;
  const GENESIS = '0'.repeat(64);
  const DEVICE_KEY = 'electronic_circuits.device.v1';
  const LOG_LINES_IN_PDF = 60;

  /* ---------- pure helpers (unit-tested in Node) ---------- */
  const sha256Hex = async (text) => {
    const digest = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  };
  const entryText = (e, prev) => [prev, e.seq, e.at, e.type, e.section, e.detail, e.device].join('|');

  async function appendEntry(log, fields) {
    const prev = log.length ? log[log.length - 1].hash : GENESIS;
    const entry = {
      seq: log.length + 1,
      at: String(fields.at),
      type: String(fields.type),
      section: String(fields.section || ''),
      detail: String(fields.detail || ''),
      device: String(fields.device || ''),
    };
    const hash = await sha256Hex(entryText(entry, prev));
    return [...log, { ...entry, prev, hash }];
  }

  async function verifyChain(log) {
    let prev = GENESIS;
    for (let i = 0; i < log.length; i += 1) {
      const e = log[i];
      const ok = e && e.seq === i + 1 && e.prev === prev && e.hash === await sha256Hex(entryText(e, prev));
      if (!ok) return { valid: false, brokenAt: i + 1, head: prev };
      prev = e.hash;
    }
    return { valid: true, brokenAt: 0, head: prev };
  }

  const emptyStats = () => ({ firstEditAt: null, lastEditAt: null, activeMs: 0, sessions: 0, edits: 0, pastes: [] });

  /* Folds one edit at time `now` (ms) into a section's stats; returns the new stats and whether it opened a new session. */
  function foldEdit(stats, now) {
    const s = { ...emptyStats(), ...stats };
    const gap = s.lastEditAt ? now - Date.parse(s.lastEditAt) : NaN;
    const continuing = Number.isFinite(gap) && gap >= 0 && gap <= IDLE_MS;
    const at = new Date(now).toISOString();
    return {
      stats: {
        ...s,
        firstEditAt: s.firstEditAt || at,
        lastEditAt: at,
        activeMs: s.activeMs + (continuing ? gap : 0),
        sessions: s.sessions + (continuing ? 0 : 1),
        edits: s.edits + 1,
      },
      newSession: !continuing,
    };
  }

  function foldPaste(stats, now, chars) {
    const s = { ...emptyStats(), ...stats };
    return { ...s, pastes: [...s.pastes, { at: new Date(now).toISOString(), chars }] };
  }

  const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const minutes = (ms) => Math.round((ms || 0) / 60000);

  function sectionLine(title, s) {
    if (!s || !s.edits) return `${title} — no edits recorded`;
    const pasted = (s.pastes || []).reduce((sum, p) => sum + p.chars, 0);
    return `${title} — started ${when(s.firstEditAt)}, last edit ${when(s.lastEditAt)}, `
      + `${minutes(s.activeMs)} active min over ${s.sessions} session${s.sessions === 1 ? '' : 's'}, `
      + `${s.edits} edit${s.edits === 1 ? '' : 's'}, ${(s.pastes || []).length} paste${(s.pastes || []).length === 1 ? '' : 's'} (${pasted} chars)`;
  }

  /* Lines for the PDF's "Activity record" page. `titles` maps section id → title. */
  function summarize(record, titles, chain) {
    const sections = record.sections || {};
    const ids = [...new Set([...Object.keys(titles || {}), ...Object.keys(sections)])];
    const log = record.log || [];
    const devices = new Set(log.map((e) => e.device).filter(Boolean));
    const shown = log.slice(-LOG_LINES_IN_PDF);
    return [
      'Section work',
      ...ids.map((id) => sectionLine((titles && titles[id]) || id, sections[id])),
      '',
      `Module log — ${log.length} entries on ${devices.size} computer${devices.size === 1 ? '' : 's'}`
        + ` · chain check: ${chain.valid ? 'intact' : 'BROKEN at entry ' + chain.brokenAt}`
        + ` · head ${chain.head.slice(0, 16)}`,
      ...(log.length > shown.length ? [`(first ${log.length - shown.length} entries omitted here; all are in the JSON)`] : []),
      ...shown.map((e) => `#${e.seq} ${when(e.at)} · ${e.type}${e.section ? ' · ' + e.section : ''}`
        + `${e.detail ? ' · ' + e.detail : ''} · computer ${e.device.slice(0, 8)}`),
    ];
  }

  /* ---------- browser runtime ---------- */
  let key = '';
  let record = null;
  let queue = Promise.resolve();

  const storeKey = (k) => 'electronic_circuits.activity.' + k;
  const deviceId = () => {
    let id = root.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = root.crypto.randomUUID();
      root.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  };
  const readStored = () => {
    try {
      return JSON.parse(root.localStorage.getItem(storeKey(key)) || 'null');
    } catch (err) {
      console.error('ElectronicCircuits activity: stored record unreadable; starting a new one', err);
      return null;
    }
  };
  const persist = () => {
    try {
      root.localStorage.setItem(storeKey(key), JSON.stringify(record));
    } catch (err) {
      console.error('ElectronicCircuits activity: could not store the activity record', err);
    }
  };

  /* Appends a chained log entry; resolves once it is stored. */
  function log(type, section = '', detail = '') {
    if (!record) return Promise.resolve();
    queue = queue.then(async () => {
      const entries = await appendEntry(record.log, { at: new Date().toISOString(), type, section, detail, device: deviceId() });
      record = { ...record, log: entries };
      persist();
    }).catch((err) => console.error('ElectronicCircuits activity: log entry failed', err));
    return queue;
  }

  const sectionOf = (el) => {
    const card = el && el.closest && el.closest('.ece-sec-nb');
    return card ? card.id.replace(/^ece-nb-/, '') : '';
  };
  const inEditor = (el) => !!(el && el.closest && el.closest('.ece-sec-nb [data-nb-essay]'));

  function onEdit(event) {
    if (!record || !inEditor(event.target)) return;
    const id = sectionOf(event.target);
    const { stats, newSession } = foldEdit(record.sections[id], Date.now());
    record = { ...record, sections: { ...record.sections, [id]: stats } };
    persist();
    if (newSession) log('edit-session', id);
  }

  function onPaste(event) {
    if (!record || !inEditor(event.target)) return;
    const id = sectionOf(event.target);
    const chars = ((event.clipboardData && event.clipboardData.getData('text')) || '').length;
    record = { ...record, sections: { ...record.sections, [id]: foldPaste(record.sections[id], Date.now(), chars) } };
    persist();
    log('paste', id, chars + ' chars');
  }

  function start(moduleKey) {
    if (record) return;
    key = moduleKey;
    const stored = readStored();
    record = { version: 1, moduleKey, sections: {}, log: [], ...(stored && stored.moduleKey === moduleKey ? stored : {}) };
    root.document.addEventListener('input', onEdit, true);
    root.document.addEventListener('paste', onPaste, true);
    log('opened');
  }

  /* Full record plus printable lines; waits for pending log writes first. */
  async function report(titles) {
    await queue;
    const snapshot = JSON.parse(JSON.stringify(record || { sections: {}, log: [] }));
    const chain = await verifyChain(snapshot.log);
    return { record: snapshot, chain, lines: summarize(snapshot, titles, chain) };
  }

  return { start, log, report, storeKey, deviceId, appendEntry, verifyChain, foldEdit, foldPaste, summarize, IDLE_MS, GENESIS };
});
