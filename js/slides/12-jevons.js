// 12 · La paradoja de Jevons, en dos citas
(() => {
  Deck.register({
    id: 'jevons',
    steps: 3,
    html: `
      ${Tpl.head({ n: '12', kicker: 'Jevons', title: 'Más eficiencia, más consumo', sub: 'Una paradoja de 1865 que explica la IA de hoy' })}
      <div class="quotes">
        <blockquote class="quote frag" data-in="1" style="--c:var(--c3)">
          <p>«Es una completa confusión de ideas suponer que el uso económico del combustible equivale a un menor consumo.»</p>
          <cite>William Stanley Jevons · The Coal Question, 1865</cite>
        </blockquote>
        <blockquote class="quote frag" data-in="2" style="--c:var(--c2)">
          <p>«¡La paradoja de Jevons ataca de nuevo! A medida que la IA se vuelva más eficiente y accesible, su uso se disparará.»</p>
          <cite>Satya Nadella, CEO de Microsoft · enero de 2025, tras la salida de DeepSeek</cite>
        </blockquote>
      </div>`,
  });
})();
