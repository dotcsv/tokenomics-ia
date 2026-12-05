// 03a · De imagen a imagen (Nano Banana Pro): el tríptico de «Ponencia Noviembre 2026», con sus mismos recortes.
// Paso 0, la foto original; paso 1, la misma con melena; paso 2, la misma con otra luz.
(() => {
  // [x, ancho de la celda, ancho y alto de la imagen entera, desplazamiento vertical del recorte] en px de 1920 × 1080
  const celdas = [[0, 634.4, 751.9, 949.8, -23.9, 'La foto original'], [632.8, 646.8, 760.7, 961.8, -35.8, 'La misma foto, con melena'], [1279.6, 640.4, 712.7, 1051.6, -125.7, 'La misma foto, con otra luz']];
  Deck.register({
    id: 'nano-banana', steps: 3, title: 'De imagen a imagen (Nano Banana Pro)',
    html: `<div class="nb">${celdas.map(([x, w, W, H, y, alt], i) =>
      `<div class="nb-celda frag" data-in="${i}" style="left:${x}px;width:${w}px"><img src="assets/nanobanana/${i + 1}.jpg" alt="${alt}" style="width:${W}px;height:${H}px;top:${y}px"></div>`).join('')}</div>
      <i class="fd-falda"></i>
      <p class="fd-titulo">De <b>imagen</b> 👉 <b>imagen...</b> <span>(e.g. Nano Banana Pro)</span></p>`,
  });
})();
