// 03 · Deep Dream (Google, 2015): la red «alucina» lo que cree ver y lo amplifica en la propia imagen.
// Paso 0, la imagen original; paso 1, fundido lento a la versión soñada; después cada flecha lleva la cámara a una zona
// para ver de cerca lo alucinado, y la última vuelve al plano general.
// Es el ejemplo original del artículo «Inceptionism» de Google (junio de 2015): un cielo con nubes y lo que la red vio
// en él, con los cuatro bichos a los que el propio artículo puso nombre. Las dos mitades están recortadas de
// «skyarrow.png» (1482 × 833 px cada una).
(() => {
  const W = 1920, H = 1080;

  function deepdream({ id, original, sueno, alt, ratio, pies, zonas, credito }) {
    const IH = W / ratio;                         // alto de la imagen ajustada al ancho (lo que sobra se recorta)
    const rotulos = [...pies, ...zonas.map(z => z.pie || null)];
    // Cada rótulo se queda hasta que aparece el siguiente; una zona sin rótulo conserva el anterior.
    const visibles = rotulos.map((t, i) => ({ t, i })).filter(r => r.t);
    const encuadre = zona => {
      if (!zona) return 'translate(0px, 0px) scale(1)';
      const z = zona.z;
      const px = zona.x * W, py = zona.y * IH - (IH - H) / 2;
      const tx = Math.min(0, Math.max(W - W * z, W / 2 - z * px));
      const ty = Math.min(0, Math.max(H - H * z, H / 2 - z * py));
      return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z})`;
    };
    Deck.register({
      id,
      steps: 2 + zonas.length + 1,
      title: 'Deep Dream',
      html: `
        <div class="dd-view">
          <img class="dd-img frag" data-in="0" src="${original}" alt="${alt}">
          <img class="dd-img frag" data-in="1" src="${sueno}" alt="${alt}, pasado por Deep Dream">
        </div>
        <div class="dd-shade"></div>
        <div class="dd-label">
          <b>Deep Dream</b><span>Google · 2015</span>
          <div class="dd-count">${visibles.map((r, k) => {
            const fin = k < visibles.length - 1 ? visibles[k + 1].i : (r.i >= 2 ? 2 + zonas.length : null);
            return `<i class="frag" data-in="${r.i}"${fin != null ? ` data-out="${fin}"` : ''}>${r.t}</i>`;
          }).join('')}</div>
        </div>
        <span class="dd-credit">${credito}</span>`,
      setup(root) {
        return { view: root.querySelector('.dd-view') };
      },
      go(ctx, step, { instant } = {}) {
        const zona = step >= 2 ? zonas[step - 2] : null;   // el último paso (sin zona) vuelve al plano general
        ctx.view.style.transition = instant ? 'none' : '';
        ctx.view.style.transform = encuadre(zona);
      },
    });
  }

  deepdream({
    id: 'deepdream-google',
    original: 'assets/deepdream/cielo-0.jpg',
    sueno: 'assets/deepdream/cielo-sueno.png',
    alt: 'Un cielo con nubes',
    ratio: 1482 / 833,
    pies: ['Un cielo con nubes', 'Lo que la red ve en él'],
    zonas: [                          // los nombres son los del artículo original
      { x: 0.206, y: 0.27, z: 2.6, pie: '«Admiral Dog!»' },
      { x: 0.80, y: 0.17, z: 2.6, pie: '«The Pig-Snail»' },
      { x: 0.87, y: 0.29, z: 2.6, pie: '«The Camel-Bird»' },
      { x: 0.64, y: 0.70, z: 2.6, pie: '«The Dog-Fish»' },
    ],
    credito: 'Mordvintsev, Olah y Tyka · «Inceptionism», Google Research, 2015',
  });
})();
