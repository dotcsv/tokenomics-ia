// 05b · Animación de la diapositiva de IA agéntica (la de 05-polo.js), sin tocar aquel archivo.
// Aquella diapositiva es un lienzo pintado de una vez, que además hace de pantalla en la escena 3D. Aquí se le pone
// encima una réplica exacta en SVG (mismas medidas, tipos y colores) que sí se anima:
//   · al entrar, el título sube letra a letra y las cuatro cajas del bucle aparecen una tras otra, cada una «lanzando»
//     su flecha a la siguiente, hasta que se dibuja la vuelta al principio;
//   · después el bucle queda vivo: Planifica, Actúa y Comprueba se encienden por turno y un punto de luz recorre las
//     flechas y la vuelta, una y otra vez («y vuelta a empezar, sola, hasta acabar»).
// Al avanzar (el viaje 3D) la réplica se funde y deja ver la pantalla de verdad, que es la misma imagen quieta.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const PASOS = [['Objetivo', 'le das una meta,\nno un prompt', '#8b7bff'], ['Planifica', 'la parte en pasos\ny decide el orden', '#4aa8ff'], ['Actúa', 'usa herramientas:\ncódigo, web, apps', '#2fe0c0'], ['Comprueba', 'mira el resultado\ny corrige', '#ffb648']];
  const BW = 360, BH = 250, X0 = 140, Y0 = 560, HUECO = 67, CY = Y0 + BH / 2;
  const X = i => X0 + i * (BW + HUECO);
  const XA = X(3) + BW / 2, XB = X(1) + BW / 2;
  const T0 = 1.25, DT = .5;                       // cuándo entra la primera caja y cada cuánto las demás
  const T_VUELTA = T0 + 3 * DT + .75;             // cuándo empieza a dibujarse la vuelta
  const T_FIN = T_VUELTA + 1.9;                   // fin de la entrada: empieza el bucle vivo

  // Dónde cae cada letra del título, medido con el mismo tipo que usa el lienzo (así el interletraje coincide)
  function letras(texto, fuente, x) {
    const g = document.createElement('canvas').getContext('2d'); g.font = fuente;
    return [...texto].map((l, i) => ({ l, x: x + g.measureText(texto.slice(0, i)).width }));
  }

  function svg() {
    const titulo = letras('IA agéntica', '700 150px "Space Grotesk", sans-serif', 132);
    const cajas = PASOS.map(([t, d, c], i) => {
      const x = X(i), ini = (T0 + i * DT).toFixed(2);
      return `
      <g class="ia-caja" style="--ini:${ini}s; --c:${c}">
        <rect class="ia-luz" x="${x}" y="${Y0}" width="${BW}" height="${BH}" rx="22"/>
        <rect x="${x}" y="${Y0}" width="${BW}" height="${BH}" rx="22" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.10)" stroke-width="2"/>
        <path class="ia-barra" d="M${x},${Y0 + 8} A8,8 0 0 1 ${x + 8},${Y0} H${x + BW - 8} A8,8 0 0 1 ${x + BW},${Y0 + 8} Z" fill="${c}"/>
        <text x="${x + 34}" y="${Y0 + 66}" class="ia-mono" fill="${c}">0${i + 1}</text>
        <text x="${x + 34}" y="${Y0 + 130}" class="ia-nombre">${t}</text>
        ${d.split('\n').map((l, k) => `<text x="${x + 34}" y="${Y0 + 178 + k * 36}" class="ia-desc">${l}</text>`).join('')}
      </g>
      ${i < 3 ? `<path class="ia-flecha" pathLength="1" style="--ini:${(+ini + .32).toFixed(2)}s" d="M${x + BW + 14},${CY} H${x + BW + HUECO - 14} M${x + BW + HUECO - 26},${CY - 10} L${x + BW + HUECO - 14},${CY} L${x + BW + HUECO - 26},${CY + 10}"/>` : ''}`;
    }).join('');
    const vuelta = `M${XA},${Y0 + BH + 14} V${Y0 + BH + 70} H${XB} V${Y0 + BH + 18}`;
    return `
    <svg class="ia" viewBox="0 0 1920 1080" xmlns="${NS}" aria-hidden="true">
      <defs>
        <radialGradient id="ia-g1" gradientUnits="userSpaceOnUse" cx="1500" cy="0" r="1100"><stop offset="0" stop-color="rgb(139,123,255)" stop-opacity=".20"/><stop offset="1" stop-color="rgb(139,123,255)" stop-opacity="0"/></radialGradient>
        <radialGradient id="ia-g2" gradientUnits="userSpaceOnUse" cx="100" cy="1080" r="900"><stop offset="0" stop-color="rgb(47,224,192)" stop-opacity=".14"/><stop offset="1" stop-color="rgb(47,224,192)" stop-opacity="0"/></radialGradient>
        <clipPath id="ia-corte"><rect x="0" y="195" width="1920" height="175"/></clipPath>
        <mask id="ia-mascara" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><path class="ia-traza" pathLength="1" style="--ini:${T_VUELTA.toFixed(2)}s" d="${vuelta}" fill="none" stroke="#fff" stroke-width="12"/></mask>
        <filter id="ia-brillo" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1920" height="1080" fill="#07080c"/>
      <rect class="ia-halo" width="1920" height="1080" fill="url(#ia-g1)" style="--ini:0s"/>
      <rect class="ia-halo" width="1920" height="1080" fill="url(#ia-g2)" style="--ini:.25s"/>
      <text x="140" y="170" class="ia-mono ia-sube" fill="#2fe0c0" xml:space="preserve" style="--ini:.15s">L O   S I G U I E N T E</text>
      <g clip-path="url(#ia-corte)">${titulo.map(({ l, x }, i) => `<text x="${x.toFixed(2)}" y="330" class="ia-letra" style="--ini:${(.3 + i * .045).toFixed(3)}s">${l === ' ' ? '' : l}</text>`).join('')}</g>
      <text x="140" y="410" class="ia-sub ia-sube" style="--ini:.95s">De responder preguntas a terminar el trabajo</text>
      ${cajas}
      <g mask="url(#ia-mascara)"><path d="${vuelta}" fill="none" stroke="#5a6272" stroke-width="3" stroke-dasharray="10 10"/></g>
      <path class="ia-punta" style="--ini:${(T_VUELTA + 1.15).toFixed(2)}s" d="M${XB - 10},${Y0 + BH + 30} L${XB},${Y0 + BH + 16} L${XB + 10},${Y0 + BH + 30}" fill="none" stroke="#5a6272" stroke-width="3"/>
      <text x="${(XA + XB) / 2}" y="${Y0 + BH + 110}" class="ia-mono ia-sube" fill="#7d8699" text-anchor="middle" style="--ini:${(T_VUELTA + .9).toFixed(2)}s">y vuelta a empezar, sola, hasta acabar</text>
      <path class="ia-ruta" d="${vuelta}" fill="none" stroke="none"/>
      <circle class="ia-punto" r="6" filter="url(#ia-brillo)"/>
    </svg>`;
  }

  // ---------- El bucle vivo ----------
  // Un ciclo: Planifica, flecha, Actúa, flecha, Comprueba y la vuelta por debajo hasta Planifica
  const CICLO = 6.4, TRAMOS = [[1, 1.5], ['f', .35, 1], [2, 1.5], ['f', .35, 2], [3, 1.5], ['v', 1.2]];
  const suave = x => x * x * (3 - 2 * x);
  function anima(el) {
    const luces = [...el.querySelectorAll('.ia-luz')], punto = el.querySelector('.ia-punto'), ruta = el.querySelector('.ia-ruta'), largo = ruta.getTotalLength();
    let raf = 0, t0 = 0;
    const cuadro = now => {
      const t = ((now - t0) / 1000) % CICLO; let a = 0;
      const luz = [.55, 0, 0, 0]; let px = 0, py = 0, pc = '#fff', po = 0;
      for (const [q, d, i] of TRAMOS) {
        if (t < a + d) {
          const k = (t - a) / d;
          if (typeof q === 'number') luz[q] = Math.sin(Math.PI * Math.min(1, k * 1.15)) ** .6;      // la caja se enciende y se apaga
          else if (q === 'f') { px = X(i) + BW + 6 + suave(k) * (HUECO - 12); py = CY; pc = PASOS[i + 1][2]; po = Math.sin(Math.PI * k); luz[i] = .25 * (1 - k); luz[i + 1] = .25 * k; }
          else { const p = ruta.getPointAtLength(suave(k) * largo); px = p.x; py = p.y; pc = PASOS[1][2]; po = Math.min(1, Math.sin(Math.PI * k) * 1.6); }
          break;
        }
        a += d;
      }
      luces.forEach((l, i) => { l.style.opacity = luz[i].toFixed(3); });
      punto.setAttribute('cx', px.toFixed(1)); punto.setAttribute('cy', py.toFixed(1)); punto.setAttribute('fill', pc); punto.style.opacity = po.toFixed(3);
      raf = requestAnimationFrame(cuadro);
    };
    return {
      anda(retraso) { cancelAnimationFrame(raf); t0 = performance.now() + retraso * 1000; luces.forEach(l => { l.style.opacity = 0; }); punto.style.opacity = 0; raf = requestAnimationFrame(function espera(now) { if (now < t0) raf = requestAnimationFrame(espera); else cuadro(now); }); },
      para() { cancelAnimationFrame(raf); },
    };
  }

  // ---------- Enganche: se monta la primera vez que la diapositiva está en pantalla ----------
  let capa = null, bucle = null, antes = { activa: false, paso: -1 };
  Deck.onChange(() => {
    const raiz = document.querySelector('.slide.active[data-slide="polo"]');
    const paso = raiz ? Deck.state().step : -1, activa = !!raiz;
    if (activa && !capa) {
      const caja = raiz.querySelector('.pd'); if (!caja) return;
      caja.insertAdjacentHTML('beforeend', svg()); capa = caja.querySelector('.ia'); bucle = anima(capa);
    }
    if (!capa) return;
    if (activa && paso === 0) {
      if (!antes.activa || antes.paso !== 0) {
        const corte = antes.activa;              // se vuelve atrás desde el viaje: sin repetir la entrada
        capa.classList.remove('ia-entra', 'ia-fuera'); capa.classList.toggle('ia-ya', corte);
        void capa.getBoundingClientRect(); capa.classList.add('ia-entra');
        bucle.anda(corte ? .4 : T_FIN);
      }
    } else {
      bucle.para(); capa.classList.add('ia-fuera');
      if (!activa) capa.classList.remove('ia-entra');
    }
    antes = { activa, paso };
  });
})();
