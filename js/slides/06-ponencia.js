// 06 · Recorrido 2024–2025, copiado de la «Ponencia Noviembre 2026» (Google Slides, diapositivas 9, 10 y 12; la 8 va en 04-pn-multimodal.js).
// Los robots llevan ya aplicado el brillo/contraste que les da Google Slides (los originales, en assets/ponencia/original).
// Las medidas salen del original (9144000 × 5143500 EMU → 1920 × 1080 px); aquí solo se añade la entrada animada.
(() => {
  const { A, year, lines, level, slide } = Pn;

  slide('pn-pensar', '2022+2', 'IAs que se paran a pensar', '#1d1e20', `
    <div class="pn-shot" style="left:389px;top:0;width:1531px;height:1084px;--d:150ms"><img src="${A}captura-pensar.png" style="width:1531px;height:1084px" alt=""></div>
    ${level('<b><i>LEVEL 2.</i></b> IAs que se <b>paran a pensar</b>')}
    ${year(2, '#17d4ff', 76, 129, 139)}
    <div class="pn-robot" style="left:-25px;top:210px;width:630px;height:630px;--d:1300ms"><img src="${A}robot-pensar.png" style="width:630px;height:630px" alt=""></div>`);

  slide('pn-o1', 'Level 2', 'Pensar más tiempo da mejores respuestas', '#080808', `
    <div class="pn-shot" style="left:199px;top:68px;width:1522px;height:849px;--d:150ms"><img src="${A}grafica-o1.png" style="width:1522px;height:912px" alt=""></div>
    ${level('<b><i>LEVEL 2.</i></b> IAs que se <b>paran a pensar</b>')}
    <svg class="pn-lines" viewBox="0 0 1920 1080">
      <line x1="365" y1="610" x2="953" y2="375" pathLength="1" stroke="#e06666" style="--d:1500ms"/>
      <line x1="1124" y1="708" x2="1719" y2="323" pathLength="1" stroke="#6d9eeb" style="--d:2500ms"/>
    </svg>`);

  slide('pn-agentes', '2022+3', 'Agentes autónomos', '#000', `
    <div class="pn-shot" style="left:504px;top:0;width:1416px;height:1080px;--d:150ms"><img src="${A}captura-agentes.png" style="left:-253px;width:1888px;height:1080px" alt=""></div>
    <i class="pn-fade-left" style="left:504px;width:803px"></i>
    ${year(3, '#ff9900', 63, 132.5, 139)}
    ${lines(['AGENTES', 'AUTÓNOMOS'], 63, [309, 463], 128, 154)}
    <div class="pn-robot" style="left:50px;top:522px;width:558px;height:558px;--d:1600ms"><img src="${A}robot-agentes.png" style="width:558px;height:558px" alt=""></div>`);
})();
