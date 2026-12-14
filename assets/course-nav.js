(() => {
  'use strict';
  // Theme toggle
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const root = document.documentElement;
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const current =
        root.getAttribute('data-theme') || (systemDark ? 'dark' : 'light');
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('ec-theme', next);
      } catch (e) {}
    });
  }

  // Match the highlighted link and anchor offset to the visible section.
  const header = document.querySelector('.site-header');
  const sections = ['topics', 'labs'].map(id => ({
    section: document.getElementById(id),
    link: header.querySelector('a[href="#' + id + '"]')
  })).filter(entry => entry.section && entry.link);
  function syncNav() {
    const y = header.getBoundingClientRect().bottom + 36;
    sections.forEach(({section, link}) => {
      const box = section.getBoundingClientRect();
      if (box.top <= y && box.bottom > y) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function measureHeader() {
    const h = header.offsetHeight;
    if (!h) return;
    const sticky = h <= innerHeight * 0.24;
    header.classList.toggle('is-tall', !sticky);
    document.documentElement.style.scrollPaddingTop = (sticky ? h + 12 : 12) + 'px';
    syncNav();
  }
  if ('ResizeObserver' in window) new ResizeObserver(measureHeader).observe(header);
  window.addEventListener('scroll', syncNav, {passive:true});
  window.addEventListener('resize', measureHeader);
  window.addEventListener('pageshow', measureHeader);
  measureHeader();
})();

