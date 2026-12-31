/* Printed sheets and the QR codes on them. SHEET.print([html, ...]) prints one page per entry.
   QR codes lead back to this site: the address it is open at, or the one in brand.js when that would not work on a phone. */
window.SHEET = (() => {
  'use strict';
  const home = () => /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[)/.test(location.hostname) && !/claude/.test(location.hostname) ? location.origin + location.pathname : window.BRAND && window.BRAND.url;
  function qr(hash) {
    const base = home(); if (!base) return ''; const q = window.qrcode(0, 'M'); q.addData(base + '#' + hash); q.make(); const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1; }
    return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR code for ${base}#${hash}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  function print(pages, cls = '') { const j = document.getElementById('job'); j.className = cls; j.innerHTML = pages.map(p => `<section>${p}</section>`).join(''); document.documentElement.classList.add('printing'); try { window.print(); } catch (e) {} }
  addEventListener('afterprint', () => { document.documentElement.classList.remove('printing'); document.getElementById('job').innerHTML = ''; });
  return { qr, print, home };
})();
