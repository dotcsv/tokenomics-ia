// 09 · Cuánto cuesta un token: entrada frente a salida, GPT-4 en 2023 y modelos actuales.
// Precios en dólares por millón de tokens, leídos en las páginas oficiales el 1-12-2026.
(() => {
  const { el, scale, clamp } = SVG;
  const E = Anim.ease;

  const ROWS = [
    { name: 'GPT-4', note: 'OpenAI · marzo 2023', i: 30, o: 60 },
    { name: 'GPT-5', note: 'OpenAI', i: 1.25, o: 10 },
    { name: 'Claude Sonnet 5', note: 'Anthropic', i: 2, o: 10 },
    { name: 'Gemini 3.1 Pro', note: 'Google · preview', i: 2, o: 12 },
    { name: 'Claude Opus 5.5', note: 'Anthropic', i: 4, o: 20 },
    { name: 'GPT-5.5', note: 'OpenAI', i: 5, o: 30 },
  ];

  const VW = 1640, VH = 600;
  const M = { l: 330, r: 200, t: 70, b: 10 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const x = scale(0, 60, M.l, M.l + W);
  const RH = H / ROWS.length, BH = 22;
  const usd = v => '$' + v.toLocaleString('es-ES', { maximumFractionDigits: 2 });

  Deck.register({
    id: 'price',
    steps: 3,
    html: `
      ${Tpl.head({ n: '09', kicker: 'Precio', title: 'Leer es barato, escribir es caro', sub: 'Dólares por millón de tokens: los que el modelo lee frente a los que escribe' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Fuentes: OpenAI (GPT-4, 2023) y páginas de precios de OpenAI, Anthropic y Google, consultadas el 1 de diciembre de 2026')}`,

    setup(root) {
      const svg = root.querySelector('svg');

      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      [0, 10, 20, 30, 40, 50, 60].forEach(v => {
        el('line', { class: v ? 'gridline' : 'baseline', x1: x(v), x2: x(v), y1: M.t - 10, y2: M.t + H }, grid);
        el('text', { x: x(v), y: M.t - 24, 'text-anchor': 'middle' }, grid).textContent = '$' + v;
      });
      // Leyenda
      const lg = el('g', {}, grid);
      el('rect', { x: 0, y: -14, width: 18, height: 18, rx: 4, style: 'fill:var(--c5)' }, lg);
      el('text', { x: 28, y: 1 }, lg).textContent = 'Entrada · lo que lee';
      el('rect', { x: 300, y: -14, width: 18, height: 18, rx: 4, style: 'fill:var(--c1)' }, lg);
      el('text', { x: 328, y: 1 }, lg).textContent = 'Salida · lo que escribe';
      lg.setAttribute('transform', `translate(${M.l},${M.t - 58})`);

      // Separador entre 2023 y hoy
      const sep = el('g', { class: 'frag', 'data-in': 2 }, svg);
      el('line', { x1: 40, x2: M.l + W, y1: M.t + RH, y2: M.t + RH, style: 'stroke:rgba(255,255,255,.18);stroke-dasharray:4 8' }, sep);
      el('text', { x: 40, y: M.t + RH + 26, style: 'fill:var(--c2);letter-spacing:.14em' }, sep).textContent = 'HOY';

      const rows = ROWS.map((r, k) => {
        const cy = M.t + RH * k + RH / 2 + (k ? 10 : 0);
        const g = el('g', {}, svg);
        el('text', { x: M.l - 28, y: cy - 2, 'text-anchor': 'end', class: 'label-strong', style: 'font-size:25px' }, g).textContent = r.name;
        el('text', { x: M.l - 28, y: cy + 24, 'text-anchor': 'end', style: 'font-size:16px' }, g).textContent = r.note;
        const bi = el('rect', { x: M.l, y: cy - BH - 2, height: BH, rx: 4, style: 'fill:var(--c5)' }, g);
        const bo = el('rect', { x: M.l, y: cy + 2, height: BH, rx: 4, style: 'fill:var(--c1)' }, g);
        const ti = el('text', { y: cy - 6, style: 'fill:var(--c5);font-size:18px' }, g);
        const to = el('text', { y: cy + 19, style: 'fill:var(--c1);font-size:18px' }, g);
        ti.textContent = usd(r.i);
        to.textContent = usd(r.o);
        const ratio = el('text', { x: M.l + W + 120, y: cy + 10, 'text-anchor': 'middle', class: 'label-strong', style: 'font-size:30px' }, g);
        ratio.textContent = '×' + Math.round(r.o / r.i);
        return { r, g, bi, bo, ti, to, ratio };
      });
      const rt = el('text', { x: M.l + W + 120, y: M.t - 24, 'text-anchor': 'middle', class: 'frag', 'data-in': 1 }, svg);
      rt.textContent = 'salida / entrada';

      const st = Object.fromEntries(ROWS.map((_, k) => ['r' + k, 0]));

      function draw() {
        rows.forEach((o, k) => {
          const p = st['r' + k], e = E.outCubic(p);
          o.g.style.opacity = clamp(p * 4);
          const wi = (x(o.r.i) - M.l) * e, wo = (x(o.r.o) - M.l) * e;
          o.bi.setAttribute('width', Math.max(0, wi));
          o.bo.setAttribute('width', Math.max(0, wo));
          o.ti.setAttribute('x', M.l + wi + 10);
          o.to.setAttribute('x', M.l + wo + 10);
          o.ratio.style.opacity = clamp((p - 0.6) / 0.4);
        });
      }
      draw();
      return { tw: Anim.controller('price', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      tw('r0', { r0: s >= 1 ? 1 : 0 }, { duration: 1200, easing: E.linear });
      ROWS.slice(1).forEach((_, j) => {
        const k = j + 1;
        tw('r' + k, { ['r' + k]: s >= 2 ? 1 : 0 }, { duration: 1100, delay: (s >= 2 ? j : ROWS.length - 2 - j) * 140, easing: E.linear });
      });
    },
  });
})();
