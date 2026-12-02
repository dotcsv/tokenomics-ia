// Barra lateral ocultable para saltar entre diapositivas y pasos.
// Se abre con la tecla M o el botón de la esquina superior izquierda (visible al pasar el ratón);
// se cierra con M, Esc, la × o clic fuera.
// Es independiente del tema: crea su propio marcado y sus estilos viven en css/ui.css.
const Nav = (() => {
  let panel, scrim, items, toggleBtn, allBtn, deckBg, open = false, last = [-1, 0];
  const pad = n => String(n).padStart(2, '0');

  function init() {
    const info = Deck.info();
    const total = info.reduce((a, s) => a + s.steps, 0);

    scrim = document.createElement('div');
    scrim.className = 'nav-scrim';

    panel = document.createElement('aside');
    panel.className = 'nav';
    panel.setAttribute('aria-label', 'Índice de diapositivas');
    panel.innerHTML = `
      <header class="nav-head">
        <div>
          <div class="nav-heading">${document.title || 'Diapositivas'}</div>
          <div class="nav-meta">${info.length} diapositivas · ${total} pasos</div>
        </div>
        <button class="nav-close" aria-label="Cerrar índice">
          <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        </button>
      </header>
      <div class="nav-tools">
        <button class="nav-all" aria-pressed="false">
          <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3 3.5h4M3 3.5v9M3 8h4M3 12.5h4M9.5 3.5h4M9.5 8h4M9.5 12.5h4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
          <span class="nav-all-label">Desplegar todos los pasos</span>
        </button>
      </div>
      <ol class="nav-list">
        ${info.map((s, i) => `
          <li class="nav-item" style="--k:${i}">
            <button class="nav-jump" data-i="${i}">
              <span class="nav-thumb"><span class="nav-num">${pad(i + 1)}</span></span>
              <span class="nav-text">
                <span class="nav-kicker">${s.kicker}</span>
                <span class="nav-title">${s.title}</span>
              </span>
            </button>
            <div class="nav-steps">
              ${Array.from({ length: s.steps }, (_, k) =>
                `<button class="nav-step" data-i="${i}" data-k="${k}" aria-label="Diapositiva ${i + 1}, paso ${k + 1}" title="Paso ${k + 1}"></button>`).join('')}
              ${s.steps > 1 ? `<button class="nav-more" data-i="${i}" aria-expanded="false" title="Ver cada paso en miniatura">
                ${s.steps} pasos <svg viewBox="0 0 10 10" width="9" height="9"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>` : ''}
            </div>
            <div class="nav-subs" inert><div class="nav-subs-in"></div></div>
          </li>`).join('')}
      </ol>
      <footer class="nav-foot">
        <span><kbd>M</kbd> índice</span>
        <span><kbd>←</kbd><kbd>→</kbd> navegar</span>
        <span><kbd>F</kbd> pantalla completa</span>
        <span><kbd>C</kbd> modo cine</span>
      </footer>`;
    panel.inert = true;
    document.body.append(scrim, panel);
    items = [...panel.querySelectorAll('.nav-item')];
    // La miniatura toma el fondo de la propia presentación, sea cual sea el tema
    deckBg = getComputedStyle(document.body).background;
    allBtn = panel.querySelector('.nav-all');
    panel.querySelectorAll('.nav-thumb').forEach((t, i) => {
      const slide = Deck.thumb(i);
      slide.style.background = deckBg; // a tamaño real; se reduce junto con la diapositiva
      t.prepend(slide);
    });

    const corner = document.createElement('div');
    corner.className = 'nav-corner';
    corner.innerHTML = `
      <button class="nav-toggle" aria-label="Abrir índice" aria-expanded="false">
        <svg viewBox="0 0 16 16" width="14" height="14"><rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M6 2.5v11" stroke="currentColor" stroke-width="1.3"/></svg>
        Diapositivas
      </button>
      <button class="nav-toggle cine-toggle" aria-label="Modo cine" aria-pressed="false" title="Modo cine (C): tapa lo que queda fuera del marco">
        <svg viewBox="0 0 16 16" width="14" height="14"><rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect class="bars" x="1.5" y="1.5" width="13" height="3.2" fill="currentColor"/><rect class="bars" x="1.5" y="11.3" width="13" height="3.2" fill="currentColor"/></svg>
        Cine
      </button>`;
    document.body.append(corner);
    toggleBtn = corner.querySelector('.nav-toggle');
    toggleBtn.addEventListener('click', () => toggle());
    // Modo cine: todo lo que quede fuera del marco 16:9 de la diapositiva se tapa en negro. Se recuerda entre sesiones.
    const cineBtn = corner.querySelector('.cine-toggle');
    const mask = document.createElement('div');
    mask.className = 'cine-mask';
    document.querySelector('.stage').append(mask);
    const cine = on => {
      document.body.classList.toggle('cine', on);
      cineBtn.setAttribute('aria-pressed', on);
      try { localStorage.setItem('cine', on ? '1' : '0'); } catch (e) {}
    };
    let saved = false;
    try { saved = localStorage.getItem('cine') === '1'; } catch (e) {}
    cine(saved);
    cineBtn.addEventListener('click', () => { cine(!document.body.classList.contains('cine')); cineBtn.blur(); });
    scrim.addEventListener('click', () => toggle(false));
    panel.querySelector('.nav-close').addEventListener('click', () => toggle(false));

    panel.addEventListener('click', e => {
      if (e.target.closest('.nav-all')) return expandAll(allBtn.getAttribute('aria-pressed') !== 'true');
      const more = e.target.closest('.nav-more');
      if (more) { expand(+more.dataset.i, more.getAttribute('aria-expanded') !== 'true'); return syncAll(); }
      const b = e.target.closest('.nav-jump, .nav-step, .nav-sub');
      if (!b) return;
      const i = +b.dataset.i;
      const { slide, step } = Deck.state();
      if (b.classList.contains('nav-jump')) {
        if (i !== slide) Deck.goTo(i, 0, 1);
        toggle(false);
      } else {
        const k = +b.dataset.k;
        // Mismo slide: anima hasta el paso. Otro slide: aparece ya construido en ese paso.
        Deck.goTo(i, k, i === slide ? (k >= step ? 1 : -1) : -1);
        if (b.classList.contains('nav-sub')) toggle(false);
      }
    });

    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggle(); }
      else if (e.key === 'c' || e.key === 'C') { e.preventDefault(); cine(!document.body.classList.contains('cine')); }
      else if (e.key === 'Escape' && open) toggle(false);
    });

    Deck.onChange(update);
    const st = Deck.state();
    if (st.slide >= 0) update(st.slide, st.step);
  }

  // Despliega los pasos de una diapositiva como miniaturas propias (se generan la primera vez)
  function expand(i, on) {
    const li = items[i], wrap = li.querySelector('.nav-subs'), subs = li.querySelector('.nav-subs-in'), more = li.querySelector('.nav-more');
    if (!more) return;
    if (on && !subs.childElementCount) {
      const n = li.querySelectorAll('.nav-step').length;
      for (let k = 0; k < n; k++) {
        const b = document.createElement('button');
        b.className = 'nav-sub';
        b.dataset.i = i; b.dataset.k = k;
        b.style.setProperty('--k', k);
        b.setAttribute('aria-label', `Diapositiva ${i + 1}, paso ${k + 1}`);
        b.innerHTML = `<span class="nav-thumb nav-sthumb"></span><span class="nav-sub-label">Paso ${k + 1}<small> / ${n}</small></span>`;
        const slide = Deck.thumb(i, k);
        slide.style.background = deckBg;
        b.firstChild.prepend(slide);
        subs.append(b);
      }
    }
    void wrap.offsetHeight;   // que el primer despliegue también se anime
    li.classList.toggle('open', on);
    wrap.inert = !on;
    more.setAttribute('aria-expanded', on);
    update(...last);
  }
  function syncAll() {
    const mores = [...panel.querySelectorAll('.nav-more')];
    const all = mores.length > 0 && mores.every(m => m.getAttribute('aria-expanded') === 'true');
    allBtn.setAttribute('aria-pressed', all);
    allBtn.querySelector('.nav-all-label').textContent = all ? 'Plegar todos los pasos' : 'Desplegar todos los pasos';
  }
  function expandAll(on) {
    items.forEach((_, i) => expand(i, on));
    syncAll();
  }

  function update(cur, step) {
    last = [cur, step];
    items.forEach((li, i) => {
      li.querySelectorAll('.nav-sub').forEach((b, k) => b.classList.toggle('cur', i === cur && k === step));
      li.classList.toggle('current', i === cur);
      li.querySelectorAll('.nav-step').forEach((b, k) => {
        b.classList.toggle('done', i < cur || (i === cur && k < step));
        b.classList.toggle('cur', i === cur && k === step);
      });
    });
  }

  function toggle(force) {
    open = force ?? !open;
    document.body.classList.toggle('nav-open', open);
    panel.inert = !open;
    toggleBtn.setAttribute('aria-expanded', open);
    if (open) {
      const cur = panel.querySelector('.nav-item.current .nav-jump') || panel.querySelector('.nav-jump');
      cur && cur.focus({ preventScroll: true });
      cur && cur.scrollIntoView({ block: 'nearest' });
    } else if (panel.contains(document.activeElement)) {
      document.activeElement.blur(); // devolvemos el teclado a la presentación
    }
  }

  return { init, toggle };
})();
