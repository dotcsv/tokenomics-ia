// 09d · Caché y compactación en el bucle agéntico. En cada vuelta, lo que ya se leyó antes sale de la caché (barato) y
// solo lo añadido desde la vuelta anterior se procesa a precio completo y se guarda: la caché crece vuelta a vuelta.
// Cuando el contexto pasa de un umbral, el agente compacta: resume el historial y sigue con el resumen. El contexto
// encoge, pero la caché de todo lo resumido se pierde (solo se conserva el principio, que no ha cambiado).
// Usa las mismas vueltas que 09c-agent-loop.js. Los dólares salen de los precios de Claude Opus 5.5 (página oficial de
// Anthropic, leída el 3-12-2026), por millón de tokens: entrada 4 $, lectura de caché 0,20 $ (5 %), escritura en caché
// de 5 minutos 5 $ (125 %), salida 20 $. De la salida solo se cuenta la de los resúmenes de la compactación; lo que el
// agente escribe al razonar y actuar se paga aparte y es igual en los tres casos.
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;
  const { LOOPS, N } = AgentLoop;
  const P_IN = 4, P_READ = 0.2, P_WRITE = 5, P_OUT = 20;   // $ por millón de tokens
  const LIMIT = 10000, SUMMARY = 900;                       // umbral de compactación y tamaño del resumen
  const BASE = LOOPS[0].read;                               // instrucciones, herramientas y petición: no cambian nunca
  const num = v => Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' });
  const usd = v => v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
  const added = k => LOOPS[k].tt + LOOPS[k].ta + LOOPS[k].to;   // lo que cada vuelta añade al contexto

  // Simulación de las N vueltas, con o sin compactación: qué lee cada una, cuánto de caché y cuánto nuevo
  const run = compact => {
    const items = []; let ctx = BASE, prefix = 0, extra = 0;
    for (let k = 0; k < N; k++) {
      if (compact && ctx > LIMIT) {
        // La propia compactación es una llamada más: lee el historial (casi todo de caché) y escribe el resumen
        extra += ((ctx - prefix) * P_WRITE + prefix * P_READ + SUMMARY * P_OUT) / 1e6;
        items.push({ compact: true, from: ctx });
        ctx = BASE + SUMMARY; prefix = BASE;
      }
      items.push({ k, total: ctx, cached: prefix, fresh: ctx - prefix });
      prefix = ctx; ctx += added(k);
    }
    const laps = items.filter(i => !i.compact);
    const sum = f => laps.reduce((a, l) => a + f(l), 0);
    return { items, read: sum(l => l.total), cost: (sum(l => l.fresh) * P_WRITE + sum(l => l.cached) * P_READ) / 1e6 + extra, n: items.length - laps.length };
  };
  const plain = run(false), comp = run(true);
  const costNo = plain.read * P_IN / 1e6;

  // Se dibujan las siete primeras vueltas, una por clic. La vuelta en la que el contexto se pasa del límite tiene dos
  // clics: primero crece como las demás (y sobrepasa la línea), y después se compacta en el sitio.
  const SHOW = 7;
  const ROWS = [];
  comp.items.slice(0, comp.items.findIndex(i => i.k === SHOW - 1) + 1).forEach((it, i, all) => {
    if (it.compact) return;
    const prev = all[i - 1];
    // (antes de compactar: lo de la vuelta anterior sale de caché y lo añadido es nuevo)
    if (prev && prev.compact) { const last = all[i - 2]; it.pre = { cached: last.total, fresh: prev.from - last.total, total: prev.from }; }
    ROWS.push(it);
  });
  const C = ROWS.findIndex(r => r.pre);                  // la fila que se compacta: pasos C (crece) y C + 1 (compacta)
  ROWS.forEach((r, i) => { r.step = i <= C ? i : i + 1; });
  const LAST = ROWS.length + 1;                          // paso del resumen final
  const SCALE = 1040 / Math.max(...ROWS.map(r => r.pre ? r.pre.total : r.total));   // px por token
  const BAR_W = 760, ARROWS = 7;
  const lerp = (a, b, t) => a + (b - a) * t;
  const PRE = ROWS[C].pre;

  const vals = (c, f) => `<b class="k">${c ? num(c) : ''}</b><em>${c ? '+' : ''}</em><b>${num(f)}</b>`;

  Deck.register({
    id: 'cache',
    steps: LAST + 1,
    html: `
      ${Tpl.head({ n: '09', kicker: 'Caché y compactación', title: 'Releer no cuesta lo mismo que leer' })}
      <div class="ca">
        <div class="ca-legend frag" data-in="0" style="--d:300ms">
          <span style="--c:var(--c5)">Nuevo · precio completo, y se guarda</span>
          <span class="k" style="--c:var(--c2)">De caché · al 5 % del precio</span>
        </div>
        <div class="ca-limit frag" data-in="${ROWS[4].step}" style="--d:500ms;left:${(170 + LIMIT * SCALE).toFixed(1)}px"><span>límite de la ventana de contexto · ${num(LIMIT)} tokens</span></div>
        <div class="ca-rows">
          ${ROWS.map(r => r.pre ? `
            <div class="ca-row ca-compact">
              <span class="n">Vuelta ${r.k + 1}</span>
              <div class="bar">
                <div class="kc"><i class="k" style="width:${(BASE * SCALE).toFixed(1)}px"></i><i class="h" style="width:${((r.pre.cached - BASE) * SCALE).toFixed(1)}px"></i></div><i class="f" style="width:${(r.pre.fresh * SCALE).toFixed(1)}px"></i>
                <i class="z"><span>Compactación</span></i>
                <div class="arr">${'<svg viewBox="0 0 16 24"><path d="M12 3 L4 12 L12 21"/></svg>'.repeat(ARROWS)}</div>
                <u style="width:${(r.pre.total * SCALE).toFixed(1)}px"></u>
              </div>
              <span class="v">${vals(r.pre.cached, r.pre.fresh)}</span>
              <span class="v v2"><b></b><em></em><b class="z">${num(r.total)}</b></span>
            </div>` : `
            <div class="ca-row${r.cached ? '' : ' first'}">
              <span class="n">Vuelta ${r.k + 1}</span>
              <div class="bar"><i class="k" style="width:${(r.cached * SCALE).toFixed(1)}px"></i><i class="f" style="width:${(r.fresh * SCALE).toFixed(1)}px"></i></div>
              <span class="v">${vals(r.cached, r.fresh)}</span>
            </div>`).join('')}
        </div>
        <div class="ca-sum frag" data-in="${LAST}" style="--d:400ms">
          <div class="th-bar" style="--c:var(--c5);--w:${BAR_W}px"><span>Sin caché</span><i></i><b>${usd(costNo)}</b></div>
          <div class="th-bar" style="--c:var(--c2);--w:${Math.round(BAR_W * plain.cost / costNo)}px"><span>Con caché</span><i></i><b>${usd(plain.cost)} · un ${Math.round((1 - plain.cost / costNo) * 100)} % menos</b></div>
          <div class="th-bar" style="--c:var(--c3);--w:${Math.round(BAR_W * comp.cost / costNo)}px"><span>Compactando</span><i></i><b>${usd(comp.cost)} · un ${Math.round((1 - comp.cost / costNo) * 100)} % menos</b></div>
          <p>Lo que cuesta leer en las ${N} vueltas, a precios de Claude Opus 5.5</p>
        </div>
      </div>`,

    setup(root) {
      const q = (el, sel) => el.querySelector(sel);
      const rows = [...root.querySelectorAll('.ca-row')].map(el => ({ el, k: q(el, '.bar .k'), f: q(el, '.bar .f'), v: q(el, '.v'),
        kc: q(el, '.kc'), h: q(el, '.bar .h'), z: q(el, '.bar .z'), arr: q(el, '.arr'), ghost: q(el, '.bar u'), v2: q(el, '.v2') }));
      const st = Object.fromEntries(ROWS.map((_, i) => ['r' + i, 0]));
      st.c = 0;   // avance de la compactación
      function draw() {
        rows.forEach((o, i) => {
          const p = st['r' + i], first = !ROWS[i].cached;
          o.el.style.opacity = clamp(p * 5);
          // Primero llega lo que sale de caché (de golpe: ya estaba hecho); después crece lo nuevo
          const kIn = E.outCubic(clamp(p / 0.35)), fIn = E.outCubic(clamp((p - (first ? 0 : 0.35)) / (first ? 1 : 0.65)));
          const vIn = clamp((p - 0.7) / 0.3);
          if (!o.h) {
            o.k.style.transform = `scaleX(${kIn})`;
            o.f.style.transform = `scaleX(${fIn})`;
            o.v.style.opacity = vIn;
            return;
          }
          // La fila que se compacta: entra como las demás (y se pasa del límite). Al compactar, toda la barra se vuelve
          // ámbar y se encoge hasta el tamaño del contexto compactado; el hueco queda marcado con flechas.
          const c = st.c, amber = clamp(c / 0.14), sq = E.inOutCubic(clamp((c - 0.26) / 0.5));
          const zw = lerp(PRE.total * SCALE + 3, ROWS[i].total * SCALE, sq);
          o.kc.style.transform = `scaleX(${kIn})`;
          o.f.style.transform = `scaleX(${fIn})`;
          o.kc.style.opacity = o.f.style.opacity = 1 - clamp((c - 0.14) / 0.08);
          o.z.style.opacity = amber;
          o.z.firstElementChild.style.opacity = clamp((c - 0.08) / 0.1);
          o.z.style.width = zw.toFixed(1) + 'px';
          o.arr.style.left = (zw + 14).toFixed(1) + 'px';
          o.arr.style.width = Math.max(0, PRE.total * SCALE - zw - 28).toFixed(1) + 'px';
          // Las flechas se encienden de derecha a izquierda, siguiendo al borde que retrocede
          [...o.arr.children].forEach((a, j, all) => { a.style.opacity = clamp((sq - (all.length - 1 - j) / all.length * 0.7) / 0.3) * 0.85; });
          o.ghost.style.opacity = clamp((c - 0.25) / 0.1);
          o.v.style.opacity = vIn * (1 - clamp((c - 0.62) / 0.1));
          o.v2.style.opacity = clamp((c - 0.76) / 0.14);
        });
      }
      draw();
      return { tw: Anim.controller('cache', st, draw), limit: root.querySelector('.ca-limit span') };
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      ctx.limit.style.opacity = s >= LAST ? 0 : '';   // (el rótulo del límite deja sitio al resumen)
      // Una línea por clic, y un clic más para compactar
      ROWS.forEach((r, i) => {
        const on = s >= r.step;
        tw('r' + i, { ['r' + i]: on ? 1 : 0 }, { duration: on ? 1300 : 500, delay: i === 0 && on ? 500 : 0, easing: E.linear });
      });
      const on = s > C;
      tw('c', { c: on ? 1 : 0 }, { duration: on ? 4200 : 600, easing: E.linear });
    },
  });
})();
