// 03 · Quién genera los tokens: una red neuronal recibe toda la secuencia y calcula el siguiente token;
// ese token se añade a la secuencia y el ciclo se repite, una y otra vez.
(() => {
  const { el, clamp } = SVG;
  const E = Anim.ease;
  const COLORS = ['c2', 'c5', 'c3', 'c4', 'c1'];

  // Troceado ilustrativo
  const PROMPT = ['Este', ' verano', ' me', ' gust', 'aría', ' ir', ' a', ' la'];
  const GEN = [' playa', ' a', ' desc', 'ansar', ' y', ' leer', ' un', ' libro', '.'];
  const ALL = [...PROMPT, ...GEN], NP = PROMPT.length, NG = GEN.length;

  const VW = 1640, VH = 670;
  // Secuencia arriba; la red en el centro; el circuito baja por la izquierda y vuelve por la derecha
  const FS = 28, CW = FS * 0.6, PAD = 13, GAP = 6, CH = 56, ROW = 70;
  const widths = ALL.map(t => t.trim().length * CW + PAD * 2);
  const TOTAL = widths.reduce((a, w) => a + w, 0) + GAP * (ALL.length - 1);
  const X0 = (VW - TOTAL) / 2;
  const xs = []; widths.reduce((x, w, i) => (xs[i] = x, x + w + GAP), X0);
  const LX = X0 - 70, RX = X0 + TOTAL + 70, NY = 392;
  const LAYERS = [5, 7, 8, 7, 5], NX0 = 470, NDX = 165, NDY = 57, NR = 17;
  const NIN = NX0 - 50, NOUT = NX0 + NDX * (LAYERS.length - 1) + 50, OUTX = 1370;
  const nodeY = (n, i) => NY + (i - (n - 1) / 2) * NDY;
  // Arranque suave y frenada larga, muy amortiguada: sale con decisión y se posa despacio
  const damp = t => { const a = t * t * (3 - 2 * t); return 1 - Math.pow(1 - a, 2.2); };
  const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Recorrido por tramos rectos: devuelve el punto a una fracción k del camino
  const along = pts => {
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const len = seg.reduce((a, b) => a + b, 0);
    return k => {
      let d = clamp(k) * len;
      for (let i = 0; i < seg.length; i++) {
        if (d <= seg[i] || i === seg.length - 1) { const f = seg[i] ? d / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
        d -= seg[i];
      }
    };
  };
  const round = (pts, r = 26) => pts.map((p, i) => {
    if (!i) return `M${p[0]},${p[1]}`;
    if (i === pts.length - 1) return `L${p[0]},${p[1]}`;
    const a = pts[i - 1], b = pts[i + 1];
    const u = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])], v = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])];
    return `L${p[0] - u[0] * r},${p[1] - u[1] * r}Q${p[0]},${p[1]} ${p[0] + v[0] * r},${p[1] + v[1] * r}`;
  }).join('');

  Deck.register({
    id: 'network',
    steps: 4,
    html: `
      ${Tpl.head({ n: '03', kicker: 'Cómo genera una red neuronal, token a token', title: 'Una red neuronal predice el siguiente token', sub: 'Lee toda la secuencia, calcula un token más, lo añade… y vuelve a empezar' })}
      <svg class="chart net" viewBox="0 0 ${VW} ${VH}"></svg>`,

    setup(root) {
      const svg = root.querySelector('svg');
      const IN = [[X0 - 14, ROW], [LX, ROW], [LX, NY], [NIN, NY]];
      const base = el('g', { class: 'frag', 'data-in': 0, style: '--d:500ms' }, svg);

      // Circuito: de la secuencia a la red y de la red de vuelta a la secuencia
      el('path', { d: round(IN), class: 'net-wire' }, base);
      const wireOut = el('path', { class: 'net-wire' }, base);
      el('path', { d: `M${NIN - 12},${NY - 8}l12,8l-12,8`, class: 'net-arrow' }, base);
      const cap = (x, y, t, anchor = 'middle') => { const n = el('text', { x, y, 'text-anchor': anchor, class: 'net-cap' }, base); n.textContent = t; return n; };
      cap(X0, ROW - 48, 'SECUENCIA', 'start');
      cap(NX0 + NDX * 2, NY + 4 * NDY + 34, 'RED NEURONAL');
      cap(OUTX, NY + 64, 'SIGUIENTE TOKEN');

      const PL = 2, PX = NX0 + PL * NDX, PW = 196, PH = 66;
      const inPill = (l, i) => l === PL && (i === 3 || i === 4);
      const end = (l, i, side) => inPill(l, i) ? [PX + side * (PW / 2 - 6), NY + (i === 3 ? -9 : 9)] : [NX0 + l * NDX, nodeY(LAYERS[l], i)];
      // Red: conexiones tenues, una capa de conexiones "encendidas" por tramo y los nodos
      const links = el('g', {}, base), hot = [], nodes = [];
      LAYERS.forEach((n, l) => {
        if (l === LAYERS.length - 1) return;
        const g = el('g', { style: 'opacity:0' }, base);
        for (let i = 0; i < n; i++) for (let j = 0; j < LAYERS[l + 1]; j++) {
          const [x1, y1] = end(l, i, 1), [x2, y2] = end(l + 1, j, -1), a = { x1, y1, x2, y2 };
          el('line', { ...a, class: 'net-link' }, links);
          if (rnd(l * 9 + i, j) > .5) el('line', { ...a, class: 'net-link hot', style: `stroke:var(--${l === LAYERS.length - 2 ? 'o' : COLORS[Math.floor(rnd(i * 3 + l, j * 5) * 5)]})` }, g);
        }
        hot.push(g);
      });
      // El nombre del modelo es una neurona más: ocupa el sitio de las dos centrales y las conexiones llegan a sus extremos
      el('rect', { x: PX - PW / 2, y: NY - PH / 2, width: PW, height: PH, rx: PH / 2, class: 'net-node' }, base);
      nodes.push({ l: PL, i: 3, c: el('rect', { x: PX - PW / 2, y: NY - PH / 2, width: PW, height: PH, rx: PH / 2, class: 'net-node on pill', style: 'opacity:0;--n:var(--c5)' }, base) });
      el('text', { x: PX, y: NY + 12, 'text-anchor': 'middle', class: 'label-strong net-model' }, base).textContent = 'GPT-6';
      LAYERS.forEach((n, l) => { for (let i = 0; i < n; i++) {
        if (inPill(l, i)) continue;
        el('circle', { cx: NX0 + l * NDX, cy: nodeY(n, i), r: NR, class: 'net-node' }, base);
        nodes.push({ l, i, c: el('circle', { cx: NX0 + l * NDX, cy: nodeY(n, i), r: NR, class: 'net-node on', style: `opacity:0;--n:var(--${l === LAYERS.length - 1 ? 'o' : COLORS[(i + l * 2) % 5]})` }, base) });
      } });
      // Hueco de salida
      el('rect', { x: OUTX - 70, y: NY - CH / 2 - 6, width: 140, height: CH + 12, rx: 16, class: 'net-slot' }, base);
      el('path', { d: `M${NOUT},${NY}H${OUTX - 84}`, class: 'net-wire' }, base);
      // Destellos: una estela recorre el cable de entrada, otra sale de la red con el color del token, y un anillo lo recibe
      const cometIn = el('path', { d: round(IN), class: 'net-comet', pathLength: 1, style: 'opacity:0' }, svg);
      const cometOut = el('path', { d: `M${NOUT},${NY}H${OUTX - 84}`, class: 'net-comet out', pathLength: 1, style: 'opacity:0' }, svg);
      const ring = el('circle', { cx: OUTX, cy: NY, class: 'net-ring', style: 'opacity:0' }, svg);

      // Fichas de la secuencia
      const chip = (i, parent) => {
        const g = el('g', { style: `--c:var(--${COLORS[i % COLORS.length]})` }, parent), w = widths[i];
        el('rect', { x: -w / 2, y: -CH / 2, width: w, height: CH, rx: 11, class: 'net-chip' }, g);
        el('text', { y: 10, 'text-anchor': 'middle', class: 'net-tok' }, g).textContent = ALL[i].trim();
        return g;
      };
      const row = el('g', { class: 'frag', 'data-in': 0, style: '--d:200ms' }, svg);
      const chips = ALL.map((_, i) => { const g = chip(i, row); g.setAttribute('transform', `translate(${xs[i] + widths[i] / 2},${ROW})`); return g; });
      // Lectura de la secuencia y pulsos que bajan a la red
      const read = el('rect', { y: ROW + CH / 2 + 8, height: 3, rx: 1.5, class: 'net-read', style: 'opacity:0' }, svg);
      const inAt = along(IN);
      const pulses = PROMPT.map((_, k) => el('circle', { r: 9, class: 'net-pulse', style: `opacity:0;--n:var(--${COLORS[k % 5]})` }, svg));
      const fly = el('g', { style: 'opacity:0' }, svg);
      const flies = GEN.map((_, g) => { const c = chip(NP + g, fly); c.style.display = 'none'; return c; });

      const st = { gen: 0 };
      let shown = -1;
      // Sonido de cada ciclo: lectura, una nota por capa, campana del color del token y un toque al encajar
      const S = { snd: false, lastG: 0, c: -1, i: 0 };
      const EV = [[.02, () => Sfx.read()], ...LAYERS.map((_, l) => [.2 + l * .055, () => Sfx.layer(l)]), [.48, i => Sfx.bell(i)], [.95, () => Sfx.land()]];
      function draw() {
        const g = clamp(st.gen, 0, NG), c = Math.min(NG - 1, Math.floor(g)), p = g >= NG ? 1 : g - c, busy = g > 0 && g < NG;
        const endI = NP + c, endX = xs[endI] - GAP;   // la secuencia llega hasta aquí en este ciclo
        chips.forEach((ch, i) => { ch.style.opacity = i < NP + Math.floor(g + 1e-6) ? 1 : 0; });
        // El circuito de vuelta termina siempre donde irá el siguiente token
        const slot = [xs[endI] + widths[endI] / 2, ROW];
        const OUT = [[OUTX, NY], [RX, NY], [RX, ROW], slot];
        if (shown !== c) { shown = c; svg.style.setProperty('--o', `var(--${COLORS[endI % 5]})`); wireOut.setAttribute('d', round([[OUTX + 84, NY], [RX, NY], [RX, ROW], [xs[endI] + widths[endI] + 14, ROW]])); flies.forEach((f, k) => { f.style.display = k === c ? '' : 'none'; }); }

        // 1) la red lee la secuencia · 2) la señal cruza las capas · 3) sale un token · 4) vuelve a la secuencia
        // (cada tramo arranca y frena suave, y el token sale con margen, para que al acelerar no dé tirones)
        const pr = clamp(p / .2), pn = E.outCubic(clamp((p - .14) / .4)), po = E.outCubic(clamp((p - .44) / .2)), pf = damp(clamp((p - .5) / .5));
        read.style.opacity = busy ? Math.sin(Math.PI * pr) * .9 : 0;
        read.setAttribute('x', X0); read.setAttribute('width', Math.max(0, (endX - X0) * E.outCubic(pr)));
        const qc = clamp((p - .02) / .24);
        cometIn.style.opacity = busy ? Math.sin(Math.PI * qc) : 0;
        cometIn.style.strokeDashoffset = -(damp(qc) * 1.22 - .22);
        pulses.forEach((n, k) => {
          const q = clamp((p - .02 - k * .012) / .24);
          n.style.opacity = busy && q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0;
          const [x, y] = inAt(damp(q)); n.setAttribute('cx', x); n.setAttribute('cy', y);
        });
        const wave = pn * (LAYERS.length + 1.2) - 1;
        nodes.forEach(n => {
          const a = busy ? Math.max(0, 1 - Math.abs(wave - n.l) / 1.15) : 0;
          n.c.style.opacity = (a * (.4 + .6 * rnd(c * 7 + n.l, n.i))).toFixed(3);
          if (n.c.tagName === 'circle') n.c.setAttribute('r', (NR + 5 * a * a).toFixed(1));
        });
        hot.forEach((h, l) => { h.style.opacity = busy ? Math.max(0, 1 - Math.abs(wave - .5 - l) / 1.1).toFixed(3) : 0; });
        const qo = E.outCubic(clamp((p - .38) / .18)), qr = clamp((p - .46) / .34);
        cometOut.style.opacity = busy ? Math.sin(Math.PI * qo) : 0;
        cometOut.style.strokeDashoffset = -(qo * 1.5 - .5);
        ring.style.opacity = busy && qr > 0 ? (1 - qr) * .9 : 0;
        ring.setAttribute('r', 34 + 70 * E.outCubic(qr));
        if (S.snd && busy && g > S.lastG && root.classList.contains('active')) {
          if (S.c !== c) { S.c = c; S.i = 0; }
          while (S.i < EV.length && p >= EV[S.i][0]) EV[S.i++][1](endI);
        }
        S.lastG = g;
        fly.style.opacity = busy ? po : 0;
        if (busy) { const [x, y] = along(OUT)(pf); fly.setAttribute('transform', `translate(${x},${y}) scale(${(.8 + .2 * po).toFixed(3)})`); }
      }
      draw();
      return { st, S, tw: Anim.controller('network', st, draw) };
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant);
      ctx.S.snd = !instant; ctx.S.c = -1;
      // Paso 1: un token, despacio. Paso 2: otro. Paso 3: «y el siguiente, y el siguiente…», cada vez más rápido
      const to = [0, 1, 2, NG][Math.max(0, s)];
      const fwd = dir > 0 && to > ctx.st.gen;
      // Al retroceder un paso se recorre lo mismo en sentido inverso y con la misma duración
      const from = ctx.step ?? 0; ctx.step = Math.max(0, s);
      const big = Math.max(from, ctx.step), back = !instant && ctx.step === from - 1;
      const dur = big === 3 ? 10500 : big === 2 ? 3200 : 3800;
      tw('gen', { gen: to }, { duration: fwd || back ? dur : 500, delay: fwd && s === 1 ? 400 : 0, easing: big === 3 && (fwd || back) ? E.inOutSine : E.linear });
    },
  });
})();
