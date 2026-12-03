// 13 · Modelos que piensan y agentes: tokens por tarea en relación con un chat.
(() => {
  const { el, scale, clamp } = SVG;
  const E = Anim.ease;

  const ROWS = [
    { name: 'Chat', note: 'pregunta y respuesta', v: 1, label: '1×', c: 'c5', step: 1 },
    { name: 'Modelo de razonamiento', note: 'piensa antes de responder', v: 8, label: '≈8×', c: 'c1', step: 2 },
    { name: 'Agente', note: 'busca, lee y actúa por su cuenta', v: 4, label: '≈4×', c: 'c2', step: 3 },
    { name: 'Sistema de varios agentes', note: 'varios agentes en paralelo', v: 15, label: '≈15×', c: 'c4', step: 3 },
  ];

  const VW = 1640, VH = 760;
  const M = { l: 580, r: 220, t: 30, b: 20 };
  const W = VW - M.l - M.r, H = VH - M.t - M.b;
  const x = scale(0, 16, M.l, M.l + W);
  const RH = H / ROWS.length, BH = 78;

  Deck.register({
    id: 'reasoning',
    steps: 4,
    html: `
      ${Tpl.head({ n: '13', kicker: 'Razonamiento y agentes', title: 'Cada tarea gasta más tokens', sub: 'Tokens por tarea, tomando un chat como referencia' })}
      <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
      ${Tpl.foot('Razonamiento: tokens de salida frente a modelos sin razonamiento (Epoch AI, 2025) · Agentes: tokens totales frente a un chat (Anthropic, 2025) · Bases distintas: órdenes de magnitud, no una comparación exacta', 2)}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const grid = el('g', { class: 'frag', 'data-in': 0, style: '--d:400ms' }, svg);
      el('line', { class: 'baseline', x1: M.l, x2: M.l, y1: M.t - 10, y2: M.t + H }, grid);

      const rows = ROWS.map((r, k) => {
        const cy = M.t + RH * k + RH / 2;
        const g = el('g', {}, svg);
        el('text', { x: M.l - 30, y: cy - 4, 'text-anchor': 'end', class: 'label-strong', style: 'font-size:38px' }, g).textContent = r.name;
        el('text', { x: M.l - 30, y: cy + 32, 'text-anchor': 'end', style: 'font-size:23px' }, g).textContent = r.note;
        const bar = el('rect', { x: M.l, y: cy - BH / 2, height: BH, rx: 8, style: `fill:var(--${r.c});fill-opacity:.85` }, g);
        const val = el('text', { y: cy + 19, class: 'label-strong', style: `font-size:54px;fill:var(--${r.c})` }, g);
        val.textContent = r.label;
        return { r, g, bar, val };
      });

      const st = Object.fromEntries(ROWS.map((_, k) => ['r' + k, 0]));
      function draw() {
        rows.forEach((o, k) => {
          const p = st['r' + k], w = (x(o.r.v) - M.l) * E.outCubic(p);
          o.g.style.opacity = clamp(p * 4);
          o.bar.setAttribute('width', Math.max(0, w));
          o.val.setAttribute('x', M.l + w + 20);
        });
      }
      draw();
      return { tw: Anim.controller('reasoning', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      ROWS.forEach((r, k) => {
        const on = s >= r.step;
        tw('r' + k, { ['r' + k]: on ? 1 : 0 }, { duration: 1300, delay: on && k === 3 ? 300 : 0, easing: E.linear });
      });
    },
  });
})();
