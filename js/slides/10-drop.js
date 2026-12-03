// 10 · La caída del precio: cuánto cuesta alcanzar un mismo nivel de capacidad a lo largo del tiempo.
// Redibujo de la gráfica de Epoch AI «LLM inference prices have fallen rapidly but unequally across tasks» (12-3-2025),
// con los puntos de su CSV (epoch.ai/data/charts/llm-inference-price-trends/lowest_price_models_data.csv, leído el 3-12-2026).
// · Precio: media ponderada 3:1 de entrada y salida, en $ por millón de tokens.
// · Cada punto es el modelo más barato hasta esa fecha que iguala o supera el nivel de referencia en el benchmark.
// · fit: valor de la recta de regresión (log-lineal) de Epoch en el primer y el último punto; el ritmo es el que publica Epoch.
(() => {
  const { el, scale, clamp } = SVG;
  const E = Anim.ease;
  const T = iso => 2023 + (Date.parse(iso) - Date.UTC(2023, 0, 1)) / (365.25 * 864e5);

  const SERIES = [
    { c: 'c2', rate: '9×', level: 'nivel GPT-3.5', fit: [2.588, 0.0756], lab: [-4, 104, 'start'],
      pts: [['2023-03-06', 2], ['2023-11-06', .75], ['2024-03-04', .5], ['2024-05-10', .13], ['2024-07-23', .1], ['2024-10-03', .07]] },
    { c: 'c4', rate: '40×', level: 'nivel GPT-4', fit: [53.03, 0.0755], lab: [56, -14, 'start'],
      pts: [['2023-03-14', 37.5], ['2023-11-06', 15], ['2024-02-26', 6], ['2024-03-04', .5], ['2024-05-10', .13], ['2024-12-13', .1225]] },
    { c: 'c5', rate: '900×', level: 'nivel GPT-4o', fit: [11.09, 0.212], lab: [44, -22, 'start'],
      pts: [['2024-05-13', 7.5], ['2024-06-20', 6], ['2024-09-24', 2.19], ['2024-12-13', .1225]] },
  ].map(s => ({ ...s, pts: s.pts.map(([d, v]) => ({ t: T(d), v })) }));

  const VW = 1640, VH = 780;
  const M = { l: 130, r: 60, t: 50, b: 70 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const x = scale(2022.75, 2025.3, M.l, M.l + W);
  const yl = scale(Math.log10(.03), 2, M.t + H, M.t);
  const y = v => yl(Math.log10(v));
  const money = v => v.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' $';

  Deck.register({
    id: 'drop',
    steps: SERIES.length + 1,
    html: `
      ${Tpl.head({ n: '10', kicker: 'Caída del precio', title: 'La misma capacidad, cada vez más barata', sub: 'Dólares por millón de tokens del modelo más barato que alcanza cada nivel, escala logarítmica' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Dólares por millón de tokens del modelo más barato que alcanza cada nivel · Fuente: Epoch AI (2025), con datos de Artificial Analysis')}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [100, 10, 1, .1].forEach((v, i) => {
        el('line', { class: 'gridline draw-x', style: `--i:${i};opacity:.5`, x1: M.l, x2: M.l + W, y1: y(v), y2: y(v) }, grid);
        el('text', { x: M.l - 20, y: y(v) + 6, 'text-anchor': 'end' }, grid).textContent = money(v);
      });
      el('line', { class: 'baseline draw-x', style: '--i:4', x1: M.l, x2: M.l + W, y1: M.t + H, y2: M.t + H }, grid);
      [2023, 2024, 2025].forEach(t => {
        el('line', { class: 'gridline', style: 'opacity:.3', x1: x(t), x2: x(t), y1: M.t, y2: M.t + H }, grid);
        el('text', { x: x(t), y: M.t + H + 48, 'text-anchor': 'middle' }, grid).textContent = t;
      });

      const series = SERIES.map(s => {
        const g = el('g', { style: `--c:var(--${s.c})` }, svg);
        const a = [x(s.pts[0].t), y(s.fit[0])], b = [x(s.pts.at(-1).t), y(s.fit[1])];
        const glow = el('line', { x1: a[0], y1: a[1], style: 'stroke:var(--c);stroke-width:14;stroke-linecap:round;opacity:.35;filter:blur(10px)' }, g);
        const ln = el('line', { x1: a[0], y1: a[1], style: 'stroke:var(--c);stroke-width:5;stroke-linecap:round' }, g);
        const dots = s.pts.map(p => el('circle', { cx: x(p.t), cy: y(p.v), r: 9, style: 'fill:color-mix(in srgb, var(--c) 45%, #0b0d14);stroke:var(--c);stroke-width:2.5' }, g));
        const lab = el('g', { transform: `translate(${a[0] + s.lab[0]},${a[1] + s.lab[1]})` }, g);
        el('text', { 'text-anchor': s.lab[2], class: 'label-strong', style: 'font-size:58px;fill:var(--c)' }, lab).innerHTML = `${s.rate} <tspan style="font-size:30px">al año</tspan>`;
        el('text', { y: 36, 'text-anchor': s.lab[2], style: 'font-size:22px;fill:var(--c);opacity:.85' }, lab).textContent = s.level;
        return { s, g, a, b, glow, ln, dots, lab };
      });

      const st = Object.fromEntries(SERIES.map((_, i) => ['s' + i, 0]));
      function draw() {
        series.forEach((o, i) => {
          const p = st['s' + i], k = E.inOutCubic(clamp((p - .1) / .8));
          const bx = o.a[0] + (o.b[0] - o.a[0]) * k, by = o.a[1] + (o.b[1] - o.a[1]) * k;
          o.g.style.opacity = clamp(p * 8);
          [o.glow, o.ln].forEach(n => { n.setAttribute('x2', bx); n.setAttribute('y2', by); });
          // cada punto aparece cuando la recta llega a su fecha
          o.dots.forEach((d, j) => {
            const f = clamp((bx - (+d.getAttribute('cx')) + 30) / 40) * clamp(p * 8);
            d.style.opacity = f; d.setAttribute('r', 9 * (.5 + .5 * f));
          });
          o.lab.style.opacity = clamp((p - .55) / .35);
        });
      }
      draw();
      return { tw: Anim.controller('drop', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      SERIES.forEach((_, i) => tw('s' + i, { ['s' + i]: s >= i + 1 ? 1 : 0 }, { duration: 2200, easing: E.linear }));
    },
  });
})();
