/* Who this report belongs to. Change the one word on the last line to switch the whole site.
   number and name show at the top. head is the headline font. main is the team color, play is the "you can touch this" color.
   Add another team by copying a block. */
{
  const BRANDS = {
    robovikes: {
      url: 'https://kl26436.github.io/reefscape-robot/',   // where the QR codes on printed sheets lead
      number: '4206', name: 'Robo Vikes', title: '4206 Robo Vikes: REEFSCAPE robot report',
      line: 'The robot we designed for REEFSCAPE, and why',
      strip: 'A finished example, using the 2025 game. The robot is an off-season practice design. It has not been built.',
      head: '"SF TransRobotics"', style: 'italic', weight: 700, main: '#1846b8', play: '#ffc917', playDark: '#f2b80a',
    },
    plain: {
      url: '',
      number: '', name: 'Robot report', title: 'Robot report',
      line: 'The robot we designed, and why',
      strip: '',
      head: 'Saira', style: 'normal', weight: 800, main: '#1846b8', play: '#ffc917', playDark: '#f2b80a',
    },
  };
  window.setBrand = key => {
    const b = window.BRAND = BRANDS[key], r = document.documentElement, s = r.style;
    r.dataset.brand = key;
    s.setProperty('--brand', b.head + ',Saira,"Arial Narrow",sans-serif'); s.setProperty('--brand-style', b.style); s.setProperty('--brand-weight', b.weight);
    s.setProperty('--blue', b.main); s.setProperty('--play', `light-dark(${b.play},${b.playDark})`);
    const fill = () => {
      document.title = b.title;
      document.querySelectorAll('[data-brand-text]').forEach(e => { e.textContent = b[e.dataset.brandText]; e.hidden = !b[e.dataset.brandText]; });
    };
    document.readyState === 'loading' ? addEventListener('DOMContentLoaded', fill) : fill();
  };
}
setBrand('robovikes');   // 'robovikes' or 'plain'
