// Motor de tweens mínimo y reversible.
// Cada tween anima propiedades numéricas de un objeto "estado" desde su valor
// ACTUAL hasta el objetivo, así que interrumpir o ir hacia atrás siempre es suave.
const Anim = (() => {
  const running = new Map();

  const ease = {
    linear: t => t,
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    outQuint: t => 1 - Math.pow(1 - t, 5),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    inOutQuint: t => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outExpo: t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  };

  function tween(key, target, to, { duration = 900, delay = 0, easing = ease.inOutCubic, onUpdate } = {}) {
    running.delete(key);
    if (duration <= 0) {
      Object.assign(target, to);
      onUpdate && onUpdate(target);
      return Promise.resolve(true);
    }
    const from = {};
    for (const k in to) from[k] = target[k];
    const token = {};
    running.set(key, token);
    let start = null;
    return new Promise(resolve => {
      function frame(now) {
        if (running.get(key) !== token) return resolve(false);
        if (start === null) start = now + delay;
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const e = easing(t);
        for (const k in to) target[k] = from[k] + (to[k] - from[k]) * e;
        onUpdate && onUpdate(target);
        if (t < 1) requestAnimationFrame(frame);
        else { running.delete(key); resolve(true); }
      }
      requestAnimationFrame(frame);
    });
  }

  // Atajo por diapositiva: ctrl(instant)(clave, {prop: valor}, opciones)
  // Varios tweens de una misma diapositiva pueden avanzar en el mismo fotograma: en vez de redibujar
  // una vez por tween, se marca el estado como sucio y se redibuja una sola vez por fotograma.
  // Los cambios instantáneos siguen dibujándose en el acto (las miniaturas dependen de ello).
  function controller(prefix, state, draw) {
    let queued = false;
    const flush = () => { queued = false; draw(state); };
    const later = () => { if (!queued) { queued = true; requestAnimationFrame(flush); } };
    return instant => (key, to, opts = {}) =>
      tween(prefix + ':' + key, state, to, {
        ...opts,
        duration: instant ? 0 : opts.duration ?? 900,
        delay: instant ? 0 : opts.delay ?? 0,
        onUpdate: instant ? draw : later,
      });
  }

  return { tween, controller, ease };
})();

// Utilidades SVG
const SVG = {
  el(tag, attrs = {}, parent) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  },
  scale: (d0, d1, r0, r1) => v => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0),
  clamp: (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  line: pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(''),
  fmt: (v, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }),
};

// Plantillas de marcado compartidas por las diapositivas
const Tpl = {
  head: ({ n, kicker, title, sub, extra = '' }) => `
    <div class="head">
      <div>
        <div class="kicker frag" data-in="0" data-scramble>${n} · ${kicker}</div>
        <h1 class="frag" data-in="0" data-split style="--d:120ms">${title}</h1>
        ${sub ? `<p class="sub frag" data-in="0" style="--d:550ms">${sub}</p>` : ''}
      </div>
      ${extra}
    </div>`,
  // Nota de fuente al pie de la diapositiva
  foot: (text, step = 0) => `<p class="foot frag" data-in="${step}" style="--d:800ms">${text}</p>`,
};
