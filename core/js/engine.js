// Motor de la presentación.
// Cada diapositiva se registra con:
//   id, steps (nº de pasos), html, setup(root) -> ctx, go(ctx, step, {instant, dir})
// step = -1 es el estado "vacío" previo a la entrada. dir = 1 avanzando, -1 retrocediendo.
// Fragmentos: data-in="n" (y opcional data-out="m") reciben .on mientras n <= step < m.
// Texto: data-split parte en letras animadas; data-scramble descifra el texto al aparecer.
const Deck = (() => {
  const defs = [];
  const slides = [];
  let cur = -1, step = 0;

  const register = def => defs.push(def);

  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    document.documentElement.style.setProperty('--s', s);
  }

  function splitText(root) {
    root.querySelectorAll('[data-split]').forEach(node => {
      let i = 0;
      node.innerHTML = node.textContent.trim().split(/\s+/)
        .map(w => `<span class="w">${[...w].map(c => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`)
        .join(' ');
    });
  }

  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$#%&*/<>';
  function scramble(node, instant) {
    const final = node.dataset.text ?? (node.dataset.text = node.textContent);
    const token = (node._scr = {});
    if (instant) { node.textContent = final; return; }
    const t0 = performance.now(), dur = 500 + final.length * 35;
    (function frame(now) {
      if (node._scr !== token) return;
      const p = (now - t0) / dur;
      node.textContent = [...final]
        .map((c, i) => (c === ' ' || c === '·' || i / final.length < p ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join('');
      if (p < 1) requestAnimationFrame(frame);
      else node.textContent = final;
    })(t0);
  }

  function applyFragments(S, s, instant) {
    S.el.dataset.step = s;
    S.el.querySelectorAll('[data-in]').forEach(f => {
      const a = +f.dataset.in;
      const b = f.dataset.out !== undefined ? +f.dataset.out : Infinity;
      const on = s >= a && s < b;
      const was = f.classList.contains('on');
      f.classList.toggle('on', on);
      if (on && !was && f.hasAttribute('data-scramble')) scramble(f, instant);
    });
  }

  function setState(S, s, instant, dir) {
    if (instant) S.el.classList.add('instant');
    applyFragments(S, s, instant);
    S.def.go && S.def.go(S.ctx, s, { instant, dir });
    if (instant) { void S.el.offsetWidth; S.el.classList.remove('instant'); }
  }

  function goTo(i, s, dir = 1) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    const S = slides[i];
    s = Math.max(0, Math.min(S.def.steps - 1, s));
    if (i !== cur) {
      const first = cur === -1;
      slides.forEach((o, k) => {
        o.el.classList.toggle('active', k === i);
        o.el.classList.toggle('past', k < i);
        o.el.classList.toggle('future', k > i);
      });
      if ((dir > 0 && s === 0) || (dir < 0 && S.def.replay)) {
        // Entrada hacia delante: partimos de vacío y animamos al paso 0.
        // (Las diapositivas con `replay` repiten esa misma entrada también cuando se llega a ellas retrocediendo.)
        setState(S, -1, true, 1);
        setTimeout(() => { if (cur === i && step === s) setState(S, s, false, 1); }, first ? 300 : 450);
      } else {
        // Entrada hacia atrás o salto: mostramos el estado ya construido
        setState(S, s, true, dir);
      }
    } else {
      setState(S, s, false, dir);
    }
    cur = i; step = s;
    updateHud();
  }

  const next = () => {
    if (cur < 0) return; // aún no ha arrancado
    if (step < slides[cur].def.steps - 1) goTo(cur, step + 1, 1);
    else if (cur < slides.length - 1) goTo(cur + 1, 0, 1);
  };
  const prev = () => {
    if (cur < 0) return;
    if (step > 0) goTo(cur, step - 1, -1);
    else if (cur > 0) goTo(cur - 1, slides[cur - 1].def.steps - 1, -1);
  };

  let hud;
  function updateHud() {
    const total = slides.reduce((a, o) => a + o.def.steps, 0);
    const done = slides.slice(0, cur).reduce((a, o) => a + o.def.steps, 0) + step;
    hud.bar.style.transform = `scaleX(${total > 1 ? done / (total - 1) : 1})`;
    hud.count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    hud.dots.innerHTML = Array.from({ length: slides[cur].def.steps }, (_, k) =>
      `<i class="${k <= step ? 'on' : ''}"></i>`).join('');
    history.replaceState(null, '', `#/${cur + 1}/${step + 1}`);
    listeners.forEach(fn => fn(cur, step));
  }

  // API para la navegación (barra lateral, etc.)
  const listeners = [];
  const onChange = fn => listeners.push(fn);
  const state = () => ({ slide: cur, step });
  const info = () => slides.map(S => {
    const kicker = S.el.querySelector('.kicker');
    const h1 = S.el.querySelector('h1');
    const k = kicker ? kicker.dataset.text ?? kicker.textContent : '';
    return {
      id: S.def.id,
      steps: S.def.steps,
      kicker: S.def.kicker ?? k.split('·').pop().trim(),
      title: S.def.title ?? (h1 ? h1.textContent.trim() : S.def.id),
    };
  });

  // Miniatura: copia estática de la diapositiva en un paso (por defecto, el último).
  // Tras copiarla, la diapositiva vuelve al estado en que estaba.
  // Los id internos (clipPath, filtros…) se renombran para no chocar con los originales.
  function makeThumb(S, k = S.def.steps - 1) {
    const tag = '-th' + k;
    setState(S, k, true, -1);
    const c = S.el.cloneNode(true);
    if (slides[cur] === S) setState(S, step, true, -1); else setState(S, -1, true, 1);
    c.removeAttribute('id');
    c.className = 'slide';
    c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('[id]').forEach(n => { n.id += tag; });
    c.querySelectorAll('[clip-path],[filter],[fill],[stroke],[mask]').forEach(n => {
      for (const a of ['clip-path', 'filter', 'fill', 'stroke', 'mask']) {
        const v = n.getAttribute(a);
        if (v && v.includes('url(#')) n.setAttribute(a, v.replace(/url\(#([^)]+)\)/, 'url(#$1' + tag + ')'));
      }
    });
    return c;
  }
  const thumb = (i, k) => k == null ? slides[i].thumb : makeThumb(slides[i], k);

  function start() {
    const stage = document.querySelector('.stage');
    const world = stage.querySelector('.world');
    defs.forEach(d => {
      const el = document.createElement('section');
      el.className = 'slide future';
      el.id = d.id;
      el.dataset.slide = d.id;
      el.innerHTML = d.html;
      splitText(el);
      world.appendChild(el);
      const S = { def: d, el, ctx: null };
      S.ctx = d.setup ? d.setup(el) : {};
      slides.push(S);
    });
    slides.forEach(S => { S.thumb = makeThumb(S); });

    hud = {
      bar: stage.querySelector('.progress i'),
      count: stage.querySelector('.hud .count'),
      dots: stage.querySelector('.hud .dots'),
    };

    fit();
    addEventListener('resize', fit);

    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest && e.target.closest('.nav')) return; // el panel gestiona su propio teclado
      const k = e.key;
      if (e.shiftKey && k === 'ArrowRight') return goTo(cur + 1, 0, 1);
      if (e.shiftKey && k === 'ArrowLeft') return goTo(cur - 1, 0, 1);
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
      else if (k === 'Home') goTo(0, 0, 1);
      else if (k === 'End') goTo(slides.length - 1, slides[slides.length - 1].def.steps - 1, -1);
      else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      else if (/^[1-9]$/.test(k)) goTo(+k - 1, 0, 1);
    });

    addEventListener('click', e => {
      if (e.target.closest('.nav, .nav-scrim, button, a')) return;
      e.shiftKey ? prev() : next();
    });

    let tx = null;
    addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    addEventListener('touchend', e => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
      tx = null;
    });

    const m = location.hash.match(/^#\/(\d+)(?:\/(\d+))?/);
    const i0 = m ? +m[1] - 1 : 0, s0 = m && m[2] ? +m[2] - 1 : 0;
    const go0 = () => goTo(i0, s0, s0 === 0 ? 1 : -1);
    // Esperamos a las fuentes para que el texto partido no salte
    (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(go0);
  }

  return { register, start, next, prev, goTo, info, state, onChange, thumb };
})();
