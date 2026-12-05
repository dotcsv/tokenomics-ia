// 02 · «Una ventana al mundo»: la página de YouTube de un vídeo de DotCSV, pero el reproductor es una ventana a un diorama.
//
// La interfaz copia las medidas de la página real (a 1536 px de ancho, ampliada ×1,25 para llenar la diapositiva) y los datos
// son los del canal a 4 de diciembre de 2026: títulos, portadas, visualizaciones, fechas y suscriptores (sacados con yt-dlp).
//
// El diorama se pinta con WebGL a partir de UN fotograma (segundo 3 del vídeo): una caja 3D cuya boca es el hueco del
// reproductor, con el estudio (sin Carlos) en la pared del fondo y Carlos recortado a media caja; ver diorama() más abajo.
// Entra como el espacio de la demo de Wii de la diapositiva anterior (retícula verde y dianas, a pantalla completa); después la
// cámara retrocede, ese espacio queda encerrado en el reproductor y se dibuja YouTube alrededor; al final se vuelve el estudio.
// El punto de vista panea solo, y sigue al ratón si se mueve. Los mapas de profundidad (blanco = cerca) salen de
// Depth Anything v2: assets/yt-*-prof.png.
(() => {
  const HOY = new Date(2026, 11, 4);
  // id | fecha | visualizaciones | duración (s) | título
  const VIDEO = ['0VKqY8af-OA', '20250923', 187747, 1318, 'Los Agentes Autónomos YA PIENSAN durante HORAS... ¿Qué va a pasar?'];
  const LIKES = '9,8 K', SUBS = '921 K suscriptores';
  const OTROS = [
    ['GOhMh__Z4xI', '20260406', 202601, 1062, '¿Puede la IA Generar NUEVO CONOCIMIENTO CIENTÍFICO?'],
    ['p_S6NIEfu-U', '20250213', 208316, 1468, '¿Qué es la AGI? ¿Cuándo llegará la INTELIGENCIA ARTIFICIAL GENERAL?'],
    ['jPmrIh8uLzw', '20240929', 292331, 1377, 'Camino a las IAs con RAZONAMIENTO SOBREHUMANO | Análisis completo'],
    ['Ye7cERMKZDY', '20240804', 377453, 1679, '¡EMPIEZA A USAR la IA GRATIS en tu PC! 👉 3 Herramientas que DEBES CONOCER'],
    ['VjZ51nIcy1I', '20240701', 276836, 1469, '¡La Investigación MÁS IMPORTANTE que Explica el INTERIOR de una IA!'],
    ['4hUop8jWPJE', '20240602', 214661, 1561, 'GPT4o - La Gran Apuesta de OpenAI por la MULTIMODALIDAD'],
    ['nubNmOQLgxQ', '20240304', 420268, 1433, 'SORA: Análisis Completo - ¡Es un simulador de mundos!'],
    ['SGEUGEGghqQ', '20230502', 945293, 1090, 'ChatGPT usando nuestras VOCES CLONADAS (Tutorial incluido) feat. La Hiperactina'],
  ];
  const fecha = s => new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
  const hace = s => {
    const m = Math.floor((HOY - fecha(s)) / 864e5 / 30.44);
    return m < 12 ? `hace ${m} ${m === 1 ? 'mes' : 'meses'}` : `hace ${Math.floor(m / 12)} ${m < 24 ? 'año' : 'años'}`;
  };
  const vistas = n => `${Math.round(n / 1000)} K visualizaciones`;
  const dur = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const svg = (d, o = '') => `<svg viewBox="0 0 24 24" ${o}>${d}</svg>`;
  const line = d => svg(d, 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"');
  const fill = d => svg(d, 'fill="currentColor"');
  const I = {
    menu: line('<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>'),
    search: line('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5l-5.3-5.3"/>'),
    mic: fill('<path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zm7 9h-1.5a5.5 5.5 0 01-11 0H5a7 7 0 006.250 6.960V22h1.5v-3.040A7 7 0 0019 12z"/>'),
    plus: line('<path d="M12 5v14M5 12h14"/>'),
    bell: line('<path d="M6.5 17v-6a5.5 5.5 0 0111 0v6l1.5 1.5h-14zM10 20.5a2 2 0 004 0"/>'),
    play: fill('<path d="M7 4.5v15l12.5-7.5z"/>'),
    next: fill('<path d="M5 5v14l10-7zM17 5h2.2v14H17z"/>'),
    vol: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
    cc: svg('<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.5 10.3a2.2 2.2 0 100 3.4M16.5 10.3a2.2 2.2 0 100 3.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
    cog: line('<circle cx="12" cy="12" r="2.8"/><path d="M12 3.5l1.3 2.3 2.6-.500 .900 2.5 2.5.900-.500 2.6L21 12l-2.2 1.2.500 2.6-2.5.900-.900 2.5-2.6-.500L12 20.5l-1.3-1.8-2.6.500-.900-2.5-2.5-.900.5-2.6L3 12l2.2-1.2-.500-2.6 2.5-.900.9-2.5 2.6.500z"/>'),
    mini: line('<rect x="3" y="5.5" width="18" height="13" rx="2"/><rect x="12" y="11.5" width="7" height="5" rx=".800" fill="currentColor"/>'),
    theater: line('<rect x="3" y="6.5" width="18" height="11" rx="2"/>'),
    full: line('<path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5"/>'),
    like: line('<path d="M7.5 10.5v9.5H4.5v-9.5zM7.5 10.5l3.8-7.3a2.3 2.3 0 012.7 2.9l-.800 3.9h5a2 2 0 012 2.4l-1.2 5.9a2 2 0 01-2 1.7H7.5"/>'),
    dislike: line('<path d="M16.5 13.5V4h3v9.5zM16.5 13.5l-3.8 7.3a2.3 2.3 0 01-2.7-2.9l.800-3.9h-5a2 2 0 01-2-2.4l1.2-5.9a2 2 0 012-1.7h9.5"/>'),
    share: line('<path d="M13.5 5.5l7 6.5-7 6.5v-3.8c-4.5 0-7.5 1.3-9.5 4.3.300-5.5 3.5-9.3 9.5-9.8z"/>'),
    down: line('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>'),
    dots: fill('<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>'),
    check: svg('<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#0f0f0f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  };
  const card = ([id, f, v, d, t]) => `<div class="yt-card"><span class="yt-th"><img src="assets/yt/${id}.jpg" alt=""><em>${dur(d)}</em></span>
    <div><h4>${t}</h4><p>Dot CSV <i class="yt-ok">${I.check}</i></p><p>${vistas(v)} · ${hace(f)}</p></div></div>`;
  const [, vf, vv, vd, vt] = VIDEO;
  const larga = fecha(vf).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  Deck.register({
    id: 'youtube',
    steps: 2,
    title: 'Una ventana al mundo',
    html: `
      <div class="yt"><div class="yt-page">
        <header class="yt-top">
          <span class="yt-ib">${I.menu}</span>
          <span class="yt-logo"><svg viewBox="0 0 29 20"><rect width="29" height="20" rx="5.5" fill="#f03"/><path d="M11.5 5.7v8.6l7.5-4.3z" fill="#fff"/></svg><b>YouTube</b><sup>ES</sup></span>
          <div class="yt-search"><span>indistinguible de la magia</span><em>${I.search}</em></div>
          <span class="yt-ib yt-round">${I.mic}</span>
          <span class="yt-sp"></span>
          <span class="yt-crear">${I.plus}Crear</span>
          <span class="yt-ib yt-bell">${I.bell}<u>9+</u></span>
          <img class="yt-av" src="assets/yt/avatar.png" alt="">
        </header>
        <main class="yt-main">
          <div class="yt-player">
            <img class="yt-poster" src="assets/yt-poster.jpg" alt="Carlos en su estudio">
            <div class="yt-ctl">
              <div class="yt-bar"><i></i></div>
              <div class="yt-btns">${I.play}${I.next}${I.vol}<span class="yt-time">0:03 / ${dur(vd)}</span><span class="yt-sp"></span>${I.cc}${I.cog}${I.mini}${I.theater}${I.full}</div>
            </div>
          </div>
          <h1 class="yt-title">${vt}</h1>
          <div class="yt-owner">
            <img src="assets/yt/avatar.png" alt="">
            <div class="yt-ch"><b>Dot CSV <i class="yt-ok">${I.check}</i></b><span>${SUBS}</span></div>
            <span class="yt-sub">Suscribirse</span>
            <span class="yt-sp"></span>
            <span class="yt-seg"><span>${I.like}${LIKES}</span><span>${I.dislike}</span></span>
            <span class="yt-pill">${I.share}Compartir</span>
            <span class="yt-pill">${I.down}Descargar</span>
            <span class="yt-pill yt-only">${I.dots}</span>
          </div>
          <div class="yt-desc"><b>${vv.toLocaleString('es-ES')} visualizaciones&nbsp;&nbsp;${larga}</b>
            <p>En los últimos días hemos visto varias IAs trabajar durante horas para vencer en las competiciones de programación y matemáticas más exigentes. Nos encontramos en un punto de inflexión en el que los grandes laboratorios como Google, OpenAI, Anthropic y demás buscarán alargar el horizonte de trabajo de estos sistemas, para resolver problemas aún más complejos. ¿Es esto posible?</p></div>
        </main>
        <aside class="yt-side">
          <div class="yt-chips"><span class="on">Todos</span><span>De Dot CSV</span><span>Inteligencia artificial</span><span>Relacionados</span></div>
          ${OTROS.map(card).join('')}
        </aside>
        <canvas class="yt-gl" width="2560" height="1440"></canvas>
        <canvas class="yt-gl yt-gl2" width="2560" height="1440"></canvas>
        <svg class="yt-wire" viewBox="0 0 1536 864"></svg>
      </div></div>`,

    setup(root) {
      const canvas = root.querySelector('.yt-gl');
      const view = diorama(canvas, { fondo: 'assets/yt-fondo.jpg', fondoProf: 'assets/yt-fondo-prof.png', carlos: 'assets/yt-carlos.webp', carlosProf: 'assets/yt-carlos-prof.png' });
      // Segunda capa, por encima de los controles del reproductor: solo las dianas que se salen de la pantalla
      const view2 = diorama(root.querySelector('.yt-gl2'), { capa: 1 });
      if (!view || !view2) return {};
      // Punto de vista: paneo automático lento; si se mueve el ratón sobre la diapositiva, lo sigue unos segundos
      const eye = { x: 0, y: 0 }, mouse = { x: 0, y: 0, t: -1e9 };
      // wii: 1 = el túnel de retícula verde con dianas, 0 = el estudio · pop: 1 = las dianas cercanas se salen de la ventana
      // deep: cuántas veces más hondo que la caja del estudio es el túnel · bt0: cuándo empezó a construirse el túnel
      const ctx = { cur: { wii: 1, pop: 1, deep: view.DEEP, round: 0, tr: 0 }, goal: { wii: 1, pop: 1, deep: view.DEEP, round: 0, tr: 0 }, bt0: Infinity, root, DEEP: view.DEEP };
      const { cur, goal } = ctx;
      root.addEventListener('pointermove', e => {
        const r = root.getBoundingClientRect();
        mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1; mouse.t = performance.now();
      });
      // El vídeo de la diapositiva anterior sigue en marcha encima de esta: lo colocamos donde caería un plano que se aleja por
      // el túnel (misma perspectiva que el WebGL) y lo vamos apagando. Al terminar se suelta y se queda solo el túnel.
      const prev = () => document.getElementById('ventana-3d');
      ctx.carry = on => {
        const pv = prev(); if (!pv) return;
        if (on === pv.classList.contains('yt-carry')) return;
        pv.classList.toggle('yt-carry', on);
        if (!on) {
          const box = pv.querySelector('.mg-yt'); box.style.transform = box.style.opacity = '';
          if (!pv.classList.contains('active')) pv.querySelector('.mg-yt-slot').innerHTML = '';
        }
      };
      // Dentro de YouTube: el túnel encajado en el reproductor y la página dibujada alrededor (lo pinta el CSS con .yt-in)
      // El estudio (paso 1) no entra hasta que la cámara ha llegado y el marco de YouTube está montado, aunque se pida antes.
      ctx.sync = now => {
        const on = view.llega((now - ctx.bt0) / 1000);
        if (on !== root.classList.contains('yt-in')) { root.classList.toggle('yt-in', on); ctx.ytAt = ctx.bt0 < 0 ? -1e9 : now; }
        const est = ctx.step >= 1 && on && now - ctx.ytAt > 2400;
        goal.round = on ? 1 : 0; goal.wii = est ? 0 : 1; goal.deep = est ? 1 : view.DEEP; goal.tr = est ? view.TT : 0;
        root.classList.toggle('yt-est', est);
      };
      let raf = 0, t0 = 0, antes = 0;
      const frame = now => {
        raf = requestAnimationFrame(frame);
        if (!t0) t0 = now;
        const dt = Math.min(0.05, (now - (antes || now)) / 1000); antes = now;
        const t = (now - t0) / 1000;
        // Durante el travelling manda la cámara (ni paneo ni ratón). Al llegar, el paneo arranca desde donde ella se ha quedado y en su mismo sentido.
        const bt = Math.max(0, (now - ctx.bt0) / 1000), c = view.cam(bt), fin = view.cam(1e9);
        const tp = Math.max(0, bt - view.VIAJE), tpe = tp * tp / (tp + 3);
        const k = Math.min(1, Math.max(0, 1 - (now - mouse.t - 2500) / 1500)) * Math.min(1, tp / 2);   // 1 = manda el ratón, 0 = paneo solo
        const ax = Math.sin(Math.asin(fin.ex) + tpe * 2 * Math.PI / 17), ay = Math.sin(Math.asin(fin.ey / 0.5) + tpe * 2 * Math.PI / 25) * 0.5;
        if (ctx.bt0 > 0 && c.k0 < 1) { eye.x = c.ex; eye.y = c.ey; }
        else { eye.x += (ax * (1 - k) + mouse.x * k - eye.x) * 0.05; eye.y += (ay * (1 - k) + mouse.y * k - eye.y) * 0.05; }
        cur.tr = goal.tr > cur.tr ? Math.min(goal.tr, cur.tr + dt) : Math.max(goal.tr, cur.tr - dt * 1.8);   // la transición al estudio va a su tiempo (y se deshace algo más rápido)
        cur.wii += (goal.wii - cur.wii) * 0.05; cur.pop += (goal.pop - cur.pop) * 0.05; cur.deep += (goal.deep - cur.deep) * 0.045; cur.round += (goal.round - cur.round) * 0.04;
        // Todo seguido y en el mismo paso: antes de que la cámara frene al final del túnel, enlaza con el retroceso hasta la página de YouTube
        ctx.sync(now);
        const st = { ...cur, bt, time: t };
        const v = view.draw(eye.x, eye.y, st); view2.draw(eye.x, eye.y, { ...st, capa: 1 });
        const page = root.querySelector('.yt-page');
        if (ctx.bt0 > 0 && c.k0 < 1) {         // la página (la boca del túnel) va donde la ve esa misma cámara, sin transición CSS aparte
          const S = 1.8084 * c.zoom;
          page.style.transition = 'none'; page.style.transform = `scale(${S.toFixed(5)}) translate(${(c.px / S - 555).toFixed(2)}px, ${(c.py / S - 378.75).toFixed(2)}px)`;
        } else if (page.style.transform) page.style.transform = page.style.transition = '';
        const pv = prev();
        if (v && pv && pv.classList.contains('yt-carry')) {
          if (v.a <= 0) ctx.carry(false);
          else { const box = pv.querySelector('.mg-yt'); box.style.transform = `translate(${(v.x + c.px - 960).toFixed(2)}px, ${(v.y + c.py - 540).toFixed(2)}px) scale(${v.f.toFixed(4)})`; box.style.opacity = v.a.toFixed(3); }
        }
      };
      Deck.onChange(() => {
        const on = root.classList.contains('active');
        if (on && !raf) { t0 = 0; antes = 0; raf = requestAnimationFrame(frame); }
        else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
        if (!on) ctx.carry(false);
      });
      return ctx;
    },
    // −1: sigue el vídeo antiguo, a pantalla completa · 0: la cámara retrocede por el túnel de la demo, que se va dibujando; el vídeo se aleja
    // y se apaga, y sin parar el túnel queda dentro del reproductor mientras YouTube se dibuja alrededor · 1: se vuelve el estudio
    go(ctx, step, { instant }) {
      if (!ctx.goal) return;
      const { goal, cur, root } = ctx;
      ctx.step = step;
      if (step < 0) { ctx.bt0 = Infinity; if (root.classList.contains('active')) ctx.carry(true); }
      else if (step === 0 && !instant && ctx.bt0 === Infinity) ctx.bt0 = performance.now();
      else if (instant || ctx.bt0 === Infinity) { ctx.bt0 = -1e9; ctx.carry(false); }
      ctx.sync(performance.now());
      if (instant) Object.assign(cur, goal);
      if (step <= 0 || !root.querySelector('.yt-wire').childElementCount) wires(root);
    },
  });

  // El esqueleto de la página en alambre verde: un rectángulo por pieza de la interfaz, medido sobre la página real.
  // Se traza (del reproductor hacia fuera) mientras la cámara retrocede, y después la interfaz de verdad lo sustituye.
  function wires(root) {
    const page = root.querySelector('.yt-page'), svg = root.querySelector('.yt-wire'), pr = page.getBoundingClientRect(), k = 1536 / pr.width;
    if (!pr.width) return;
    const pl = root.querySelector('.yt-player').getBoundingClientRect(), cx = (pl.left + pl.width / 2 - pr.left) * k, cy = (pl.top + pl.height / 2 - pr.top) * k;
    const sel = '.yt-player, .yt-top > .yt-ib, .yt-logo, .yt-search, .yt-crear, .yt-av, .yt-title, .yt-owner > img, .yt-ch, .yt-sub, .yt-seg, .yt-pill, .yt-desc, .yt-chips span, .yt-th, .yt-card h4, .yt-card p';
    svg.innerHTML = [...page.querySelectorAll(sel)].map(el => {
      const r = el.getBoundingClientRect(), x = (r.left - pr.left) * k, y = (r.top - pr.top) * k, w = r.width * k, h = r.height * k;
      if (w < 2 || h < 2) return '';
      const rx = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      const d = Math.hypot(x + w / 2 - cx, y + h / 2 - cy) / 900;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" pathLength="1" style="--d:${(d * 0.75).toFixed(2)}s"/>`;
    }).join('');
  }

  // ---- Diorama: una caja 3D cuya boca es exactamente el hueco del reproductor (WebGL2).
  // Como la demo del mando de Wii: la ventana es fija y lo que cambia es desde dónde se mira (proyección fuera de eje), así que
  // las cuatro esquinas de la caja nacen en las cuatro esquinas del reproductor y fugan hacia la pared del fondo.
  //   · paredes, techo y suelo: prolongan los colores del borde de la foto del estudio, con una retícula tenue que marca la fuga
  //   · pared del fondo: la foto del estudio (sin Carlos) con relieve; sus bordes quedan cosidos a las aristas de la caja
  //   · Carlos: a media caja, recortado y con relieve propio (micro y manos más cerca que la cara)
  // Unidades: la ventana mide 2 × 2·H y está en z = 0; la caja llega hasta z = −D; el ojo está en z = +EZ.
  // Devuelve { draw(ex, ey) } con el punto de vista en −1…1, o null si no hay WebGL.
  function diorama(canvas, src) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    // El lienzo cubre la página entera de YouTube (1536 × 864) y es transparente; la ventana de la caja es el hueco del reproductor
    // (24, 80, 1062 × 597). Así lo que sobresale de la ventana hacia el público se pinta por encima de la interfaz.
    const WIN = [(24 + 531) / 768 - 1, 1 - (80 + 298.5) / 432, 1062 / 1536, 597 / 864];   // centro y semitamaño, en coordenadas del lienzo
    const H = 9 / 16, D = 1.5, EZ = 2.4, DEEP = 2.8, VIAJE = 7, LARGO = 2, FUERA = EZ * (1.8084 / 1.25 - 1);   // FUERA: lo que la cámara sigue retrocediendo ya fuera del túnel, hasta ver la página de YouTube entera ·   // VIAJE: segundos que dura el retroceso de la cámara · LARGO: cuántos túneles de largo recorre
    const EYE = [0.78, 0.2, 0.05];     // cuánto se mueve el ojo a los lados y en vertical (y su altura de reposo)
    const CARLOS = { z: -0.62, r: 0.55, d0: 0.42 };   // dónde está, cuánto relieve tiene y qué profundidad queda en su plano
    const FONDO = { z: -D, r: 0.5, d0: 0 };          // la pared del fondo: lo cercano de la foto sobresale hacia delante
    const SUELO = [0.42, 0.43, 0.62];                // color de la mesa en la foto: el suelo de la caja es su tablero
    const sh = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn('diorama:', gl.getShaderInfoLog(o)); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
      precision highp float; precision highp int;
      in vec3 aP; in vec2 aUv;
      uniform sampler2D uDepth; uniform vec3 uEye, uT; uniform vec2 uAx; uniform vec4 uWin; uniform float uZ, uR, uD0, uGlue, uH, uFar, uBack, uTr, uDeep, uLen, uZf, uFlip, uSpin, uRod; uniform int uMode;
      out vec2 vUv; out vec3 vP;
      void main() {
        vec3 P = aP;
        if (uMode == 0) P.z = mix(uZf, -uBack * uLen, -aP.z / uBack);   // (uZf: lo que las paredes siguen por delante de la ventana, hacia la cámara)
                 // paredes: el túnel se estira o se encoge
        else if (uMode == 1) {                 // lámina con relieve: la z sale del mapa de profundidad
          float d = texture(uDepth, aUv).r, g = 1.0;
          if (uGlue > 0.5) { vec2 e = min(aUv, 1.0 - aUv); g = smoothstep(0.0, 0.07, min(e.x, e.y)); }
          P.z = uZ + (d - uD0) * uR * g;
        }
        else if (uMode == 2) P = uT + vec3(aP.x * uSpin, aP.y, 0.0) * uTr * 1.8;                          // diana (con margen para su halo)
        else P = vec3(uT.xy + uAx * aP.x, mix(uT.z, min(uT.z, -uBack * uDeep), aP.z * uRod));                 // su varilla hasta el fondo
        if (uFlip > 0.5) P.y = -2.0 * uH - P.y;                                             // reflejo en el suelo
        float w = uEye.z - P.z;                // proyección sobre el plano de la ventana vista desde el ojo
        vec2 s = uEye.xy * w + (P.xy - uEye.xy) * uEye.z;
        gl_Position = vec4(uWin.x * w + uWin.z * s.x, uWin.y * w + uWin.w * s.y / uH, uMode >= 2 ? 0.0 : (((3.0 - P.z - (uMode == 1 ? 0.04 : 0.0)) / (uFar + 3.0)) * 2.0 - 1.0) * w, w);   // las láminas ganan por poco a la pared que tienen justo detrás (si no, parpadea en negro)
        vUv = aUv; vP = P;
      }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; in vec2 vUv; in vec3 vP;
      uniform sampler2D uColor; uniform int uMode, uWall; uniform vec3 uFloor, uLight; uniform vec3 uL[10]; uniform float uLi[10];
      uniform float uWii, uA, uBack, uDeep, uPlane, uShift, uTime, uFog, uClip, uRad, uBlur, uLen, uWave, uRim, uRev; uniform int uKind; uniform vec4 uBox; out vec4 o;
      void main() {
        if (uClip > 0.5) {                     // todo lo de dentro se recorta al hueco (redondeado) del reproductor
          vec2 pq = abs(gl_FragCoord.xy - uBox.xy) - uBox.zw + uRad;
          if (length(max(pq, 0.0)) + min(max(pq.x, pq.y), 0.0) - uRad > 0.0) discard;
        }
        if (uMode == 1) {
          vec4 tx = texture(uColor, vUv);
          if (uKind == 0) {                    // la foto del estudio se monta por losetas, del centro hacia fuera; cada una entra encendida y se asienta
            vec2 n = vec2(16.0, 9.0), cell = floor(vUv * n), cc = (cell + 0.5) / n - 0.5, f = abs(fract(vUv * n) - 0.5) * 2.0;
            float dl = length(cc * vec2(1.0, 0.5625)) * 1.6 + fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) * 0.18;
            float k = clamp((uRev * 1.9 - dl) / 0.45, 0.0, 1.0), m = max(f.x, f.y);
            if (m > k * 1.02) discard;
            float borde = smoothstep(k - 0.16, k, m) * (1.0 - k);
            o = vec4(tx.rgb * (1.0 + 1.6 * (1.0 - k) * (1.0 - k)) + vec3(0.35, 1.0, 0.92) * ((1.0 - k) * 0.55 + borde * 1.4), 1.0) * uA;
          } else {                             // Carlos se materializa de abajo arriba: primero un holograma verde a rayas, y una línea de luz lo va volviendo real
            float y = 1.0 - vUv.y, fr = uRev * 1.4 - 0.3, hecho = smoothstep(fr, fr - 0.025, y);
            float holo = smoothstep(fr + 0.3, fr, y) * (1.0 - hecho), banda = exp(-abs(y - fr) * 70.0) * step(uRev, 0.999);
            float raya = 0.55 + 0.45 * sin(vUv.y * 700.0 - uTime * 9.0), lum = dot(tx.rgb, vec3(0.4));
            o = vec4(tx.rgb * hecho + vec3(0.3, 1.0, 0.75) * (lum * 1.6 + 0.2 * tx.a) * raya * holo * 0.8 + vec3(0.75, 1.0, 0.95) * banda * tx.a * 1.3, tx.a * max(hecho, max(holo * 0.7, banda))) * uA;
          }
          if (o.a < 0.004) discard; return;
        }
        if (uMode == 2) {                      // diana: disco algo abombado, iluminado, con brillo y halo
          vec2 p = (vUv * 2.0 - 1.0) * 1.8; float d = length(p), w = max(fwidth(d) * 1.5, uBlur * 0.42), disc = 1.0 - smoothstep(1.0 - w, 1.0 + uBlur * 0.42, d);   // uBlur: reflejo desenfocado
          vec3 base = mix(vec3(1.0, 0.97, 0.92), vec3(0.86, 0.07, 0.06), smoothstep(-1.0, 1.0, sin(d * 5.0 * 3.14159265) / max(fwidth(d) * 12.0, uBlur * 1.6)));
          vec3 N = normalize(vec3(p * 0.55, 1.0)), L = normalize(uLight);
          float dif = max(dot(N, L), 0.0), spec = pow(max(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 28.0) * (1.0 - uBlur);
          vec3 col = base * (0.62 + 0.75 * dif) + spec * 0.65;
          col *= 1.0 - 0.35 * smoothstep(0.82, 1.0, d);
          float halo = exp(-max(d - 1.0, 0.0) * 3.4) * 0.55 * smoothstep(1.8, 1.4, d) * (1.0 - disc);
          o = vec4((col * disc + vec3(1.0, 0.55, 0.42) * halo) * uFog * uA, disc * uA); return;
        }
        if (uMode == 3) { float a = (1.0 - abs(vUv.x * 2.0 - 1.0)) * (1.0 - vUv.y * 0.92) * uA; o = vec4(vec3(0.85, 1.0, 0.92) * a, a * 0.85); return; }   // con alfa: sobre la página (capa de encima) un color sin alfa no se ve
        float s = vUv.x, t = vUv.y;            // paredes: s a lo largo de la arista del fondo · t: 0 en la ventana, 1 en el fondo
        vec3 c = vec3(0.0); float n = 9.0; vec2 q;
        if (uWall == 0) { c = textureLod(uColor, vec2(0.012, s), 7.0).rgb; n = 5.0; }
        else if (uWall == 1) { c = textureLod(uColor, vec2(0.988, s), 7.0).rgb; n = 5.0; }
        else if (uWall == 2) { c = textureLod(uColor, vec2(s, 0.012), 7.0).rgb; }
        else if (uWall == 3) { c = mix(uFloor, textureLod(uColor, vec2(s, 0.985), 6.0).rgb, 0.3); }
        if (uWall == 4) { q = vec2(s * 9.0, t * 5.0); t = 1.0; } else q = vec2(s * n, (-vP.z + uShift) * 7.0 / uBack);   // 4: la pared del fondo · uShift: la retícula corre mientras la cámara viaja
        vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); float gm = min(g.x, g.y);
        // --- el estudio: colores del borde de la foto, más oscuro cerca de la ventana, retícula tenue y aristas marcadas
        float shade = mix(0.3, 1.0, t * t * (3.0 - 2.0 * t)), line = 1.0 - min(gm, 1.0);
        vec2 e = vec2(min(s, 1.0 - s) * n, (1.0 - vUv.y) * 7.0 * uDeep) / fwidth(q);
        float edge = uWall == 4 ? 0.0 : 1.0 - smoothstep(0.0, 2.2, min(e.x, e.y));
        vec3 estudio = c * shade + vec3(0.35, 1.0, 0.92) * (line * 0.2 * mix(0.5, 1.0, t) + edge * 0.55);
        // --- la demo: túnel de retícula verde con niebla; lo iluminan las dianas, y una onda de luz lo recorre hacia el fondo
        // El trazado va por delante del plano del vídeo (fr0) y se pierde en la niebla tras él: a los lados del vídeo se ve seguir el túnel, no franjas negras
        float depth = -vP.z, total = uBack * uDeep, fr0 = uPlane, front = fr0 + 3.0 * smoothstep(0.0, 0.7, fr0), tras = exp(-max(depth - fr0, 0.0) * 0.6);
        float fog = exp(-max(depth, 0.0) * 0.8) * tras;
        // Trazado por orden: cada línea que va hacia el fondo crece con el frente a su propio ritmo; cada anillo se traza
        // recorriendo la pared cuando el frente lo alcanza
        float li = floor(q.x + 0.5), fl = front - fract(sin(li * 12.9898 + float(uWall) * 4.1) * 43758.5453) * 0.9;
        float mx = smoothstep(0.0, 0.12, fl - depth), my = smoothstep(0.0, 0.06, (front - depth) / 0.8 - s);
        float core = max((1.0 - smoothstep(0.6, 1.7, g.x)) * mx, (1.0 - smoothstep(0.6, 1.7, g.y)) * my);
        float glow = max(exp(-g.x * 0.3) * mx, exp(-g.y * 0.3) * my) * 0.32;   // niebla: todo se apaga hacia el fondo, que queda negro
        float reveal = smoothstep(0.0, 0.3, front - depth) * tras, flash = exp(-abs(fr0 - depth) * 5.0) * step(fr0, total - 0.02) * smoothstep(0.0, 0.3, fr0) * 0.7;
        float pulse = exp(-pow((mod(uTime * 1.2, total + 4.0) - depth) * 2.0, 2.0)) * 0.7;
        vec3 lit = vec3(0.0);
        for (int i = 0; i < 10; i++) { vec3 dl = uL[i] - vP; lit += uLi[i] / (1.0 + dot(dl, dl) * 30.0); }
        vec3 green = vec3(0.2, 1.0, 0.4), fill = uWall == 4 ? vec3(0.0) : vec3(0.0, 0.085, 0.06);
        vec3 wii = fill * fog * 1.3 * reveal + green * (core + glow) * fog * 1.15 * (1.0 + pulse)
          + green * flash * (0.12 + core * 1.6)
          + (fill * 7.0 + green * core * 0.9 + vec3(0.07, 0.055, 0.05)) * lit * reveal * (0.25 + 0.75 * fog);
        wii *= 1.0 - smoothstep(0.45, 0.95, depth / (uBack * uLen));   // el túnel se funde a negro antes de llegar a la pared del fondo: sin corte
        if (uWall == 4) wii = vec3(0.0);       // al fondo del túnel no hay nada: negro
        // Paso al estudio: una onda de luz recorre el túnel desde la ventana hasta el fondo; por donde pasa, la retícula se vuelve pared
        float u = depth / (uBack * uDeep), dw = (u - uWave) * uBack * uDeep, wl = smoothstep(-0.05, 0.05, dw);
        float rim = exp(-abs(dw) * 7.0) * uRim, cola = exp(-max(-dw, 0.0) * 2.2) * (1.0 - wl) * uRim;
        o = vec4(mix(estudio, wii, wl) + vec3(0.55, 1.0, 0.9) * rim * (0.35 + 1.5 * line + core) + vec3(0.35, 1.0, 0.92) * line * cola * 0.9, 1.0);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('diorama:', gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    const U = n => gl.getUniformLocation(prog, n);
    const aP = gl.getAttribLocation(prog, 'aP'), aUv = gl.getAttribLocation(prog, 'aUv');

    // Malla de nx × ny celdas; at(u, v) da la posición 3D de cada vértice
    function mesh(nx, ny, at) {
      const pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2), idx = new Uint32Array(nx * ny * 6);
      for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) {
        const u = i / nx, v = j / ny; pos.set(at(u, v), k * 3); uv[k * 2] = u; uv[k * 2 + 1] = v;
      }
      for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
      }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      return { vao, n: idx.length };
    }
    const walls = [
      mesh(8, 24, (s, t) => [-1, H * (1 - 2 * s), -D * t]),      // izquierda
      mesh(8, 24, (s, t) => [1, H * (1 - 2 * s), -D * t]),       // derecha
      mesh(8, 24, (s, t) => [s * 2 - 1, H, -D * t]),             // techo
      mesh(8, 24, (s, t) => [s * 2 - 1, -H, -D * t]),            // suelo
    ];
    walls.push(mesh(1, 1, (s, t) => [s * 2 - 1, H * (1 - 2 * t), -D]));   // fondo
    const sheet = mesh(320, 180, (u, v) => [u * 2 - 1, H * (1 - 2 * v), 0]);
    const quad = mesh(1, 1, (u, v) => [u * 2 - 1, 1 - 2 * v, 0]), rod = mesh(1, 1, (u, v) => [u * 2 - 1, 0, v]);
    // Dianas [x, y, z] en el túnel, de la más lejana a la más cercana; las de z > 0 se salen de la ventana hacia el público
    const DIANAS = [[-0.45, 0.3, -3.6], [0.35, 0.05, -3.0], [-0.7, -0.15, -2.5], [0.68, 0.3, -2.0], [-0.28, -0.3, -1.5],
      [0.74, -0.33, -1.05], [0.1, 0.3, -0.6], [-0.22, -0.5, 0.5], [0.9, -0.08, 0.6], [-0.84, 0.44, 0.75]];
    const RADIO = 0.1, luces = new Float32Array(30), fuerza = new Float32Array(10), nace = new Array(10).fill(null);

    const tex = (url, premult, mips) => new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premult);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        if (mips) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        res(t);
      };
      im.onerror = () => res(null);
      im.src = url;
    });
    let T = null;
    if (src.capa) { T = []; canvas.classList.add('on'); }
    else Promise.all([tex(src.fondo, false, true), tex(src.fondoProf, false), tex(src.carlos, true), tex(src.carlosProf, false)]).then(ts => {
      if (ts.some(t => !t)) return console.warn('diorama: falta alguna imagen');
      T = ts; canvas.classList.add('on');
    });
    gl.uniform1i(U('uColor'), 0); gl.uniform1i(U('uDepth'), 1); gl.uniform1f(U('uH'), H); gl.uniform1f(U('uFar'), D * DEEP * 3); gl.uniform1f(U('uBack'), D); gl.uniform4fv(U('uWin'), WIN);
    gl.uniform4f(U('uBox'), (WIN[0] + 1) / 2 * canvas.width, (WIN[1] + 1) / 2 * canvas.height, WIN[2] * canvas.width / 2, WIN[3] * canvas.height / 2); gl.uniform3fv(U('uFloor'), SUELO);
    const bind = (c, d) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, d); };
    const relief = (L, glue) => { gl.uniform1f(U('uZ'), L.z); gl.uniform1f(U('uR'), L.r); gl.uniform1f(U('uD0'), L.d0); gl.uniform1f(U('uGlue'), glue); };

    // Curva del retroceso: arranca y frena suave (0..1 → 0..1)
    const recorrido = k => k * k * (3 - 2 * k);
    // st: { wii, pop, deep, bt (segundos desde que empezó a construirse el túnel), time }
    function draw(ex, ey, st) {
      const { pop, bt, time } = st, tt = st.tr || 0, ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      const deep = 1 + (DEEP - 1) * (1 - ss(tt / 1.6)), back = -D * deep;   // el túnel se encoge hasta la caja del estudio a la vez que pasa la onda: el fondo llega justo cuando empieza a montarse la foto
      // Paso al estudio (tt en segundos): la onda cruza el túnel (0 → 1,5), las dianas estallan a su paso, el fondo se monta por
      // losetas (1,2 → 2,3) y, sin esperar a que acabe, Carlos se materializa (1,35 → 2,15). wii queda como medida suave de «cuánto túnel queda» (cámara y luces).
      const wii = 1 - ss(tt / 2), onda = tt <= 0 ? -9 : -0.7 + 1.9 * ss(tt / 1.5), rev = ss((tt - 1.2) / 1.1), mat = Math.min(1, Math.max(0, (tt - 1.35) / 0.8));
      // Dónde cae en pantalla (px de la diapositiva) el plano del vídeo antiguo y cuánto se ve
      // Un único retroceso de cámara con una sola curva: recorre el túnel (L) y sigue saliendo por la ventana (FUERA) hasta encuadrar la página
      const k0 = Math.min(1, Math.max(0, bt / VIAJE)), L = -back * LARGO, rec = recorrido(k0) * (L + FUERA), ke = Math.min(1, rec / L);
      const fuera = Math.max(0, rec - L), falta = Math.max(0, L - rec);   // lo que la cámara ha salido ya del túnel · lo que le falta para salir
      const f = EZ / (EZ + L * ke), a0 = Math.min(1, Math.max(0, (0.6 - k0) / 0.42));
      const video = { zoom: EZ / (EZ + fuera), viaje: k0 < 1, f, x: ex * EYE[0] * (1 - f) * 960, y: -(-ey * EYE[1] + EYE[2]) * (1 - f) * 960, a: a0 * a0 * (3 - 2 * a0) };
      if (!T) return video;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.uniform1f(U('uClip'), 1); gl.uniform1f(U('uRad'), 12 / 1536 * canvas.width * (st.round || 0)); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // El ojo está a su distancia real de la boca del túnel (EZ + lo que ha salido); para el estudio vuelve a EZ
      gl.uniform3f(U('uEye'), ex * EYE[0], -ey * EYE[1] + EYE[2], EZ + fuera * wii);
      const zf = Math.min(falta, EZ * 0.8); gl.uniform1f(U('uZf'), zf); gl.uniform1f(U('uWii'), wii); gl.uniform1f(U('uDeep'), deep); gl.uniform1f(U('uWave'), onda); gl.uniform1f(U('uRim'), tt > 0 && tt < 1.7 ? Math.min(1, tt / 0.15, (1.7 - tt) / 0.25) : 0);
      // Viaje: la cámara retrocede por el túnel hasta el punto de la ventana. El vídeo antiguo es un plano que empieza pegado a
      // la ventana y se queda quieto en su sitio mientras la cámara se aleja de él (plane = cuánto se ha alejado, sin más trucos); la retícula y las dianas pasan junto a la cámara (shift = lo
      // que falta por recorrer) y el túnel solo se ve hasta donde está el vídeo.
      const kp = ke, plane = L * ke, shift = (1 - ke) * L;
      // Mientras el vídeo se ve, las paredes llegan hasta más allá de él (si no, el túnel se acaba antes y el vídeo queda en un hueco negro)
      const kl = Math.min(1, Math.max(0, (kp - 0.85) / 0.15)), len = Math.max(deep, (plane + 3.5) / D) * (1 - kl) + deep * kl;
      gl.uniform1f(U('uLen'), kp < 1 ? len : deep);
      gl.uniform1f(U('uPlane'), kp < 1 ? plane : 1e3); gl.uniform1f(U('uShift'), shift); gl.uniform1f(U('uTime'), time); gl.uniform1f(U('uFlip'), 0);
      gl.uniform3f(U('uLight'), Math.sin(time * 0.6) * 0.8, 0.6, 0.7);
      // Las dianas ya están colocadas a lo largo del túnel: cada una entra en cuadro cuando la cámara, al retroceder, la rebasa
      // (aparece pegada a la cámara, grande y por los bordes, y se va quedando atrás). Sin giros ni rebotes.
      const pts = DIANAS.map(([x, y, z], i) => {
        const zz = (z > 0 ? z - (1 - pop) * (z + 0.14) : z * deep / DEEP) + shift;
        // Cuando la onda la alcanza, la diana estalla: se enciende, crece y se deshace
        const h = Math.min(1, Math.max(0, (onda + zz / (D * deep)) / 0.2)), a = Math.min(1, Math.max(0, (EZ - 0.35 - zz) / 0.5)) * (1 - h) * (1 - h);
        const p = [x, y + Math.sin(time * 0.9 + i * 1.7) * 0.012, zz, a, 1 + 2.2 * h, 1, 1, h];
        luces.set(p.slice(0, 3), i * 3); fuerza[i] = a * (1 + 9 * h);
        return p;
      });
      gl.uniform3fv(U('uL'), luces); gl.uniform1fv(U('uLi'), fuerza);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      bind(T[0], T[1]);
      gl.uniform1i(U('uMode'), 0);
      gl.uniform1f(U('uClip'), zf > 0.001 ? 0 : 1);   // dentro del túnel las paredes llenan la pantalla, no solo el hueco del reproductor
      if (!st.capa) walls.forEach((m, i) => { gl.uniform1i(U('uWall'), i); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); });
      gl.uniform1f(U('uClip'), 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (!st.capa && rev > 0) {               // la foto del estudio se monta sobre la pared del fondo, que viene hacia delante, y coge relieve
        gl.uniform1i(U('uMode'), 1); gl.uniform1i(U('uKind'), 0); gl.uniform1f(U('uRev'), rev); gl.uniform1f(U('uA'), 1); gl.bindVertexArray(sheet.vao);
        relief({ ...FONDO, z: back, r: FONDO.r * ss((tt - 1.4) / 0.9) }, 1); gl.drawElements(gl.TRIANGLES, sheet.n, gl.UNSIGNED_INT, 0);
      }
      gl.disable(gl.DEPTH_TEST);
      if (pts.some(p => p[3] > 0)) {           // dianas: primero su reflejo en el suelo, luego varilla y disco
        for (const flip of [1, 0]) {
          gl.uniform1f(U('uFlip'), flip);
          for (const [x, y, z, a, e, spin, rodK, h] of pts) {
            const fuera = !flip && z > 0;       // las de delante de la ventana se salen del reproductor y van en la capa de encima
            if (a <= 0 || fuera !== !!st.capa) continue;
            gl.uniform3f(U('uT'), x, y, z); gl.uniform1f(U('uClip'), fuera ? 0 : 1);   // las de delante de la ventana se salen del reproductor
            gl.uniform1f(U('uTr'), RADIO * e); gl.uniform1f(U('uSpin'), spin); gl.uniform1f(U('uRod'), rodK);
            gl.uniform1f(U('uFog'), (0.12 + 0.88 * Math.exp(Math.min(0, z) * 0.55)) * (1 + 5 * h)); gl.uniform1f(U('uA'), a * (flip ? 0.3 : 1)); gl.uniform1f(U('uBlur'), flip);
            if (!flip) {
              gl.uniform1i(U('uMode'), 3); gl.bindVertexArray(rod.vao);
              for (const ax of [[0.006, 0], [0, 0.006]]) { gl.uniform2fv(U('uAx'), ax); gl.drawElements(gl.TRIANGLES, rod.n, gl.UNSIGNED_INT, 0); }
            }
            gl.uniform1i(U('uMode'), 2); gl.bindVertexArray(quad.vao); gl.drawElements(gl.TRIANGLES, quad.n, gl.UNSIGNED_INT, 0);
          }
        }
        gl.uniform1f(U('uFlip'), 0); gl.uniform1f(U('uClip'), 1);
      }
      if (!st.capa && mat > 0) {               // Carlos va encima de todo lo anterior, mezclado por su transparencia; plano al nacer, coge volumen al hacerse real
        gl.uniform1i(U('uMode'), 1); gl.uniform1i(U('uKind'), 1); gl.uniform1f(U('uRev'), mat); gl.uniform1f(U('uA'), 1); gl.bindVertexArray(sheet.vao);
        bind(T[2], T[3]); relief({ ...CARLOS, r: CARLOS.r * ss((mat - 0.35) / 0.65) }, 0); gl.drawElements(gl.TRIANGLES, sheet.n, gl.UNSIGNED_INT, 0);
      }
      return video;
    }
    // La cámara en el instante bt. Es una sola: retrocede por el eje del túnel y, desde antes de la mitad, deriva en curva hacia
    // donde tiene que acabar (frente al centro de la página, con el reproductor a su izquierda y algo arriba). Mira siempre al frente.
    // zoom = tamaño aparente de la boca del túnel · cx, cy = desvío del ojo respecto al eje (en medias anchuras del túnel) · px, py = centro de la boca en la diapositiva
    const ZF = 1.25 / 1.8084, CXF = (960 - 555 * 1.25) / (960 * ZF), CYF = (EYE[2] - (540 - 378.75 * 1.25) / 960) / ZF;
    const cam = bt => {
      const k0 = Math.min(1, Math.max(0, bt / VIAJE)), L = D * DEEP * LARGO, zoom = EZ / (EZ + Math.max(0, recorrido(k0) * (L + FUERA) - L));
      const g0 = Math.min(1, Math.max(0, (k0 - 0.25) / 0.75)), g = g0 * g0 * g0 * (g0 * (g0 * 6 - 15) + 10);
      const cx = CXF * g, cy = EYE[2] + (CYF - EYE[2]) * g;
      return { k0, zoom, ex: cx / EYE[0], ey: (EYE[2] - cy) / EYE[1], px: 960 - cx * zoom * 960, py: 540 - (EYE[2] - cy * zoom) * 960 };
    };
    return { draw, DEEP, VIAJE, EYE, TT: 2.4, cam, llega: bt => bt >= VIAJE || recorrido(Math.max(0, bt / VIAJE)) * (D * DEEP * LARGO + FUERA) > D * DEEP * LARGO };
  }
})();
