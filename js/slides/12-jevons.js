// 12 · La paradoja de Jevons: cierre de la charla. Retrato y una cita suya.
// Cita: The Coal Question (1865), cap. VII «Of the Economy of Fuel»: «It is the very economy of its use which leads to its
// extensive consumption.» (comprobada en la edición de Econlib el 3-12-2026).
// Retrato: grabado de Popular Science Monthly, vol. 11 (1877), dominio público (Wikimedia Commons).
(() => {
  Deck.register({
    id: 'jevons',
    steps: 2,
    html: `
      ${Tpl.head({ n: '12', kicker: 'Jevons', title: 'La paradoja de Jevons' })}
      <div class="jv">
        <figure class="jv-pic frag" data-in="0" style="--d:300ms">
          <img src="assets/jevons.jpg" alt="William Stanley Jevons">
          <figcaption>William Stanley Jevons · 1835–1882</figcaption>
        </figure>
        <div class="jv-main">
          <h2 class="frag" data-in="0" style="--d:600ms">La paradoja <em>de Jevons</em></h2>
          <blockquote class="quote frag" data-in="1" style="--c:var(--c3)">
            <p>«Es la propia economía en su uso lo que conduce a su consumo a gran escala.»</p>
            <cite>Sobre el carbón · The Coal Question, 1865</cite>
          </blockquote>
        </div>
      </div>`,
  });
})();
