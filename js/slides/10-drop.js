// 10 · La caída del precio: de GPT-4 (2023) a un modelo pequeño que lo supera (2025),
// en escala logarítmica, con los ritmos de caída que estiman a16z y Epoch AI.
(() => {
  const { el, scale, clamp, fmt } = SVG;
  const E = Anim.ease;

  const P1 = { t: 2023 + 2.5 / 12, v: 30, name: 'GPT-4', date: 'marzo 2023' };
  const P2 = { t: 2025 + 7.2 / 12, v: 0.05, name: 'GPT-5 nano', date: 'agosto 2025' };
  const YRS = P2.t - P1.t;
  const TRENDS = [
    { rate: 10, label: '10× al año · a16z', c: 'c3' },
    { rate: 40, label: '40× al año · Epoch AI (nivel GPT-4)', c: 'c4' },
  ];

  const VW = 1640, VH = 780;
  const M = { l: 120, r: 360, t: 30, b: 70 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const x = scale(2023, 2026, M.l, M.l + W);
  const yl = scale(-3, 2, M.t + H, M.t);
  const y = v => yl(Math.log10(v));
  const lerpLog = (a, b, k) => Math.pow(10, Math.log10(a) + (Math.log10(b) - Math.log10(a)) * k);
  const money = v => '$' + (v >= 1 ? fmt(v, 0) : fmt(v, v >= 0.1 ? 1 : v >= 0.01 ? 2 : 3));

  Deck.register({
    id: 'drop',
    steps: 4,
    html: `
      ${Tpl.head({ n: '10', kicker: 'Caída del precio', title: 'El token se desploma', sub: 'Dólares por millón de tokens de entrada, escala logarítmica' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('GPT-5 nano supera a GPT-4 en GPQA, preguntas de ciencia de nivel doctorado (71% frente a 39%; conjuntos no idénticos) · Fuentes: OpenAI, a16z «LLMflation» (2024), Epoch AI (2025)', 2)}`,

    setup(root) {
      const svg = root.querySelector('svg');

      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [100, 10, 1, 0.1, 0.01, 0.001].forEach((v, i) => {
        el('line', { class: (v === 0.001 ? 'baseline' : 'gridline') + ' draw-x', style: `--i:${i}`, x1: M.l, x2: M.l + W, y1: y(v), y2: y(v) }, grid);
        el('text', { x: M.l - 20, y: y(v) + 6, 'text-anchor': 'end' }, grid).textContent = money(v);
      });
      [2023, 2024, 2025, 2026].forEach(t => {
        el('text', { x: x(t), y: M.t + H + 48, 'text-anchor': 'middle' }, grid).textContent = t;
      });

      // Ritmos de caída (líneas discontinuas desde GPT-4)
      const trends = TRENDS.map(tr => {
        const g = el('g', {}, svg);
        const ln = el('line', { x1: x(P1.t), y1: y(P1.v), style: `stroke:var(--${tr.c});stroke-width:2.5;stroke-dasharray:8 8` }, g);
        const end = P1.v / Math.pow(tr.rate, YRS);
        const tx = el('text', { x: x(P2.t) + 24, y: y(end) + 6, style: `fill:var(--${tr.c});font-size:20px` }, g);
        tx.textContent = tr.label;
        return { tr, g, ln, tx, end };
      });

      // Caída real: GPT-4 → GPT-5 nano
      const drop = el('line', { x1: x(P1.t), y1: y(P1.v), style: 'stroke:var(--c2);stroke-width:5;stroke-linecap:round' }, svg);

      // below = etiqueta debajo del punto, para no chocar con las líneas de ritmo
      const dot = (p, c, below) => {
        const g = el('g', { transform: `translate(${x(p.t)},${y(p.v)})` }, svg);
        el('circle', { r: 22, style: `fill:var(--${c});opacity:.2` }, g);
        el('circle', { r: 9, style: `fill:#fff;stroke:var(--${c});stroke-width:4` }, g);
        const lx = below ? 0 : 28, ly = below ? 66 : -26, anchor = below ? 'middle' : 'start';
        el('text', { x: lx, y: ly, 'text-anchor': anchor, class: 'label-strong', style: 'font-size:38px' }, g).textContent = money(p.v);
        el('text', { x: lx, y: ly + 32, 'text-anchor': anchor, style: 'font-size:22px' }, g).textContent = `${p.name} · ${p.date}`;
        return g;
      };
      const d1 = dot(P1, 'c1', false);
      const d2 = dot(P2, 'c2', true);

      // Contador
      const stat = el('g', { transform: `translate(${M.l + W * 0.52},${y(10)})` }, svg);
      const statNum = el('text', { class: 'label-strong', style: 'font-size:124px;fill:var(--c2)' }, stat);
      el('text', { y: 50, style: 'font-size:27px' }, stat).textContent = 'más barato en dos años y medio';

      const st = { p1: 0, drop: 0, trend: 0 };

      function draw() {
        d1.style.opacity = st.p1;
        const k = st.drop;
        const cv = lerpLog(P1.v, P2.v, E.inOutCubic(k));
        const ct = P1.t + (P2.t - P1.t) * k;
        drop.setAttribute('x2', x(ct));
        drop.setAttribute('y2', y(cv));
        drop.style.opacity = k > 0.001 ? 1 : 0;
        d2.style.opacity = clamp((k - 0.9) / 0.1);
        stat.style.opacity = clamp(k * 3);
        statNum.textContent = Math.round(P1.v / cv) + '×';

        trends.forEach(o => {
          const end = lerpLog(P1.v, o.end, st.trend);
          o.ln.setAttribute('x2', x(P1.t + YRS * st.trend));
          o.ln.setAttribute('y2', y(end));
          o.g.style.opacity = st.trend > 0.001 ? 1 : 0;
          o.tx.style.opacity = clamp((st.trend - 0.8) / 0.2);
        });
      }
      draw();
      return { tw: Anim.controller('drop', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      tw('p1', { p1: s >= 1 ? 1 : 0 }, { duration: 700 });
      tw('drop', { drop: s >= 2 ? 1 : 0 }, { duration: 2200, easing: E.linear });
      tw('trend', { trend: s >= 3 ? 1 : 0 }, { duration: 1600, easing: E.inOutCubic });
    },
  });
})();
