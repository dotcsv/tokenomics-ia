// Apertura y título · Cada revolución tiene su flujo.
// Cada conducto entra en primer plano, ilustrado con los materiales y la tipografía de su época
// (vapor, electrones, bits, tokens); después se recoge en una línea fina arriba y, al final,
// el título de la charla se escribe token a token.
(() => {
  const { el, clamp } = SVG;
  const E = Anim.ease;

  const VW = 1920, VH = 1080, CX = VW / 2, PADX = 140;
  const HERO = 1.35, TRAVEL = 1000;     // ampliación de cada conducto cuando está en primer plano
  const SPEED = 0.5;    // velocidad general del flujo

  // y: altura del centro · h: alto del conducto · sec: largo de cada tramo entre uniones
  const ROWS = [
    { kind: 'steam', img: 'steam.png', y: 380, h: 300, sec: 1200, word: '1ª Revolución', tag: 'Siglo XVIII · Vapor', note: 'Presión que mueve las máquinas', color: '#e2c08d', font: 'era-steam', size: 190 },
    { kind: 'electrons', img: 'electric.jpg', y: 365, h: 200, sec: 1060, word: '2ª Revolución', tag: 'Siglo XIX · Electrones', note: 'Corriente que lo electrifica todo', color: '#ffb648', font: 'era-steam', size: 190 },
    { kind: 'bits', img: 'internet.png', y: 360, h: 180, sec: 1100, word: '3ª Revolución', tag: 'Siglo XX · Bits', note: 'Información que viaja por la red', color: '#4aa8ff', font: 'era-steam', size: 190 },
    { kind: 'tokens', img: 'ai.svg', y: 365, h: 220, sec: 880, word: '4ª Revolución', tag: 'Hoy · Tokens', note: 'El motor económico de la IA', color: '#8b7bff', font: 'era-steam', size: 190 },
  ];
  const LAST = ROWS.length - 1, TITLE = ROWS.length;
  const TOKENS = [['La', 'c2'], [' intelig', 'c5'], ['encia', 'c3'], [' artificial', 'c4'], [' se', 'c1'], [' mide', 'c2'], [',', 'c5'], [' se', 'c3'], [' cobra', 'c4'], [' y', 'c1'], [' se', 'c2'], [' paga', 'c5'], [' en', 'c3'], [' tokens', 'c4'], ['.', 'c1']];
  const TITLE_TOKENS = [['Token', 'c2'], ['omics', 'c5'], [' de', 'c3'], [' la', 'c4'], [' IA', 'c1']];
  const lerp = (a, b, k) => a + (b - a) * k;
  const rect = (p, x, y, w, h, a = {}) => el('rect', { x, y, width: w, height: h, ...a }, p);
  const sections = (len, sec, fn) => { const n = Math.ceil(len / 2 / sec) + 1; for (let i = -n; i <= n; i++) fn(i * sec); };

  // Textura de humo: ruido fractal que encaja consigo mismo en horizontal, como imagen con transparencia.
  // lo/hi fijan cuánto hueco queda entre jirones.
  function steamTexture(seed, lo, hi, W = 512, H = 128) {
    let a = seed;
    const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const octaves = [[3, 2, 1], [6, 3, .55], [12, 6, .3], [24, 12, .16], [48, 24, .08]].map(([gx, gy, amp]) => ({
      gx, gy, amp, v: Array.from({ length: gx * (gy + 1) }, rnd),
    }));
    const total = octaves.reduce((n, o) => n + o.amp, 0);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c2 = cv.getContext('2d'), img = c2.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let n = 0;
      for (const o of octaves) {
        const fx = (x / W) * o.gx, fy = (y / H) * o.gy, ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = sm(fx - ix), ty = sm(fy - iy), x1 = (ix + 1) % o.gx;
        const p = (i, j) => o.v[j * o.gx + i];
        n += o.amp * ((p(ix, iy) * (1 - tx) + p(x1, iy) * tx) * (1 - ty) + (p(ix, iy + 1) * (1 - tx) + p(x1, iy + 1) * tx) * ty);
      }
      const k = sm(clamp((n / total - lo) / (hi - lo))), i = (y * W + x) * 4;
      img.data[i] = 255; img.data[i + 1] = 251; img.data[i + 2] = 243; img.data[i + 3] = k * 255;
    }
    c2.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }

  // Cada pintor dibuja el conducto centrado en y=0, de x=-len/2 a len/2.
  //   under / over: capas fijas por debajo y por encima del flujo
  //   layer(p, t): capa que se mueve; se pinta un periodo p y se repite (t = segundos por periodo)
  //   clip(x, y, w, h, rx): zona por la que se ve el flujo
  // Textura de metal trabajado: cepillado horizontal, grano y manchas de pátina, como imagen con transparencia
  // que se superpone a los degradados. Encaja consigo misma en horizontal.
  function metalTexture(seed, W = 512, H = 384) {
    let a = seed;
    const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const field = spec => {
      const oc = spec.map(([gx, gy, amp]) => ({ gx, gy, amp, v: Array.from({ length: gx * (gy + 1) }, rnd) }));
      const total = oc.reduce((n, o) => n + o.amp, 0);
      return (u, v) => {
        let n = 0;
        for (const o of oc) {
          const fx = u * o.gx, fy = v * o.gy, ix = Math.floor(fx), iy = Math.floor(fy);
          const tx = sm(fx - ix), ty = sm(fy - iy), x1 = (ix + 1) % o.gx, p = (i, j) => o.v[j * o.gx + i];
          n += o.amp * ((p(ix, iy) * (1 - tx) + p(x1, iy) * tx) * (1 - ty) + (p(ix, iy + 1) * (1 - tx) + p(x1, iy + 1) * tx) * ty);
        }
        return n / total;
      };
    };
    const streak = field([[4, 120, .45], [9, 190, 1], [20, 190, .7]]);   // rayas finas: metal cepillado, no veta
    const blotch = field([[3, 2, 1], [7, 4, .55], [14, 8, .3]]);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c2 = cv.getContext('2d'), img = c2.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4;
      const sv = streak(u, v) - .5 + (rnd() - .5) * .03;            // cepillado + grano
      const pat = sm(clamp((blotch(u, v) - .56) / .2));             // pátina verdosa y oscura
      const light = sv > 0, al = Math.min(1, Math.abs(sv) * (light ? .16 : .24));
      const base = light ? [255, 240, 215] : [18, 9, 3];
      const k = pat * .45;
      img.data[i] = base[0] + (38 - base[0]) * k; img.data[i + 1] = base[1] + (82 - base[1]) * k; img.data[i + 2] = base[2] + (70 - base[2]) * k;
      img.data[i + 3] = Math.max(al, pat * .05) * 255;
    }
    c2.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }

  const PAINT = {
    // Tubería de cobre remachada con bridas de latón y mirillas de vidrio
    steam({ under, over, fx, layer, live, clip, len, h, sec: SEC }) {
      const x0 = -len / 2, R = h / 2;
      // Sombra que el tubo arroja debajo, cobre con textura de metal trabajado y brillos de luz cenital
      rect(under, x0, R - 2, len, 60, { fill: 'url(#fl-drop)' });
      rect(under, x0, -R, len, h, { fill: 'url(#fl-iron)' });
      // (imágenes sueltas en vez de trama: se pintan mucho más rápido en una superficie tan grande)
      for (let x = x0; x < -x0; x += 500) el('use', { href: '#fl-metalimg', x, y: -R }, under);
      // el volumen del cilindro se recupera por encima de la textura
      rect(under, x0, -R, len, h, { fill: 'url(#fl-shade)', style: 'opacity:.45' });
      rect(under, x0, -R + 26, len, 22, { fill: 'url(#fl-spec)', style: 'opacity:.6' });
      rect(under, x0, R - 34, len, 16, { fill: 'url(#fl-spec)', style: 'opacity:.1' });
      // Remaches del cuerpo, cada uno con su sombra: solo en el tramo libre entre la mirilla y la brida
      sections(len, SEC, c => [-505, -425, 425, 505].forEach(dx => [-1, 1].forEach(q => {
        el('circle', { cx: c + dx + 1.5, cy: q * 104 + 3.5, r: 7.5, style: 'fill:#000;opacity:.45' }, under);
        el('circle', { cx: c + dx, cy: q * 104, r: 6, fill: 'url(#fl-boltw)' }, under);
      })));
      sections(len, SEC, c => {
        // Mirilla: marco de latón, interior oscuro
        rect(under, c - 358, -104, 716, 220, { rx: 110, style: 'fill:#000;opacity:.4' });
        rect(under, c - 352, -104, 704, 208, { rx: 104, fill: 'url(#fl-silver)' });
        rect(under, c - 352, -104, 704, 208, { rx: 104, fill: 'url(#fl-metal)', style: 'opacity:.7' });
        rect(under, c - 352, -104, 704, 208, { rx: 104, style: 'fill:none;stroke:#1a1208;stroke-width:3;stroke-opacity:.7' });
        for (let i = 0; i < 9; i++) [-1, 1].forEach(s => el('circle', { cx: c - 264 + i * 66, cy: s * 91, r: 6, fill: 'url(#fl-boltw)' }, under));
        rect(under, c - 328, -78, 656, 156, { rx: 78, style: 'fill:#08080a' });
        rect(under, c - 328, -78, 656, 156, { rx: 78, fill: 'url(#fl-fog)' });
        clip(c - 328, -78, 656, 156, 78);
        rect(over, c - 328, -78, 656, 156, { rx: 78, fill: 'url(#fl-glass)' });
        rect(over, c - 300, -66, 600, 16, { rx: 8, style: 'fill:#fff;opacity:.10' });
        rect(over, c - 328, -78, 656, 156, { rx: 78, style: 'fill:none;stroke:#000;stroke-width:6;stroke-opacity:.55' });
        // Brida doble atornillada
        const f = c + SEC / 2;
        // La brida sombrea el tubo a sus dos lados
        rect(over, f - 130, -R, 80, h, { fill: 'url(#fl-aoL)' });
        rect(over, f + 50, -R, 80, h, { fill: 'url(#fl-aoR)' });
        [-1, 1].forEach(s => {
          const fx = f + (s < 0 ? -50 : 4);
          rect(over, fx, -R - 40, 46, h + 80, { rx: 6, fill: 'url(#fl-silver)' });
          rect(over, fx, -R - 40, 46, h + 80, { rx: 6, fill: 'url(#fl-metal)', style: 'opacity:.8' });
          rect(over, fx + 3, -R - 38, 5, h + 76, { rx: 2.5, style: 'fill:#fff;opacity:.22' });
          rect(over, fx, -R - 40, 46, h + 80, { rx: 6, style: 'fill:none;stroke:#120c05;stroke-width:2;stroke-opacity:.8' });
          [-150, -75, 0, 75, 150].forEach(y => {
            el('circle', { cx: f + s * 27 + 2, cy: y + 5, r: 13, style: 'fill:#000;opacity:.5' }, over);
            el('circle', { cx: f + s * 27, cy: y, r: 11, fill: 'url(#fl-boltw)' }, over);
          });
        });
        rect(over, f - 4, -R - 34, 8, h + 68, { style: 'fill:#0d0905' });
      });
      // Vapor: tres capas de humo (texturas de ruido) que se cruzan a distinta velocidad
      // y oleadas densas que llenan el tubo y lo recorren deprisa; todo ondula un poco en vertical
      [['A', 1700, 3.6, .8, [10, 1.1, 0]], ['B', 1300, 2.1, .95, [14, 1.7, 2]], ['C', 1000, 1.25, .7, [18, 2.6, 4]]].forEach(([id, p, t, o, wob]) => {
        el('use', { href: `#fl-steam${id}`, transform: `translate(0,-110) scale(${p},220)`, style: `opacity:${o}` }, layer(p, t, { wob }));
      });
      [[1500, 1.9, 560, .8, [16, 2.2, 1]], [2100, 1.35, 420, .6, [22, 3.1, 3]]].forEach(([p, t, rx, o, wob]) => {
        const g = layer(p, t, { wob });
        el('ellipse', { cx: p / 2, cy: 0, rx, ry: 120, fill: 'url(#fl-puff)', style: `opacity:${o}` }, g);
        el('ellipse', { cx: p / 2 + rx * .45, cy: 10, rx: rx * .45, ry: 84, fill: 'url(#fl-puff)', style: `opacity:${o * .8}` }, g);
      });
      // Chorros que sueltan las bridas al entrar la presión
      // Nubes de presión: partículas que nacen en la junta, salen con fuerza, se frenan, se hinchan y se deshacen.
      // Un filtro de turbulencia les rompe el contorno. j marca el golpe de presión al cargarse; luego se apaga.
      const N = 13, LIFE = 1.7;
      const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
      const vents = [-SEC / 2, SEC / 2].map((x, seq) => {
        const g = el('g', { filter: 'url(#fl-cloud)' }, fx);
        const hiss = el('ellipse', { cx: x, cy: -R - 44, rx: 7, fill: 'url(#fl-puff)', style: 'opacity:0' }, g);
        const puffs = Array.from({ length: N }, (_, n) => ({
          e: el('ellipse', { fill: 'url(#fl-puff)', style: 'opacity:0' }, g),
          ph: (n + rnd(n + seq * 7)) / N, a: rnd(n * 3 + seq), b: rnd(n * 5 + 1 + seq), c: rnd(n * 7 + 2 + seq),
        }));
        return { x, seq, hiss, puffs };
      });
      let J = 0, shown = true;
      const fxSvg = fx.ownerSVGElement;
      const show = on => { if (on !== shown) { shown = on; fxSvg.style.display = on ? '' : 'none'; } };
      show(false);
      live(now => {
        show(J > 0 && J < 1);
        if (!shown) return;
        const t = now / 1000;
        vents.forEach(v => {
          // La presión llega antes a la brida de la izquierda
          const q = clamp(J * 1.7 - v.seq * 0.5);
          const S = Math.sin(Math.PI * q);   // solo el golpe de presión al cargarse: después no queda humeando
          v.hiss.setAttribute('ry', 22 + 26 * S);
          v.hiss.style.opacity = S * .5;
          v.puffs.forEach(p => {
            const u = (t / (LIFE * (.8 + .5 * p.c)) + p.ph) % 1, rise = 1 - (1 - u) * (1 - u);
            const spread = (p.a - .5) * 170 * u + Math.sin(u * 5 + p.b * 6) * 12 + 70 * u * u;   // se abre y lo arrastra el aire
            p.e.setAttribute('cx', v.x + spread);
            p.e.setAttribute('cy', -R - 34 - rise * (24 + 46 * S + 30 * p.b));   // hay poco sitio encima: la nube se abre a los lados
            p.e.setAttribute('rx', 12 + u * (44 + 34 * p.a) * (.6 + .6 * S));
            p.e.setAttribute('ry', 12 + u * (30 + 24 * p.b) * (.6 + .6 * S));
            p.e.style.opacity = Math.min(1, S * 1.5) * Math.min(1, u * 7) * (1 - u) * (.6 + .4 * p.c);
          });
        });
      });
      return j => { J = j; if (j <= 0 || j >= 1) show(false); };
    },

    // Cable de la época: funda de tela trenzada, aislante y cobre trenzado al descubierto
    electrons({ under, over, inner, live, layer, clip, len, h, sec: SEC }) {
      const x0 = -len / 2, R = h / 2, CU = 62;
      rect(under, x0, -CU, len, CU * 2, { fill: 'url(#fl-cu)' });
      rect(under, x0, -CU, len, CU * 2, { fill: 'url(#fl-twist)' });
      clip(x0, -CU, len, CU * 2, 0);
      rect(over, x0, -CU, len, 10, { style: 'fill:#000;opacity:.35' });
      rect(over, x0, CU - 16, len, 16, { style: 'fill:#000;opacity:.45' });
      sections(len, SEC, c => {
        const f = c + SEC / 2;
        [-1, 1].forEach(s => {
          rect(over, f + (s < 0 ? -250 : 186), -80, 64, 160, { rx: 10, fill: 'url(#fl-cream)' });
          [0, 1, 2].forEach(i => rect(over, f + s * (236 - i * 14) - 2, -80, 4, 160, { style: 'fill:#2a2114;opacity:.55' }));
        });
        rect(over, f - 196, -R, 392, h, { rx: 16, fill: 'url(#fl-cloth)' });
        rect(over, f - 196, -R, 392, h, { rx: 16, fill: 'url(#fl-braid)' });
        rect(over, f - 196, -R, 392, h, { rx: 16, fill: 'url(#fl-shade)' });
        [-1, 1].forEach(s => rect(over, f + s * 176 - 9, -R - 4, 18, h + 8, { rx: 5, fill: 'url(#fl-brass)' }));
      });
      // Electrones que van rectos, con su estela
      // El cobre entero respira con la corriente (su brillo tiembla con el chisporroteo)
      const hum = rect(inner, x0, -CU, len, CU * 2, { style: 'fill:#ffb648;opacity:.08' });
      // Mismo lenguaje que los rayos: halo ámbar, filo blanco y cabeza incandescente
      [[520, .48, [[60, -30], [250, 26], [420, -4]]], [700, .78, [[150, 38], [500, -40]]]].forEach(([p, t, pts]) => {
        const g = layer(p, t);
        pts.forEach(([x, y]) => {
          rect(g, x - 230, y - 8, 230, 16, { rx: 8, fill: 'url(#fl-trail)', style: 'opacity:.3' });
          rect(g, x - 190, y - 1.6, 190, 3.2, { rx: 1.6, fill: 'url(#fl-etrail)' });
          el('circle', { cx: x, cy: y, r: 36, fill: 'url(#fl-spark)' }, g);
          el('circle', { cx: x, cy: y, r: 6.5, style: 'fill:#fffbe8' }, g);
        });
      });
      // Electricidad: rayos quebrados que rebotan de pared a pared del conductor y lo recorren.
      // Cada rayo sigue una pista fija de rebotes; el trazo chisporrotea y deja un destello en cada choque.
      const W = CU - 8, K = 5;
      const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
      const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      const bolts = [[92, -700, 560, 0.3], [118, -200, 700, 3.1], [104, 300, 620, 7.7], [126, 800, 760, 11.2]].map(([D, x, v, seed]) => {
        const g = el('g', {}, inner);
        const line = (w, st) => el('polyline', { style: `fill:none;stroke-linejoin:miter;stroke-linecap:round;stroke-width:${w};${st}` }, g);
        return {
          D, x, v, seed, jit: [],
          glow: line(18, 'stroke:#ffb648;opacity:.3'), mid: line(7, 'stroke:#ffd27a;opacity:.9'), core: line(2.6, 'stroke:#fffbe8'),
          flashes: Array.from({ length: 3 }, () => el('circle', { fill: 'url(#fl-spark)' }, g)),
          head: el('circle', { r: 36, fill: 'url(#fl-spark)' }, g),
          dot: el('circle', { r: 6.5, style: 'fill:#fffbe8' }, g),
        };
      });
      let jitAt = 0;
      live((now, dt, boost) => {
        const crackle = now - jitAt > 55;
        if (crackle) { jitAt = now; hum.style.opacity = (.05 + Math.random() * .09) * Math.min(1.6, boost); }
        bolts.forEach(b => {
          b.x += b.v * boost * dt;
          if (b.x > 1250) b.x -= 2000;
          const vert = n => [n * b.D + (hash(n + b.seed) - .5) * b.D * .4, (Math.abs(n) % 2 ? 1 : -1) * W * (.72 + .28 * hash(n * 1.7 + b.seed))];
          const t = b.x / b.D, n0 = Math.floor(t), f = t - n0;
          const head = mix(vert(n0), vert(n0 + 1), f);
          const pts = [head];
          for (let i = 0; i < K; i++) pts.push(vert(n0 - i));
          pts.push(mix(vert(n0 - K), vert(n0 - K + 1), f));
          if (crackle) b.jit = pts.map(() => [(Math.random() - .5) * 16, (Math.random() - .5) * 14]);
          // Trazo fino con un quiebro extra en mitad de cada tramo
          const fine = [];
          pts.forEach((q, i) => {
            if (i) { const m = mix(pts[i - 1], q, .5), jt = b.jit[i] || [0, 0]; fine.push([m[0] + jt[0], m[1] + jt[1]]); }
            fine.push(q);
          });
          const str = a => a.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
          b.core.setAttribute('points', str(fine));
          b.glow.setAttribute('points', str(fine.slice(0, 7)));
          b.mid.setAttribute('points', str(fine.slice(0, 4)));
          [b.head, b.dot].forEach(c => { c.setAttribute('cx', head[0]); c.setAttribute('cy', head[1]); });
          b.flashes.forEach((c, i) => {
            const age = (f + i) / 3, q = pts[i + 1];
            c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); c.setAttribute('r', 8 + 34 * (1 - age));
            c.style.opacity = (1 - age) * (i ? .8 : 1);
          });
        });
      });
    },

    // Fibra óptica: vidrio con un carril principal de paquetes, dos de fondo y estelas de luz
    bits({ under, over, layer, clip, len, h, sec: SEC }) {
      const x0 = -len / 2, R = h / 2, CL = 62;
      rect(under, x0, -R, len, h, { fill: 'url(#fl-jacket)' });
      rect(under, x0, -CL, len, CL * 2, { style: 'fill:#040a13;opacity:.82' });
      rect(under, x0, -44, len, 88, { fill: 'url(#fl-core)' });
      clip(x0, -CL, len, CL * 2, 0);
      // Estelas de luz: lo más rápido
      const sk = layer(1300, 2);
      sk.style.opacity = .55;
      [[0, -28, 240], [360, 12, 320], [760, 28, 200], [1040, -10, 260]].forEach(([x, y, w]) =>
        rect(sk, x, y - 1.5, w, 3, { rx: 1.5, fill: 'url(#fl-btrail)' }));
      // Carriles de fondo: ristras continuas de bits, más pequeñas y tenues
      [[-38, '011010011001011001110100101100101110001001011101', 3.4], [58, '110001011010011100101101000111010010110110100101', 5]].forEach(([y, bits, t]) => {
        el('text', { x: 0, y, textLength: 1424, lengthAdjust: 'spacing', class: 'era-digital fl-flick', 'data-tx': 0, 'data-cw': 1424 / 48, style: 'font-size:36px;fill:#4aa8ff;opacity:.45' }, layer(1440, t)).textContent = bits;
      });
      // Carril principal: paquetes de ocho bits con su estela; los unos van encendidos
      const DX = 58, PW = 8 * DX + 36, STEP = PW + 180, BYTES = ['01101001', '10010110', '01110100'];
      const g = layer(STEP * BYTES.length, 6);
      BYTES.forEach((byte, n) => {
        const x = n * STEP;
        rect(g, x - 170, -3, 170, 6, { rx: 3, fill: 'url(#fl-btrail)' });
        rect(g, x, -34, PW, 68, { rx: 14, style: 'fill:#06111e;fill-opacity:.9;stroke:#6db8ff;stroke-opacity:.6;stroke-width:1.5' });
        [...byte].forEach((d, i) => {
          const cx = x + 18 + DX / 2 + i * DX;
          // Resplandor real: el halo de cada dígito es su propia silueta desenfocada en tres pasadas (bloom),
          // generada una sola vez como imagen; así brilla de verdad sin recalcular desenfoques en cada fotograma
          const one = d === '1', t = { 'data-tx': cx, 'data-cw': 1 };
          el('use', { href: '#fl-glow' + d, x: cx, y: 0, class: 'fl-glow', style: `--o:${one ? .72 : .3};animation-delay:${(-cx * 0.006).toFixed(2)}s`, ...t }, g);
          el('text', { x: cx, y: 20, 'text-anchor': 'middle', class: 'era-digital', ...t, style: `font-size:64px;fill:${one ? '#f6fbff' : '#4a8fd6'}` }, g).textContent = d;
        });
      });
      [-1, 1].forEach(s => {
        el('line', { x1: x0, x2: -x0, y1: s * CL, y2: s * CL, class: 'hair', style: 'stroke:#7cc0ff;stroke-opacity:.55' }, over);
        el('line', { x1: x0, x2: -x0, y1: s * R, y2: s * R, class: 'hair', style: 'stroke:#a9d6ff;stroke-opacity:.85' }, over);
      });
      rect(over, x0, -R + 8, len, 20, { fill: 'url(#fl-spec)' });
      rect(over, x0, R - 18, len, 10, { fill: 'url(#fl-spec)', style: 'opacity:.4' });
      // Conectores fijos: dan una referencia quieta para que solo se mueva lo de dentro
      sections(len, SEC, c => {
        const f = c + SEC / 2;
        rect(over, f - 46, -R - 10, 92, h + 20, { rx: 8, fill: 'url(#fl-steel)' });
        [-1, 1].forEach(q => rect(over, f + q * 34 - 5, -R - 16, 10, h + 32, { rx: 4, fill: 'url(#fl-steel)' }));
        [-14, 0, 14].forEach(dx => rect(over, f + dx - 1.5, -R - 10, 3, h + 20, { style: 'fill:#050a12;opacity:.5' }));
      });
    },

    // Tubo de vidrio actual: la frase en tokens por el centro y más tokens al fondo, a otra velocidad
    tokens({ under, over, layer, clip, api, len, h, sec: SEC }) {
      const x0 = -len / 2, R = h / 2;
      rect(under, x0, -R - 26, len, h + 52, { fill: 'url(#fl-aura)' });
      rect(under, x0, -R, len, h, { style: 'fill:#090a12' });
      rect(under, x0, -R, len, h, { fill: 'url(#fl-tube)' });
      clip(x0, -R + 4, len, h - 8, 0);
      const sk = layer(1500, 2.4);
      sk.style.opacity = .55;
      [[0, -30, 280], [420, 46, 220], [800, -46, 340], [1150, 28, 240]].forEach(([x, y, w]) =>
        rect(sk, x, y - 1.5, w, 3, { rx: 1.5, fill: 'url(#fl-vtrail)' }));
      // chips(lista, y, tamaño de letra, alto, separación, segundos por 1000 unidades, con brillo)
      const chips = (list, y, fs, ch, gap, pace, main) => {
        let x = 0;
        const items = list.map(([raw, c]) => { const t = raw.trim(), w = t.length * fs * 0.6 + fs, o = { t, c, x, w }; x += w + gap; return o; });
        const g = layer(x, (x / 1000) * pace);
        items.forEach(({ t, c, x, w }) => {
          if (main) rect(g, x - 12, y - ch / 2 - 12, w + 24, ch + 24, { rx: ch / 2.6, style: `fill:var(--${c});opacity:.10` });
          rect(g, x, y - ch / 2, w, ch, { rx: ch / 4.4, style: `fill:color-mix(in srgb, var(--${c}) 22%, #0b0c14);stroke:var(--${c});stroke-width:${main ? 3 : 1.5}` });
          if (main) rect(g, x + 7, y - ch / 2 + 6, w - 14, ch * 0.34, { rx: ch / 6, style: 'fill:#fff;opacity:.06' });
          el('text', { x: x + w / 2, y: y + fs * 0.35, 'text-anchor': 'middle', class: 'era-mono', ...(main ? { 'data-tx': x + w / 2 - t.length * fs * 0.3, 'data-cw': fs * 0.6 } : {}), style: `font-size:${fs}px;fill:color-mix(in srgb, var(--${c}) 80%, #fff)` }, g).textContent = t;
        });
        return g;
      };
      const C = ['c2', 'c5', 'c3', 'c4', 'c1'], tint = list => list.map((t, i) => [t, C[(i * 2 + 1) % 5]]);
      const laneA = chips(tint([' prompt', ' contexto', ' 1M', ' entrada', ' razon', 'amiento', ' $', ' salida', ' agente', ' GPU', ' modelo', ' caché']), -74, 24, 40, 16, 2.6, false);
      const laneB = chips(tint([' pregunta', ' respuesta', ' código', ' resum', 'en', ' tradu', 'cción', ' imagen', ' busca', ' plan', ' memoria']), 74, 24, 40, 16, 5.2, false);
      laneA.style.opacity = laneB.style.opacity = .42;
      chips(TOKENS, 0, 46, 80, 24, 3.7, true);
      [-1, 1].forEach(s => el('line', { x1: x0, x2: -x0, y1: s * R, y2: s * R, class: 'hair', style: 'stroke:#b3a8ff;stroke-opacity:.9' }, over));
      rect(over, x0, -R + 10, len, 26, { fill: 'url(#fl-spec)' });
      rect(over, x0, R - 22, len, 12, { fill: 'url(#fl-spec)', style: 'opacity:.35' });
      // Anillas fijas y reflejos quietos en el vidrio: referencia para que solo se mueva lo de dentro
      sections(len, SEC, c => {
        const f = c + SEC / 2;
        [-13, 13].forEach(dx => rect(over, f + dx - 8, -R - 9, 16, h + 18, { rx: 6, fill: 'url(#fl-ring)' }));
        el('ellipse', { cx: c - 150, cy: -R + 24, rx: 170, ry: 7, style: 'fill:#fff;opacity:.16' }, over);
        el('ellipse', { cx: c + 210, cy: -R + 30, rx: 60, ry: 5, style: 'fill:#fff;opacity:.12' }, over);
      });
    },
  };

  Deck.register({
    id: 'flows',
    steps: ROWS.length + 1,
    kicker: 'Apertura',
    title: 'Tokenomics de la IA',
    html: `
      ${ROWS.map((r, k) => `
        <div class="flow-bg frag" data-in="${k}"${k < LAST ? ` data-out="${k + 1}"` : ''}>
          <div class="img ${r.kind}" style="background-image:url(assets/flows/${r.img})"></div>
          ${r.credit ? `<span class="credit">${r.credit}</span>` : ''}
        </div>`).join('')}
      ${/* Rótulos por detrás de los conductos: al cambiar de época suben más despacio y el conducto siguiente los tapa */ ''}
      ${ROWS.map((r, k) => `
        <div class="flow-hero ${r.font}" style="--c:${r.color}">
          <div class="word frag" data-in="${k}" data-split style="--d:900ms;font-size:${r.size}px">${r.word}</div>
          <div class="meta">
            <span class="tag frag" data-in="${k}" style="--d:1500ms">${r.tag}</span>
            <span class="note frag" data-in="${k}" style="--d:1900ms">${r.note}</span>
          </div>
        </div>`).join('')}
      <svg class="flows-defs" aria-hidden="true"></svg>
      <div class="flows-stage"></div>
      <div class="flows-title">
        <h1 class="cover-title tk-title frag" data-in="${TITLE}">${TITLE_TOKENS.map(([t, c], i) =>
          `<span class="frag${t.startsWith(' ') ? ' sp' : ''}" data-in="${TITLE}" style="--c:var(--${c});--d:${2300 + i * 170}ms">${t.trim()}</span>`).join('')}</h1>
        <p class="cover-sub frag" data-in="${TITLE}" style="--d:3900ms">¿Por qué cada token <b>es más barato</b> y, aun así, <b>gastamos más que nunca</b>?</p>
      </div>`,

    setup(root) {
      const defs = el('defs', {}, root.querySelector('.flows-defs'));
      const stage = root.querySelector('.flows-stage');
      // Lienzo de una capa: coordenadas del conducto (centro en 0,0), a tamaño 1:1 con el CSS
      const HW = 900;
      const canvas = (parent, H) => {
        const c = el('svg', { viewBox: `${-HW} ${-H} ${HW * 2} ${H * 2}`, width: HW * 2, height: H * 2 }, parent);
        c.style.left = -HW + 'px'; c.style.top = -H + 'px';
        return c;
      };
      const grad = (id, stops, attrs = {}, radial) => {
        const g = el(radial ? 'radialGradient' : 'linearGradient', { id, ...attrs }, defs);
        stops.forEach(([o, c, a = 1]) => el('stop', { offset: o, style: `stop-color:${c};stop-opacity:${a}` }, g));
      };
      const V = { x1: 0, y1: 0, x2: 0, y2: 1 };
      // Metales y materiales (cilindros iluminados desde arriba)
      // Tubo de vapor: acero claro pulido con un punto cálido (níquel), con herrajes también plateados (nada dorado: el cobre queda para el cable)
      grad('fl-iron', [[0, '#3d3a35'], [.08, '#938d82'], [.2, '#f8f3e6'], [.3, '#d1c9b8'], [.55, '#9c9484'], [.85, '#504b42'], [.95, '#686257'], [1, '#2f2c27']], V);
      grad('fl-silver', [[0, '#47443d'], [.1, '#aaa497'], [.22, '#fffaf0'], [.34, '#dcd5c4'], [.6, '#a8a090'], [.88, '#5a554b'], [1, '#36332e']], V);
      grad('fl-boltw', [[0, '#fffaf0'], [.55, '#b3ab9b'], [1, '#4f4a41']], { cx: '35%', cy: '30%', r: '75%' }, true);
      grad('fl-copper', [[0, '#1c120a'], [.08, '#5e3d22'], [.2, '#e9b98a'], [.3, '#c48a55'], [.55, '#7a4f2c'], [.85, '#2e1c10'], [.95, '#3d2816'], [1, '#1a100a']], V);
      grad('fl-brass', [[0, '#2a1e0e'], [.1, '#8a6a34'], [.22, '#f6dea0'], [.34, '#c9a25a'], [.6, '#8a682f'], [.88, '#3a2a12'], [1, '#20170a']], V);
      grad('fl-bolt', [[0, '#fff0c8'], [.55, '#b08a45'], [1, '#3a2a12']], { cx: '35%', cy: '30%', r: '75%' }, true);
      grad('fl-cu', [[0, '#1d0c04'], [.18, '#a85a26'], [.3, '#f0a068'], [.45, '#a8582a'], [.8, '#45200c'], [1, '#1a0b04']], V);
      grad('fl-cloth', [[0, '#0c0a08'], [.2, '#4a3b2c'], [.34, '#66523d'], [.7, '#241b13'], [1, '#0a0806']], V);
      grad('fl-shade', [[0, '#000', .55], [.25, '#000', 0], [.6, '#000', .15], [1, '#000', .7]], V);
      grad('fl-cream', [[0, '#3d3424'], [.25, '#e6d8b4'], [.5, '#b8a780'], [1, '#2e2719']], V);
      // Vidrio, luz y humo
      grad('fl-glass', [[0, '#fff', .2], [.35, '#fff', 0], [.7, '#fff', 0], [1, '#fff', .07]], { x1: 0, y1: 0, x2: 1, y2: 1 });
      grad('fl-fog', [[0, '#fff', .02], [.5, '#ffe9c8', .1], [1, '#fff', .02]], V);
      grad('fl-spec', [[0, '#fff', 0], [.5, '#fff', .3], [1, '#fff', 0]], V);
      grad('fl-puff', [[0, '#fff', .55], [.6, '#fff', .16], [1, '#fff', 0]], {}, true);
      grad('fl-spark', [[0, '#ffd27a', .85], [.35, '#ffb648', .3], [1, '#ffb648', 0]], {}, true);
      grad('fl-etrail', [[0, '#ffd27a', 0], [1, '#fffbe8', 1]]);
      grad('fl-trail', [[0, '#ffb648', 0], [1, '#ffe0a0', .75]]);
      grad('fl-steel', [[0, '#0b111b'], [.12, '#5b7ea6'], [.24, '#dcefff'], [.38, '#6f93bd'], [.75, '#1a2636'], [1, '#0a0f18']], V);
      grad('fl-ring', [[0, '#0e0c1f'], [.12, '#6a5cd6'], [.24, '#e4dfff'], [.38, '#7a6be8'], [.75, '#1d1840'], [1, '#0c0a1c']], V);
      grad('fl-btrail', [[0, '#4aa8ff', 0], [1, '#e6f4ff', .8]]);
      grad('fl-vtrail', [[0, '#8b7bff', 0], [1, '#e9e5ff', .7]]);
      grad('fl-jacket', [[0, '#4aa8ff', .34], [.3, '#4aa8ff', .1], [.7, '#4aa8ff', .08], [1, '#4aa8ff', .28]], V);
      grad('fl-core', [[0, '#7cc0ff', 0], [.5, '#7cc0ff', .3], [1, '#7cc0ff', 0]], V);
      grad('fl-pulse', [[0, '#dff1ff', .75], [.45, '#4aa8ff', .3], [1, '#4aa8ff', 0]], {}, true);
      grad('fl-tube', [[0, '#8b7bff', .38], [.28, '#8b7bff', .06], [.72, '#8b7bff', .05], [1, '#8b7bff', .3]], V);
      grad('fl-aura', [[0, '#8b7bff', 0], [.12, '#8b7bff', .22], [.2, '#8b7bff', 0], [.8, '#8b7bff', 0], [.88, '#8b7bff', .18], [1, '#8b7bff', 0]], V);
      // Contorno roto de las nubes de vapor que escapan por las juntas
      const cloud = el('filter', { id: 'fl-cloud', x: '-60%', y: '-40%', width: '220%', height: '180%' }, defs);
      el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.018 0.026', numOctaves: 2, seed: 4, result: 'n' }, cloud);
      el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 46, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }, cloud);
      el('feGaussianBlur', { in: 'd', stdDeviation: 2.5 }, cloud);
      // Metal: sombras de contacto y textura
      grad('fl-drop', [[0, '#000', .6], [1, '#000', 0]], V);
      grad('fl-aoL', [[0, '#000', 0], [1, '#000', .5]]);
      grad('fl-aoR', [[0, '#000', .5], [1, '#000', 0]]);
      el('image', { id: 'fl-metalimg', href: metalTexture(71), width: 500, height: 300, preserveAspectRatio: 'none' }, defs);
      el('use', { href: '#fl-metalimg' }, el('pattern', { id: 'fl-metal', x: 0, y: -150, width: 500, height: 300, patternUnits: 'userSpaceOnUse' }, defs));
      // Halo de los dígitos: silueta del carácter desenfocada (ancha y azul, media, y un núcleo casi blanco)
      ['0', '1'].forEach(d => {
        const U = 240, K = 2, img = el('image', { id: 'fl-glow' + d, x: -U / 2, y: -U / 2, width: U, height: U }, defs);
        document.fonts.load('128px VT323').then(() => {
          const cv = document.createElement('canvas');
          cv.width = cv.height = U * K;
          const c2 = cv.getContext('2d');
          c2.font = `${64 * K}px VT323, monospace`;
          c2.textAlign = 'center';
          // Solo se pinta la sombra: el carácter se dibuja fuera del lienzo y su sombra se desplaza dentro
          const OFF = 4000;
          c2.shadowOffsetX = OFF;
          // Cuanto más ancho el desenfoque, más se diluye: las pasadas anchas se repiten para que el halo tenga cuerpo
          [[34 * K, 'rgba(30, 110, 255, 1)', 6], [14 * K, 'rgba(70, 160, 255, 1)', 3], [5 * K, 'rgba(190, 225, 255, 1)', 2]].forEach(([blur, color, n]) => {
            c2.shadowBlur = blur; c2.shadowColor = color; c2.fillStyle = color;
            for (let q = 0; q < n; q++) c2.fillText(d, U * K / 2 - OFF, (U / 2 + 20) * K);
          });
          // También en las miniaturas ya clonadas (su id lleva sufijo)
          const url = cv.toDataURL('image/png');
          document.querySelectorAll(`image[id^="fl-glow${d}"]`).forEach(n => n.setAttribute('href', url));
        });
      });
      // Humo
      [['A', 11, .38, .78], ['B', 29, .42, .8], ['C', 53, .5, .74]].forEach(([id, seed, lo, hi]) =>
        el('image', { id: `fl-steam${id}`, href: steamTexture(seed, lo, hi), width: 1, height: 1, preserveAspectRatio: 'none' }, defs));
      // Tramas
      const pat = (id, w, h, attrs = {}) => el('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse', ...attrs }, defs);
      el('circle', { cx: 45, cy: 12, r: 6, fill: 'url(#fl-bolt)' }, pat('fl-rivets', 90, 24, { y: -12 }));
      const tw = pat('fl-twist', 30, 30, { patternTransform: 'rotate(-62)' });
      rect(tw, 0, 0, 5, 30, { style: 'fill:#1a0800;opacity:.55' });
      rect(tw, 12, 0, 3, 30, { style: 'fill:#ffd9b0;opacity:.2' });
      const br = pat('fl-braid', 26, 26);
      el('path', { d: 'M0,0L13,13L26,0M0,26L13,39L26,26M0,-26L13,-13L26,-26', style: 'fill:none;stroke:#000;stroke-opacity:.5;stroke-width:4' }, br);
      el('path', { d: 'M0,13L13,26L26,13M0,-13L13,0L26,-13', style: 'fill:none;stroke:#f3dcb8;stroke-opacity:.13;stroke-width:3' }, br);

      const flows = [], anims = [];
      const rows = ROWS.map((r, k) => {
        const next = k + 1;
        const len = 3200;

        // Tinte de época al fondo
        grad(`fl-tint${k}`, [[0, r.color, .14], [1, '#000', 0]], { cx: '50%', cy: '45%', r: '62%' }, true);
        const tint = el('svg', { class: 'flow-tint frag', viewBox: `0 0 ${VW} ${VH}`, preserveAspectRatio: 'none', 'data-in': k, ...(k < LAST ? { 'data-out': next } : {}) }, stage);
        rect(tint, 0, 0, VW, VH, { fill: `url(#fl-tint${k})` });

        // Conducto. rowEl recorta el barrido de entrada; rig lo coloca; zoom lo asienta (transición CSS);
        // dentro, cuatro capas: fijo debajo, flujo, fijo encima y efectos sueltos.
        const rowEl = document.createElement('div'); rowEl.className = 'flow-row';
        const rig = document.createElement('div'); rig.className = 'flow-rig';
        const zoom = document.createElement('div'); zoom.className = 'flow-zoom';
        stage.appendChild(rowEl); rowEl.appendChild(rig); rig.appendChild(zoom);
        const HS = r.h / 2 + 70;
        const under = el('g', {}, canvas(zoom, HS));
        const flowSvg = canvas(zoom, r.h / 2 + 10);
        const over = el('g', {}, canvas(zoom, HS));
        const fx = el('g', {}, canvas(zoom, 400));
        fx.ownerSVGElement.style.display = 'none';
        const shape = el('clipPath', { id: `fl-in${k}` }, defs);
        const tube = el('g', { 'clip-path': `url(#fl-in${k})` }, flowSvg);
        // Dentro del tubo, el contenido se puede ir descubriendo de izquierda a derecha al cargarse
        const front = el('clipPath', { id: `fl-fr${k}` }, defs);
        const frontRect = rect(front, -len / 2, -400, len, 800);
        const inner = el('g', { 'clip-path': `url(#fl-fr${k})` }, tube);
        const pulse = el('ellipse', { rx: 320, ry: 110, fill: `url(#fl-head${k})`, style: 'display:none' }, tube);
        const api = {};
        const layers = [];
        const burst = PAINT[r.kind]({
          under, over, fx, inner, api, len, h: r.h, sec: r.sec,
          live: fn => anims.push({ fn, k }),
          clip: (x, y, w, h, rx) => rect(shape, x, y, w, h, { rx }),
          layer: (p, t, opts = {}) => {
            const move = el('g', {}, inner);
            const first = el('g', {}, move);
            layers.push({ move, first, p, v: p / t, off: 0, k, wob: opts.wob });
            return first;
          },
        });
        flows.push(...layers);
        layers.forEach(({ move, first, p }) => {
          const start = -len / 2 - p;
          first.setAttribute('transform', `translate(${start})`);
          for (let i = 1, n = Math.ceil(len / p) + 1; i <= n; i++) {
            const c = first.cloneNode(true);
            c.setAttribute('transform', `translate(${start + i * p})`);
            move.appendChild(c);
          }
        });

        // Frente luminoso que recorre el conducto al entrar
        grad(`fl-head${k}`, [[0, '#fff', .9], [.25, r.color, .55], [1, r.color, 0]], {}, true);
        const hry = r.h * 1.25 * HERO;
        const head = el('svg', { class: 'flow-head', viewBox: `-340 ${-hry} 680 ${hry * 2}`, width: 680, height: hry * 2 }, stage);
        el('ellipse', { rx: 340, ry: hry, fill: `url(#fl-head${k})` }, head);

        // Lo que se «escribe» al cargar: posición en el tubo de cada texto (con el flujo parado y a cero)
        const typed = [];
        layers.forEach(L => [...L.move.children].forEach((tile, i) => tile.querySelectorAll('[data-tx]').forEach(n =>
          typed.push({ n, L, text: n.tagName === 'text', full: n.textContent, x: -len / 2 - L.p + i * L.p + +n.dataset.tx, cw: +n.dataset.cw, key: '' }))));

        // Ristras que parpadean: cada copia del tramo debe llevar el mismo texto
        const flick = layers.map(L => [...L.move.querySelectorAll('.fl-flick')]).filter(a => a.length)
          .map(els => ({ els, chars: els[0].textContent.split('') }));

        return { r, rowEl, rig, zoom, head, hry, burst, flick, typed, inner, frontRect, pulse, len, vis: null, gone: false };
      });
      const bgs = [...root.querySelectorAll('.flow-bg .img')];
      const heroes = [...root.querySelectorAll('.flow-hero')];

      const st = {};
      // r: barrido de entrada · d: salida hacia arriba (en la última, subida para dejar sitio al título) · z: asentamiento · b: velocidad del flujo · j: chorros
      // e: entrada desde abajo (la primera no entra: se descubre con el barrido)
      ROWS.forEach((_, k) => { st['i' + k] = 0; st['r' + k] = k ? 1 : 0; st['e' + k] = k ? 0 : 1; st['d' + k] = 0; st['z' + k] = 0; st['b' + k] = 1; st['j' + k] = 0; });
      function draw() {
        rows.forEach((o, k) => {
          const d = st['d' + k], r = clamp(st['r' + k]);
          const last = k === LAST;
          const e = st['e' + k];
          // Lo que no está en escena no existe para el navegador: ni se pinta ni se anima
          const vis = r > 0 && e > 0 && (last || d < 1);
          if (vis !== o.vis) { o.vis = vis; o.rowEl.style.display = vis ? '' : 'none'; }
          // Barrido de entrada (solo la primera) y frente luminoso que lo acompaña
          o.rowEl.style.clipPath = r < 1 ? `inset(0 ${((1 - r) * 100).toFixed(2)}% 0 0)` : '';
          const glow = 0.55 * clamp(r * 8) * clamp((1 - r) * 5);
          o.head.style.display = glow > 0 ? 'block' : 'none';
          if (glow > 0) { o.head.style.opacity = glow; o.head.style.transform = `translate(${VW * r - 340}px,${o.r.y - o.hry}px)`; }
          // Paso de época: el conducto sale entero por arriba y el siguiente sube desde abajo; el fondo va más lento
          const y = (last ? lerp(o.r.y, 300, d) : o.r.y - TRAVEL * d) + TRAVEL * (1 - e);
          bgs[k].style.transform = `translateY(${((1 - e) - (last ? 0 : d)) * TRAVEL * 0.22}px)`;
          o.rig.style.transform = `translate(${CX}px,${y.toFixed(2)}px) scale(${HERO})`;
          // Los rótulos de la época que se va suben con el conducto, pero más despacio (parallax); el siguiente
          // conducto los alcanza y los tapa mientras se apagan. En el título final solo se elevan un poco y se van.
          const ho = last ? 1 - clamp(d / .45) : 1 - clamp((d - .5) / .42);
          heroes[k].style.transform = `translateY(${(-(last ? 140 : TRAVEL * .4) * d).toFixed(1)}px)`;
          heroes[k].style.opacity = ho;
          heroes[k].style.visibility = ho > 0 ? '' : 'hidden';
          if (!vis) return;
          o.burst && o.burst(st['j' + k]);

          // i: carga del conducto al entrar, distinta en cada época
          const i = st['i' + k], kind = o.r.kind;
          let op = 1, fw = o.len, px = 0, pop = 0;
          if (i < 1) {
            if (kind === 'steam') op = i * i * (3 - 2 * i);                       // el vapor va espesando
            else if (kind === 'electrons') {                                       // un pulso recorre el cable y deja la corriente
              px = -780 + 1560 * E.outCubic(i); fw = px + o.len / 2; pop = Math.sin(Math.PI * clamp(i * 1.15));
            }
          }
          // Bits y tokens: marcos y chips ya fluyen; un frente de carga los recorre y, a su paso, cada carácter
          // baila entre símbolos al azar antes de quedarse con el suyo
          if (o.typed.length) {
            const S = 320, tickN = Math.floor(performance.now() / 45);
            const F = i >= 1 ? Infinity : i <= 0 ? -Infinity : -780 + (1600 + S) * i;
            const pool = kind === 'bits' ? '01\u00a001' : 'abcdefghijklmnopqrstuvwxyz#$%&@01';
            if (i > 0 && i < 1) { px = F; pop = Math.sin(Math.PI * i) * .7; }
            o.typed.forEach(t => {
              const d0 = F - (t.x + t.L.off), n = t.text ? t.full.length : 1;
              const done = Math.max(0, Math.min(n, Math.floor((d0 - S) / t.cw) + 1)), live = Math.max(0, Math.min(n, Math.floor(d0 / t.cw) + 1));
              const key = done + ':' + live + (live > done ? ':' + tickN : '');
              if (key === t.key) return;
              t.key = key;
              if (!t.text) { t.n.style.visibility = done ? '' : 'hidden'; return; }
              let out = t.full.slice(0, done);
              for (let c = done; c < live; c++) out += pool[Math.floor(Math.random() * pool.length)];
              t.n.textContent = out + '\u00a0'.repeat(n - live);
            });
          }
          o.inner.style.opacity = op;
          o.frontRect.setAttribute('width', Math.max(0, fw));
          o.pulse.style.display = pop > 0 ? '' : 'none';
          if (pop > 0) { o.pulse.setAttribute('cx', px); o.pulse.style.opacity = pop; }
        });
      }
      draw();

      // El flujo avanza por código para poder acelerarlo y frenarlo
      let last = performance.now(), flickAt = 0;
      (function tick(now) {
        requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!root.classList.contains('active')) return;
        flows.forEach(L => {
          if (!rows[L.k].vis) return;
          L.off = (L.off + (L.v * SPEED * st['b' + L.k] / HERO) * dt) % L.p;
          // wob = [amplitud, frecuencia, fase, triangular]: vaivén vertical de la capa
          let y = 0;
          if (L.wob) { const q = Math.sin(now / 1000 * L.wob[1] + L.wob[2]); y = L.wob[0] * (L.wob[3] ? Math.asin(q) / (Math.PI / 2) : q); }
          L.move.setAttribute('transform', `translate(${L.off.toFixed(1)},${y.toFixed(1)})`);
        });
        anims.forEach(a => { if (rows[a.k].vis) a.fn(now, dt, st['b' + a.k]); });
        // Los bits de fondo van cambiando entre 0 y 1
        if (now - flickAt > 70) {
          flickAt = now;
          rows.forEach((o, k) => {
            if (!o.flick.length || !o.vis || st['i' + k] < 1) return;
            o.flick.forEach(f => {
              for (let i = 0; i < 4; i++) { const j = Math.floor(Math.random() * f.chars.length); f.chars[j] = f.chars[j] === '1' ? '0' : '1'; }
              const t = f.chars.join('');
              f.els.forEach(n => { n.textContent = t; });
            });
          });
        }
      })(last);

      return { rows, st, flows, draw, tw: Anim.controller('flows', st, draw) };
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant), st = ctx.st;
      const live = !instant && dir > 0;
      // Sonido: el conducto entra con un soplo y, al cargarse, suena a lo que lleva dentro
      if (!instant) {
        Sfx.cancel();
        if (live && s >= 0 && s <= LAST) {
          Sfx.swoosh(s ? 1.5 : 1.2);
          Sfx.at(s ? 1250 : 1150, () => Sfx[['steam', 'zap', 'data', 'chips'][s]]([2.6, 1.3, 1.3, 1.7][s]));
        } else if (live && s === TITLE) {
          Sfx.swoosh(1.1); Sfx.at(500, () => Sfx.title());
          TITLE_TOKENS.forEach((_, i) => Sfx.at(2300 + i * 170, () => Sfx.tick(Sfx.note(i), .06)));
        } else Sfx.swoosh(.9, .035);
      }
      ROWS.forEach((_, k) => {
        const on = s >= k, gone = s > k;
        // Al entrar (o al llegar el título) el flujo arranca con un acelerón y se asienta
        const typed = false;
        if (live && (s === k || (s === TITLE && k === LAST))) st['b' + k] = s === k ? (typed ? 0 : 2.6) : 1.8;
        // La carga solo se reinicia si el conducto está (casi) fuera de plano; si aún se ve, sigue como está
        if (live && s === k && (k ? st['e' + k] : st.r0) < 0.3) {
          st['j' + k] = 0; st['i' + k] = 0;
          if (typed) ctx.flows.forEach(L => { if (L.k === k) L.off = 0; });
        }
        const wait = k ? 1250 : 1150, long = [2600, 1300, 1300, 1700][k];
        tw('i' + k, { ['i' + k]: on ? 1 : 0 }, { duration: on ? long : 1, delay: on ? wait : 1600, easing: E.linear });
        tw('b' + k, { ['b' + k]: 1 }, typed && live && s === k ? { duration: 2200, delay: wait + long, easing: E.inOutCubic } : { duration: 3200, delay: 300, easing: E.outCubic });
        tw('j' + k, { ['j' + k]: on ? 1 : 0 }, { duration: on ? 2600 : 1, delay: on ? 1300 : 1600, easing: E.linear });
        if (!k) tw('r0', { r0: on ? 1 : 0 }, { duration: 1250, delay: on ? 300 : 0, easing: E.inOutCubic });
        else tw('e' + k, { ['e' + k]: on ? 1 : 0 }, { duration: 1500, easing: E.inOutCubic });
        // Asentamiento (4 %) y encogido para el título: transición CSS sobre la capa, así no hay que repintarla
        const o = ctx.rows[k], shrink = k === LAST && gone;
        o.zoom.style.transition = shrink !== o.gone
          ? 'transform 1100ms cubic-bezier(.65, 0, .35, 1)'
          : on ? 'transform 3000ms cubic-bezier(.22, 1, .36, 1) 300ms' : 'transform 600ms cubic-bezier(.22, 1, .36, 1)';
        o.gone = shrink;
        o.zoom.style.transform = `scale(${(on ? 1 : 1.04) * (shrink ? 0.8 : 1)})`;
        tw('d' + k, { ['d' + k]: gone ? 1 : 0 }, { duration: k === LAST ? 1100 : 1500, easing: E.inOutCubic });
      });
    },
  });
})();
