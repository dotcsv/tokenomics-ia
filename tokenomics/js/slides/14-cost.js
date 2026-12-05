// 14 · De dónde sale el coste: coste anual de un centro de datos de IA de 1 GW (Epoch AI),
// con foco en lo poco que pesa la electricidad.
(() => {
  const { el, clamp } = SVG;
  const E = Anim.ease;

  // Millones de dólares al año (Epoch AI, mayo 2026)
  const DATA = [
    { name: 'Servidores', usd: 5021, c: 'c1', desc: 'Sobre todo GPUs, amortizadas en 5 años' },
    { name: 'Edificio', usd: 1387, c: 'c5', desc: 'Construcción e instalaciones' },
    { name: 'Redes', usd: 1167, c: 'c2', desc: 'Conexiones entre chips y servidores' },
    { name: 'Energía', usd: 594, c: 'c3', desc: 'Electricidad', hi: true },
    { name: 'Otros', usd: 342, c: 'c4', desc: 'Resto de costes' },
  ];
  const TOTAL = DATA.reduce((a, d) => a + d.usd, 0);
  let acc = 0;
  DATA.forEach(d => { d.v = Math.round((d.usd / TOTAL) * 100); d.a0 = acc / TOTAL; acc += d.usd; d.a1 = acc / TOTAL; });
  const HI = DATA.find(d => d.hi);
  const SWEEP_MS = 2000;

  const VW = 860, VH = 760, CX = VW / 2, CY = VH / 2, R1 = 320, R0 = 218, PAD = 0.008;
  const MID = (R0 + R1) / 2, TAU = Math.PI * 2, START = -Math.PI / 2;
  const pol = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  function arc(r0, r1, a0, a1) {
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = pol(r1, a0), [x1, y1] = pol(r1, a1), [x2, y2] = pol(r0, a1), [x3, y3] = pol(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  }

  Deck.register({
    id: 'cost',
    steps: 3,
    html: `
      ${Tpl.head({ n: '14', kicker: 'De dónde sale el coste', title: 'Lo caro son los chips', sub: 'Coste anual de un centro de datos de IA de 1 GW' })}
      <div class="split">
        <svg class="chart" viewBox="0 0 ${VW} ${VH}"></svg>
        <div class="legend">
          ${DATA.map(d => `
            <div class="row frag ${d.hi ? 'insider' : ''}" data-in="1" style="--c:var(--${d.c});--d:${Math.round(150 + d.a0 * SWEEP_MS * 0.8)}ms">
              <span class="sw"></span>
              <div><b>${d.name}</b><small>${d.desc}</small></div>
              <span class="pct">${d.v}%</span>
            </div>`).join('')}
        </div>
      </div>
      ${Tpl.foot('Fuente: Epoch AI, «AI datacenter cost breakdown» (2026), servidores GB200 · Energía por pregunta: Google (2025), mediana de Gemini Apps', 0)}`,

    setup(root) {
      const svg = root.querySelector('svg');
      const rig = el('g', {}, svg);
      const C = TAU * MID;
      const track = el('circle', { cx: CX, cy: CY, r: MID, fill: 'none', transform: `rotate(-90 ${CX} ${CY})`,
        style: `stroke:rgba(255,255,255,.05);stroke-width:${R1 - R0};stroke-dasharray:${C};stroke-dashoffset:${C}` }, rig);
      const segs = DATA.map(d => el('path', { style: `fill:var(--${d.c})` }, rig));

      const cA = el('g', { class: 'frag', 'data-in': 1, 'data-out': 2, style: '--d:900ms' }, svg);
      el('text', { x: CX, y: CY + 10, 'text-anchor': 'middle', class: 'label-strong', style: 'font-size:84px' }, cA).textContent = '8.500 M$';
      el('text', { x: CX, y: CY + 56, 'text-anchor': 'middle', style: 'font-size:24px' }, cA).textContent = 'al año';

      const cB = el('g', { class: 'frag', 'data-in': 2, style: '--d:200ms' }, svg);
      el('text', { x: CX, y: CY - 10, 'text-anchor': 'middle', class: 'label-strong', style: 'font-size:120px;fill:var(--c3)' }, cB).textContent = HI.v + '%';
      el('text', { x: CX, y: CY + 36, 'text-anchor': 'middle', style: 'font-size:24px' }, cB).textContent = 'es electricidad';
      el('text', { x: CX, y: CY + 96, 'text-anchor': 'middle', style: 'font-size:19px' }, cB).textContent = 'Una pregunta a Gemini: 0,24 Wh';
      el('text', { x: CX, y: CY + 124, 'text-anchor': 'middle', style: 'font-size:19px' }, cB).textContent = '≈ un LED de 10 W durante 1,5 min';

      const st = { ring: 0, sweep: 0, rot: -30, scl: 0.94, pop: 0 };
      function draw() {
        track.style.strokeDashoffset = C * (1 - st.ring);
        rig.setAttribute('transform', `translate(${CX} ${CY}) rotate(${st.rot}) scale(${st.scl}) translate(${-CX} ${-CY})`);
        const end = st.sweep;
        DATA.forEach((d, i) => {
          const a1 = Math.min(d.a1, end);
          if (a1 - d.a0 <= (PAD * 2) / TAU) { segs[i].setAttribute('d', ''); return; }
          const grow = E.outCubic(clamp((end - d.a0) / 0.09));
          const half = ((R1 - R0) / 2) * grow;
          const shrink = d.hi ? 0 : st.pop * 22;
          const off = d.hi ? st.pop * 26 : 0;
          const mid = START + ((d.a0 + d.a1) / 2) * TAU;
          segs[i].setAttribute('d', arc(MID - half + shrink * 0.4, MID + half - shrink + (d.hi ? st.pop * 12 : 0), START + d.a0 * TAU + PAD, START + a1 * TAU - PAD));
          segs[i].setAttribute('transform', `translate(${Math.cos(mid) * off},${Math.sin(mid) * off})`);
          segs[i].style.opacity = d.hi ? 1 : 1 - st.pop * 0.72;
        });
      }
      draw();
      return { tw: Anim.controller('cost', st, draw) };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      const on = s >= 1;
      tw('ring', { ring: s >= 0 ? 1 : 0 }, { duration: 1400, delay: 300, easing: E.inOutCubic });
      // Al retroceder, cada movimiento se recorre al revés: misma duración y la curva invertida
      const inQuint = t => 1 - E.outQuint(1 - t);
      tw('sweep', { sweep: on ? 1 : 0 }, { duration: SWEEP_MS, easing: E.inOutCubic });
      tw('rot', { rot: on ? 0 : -30 }, { duration: SWEEP_MS, easing: on ? E.outQuint : inQuint });
      tw('scl', { scl: on ? 1 : 0.94 }, { duration: SWEEP_MS, easing: on ? E.outQuint : inQuint });
      tw('pop', { pop: s >= 2 ? 1 : 0 }, { duration: 900, easing: s >= 2 ? E.outQuint : inQuint });
    },
  });
})();
