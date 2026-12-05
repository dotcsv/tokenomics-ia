// 00 · Apertura: Arthur C. Clarke a pantalla completa y su tercera ley por delante.
// Foto: Clarke en el plató de «2001: Una odisea del espacio», febrero de 1965. ITU Pictures, CC BY 2.0 (Wikimedia Commons,
// «Arthur C. Clarke 1965.jpg»): la licencia pide citar al autor, por eso el crédito pequeño de la esquina.
// Cita: tercera ley de Clarke, de la edición revisada de «Profiles of the Future» (1973).
(() => {
  // La cita llega palabra a palabra desde la cámara: cada una nace por detrás del espectador (enorme y desenfocada) y se
  // posa en su sitio. «magia» llega la última, tras una pausa, y se enciende.
  const WORDS = ['«Cualquier', 'tecnología', 'suficientemente', 'avanzada', 'es', 'indistinguible', 'de', 'la'];
  const STEP = 190, LAST = WORDS.length * STEP + 700;
  const quote = WORDS.map((w, i) => `<span class="ck-w" style="--t:${i * STEP}ms">${w}</span>`).join(' ')
    + ` <span class="ck-w ck-magic" style="--t:${LAST}ms"><em>magia</em>.»</span>`;

  Deck.register({
    id: 'clarke',
    steps: 2,
    title: 'La frase de Clarke',
    html: `
      <div class="ck-photo frag" data-in="0"><img src="assets/clarke-1965.jpg" alt="Arthur C. Clarke en 1965"></div>
      <div class="ck-shade"></div>
      <blockquote class="ck-quote">
        <p class="frag" data-in="1">${quote}</p>
        <cite class="frag" data-in="1" style="--d:${LAST + 1900}ms">Arthur C. Clarke</cite>
      </blockquote>
      <span class="ck-credit frag" data-in="0" style="--d:1200ms">Foto: ITU Pictures · CC BY 2.0</span>`,

    // Con la voz activada (tecla V), la cita sigue al ponente: cada palabra llega cuando la pronuncia, y basta empezar a
    // decirla sobre la foto para que arranque. Con la flecha, la cita entra sola como siempre.
    setup(root) {
      const box = root.querySelector('.ck-quote'), words = [...root.querySelectorAll('.ck-w')];
      const TARGET = ['cualquier', 'tecnologia', 'suficientemente', 'avanzada', 'es', 'indistinguible', 'de', 'la', 'magia'];
      const ctx = { shown: 0, byVoice: false, timer: 0 };

      const paint = () => {
        words.forEach((w, i) => w.classList.toggle('said', i < ctx.shown));
        box.classList.toggle('done', ctx.shown >= TARGET.length);
      };
      ctx.clear = () => { clearTimeout(ctx.timer); ctx.shown = 0; box.classList.remove('voice'); paint(); };

      // Cuántas palabras de la cita, en orden, se han dicho ya. Tolera que el reconocedor se coma una o dos palabras
      // por el camino, siempre que la siguiente que oiga sea larga (las cortas —«es», «de», «la»— salen en cualquier frase).
      const heard = said => {
        let p = 0;
        for (const w of said) {
          for (let k = 0; k < 3 && p + k < TARGET.length; k++) {
            if (TARGET[p + k] === w && (k === 0 || w.length >= 5)) { p += k + 1; break; }
          }
          if (p >= TARGET.length) break;
        }
        return p;
      };

      Voice.listen(said => {
        if (!root.classList.contains('active')) return;
        const { step } = Deck.state();
        if (step === 1 && !box.classList.contains('voice')) return;   // la cita ya entró sola, con la flecha
        const p = heard(said);
        if (p <= ctx.shown) return;
        ctx.shown = p;
        if (step === 0) { box.classList.add('voice'); ctx.byVoice = true; Deck.next(); ctx.byVoice = false; }
        requestAnimationFrame(paint);
        // Red de seguridad: si el reconocedor se queda atascado a media frase, la cita termina sola
        clearTimeout(ctx.timer);
        if (p < TARGET.length) ctx.timer = setTimeout(() => { ctx.shown = TARGET.length; paint(); }, 8000);
      });
      return ctx;
    },
    go(ctx, step) {
      if (step === 1 && ctx.byVoice) return;
      ctx.clear();
      if (step < 1) Voice.reset();
    },
  });
})();
