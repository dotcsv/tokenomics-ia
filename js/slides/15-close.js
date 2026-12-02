// 15 · Cierre: tres ideas que aparecen una a una
(() => {
  Deck.register({
    id: 'close',
    steps: 4,
    html: `
      ${Tpl.head({ n: '15', kicker: 'Cierre', title: 'Tres ideas para llevarse' })}
      <ol class="ideas">
        <li class="frag" data-in="1"><div>El token es la unidad de la IA <span>· mide lo que lee, escribe y cuesta</span></div></li>
        <li class="frag" data-in="2"><div>Cada token es más barato <span>· y lo será todavía más</span></div></li>
        <li class="frag" data-in="3"><div>Pero gastamos muchos más <span>· más uso, más razonamiento, más agentes</span></div></li>
      </ol>
      <p class="closing frag" data-in="3" style="--d:900ms">La pregunta ya no es cuánto cuesta preguntarle algo a una IA, sino cuántos tokens estamos dispuestos a gastar en que trabaje para nosotros.</p>`,
  });
})();
