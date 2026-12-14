// This prompt controls only the homepage UI. The other static pages open independently.
(() => {
  'use strict';
  const salt = 'tNp7a2lFuolB0sTykFWRxA==';
  const verifier = 'rLQnlG5ycp8Tud+/MhRtCO6oHC50k5uhvcD3ic5Bawg=';
  const sessionKey = 'ec-home:' + new URL('.', location.href).pathname + ':' + salt;
  const gate = document.getElementById('home-gate');
  const home = document.getElementById('course-home');
  const form = document.getElementById('access-form');
  const password = document.getElementById('course-password');
  const toggle = document.getElementById('password-toggle');
  const submit = document.getElementById('access-submit');
  const error = document.getElementById('access-error');

  document.getElementById('access-retry').href = location.href;

  function remembered() {
    try { return sessionStorage.getItem(sessionKey) === 'open'; }
    catch { return false; }
  }

  function mask(hidden) {
    password.type = hidden ? 'password' : 'text';
    toggle.textContent = hidden ? 'Show' : 'Hide';
    toggle.setAttribute('aria-label', toggle.textContent + ' password');
  }

  function clearError() {
    error.textContent = '';
    password.removeAttribute('aria-invalid');
  }

  function displayHome(open, moveFocus = false) {
    password.value = '';
    mask(true);
    clearError();
    home.hidden = !open;
    gate.hidden = open;
    if (!moveFocus) return;
    if (open) {
      const target = document.getElementById(location.hash.slice(1));
      const section = target && home.contains(target) ? target.closest('section') : null;
      const heading = target?.matches('.card') && target.querySelector('h3 a') || section?.querySelector('h2') || home;
      if (!heading.matches('a')) heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      if (section) {
        target.scrollIntoView({ behavior: 'instant' });
        return;
      }
    } else {
      password.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function matches(value) {
    const key = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(value), 'PBKDF2', false, ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', iterations: 600000,
      salt: Uint8Array.from(atob(salt), c => c.charCodeAt(0))
    }, key, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits))) === verifier;
  }

  toggle.addEventListener('click', () => mask(password.type !== 'password'));
  password.addEventListener('input', clearError);
  password.addEventListener('invalid', event => {
    event.preventDefault();
    password.setAttribute('aria-invalid', 'true');
    error.textContent = 'Enter the course password.';
    password.focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    clearError();
    submit.disabled = password.readOnly = toggle.disabled = true;
    submit.firstElementChild.textContent = 'Checking…';
    try {
      if (await matches(password.value)) {
        try { sessionStorage.setItem(sessionKey, 'open'); } catch { /* Storage is optional. */ }
        displayHome(true, true);
      } else {
        password.setAttribute('aria-invalid', 'true');
        error.textContent = 'Incorrect password. Check capitalization and try again.';
        password.focus();
        password.select();
      }
    } catch {
      error.textContent = 'Password verification is unavailable. Open this page over HTTPS or localhost in a current browser.';
    } finally {
      submit.disabled = password.readOnly = toggle.disabled = false;
      submit.firstElementChild.textContent = 'Open homepage';
    }
  });

  document.getElementById('lock-home').addEventListener('click', () => {
    try { sessionStorage.removeItem(sessionKey); } catch { /* No saved session. */ }
    displayHome(false, true);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) displayHome(remembered());
  });
  displayHome(remembered());
  document.getElementById('access-recovery').hidden = true;
  form.hidden = false;
})();
