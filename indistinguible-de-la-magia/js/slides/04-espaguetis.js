// 04 · Will Smith comiendo espaguetis: el vídeo generado por IA de 2023, el de 2026 y Carlos haciendo lo mismo.
// Traídas tal cual de «Ponencia Noviembre 2026» (diapositivas 41 a 43): un clip por diapositiva, entero sobre negro, en bucle y sin sonido.
// El primero era un GIF de 240 × 240; aquí va convertido a MP4. Solo se reproducen mientras su diapositiva está en pantalla.
(() => {
  const clip = (id, title, file) => Deck.register({
    id, steps: 1, title, kicker: 'Espaguetis',
    html: `<div class="mg-full mg-fit"><video src="assets/espaguetis/${file}.mp4" poster="assets/espaguetis/${file}.jpg" muted loop playsinline preload="auto"></video></div>`,
    setup(root) {
      const v = root.querySelector('video');
      Deck.onChange(() => {
        if (root.classList.contains('active')) { if (v.paused) { v.currentTime = 0; v.play().catch(() => {}); } }
        else v.pause();
      });
      return {};
    },
  });
  clip('will-2023', 'Will Smith comiendo espaguetis (2023)', 'will-2023');
  clip('will-2026', 'Will Smith comiendo espaguetis (2026)', 'will-2026');
  clip('carlos-espaguetis', 'Carlos comiendo espaguetis', 'carlos');
})();
