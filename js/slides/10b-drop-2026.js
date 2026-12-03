// 10b · ALTERNATIVA a la caída del precio, con el estudio nuevo de Epoch AI: «The plunging price of thought» (22-9-2026).
// No mide precio por token sino COSTE REAL POR PREGUNTA para alcanzar un nivel en un benchmark (incluye modelos razonadores).
// Datos: «Figure 2.csv» de github.com/droodman/inference-cost (leído el 3-12-2026): los récords de coste, es decir, cada modelo
// que abarató alcanzar ese nivel. El informe dibuja más trazas (AIME, ajedrez, 75 % en FrontierMath); aquí se eligen tres.
// Los «N× más barato» son primer récord / último récord (cálculo propio; el 725× de GPQA al 75 % lo da también el informe).
(() => {
  const { el, scale, clamp } = SVG;
  const E = Anim.ease;
  const T = iso => 2023 + (Date.parse(iso) - Date.UTC(2023, 0, 1)) / (365.25 * 864e5);

  const SERIES = [
    { c: 'c2', level: 'Ciencia · 25 % en GPQA', lab: [26, -8, 'start'],
      pts: [['2023-11-06', .019652], ['2024-02-15', .00194], ['2024-04-15', .000623], ['2024-07-23', .000209], ['2024-09-24', .000145], ['2024-12-12', .000108], ['2025-01-25', .000089], ['2025-08-05', .000085]] },
    { c: 'c4', level: 'Ciencia · 75 % en GPQA', lab: [26, 62, 'start'],
      pts: [['2025-01-31', .298906], ['2025-03-25', .089116], ['2025-06-05', .012932], ['2025-12-01', .008821], ['2026-02-13', .007102], ['2026-02-25', .0021805], ['2026-06-01', .001213], ['2026-07-09', .000412]] },
    { c: 'c5', level: 'Matemáticas · 25 % en FrontierMath', lab: [26, -34, 'start'],
      pts: [['2025-01-31', .553446], ['2025-04-16', .129372], ['2025-08-07', .098754], ['2026-02-13', .092397], ['2026-02-17', .07904], ['2026-03-17', .074218], ['2026-05-05', .066726], ['2026-06-02', .046288], ['2026-07-09', .001468]] },
  ].map(s => ({ ...s, pts: s.pts.map(([d, v]) => ({ t: T(d), v })) }));
  const times = s => Math.floor(s.pts[0].v / s.pts.at(-1).v).toLocaleString('es-ES') + '×';

  const VW = 1640, VH = 780;
  const M = { l: 150, r: 380, t: 50, b: 70 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const x = scale(2023.7, 2026.6, M.l, M.l + W);
  const yl = scale(Math.log10(.00004), 0, M.t + H, M.t);
  const y = v => yl(Math.log10(v));
  const money = v => v.toLocaleString('es-ES', { maximumFractionDigits: 4 }) + ' $';

  Deck.register({
    id: 'drop-2026',
    steps: SERIES.length + 1,
    html: `
      ${Tpl.head({ n: '10', kicker: 'Caída del precio · alternativa 2026', title: 'El mismo resultado, cada vez más barato', sub: 'Dólares por pregunta del modelo más barato que alcanza cada nivel, escala logarítmica' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Dólares por pregunta del modelo más barato que alcanza cada nivel · Fuente: Epoch AI, «The plunging price of thought» (2026)')}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [1, .1, .01, .001, .0001].forEach((v, i) => {
        el('line', { class: 'gridline draw-x', style: `--i:${i};opacity:.5`, x1: M.l, x2: M.l + W, y1: y(v), y2: y(v) }, grid);
        el('text', { x: M.l - 20, y: y(v) + 6, 'text-anchor': 'end' }, grid).textContent = money(v);
      });
      el('line', { class: 'baseline draw-x', style: '--i:5', x1: M.l, x2: M.l + W, y1: M.t + H, y2: M.t + H }, grid);
      [2024, 2025, 2026].forEach(t => {
        el('line', { class: 'gridline', style: 'opacity:.3', x1: x(t), x2: x(t), y1: M.t, y2: M.t + H }, grid);
        el('text', { x: x(t), y: M.t + H + 48, 'text-anchor': 'middle' }, grid).textContent = t;
      });

      const series = SERIES.map(s => {
        const g = el('g', { style: `--c:var(--${s.c})` }, svg);
        const P = s.pts.map(p => [x(p.t), y(p.v)]);
        const d = 'M' + P.map(p => p.map(v => v.toFixed(1)).join(',')).join('L');
        const glow = el('path', { d, pathLength: 1, style: 'fill:none;stroke:var(--c);stroke-width:14;stroke-linecap:round;stroke-linejoin:round;opacity:.3;filter:blur(10px);stroke-dasharray:1' }, g);
        const ln = el('path', { d, pathLength: 1, style: 'fill:none;stroke:var(--c);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1' }, g);
        // posición de cada punto a lo largo del trazo (0–1), para que aparezca cuando la línea llega a él
        const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const dots = P.map(p => el('circle', { cx: p[0], cy: p[1], r: 8, style: 'fill:color-mix(in srgb, var(--c) 45%, #0b0d14);stroke:var(--c);stroke-width:2.5' }, g));
        const lab = el('g', { transform: `translate(${P.at(-1)[0] + s.lab[0]},${P.at(-1)[1] + s.lab[1]})` }, g);
        el('text', { 'text-anchor': s.lab[2], class: 'label-strong', style: 'font-size:56px;fill:var(--c)' }, lab).innerHTML = `${times(s)} <tspan style="font-size:26px">más barato</tspan>`;
        el('text', { y: 34, 'text-anchor': s.lab[2], style: 'font-size:21px;fill:var(--c);opacity:.85' }, lab).textContent = s.level;
        return { g, glow, ln, dots, lab, at: len.map(v => v / len.at(-1)) };
      });

      const st = Object.fromEntries(SERIES.map((_, i) => ['s' + i, 0]));
      function draw() {
        series.forEach((o, i) => {
          const p = st['s' + i], k = E.inOutCubic(clamp((p - .08) / .8));
          o.g.style.opacity = clamp(p * 8);
          [o.glow, o.ln].forEach(n => { n.style.strokeDashoffset = 1 - k; });
          o.dots.forEach((d, j) => { const f = clamp((k - o.at[j]) * 30 + 1) * clamp(p * 8); d.style.opacity = f; d.setAttribute('r', 8 * (.5 + .5 * f)); });
          o.lab.style.opacity = clamp((p - .8) / .2);
        });
      }
      draw();
      return { tw: Anim.controller('drop-2026', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      SERIES.forEach((_, i) => tw('s' + i, { ['s' + i]: s >= i + 1 ? 1 : 0 }, { duration: 2600, easing: E.linear }));
    },
  });
})();
