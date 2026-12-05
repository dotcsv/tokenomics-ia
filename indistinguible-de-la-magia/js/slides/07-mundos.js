// 07 · Mundos generados y robots: tres vídeos traídos tal cual de «Ponencia Noviembre 2026». Los de Genie 3 llevan la falda y el
// título que tenían en Google Slides; el del robot va sin texto. Dos mundos de Genie 3 (Google DeepMind) recorridos en tiempo real: un camino encharcado y el
// interior de «Nighthawks», el cuadro de Edward Hopper. Y Figure 02 cargando el lavavajillas en una cocina.
// Los vídeos solo se reproducen mientras su diapositiva está en pantalla.
(() => {
  const clip = (id, title, file, eg) => Deck.register({
    id, steps: 1, title,
    html: `<div class="mg-full"><video src="assets/mundos/${file}.mp4" poster="assets/mundos/${file}.jpg" muted loop playsinline preload="auto"></video></div>${eg ? `
      <i class="fd-falda"></i>
      <p class="fd-titulo">Vídeo interactivo en <b>tiempo real...</b> <span>(e.g. ${eg})</span></p>` : ''}`,
    setup(root) {
      const v = root.querySelector('video');
      Deck.onChange(() => {
        if (root.classList.contains('active')) { if (v.paused) { v.currentTime = 0; v.play().catch(() => {}); } }
        else v.pause();
      });
      return {};
    },
  });
  // La diapositiva con la que empezaba Genie 3 en «Ponencia Noviembre 2026», con sus medidas: el mosaico de mundos de
  // fondo (fundido a negro por la izquierda), el vídeo de la escultura que cobra vida arriba a la izquierda, la falda y
  // el título.
  Deck.register({
    id: 'genie-escultura', steps: 1, title: 'Genie 3: la escultura que cobra vida',
    html: `<div class="ge">
        <img class="ge-fondo" src="assets/mundos/genie-fondo.jpg" alt="Mosaico de mundos generados con Genie 3">
        <i class="ge-fundido"></i>
        <i class="fd-falda"></i>
        <video class="ge-video" src="assets/mundos/genie-escultura.mp4" poster="assets/mundos/genie-escultura.jpg" muted loop playsinline preload="auto"></video>
        <p class="fd-titulo">Vídeo interactivo en <b>tiempo real...</b> <span>(e.g. Genie 3)</span></p>
      </div>`,
    setup(root) {
      const v = root.querySelector('video');
      Deck.onChange(() => {
        if (root.classList.contains('active')) { if (v.paused) { v.currentTime = 0; v.play().catch(() => {}); } }
        else v.pause();
      });
      return {};
    },
  });
  clip('genie-camino', 'Genie 3: un camino encharcado', 'genie-camino', 'Genie 3');
  clip('genie-hopper', 'Genie 3: dentro del cuadro de Hopper', 'genie-hopper', 'Genie 3');
  clip('figure-lavavajillas', 'Figure 02 pone el lavavajillas', 'figure-lavavajillas');
})();
