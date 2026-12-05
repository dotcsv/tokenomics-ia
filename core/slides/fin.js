// Despedida: última diapositiva de la «Ponencia Noviembre 2026» (ver hola.js, que debe cargarse antes)
(() => {
  const { A, social, slide } = Carlos;
  slide('pn-fin', 'Final', 'Eso es todo', `
    <img class="pi-logo pi-in" src="${A}end-avatar.png" style="left:437px;top:351px;--d:200ms">
    <p class="pi-h pi-in" style="left:807px;top:434px;font-size:69px;--d:500ms">¡Eso es todo! <small>(por ahora...)</small></p>
    ${social(816, 464)}
    <p class="pi-mail pi-in" style="left:818px;top:556px;font-size:32px;--d:1100ms">contacto@dotcsv.com</p>`);
})();
