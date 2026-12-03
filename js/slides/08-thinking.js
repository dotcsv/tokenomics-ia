// 08 · Modelos razonadores: ante una tarea difícil el modelo se pone a «pensar». Se abre el cajetín de razonamiento
// y la cadena de pensamiento (CoT) se genera a toda velocidad: miles de tokens que no son la respuesta, pero se pagan.
// Todo es ILUSTRATIVO: el texto del razonamiento es un fragmento inventado y las cifras son de orden de magnitud.
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;
  const COLORS = ['c2', 'c5', 'c3', 'c4', 'c1'];

  const ASK = 'Organiza un viaje de 10 días a Japón para 4 personas con 12.000 €';
  const COT = [
    'El usuario quiere 10 días en Japón para 4 personas con 12.000 €: son 3.000 € por persona. Empiezo por lo más caro, los vuelos.',
    'Vuelos Madrid–Tokio: unos 900 € ida y vuelta. 4 × 900 = 3.600 €. Quedan 8.400 € para todo lo demás.',
    'Ruta posible: Tokio → Kioto → Osaka. ¿Añado Hiroshima? Son dos horas más de tren por trayecto; con 10 días queda muy justo.',
    'Descarto Hiroshima. Reparto: Tokio 4 noches, Kioto 4, Osaka 2. Compruebo: 4 + 4 + 2 = 10.',
    'Espera: 10 días son 9 noches, no 10. Corrijo el reparto: Tokio 4, Kioto 3, Osaka 2.',
    'Japan Rail Pass de 7 días: 50.000 ¥, unos 310 € por persona. ¿Compensa? Tokio–Kioto son 14.000 ¥ y Kioto–Osaka, 600 ¥.',
    'No compensa: los billetes sueltos no llegan a 30.000 ¥. Mejor billetes sueltos: unos 500 € entre los cuatro.',
    'Alojamiento: 9 noches × 2 habitaciones × 110 € = 1.980 €. Comida: 35 € por persona y día → 4 × 10 × 35 = 1.400 €.',
    'Entradas y transporte urbano: unos 600 €. Total: 3.600 + 1.980 + 500 + 1.400 + 600 = 8.080 €.',
    'Entra en los 12.000 € con 3.920 € de margen. Repaso la suma por si acaso: 3.600 + 1.980 = 5.580; + 500 = 6.080; + 2.000 = 8.080. Correcto.',
    'Fechas: en abril los precios suben cerca de un 30 % por el hanami. Aviso al usuario y propongo mayo como alternativa.',
    'Ordeno la respuesta: ruta, coste total y un aviso sobre las fechas. Que sea breve.',
  ];
  const ANSWER = 'Ruta: *Tokio (4 noches), *Kioto (3) y *Osaka (2). Coste estimado: *8.080 *€, dentro del presupuesto. Mejor en mayo que en abril.';
  const T_THINK = 8412, T_ANS = 38, SECS = 42;   // tokens de razonamiento, tokens de respuesta, segundos pensando
  const BOX_H = 400;
  const num = v => Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' });

  let n = 0;
  const cotHtml = COT.map(p => `<p>${p.split(' ').map(w => `<span class="th-t" style="--c:var(--${COLORS[n++ % COLORS.length]})">${w}</span>`).join(' ')}</p>`).join('');
  const ansHtml = ANSWER.split(' ').map((w, i) => `<span${w.startsWith('*') ? ' class="b"' : ''} style="--i:${i}">${w.replace(/^\*/, '')}</span>`).join(' ');
  const BAR_W = 900;

  Deck.register({
    id: 'thinking',
    steps: 4,
    html: `
      ${Tpl.head({ n: '08', kicker: 'Modelos razonadores', title: 'Antes de responder, el modelo piensa' })}
      <div class="th">
        <div class="th-user frag" data-in="0" style="--d:300ms"><div class="bubble">${ASK}</div></div>
        <div class="th-row frag" data-in="1">
          <div class="th-pill">
            <i class="th-spark"></i>
            <span class="th-lbl"><span class="a">Pensando…</span><span class="b">Pensó durante ${SECS} s</span></span>
            <span class="th-secs"></span>
            <svg class="th-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <div class="th-count"><b></b><span>tokens de razonamiento</span></div>
        </div>
        <div class="th-box"><div class="th-scroll">${cotHtml}</div></div>
        <div class="th-ans frag" data-in="3" style="--d:700ms">${ansHtml}</div>
        <div class="th-bars frag" data-in="3" style="--d:2600ms">
          <div class="th-bar" style="--c:var(--c1);--w:${BAR_W}px"><span>Razonamiento</span><i></i><b>${num(T_THINK)} tokens</b></div>
          <div class="th-bar" style="--c:var(--c2);--w:${Math.max(5, Math.round(BAR_W * T_ANS / T_THINK))}px"><span>Respuesta</span><i></i><b>${T_ANS} tokens</b></div>
          <p>Unos y otros se pagan como tokens de salida</p>
        </div>
      </div>
      ${Tpl.foot('Ejemplo ilustrativo: el razonamiento es un fragmento y las cifras, un orden de magnitud', 3)}`,

    setup(root) {
      const toks = [...root.querySelectorAll('.th-t')], scroll = root.querySelector('.th-scroll');
      const cnt = root.querySelector('.th-count b'), secs = root.querySelector('.th-secs');
      const st = { cot: 0 };
      const ctx = { root, st, count: 0 };
      function draw() {
        const p = clamp(st.cot);
        const count = Math.round(p * toks.length);
        if (count !== ctx.count) {
          if (ctx.snd && count > ctx.count && count % 5 === 0 && root.classList.contains('active')) Sfx.tick(Sfx.note(count / 5), .025);
          for (let i = Math.min(count, ctx.count); i < Math.max(count, ctx.count); i++) toks[i].classList.toggle('in', i < count);
          ctx.count = count;
          // El texto sube para que la última línea escrita quede siempre a la vista
          const t = toks[Math.max(0, count - 1)];
          const off = Math.max(0, t.offsetTop + t.offsetHeight + 28 - BOX_H);
          scroll.style.transform = `translateY(${-off}px)`;
          // El desvanecido de arriba solo aparece cuando ya hay texto que se ha ido por arriba
          scroll.parentNode.style.setProperty('--fade', Math.min(90, off) + 'px');
        }
        cnt.textContent = num(p * T_THINK);
        secs.textContent = p > 0 && p < 1 ? `· ${Math.round(p * SECS)} s` : '';
      }
      ctx.draw = draw;
      draw();
      ctx.tw = Anim.controller('thinking', st, draw);
      return ctx;
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant), { root } = ctx;
      ctx.snd = !instant;
      if (!instant) { Sfx.cancel(); if (dir > 0 && s === 1) Sfx.send(); }
      root.classList.toggle('th-open', s === 2);
      root.classList.toggle('th-done', s >= 3);
      tw('cot', { cot: s >= 2 ? 1 : 0 }, { duration: 9000, delay: s === 2 && dir > 0 ? 800 : 0, easing: E.linear });
    },
  });
})();
