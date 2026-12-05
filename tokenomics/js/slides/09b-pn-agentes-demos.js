// 09b · Level 3 en acción, copiadas de la «Ponencia Noviembre 2026» (Google Slides, diapositivas 15 y 19):
// un agente que maneja el navegador (ChatGPT Agent, 2025) y otro que trabaja en el escritorio (Claude Cowork).
// Las medidas salen del original (9144000 × 5143500 EMU → 1920 × 1080 px); aquí solo se añade la entrada animada.
(() => {
  const { A, level, slide } = Pn;
  const lvl = eg => level(`<b><i>LEVEL 3. Agentes autónomos</i></b> <i class="eg">(e.g. ${eg})</i>`, true);

  slide('pn-operator', 'Level 3', 'Un agente que navega por ti', '#fff', `
    <div class="pn-shot" style="left:91px;top:14px;width:1738px;height:1052px;--d:150ms"><img src="${A}captura-operator.png" style="width:1738px;height:1052px" alt=""></div>
    ${lvl('ChatGPT Agent - 2025')}`);

  // (El GIF del original está algo estirado a lo ancho, 1,6 → 1,77: se copia tal cual)
  slide('pn-cowork', 'Level 3', 'Un agente que trabaja en tu ordenador', '#000', `
    <div class="pn-shot" style="left:0;top:0;width:1920px;height:1084px;--d:150ms"><img src="${A}demo-cowork.gif" style="width:1920px;height:1084px" alt=""></div>
    ${lvl('Claude Cowork')}`, {
    // El GIF arranca desde el principio cada vez que se entra en la diapositiva (si no, iría por donde le pille)
    setup: root => ({ img: root.querySelector('img') }),
    go(ctx) { const src = ctx.img.getAttribute('src'); ctx.img.setAttribute('src', ''); ctx.img.setAttribute('src', src); },
  });
})();
