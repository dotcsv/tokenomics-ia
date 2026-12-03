// 09e · 2027, sistemas multiagentes (nivel 4). Sigue el formato de las diapositivas de año (pn.js), pero es nueva:
// no viene de la ponencia de noviembre. A la izquierda, un agente: una línea de etapas, una detrás de otra.
// A la derecha (segundo clic), un sistema multiagente: cada agente reparte el trabajo en otros, en cascada.
(() => {
  const { year, lines, slide } = Pn;
  const C = '#ff7a5c';   // rojo anaranjado salmón

  // Las dos figuras comparten columnas (una por etapa), grosor de línea y puntos
  const COLS = 12, X0 = 110, X1 = 1810, TOP = 385, BOT = 905, MID = (TOP + BOT) / 2;
  const X = c => X0 + (X1 - X0) * c / (COLS - 1);
  const tip = (x, y, k = 1) => `M${x + 22 * k},${y - 11 * k} L${x + 22 * k + 16 * k},${y} L${x + 22 * k},${y + 11 * k}`;
  const GRAD = `<defs><linearGradient id="ma-g" gradientUnits="userSpaceOnUse" x1="${X0}" y1="0" x2="${X1}" y2="0"><stop offset="0" stop-color="#ff5f45"/><stop offset="1" stop-color="#ffb48f"/></linearGradient></defs>`;

  // Un agente: una sola línea, de lado a lado, con sus etapas una detrás de otra
  const STAGES = ['Lee', 'Razona', 'Actúa', 'Observa'];
  const LIN0 = 1700, LIN_STEP = 430;   // ms: arranque y tiempo entre una etapa y la siguiente
  const lin = Array.from({ length: COLS - 1 }, (_, i) => {
    const d = LIN0 + i * LIN_STEP;
    return `<circle class="ma-dot" cx="${X(i).toFixed(1)}" cy="${MID}" r="11" style="--d:${d}ms"/>`
      + `<text class="ma-lbl" x="${X(i).toFixed(1)}" y="${MID + 54}" style="--d:${d + 80}ms">${STAGES[i % 4]}</text>`;
  }).join('');

  // Sistema multiagente: el mismo dibujo, pero cada etapa puede repartirse en varios agentes, seguir sola o acabar.
  // El reparto es aleatorio con semilla fija (siempre sale el mismo árbol); se busca una semilla que llene el alto.
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const grow = seed => {
    const r = rng(seed), all = [];
    const make = (c, parent) => {
      const n = { c, parent, kids: [] }; all.push(n);
      if (c === COLS - 1) return n;
      const v = r();
      const k = c === 0 ? 1 : c === 1 ? 2 : v < .07 ? 0 : v < .72 ? 1 : v < .95 ? 2 : 3;
      for (let i = 0; i < k; i++) n.kids.push(make(c + 1, n));
      return n;
    };
    const root = make(0, null), ends = all.filter(n => !n.kids.length);
    return { root, all, ends, early: ends.filter(n => n.c < COLS - 1).length, deep: ends.filter(n => n.c === COLS - 1).length };
  };
  // Cada final de rama ocupa un carril; los padres quedan centrados entre sus hijos (así las ramas no se cruzan)
  const layout = tree => { let lane = 0;
    const place = n => { n.kids.forEach(place); n.y = n.kids.length ? (n.kids[0].y + n.kids[n.kids.length - 1].y) / 2 : TOP + (BOT - TOP) * lane++ / (tree.ends.length - 1); };
    place(tree.root); };
  // (se busca un árbol frondoso, que llegue al final con casi todas las filas ocupadas, con la raíz cerca del centro
  // y sin ramas que mueran nada más empezar)
  let tree;
  for (let seed = 1; seed < 60000; seed++) {
    const t = grow(seed);
    if (!tree) layout(tree = t);
    if (t.ends.length < 22 || t.ends.length > 24 || t.early < 3 || t.early > 5 || t.all.length > 150 || t.ends.some(n => n.c < 3)) continue;
    layout(t);
    if (Math.abs(t.root.y - MID) < 50) { tree = t; break; }
  }
  // El árbol arranca despacio y acelera: cada columna tarda menos que la anterior (de 1 s a un tercio de segundo)
  const T0 = 900, DUR = c => Math.round(1000 - 670 * Math.pow((c - 1) / (COLS - 2), .8));
  const T = [T0]; for (let c = 1; c < COLS; c++) T.push(T[c - 1] + DUR(c));
  const END = T[COLS - 1];
  let edges = '', nodes = '', sparks = '';
  tree.all.forEach(n => {
    const d = T[n.c], x = X(n.c), y = n.y;
    if (n.parent) {
      // Quiebro en S: sale en horizontal, sube o baja en vertical por un tronco común y sigue en horizontal
      const px = X(n.parent.c), py = n.parent.y, mx = (px + x) / 2, dy = y - py, sg = Math.sign(dy), rr = Math.min(52, Math.abs(dy) / 2);
      const path = rr < .5 ? `M${px.toFixed(1)},${py.toFixed(1)} H${x.toFixed(1)}`
        : `M${px.toFixed(1)},${py.toFixed(1)} H${(mx - rr).toFixed(1)} Q${mx.toFixed(1)},${py.toFixed(1)} ${mx.toFixed(1)},${(py + sg * rr).toFixed(1)} V${(y - sg * rr).toFixed(1)} Q${mx.toFixed(1)},${y.toFixed(1)} ${(mx + rr).toFixed(1)},${y.toFixed(1)} H${x.toFixed(1)}`;
      // (cada rama se dibuja con un destello blanco que la recorre por delante)
      const tm = `--d:${T[n.c - 1]}ms;--t:${DUR(n.c)}ms`;
      edges += `<path class="ma-edge" pathLength="1" d="${path}" style="${tm}"/>`;
      sparks += `<path class="ma-spark" pathLength="1" d="${path}" style="${tm}"/>`;
    }
    // (las ramas que acaban antes del final se cierran con un punto macizo)
    nodes += `<circle class="ma-dot${!n.kids.length && n.c < COLS - 1 ? ' end' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" style="--d:${d}ms"/>`;
    if (n.c === COLS - 1) nodes += `<path class="ma-tip" d="${tip(x, y, .6)}" style="--d:${d + 200}ms"/>`;
  });

  slide('pn-multiagentes', '2022+5', 'Sistemas multiagentes', '#0b0707', `
    <i class="pn-fade-blue pn-fade-salmon"></i>
    <p class="pn-level"><span style="--d:900ms"><b><i>LEVEL 4.</i></b> Sistemas <b>multiagentes</b></span></p>
    ${year(5, C, 63, 118, 124)}
    ${lines(['SISTEMAS MULTIAGENTES'], 63, [262], 104, 126)}
    <svg class="ma ma-lin" viewBox="0 0 1920 1080" style="--c:${C}">${GRAD}
      <line class="ma-line" pathLength="1" x1="${X0}" y1="${MID}" x2="${X1 - 62}" y2="${MID}" style="--d:${LIN0}ms;--t:${LIN_STEP * (COLS - 1)}ms"/>
      ${[-34, -8, 18].map((dx, i) => `<circle class="ma-more" cx="${X1 + dx}" cy="${MID}" r="4.5" style="--d:${LIN0 + LIN_STEP * (COLS - 1) + i * 160}ms"/>`).join('')}
      <path class="ma-tip" d="${tip(X1 + 18, MID)}" style="--d:${LIN0 + LIN_STEP * (COLS - 1) + 520}ms"/>
      ${lin}
    </svg>
    <svg class="ma ma-tree frag" data-in="1" viewBox="0 0 1920 1080" style="--c:${C}">
      ${edges}${sparks}${nodes}
    </svg>`, {
    steps: 2,
    setup: root => ({ root, tree: root.querySelector('.ma-tree'), timers: [] }),
    // Una nota por columna, al ritmo del árbol; al acabar, todo el árbol da un pulso de luz
    go(ctx, s, { instant }) {
      ctx.timers.forEach(clearTimeout); ctx.timers = [];
      ctx.tree.style.setProperty('--end', END + 'ms');
      if (s < 1 || instant) return;
      Sfx.cancel();
      T.forEach((t, c) => ctx.timers.push(setTimeout(() => {
        if (ctx.root.classList.contains('active')) Sfx.tick(Sfx.note(c) * (c > 6 ? 2 : 1), .035);
      }, t)));
    },
  });
})();
