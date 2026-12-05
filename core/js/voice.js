// Voz: las diapositivas pueden escuchar al ponente (Web Speech API; funciona en Chrome y Edge, con micrófono y conexión).
// Tecla V: activa o desactiva la escucha. Una presentación puede empezar escuchando con Voice.toggle(true) en su index.html. Un punto discreto abajo a la izquierda indica el estado.
//   Voice.listen(fn)  -> fn(palabras) cada vez que cambia lo oído; palabras = todo lo dicho desde el último reset(),
//                        en minúsculas, sin tildes ni signos. Devuelve una función para dejar de escuchar.
//   Voice.reset()     -> olvida lo oído hasta ahora.
//   Voice.feed(texto) -> simula que se ha dicho ese texto (pruebas, o plan B desde la consola).
//   Voice.on          -> true si está escuchando.
const Voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const subs = [];
  let rec = null, on = false, dot = null;
  let past = '', session = '', interim = '';   // sesiones ya cerradas · finales de la sesión en curso · provisional

  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const emit = () => { const w = norm(`${past} ${session} ${interim}`); subs.forEach(fn => fn(w)); };

  function mark(state, tip) {
    if (!dot) { dot = document.createElement('i'); dot.className = 'voice-dot'; document.body.appendChild(dot); }
    dot.dataset.state = state;
    dot.title = tip || '';
  }

  function begin() {
    rec = new SR();
    rec.lang = 'es-ES';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = e => {
      session = ''; interim = '';
      for (const r of e.results) { if (r.isFinal) session += ' ' + r[0].transcript; else interim += ' ' + r[0].transcript; }
      mark(interim ? 'hearing' : 'listening');
      emit();
    };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { on = false; mark('error', 'Micrófono no permitido'); }
      else if (e.error === 'network') { on = false; mark('error', 'Sin conexión con el servicio de voz'); }
    };
    // El navegador corta la escucha cada cierto tiempo: la retomamos mientras siga activada
    rec.onend = () => { past += ' ' + session + ' ' + interim; session = interim = ''; if (on) setTimeout(() => on && begin(), 150); };
    try { rec.start(); mark('listening'); } catch (err) { on = false; mark('error', String(err)); }
  }

  function toggle(v = !on) {
    if (v === on) return;
    if (v && !SR) return mark('error', 'Este navegador no reconoce voz: usa Chrome');
    on = v;
    if (on) begin(); else { rec && rec.stop(); mark('off'); }
  }

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('.nav'))) return;
    if (e.key === 'v' || e.key === 'V') { e.preventDefault(); toggle(); }
  });

  return {
    listen(fn) { subs.push(fn); return () => subs.splice(subs.indexOf(fn), 1); },
    reset() { past = session = interim = ''; },
    feed(t) { past += ' ' + t; emit(); },
    toggle,
    get on() { return on; },
    supported: !!SR,
  };
})();
