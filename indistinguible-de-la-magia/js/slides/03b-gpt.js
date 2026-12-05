// 03b · De GPT 2 a GPT 4: la misma petición («explícame la cuántica como si tuviera 5 años») con cuatro años de diferencia.
// Traídas de «Ponencia Mayo 2026» (diapositivas 4 a 6), con sus medidas: allí eran tres diapositivas y aquí son tres
// pasos de una sola. Paso 0, GPT 2 y su respuesta sin sentido; paso 1, GPT 4 y su respuesta; paso 2, GPT 4 con el reto
// del abecedario.
// Al pasar de GPT 2 a GPT 4 el número rueda como un contador (2, 3, 4), el año cuenta de 2019 a 2023, el color y el halo
// del fondo viran de rojo a azul y el brote crece hasta hacerse árbol.
// Cada respuesta se «escribe» palabra a palabra: las capturas son imágenes, así que encima de cada palabra hay una caja
// (03b-gpt-palabras.js) que la tapa con el color del fondo, la deja ver teñida del color de acento y luego la suelta.
(() => {
  const PAL = window.GPT_PALABRAS || {};
  // Año a año: 2022, el de ChatGPT, es el año 0
  const ANIOS = [['2019', 'año 3 a.c.'], ['2020', 'año 2 a.c.'], ['2021', 'año 1 a.c.'], ['2022', 'año 0'], ['2023', 'año 1 d.c.']];
  const chat = (clave, img, alt, ritmo) => `
    <div class="gp-chat gp-chat-${clave}" style="--fondo:${PAL[clave]?.fondo || '#fff'}">
      <img src="assets/gpt/${img}" alt="${alt}">
      ${(PAL[clave]?.cajas || []).map(([x, y, w, h], i) =>
        `<i style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;--t:${(i * ritmo).toFixed(3)}s"></i>`).join('')}
    </div>`;

  Deck.register({
    id: 'gpt', steps: 3, title: 'De GPT 2 a GPT 4',
    html: `
      <div class="gp" data-step="0">
        <i class="gp-halo"></i>
        <img class="gp-planta gp-brote" src="assets/gpt/brote.png" alt="Un brote recién plantado">
        <img class="gp-planta gp-arbol" src="assets/gpt/arbol.png" alt="Un árbol cargado de fruta">
        <div class="gp-titulo">
          <b><span>GPT</span> <u><s>2<br>3<br>4</s></u></b>
          <p>(<strong class="gp-anio">2019</strong> - <em class="gp-era">año 3 a.c.</em>)</p>
        </div>
        ${chat('gpt2', 'gpt2.png', 'GPT 2 responde con frases sin sentido', 0.075)}
        ${chat('gpt4a', 'gpt4-1.png', 'GPT 4 explica la física cuántica a un niño de 5 años', 0.032)}
        ${chat('gpt4b', 'gpt4-2.png', 'GPT 4 lo explica con palabras en orden alfabético', 0.06)}
      </div>`,
    setup(root) {
      const q = s => root.querySelector(s);
      return {
        caja: q('.gp'), anio: q('.gp-anio'), era: q('.gp-era'),
        chats: [q('.gp-chat-gpt2'), q('.gp-chat-gpt4a'), q('.gp-chat-gpt4b')],
        paso: 0, relojes: [],
      };
    },
    go(ctx, step, { instant } = {}) {
      // El estado vacío previo a la entrada (−1) es el de GPT 2 sin respuesta: si no, la diapositiva entraba medio segundo
      // en GPT 4 (árbol, azul, contador en 4) y volvía rodando a GPT 2
      const vacio = step < 0; step = Math.max(0, step);
      const antes = ctx.paso; ctx.paso = step;
      ctx.caja.dataset.step = step; ctx.caja.classList.toggle('gp-vacio', vacio);

      // El año cuenta (o descuenta) a la vez que rueda el número: solo entre GPT 2 y GPT 4
      ctx.relojes.forEach(clearTimeout); ctx.relojes = [];
      const pon = k => { ctx.anio.textContent = ANIOS[k][0]; ctx.era.textContent = ANIOS[k][1]; };
      const de = antes === 0 ? 0 : 4, a = step === 0 ? 0 : 4;
      if (instant || de === a) pon(a);
      else for (let n = 1; n <= 4; n++) ctx.relojes.push(setTimeout(() => pon(de + Math.sign(a - de) * n), 250 + n * 290));

      // La respuesta del paso se escribe desde el principio
      ctx.chats.forEach((c, i) => {
        c.classList.remove('escribe');
        c.classList.toggle('escrito', i !== step || !!instant);   // la que se va se funde con su texto entero
        if (i !== step || instant) return;
        void c.offsetWidth;                      // reinicia las animaciones
        c.classList.add('escribe');
      });
    },
  });
})();
