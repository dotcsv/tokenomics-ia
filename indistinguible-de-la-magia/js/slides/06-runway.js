// 06 · Vídeo generado en tiempo real (Runway Labs, 2026), con la falda y el título que llevaban en Google Slides.
// Dos clips del hilo «responsive generative video interfaces» (21 de septiembre de 2026), los mismos que había en
// «Ponencia Noviembre 2026»: al cambiar el tamaño de la ventana el modelo recompone la escena (la ropa tendida, la
// infografía de la presa). Y el tablero de «Word Tiles» de Diffusion-UI (17 de noviembre de 2026): un scrabble en el
// que cada píxel lo genera el modelo mientras se juega.
// Los vídeos solo se reproducen mientras su diapositiva está en pantalla.
(() => {
  const clip = (id, title, file, clase = '') => Deck.register({
    id, steps: 1, title,
    html: `<div class="mg-full ${clase}"><video src="assets/runway/${file}.mp4" poster="assets/runway/${file}.jpg" muted loop playsinline preload="auto"></video></div>
      <i class="fd-falda"></i>
      <p class="fd-titulo">Vídeo interactivo en <b>tiempo real...</b> <span>(e.g. Runway)</span></p>`,   // falda y título como en «Ponencia Noviembre 2026»
    setup(root) {
      const v = root.querySelector('video');
      Deck.onChange(() => {
        if (root.classList.contains('active')) { if (v.paused) { v.currentTime = 0; v.play().catch(() => {}); } }
        else v.pause();
      });
      return {};
    },
  });
  clip('runway-ropa', 'Runway: vídeo que se adapta a la ventana (ropa tendida)', 'ropa');
  clip('runway-presa', 'Runway: vídeo que se adapta a la ventana (infografía)', 'presa');
  clip('runway-scrabble', 'Runway Diffusion-UI: un scrabble generado en tiempo real', 'scrabble', 'mg-fit');
})();
