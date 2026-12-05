// Diapositivas comunes a todas las charlas: «Hola, soy Carlos» (este archivo) y «¡Eso es todo!» (fin.js).
// Son la primera y la última de la «Ponencia Noviembre 2026», copiadas tal cual (posiciones medidas sobre la miniatura de
// Google Slides, 800 px → 1920). Droid Sans no está en Google Fonts: se usa Noto Sans. Estilos en ../css/carlos.css.
// Cada presentación las incluye donde quiera (el orden de carga es el orden de la presentación); fin.js necesita hola.js.
(() => {
  const A = '../core/assets/carlos/';   // (relativa a la carpeta de la presentación)
  const BG = '#141414';
  // Redes: los cuatro iconos (en blanco) y «DotCSV», con el origen en la esquina del primer icono
  const social = (x, y) => `<div class="pi-social pi-in" style="left:${x}px;top:${y}px;--d:900ms">
    <img src="${A}social-6.png" style="left:0;top:3px;width:39px"><img src="${A}social-5.png" style="left:59px;top:7px;width:32px">
    <img src="${A}social-4.png" style="left:103px;top:0;width:45px"><img src="${A}social-7.png" style="left:149px;top:7px;width:64px">
    <b style="left:222px;top:23px">DotCSV</b></div>`;
  const BIO = ['ULPGC - Doble Grado Ingeniería Informática y ADE', 'Universidad de Helsinki - MSc Data Science', 'HIIT - Investigador asistente', 'Director Curso Machine Learning - EOI', '<b>…</b>'];

  const slide = (id, kicker, title, body) => Deck.register({
    id, steps: 1, kicker, title, replay: true,
    html: `<div class="pi frag" data-in="0" style="background:${BG}">${body}</div>`,
  });

  slide('pn-hola', 'Presentación', 'Hola', `
    <img class="pi-logo pi-in" src="${A}intro-avatar.png" style="left:255px;top:187px;--d:200ms">
    <p class="pi-h pi-in" style="left:681px;top:329px;font-size:160px;--d:450ms">Hola!</p>
    <p class="pi-h pi-in" style="left:677px;top:432px;font-size:69px;--d:650ms"><span>Soy</span> Carlos Santana Vega!</p>
    ${social(243, 574)}
    <p class="pi-mail pi-in" style="left:233px;top:665px;font-size:37px;--d:1050ms">contacto@dotcsv.com</p>
    ${BIO.map((t, i) => `<p class="pi-li pi-in" style="left:674px;top:${607 + i * 68.6}px;--d:${1250 + i * 170}ms"><i></i>${t}</p>`).join('')}`);
  window.Carlos = { A, social, slide };
})();
