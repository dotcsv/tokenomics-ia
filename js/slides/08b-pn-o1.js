// 08b · Gráficas de test-time compute de o1 (Google Slides, diapositiva 10). Va después de la del razonador (08-thinking.js).
(() => {
  const { A, level, slide } = Pn;

  slide('pn-o1', 'Level 2', 'Pensar más tiempo da mejores respuestas', '#080808', `
    <div class="pn-shot" style="left:199px;top:68px;width:1522px;height:849px;--d:150ms"><img src="${A}grafica-o1.png" style="width:1522px;height:912px" alt=""></div>
    ${level('<b><i>LEVEL 2.</i></b> IAs que se <b>paran a pensar</b>')}
    <svg class="pn-lines" viewBox="0 0 1920 1080">
      <line x1="365" y1="610" x2="953" y2="375" pathLength="1" stroke="#e06666" style="--d:1500ms"/>
      <line x1="1124" y1="708" x2="1719" y2="323" pathLength="1" stroke="#6d9eeb" style="--d:2500ms"/>
    </svg>`);
})();
