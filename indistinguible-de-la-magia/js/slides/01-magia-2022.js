// 01 · Tres momentos de «esto parece magia», traídos tal cual de la charla «Cuánto Talento» (2022):
// dos clips de realidad aumentada manejada con la mano y la ventana 3D que sigue la cabeza con un mando de Wii.
// Sin texto: son para contarlos de viva voz. Los vídeos solo se reproducen mientras su diapositiva está en pantalla.
(() => {
  // Clip a pantalla completa, en bucle y sin sonido (los originales eran GIF; aquí van convertidos a MP4)
  const clip = (id, title, file) => Deck.register({
    id, steps: 1, title,
    html: `<div class="mg-full"><video src="assets/${file}.mp4" poster="assets/${file}.jpg" muted loop playsinline preload="auto"></video></div>`,
    setup(root) {
      const v = root.querySelector('video');
      Deck.onChange(() => {
        if (root.classList.contains('active')) { if (v.paused) { v.currentTime = 0; v.play().catch(() => {}); } }
        else v.pause();
      });
      return {};
    },
  });
  clip('ar-mesa', 'Realidad aumentada: la mesa', 'ar-mesa');
  clip('ar-pared', 'Realidad aumentada: la pared', 'ar-pared');

  // Vídeo de YouTube («Head tracking - Wiimote implemention»): se incrusta solo al entrar en la diapositiva y se quita al salir.
  // Necesita conexión; sin ella queda la imagen fija.
  const YT = 'IDnIwS6Z6OQ';
  Deck.register({
    id: 'ventana-3d', steps: 1, title: 'La ventana 3D que sigue la cabeza',
    html: `<div class="mg-yt"><img src="assets/ventana-3d.jpg" alt=""><div class="mg-yt-slot"></div></div>`,
    setup(root) {
      const slot = root.querySelector('.mg-yt-slot');
      Deck.onChange(() => {
        const on = root.classList.contains('active');
        if (on && !slot.firstChild) {
          slot.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${YT}?autoplay=1&mute=1&loop=1&playlist=${YT}&rel=0&playsinline=1" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
        } else if (!on && slot.firstChild && !root.classList.contains('yt-carry')) slot.innerHTML = '';   // yt-carry: la diapositiva siguiente se lo lleva puesto
      });
      return {};
    },
  });
})();
