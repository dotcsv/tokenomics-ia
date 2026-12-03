// 11 · Cuántos tokens consumimos: tokens a la semana que pasan por OpenRouter (un intermediario entre aplicaciones y modelos).
// Cifras en billones (10^12). Es la serie pública más larga que hay (búsqueda del 3-12-2026); mide solo SU tráfico, no el del sector.
// Antes de 2024 no hay ningún dato público de nadie. Solidez de cada punto:
//  · ene 2024 (~0,01) y oct 2026 (~194): gráficos de un inversor recogidos por prensa (el de octubre cuadra con los 789,9 billones
//    al mes que publica OpenRouter en openrouter.ai/data/october-2026)
//  · ene 2025 (0,5) y sep 2026 (126): The Decoder, sobre un gráfico de OpenRouter
//  · nov 2025 (5) y may 2026 (25): blog de OpenRouter («from 5 trillion to 25 trillion» en seis meses)
(() => {
  const { el, scale, clamp, line } = SVG;
  const E = Anim.ease;

  const DATA = [
    { t: 2024.04, v: 0.01, label: 'ene 2024' },
    { t: 2025.04, v: 0.5, label: 'ene 2025' },
    { t: 2025.88, v: 5, label: 'nov 2025' },
    { t: 2026.4, v: 25, label: 'may 2026' },
    { t: 2026.7, v: 126, label: 'sep 2026' },
    { t: 2026.82, v: 194, label: 'oct 2026' },
  ];
  // Los paradigmas de la charla, como franjas del eje de tiempo (los años son los de sus diapositivas)
  const ERAS = [
    { name: 'Chat', t0: 2022.9, t1: 2023, c: '#aab3c8' },
    { name: 'Multimodal', t0: 2023, t1: 2024, c: '#00ff00' },
    { name: 'Razonamiento', t0: 2024, t1: 2025, c: '#17d4ff' },
    { name: 'Agentes', t0: 2025, t1: 2027, c: '#ff9900' },
    { name: 'Multiagentes', t0: 2027, t1: 2027.75, c: '#ff7a5c' },
  ];
  const num = v => v.toLocaleString('es-ES', { maximumFractionDigits: 2 });

  const VW = 1640, VH = 780;
  const M = { l: 130, r: 40, t: 70, b: 70 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const T0 = DATA[0].t - .05, T1 = DATA.at(-1).t;
  const x = scale(ERAS[0].t0, ERAS.at(-1).t1, M.l, M.l + W);
  const y = scale(0, 215, M.t + H, M.t);

  Deck.register({
    id: 'usage',
    steps: 3,
    html: `
      ${Tpl.head({ n: '11', kicker: 'Consumo', title: 'Cada paradigma dispara el consumo de tokens', sub: 'Tokens a la semana que pasan por OpenRouter, en billones' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Tokens a la semana en OpenRouter, en billones · Fuentes: OpenRouter, The Decoder')}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const defs = el('defs', {}, svg);
      // La curva y su relleno toman el color del paradigma por el que pasan (degradado horizontal en px del gráfico)
      const gl = el('linearGradient', { id: 'us-line', gradientUnits: 'userSpaceOnUse', x1: M.l, y1: 0, x2: M.l + W, y2: 0 }, defs);
      ERAS.forEach(e => [e.t0 + .12, e.t1 - .12].forEach(t => el('stop', { offset: ((x(Math.max(e.t0, Math.min(e.t1, t))) - M.l) / W * 100).toFixed(2) + '%', style: `stop-color:${e.c}` }, gl)));
      const gf = el('linearGradient', { id: 'us-fade', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0%', style: 'stop-color:#fff;stop-opacity:.42' }, gf);
      el('stop', { offset: '100%', style: 'stop-color:#fff;stop-opacity:0' }, gf);
      el('rect', { x: 0, y: M.t, width: VW, height: H, fill: 'url(#us-fade)' }, el('mask', { id: 'us-mask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: VW, height: VH }, defs));
      ERAS.forEach((e, i) => {
        const g = el('linearGradient', { id: 'us-era' + i, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el('stop', { offset: '0%', style: `stop-color:${e.c};stop-opacity:.2` }, g);
        el('stop', { offset: '55%', style: `stop-color:${e.c};stop-opacity:.05` }, g);
        el('stop', { offset: '100%', style: `stop-color:${e.c};stop-opacity:.015` }, g);
      });
      const clip = el('clipPath', { id: 'us-clip' }, defs);
      const clipRect = el('rect', { x: 0, y: 0, width: 0, height: VH }, clip);

      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [0, 50, 100, 150, 200].forEach((v, i) => {
        el('line', { class: (v ? 'gridline' : 'baseline') + ' draw-x', style: `--i:${i}${v ? ';opacity:.45' : ''}`, x1: M.l, x2: M.l + W, y1: y(v), y2: y(v) }, grid);
        el('text', { x: M.l - 20, y: y(v) + 6, 'text-anchor': 'end' }, grid).textContent = num(v);
      });
      [2023, 2024, 2025, 2026, 2027].forEach(t => {
        el('text', { x: x(t), y: M.t + H + 48, 'text-anchor': 'middle' }, grid).textContent = t;
      });
      // Franjas: una por paradigma, con su nombre arriba; entran una detrás de otra
      ERAS.forEach((e, i) => {
        const g = el('g', { class: 'frag', 'data-in': 0, style: `--d:${700 + i * 220}ms` }, svg);
        const x0 = x(e.t0) + (i ? 3 : 0), w = x(e.t1) - x0 - 3;
        el('rect', { x: x0, y: M.t - 56, width: w, height: H + 56, rx: 12, fill: `url(#us-era${i})` }, g);
        el('rect', { x: x0, y: M.t - 56, width: w, height: 4, rx: 2, style: `fill:${e.c};filter:drop-shadow(0 0 10px ${e.c})` }, g);
        if (i) el('text', { x: x0 + 18, y: M.t - 18, style: `fill:${e.c};font-size:21px;letter-spacing:.12em;text-transform:uppercase` }, g).textContent = e.name;
      });

      const pts = DATA.map(d => [x(d.t), y(d.v)]);
      const curve = el('g', { 'clip-path': 'url(#us-clip)' }, svg);
      el('path', { d: line(pts) + `L${pts.at(-1)[0]},${y(0)}L${pts[0][0]},${y(0)}Z`, fill: 'url(#us-line)', mask: 'url(#us-mask)' }, curve);
      el('path', { d: line(pts), fill: 'none', style: 'stroke:url(#us-line);stroke-width:14;stroke-linejoin:round;stroke-linecap:round;opacity:.45;filter:blur(12px)' }, curve);
      el('path', { d: line(pts), fill: 'none', style: 'stroke:url(#us-line);stroke-width:5;stroke-linejoin:round;stroke-linecap:round' }, curve);

      const marks = DATA.map((d, k) => {
        const g = el('g', { transform: `translate(${x(d.t)},${y(d.v)})` }, svg);
        const last = k === DATA.length - 1, first = d.v < 10;   // (los puntos pegados al eje llevan el rótulo encima)
        const col = ERAS.find(e => d.t < e.t1).c;
        if (last) el('circle', { r: 9, class: 'us-pulse', style: `fill:none;stroke:${col};stroke-width:2` }, g);
        el('circle', { r: last ? 9 : 7, style: `fill:#0b0d14;stroke:${col};stroke-width:4` }, g);
        el('text', { x: last ? 22 : first ? -40 : -14, y: last ? 14 : first ? -46 : -26, 'text-anchor': last || first ? 'start' : 'end', class: 'label-strong', style: `font-size:${last ? 52 : 28}px` }, g).textContent = num(d.v);
        el('text', { x: last ? 22 : first ? -40 : -14, y: last ? 46 : first ? -20 : 4, 'text-anchor': last || first ? 'start' : 'end', style: 'font-size:20px' }, g).textContent = d.label;
        return g;
      });

      // Cifras clave
      const stats = el('g', { class: 'frag', 'data-in': 2, style: '--d:200ms' }, svg);
      el('text', { x: M.l + 60, y: M.t + 150, class: 'label-strong', style: 'font-size:132px;fill:#fff;letter-spacing:-.02em' }, stats).textContent = '×19.000';
      el('text', { x: M.l + 64, y: M.t + 200, style: 'font-size:23px;letter-spacing:.04em' }, stats).textContent = 'más tokens a la semana desde enero de 2024';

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
