/* Electronic Circuits — student identity, asked once for the whole course and then locked.
 * Stored in localStorage "electronic_circuits.identity.v1" (shared by all modules on this computer) and written
 * into every saved file. A progress file can only be opened by the student it belongs to; on a
 * computer with no identity yet, opening a file adopts that file's identity.
 * Name/ID changes need the instructor unlock code; only the code's SHA-256 hash is stored here.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ElectronicCircuitsIdentity = api;
})(typeof window === 'undefined' ? globalThis : window, function (root) {
  'use strict';

  const KEY = 'electronic_circuits.identity.v1';
  /* SHA-256 (hex) of the instructor's unlock passphrase. Empty = name changes disabled. */
  const UNLOCK_HASH = '5e9666ba5bf79d6bb10d8f037a0d01bcc82182d6a28d039640a0fe9b098931c3';
  const LOCKED_INPUTS = '[data-nb-name], [data-nb-id], #eceStuName, #eceStuId';

  /* ---------- pure helpers ---------- */
  const norm = (s) => String(s || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  const cleanName = (s) => String(s || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
  const validName = (s) => {
    const n = cleanName(s);
    return n.length >= 2 && n.length <= 80 && /\p{L}/u.test(n);
  };
  const validId = (s) => /^[A-Za-z0-9._-]{3,24}$/.test(String(s || '').trim());
  const sameStudent = (a, b) => !!(a && b) && norm(a.name) === norm(b.name) && norm(a.id) === norm(b.id);
  const isComplete = (v) => !!(v && validName(v.name) && validId(v.id));

  const sha256Hex = async (text) => {
    const digest = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  /* ---------- storage ---------- */
  const read = () => {
    try {
      const v = JSON.parse(root.localStorage.getItem(KEY) || 'null');
      return isComplete(v) ? v : null;
    } catch (err) {
      console.error('ElectronicCircuits identity: stored identity unreadable', err);
      return null;
    }
  };
  const write = (v) => {
    root.localStorage.setItem(KEY, JSON.stringify(v));
    root.dispatchEvent(new CustomEvent('electronic_circuits:identity', { detail: v }));
    return v;
  };
  const get = () => read();
  const publicView = (v) => (v ? { name: v.name, id: v.id, workspaceId: v.workspaceId, lockedAt: v.lockedAt, changes: v.changes || [] } : null);

  function lock({ name, id }) {
    if (read()) throw new Error('A student identity is already locked on this computer.');
    if (!validName(name) || !validId(id)) throw new Error('Enter a full name and a 3–24 character student ID.');
    return write({
      name: cleanName(name), id: String(id).trim(), workspaceId: root.crypto.randomUUID(),
      lockedAt: new Date().toISOString(), how: 'entered', changes: [],
    });
  }

  /* Takes over the identity carried by a progress file (first use on a new computer). */
  function adopt(owner) {
    if (read()) throw new Error('A student identity is already locked on this computer.');
    if (!isComplete(owner)) throw new Error('This file has no complete student name and ID.');
    return write({
      name: cleanName(owner.name), id: String(owner.id).trim(),
      workspaceId: owner.workspaceId || root.crypto.randomUUID(),
      lockedAt: owner.lockedAt || new Date().toISOString(), how: 'loaded from file',
      adoptedAt: new Date().toISOString(), changes: Array.isArray(owner.changes) ? owner.changes : [],
    });
  }

  async function change(code, { name, id }) {
    const cur = read();
    if (!cur) throw new Error('No identity is locked yet.');
    if (!UNLOCK_HASH) throw new Error('Name changes are not enabled. Ask your instructor.');
    if (await sha256Hex(String(code || '')) !== UNLOCK_HASH) throw new Error('That instructor code is not correct.');
    if (!validName(name) || !validId(id)) throw new Error('Enter a full name and a 3–24 character student ID.');
    const entry = { at: new Date().toISOString(), from: `${cur.name} (${cur.id})`, to: `${cleanName(name)} (${String(id).trim()})` };
    return write({ ...cur, name: cleanName(name), id: String(id).trim(), changes: [...(cur.changes || []), entry] });
  }

  /* ---------- locked inputs elsewhere on the page ---------- */
  function enforce(scope) {
    const v = read();
    if (!v) return;
    (scope || root.document).querySelectorAll(LOCKED_INPUTS).forEach((input) => {
      const isId = /id$/i.test(input.id) || input.hasAttribute('data-nb-id');
      input.value = isId ? v.id : v.name;
      input.readOnly = true;
      input.title = 'Locked for this course. Ask your instructor to change it.';
    });
  }

  /* ---------- first-visit card ---------- */
  const CARD_CSS = `
    .ece-id-card{width:min(460px,92vw);border:1px solid #b7ceca;border-radius:14px;padding:24px;font:15px/1.5 system-ui,sans-serif;color:#193041;background:#fff}
    .ece-id-card::backdrop{background:#15212acc}
    .ece-id-card h2{margin:0 0 6px;font-size:20px}.ece-id-card p{margin:6px 0 12px}
    .ece-id-card label{display:block;margin:10px 0 4px;font-weight:600;font-size:13px}
    .ece-id-card input{box-sizing:border-box;width:100%;font:inherit;padding:9px 10px;border:1px solid #b7ceca;border-radius:8px}
    .ece-id-card .ece-id-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
    .ece-id-card button{font:600 14px system-ui;padding:10px 14px;border:1px solid #b7ceca;border-radius:8px;background:#f4f9f8;color:#193041;cursor:pointer}
    .ece-id-card button.primary{background:#0c6b61;border-color:#0c6b61;color:#fff}
    .ece-id-card .ece-id-err{color:#b42318;font-weight:600;min-height:1.4em;margin:8px 0 0}
    .ece-id-card .ece-id-confirm{background:#f1f7f6;border:1px solid #d3e1de;border-radius:8px;padding:10px 12px;font-weight:600}
    .ece-id-chip{display:inline-flex;gap:6px;align-items:center;padding:5px 10px;border-radius:999px;background:rgba(14,106,94,.08);border:1px solid rgba(14,106,94,.25);font:600 12.5px system-ui;color:inherit}
  `;
  const el = (tag, attrs = {}, text) => {
    const node = root.document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const injectCss = () => {
    if (root.document.getElementById('ece-id-css')) return;
    const style = el('style', { id: 'ece-id-css' });
    style.textContent = CARD_CSS;
    root.document.head.append(style);
  };

  function entryStep(dialog, prefill, onNext, onLoadFile) {
    dialog.replaceChildren(
      el('h2', {}, 'Who is working on this course?'),
      el('p', {}, 'Enter your name and student ID once. They are saved into every file you save or submit and cannot be changed later.'),
    );
    const name = el('input', { 'aria-label': 'Full name', autocomplete: 'name', value: prefill.name || '' });
    const id = el('input', { 'aria-label': 'Student ID', autocomplete: 'off', value: prefill.id || '' });
    const err = el('p', { class: 'ece-id-err', role: 'alert' });
    const next = el('button', { type: 'button', class: 'primary' }, 'Continue');
    const load = el('button', { type: 'button' }, 'I have a progress file');
    const row = el('div', { class: 'ece-id-row' });
    row.append(next, load);
    dialog.append(el('label', {}, 'Full name'), name, el('label', {}, 'Student ID'), id, err, row);
    next.onclick = () => {
      if (!validName(name.value)) { err.textContent = 'Enter your full name (letters, 2–80 characters).'; name.focus(); return; }
      if (!validId(id.value)) { err.textContent = 'Student ID: 3–24 letters or digits, no spaces.'; id.focus(); return; }
      onNext({ name: cleanName(name.value), id: id.value.trim() });
    };
    load.onclick = () => {
      const picker = el('input', { type: 'file', accept: '.json,.zip' });
      picker.onchange = async () => {
        if (!picker.files[0]) return;
        try {
          await onLoadFile(picker.files[0]);
        } catch (e) {
          err.textContent = e.message;
        }
      };
      picker.click();
    };
    name.focus();
  }

  function confirmStep(dialog, value, onBack, onLock) {
    const box = el('div', { class: 'ece-id-confirm' });
    box.append(el('div', {}, 'Name: ' + value.name), el('div', {}, 'Student ID: ' + value.id));
    const err = el('p', { class: 'ece-id-err', role: 'alert' });
    const back = el('button', { type: 'button' }, 'Go back and fix');
    const ok = el('button', { type: 'button', class: 'primary' }, 'Confirm and lock');
    const row = el('div', { class: 'ece-id-row' });
    row.append(back, ok);
    dialog.replaceChildren(el('h2', {}, 'Check your spelling'), el('p', {}, 'This is exactly how your name will appear on every submission. After you confirm, only your instructor can change it.'), box, err, row);
    back.onclick = onBack;
    ok.onclick = () => {
      try {
        onLock(lock(value));
      } catch (e) {
        err.textContent = e.message;
      }
    };
    ok.focus();
  }

  /* Resolves with the locked identity, showing the first-visit card when needed. */
  function ensure({ prefill = {}, onLoadFile } = {}) {
    const existing = read();
    if (existing) {
      enforce();
      return Promise.resolve(existing);
    }
    injectCss();
    return new Promise((resolve) => {
      const dialog = el('dialog', { class: 'ece-id-card', 'aria-label': 'Student identity' });
      dialog.addEventListener('cancel', (e) => e.preventDefault()); // the card cannot be skipped
      const done = (v) => { dialog.close(); dialog.remove(); enforce(); resolve(v); };
      const showEntry = (values) => entryStep(dialog, values, (v) => confirmStep(dialog, v, () => showEntry(v), done), onLoadFile);
      showEntry(prefill);
      root.document.body.append(dialog);
      dialog.showModal();
    });
  }

  /* Instructor-code dialog to correct a name or ID. */
  function openChange() {
    const cur = read();
    if (!cur) return;
    injectCss();
    const dialog = el('dialog', { class: 'ece-id-card', 'aria-label': 'Change name or ID' });
    const code = el('input', { type: 'password', 'aria-label': 'Instructor code', autocomplete: 'off' });
    const name = el('input', { 'aria-label': 'Corrected full name', value: cur.name });
    const id = el('input', { 'aria-label': 'Corrected student ID', value: cur.id });
    const err = el('p', { class: 'ece-id-err', role: 'alert' });
    const save = el('button', { type: 'button', class: 'primary' }, 'Change and log it');
    const close = el('button', { type: 'button' }, 'Cancel');
    const row = el('div', { class: 'ece-id-row' });
    row.append(save, close);
    dialog.append(
      el('h2', {}, 'Correct name or ID'),
      el('p', {}, UNLOCK_HASH ? 'Your instructor enters the code. The change is recorded with its time in your files.' : 'Name changes are not enabled. Ask your instructor.'),
      el('label', {}, 'Instructor code'), code, el('label', {}, 'Full name'), name, el('label', {}, 'Student ID'), id, err, row,
    );
    close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    save.onclick = async () => {
      try {
        await change(code.value, { name: name.value, id: id.value });
        enforce();
        dialog.close();
      } catch (e) {
        err.textContent = e.message;
      }
    };
    root.document.body.append(dialog);
    dialog.showModal();
  }

  /* Read-only "Student: Name · ID 🔒" label. */
  function chip() {
    const v = read();
    const node = el('span', { class: 'ece-id-chip', title: 'Locked for this course' }, v ? `Student: ${v.name} · ${v.id} 🔒` : 'Student: not set');
    injectCss();
    return node;
  }

  if (root.document) root.document.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches(LOCKED_INPUTS)) enforce(); }, true);

  return { KEY, get, publicView, lock, adopt, change, ensure, enforce, openChange, chip, sameStudent, validName, validId, norm, isComplete, unlockEnabled: () => !!UNLOCK_HASH };
});
