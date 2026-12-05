// 03c · FrontierMath (Epoch AI): cuánto aciertan los modelos en los problemas de matemáticas más difíciles, de 0 % a casi 100 %
// en año y medio. Recreada en SVG sobre las medidas de la imagen original (la de «Ponencia Noviembre 2026», 1920 × 1080):
// el fondo (títulos, retícula, ejes, pie) es fijo, y la línea va aparte para poder dibujarla.
// Al entrar, la línea avanza despacio y a paso constante, con un punto de luz en cabeza; cada modelo aparece (punto y nombre)
// cuando la línea llega a él.
// Pasos 1 a 3 · el despegue: la línea vuelve a subir desde GPT-6 Astra, revienta el techo de la diapositiva y sale disparada
// al espacio. La cámara la sigue (la gráfica se queda abajo) y va alcanzando hitos: Navier–Stokes, los 722 manuscritos que
// OpenAI publicó el 6 de octubre de 2026 y la hipótesis de Riemann. El «mundo» es una columna vertical: la gráfica ocupa y = 0…1080 y todo lo demás queda
// por encima (y negativa). La gráfica y los rótulos son DOM que se desplaza con la cámara; el cielo, la línea, la cabeza,
// las esquirlas del techo y las chispas se pintan en un lienzo 2D fijo.
(() => {
  // [x, y del punto, nombre, x e y del nombre, anclaje]
  const M = [
    [188, 822, 'o3-mini (high)', 198, 806, 'start'],
    [396, 792, 'o4-mini (high)', 407, 776, 'start'],
    [710, 688, 'GPT-5 (high)', 721, 672, 'start'],
    [1060, 542, 'GPT-5.2 Pro', 1070, 530, 'start'],
    [1293, 466, 'GPT-5.4 Pro (xhigh)', 1280, 450, 'end'],
    [1429, 347, 'GPT-5.5 Pro (xhigh)', 1416, 331, 'end'],
    [1559, 273, 'Claude Fable 5 (max)', 1545, 257, 'end'],
    [1790, 228, 'GPT-6 Astra (high)', 1786, 212, 'end'],
  ];
  const DUR = 16000, ESPERA = 900;   // ms que tarda la línea entera · pausa antes de arrancar
  // La línea es una escalera: de cada punto sale en horizontal hasta la fecha del siguiente y sube hasta él
  const d = 'M' + M[0][0] + ',' + M[0][1] + M.slice(1).map(([x, y]) => `H${x}V${y}`).join('');
  const llega = [0]; let total = 0;   // longitud de línea recorrida al llegar a cada punto
  for (let i = 1; i < M.length; i++) { total += M[i][0] - M[i - 1][0] + M[i - 1][1] - M[i][1]; llega.push(total); }
  // Dónde está la cabeza de la línea cuando lleva recorrida la longitud s
  const cabeza = s => {
    for (let i = 1; i < M.length; i++) {
      const [x0, y0] = M[i - 1], [x1, y1] = M[i], h = x1 - x0, r = s - llega[i - 1];
      if (s <= llega[i]) return r <= h ? [x0 + r, y0] : [x1, y0 - (r - h)];
    }
    return [M[M.length - 1][0], M[M.length - 1][1]];
  };
  // ---- El despegue
  const ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const Y0 = M[M.length - 1][1], X0 = M[M.length - 1][0];       // de donde sale: el punto de GPT-6 Astra
  const ALTURA = [Y0, -5200, -11500, -18500];                  // dónde está la cabeza de la línea en cada paso (y del mundo)
  const lineaX = y => X0 - (X0 - 960) * ss((Y0 - y) / 3000);    // la línea sale del borde derecho y se va centrando al subir
  // Subida: arranque contenido, aceleración brutal y una llegada muy larga, como si nunca terminara de frenar
  const subida = k => k < 0.3 ? 15.43 * k * k * k : 1 - 3.4708 * Math.pow(1 - k, 5);
  const CEROS = [14.135, 21.022, 25.011, 30.425, 32.935, 37.586, 40.919, 43.327, 48.005, 49.774];   // partes imaginarias de los primeros ceros de zeta
  const HITOS = [
    { lado: 'izq', kicker: 'Problema del Milenio · 1 000 000 $', h: 'Navier–Stokes', p: '¿Tienen siempre solución suave las ecuaciones que describen cómo se mueve un fluido?', eq: '∂<sub>t</sub>u + (u·∇)u = −∇p + ν∇²u&emsp;·&emsp;∇·u = 0', img: '<canvas class="fm-fluido" width="700" height="440"></canvas>' },
    { lado: 'der', kicker: 'OpenAI · 6 de octubre de 2026', h: '722 manuscritos', p: '372 familias de resultados sobre problemas abiertos de matemáticas, informática teórica y física, de un modelo interno aún sin publicar.', eq: '', img: '<canvas class="fm-pila" width="700" height="440"></canvas>' },
    { lado: 'izq', kicker: 'Problema del Milenio · abierto desde 1859', h: 'Hipótesis de Riemann', p: 'Todos los ceros no triviales de la función zeta tienen parte real ½.', eq: 'ζ(s) = 1 + 1/2<sup>s</sup> + 1/3<sup>s</sup> + 1/4<sup>s</sup> + ⋯',
      img: `<svg class="fm-zeta" viewBox="0 0 700 440"><rect x="250" y="20" width="200" height="390" class="z-banda"/><path d="M90,410H610M250,20V410M450,20V410" class="z-eje"/><path d="M350,10V420" class="z-critica"/>
        ${CEROS.map((t, i) => `<circle cx="350" cy="${(410 - t * 7.6).toFixed(1)}" r="7" style="--i:${i}"/>`).join('')}
        <text x="250" y="436" text-anchor="middle">0</text><text x="350" y="436" text-anchor="middle">½</text><text x="450" y="436" text-anchor="middle">1</text><text x="620" y="416">Re(s)</text></svg>` },
  ];
  const Y = k => 821 - k * 61, MESES = [[351, 'Apr. 2025'], [603, 'July 2025'], [859, 'Oct. 2025'], [1115, 'Jan. 2026'], [1365, 'Apr. 2026'], [1617, 'July 2026']];

  Deck.register({
    id: 'frontiermath', steps: 4, title: 'FrontierMath: de 0 a 100',
    html: `<div class="fm"><div class="fm-escena"><div class="fm-mundo"><svg viewBox="0 0 1920 1080" role="img" aria-label="Gráfica de Epoch AI: acierto de los modelos en FrontierMath Tier 4, de o3-mini (0 %) a GPT-6 Astra (97 %)">
      <rect width="1920" height="1080" fill="#fff"/>
      <defs><radialGradient id="fm-luz"><stop offset="0" stop-color="#00a5a6" stop-opacity=".55"/><stop offset="1" stop-color="#00a5a6" stop-opacity="0"/></radialGradient></defs>
      <g class="fm-fondo">
        <text class="fm-h" x="49" y="77">AI performance on the most challenging expert-level mathematics problems</text>
        <text class="fm-sub" x="49" y="149">FrontierMath Tier 4 accuracy</text>
        <text class="fm-sub fm-gris" x="1848" y="149" text-anchor="end">8 Results</text>
        ${Array.from({ length: 11 }, (_, k) => `<path class="fm-reja" d="M138,${Y(k)}H1848"/><text class="fm-eje" x="121" y="${Y(k) + 9}" text-anchor="end">${k * 10}%</text>`).join('')}
        ${MESES.map(([x, t]) => `<path class="fm-reja" d="M${x},182V853"/><text class="fm-eje" x="${x}" y="898" text-anchor="middle">${t}</text>`).join('')}
        <path class="fm-base" d="M138,853H1848"/>
        <text class="fm-sub" x="993" y="939" text-anchor="middle">Release date</text>
        <g class="fm-logo"><path d="M50,989l30,-10M50,999l30,-10M50,1009l30,-10"/><text x="96" y="1005">EPOCH AI</text></g>
        <text class="fm-pie" x="264" y="1004">| CC-BY</text>
        <text class="fm-pie" x="1872" y="1004" text-anchor="end">epoch.ai</text>
      </g>
      <path class="fm-linea" d="${d}" pathLength="${total}" stroke-dasharray="${total}" stroke-dashoffset="${total}"/>
      <circle class="fm-luz" r="34" fill="url(#fm-luz)"/>
      ${M.map(([x, y, n, tx, ty, a]) => `<g class="fm-modelo"><circle cx="${x}" cy="${y}" r="16" class="fm-onda"/><circle cx="${x}" cy="${y}" r="6.5" class="fm-punto"/><text x="${tx}" y="${ty}" text-anchor="${a}">${n}</text></g>`).join('')}
    </svg></div>
    <canvas class="fm-cielo" width="1920" height="1080"></canvas>
    <div class="fm-mundo fm-hitos">${HITOS.map((h, i) => `<section class="fm-hito fm-${h.lado}" style="top:${ALTURA[i + 1]}px">
      <div class="fm-txt"><small>${h.kicker}</small><h2>${h.h}</h2>${h.p ? `<p>${h.p}</p>` : ''}${h.eq ? `<code>${h.eq}</code>` : ''}</div>
      <div class="fm-img">${h.img}</div></section>`).join('')}</div>
    </div></div>`,
    setup(root) {
      const ctx = { linea: root.querySelector('.fm-linea'), luz: root.querySelector('.fm-luz'), modelos: [...root.querySelectorAll('.fm-modelo')], raf: 0 };
      // s = longitud dibujada. La luz de cabeza solo se ve mientras la línea avanza.
      ctx.pinta = (s, viva) => {
        ctx.linea.setAttribute('stroke-dashoffset', (total - s).toFixed(1));
        const [x, y] = cabeza(s);
        ctx.luz.setAttribute('cx', x.toFixed(1)); ctx.luz.setAttribute('cy', y.toFixed(1)); ctx.luz.style.opacity = viva ? 1 : 0;
        ctx.modelos.forEach((g, i) => g.classList.toggle('on', s >= llega[i] - 0.5));
      };
      ctx.para = () => { cancelAnimationFrame(ctx.raf); ctx.raf = 0; };
      Deck.onChange(() => { if (!root.classList.contains('active')) ctx.para(); });
      vuelo(root, ctx);
      return ctx;
    },
    go(ctx, step, { instant } = {}) {
      if (!ctx.pinta) return;
      ctx.para();
      const antes = ctx.paso ?? -1; ctx.paso = step;
      if (step < 0) { ctx.pinta(0, false); ctx.modelos[0].classList.remove('on'); ctx.vuela(0, true); return; }
      ctx.vuela(step, instant || (step === 0 && antes <= 0));
      if (step > 0 || instant || antes > 0) return ctx.pinta(total, false);   // la gráfica ya está dibujada
      const t0 = performance.now() + ESPERA;
      const paso = now => {
        // Paso constante, con un arranque y una llegada suaves
        const k = Math.min(1, Math.max(0, (now - t0) / DUR)), e = k < 0.06 ? k * k / 0.12 : k > 0.94 ? 0.94 - (1 - k) * (1 - k) / 0.12 : k - 0.03, s = e / 0.94 * total;
        ctx.pinta(s, now >= t0 && k < 1);
        if (now < t0) ctx.modelos[0].classList.remove('on');
        ctx.raf = k < 1 ? requestAnimationFrame(paso) : 0;
      };
      ctx.raf = requestAnimationFrame(paso);
    },
  });

  // ---- El vuelo: cámara, cielo, línea, techo roto, chispas e imágenes de los hitos
  function vuelo(root, ctx) {
    const fm = root.querySelector('.fm'), escena = root.querySelector('.fm-escena'), mundos = [...root.querySelectorAll('.fm-mundo')];
    const cv = root.querySelector('.fm-cielo'), g = cv.getContext('2d'), hitos = [...root.querySelectorAll('.fm-hito')];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const v = { y: Y0, vel: 0, anim: null, raf: 0, antes: 0, deriva: 0, flash: -1e9 };
    const estrellas = Array.from({ length: 300 }, () => ({ x: rnd(0, 1920), y: rnd(0, 1300), z: rnd(0.12, 1), r: rnd(0.6, 2.1) }));
    let esquirlas = [], chispas = [];
    // La brecha del techo: un mordisco irregular en el borde de arriba de la diapositiva, por donde sale la línea
    const xb = lineaX(0), brecha = [[-74, 0], [-52, 16], [-40, 9], [-22, 38], [-9, 22], [4, 47], [17, 19], [31, 33], [44, 8], [58, 15], [72, 0]];
    const grietas = [[-22, 38, -70, 96], [4, 47, 18, 128], [31, 33, 96, 84], [-52, 16, -128, 40], [58, 15, 132, 52]];
    // y del mundo en el borde de arriba de la pantalla. La cámara no se mueve hasta que la línea revienta el techo (y = 0);
    // después la alcanza y la lleva a media altura
    const camara = y => y > 0 ? 0 : y - 430 * ss(-y / 1400);
    const mezcla = (a, b, k) => a.map((c, i) => Math.round(c + (b[i] - c) * Math.min(1, Math.max(0, k))));

    // Imagen de Navier–Stokes: partículas arrastradas por una calle de vórtices alternos
    const fl = root.querySelector('.fm-fluido'), gf = fl.getContext('2d');
    const gotas = Array.from({ length: 420 }, () => ({ x: rnd(0, 700), y: rnd(0, 440) }));
    function fluido(t, dt) {
      gf.globalCompositeOperation = 'destination-out'; gf.fillStyle = 'rgba(0,0,0,.07)'; gf.fillRect(0, 0, 700, 440);
      gf.globalCompositeOperation = 'lighter'; gf.lineWidth = 1.4;
      for (const p of gotas) {
        let ux = 70, uy = 0;
        for (let k = -1; k < 6; k++) for (const f of [0, 1]) {
          const cx = ((k * 175 + f * 87.5 + t * 42) % 875 + 875) % 875 - 87, cy = f ? 285 : 155, dx = p.x - cx, dy = p.y - cy, r2 = dx * dx + dy * dy + 1;
          const w = (f ? -1 : 1) * 5200 * (1 - Math.exp(-r2 / 1800)) / r2; ux += -dy * w; uy += dx * w;
        }
        const x1 = p.x + ux * dt, y1 = p.y + uy * dt, sp = Math.min(1, Math.hypot(ux, uy) / 190);
        gf.strokeStyle = `rgba(${Math.round(60 + 150 * sp)},${Math.round(210 + 40 * sp)},${Math.round(215 - 40 * sp)},.75)`;
        gf.beginPath(); gf.moveTo(p.x, p.y); gf.lineTo(x1, y1); gf.stroke();
        p.x = x1; p.y = y1;
        if (x1 > 705 || y1 < -5 || y1 > 445 || Math.random() < 0.004) { p.x = Math.random() < 0.7 ? -2 : rnd(0, 700); p.y = rnd(0, 440); }
      }
    }
    // Imagen de los manuscritos de OpenAI: 722 hojas que caen revoloteando y se van posando en cinco montones desiguales
    // (dos detrás, tres delante, en vista isométrica). Cada hoja tiene su momento de llegada, su giro y su descuadre, así que
    // los montones crecen a rachas y quedan algo desordenados, como papel de verdad.
    const rj = root.querySelector('.fm-pila'), gr = rj.getContext('2d');
    const NM = 722, GROSOR = 1.6, DURA = 6.2;
    const MONTON = [[232, 318, 0.23], [468, 322, 0.21], [116, 384, 0.17], [350, 392, 0.22], [584, 386, 0.17]];   // x, y de la base y parte de las hojas (de atrás adelante)
    const hojas = (() => {
      const cupo = MONTON.map(m => Math.round(m[2] * NM)); cupo[3] += NM - cupo.reduce((a, b) => a + b, 0);
      const reparto = cupo.flatMap((n, m) => Array(n).fill(m)).sort(() => Math.random() - 0.5), porMonton = MONTON.map(() => []);
      reparto.forEach((m, q) => {
        const k = q / NM, ritmo = k * k * (3 - 2 * k) * 0.7 + k * 0.3;       // empieza goteando, luego llueve, y acaba goteando
        porMonton[m].push(0.3 + (DURA - 1.6) * ritmo + rnd(-0.22, 0.22));
      });
      return porMonton.flatMap((ts, m) => ts.sort((a, b) => a - b).map((t, nivel) => ({ m, nivel, t, cae: rnd(0.95, 1.5), giro: rnd(-0.13, 0.13), dx: rnd(-4, 4), dy: rnd(-2.2, 2.2),
        lado: Math.random() < 0.5 ? -1 : 1, vaiven: rnd(22, 58), fase: rnd(0, 6.3), tono: Math.round(rnd(228, 252)) })));
    })();
    // Una hoja (rectángulo tumbado, girado «giro» radianes) en perspectiva isométrica; «alabeo» la inclina mientras revolotea
    const hoja = (x, y, giro, alabeo) => {
      const c = Math.cos(giro), s = Math.sin(giro); gr.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
        const u = a * 46 * c - b * 33 * s, w = a * 46 * s + b * 33 * c;
        gr[i ? 'lineTo' : 'moveTo'](x + (u - w) * 0.74, y + (u + w) * 0.31 * alabeo);
      });
      gr.closePath();
    };
    let rejT = -1;
    function pila(dt, on) {
      rejT = on ? (rejT < 0 ? 0 : rejT + dt) : -1;
      gr.clearRect(0, 0, 700, 440);
      if (!on) return;
      let posadas = 0; const aire = [], altura = MONTON.map(() => 0);
      for (const h of hojas) { if (rejT >= h.t) { posadas++; altura[h.m] = h.nivel + 1; } }
      MONTON.forEach(([x, y], m) => {            // sombra de cada montón, que crece con él
        const a = Math.min(1, altura[m] / 40), sm = gr.createRadialGradient(x, y + 6, 4, x, y + 6, 92);
        sm.addColorStop(0, `rgba(0,0,0,${0.5 * a})`); sm.addColorStop(1, 'rgba(0,0,0,0)');
        gr.save(); gr.translate(0, (y + 6) * 0.62); gr.scale(1, 0.38); gr.fillStyle = sm; gr.beginPath(); gr.arc(x, y + 6, 92, 0, 7); gr.fill(); gr.restore();
      });
      gr.lineJoin = 'round'; gr.lineWidth = 1;
      for (const h of hojas) {                   // van ordenadas por montón (de atrás adelante) y de abajo arriba
        const [bx, by] = MONTON[h.m], x = bx + h.dx, y = by - h.nivel * GROSOR + h.dy, falta = h.t - rejT;
        if (falta > h.cae) continue;
        if (falta > 0) { aire.push(h); continue; }
        const nueva = Math.max(0, 1 + falta / 0.4) * 0.55, t = h.tono;                // recién posada: aún encendida
        hoja(x, y, h.giro, 1);
        gr.fillStyle = `rgb(${Math.round(t - 70 * nueva)},${Math.round(t + (255 - t) * nueva)},${Math.round(t - 12 * nueva)})`; gr.fill();
        gr.strokeStyle = 'rgba(58,74,86,.5)'; gr.stroke();
        if (h.nivel + 1 === altura[h.m]) {       // la de arriba del montón lleva sus renglones
          const c = Math.cos(h.giro), s2 = Math.sin(h.giro); gr.strokeStyle = 'rgba(60,80,92,.4)'; gr.beginPath();
          for (let l = 0; l < 6; l++) { const b = -22 + l * 8.5, a1 = l === 5 ? 4 : 34; [[-34, b], [a1, b]].forEach(([a, bb], i) => { const u = a * c - bb * s2, w = a * s2 + bb * c; gr[i ? 'lineTo' : 'moveTo'](x + (u - w) * 0.74, y + (u + w) * 0.31); }); }
          gr.stroke();
        }
      }
      for (const h of aire) {                    // las que vienen cayendo, por encima de todo: se mecen, giran y se asientan
        const [bx, by] = MONTON[h.m], k = 1 - (h.t - rejT) / h.cae, e = 1 - Math.pow(1 - k, 2.4), r = 1 - e;
        const x = bx + h.dx + Math.sin(k * 7 + h.fase) * h.vaiven * r, y = by - h.nivel * GROSOR + h.dy - r * 290;
        gr.globalAlpha = Math.min(1, k * 3);
        hoja(x, y, h.giro + h.lado * r * 1.7, 1 + Math.sin(k * 11 + h.fase) * 0.85 * r);
        gr.fillStyle = `rgb(${Math.round(250 - 70 * e)},255,${Math.round(250 - 8 * e)})`; gr.fill(); gr.strokeStyle = 'rgba(58,74,86,.35)'; gr.stroke();
      }
      gr.globalAlpha = 1;
      gr.fillStyle = 'rgba(47,224,200,.95)'; gr.font = '500 22px "JetBrains Mono", monospace'; gr.textAlign = 'center';
      gr.fillText(String(posadas).padStart(3, '0') + ' / ' + NM, 350, 434);
    }

    function dibuja(now) {
      const dt = Math.min(0.05, (now - (v.antes || now)) / 1000); v.antes = now;
      // --- la cabeza de la línea
      const y0 = v.y;
      if (v.anim) {
        const a = v.anim, k = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
        v.y = a.de + (a.a - a.de) * (a.sube ? subida(k) : k * k * (3 - 2 * k));
        if (k >= 1) v.anim = null;
        if (a.sube && y0 > 0 && v.y <= 0) {            // revienta el techo
          v.flash = now;
          esquirlas = Array.from({ length: 34 }, () => ({ x: xb + rnd(-60, 60), y: rnd(-4, 30), vx: rnd(-620, 620), vy: rnd(-700, 650), a: rnd(0, 6.3), w: rnd(-9, 9), s: rnd(9, 34), f: [rnd(0.5, 1), rnd(0.2, 0.7), rnd(0.4, 1)] }));
        }
      }
      v.vel = dt > 0 ? (y0 - v.y) / dt : 0;           // px/s hacia arriba
      v.deriva += dt * 16;
      const cam = camara(v.y), rap = Math.min(1, Math.abs(v.vel) / 5500), tiembla = rap * rap * 9 + Math.max(0, 1 - (now - v.flash) / 450) * 10;
      mundos.forEach(m => { m.style.transform = `translateY(${(-cam).toFixed(1)}px)`; });
      escena.style.transform = tiembla > 0.2 ? `translate(${rnd(-tiembla, tiembla).toFixed(1)}px, ${rnd(-tiembla, tiembla).toFixed(1)}px)` : '';
      const alt = -cam, fondo = alt < 3500 ? mezcla([13, 28, 56], [5, 6, 11], alt / 3500) : mezcla([5, 6, 11], [15, 7, 30], (alt - 9000) / 9000);
      fm.style.background = `rgb(${fondo})`;
      hitos.forEach((h, i) => h.classList.toggle('on', v.y <= ALTURA[i + 1] + 1500));
      g.clearRect(0, 0, 1920, 1080);
      const techo = -cam;                              // dónde cae en pantalla el borde de arriba de la gráfica
      // --- estrellas (solo por encima de la gráfica), estiradas por la velocidad, y la regla de altura
      if (techo > 0) {
        g.save(); g.beginPath(); g.rect(0, 0, 1920, Math.min(1080, techo)); g.clip();
        g.lineCap = 'round';
        for (const e of estrellas) {
          const sy = ((e.y + (alt * 0.4 + v.deriva) * e.z) % 1300 + 1300) % 1300 - 110, largo = Math.abs(v.vel) * e.z * 0.022;
          g.strokeStyle = `rgba(${e.z > 0.7 ? '220,240,255' : '170,190,235'},${(0.25 + 0.75 * e.z) * ss(alt / 500)})`; g.lineWidth = e.r * (0.6 + e.z * 0.7);
          g.beginPath(); g.moveTo(e.x, sy); g.lineTo(e.x, sy - largo - 0.1); g.stroke();
        }
        g.strokeStyle = 'rgba(120,235,215,.28)'; g.lineWidth = 2; g.beginPath();
        for (let m = Math.ceil(cam / 250) * 250; m < cam + 1080 && m < 0; m += 250) { const w = m % 1000 === 0 ? 46 : 20; g.moveTo(40, m - cam); g.lineTo(40 + w, m - cam); g.moveTo(1880, m - cam); g.lineTo(1880 - w, m - cam); }
        g.stroke(); g.restore();
      }
      // --- la brecha del techo y sus grietas
      if (v.y < 0 && techo > -60 && techo < 1140) {
        g.fillStyle = `rgb(${fondo})`; g.beginPath(); brecha.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](xb + x, techo + y)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(40,55,65,.55)'; g.lineWidth = 2; g.beginPath(); grietas.forEach(([a, b, c, d]) => { g.moveTo(xb + a, techo + b); g.lineTo(xb + (a + c) / 2 + 9, techo + (b + d) / 2 - 6); g.lineTo(xb + c, techo + d); }); g.stroke();
      }
      // --- la línea, desde el punto de GPT-6 Astra hasta la cabeza
      if (v.y < Y0 - 0.5) {
        const y1 = Math.min(Y0, cam + 1100), y2 = Math.max(v.y, cam - 20);
        g.lineJoin = 'round'; g.lineCap = 'butt';
        for (const [ancho, color] of [[16, 'rgba(47,224,200,.16)'], [8, 'rgba(47,224,200,.3)'], [3.6, '#12b9b6']]) {
          g.strokeStyle = color; g.lineWidth = ancho; g.beginPath();
          for (let y = y1; ; y -= 14) { const yy = Math.max(y, y2); g.lineTo(lineaX(yy), yy - cam); if (yy <= y2) break; }
          g.stroke();
        }
        // nudos de los hitos alcanzados
        ALTURA.slice(1).forEach(h => { if (v.y > h + 2) return; const sy = h - cam;
          g.strokeStyle = 'rgba(160,255,240,.18)'; g.lineWidth = 2; g.setLineDash([3, 13]); g.beginPath(); g.moveTo(150, sy); g.lineTo(1770, sy); g.stroke(); g.setLineDash([]);
          g.fillStyle = '#eafffb'; g.beginPath(); g.arc(960, sy, 9, 0, 7); g.fill(); g.strokeStyle = 'rgba(47,224,200,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(960, sy, 19, 0, 7); g.stroke(); });
        // la cabeza: un fogonazo que crece con la velocidad
        const hx = lineaX(v.y), hy = v.y - cam, R = 34 + rap * 90, luz = g.createRadialGradient(hx, hy, 0, hx, hy, R);
        luz.addColorStop(0, 'rgba(255,255,255,.95)'); luz.addColorStop(0.18, 'rgba(150,255,240,.7)'); luz.addColorStop(1, 'rgba(47,224,200,0)');
        g.fillStyle = luz; g.beginPath(); g.arc(hx, hy, R, 0, 7); g.fill();
        for (let n = 0; n < rap * 9; n++) chispas.push({ x: hx + rnd(-5, 5), y: v.y + rnd(0, 60), vx: rnd(-170, 170), vy: rnd(80, 520), t: 0, d: rnd(0.25, 0.7) });
      }
      // --- chispas y esquirlas (en coordenadas del mundo: se quedan atrás)
      g.lineCap = 'round';
      chispas = chispas.filter(c => (c.t += dt) < c.d);
      for (const c of chispas) { c.x += c.vx * dt; c.y += c.vy * dt; g.strokeStyle = `rgba(190,255,245,${0.9 * (1 - c.t / c.d)})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(c.x, c.y - cam); g.lineTo(c.x - c.vx * 0.03, c.y - cam - 12); g.stroke(); }
      esquirlas = esquirlas.filter(e => e.y < 1300);
      for (const e of esquirlas) {
        e.vy += 2600 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.a += e.w * dt;
        g.save(); g.translate(e.x, e.y - cam); g.rotate(e.a); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(70,90,100,.7)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-e.s * e.f[0], -e.s * 0.5); g.lineTo(e.s * e.f[2], -e.s * e.f[1]); g.lineTo(e.s * 0.15, e.s * 0.6); g.closePath(); g.fill(); g.stroke(); g.restore();
      }
      const fl0 = 1 - (now - v.flash) / 380;
      if (fl0 > 0) { g.fillStyle = `rgba(255,255,255,${fl0 * 0.75})`; g.fillRect(0, 0, 1920, 1080); }
      // --- imágenes de los hitos, solo mientras están cerca
      if (Math.abs(v.y - ALTURA[1]) < 1500) fluido(now / 1000, dt);
      pila(dt, v.y <= ALTURA[2] + 700);
    }
    const bucle = now => { dibuja(now); v.raf = root.classList.contains('active') && (ctx.paso > 0 || v.anim || esquirlas.length) ? requestAnimationFrame(bucle) : 0; };
    // Lleva la cabeza a la altura del paso i
    ctx.vuela = (i, ya) => {
      const a = ALTURA[Math.max(0, i)];
      if (ya) { v.y = a; v.anim = null; esquirlas = []; chispas = []; }
      else if (a !== v.y) { const sube = a < v.y; v.anim = { de: v.y, a, t0: performance.now(), sube, dur: !sube ? 1800 : v.y >= Y0 - 1 ? 6500 : 4800 }; }
      v.antes = 0;
      if (!v.raf) { if (root.classList.contains('active')) v.raf = requestAnimationFrame(bucle); else dibuja(performance.now()); }
    };
    Deck.onChange(() => {
      const on = root.classList.contains('active');
      if (on && !v.raf && ctx.paso > 0) { v.antes = 0; v.raf = requestAnimationFrame(bucle); }
      else if (!on && v.raf) { cancelAnimationFrame(v.raf); v.raf = 0; }
    });
  }
})();
