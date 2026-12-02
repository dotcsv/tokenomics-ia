// 02 · ¿Qué es un token?: un chat mínimo, sin título: la pregunta se la hacemos al propio chat (la cabecera
// sigue en el DOM, invisible, para el índice y para no mover la composición). Se escribe, se envía, el modelo responde
// y al final cada trozo de texto (entrada y salida) se enmarca como un token.
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;
  const COLORS = ['c2', 'c5', 'c3', 'c4', 'c1'];

  // Tokenización ILUSTRATIVA (no es la salida exacta de un tokenizador real). «_» marca el espacio previo.
  // «*» marca negrita (la respuesta lleva el formato típico de un asistente); «- » al inicio, elemento de lista.
  const split = line => {
    const li = line.startsWith('- ');
    const toks = line.replace(/^- /, '').split('|').map(t => ({ t: t.replace(/^_?\*?/, ''), sp: t.startsWith('_'), b: /^_?\*/.test(t) }));
    toks.li = li;
    return toks;
  };
  const PROMPT = split('¿|Qué|_es|_un|_token|?');
  const ANSWER = [
    'Un|_*token|_es|_un|_tro|zo|_de|_texto|:',
    '- A|_veces|_es|_una|_*palabra|_*ent|*era',
    '- Otras|_veces|,|_solo|_un|_*frag|*mento',
    'Leo|_y|_escri|bo|_en|_tokens|,|_y|_cada|_uno|_se|_cuenta|_y|_se|_cob|ra|.',
  ].map(split);
  const PROMPT_TEXT = PROMPT.map(k => (k.sp ? ' ' : '') + k.t).join('');
  const N_OUT = ANSWER.reduce((a, l) => a + l.length, 0);

  // Tecleo humano: ritmo irregular y pausas entre palabras.
  // FRAMES = lo que hay escrito tras cada pulsación; AT = instante (0..1) de cada pulsación.
  const FRAMES = [''], AT = [0];
  {
    let seed = 7, t = 0, cur = '';
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const key = (str, w) => { cur = str; t += w; FRAMES.push(cur); AT.push(t); };
    for (let i = 0; i < PROMPT_TEXT.length; i++) {
      const ch = PROMPT_TEXT[i], prev = PROMPT_TEXT[i - 1];
      key(cur + ch, (prev === ' ' ? 1.9 : ch === ' ' ? 1.2 : .55) + rnd() * rnd() * 1.6);
    }
    AT.forEach((v, i) => { AT[i] = v / t; });
  }

  let n = 0;
  // Identificador numérico de cada token: ILUSTRATIVO también (sale del propio texto, así que el mismo trozo
  // tiene siempre el mismo número, y « un» no es el mismo token que «un»).
  const tokId = k => { let h = 7; for (const ch of (k.sp ? ' ' : '') + k.t) h = (h * 131 + ch.codePointAt(0)) % 99991; return 200 + h % 9700; };
  const tok = (k, cls = '') => `<span class="ctok${k.sp ? ' sp' : ''}${k.b ? ' b' : ''}${cls}" style="--c:var(--${COLORS[n % COLORS.length]});--i:${n++}"><span class="tw"><span class="w">${k.t}</span><span class="id">${tokId(k)}</span></span></span>`;
  const promptHtml = PROMPT.map(k => tok(k)).join('');
  const answerHtml = ANSWER.map(l => `<span class="chat-line${l.li ? ' li' : ''}">${l.map(k => tok(k, ' gen')).join('')}</span>`).join('');

  Deck.register({
    id: 'token',
    steps: 5,
    html: `
      <div class="head-ghost">${Tpl.head({ n: '02', kicker: 'Qué es un token', title: '¿Qué es un token?' })}</div>
      <div class="chat">
        <div class="chat-msg user">
          <div class="bubble">${promptHtml}</div>
          <span class="chat-count">Entrada · ${PROMPT.length} tokens</span>
        </div>
        <div class="chat-msg bot">
          <div class="chat-text">${answerHtml}<i class="chat-dot"></i></div>
          <span class="chat-count">Salida · ${N_OUT} tokens</span>
        </div>
        <div class="composer">
          <span class="ph">Pregunta lo que quieras</span>
          <span class="typed"></span><i class="caret"></i>
          <span class="send"><svg viewBox="0 0 24 24"><path d="M12 19V6M6 12l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </div>
      </div>`,

    setup(root) {
      const typed = root.querySelector('.typed'), composer = root.querySelector('.composer');
      const gen = [...root.querySelectorAll('.ctok.gen')], lines = [...root.querySelectorAll('.chat-line')], dot = root.querySelector('.chat-dot');
      const st = { type: 0, gen: 0 };
      const ctx = { root, st, sent: false };
      function draw() {
        // El texto se teclea en el cajetín; al enviar, el cajetín se vacía y la frase pasa a la conversación
        let f = 0;
        if (!ctx.sent) { const p = clamp(st.type); while (f < AT.length - 1 && AT[f + 1] <= p) f++; }
        if (f !== ctx.f) {
          if (ctx.snd && f > ctx.f && root.classList.contains('active')) Sfx.key();
          ctx.f = f;
          typed.textContent = FRAMES[f];
          composer.classList.toggle('has-text', f > 0);
        }
        // La respuesta se genera token a token
        const count = Math.round(clamp(st.gen) * gen.length);
        if (count !== ctx.count) {
          if (ctx.snd && count > ctx.count && root.classList.contains('active')) Sfx.tick(Sfx.note(count), .05);
          ctx.count = count;
          gen.forEach((g, i) => g.classList.toggle('in', i < count));
          lines.forEach(l => l.classList.toggle('on', l.firstElementChild.classList.contains('in')));
          // El punto va por delante del texto, justo tras el último token generado
          // (cada línea es el origen de coordenadas de sus tokens, así que se suma la posición de la línea)
          const t = gen[Math.max(0, count - 1)], line = t.parentNode;
          dot.style.left = (line.offsetLeft + t.offsetLeft + (count ? t.offsetWidth + 12 : 0)) + 'px';
          dot.style.top = (line.offsetTop + t.offsetTop + (t.offsetHeight - 24) / 2) + 'px';
        }
        root.classList.toggle('chat-gen', ctx.sent && count < gen.length);
      }
      // Paso de los identificadores: cada token cambia su texto por su número y ajusta su ancho. Para poder animar
      // ese ancho hay que fijarlo en px, así que se mide (palabra y número) cuando las fuentes ya están cargadas.
      const tws = [...root.querySelectorAll('.tw')].map(el => ({ el, w: el.querySelector('.w'), id: el.querySelector('.id') }));
      ctx.size = () => tws.forEach(t => { if (t.ww) t.el.style.width = (ctx.ids ? t.iw : t.ww).toFixed(2) + 'px'; });
      const measure = () => {
        tws.forEach(t => { t.el.style.width = ''; });
        const k = root.offsetWidth / (root.getBoundingClientRect().width || root.offsetWidth);
        tws.forEach(t => { t.ww = t.w.getBoundingClientRect().width * k; t.iw = t.id.getBoundingClientRect().width * k; });
        ctx.size();
      };
      document.fonts.ready.then(measure);
      ctx.draw = draw;
      draw();
      ctx.tw = Anim.controller('token', st, draw);
      return ctx;
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant), { root } = ctx;
      // Sonido: teclas al escribir, un soplo al enviar, un tic por token y una cascada al tokenizar
      ctx.snd = !instant;
      if (!instant) {
        Sfx.cancel();
        if (dir > 0 && s === 2) Sfx.send();
        if (dir > 0 && s === 3) for (let i = 0; i < 17; i++) Sfx.at(i * 66, () => Sfx.tick(Sfx.note(i) * (i % 2 ? 1 : .5), .04));
      }
      // Al retroceder se deshace lo mismo y al mismo ritmo, en orden inverso: primero se desgenera la respuesta
      // (o se borra lo tecleado) y solo después el mensaje vuelve al cajetín (o el cajetín se aleja).
      const from = ctx.step ?? -1; ctx.step = s;
      const ungen = !instant && from >= 2 && s === 1, untype = !instant && from === 1 && s === 0;
      const apply = () => {
        ctx.sent = s >= 2;
        root.classList.toggle('chat-typing', s === 1);
        root.classList.toggle('chat-sent', s >= 2);
        ctx.draw();
      };
      clearTimeout(ctx.later);
      if (ungen) ctx.later = setTimeout(apply, 4200);
      else if (untype) ctx.later = setTimeout(apply, 2600);
      else apply();
      root.classList.toggle('tk-split', s >= 3);
      // Paso 4: las palabras se sustituyen por el número de su token, en el color de su recuadro
      ctx.ids = s >= 4;
      root.classList.toggle('tk-ids', ctx.ids);
      ctx.size();
      if (!instant && dir > 0 && s === 4) for (let i = 0; i < 12; i++) Sfx.at(i * 80, () => Sfx.tick(Sfx.note(i + 2), .035));
      tw('type', { type: s >= 1 ? 1 : 0 }, { duration: s === 1 || untype ? 3000 : 250, delay: s === 1 && !ungen ? 900 : 0, easing: E.linear });
      tw('gen', { gen: s >= 2 ? 1 : 0 }, { duration: s >= 2 || ungen ? 4200 : 250, delay: s >= 2 ? 1900 : 0, easing: E.linear });
      ctx.draw();
    },
  });
})();
