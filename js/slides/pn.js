// Piezas comunes de las diapositivas copiadas de la «Ponencia Noviembre 2026» (años 2023–2025)
const Pn = (() => {
  const A = 'assets/ponencia/';
  // Año: entra «2022+N»; después el «+N» se funde con la fecha y el último dígito rueda como un contador
  // hasta 2022+N, que se queda en el color de la nota.
  const year = (n, color, x, cy, size) => {
    const digits = Array.from({ length: n + 1 }, (_, k) => `<i${k ? ` style="color:${color}"` : ''}>${2 + k}</i>`).join('');
    return `<p class="pn-year" style="left:${x}px;top:${cy}px;font-size:${size}px;--n:${n}">`
      + `<span class="pn-up" style="--d:500ms">202</span>`
      + `<span class="pn-up pn-roll" style="--d:500ms"><span>${digits}</span></span>`
      + `<b class="pn-plus" style="--d:1050ms;color:${color}"><span>+${n}</span></b></p>`;
  };
  const lines = (words, x, cys, size, lh) => words.map((w, i) =>
    `<p class="pn-title" style="left:${x}px;top:${cys[i]}px;font-size:${size}px;line-height:${lh}px"><span style="--d:${1250 + i * 160}ms">${w}</span></p>`).join('');
  // (dark: el degradado del pie es oscuro y translúcido en vez de azul, como en las diapositivas 15 y 19)
  const level = (html, dark) => `<i class="pn-fade-blue${dark ? ' pn-fade-dark' : ''}"></i><p class="pn-level"><span style="--d:900ms">${html}</span></p>`;
  const slide = (id, kicker, title, bg, body, extra = {}) => Deck.register({
    id, steps: 1, kicker, title, replay: true,
    html: `<div class="pn frag" data-in="0" style="background:${bg}">${body}</div>`,
    ...extra,
  });
  return { A, year, lines, level, slide };
})();
