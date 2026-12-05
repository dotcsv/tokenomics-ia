// 09c · Bucle agéntico: un agente da muchas vueltas a «lee el contexto → razona → actúa → observa», y en cada vuelta
// relee TODO lo anterior (lo que pensó, lo que hizo y lo que vio). Por eso los tokens leídos crecen vuelta a vuelta.
// Todo es ILUSTRATIVO: los pasos y sus tamaños son inventados; las sumas sí salen de esos tamaños (ver LOOPS).
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;

  const ASK = 'Ordena los 300 archivos de mi escritorio en carpetas';
  const BASE = 2400;   // instrucciones, herramientas y petición: lo que ya hay que leer en la primera vuelta
  // [lo que razona, tokens] · [la acción, tokens] · [lo que observa, tokens que se añaden al contexto]
  const STEPS = [
    ['Primero necesito ver qué hay en el escritorio', 180, 'captura_de_pantalla()', 40, 'imagen del escritorio', 1500],
    ['Hay cientos de archivos sueltos: listo sus nombres', 260, "ejecutar('ls ~/Desktop')", 55, '312 nombres de archivo', 2600],
    ['Agrupo por tipo: capturas, fotos, vídeos, código…', 420, "crear_carpeta('Capturas')", 50, 'carpeta creada', 60],
    ['Muevo primero las capturas, que son las más numerosas', 310, "mover('Screenshot*.png', 'Capturas/')", 70, '86 archivos movidos', 900],
    ['Compruebo que no queda ninguna captura suelta', 240, 'captura_de_pantalla()', 40, 'imagen del escritorio', 1500],
    ['Ahora las fotos: jpg y heic', 220, "mover('*.jpg', 'Fotos/')", 60, '74 archivos movidos', 800],
    ['Dos archivos se llaman igual: renombro uno', 380, "renombrar('notas.txt', 'notas-2.txt')", 65, 'archivo renombrado', 60],
    ['Los vídeos, a su propia carpeta', 200, "mover('*.mp4', 'Vídeos/')", 60, '31 archivos movidos', 400],
    ['Quedan proyectos de código: abro uno para clasificarlo', 350, "leer('todo-app/README.md')", 55, 'contenido del archivo', 2100],
    ['Reviso el resultado antes de seguir', 290, 'captura_de_pantalla()', 40, 'imagen del escritorio', 1500],
  ];
  const N = 20;
  const LOOPS = [];
  { let ctxTok = BASE;
    for (let k = 0; k < N; k++) {
      const [think, tt, act, ta, obs, to] = STEPS[k % STEPS.length];
      LOOPS.push({ think, tt, act, ta, obs, to, read: ctxTok, write: tt + ta });
      ctxTok += tt + ta + to;
    } }
  window.AgentLoop = { LOOPS, N };   // la diapositiva de la caché (09d) usa las mismas vueltas
  const READ = LOOPS.reduce((a, l) => a + l.read, 0), WRITE = LOOPS.reduce((a, l) => a + l.write, 0);
  const num = v => Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' });

  // Bucle: cuatro paradas en un círculo
  const CX = 300, CY = 290, R = 205;
  const NODES = [
    { key: 'lee', label: 'Lee', sub: 'todo lo anterior', c: 'c5', a: -90 },
    { key: 'razona', label: 'Razona', sub: 'decide el paso', c: 'c1', a: 0 },
    { key: 'actua', label: 'Actúa', sub: 'clic, teclado, comando', c: 'c3', a: 90 },
    { key: 'observa', label: 'Observa', sub: 'captura, resultado', c: 'c2', a: 180 },
  ];
  const TAIL = 70;   // grados de estela detrás del punto
  const pos = a => [CX + R * Math.cos(a * Math.PI / 180), CY + R * Math.sin(a * Math.PI / 180)];
  const nodesSvg = NODES.map(n => {
    const [x, y] = pos(n.a);
    return `<g class="ag-node" style="--c:var(--${n.c})" transform="translate(${x},${y})">
      <rect x="-118" y="-42" width="236" height="84" rx="20"/>
      <text class="l" y="-2">${n.label}</text><text class="s" y="24">${n.sub}</text></g>`;
  }).join('');

  const ROW_H = 46, LOG_H = ROW_H * 7;
  const row = (c, tag, text, tok, cls = '') => `<div class="ag-r ${cls}" style="--c:var(--${c})"><b>${tag}</b><span>${text}</span><i>${tok}</i></div>`;
  const logHtml = LOOPS.map((l, k) =>
    row('c5', 'Lee', `Vuelta ${k + 1} · relee todo lo anterior`, num(l.read), 'read')
    + row('c1', 'Razona', l.think, '+' + num(l.tt))
    + row('c3', 'Actúa', l.act, '+' + num(l.ta), 'code')
    + row('c2', 'Observa', l.obs, '+' + num(l.to))).join('');

  const COL_H = 150, MAXC = Math.max(...LOOPS.map(l => l.read + l.write));
  const colsHtml = LOOPS.map(l => `<div class="ag-col"><i class="w" style="height:${Math.max(4, l.write / MAXC * COL_H).toFixed(1)}px"></i><i class="r" style="height:${(l.read / MAXC * COL_H).toFixed(1)}px"></i></div>`).join('');
  const BAR_W = 430;

  Deck.register({
    id: 'agent-loop',
    steps: 5,
    html: `
      ${Tpl.head({ n: '09', kicker: 'Bucle agéntico', title: 'Un agente da muchas vueltas' })}
      <div class="ag">
        <div class="ag-user frag" data-in="0" style="--d:300ms"><div class="bubble">${ASK}</div></div>
        <svg class="ag-loop frag" data-in="0" style="--d:600ms" viewBox="0 0 600 580">
          <circle class="ag-track" cx="${CX}" cy="${CY}" r="${R}"/>
          ${[-45, 45, 135, 225].map(a => { const [x, y] = pos(a); return `<path class="ag-arrow" d="M-7,-9 L6,0 L-7,9" transform="translate(${x},${y}) rotate(${a + 90})"/>`; }).join('')}
          <circle class="ag-comet" cx="${CX}" cy="${CY}" r="${R}" pathLength="360" stroke-dasharray="${TAIL} ${360 - TAIL}"/>
          <circle class="ag-dot" r="9"/>
          ${nodesSvg}
          <text class="ag-k1" x="${CX}" y="${CY - 52}">vuelta</text>
          <text class="ag-k2" x="${CX}" y="${CY + 34}">–</text>
          <text class="ag-k1" x="${CX}" y="${CY + 74}">de ${N}</text>
        </svg>
        <div class="ag-card ag-log"><div class="ag-view"><div class="ag-scroll">${logHtml}</div></div></div>
        <div class="ag-sum frag" data-in="4" style="--d:500ms">
          <div class="th-bar" style="--c:var(--c5);--w:${BAR_W}px"><span>Lee</span><i></i><b>${num(READ)} tokens</b></div>
          <div class="th-bar" style="--c:var(--c1);--w:${Math.max(5, Math.round(BAR_W * WRITE / READ))}px"><span>Escribe</span><i></i><b>${num(WRITE)} tokens</b></div>
          <p>En cada vuelta relee todo lo anterior: el ${Math.round(READ / (READ + WRITE) * 100)} % son tokens de entrada</p>
        </div>
        <div class="ag-card ag-chart frag" data-in="1">
          <div class="ag-total"><b>0</b><span>tokens en total</span></div>
          <div class="ag-legend"><span style="--c:var(--c5)">Lee: el contexto, otra vez</span><span style="--c:var(--c1)">Escribe: razona y actúa</span></div>
          <div class="ag-cols">${colsHtml}</div>
          <div class="ag-axis"><span>vuelta 1</span><span>vuelta ${N}</span></div>
        </div>
      </div>`,

    setup(root) {
      const rows = [...root.querySelectorAll('.ag-r')], scroll = root.querySelector('.ag-scroll'), view = root.querySelector('.ag-view');
      const cols = [...root.querySelectorAll('.ag-col')], nodes = [...root.querySelectorAll('.ag-node')];
      const dot = root.querySelector('.ag-dot'), comet = root.querySelector('.ag-comet'), k2 = root.querySelector('.ag-k2'), total = root.querySelector('.ag-total b');
      const st = { p: 0 };
      const ctx = { root, st, count: 0 };
      function draw() {
        const p = clamp(st.p, 0, N);
        // Registro: cuatro líneas por vuelta, una en cada parada del bucle
        const count = Math.min(rows.length, Math.ceil(p * 4 - 1e-6));
        if (count !== ctx.count) {
          if (ctx.snd && count > ctx.count && root.classList.contains('active')) Sfx.tick(Sfx.note(count % 4), .03);
          for (let i = Math.min(count, ctx.count); i < Math.max(count, ctx.count); i++) rows[i].classList.toggle('in', i < count);
          ctx.count = count;
          const off = Math.max(0, count * ROW_H - LOG_H);
          scroll.style.transform = `translateY(${-off}px)`;
          // El desvanecido de arriba solo aparece cuando ya hay líneas que se han ido por arriba
          view.style.setProperty('--fade', Math.min(56, off) + 'px');
        }
        // Bucle: el punto recorre el círculo una vez por vuelta y enciende la parada por la que pasa
        const [x, y] = pos(p * 360 - 90);
        dot.setAttribute('cx', x); dot.setAttribute('cy', y);
        const running = p > 0 && p < N, at = Math.floor(((p - 1e-6) % 1) * 4);
        dot.style.opacity = comet.style.opacity = running ? 1 : 0;
        // (la estela no asoma por detrás de la salida en la primera vuelta)
        const tail = Math.min(TAIL, p * 360);
        comet.setAttribute('stroke-dasharray', `${tail} ${360 - tail}`);
        comet.setAttribute('stroke-dashoffset', -((((p * 360 - 90 - tail) % 360) + 360) % 360));
        const curCol = running ? Math.min(N - 1, Math.floor(p - 1e-6)) : -1;
        nodes.forEach((n, i) => n.classList.toggle('on', running && i === at));
        k2.textContent = p > 0 ? Math.min(N, Math.ceil(p - 1e-6)) : '–';
        // Columnas y total: cada vuelta suma lo que lee (todo el contexto) y lo que escribe
        let sum = 0;
        cols.forEach((c, j) => {
          const f = clamp(p - j);
          c.style.transform = `scaleY(${clamp(f * 2)})`;
          c.classList.toggle('cur', j === curCol);
          sum += (LOOPS[j].read + LOOPS[j].write) * f;
        });
        total.textContent = num(sum);
      }
      ctx.draw = draw;
      draw();
      ctx.tw = Anim.controller('agent-loop', st, draw);
      return ctx;
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant), { root } = ctx;
      ctx.snd = !instant;
      if (!instant) Sfx.cancel();
      root.classList.toggle('ag-done', s >= 4);
      // Pasos 1 y 2: una vuelta cada uno, despacio, para leerlas (con pausa entre ambas). Paso 3: las otras dieciocho, cada vez más deprisa.
      const target = s >= 3 ? N : Math.max(0, s);
      const big = Math.abs(target - ctx.st.p) > 1.5;
      tw('p', { p: target }, { duration: big ? 14000 : 7000, delay: dir > 0 && s === 1 ? 900 : 0, easing: big ? E.inOutSine : E.linear });
    },
  });
})();
