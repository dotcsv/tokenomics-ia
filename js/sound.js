// Efectos de sonido sintetizados en el navegador (Web Audio): sin archivos, sincronizados con las animaciones.
// El audio arranca con la primera tecla o clic (los navegadores no dejan sonar nada antes). Tecla S: silenciar.
const Sfx = (() => {
  let ac = null, out = null, noiseBuf = null, timers = [];
  let muted = false;
  try { muted = localStorage.getItem('sfx-muted') === '1'; } catch (e) {}
  const VOL = 0.5;
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880];   // do, re, mi, sol, la: cualquier combinación suena bien

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    out = ac.createGain();
    out.gain.value = muted ? 0 : VOL;
    out.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ['keydown', 'pointerdown'].forEach(t => addEventListener(t, init, true));

  const ok = () => ac && !muted && !document.hidden;
  // Envolvente: sube en `a` segundos hasta `peak` y cae en `r`
  function env(t, a, r, peak) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
    g.connect(out);
    return g;
  }
  function tone(type, f0, f1, a, r, peak, delay = 0) {
    if (!ok()) return;
    const t = ac.currentTime + delay, o = ac.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + r);
    o.connect(env(t, a, r, peak)); o.start(t); o.stop(t + a + r + .05);
  }
  function noise(ftype, f0, f1, q, a, r, peak, delay = 0) {
    if (!ok()) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + a + r);
    s.connect(f); f.connect(env(t, a, r, peak)); s.start(t, Math.random()); s.stop(t + a + r + .05);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  const api = {
    // Programar un sonido dentro de `ms`; cancel() anula los pendientes (al cambiar de paso)
    at(ms, fn) { timers.push(setTimeout(fn, ms)); },
    cancel() { timers.forEach(clearTimeout); timers = []; },
    note: i => NOTES[((i % 5) + 5) % 5],

    // --- Comunes ---
    tick(f = 880, peak = .07) { tone('sine', f, f, .004, .07, peak); },
    swoosh(dur = 1.2, peak = .05) { noise('lowpass', 180, 900, .7, dur * .45, dur * .55, peak); },
    // --- Apertura ---
    steam(dur = 2.6) { noise('bandpass', 1800, 4200, .6, dur * .35, dur * .65, .09); noise('highpass', 5000, 7000, .5, dur * .2, dur * .5, .03, .15); },
    zap(dur = 1.3) {
      tone('sawtooth', 55, 58, .08, dur, .06); tone('square', 110, 116, .05, dur * .8, .018);
      for (let i = 0; i < 7; i++) noise('highpass', 3500, 6000, 1, .003, rnd(.02, .05), .07, rnd(0, dur * .7));
    },
    data(dur = 1.3) { const n = 16; for (let i = 0; i < n; i++) tone('square', rnd(1200, 3200), 1200, .002, .03, .022, (i / n) * dur + rnd(0, .02)); },
    chips(dur = 1.7) { const n = 12; for (let i = 0; i < n; i++) tone('triangle', NOTES[i % 5] * (i % 3 ? 1 : 2), NOTES[i % 5], .004, .09, .05, (i / n) * dur); },
    title() { [65.41, 98, 130.81, 196].forEach((f, i) => tone('sine', f, f, 1.1, 3.6, i ? .05 : .09)); tone('triangle', 523.25, 523.25, 1.4, 3, .012); },
    // --- Chat ---
    key() { noise('bandpass', rnd(1800, 2600), 1500, 2, .002, .03, .06); tone('sine', rnd(180, 230), 120, .002, .03, .03); },
    send() { noise('bandpass', 500, 2600, 1.2, .08, .22, .07); tone('sine', 420, 840, .02, .16, .05); },
    // --- Red neuronal ---
    read() { noise('bandpass', 900, 2400, 1.5, .1, .25, .04); },
    layer(l) { tone('sine', 196 * Math.pow(1.26, l), 196 * Math.pow(1.26, l), .01, .22, .05); },
    bell(i) { const f = NOTES[((i % 5) + 5) % 5]; tone('sine', f, f, .005, .6, .09); tone('sine', f * 2.01, f * 2.01, .005, .3, .03); },
    land() { tone('sine', 300, 180, .003, .08, .06); },

    toggle() {
      init(); muted = !muted;
      try { localStorage.setItem('sfx-muted', muted ? '1' : '0'); } catch (e) {}
      if (out) out.gain.value = muted ? 0 : VOL;
      toast(muted ? 'Sonido silenciado' : 'Sonido activado');
      if (!muted) api.tick(880);
    },
  };

  let tip = null, tipT = 0;
  function toast(text) {
    if (!tip) {
      tip = document.createElement('div');
      tip.style.cssText = 'position:fixed;right:24px;top:20px;z-index:50;padding:8px 14px;border-radius:999px;font:13px/1 var(--font-mono);letter-spacing:.06em;color:#fff;background:rgba(255,255,255,.1);opacity:0;transition:opacity .3s ease;pointer-events:none';
      document.body.appendChild(tip);
    }
    tip.textContent = text; tip.style.opacity = 1;
    clearTimeout(tipT); tipT = setTimeout(() => { tip.style.opacity = 0; }, 1400);
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 's' || e.key === 'S') api.toggle();
  });
  return api;
})();
