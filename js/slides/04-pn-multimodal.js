// 04 · 2023: multimodales (copia de la diapositiva 8 de la ponencia). Va justo antes del ejemplo de imagen y vídeo.
(() => {
  const { A, year, lines, slide } = Pn;

  slide('pn-multimodal', '2022+1', 'Multimodales', '#000', `
    <div class="pn-shot" style="left:707px;top:0;width:1213px;height:1080px;--d:150ms"><img src="${A}fondo-multimodal.png" style="left:-947px;width:2160px;height:1080px" alt=""></div>
    ${year(1, '#00ff00', 63, 105, 144)}
    ${lines(['MULTI', 'MODALES'], 63, [275, 407.5], 123, 132)}
    <div class="pn-robot" style="left:0;top:531px;width:575px;height:545px;--d:1600ms"><img src="${A}robot-multimodal.png" style="top:-30px;width:575px;height:575px" alt=""></div>`);
})();
