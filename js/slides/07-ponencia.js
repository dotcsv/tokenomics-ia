// 07 · Recorrido 2024–2025, copiado de la «Ponencia Noviembre 2026» (Google Slides, diapositivas 9, 10 y 12; la 8 va en 05-pn-multimodal.js).
// Los robots llevan ya aplicado el brillo/contraste que les da Google Slides (los originales, en assets/ponencia/original).
// Las medidas salen del original (9144000 × 5143500 EMU → 1920 × 1080 px); aquí solo se añade la entrada animada.
(() => {
  const { A, year, lines, level, slide } = Pn;   // (la gráfica de o1 va en 08b-pn-o1.js, después del razonador)

  slide('pn-pensar', '2022+2', 'IAs que se paran a pensar', '#1d1e20', `
    <div class="pn-shot" style="left:389px;top:0;width:1531px;height:1084px;--d:150ms"><img src="${A}captura-pensar.png" style="width:1531px;height:1084px" alt=""></div>
    ${level('<b><i>LEVEL 2.</i></b> IAs que se <b>paran a pensar</b>')}
    ${year(2, '#17d4ff', 76, 129, 139)}
    <div class="pn-robot" style="left:-25px;top:210px;width:630px;height:630px;--d:1300ms"><img src="${A}robot-pensar.png" style="width:630px;height:630px" alt=""></div>`);
})();
