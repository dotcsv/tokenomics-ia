// 09 · 2025, agentes autónomos: copiada de la «Ponencia Noviembre 2026» (diapositiva 12). Va en su propio archivo
// para que la diapositiva de los modelos razonadores (08-thinking.js) quede entre la gráfica de o1 y esta.
(() => {
  const { A, year, lines, slide } = Pn;

  slide('pn-agentes', '2022+3', 'Agentes autónomos', '#000', `
    <div class="pn-shot" style="left:504px;top:0;width:1416px;height:1080px;--d:150ms"><img src="${A}captura-agentes.png" style="left:-253px;width:1888px;height:1080px" alt=""></div>
    <i class="pn-fade-left" style="left:504px;width:803px"></i>
    ${year(3, '#ff9900', 63, 132.5, 139)}
    ${lines(['AGENTES', 'AUTÓNOMOS'], 63, [309, 463], 128, 154)}
    <div class="pn-robot" style="left:50px;top:522px;width:558px;height:558px;--d:1600ms"><img src="${A}robot-agentes.png" style="width:558px;height:558px" alt=""></div>`);
})();
