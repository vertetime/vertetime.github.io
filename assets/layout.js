/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Day or night layout, which the browser keeps, and support of a page that is opened from a disk. */
(() => {
  const root = document.documentElement, key = 'vertetime-layout';
  let kept = null;
  try { kept = localStorage.getItem(key); } catch { /* The browser refuses storage: the layout lasts for this page only. */ }
  root.dataset.theme = kept === 'night' ? 'night' : 'day';
  addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('layout'), mark = () => button?.setAttribute('aria-pressed', String(root.dataset.theme === 'night'));
    mark();
    if (button) button.onclick = () => {
      root.dataset.theme = root.dataset.theme === 'night' ? 'day' : 'night';
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* As above. */ }
      mark();
      dispatchEvent(new Event('layout'));
    };
    if (location.protocol !== 'file:') return;
    for (const a of document.querySelectorAll('a[href="../"], a[href^="../#"]')) a.setAttribute('href', a.getAttribute('href').replace('../', '../index.html'));
  });
})();
