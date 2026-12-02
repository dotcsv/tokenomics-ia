// 01 · 2022: llega ChatGPT. Misma estética que los años de la ponencia (2023–2025, en 05-ponencia.js), con la
// interfaz de aquel diciembre recreada en HTML. En el paso 1 la interfaz hace zoom hasta que su cuadro de texto
// ocupa exactamente el sitio del cajetín de la diapositiva siguiente («¿Qué es un token?»), y se funde con él.
(() => {
  // Cajetín de la diapositiva del chat en su primer paso (px del escenario 1920 × 1080): 1160 × 92 centrado
  // en (960, 540) y ampliado ×1,3  →  1508 × 119,6. Si cambia allí (.composer en style.css), hay que cambiarlo aquí.
  const TARGET = { cx: 960, cy: 540, w: 1160 * 1.3 };
  // Interfaz de 2022, en sus propios px: 1416 × 1080 colocada en x = 504 (como la captura de «2022+3»)
  const UI = { x: 504, side: 260, w: 1416, inW: 900, inH: 900 * 92 / 1160, inCy: 940 };
  const inCx = UI.side + (UI.w - UI.side) / 2;
  const s = TARGET.w / UI.inW;
  const zoom = `translate(${(TARGET.cx - UI.x - inCx * s).toFixed(2)}px, ${(TARGET.cy - UI.inCy * s).toFixed(2)}px) scale(${s.toFixed(5)})`;

  const icon = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z"/>',
    warn: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.4v.2"/>',
  };
  // Logotipo de OpenAI (trazado de Simple Icons, CC0), en el hueco que en los otros años ocupa el robot
  const OPENAI = 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z';
  const col = (ic, title, items, link) => `
    <div class="g22-col">
      <svg viewBox="0 0 24 24">${icon[ic]}</svg>
      <h3>${title}</h3>
      ${items.map(t => `<p${link ? ' class="link"' : ''}>${t}</p>`).join('')}
    </div>`;

  Deck.register({
    id: 'pn-2022', steps: 2, kicker: '2022', title: 'Llega ChatGPT',
    html: `
      <div class="pn frag" data-in="0">
        <i class="pn-black"></i>
        <div class="pn-shot g22-wrap" style="left:${UI.x}px;top:0;width:${UI.w}px;height:1080px;--d:150ms">
          <div class="g22" style="--zoom:${zoom}">
            <div class="g22-app">
              <aside>
                <span class="new">+ &nbsp;New chat</span>
                <ul><li>Dark mode</li><li>OpenAI Discord</li><li>Updates &amp; FAQ</li><li>Log out</li></ul>
              </aside>
              <main>
                <h2>ChatGPT</h2>
                <div class="g22-cols">
                  ${col('sun', 'Examples', ['“Explain quantum computing in simple terms” →', '“Got any creative ideas for a 10 year old’s birthday?” →', '“How do I make an HTTP request in Javascript?” →'], true)}
                  ${col('bolt', 'Capabilities', ['Remembers what user said earlier in the conversation', 'Allows user to provide follow-up corrections', 'Trained to decline inappropriate requests'])}
                  ${col('warn', 'Limitations', ['May occasionally generate incorrect information', 'May occasionally produce harmful instructions or biased content', 'Limited knowledge of world and events after 2021'])}
                </div>
                <small>Free Research Preview · December 2022</small>
              </main>
            </div>
            <div class="g22-input" style="left:${inCx - UI.inW / 2}px;top:${(UI.inCy - UI.inH / 2).toFixed(2)}px;width:${UI.inW}px;height:${UI.inH.toFixed(2)}px">
              <svg viewBox="0 0 24 24"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/></svg>
            </div>
          </div>
        </div>
        <i class="pn-fade-left" style="left:${UI.x}px;width:520px"></i>
        <div class="pn-left">
          <p class="pn-year" style="left:63px;top:132.5px;font-size:139px"><span class="pn-up" style="--d:500ms">202<i>2</i></span></p>
          <p class="pn-title" style="left:63px;top:309px;font-size:128px;line-height:154px"><span style="--d:1250ms">LLEGA</span></p>
          <p class="pn-title" style="left:63px;top:463px;font-size:128px;line-height:154px"><span style="--d:1410ms">CHATGPT</span></p>
          <div class="pn-robot pn-logo" style="left:72px;top:690px;width:230px;height:230px;--d:1600ms"><svg viewBox="0 0 24 24"><filter id="pn-thin"><feMorphology operator="erode" radius=".3"/></filter><path d="${OPENAI}" filter="url(#pn-thin)"/></svg></div>
        </div>
        <div class="composer pn-composer">
          <span class="ph">Pregunta lo que quieras</span>
          <span class="send"><svg viewBox="0 0 24 24"><path d="M12 19V6M6 12l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </div>
      </div>`,
    go(ctx, step, { instant, dir }) {
      const root = document.getElementById('pn-2022');
      root.classList.toggle('pn-zoom', step >= 1);
      if (!instant && dir > 0 && step === 1) Sfx.swoosh(1.3, .04);
    },
  });
})();
