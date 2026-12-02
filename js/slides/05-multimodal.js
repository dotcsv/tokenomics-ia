// 05 · Multimodal: una imagen se trocea en parches y cada parche es un token; un vídeo es una imagen
// que avanza en el tiempo, así que se trocea en cubitos (espacio × tiempo), que también son tokens.
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;
  const COLORS = ['c2', 'c5', 'c3', 'c4', 'c1'];
  const HEX = { c1: '#8b7bff', c2: '#2fe0c0', c3: '#ffb648', c4: '#ff5f8f', c5: '#4aa8ff' };
  const cubeColor = (i, j, k) => HEX[COLORS[(i + j * 2 + k * 3) % 5]];

  // Material real (Wikimedia Commons, ver assets/multimodal/CREDITOS.md)
  const IMG = 'assets/multimodal/veleros.jpg', IMG_W = 1280, IMG_H = 743, VIDEO = 'assets/multimodal/playa.webm';

  // Imagen y vídeo comparten rejilla: 6 × 4 celdas de 100 px. El vídeo añade 6 celdas de fondo (el tiempo).
  const W = 600, H = 400, NC = 6, NR = 4, S = 100, NT = 6, DEPTH = NT * S;
  const VG = .12 * (NC - 1) / NC;   // el vídeo, a lo ancho, mide lo mismo que la imagen ya troceada
  const GAP = .12;   // separación de los parches (y escala del vídeo, para que mida lo mismo que la imagen troceada)
  const NPATCH = NC * NR, NCUBE = NPATCH * NT;
  // Todo el fondo del bloque equivale a SPAN segundos de vídeo; las caras laterales guardan TS muestras de ese tiempo
  const SPAN = 5, TS = DEPTH / 2;
  const IK = Math.max(W / IMG_W, H / IMG_H), BW = IMG_W * IK, BH = IMG_H * IK, BX = (BW - W) / 2, BY = (BH - H) / 2;

  let patches = '';
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const n = r * NC + c;
    patches += `<i class="mm-patch" style="--c:var(--${COLORS[n % 5]});background-image:url(${IMG});background-size:${BW.toFixed(1)}px ${BH.toFixed(1)}px;background-position:${(-c * S - BX).toFixed(1)}px ${(-r * S - BY).toFixed(1)}px"><b>T${n + 1}</b></i>`;
  }
  // Cada cubito enseña tres caras: el frente (su trozo de fotograma), y arriba y a la derecha el mismo borde
  // de la imagen visto a lo largo del tiempo
  let cubes = '';
  for (let k = 0; k < NT; k++) for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) {
    cubes += `<div class="mm-cube">`
      + `<i class="f" style="background-image:var(--f${k});background-position:${-i * S}px ${-j * S}px"></i>`
      + `<i class="t" style="background-image:var(--t${j});background-position:${-i * S}px ${-(NT - 1 - k) * S}px"></i>`
      + `<i class="r" style="background-image:var(--s${i});background-position:${-k * S}px ${-j * S}px"></i></div>`;
  }

  Deck.register({
    id: 'multimodal',
    steps: 6,
    html: `
      ${Tpl.head({ n: '05', kicker: 'Multimodal', title: 'También las imágenes y el vídeo son tokens', sub: 'Todo lo que entra en el modelo se trocea primero' })}
      <div class="mm">
        <div class="mm-col mm-img frag" data-in="0" style="--d:400ms">
          <div class="mm-stage"><i class="mm-whole" style="background-image:url(${IMG});background-size:${BW.toFixed(1)}px ${BH.toFixed(1)}px;background-position:${(-BX).toFixed(1)}px ${(-BY).toFixed(1)}px"></i>${patches}</div>
          <p class="mm-cap frag" data-in="2" style="--d:1200ms"><b>Imagen</b> · ${NPATCH} parches → ${NPATCH} tokens</p>
        </div>
        <div class="mm-col mm-vid frag" data-in="3">
          <div class="mm-stage">
            <div class="mm-block">
              <div class="mm-solid">
                <video class="mm-video" muted loop playsinline preload="auto"></video>
                <canvas class="mm-side" width="${TS}" height="${H}"></canvas>
                <canvas class="mm-top" width="${W}" height="${TS}"></canvas>
              </div>
              <div class="mm-cubes">${cubes}</div>
            </div>
            <div class="mm-bar"><i></i></div>
            <span class="mm-axis">tiempo</span>
          </div>
          <p class="mm-cap frag" data-in="5" style="--d:1200ms"><b>Vídeo</b> · espacio × tiempo → ${NCUBE} tokens</p>
        </div>
      </div>`,

    setup(root) {
      const P = [...root.querySelectorAll('.mm-patch')];
      const video = root.querySelector('.mm-video');
      const block = root.querySelector('.mm-block'), C = [...root.querySelectorAll('.mm-cube')];
      const bar = root.querySelector('.mm-bar'), head = bar.firstElementChild, axis = root.querySelector('.mm-axis');
      const vid = root.querySelector('.mm-vid');

      const solid = root.querySelector('.mm-solid'), cubesEl = root.querySelector('.mm-cubes');
      const sideEl = root.querySelector('.mm-side'), topEl = root.querySelector('.mm-top');

      const st = { split: 0, tok: 0, rot: 0, dep: 0, ex: 0 };
      const ctx = { st, vid, playing: false, cubes: false };
      fetch(VIDEO).then(r => r.blob()).then(b => { video.src = URL.createObjectURL(b); }).catch(() => { video.src = VIDEO; });

      // Bloque 3D vivo: el frente es el propio vídeo. Mientras se reproduce, cada instante deja una columna en
      // las caras laterales y una fila en las de arriba, que se van desplazando hacia el fondo: el pasado.
      // Se lleva una cara por cada corte de la rejilla (las interiores solo se ven al abrir el bloque en cubitos).
      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const side = Array.from({ length: NC }, (_, i) => i === NC - 1 ? sideEl : mk(TS, H));
      const top = Array.from({ length: NR }, (_, j) => j === 0 ? topEl : mk(W, TS));
      const src = () => { const vw = video.videoWidth, vh = video.videoHeight, sw = Math.min(vw, vh * W / H); return { x: (vw - sw) / 2, w: sw, h: vh }; };
      // n columnas nuevas por delante (lo que había se corre n hacia el fondo)
      const push = n => {
        const v = src();
        side.forEach((cv, i) => { const c = cv.getContext('2d'); c.drawImage(cv, n, 0); c.drawImage(video, v.x + ((i + 1) * S - 2) * v.w / W, 0, 2, v.h, 0, 0, n, H); });
        top.forEach((cv, j) => { const c = cv.getContext('2d'); c.drawImage(cv, 0, -n); c.drawImage(video, v.x, (j * S + 1) * v.h / H, v.w, 2, 0, TS - n, W, n); });
      };
      // Fotogramas recientes (para el frente de cada capa de cubitos)
      const ring = [];
      const keep = () => {
        const cv = ring.length >= NT * 2 + 2 ? ring.pop().cv : mk(W, H), v = src();
        cv.getContext('2d').drawImage(video, v.x, 0, v.w, v.h, 0, 0, W, H);
        ring.unshift({ cv, at: performance.now() });
      };
      video.addEventListener('loadeddata', () => { push(TS); keep(); }, { once: true });   // de partida, el primer fotograma extruido

      // Al abrir en cubitos se congela todo: cada cara toma su trozo de esas texturas. El aspecto de token
      // (tinte del color, borde y sombreado de la cara) va ya pintado en la textura: así cada cara es una imagen
      // fija, sin filtros ni capas extra, y separar 144 cubitos no cuesta nada al navegador.
      const bake = (name, srcCv, w, h, nx, ny, color, dark) => {
        const cv = mk(w, h), c = cv.getContext('2d'), cw = w / nx, ch = h / ny;
        c.drawImage(srcCv, 0, 0, w, h);
        if (dark) { c.fillStyle = `rgba(4,6,12,${dark})`; c.fillRect(0, 0, w, h); }
        for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
          const col = color(a, b);
          c.globalAlpha = .3; c.fillStyle = col; c.fillRect(a * cw, b * ch, cw, ch);
          c.globalAlpha = .9; c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(a * cw + 1, b * ch + 1, cw - 2, ch - 2);
        }
        block.style.setProperty(name, `url(${cv.toDataURL('image/jpeg', .84)})`);
      };
      ctx.freeze = () => {
        if (video.readyState < 2) return;
        video.pause(); keep();
        const now = performance.now();
        for (let k = 0; k < NT; k++) {
          const want = now - k * (SPAN / NT) * 1000;
          bake('--f' + k, ring.reduce((a, b) => Math.abs(b.at - want) < Math.abs(a.at - want) ? b : a).cv, W, H, NC, NR, (i, j) => cubeColor(i, j, k), 0);
        }
        side.forEach((cv, i) => bake('--s' + i, cv, DEPTH, H, NT, NR, (k, j) => cubeColor(i, j, k), .38));
        top.forEach((cv, j) => bake('--t' + j, cv, W, DEPTH, NC, NT, (i, r) => cubeColor(i, j, NT - 1 - r), .2));
      };
      // Los cubitos se colocan una sola vez por estado y es el navegador quien anima la separación (transición CSS)
      ctx.layout = g => {
        if (ctx.g === g) return;
        ctx.g = g;
        C.forEach((cube, n) => {
          const i = n % NC, j = Math.floor(n / NC) % NR, k = Math.floor(n / NPATCH);
          cube.style.transform = `translate3d(${((i - (NC - 1) / 2) * S * g).toFixed(1)}px,${((j - (NR - 1) / 2) * S * g).toFixed(1)}px,${(-DEPTH / 2 + ((NT - 1) / 2 - k) * S * g).toFixed(1)}px)`;
        });
      };
      ctx.layout(1);
      ctx.play = on => { if (on) { const p = video.play(); p && p.catch(() => {}); } else video.pause(); };

      const whole = root.querySelector('.mm-whole');
      function draw() {
        // Imagen: los parches se separan y, sin moverse del sitio, se convierten en tokens (color, borde y nombre)
        const gap = 1 + GAP * E.outCubic(st.split);
        // (la imagen entera por debajo tapa las juntas mientras aún no se ha troceado)
        whole.style.opacity = st.split > .001 ? 0 : 1;
        P.forEach((p, n) => {
          const c = n % NC, r = Math.floor(n / NC);
          p.style.transform = `translate(${((c - (NC - 1) / 2) * S * gap).toFixed(1)}px,${((r - (NR - 1) / 2) * S * gap).toFixed(1)}px)`;
          p.style.setProperty('--tk', E.inOutCubic(clamp(st.tok * 1.8 - (n / NPATCH) * .8)).toFixed(3));
          p.style.borderRadius = (st.split * 10).toFixed(1) + 'px';
        });
        // Vídeo: gira sin dejar de reproducirse y va ganando fondo (el tiempo que pasa); después se abre en cubitos
        const rot = E.inOutCubic(clamp(st.rot)), dep = clamp(st.dep), ex = E.inOutCubic(clamp(st.ex));
        bar.style.opacity = 1 - clamp(st.rot * 4);
        axis.style.opacity = clamp(st.rot * 2 - 1);
        const hide = ((1 - dep) * 100).toFixed(2);
        sideEl.style.clipPath = `inset(0 ${hide}% 0 0)`; topEl.style.clipPath = `inset(${hide}% 0 0 0)`;
        block.style.transform = `scale(${(1 + VG - rot * (.16 + VG + .22 * dep) - .07 * ex).toFixed(3)}) rotateX(${(-18 * rot).toFixed(2)}deg) rotateY(${(-36 * rot).toFixed(2)}deg) translateZ(${(dep * DEPTH / 2).toFixed(1)}px)`;
      }
      draw();

      // Mientras se reproduce: barra de progreso, columnas nuevas en las caras y fotogramas recientes.
      // Si la diapositiva deja de verse, el vídeo se para.
      let last = performance.now(), acc = 0, kept = 0;
      (function tick(now) {
        requestAnimationFrame(tick);
        const dt = Math.min(.1, (now - last) / 1000); last = now;
        if (!ctx.playing) return;
        if (!root.classList.contains('active')) { ctx.playing = false; video.pause(); return; }
        if (video.readyState < 2) return;
        if (video.duration) head.style.transform = `scaleX(${(video.currentTime / video.duration).toFixed(4)})`;
        acc += dt * TS / SPAN;
        const n = Math.floor(acc);
        if (n >= 1) { acc -= n; push(n); }
        if (now - kept > (SPAN / NT) * 500) { kept = now; keep(); }
      })(last);

      ctx.draw = draw;
      ctx.tw = Anim.controller('multimodal', st, draw);
      return ctx;
    },

    go(ctx, s, { instant }) {
      const tw = ctx.tw(instant);
      // El vídeo sigue en marcha mientras gira y crece (pasos 3 y 4); se congela al abrirse en cubitos
      // (al volver desde los cubitos, el vídeo espera a que se junten antes de seguir)
      const back = ctx.cubes && s === 4 && !instant;
      ctx.playing = (s === 3 || s === 4) && !instant && !back;
      clearTimeout(ctx.resume);
      if (back) ctx.resume = setTimeout(() => { ctx.playing = true; ctx.play(true); }, 2200);
      if (s >= 5 && !ctx.cubes) ctx.freeze();
      ctx.cubes = s >= 5;
      ctx.vid.classList.toggle('cubes', ctx.cubes);
      ctx.layout(ctx.cubes ? 1.3 : 1);
      ctx.play(ctx.playing);
      tw('split', { split: s >= 1 ? 1 : 0 }, { duration: 1100, easing: E.linear });
      tw('tok', { tok: s >= 2 ? 1 : 0 }, { duration: 1800, easing: E.linear });
      // (al retroceder del bloque 3D al vídeo plano: primero pierde fondo y, al final, deshace el giro)
      const unrot = !instant && s === 3 && ctx.st.dep > .5;
      tw('rot', { rot: s >= 4 ? 1 : 0 }, { duration: 2200, delay: unrot ? SPAN * 1000 + 300 - 2200 : 0, easing: E.linear });
      // el fondo crece al ritmo real del vídeo: SPAN segundos para llegar al final
      tw('dep', { dep: s >= 4 ? 1 : 0 }, { duration: s === 4 || unrot ? SPAN * 1000 : s > 4 ? 500 : 700, delay: s === 4 ? 300 : 0, easing: E.linear });
      tw('ex', { ex: s >= 5 ? 1 : 0 }, { duration: 1700, delay: s >= 5 ? 400 : 0, easing: E.linear });
      ctx.draw();
    },
  });
})();
