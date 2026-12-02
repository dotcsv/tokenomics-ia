// 11 · Cuántos tokens consumimos: tokens procesados al mes por Google.
// Cifras en billones (10^12) tal como las anunció Google.
(() => {
  const { el, scale, clamp, line } = SVG;
  const E = Anim.ease;

  const DATA = [
    { t: 2024 + 4.6 / 12, v: 9.7, label: 'may 2024' },
    { t: 2025 + 4.6 / 12, v: 480, label: 'may 2025' },
    { t: 2025 + 6.7 / 12, v: 980, label: 'jul 2025' },
    { t: 2025 + 9.9 / 12, v: 1300, label: 'oct 2025' },
    { t: 2026 + 4.6 / 12, v: 3200, label: 'may 2026' },
  ];
  const num = v => v.toLocaleString('es-ES', { maximumFractionDigits: 1 });

  const VW = 1640, VH = 600;
  const M = { l: 130, r: 210, t: 40, b: 60 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const T0 = 2024.25, T1 = DATA.at(-1).t;
  const x = scale(T0, 2026.5, M.l, M.l + W);
  const y = scale(0, 3500, M.t + H, M.t);

  Deck.register({
    id: 'usage',
    steps: 3,
    html: `
      ${Tpl.head({ n: '11', kicker: 'Consumo', title: 'Y aun así, cada vez gastamos más', sub: 'Tokens procesados al mes por Google en todos sus productos, en billones' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Fuentes: Google I/O 2025 e I/O 2026, resultados trimestrales de Alphabet (2025) · Inversión: previsiones de Meta, Alphabet, Microsoft y Amazon para 2026 (Yahoo Finance)')}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const defs = el('defs', {}, svg);
      const ga = el('linearGradient', { id: 'us-area', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0%', style: 'stop-color:var(--c2);stop-opacity:.4' }, ga);
      el('stop', { offset: '100%', style: 'stop-color:var(--c2);stop-opacity:0' }, ga);
      const clip = el('clipPath', { id: 'us-clip' }, defs);
      const clipRect = el('rect', { x: 0, y: 0, width: 0, height: VH }, clip);

      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [0, 1000, 2000, 3000].forEach((v, i) => {
        el('line', { class: (v ? 'gridline' : 'baseline') + ' draw-x', style: `--i:${i}`, x1: M.l, x2: M.l + W, y1: y(v), y2: y(v) }, grid);
        el('text', { x: M.l - 20, y: y(v) + 6, 'text-anchor': 'end' }, grid).textContent = num(v);
      });
      [2024.5, 2025, 2025.5, 2026, 2026.5].forEach(t => {
        const lbl = Number.isInteger(t) ? 'ene ' + t : 'jul ' + Math.floor(t);
        el('text', { x: x(t), y: M.t + H + 42, 'text-anchor': 'middle' }, grid).textContent = lbl;
      });

      const pts = DATA.map(d => [x(d.t), y(d.v)]);
      const curve = el('g', { 'clip-path': 'url(#us-clip)' }, svg);
      el('path', { d: line(pts) + `L${pts.at(-1)[0]},${y(0)}L${pts[0][0]},${y(0)}Z`, fill: 'url(#us-area)' }, curve);
      el('path', { d: line(pts), fill: 'none', style: 'stroke:var(--c2);stroke-width:5;stroke-linejoin:round' }, curve);

      const marks = DATA.map((d, k) => {
        const g = el('g', { transform: `translate(${x(d.t)},${y(d.v)})` }, svg);
        el('circle', { r: 8, style: 'fill:#fff;stroke:var(--c2);stroke-width:4' }, g);
        const last = k === DATA.length - 1;
        el('text', { x: last ? 22 : -14, y: last ? 10 : -20, 'text-anchor': last ? 'start' : 'end', class: 'label-strong', style: `font-size:${last ? 40 : 24}px` }, g).textContent = num(d.v);
        el('text', { x: last ? 22 : -14, y: last ? 38 : 4, 'text-anchor': last ? 'start' : 'end', style: 'font-size:16px' }, g).textContent = d.label;
        return g;
      });

      // Cifras clave
      const stats = el('g', { class: 'frag', 'data-in': 2, style: '--d:200ms' }, svg);
      el('text', { x: M.l + 40, y: M.t + 90, class: 'label-strong', style: 'font-size:96px;fill:var(--c2)' }, stats).textContent = '×330';
      el('text', { x: M.l + 40, y: M.t + 130, style: 'font-size:22px' }, stats).textContent = 'más tokens al mes en dos años';
      el('text', { x: M.l + 40, y: M.t + 240, class: 'label-strong', style: 'font-size:64px;fill:var(--c3)' }, stats).textContent = '+700.000 M$';
      el('text', { x: M.l + 40, y: M.t + 278, style: 'font-size:22px' }, stats).textContent = 'de inversión prevista en 2026 por las 4 grandes tecnológicas';

      const st = { draw: 0 };
      function draw() {
        const t = T0 + (T1 - T0 + 0.02) * st.draw;
        clipRect.setAttribute('width', x(t) + 30);
        marks.forEach((g, k) => { g.style.opacity = clamp((t - DATA[k].t) * 40); });
      }
      draw();
      return { tw: Anim.controller('usage', st, draw) };
    },

    go(ctx, s, { instant }) {
      ctx.tw(instant)('draw', { draw: s >= 1 ? 1 : 0 }, { duration: 2600, easing: E.inOutCubic });
    },
  });
})();
