// 05 · IA agéntica… y la cámara se echa atrás: la diapositiva era la pantalla del patio del Polo Digital de Málaga.
// Paso 0: la diapositiva llena el cuadro. Paso 1 (un solo clic): la cámara se acerca al robot ponente, retrocede por el
// pasillo, sale de espaldas por la recepción y la puerta, pasea y sobrevuela el jardín de la antigua Tabacalera y vuelve a
// entrar hasta la pantalla, que ahora muestra la frase de Clarke con la que abre la charla.
// Todo es geometría y texturas generadas aquí; three.js se carga desde el CDN (mapa de importación en index.html).
// Sin conexión la diapositiva se queda plana (el mismo lienzo), sin la parte 3D.
// Referencias: fotos de la fachada (ladrillo + paños blancos, letras POLO DIGITAL en el césped, banderolas),
// de la recepción (techo y mostrador de OSB, pared verde con el cartel «Welcome to Fabulous Polo Digital»)
// y del patio (nave blanca con ventanales a dos alturas, lucernario, escenario negro, suelo de colores).
(() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
  const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const sss = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const libs = () => Promise.all([
    import('three'),
    import('three/addons/loaders/FontLoader.js'),
    import('three/addons/geometries/TextGeometry.js'),
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/postprocessing/ShaderPass.js'),
    import('three/addons/postprocessing/GTAOPass.js'),
    import('three/addons/loaders/RGBELoader.js'),
    import('three/addons/geometries/RoundedBoxGeometry.js'),
  ]);

  // Texturas fotográficas y cielo HDRI (Poly Haven, CC0), guardados en assets/polo. Si faltan, se usan las pintadas aquí.
  const FOTOS = ['brick_wall_006', 'painted_plaster_wall', 'concrete_pavement_02', 'rectangular_paving', 'leafy_grass', 'asphalt_04', 'gravel_concrete_03', 'aerial_beach_01', 'palm_tree_bark', 'smooth_concrete_floor'];
  async function fotos(L) {
    try {
      const THREE = L[0], { RGBELoader } = L[10], dir = 'assets/polo/', tl = new THREE.TextureLoader();
      const una = async (f, color) => { const t = await tl.loadAsync(dir + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
      const t = {};
      await Promise.all(FOTOS.map(async id => { const [d, n] = await Promise.all([una(id + '_diff.jpg', true), una(id + '_nor.jpg', false)]); t[id] = { map: d, normalMap: n }; }));
      const [cielo, hdr] = await Promise.all([una('cielo.jpg', true), new RGBELoader().setDataType(THREE.FloatType).loadAsync(dir + 'cielo_1k.hdr')]);
      cielo.wrapT = THREE.ClampToEdgeWrapping; hdr.wrapS = THREE.RepeatWrapping;
      // Dónde está el sol en el HDRI (con la misma proyección que una esfera de three.js)
      const { data, width: w, height: h } = hdr.image; let mx = 0;
      for (let i = 0; i < w * h; i++) mx = Math.max(mx, data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]);
      const sol = new THREE.Vector3();
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4, l = data[k] + data[k + 1] + data[k + 2]; if (l < mx * .4) continue;
        const th = (j + .5) / h * Math.PI, ph = (i + .5) / w * Math.PI * 2;
        sol.x += -Math.cos(ph) * Math.sin(th) * l; sol.y += Math.cos(th) * l; sol.z += Math.sin(ph) * Math.sin(th) * l;
      }
      sol.normalize(); if (sol.y < 0) sol.y = -sol.y;
      // Color del horizonte (para la bruma)
      const c = lienzo(256, 128, g => g.drawImage(cielo.image, 0, 0, 256, 128)).getContext('2d').getImageData(0, 60, 256, 2).data; let hr = 0, hg = 0, hb = 0;
      for (let i = 0; i < c.length; i += 4) { hr += c[i]; hg += c[i + 1]; hb += c[i + 2]; }
      const n = c.length / 4 * 255;
      return { t, cielo, hdr, sol, horizonte: new THREE.Color().setRGB(hr / n, hg / n, hb / n, THREE.SRGBColorSpace) };
    } catch (e) { console.warn('[polo] sin texturas fotográficas; se usan las pintadas', e); return null; }
  }

  // ---------- Texturas pintadas en lienzos ----------
  function lienzo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); return c; }
  const ruido = (g, w, h, n, a, r) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };

  // La diapositiva de IA agéntica, a 1920 × 1080
  function diapositiva() {
    return lienzo(1920, 1080, (g, w, h) => {
      g.fillStyle = '#07080c'; g.fillRect(0, 0, w, h);
      let gr = g.createRadialGradient(1500, 0, 0, 1500, 0, 1100); gr.addColorStop(0, 'rgba(139,123,255,.20)'); gr.addColorStop(1, 'rgba(139,123,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      gr = g.createRadialGradient(100, 1080, 0, 100, 1080, 900); gr.addColorStop(0, 'rgba(47,224,192,.14)'); gr.addColorStop(1, 'rgba(47,224,192,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillStyle = '#2fe0c0'; g.font = '500 24px "JetBrains Mono", monospace'; g.fillText('L O   S I G U I E N T E', 140, 170);
      g.fillStyle = '#eef1f7'; g.font = '700 150px "Space Grotesk", sans-serif'; g.fillText('IA agéntica', 132, 330);
      g.fillStyle = '#7d8699'; g.font = '500 40px "Space Grotesk", sans-serif'; g.fillText('De responder preguntas a terminar el trabajo', 140, 410);
      // El bucle del agente
      const pasos = [['Objetivo', 'le das una meta,\nno un prompt', '#8b7bff'], ['Planifica', 'la parte en pasos\ny decide el orden', '#4aa8ff'], ['Actúa', 'usa herramientas:\ncódigo, web, apps', '#2fe0c0'], ['Comprueba', 'mira el resultado\ny corrige', '#ffb648']];
      const bw = 360, bh = 250, x0 = 140, y0 = 560, hueco = 67;
      pasos.forEach(([t, d, c], i) => {
        const x = x0 + i * (bw + hueco);
        g.fillStyle = 'rgba(255,255,255,.04)'; g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 2;
        g.beginPath(); g.roundRect(x, y0, bw, bh, 22); g.fill(); g.stroke();
        g.fillStyle = c; g.beginPath(); g.roundRect(x, y0, bw, 8, [22, 22, 0, 0]); g.fill();
        g.font = '500 24px "JetBrains Mono", monospace'; g.fillText('0' + (i + 1), x + 34, y0 + 66);
        g.fillStyle = '#eef1f7'; g.font = '700 52px "Space Grotesk", sans-serif'; g.fillText(t, x + 34, y0 + 130);
        g.fillStyle = '#9aa3b2'; g.font = '500 27px "Space Grotesk", sans-serif'; d.split('\n').forEach((l, k) => g.fillText(l, x + 34, y0 + 178 + k * 36));
        if (i < 3) { g.strokeStyle = '#5a6272'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + bw + 14, y0 + bh / 2); g.lineTo(x + bw + hueco - 14, y0 + bh / 2); g.moveTo(x + bw + hueco - 26, y0 + bh / 2 - 10); g.lineTo(x + bw + hueco - 14, y0 + bh / 2); g.lineTo(x + bw + hueco - 26, y0 + bh / 2 + 10); g.stroke(); }
      });
      // Vuelta al principio
      g.strokeStyle = '#5a6272'; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath();
      const xa = x0 + 3 * (bw + hueco) + bw / 2, xb = x0 + (bw + hueco) + bw / 2;
      g.moveTo(xa, y0 + bh + 14); g.lineTo(xa, y0 + bh + 70); g.lineTo(xb, y0 + bh + 70); g.lineTo(xb, y0 + bh + 18); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(xb - 10, y0 + bh + 30); g.lineTo(xb, y0 + bh + 16); g.lineTo(xb + 10, y0 + bh + 30); g.stroke();
      g.fillStyle = '#7d8699'; g.font = '500 24px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText('y vuelta a empezar, sola, hasta acabar', (xa + xb) / 2, y0 + bh + 110);
    });
  }

  // La diapositiva que abre la charla (00-clarke.js) tal como queda al final: la foto, el velo y la cita entera
  function clarke(img) {
    return lienzo(1920, 1080, (g, w, h) => {
      g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h);
      const e = Math.max(w / img.width, h / img.height) , iw = img.width * e, ih = img.height * e;
      g.save(); g.translate(w / 2, h / 2); g.scale(1.1, 1.1); g.translate(-w / 2, -h / 2);
      g.filter = 'grayscale(1) contrast(1.05)'; g.drawImage(img, (w - iw) * .5, (h - ih) * .22, iw, ih); g.restore(); g.filter = 'none';
      let gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(5,6,10,.94)'); gr.addColorStop(.42, 'rgba(5,6,10,.72)'); gr.addColorStop(.75, 'rgba(5,6,10,.15)'); gr.addColorStop(1, 'rgba(5,6,10,.15)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      gr = g.createLinearGradient(0, h, 0, h * .55); gr.addColorStop(0, 'rgba(5,6,10,.8)'); gr.addColorStop(1, 'rgba(5,6,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '500 92px "Space Grotesk", sans-serif'; g.letterSpacing = '-2.76px'; g.fillStyle = '#eef1f7';
      // (posiciones medidas en la diapositiva real)
      [['«Cualquier', 140, 0], ['tecnología', 618, 0], ['suficientemente', 140, 1], ['avanzada', 140, 2], ['es', 559, 2], ['indistinguible', 140, 3], ['de', 140, 4], ['la', 268, 4]]
        .forEach(([t, x, l]) => g.fillText(t, x, 410 + l * 99.4));
      const y = 410 + 4 * 99.4, am = g.measureText('magia').width;
      g.fillText('.»', 360 + am, y);
      g.fillStyle = '#ffc46b'; g.shadowColor = 'rgba(255,196,107,.65)'; g.shadowBlur = 70; g.fillText('magia', 360, y); g.shadowBlur = 0; g.shadowColor = 'transparent';
      g.font = '400 26px "JetBrains Mono", monospace'; g.letterSpacing = '3.64px'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText('ARTHUR C. CLARKE', 140, 914);
      g.font = '400 14px "JetBrains Mono", monospace'; g.letterSpacing = '0px'; g.fillStyle = 'rgba(255,255,255,.4)'; g.textAlign = 'right'; g.fillText('Foto: ITU Pictures · CC BY 2.0', w - 40, 1043);
    });
  }

  function pinturas() {
    const r = azar(7);
    const T = {};
    // Ladrillo visto: 8 × 26 piezas en 2 × 1,95 m
    const filas = 26, cols = 8;
    const piezas = [];
    for (let j = 0; j < filas; j++) for (let i = -1; i < cols; i++) piezas.push([i + (j % 2) * .5, j, r(), r()]);
    T.ladrillo = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#cfc0a6'; g.fillRect(0, 0, w, h);
      const bw = w / cols, bh = h / filas;
      for (const [i, j, a, b] of piezas) {
        const l = 44 + a * 12, s = 44 + b * 14, t = 20 + b * 7;
        g.fillStyle = `hsl(${t},${s}%,${l}%)`;
        g.fillRect(i * bw + 1.5, j * bh + 1.5, bw - 3, bh - 3);
      }
      ruido(g, w, h, 9000, .09, r);
    });
    T.ladrilloR = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#555'; g.fillRect(0, 0, w, h);
      const bw = w / cols, bh = h / filas;
      for (const [i, j, a] of piezas) { g.fillStyle = `rgb(${200 + a * 40 | 0},${200 + a * 40 | 0},${200 + a * 40 | 0})`; g.fillRect(i * bw + 2, j * bh + 2, bw - 4, bh - 4); }
      ruido(g, w, h, 6000, .12, r);
    });
    T.grano = lienzo(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); ruido(g, w, h, 16000, .16, r); });
    T.cesped = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#5c7a3a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        const x = r() * w, y = r() * h, l = 3 + r() * 7;
        g.strokeStyle = `hsl(${72 + r() * 32},${26 + r() * 28}%,${26 + r() * 26}%)`;
        g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - l); g.stroke();
      }
    });
    T.losa = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h);
      const n = 4, s = w / n;
      for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) {
        const v = 196 + r() * 22 | 0;
        g.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        g.fillRect((i + (j % 2) * .5) * s + 1.5, j * s / 2 + 1.5, s - 3, s / 2 - 3);
      }
      ruido(g, w, h, 14000, .07, r);
    });
    T.osb = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#c39a55'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        g.save(); g.translate(r() * w, r() * h); g.rotate(r() * Math.PI);
        g.fillStyle = `hsl(${30 + r() * 14},${40 + r() * 30}%,${42 + r() * 30}%)`;
        g.fillRect(-14 - r() * 18, -3 - r() * 4, 28 + r() * 36, 6 + r() * 8); g.restore();
      }
      ruido(g, w, h, 5000, .08, r);
    });
    T.bloque = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = '#e6dfd0'; g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++) {
        g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, j * 64 + 56, w, 8);
        g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, j * 64 + 52, w, 4);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = r() < .25 ? '#b9c2c6' : (r() < .5 ? '#6f7c86' : '#8a959d'); g.fillRect(i * 64 + 14, j * 64 + 12, 36, 34);
          if (r() < .4) { g.fillStyle = '#d8cfbd'; g.fillRect(i * 64 + 14, j * 64 + 12, 36, 8 + r() * 14); }
          g.fillStyle = 'rgba(40,50,60,.5)'; g.fillRect(i * 64 + 10, j * 64 + 44, 44, 3);
        }
      }
      ruido(g, w, h, 2500, .06, r);
    });
    // Ondas del agua de la fuente: manchas suaves que se repiten sin costura
    T.ondas = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = r() * w, y = r() * h, s = 7 + r() * 16, c = r() < .5 ? 255 : 0;
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
          const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
          q.addColorStop(0, `rgba(${c},${c},${c},.22)`); q.addColorStop(1, `rgba(${c},${c},${c},0)`);
          g.fillStyle = q; g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
        }
      }
    });
    T.hojas = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#26381c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const x = r() * w, y = r() * h, s = 3 + r() * 7, a = r() * 3.14, k = r();
        g.fillStyle = `hsl(${78 + r() * 34},${24 + r() * 26}%,${14 + k * k * 34}%)`;
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * .45, a, 0, 6.3); g.fill(); }
      }
    });
    // Lo que se ve por los ventanales del patio: cielo quemado arriba, algo más templado abajo (periodo vertical = 5,15 m)
    T.vista = lienzo(64, 512, (g, w, h) => {
      for (let y = 0; y < h; y++) {
        const v = ((1 - y / h) - .34 + 1) % 1, k = Math.min(1, v / .78);
        const a = 150 + 105 * Math.pow(k, .7);
        g.fillStyle = `rgb(${a * .93 | 0},${a * .97 | 0},${Math.min(255, a * 1.02) | 0})`; g.fillRect(0, y, w, 1);
      }
      for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${r() * .08})`; g.fillRect(r() * w, 0, 2 + r() * 10, h); }
    });
    T.corteza = lienzo(128, 256, (g, w, h) => {
      g.fillStyle = '#6f5b46'; g.fillRect(0, 0, w, h);
      for (let j = 0; j < 22; j++) { g.fillStyle = `rgba(${r() < .5 ? '40,30,20' : '150,130,105'},${.25 + r() * .3})`; g.fillRect(0, j * 12 + r() * 3, w, 3 + r() * 4); }
      ruido(g, w, h, 3000, .15, r);
    });
    T.fronda = lienzo(512, 160, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 74; i++) {
        const t = i / 73, x = 14 + t * 470, l = 12 + 62 * Math.pow(Math.sin(Math.PI * Math.pow(t, .55)), .8);
        for (const s of [-1, 1]) {
          g.fillStyle = `hsl(${92 + r() * 22},${38 + r() * 22}%,${24 + r() * 16}%)`;
          g.beginPath(); g.moveTo(x - 3, h / 2); g.lineTo(x + 4, h / 2); g.lineTo(x + 26 + r() * 8, h / 2 + s * l); g.closePath(); g.fill();
        }
      }
      g.strokeStyle = '#7d8b3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 10, h / 2); g.stroke();
    });
    // Suelo del patio: paños de colores
    T.patio = lienzo(550, 1440, (g, w, h) => {
      g.fillStyle = '#ef8f84'; g.fillRect(0, 0, w, h);
      const col = ['#f4b0a4', '#49b4ad', '#b7dcae', '#f1d06a', '#f7c9bd', '#5cc2b4', '#e9786f'];
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = r() * h, s = 120 + r() * 260, a = r() * 6.28;
        g.fillStyle = col[i % col.length]; g.beginPath();
        for (let k = 0; k < 3 + (i % 2); k++) { const b = a + k * 6.28 / (3 + (i % 2)); g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s * 1.3); }
        g.closePath(); g.fill();
      }
      g.fillStyle = '#49b4ad'; g.fillRect(w / 2 - 60, 0, 120, h * .78);
      ruido(g, w, h, 12000, .04, r);
    });
    // Cartel «Welcome to Fabulous Polo Digital Málaga»
    T.vegas = lienzo(800, 560, (g, w, h) => {
      const forma = () => { g.beginPath(); g.moveTo(70, 320); g.quadraticCurveTo(230, 300, 400, 190); g.quadraticCurveTo(570, 300, 730, 320); g.quadraticCurveTo(570, 345, 400, 470); g.quadraticCurveTo(230, 345, 70, 320); g.closePath(); };
      forma(); g.fillStyle = '#fbf3df'; g.fill(); g.lineWidth = 16; g.strokeStyle = '#e0a11c'; g.stroke();
      g.fillStyle = '#fff3a8';
      for (let i = 0; i < 44; i++) {
        const t = i / 44 * 4, k = t % 1, q = t | 0;
        const P = [[70, 320], [400, 190], [730, 320], [400, 470]], C = [[230, 300], [570, 300], [570, 345], [230, 345]];
        const a = P[q], b = P[(q + 1) % 4], c = C[q];
        const x = (1 - k) * (1 - k) * a[0] + 2 * (1 - k) * k * c[0] + k * k * b[0], y = (1 - k) * (1 - k) * a[1] + 2 * (1 - k) * k * c[1] + k * k * b[1];
        g.beginPath(); g.arc(x, y, 5.5, 0, 6.3); g.fill();
      }
      'WELCOME'.split('').forEach((c, i) => {
        const x = 268 + i * 44, y = 168 - Math.sin(i / 6 * Math.PI) * 14;
        g.fillStyle = '#d8232a'; g.beginPath(); g.arc(x, y, 21, 0, 6.3); g.fill();
        g.fillStyle = '#fff'; g.font = '700 26px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x, y + 1);
      });
      g.fillStyle = '#e02a2f'; g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? 16 : 52; g.lineTo(400 + Math.cos(a) * q, 78 + Math.sin(a) * q); }
      g.closePath(); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#2647b8'; g.font = 'italic 600 46px Georgia, serif'; g.fillText('to Fabulous', 400, 268);
      g.fillStyle = '#d8232a'; g.font = '700 62px "Space Grotesk", sans-serif'; g.fillText('POLO DIGITAL', 400, 332);
      g.fillStyle = '#c0349a'; g.font = '700 32px "Space Grotesk", sans-serif'; g.fillText('M Á L A G A', 400, 388);
    });
    const logo = (g, x, y, px, col) => { g.fillStyle = col; g.font = `700 ${px}px Lexend, "Space Grotesk", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('polø', x, y); };
    // Banderolas de fachada (texto en vertical)
    const banderola = (fondo, tinta, texto, sube) => lienzo(200, 1100, (g, w, h) => {
      g.fillStyle = fondo; g.fillRect(0, 0, w, h);
      g.save(); g.translate(w / 2, h / 2); g.rotate(sube ? -Math.PI / 2 : Math.PI / 2);
      g.fillStyle = tinta; g.font = `700 ${sube ? 84 : 60}px "Space Grotesk", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(texto, sube ? 110 : 0, 6);
      if (sube) logo(g, -520, 30, 96, tinta);
      g.restore();
    });
    T.bVerde = banderola('#3fae3a', '#f4fff0', 'REALIDAD VIRTUAL', true);
    T.bNegra = banderola('#14181c', '#e9f27a', 'HELLO WORLD  HELLO MÁLAGA', false);
    T.bGeek = banderola('#14181c', '#f2f2f2', 'GEEK CITY  ♡  MÁLAGA', false);
    // Caja de luz lila de la recepción
    T.lila = lienzo(300, 1020, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9b6ec'); gr.addColorStop(1, '#c79be4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a78c2';
      [[2, 0], [3, 0], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [4, 3], [1, 4], [4, 4], [2, 4]].forEach(([i, j]) => g.fillRect(40 + i * 26, 50 + j * 26, 26, 26));
      g.save(); g.translate(w / 2 + 50, h - 90); g.rotate(-Math.PI / 2);
      logo(g, 0, 0, 170, '#4b3a52');
      g.font = '500 44px "Space Grotesk", sans-serif'; g.fillText('de contenidos', 380, -70); g.fillText('digitales', 380, -16);
      g.restore();
    });
    T.mostrador = lienzo(840, 230, (g, w, h) => {
      g.drawImage(T.osb, 0, 0, w, h * 2);
      g.fillStyle = '#4aa3d6'; g.beginPath(); g.moveTo(w * .42, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * .58, h); g.closePath(); g.fill();
      g.fillStyle = '#f4f4f1'; g.beginPath(); g.moveTo(w * .5, 0); g.lineTo(w * .78, h); g.lineTo(w * .58, h); g.closePath(); g.fill();
    });
    T.alfombra = lienzo(512, 360, (g, w, h) => {
      g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, w, h);
      const c = ['#1f2a44', '#57b6c9', '#f4f4f1', '#2d3f6b'];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        g.fillStyle = c[(i + j) % 4]; g.beginPath(); g.moveTo(i * 128, j * 120); g.lineTo(i * 128 + 128, j * 120); g.lineTo(i * 128 + ((i + j) % 2 ? 0 : 128), j * 120 + 120); g.closePath(); g.fill();
      }
    });
    T.pantalla = diapositiva();
    T.neon = lienzo(800, 340, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.font = '700 250px Lexend, "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#bfe9ff'; g.shadowBlur = 26; g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.lineJoin = 'round';
      g.strokeText('polø', w / 2, h / 2); g.strokeText('polø', w / 2, h / 2);
    });
    // Enrollable del lateral del escenario: el evento de hoy, Homecoming
    T.rollup = lienzo(680, 1600, (g, W, H) => {
      g.scale(2, 2); const w = W / 2, h = H / 2;
      g.fillStyle = '#10141c'; g.fillRect(0, 0, w, h); logo(g, 30, 110, 84, '#fff');
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const ancho = (t, px) => { g.font = `700 ${px}px "Space Grotesk", sans-serif`; return px * (w - 60) / g.measureText(t).width; };
      const a = Math.min(ancho('HOME', 100), ancho('COMING', 100));
      g.font = `700 ${a}px "Space Grotesk", sans-serif`;
      g.fillStyle = '#ffffff'; g.fillText('HOME', 28, 285); g.fillStyle = '#2fe0c0'; g.fillText('COMING', 28, 285 + a * .92);
      g.fillStyle = '#8b7bff'; g.beginPath(); g.arc(170, 545, 112, 0, 6.3); g.fill();
      g.fillStyle = '#2fe0c0'; g.beginPath(); g.arc(210, 510, 54, 0, 6.3); g.fill();
      g.fillStyle = '#cfd6e4'; g.font = '500 26px "Space Grotesk", sans-serif';
      ['Polo Digital', 'Málaga · 2026'].forEach((t, i) => g.fillText(t, 30, 716 + i * 36));
    });
    T.salida = lienzo(128, 64, (g, w, h) => { g.fillStyle = '#12a150'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(52, 12, 22, 40); g.beginPath(); g.moveTo(18, 32); g.lineTo(40, 16); g.lineTo(40, 48); g.closePath(); g.fill(); });
    return T;
  }

  // ---------- Escena ----------
  function construir(L, lienzoGL, fuente, A, fotoClarke) {
    const [THREE, , { TextGeometry }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { mergeGeometries }, { ShaderPass }, { GTAOPass }] = L;
    const r = azar(21);
    const renderer = new THREE.WebGLRenderer({ canvas: lienzoGL, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(1920, 1080, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.15, 4000);
    const aniso = renderer.capabilities.getMaxAnisotropy();

    const P = pinturas();
    const tex = (c, color = true, rep = true) => {
      const t = new THREE.CanvasTexture(c);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso; return t;
    };
    const M = o => new THREE.MeshStandardMaterial(o);
    // Coordenadas de textura tomadas de la posición en el mundo (para cajas escaladas e instanciadas)
    // Además: variación de tono a gran escala (manchas, desgaste) y, en los muros, suciedad junto al suelo y chorretones
    const mundo = (mat, sx, sy = sx, k = .2, f = .05, g = 1) => {
      mat.onBeforeCompile = sh => {
        sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
          {
            vec4 wP = vec4( transformed, 1.0 ); vec3 wN = objectNormal;
            #ifdef USE_INSTANCING
              wP = instanceMatrix * wP; wN = mat3( instanceMatrix ) * wN;
            #endif
            wP = modelMatrix * wP; wN = normalize( mat3( modelMatrix ) * wN );
            vWP = wP.xyz; vWN = wN;
            vec2 wUV = abs( wN.y ) > 0.6 ? wP.xz : ( abs( wN.x ) > 0.6 ? wP.zy : wP.xy );
            wUV *= vec2( ${sx.toFixed(4)}, ${sy.toFixed(4)} );
            #ifdef USE_MAP
              vMapUv = wUV;
            #endif
            #ifdef USE_BUMPMAP
              vBumpMapUv = wUV;
            #endif
            #ifdef USE_EMISSIVEMAP
              vEmissiveMapUv = wUV;
            #endif
            #ifdef USE_NORMALMAP
              vNormalMapUv = wUV;
            #endif
          }`);
        sh.fragmentShader = `varying vec3 vWP; varying vec3 vWN;
          float mzH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float mzN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(mzH(i),mzH(i+vec2(1,0)),f.x), mix(mzH(i+vec2(0,1)),mzH(i+vec2(1,1)),f.x), f.y); }
          float mzF(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*mzN(p); p = p*2.07 + 3.7; a *= .5; } return s; }
          ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          {
            bool plano = abs( vWN.y ) > 0.6;
            vec2 q = plano ? vWP.xz : vec2( vWP.x + vWP.z, vWP.y * 1.6 );
            float n = mzF( q * ${f.toFixed(4)} ) + ( mzN( q * ${(f * 9).toFixed(4)} ) - .5 ) * .35;
            diffuseColor.rgb *= 1.0 + ( n - .5 ) * ${(k * 2).toFixed(3)};
            if ( !plano ) {
              float pie = smoothstep( 1.5, 0.0, vWP.y ) * ( .6 + .8 * mzN( vec2( ( vWP.x + vWP.z ) * .8, 3.1 ) ) );
              float cho = mzN( vec2( ( vWP.x + vWP.z ) * 2.3, vWP.y * .09 ) );
              diffuseColor.rgb *= 1.0 - ${g.toFixed(3)} * ( pie * .2 + smoothstep( .55, .9, cho ) * .12 );
              diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .93, .9, .84 ), ${g.toFixed(3)} * pie );
            }
          }`);
      };
      mat.customProgramCacheKey = () => ['mundo', sx, sy, k, f, g].join('_');
      return mat;
    };
    const tGrano = tex(P.grano, false);
    if (A) for (const id in A.t) { A.t[id].map.anisotropy = aniso; A.t[id].normalMap.anisotropy = aniso; }
    // Material con textura fotográfica (si la hay) o, si no, el pintado
    const N2 = k => new THREE.Vector2(k, k);
    const foto = (id, m2, extra, esc, k, f, g, pintado) => A ? mundo(M({ ...A.t[id], normalScale: N2(1), roughness: .9, ...extra }), 1 / m2, 1 / m2, k, f, g) : pintado();
    const m = {
      ladrillo: foto('brick_wall_006', 3, { color: 0xfff2e2, normalScale: N2(1.4) }, 0, .12, .11, .7, () => mundo(M({ map: tex(P.ladrillo), bumpMap: tex(P.ladrilloR, false), bumpScale: 1.4, roughness: .92 }), .5, 1 / 1.95, .16, .11, .9)),
      estuco: foto('painted_plaster_wall', 2, { color: new THREE.Color(1.5, 1.46, 1.37), normalScale: N2(.7) }, 0, .08, .09, 1, () => mundo(M({ color: 0xece6d9, bumpMap: tGrano, bumpScale: .5, roughness: .9 }), .7, .7, .1, .09, 1)),
      piedra: foto('painted_plaster_wall', 1.3, { color: new THREE.Color(1.05, 1.0, .9), normalScale: N2(1.2), roughness: .85 }, 0, .12, .12, .8, () => mundo(M({ color: 0xd2cbbb, bumpMap: tGrano, bumpScale: .6, roughness: .85 }), .9, .9, .14, .12, .8)),
      marco: M({ color: 0x1d2327, roughness: .45, metalness: .4 }),
      vidrio: M({ color: 0x0f1c26, roughness: .05, metalness: 1, envMapIntensity: 1.25 }),
      vidrios: [0x0f1c26, 0x1b2c38, 0x2a3a44].map((c, i) => M({ color: c, roughness: .05 + i * .06, metalness: 1 - i * .12, envMapIntensity: 1.25 })),
      teja: M({ color: 0x69a99c, roughness: .22, metalness: .55, envMapIntensity: 1.1 }),
      asfalto: foto('asphalt_04', 4, { color: 0xb9bbc0, roughness: .93 }, 0, .2, .07, 0, () => mundo(M({ color: 0x45474a, bumpMap: tGrano, bumpScale: .6, roughness: .93 }), .6, .6, .22, .07, 0)),
      raya: M({ color: 0xe8e8e2, roughness: .8 }),
      arena: foto('aerial_beach_01', 30, { color: new THREE.Color(1.25, 1.14, .92), roughness: 1 }, 0, .12, .02, 0, () => mundo(M({ color: 0xd9c49a, bumpMap: tGrano, bumpScale: 1.2, roughness: 1 }), .35)),
      mar: mundo(M({ color: 0x1d6d9e, bumpMap: tGrano, bumpScale: 2.2, roughness: .2, metalness: .15, envMapIntensity: 1.0 }), .035, .035, .12, .004, 0),
      agua: M({ color: 0x2f7f9c, roughness: .06, metalness: .65, envMapIntensity: 1.5, bumpMap: tex(P.ondas, false), bumpScale: 1.6 }),
      nave: mundo(M({ map: tex(P.bloque), color: 0xe4dccb, roughness: .9 }), 1 / 14, 1 / 14, .12, .04, .8),
      copa: M({ map: tex(P.hojas), bumpMap: tex(P.hojas, false), bumpScale: 1.4, vertexColors: true, roughness: .95 }),
      albero: mundo(M({ color: 0xd8b878, bumpMap: tGrano, bumpScale: 1, roughness: 1 }), .5),
      tierra: foto('aerial_beach_01', 7, { color: new THREE.Color(.78, .58, .42), roughness: 1 }, 0, .2, .02, 0, () => mundo(M({ color: 0x9a7b5a, bumpMap: tGrano, bumpScale: 1, roughness: 1 }), .5)),
      panel: M({ color: 0x16284a, roughness: .2, metalness: .7, envMapIntensity: 1.2 }),
      azul: M({ color: 0x2f3f8f, roughness: .7 }),
      techo: foto('gravel_concrete_03', 3.7, { color: new THREE.Color(1.75, 1.7, 1.6), roughness: .97 }, 0, .28, .045, .6, () => mundo(M({ color: 0x8f8a80, bumpMap: tGrano, bumpScale: .9, roughness: .97 }), .5, .5, .3, .045, .6)),
      acero: M({ color: 0x9aa0a6, roughness: .35, metalness: .9 }),
      cristal: M({ color: 0xcfe6ee, roughness: .05, metalness: .2, transparent: true, opacity: .32 }),
      cesped: foto('leafy_grass', 2, { color: new THREE.Color(.5, .92, .36), roughness: 1, normalScale: N2(1.5) }, 0, .26, .09, 0, () => mundo(M({ map: tex(P.cesped), color: 0xf4f6d8, roughness: 1 }), .28, .28, .3, .09, 0)),
      losa: foto('concrete_pavement_02', 1.8, { color: 0xe6e1d8, roughness: .9 }, 0, .2, .02, 0, () => mundo(M({ map: tex(P.losa), color: 0xb9b2a4, roughness: .9 }), .25, .25, .22, .02, 0)),
      camino: foto('rectangular_paving', 2, { color: new THREE.Color(1.25, 1.18, 1.05), roughness: .9 }, 0, .18, .08, 0, () => mundo(M({ map: tex(P.losa), color: 0xe2d3b8, roughness: .9 }), .5, .5, .2, .08, 0)),
      letras: M({ color: 0xf7f7f5, roughness: .45 }),
      bloque: [0xe6dfd0, 0xdcc3a2, 0xc9d0d6].map(c => mundo(M({ map: tex(P.bloque), color: c, roughness: .9 }), 1 / 12, 1 / 12, .12, .03, .8)),
      negro: M({ color: 0x101114, roughness: .6 }),
      farola: M({ color: 0x23272b, roughness: .5, metalness: .6 }),
      globo: M({ color: 0xffffff, roughness: .3, emissive: 0xfff3d6, emissiveIntensity: .25 }),
      banco: M({ color: 0x7a5a3c, roughness: .8 }),
      seto: foto('leafy_grass', 1.2, { color: new THREE.Color(.3, .6, .26), roughness: 1, normalScale: N2(2.5) }, 0, .25, .3, 0, () => mundo(M({ map: tex(P.cesped), color: 0x6f8f66, roughness: 1 }), .9, .9, .25, .3, 0)),
      // Interior (reflejan poco el cielo)
      blanco: foto('painted_plaster_wall', 2, { map: null, color: 0xf3f0ea, normalScale: N2(.3), envMapIntensity: .25 }, 0, .04, .25, .1, () => mundo(M({ color: 0xf1eee8, bumpMap: tGrano, bumpScale: .3, roughness: .9, envMapIntensity: .25 }), .7, .7, .05, .25, .12)),
      osb: mundo(M({ map: tex(P.osb), roughness: .8, envMapIntensity: .2 }), 1.15),
      gris: foto('smooth_concrete_floor', 2, { color: 0x8d9096, roughness: .38, normalScale: N2(.5), envMapIntensity: .35 }, 0, .1, .2, 0, () => M({ color: 0x4a4d52, roughness: .32, metalness: .1, envMapIntensity: .35 })),
      verde: M({ color: 0x3f9a8c, roughness: .85, envMapIntensity: .2 }),
      rosa: M({ color: 0xd3aaa0, roughness: .85, envMapIntensity: .2 }),
      vidrioInt: mundo(M({ color: 0x55666e, roughness: .08, metalness: .5, emissive: 0xffffff, emissiveMap: tex(P.vista), emissiveIntensity: 1.05, envMapIntensity: .4 }), 1 / 1.6, 1 / 5.15, 0, .5, 0),
      carp: M({ color: 0x3a2e28, roughness: .5, envMapIntensity: .3 }),
      luz: M({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 1.7 }),
      cielo: M({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 1.45 }),
      naranja: M({ color: 0xcc6a3c, roughness: .55, envMapIntensity: .3 }),
      amarillo: M({ color: 0xe2ac30, roughness: .55, envMapIntensity: .3 }),
      celeste: M({ color: 0x8fb6c8, roughness: .8, envMapIntensity: .2 }),
      rojo: M({ color: 0xc2231f, roughness: .5, envMapIntensity: .3 }),
      lampara: M({ color: 0xff7a3c, emissive: 0xff5a1c, emissiveIntensity: .9, roughness: .5 }),
      madera: M({ color: 0xb98a55, roughness: .6, envMapIntensity: .2 }),
      // Cuarto de la ventana
      pared: mundo(M({ color: 0x8b8377, bumpMap: tGrano, bumpScale: .5, roughness: .95, envMapIntensity: .1 }), .9),
      tarima: mundo(M({ map: tex(P.osb), color: 0x7a5a40, roughness: .55, envMapIntensity: .15 }), .3, 2),
      hoja: M({ color: 0x5b4632, roughness: .6, envMapIntensity: .15 }),
    };

    m.acero.userData.fino = m.farola.userData.fino = m.raya.userData.fino = true;
    Object.assign(m.raya, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.copa.map.repeat.set(7, 4); m.copa.bumpMap.repeat.set(7, 4);
    // Cajas por lotes: una malla instanciada por material
    const caja = new THREE.BoxGeometry(1, 1, 1);
    const lote = () => {
      const mp = new Map(), o = new THREE.Object3D();
      const B = (mat, w, h, d, x, y, z, ry = 0) => {
        o.position.set(x, y + h / 2, z); o.rotation.set(0, ry, 0); o.scale.set(w, h, d); o.updateMatrix();
        if (!mp.has(mat)) mp.set(mat, []);
        mp.get(mat).push(o.matrix.clone());
      };
      const vuelca = (grupo, sombra = true) => {
        for (const [mat, l] of mp) {
          const im = new THREE.InstancedMesh(caja, mat, l.length);
          l.forEach((x, i) => im.setMatrixAt(i, x));
          im.castShadow = sombra; im.receiveShadow = true; im.frustumCulled = false; if (mat.userData.fino) im.userData.sinAO = true; grupo.add(im);
        }
        mp.clear();
      };
      return { B, vuelca };
    };
    const plano = (grupo, mat, w, h, x, y, z, ry = 0, rx = 0) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      p.position.set(x, y, z); p.rotation.set(rx, ry, 0, 'YXZ'); p.receiveShadow = true; grupo.add(p); return p;
    };
    const cil = (grupo, mat, ra, h, x, y, z, seg = 20) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, h, seg), mat);
      c.position.set(x, y + h / 2, z); c.castShadow = true; c.receiveShadow = true; grupo.add(c); return c;
    };
    const cartel = (c, emis = 0, transp = false) => {
      const t = tex(c, true, false);
      return emis ? M({ color: transp ? 0x000000 : 0xffffff, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emis, transparent: transp, roughness: .6, envMapIntensity: .2 })
        : M({ map: t, roughness: .75, transparent: transp, envMapIntensity: .3 });
    };

    // ----- Cielo -----
    const cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { cZ: { value: new THREE.Color(0x3a78c4) }, cH: { value: new THREE.Color(0xd6e0e6) }, cS: { value: new THREE.Color(0xa9a297) }, t: { value: 0 }, sol: { value: new THREE.Vector3(.44, .50, .62).normalize() } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 cZ, cH, cS, sol; uniform float t;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n2(p); p = p*2.03 + 7.1; a *= .5; } return s; }
        void main(){
          vec3 d = normalize(vD); float h = max(d.y, 0.);
          vec3 c = mix(cH, cZ, pow(h, .42));
          float s = max(dot(d, sol), 0.);
          c = mix(c, vec3(1.,.9,.74), pow(s, 3.) * .28 * (1. - h)); c += vec3(1.,.9,.72) * (pow(s, 12.) * .25 + pow(s, 900.) * 6.);
          if (d.y > .015) {
            vec2 uv = d.xz / (d.y + .14);
            float n = fbm(uv * 1.3 + vec2(2. + t, 5. + t * .4));
            float k = smoothstep(.56, .82, n) * smoothstep(.015, .2, d.y);
            c = mix(c, mix(vec3(.82,.84,.88), vec3(1.,.97,.92), smoothstep(.56, .9, n + s * .15)), k * .85);
          }
          if (d.y < 0.) c = mix(cH, cS, smoothstep(0., -.12, d.y));
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    let dirSol = new THREE.Vector3(.44, .50, .62).normalize(), fondo = null, giro = 0;
    const pm = new THREE.PMREMGenerator(renderer), esc = new THREE.Scene();
    if (A) {
      // Cielo fotográfico: la foto de fondo, el HDRI para reflejos y luz ambiente, y el sol puesto donde está en la foto
      const az = Math.atan2(.44, .62), el = Math.asin(A.sol.y);
      giro = az - Math.atan2(A.sol.x, A.sol.z);
      dirSol.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      fondo = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), new THREE.MeshBasicMaterial({ map: A.cielo, side: THREE.BackSide, fog: false, depthWrite: false, color: new THREE.Color(1.45, 1.45, 1.45) }));
      fondo.rotation.y = giro; scene.add(fondo);
      const amb = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({
        side: THREE.BackSide, uniforms: { map: { value: A.hdr } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        // El disco del sol se recorta: la luz directa ya la pone la luz direccional (con sombras)
        fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(5.0)), 1.0); }',
      }));
      amb.rotation.y = giro; esc.add(amb);
      scene.environment = pm.fromScene(esc, 0, .1, 100).texture;
      scene.fog = new THREE.Fog(A.horizonte.clone().multiplyScalar(1.45), 80, 1300);
    } else {
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), cieloMat));
      esc.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), cieloMat));
      scene.environment = pm.fromScene(esc, 0, .1, 100).texture;
      scene.fog = new THREE.Fog(0xd5dde2, 70, 1050);
    }

    // ----- Luces -----
    const sol = new THREE.DirectionalLight(A ? 0xfff0dc : 0xffe0b8, A ? 4.6 : 4.4);
    sol.position.copy(dirSol).multiplyScalar(300).add(new THREE.Vector3(0, 0, 30)); sol.target.position.set(0, 0, 30);
    sol.castShadow = true; { const t = Math.min(8192, renderer.capabilities.maxTextureSize); sol.shadow.mapSize.set(t, t); }
    Object.assign(sol.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 20, far: 620 });
    sol.shadow.bias = -0.0006; sol.shadow.normalBias = .07;
    scene.add(sol, sol.target);
    const hemi = new THREE.HemisphereLight(0xb4cdf5, 0x8a7a62, 1);
    scene.add(hemi);

    // ----- Fachadas de la Tabacalera -----
    const W = 6.4;
    function fachada(B, ox, oz, ry, n, puerta = -1, torre = false) {
      const H = torre ? 15.6 : 11.0;
      const c = Math.cos(ry), s = Math.sin(ry);
      const Lc = (mat, w, h, d, lx, y, lz) => B(mat, w, h, d, ox + lx * c + lz * s, y, oz - lx * s + lz * c, ry);
      const ventana = (x, y0, w, h, doble) => {
        Lc(m.vidrios[(r() * 7 | 0) % 3], w, h, .04, x, y0, -.27);
        Lc(m.marco, .06, h, .07, x - w / 2 + .03, y0, -.22); Lc(m.marco, .06, h, .07, x + w / 2 - .03, y0, -.22);
        Lc(m.marco, w, .06, .07, x, y0, -.22); Lc(m.marco, w, .06, .07, x, y0 + h - .06, -.22);
        Lc(m.marco, w, .05, .07, x, y0 + h * .7, -.22);
        if (doble) Lc(m.marco, .05, h, .07, x, y0, -.22);
      };
      for (let i = 0; i <= n; i++) {
        const x = i * W;
        Lc(m.piedra, 1.52, 1.0, .6, x, 0, -.1);
        Lc(m.ladrillo, 1.4, H - 1.25, .5, x, 1.0, -.1);
        Lc(m.piedra, 1.56, .25, .62, x, H - .25, -.08);
        Lc(m.ladrillo, 1.15, .95, .9, x, H + 1.0, -.32);
        Lc(m.piedra, 1.32, .12, 1.06, x, H + 1.95, -.32);
      }
      for (let i = 0; i < n; i++) {
        const x0 = i * W, xc = x0 + W / 2, xl = x0 + .7, esP = i === puerta;
        // Muro de fondo
        if (esP) {
          Lc(m.estuco, 2.1, H + 1, .4, xc - 2.15, 0, -.5); Lc(m.estuco, 2.1, H + 1, .4, xc + 2.15, 0, -.5);
          Lc(m.estuco, 2.2, H - 2.65, .4, xc, 3.65, -.5); Lc(m.piedra, 2.2, .45, .4, xc, 0, -.5);
        } else Lc(m.estuco, W, H + 1, .4, xc, 0, -.5);
        (torre ? [[1.0, 4.0], [6.6, 3.6], [11.9, 3.0]] : [[1.0, 4.0], [6.6, 3.6]]).forEach(([y0, h], piso) => {
          if (esP && piso === 0) return;
          [[.225, .45], [1.575, .35], [3.425, .35], [4.775, .45]].forEach(([dx, w]) => Lc(m.estuco, w, h, .28, xl + dx, y0, -.14));
          ventana(xl + .925, y0, .95, h, false); ventana(xl + 2.5, y0, 1.5, h, true); ventana(xl + 4.075, y0, .95, h, false);
        });
        if (esP) {
          // Portada de ladrillo con la puerta abierta, marquesina de vidrio y escalones
          Lc(m.ladrillo, 1.4, 5.0, .28, xc - 1.8, 0, -.14); Lc(m.ladrillo, 1.4, 5.0, .28, xc + 1.8, 0, -.14);
          Lc(m.ladrillo, 2.2, 1.35, .28, xc, 3.65, -.14);
          Lc(m.piedra, 2.7, .37, .36, xc, 3.62, -.12);
          Lc(m.piedra, .26, 3.2, .36, xc - 1.19, .45, -.12); Lc(m.piedra, .26, 3.2, .36, xc + 1.19, .45, -.12);
          Lc(m.marco, .06, 3.1, 1.0, xc - 1.05, .45, -1.2); Lc(m.marco, .06, 3.1, 1.0, xc + 1.05, .45, -1.2);
          Lc(m.cristal, 4.4, .05, 1.9, xc, 4.15, .95);
          [-2.17, 0, 2.17].forEach(dx => Lc(m.acero, .06, .1, 1.9, xc + dx, 4.05, .95));
          Lc(m.acero, 4.4, .08, .06, xc, 4.07, 1.87);
          Lc(m.piedra, 4.6, .45, .95, xc, 0, .17); Lc(m.piedra, 4.6, .3, .36, xc, 0, .82); Lc(m.piedra, 4.6, .15, .36, xc, 0, 1.18);
          [-2.25, 2.25].forEach(dx => { Lc(m.acero, .04, 1.25, .04, xc + dx, 0, 1.3); Lc(m.acero, .04, .95, .04, xc + dx, .45, .1); Lc(m.acero, .04, .04, 1.3, xc + dx, 1.3, .68); });
        } else {
          Lc(m.piedra, 5.0, 1.0, .36, xc, 0, -.12);
          Lc(m.piedra, 5.1, .1, .42, xc, .95, -.1);
        }
        Lc(m.estuco, 5.0, 1.6, .28, xc, 5.0, -.14);
        Lc(m.piedra, 5.1, .14, .38, xc, 5.0, -.12); Lc(m.piedra, 5.1, .12, .38, xc, 6.48, -.12);
        Lc(m.azul, 3.5, .55, .02, xc, 5.5, .005); Lc(m.estuco, 3.38, .43, .03, xc, 5.56, .008);
        Lc(m.estuco, 5.0, torre ? 1.7 : .8, .28, xc, 10.2, -.14);
        if (torre) { Lc(m.piedra, 5.1, .12, .38, xc, 11.78, -.12); Lc(m.estuco, 5.0, .7, .28, xc, 14.9, -.14); }
        Lc(m.piedra, W, .3, .9, xc, H, -.25); Lc(m.piedra, W, .12, 1.06, xc, H + .3, -.2);
        Lc(m.estuco, W, .7, .35, xc, H + .42, -.45);
      }
    }
    const mTronco = A ? M({ map: A.t.palm_tree_bark.map.clone(), normalMap: A.t.palm_tree_bark.normalMap.clone(), normalScale: N2(1.6), color: 0xd8ccc0, roughness: 1 }) : M({ map: tex(P.corteza), roughness: 1 });
    mTronco.map.repeat.set(2, A ? 7 : 9); if (A) mTronco.normalMap.repeat.set(2, 7);
    const mTroncoA = M({ color: 0x5a4636, roughness: 1 });
    const ext = new THREE.Group(); scene.add(ext);
    const mContacto = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      map: tex(lienzo(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,24,34,.5)'); gr.addColorStop(.35, 'rgba(20,24,34,.2)'); gr.addColorStop(1, 'rgba(20,24,34,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), true, false) });
    const E = lote(), B = E.B;
    // Una manzana de la Tabacalera: 17 × 11 vanos, torres de tres plantas en las esquinas y lucernarios verdes.
    // Coordenadas locales: fachada principal sobre el eje x (de −54,4 a 54,4) mirando a +z; el cuerpo va hacia −z.
    const FONDO = 70.4;
    function manzana(gira, puerta) {
      const T = (lx, lz) => gira ? [-lx, 64 - lz] : [lx, lz], r0 = gira ? Math.PI : 0;
      const Fa = (lx, lz, ry, n, pu = -1, to = false) => { const [x, z] = T(lx, lz); fachada(B, x, z, ry + r0, n, pu, to); };
      const Bx = (mat, w, h, d, lx, y, lz) => { const [x, z] = T(lx, lz); B(mat, w, h, d, x, y, z, r0); };
      Fa(-41.6, 0, 0, 13, puerta); Fa(41.6, -FONDO, Math.PI, 13);
      Fa(54.4, -12.8, Math.PI / 2, 7); Fa(-54.4, -57.6, -Math.PI / 2, 7);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        const zf = sz > 0 ? 1.0 : -FONDO - 1.0, zc = sz > 0 ? -5.4 : -FONDO + 5.4;
        if (sz > 0) Fa(sx < 0 ? -55.4 : 42.6, zf, 0, 2, -1, true); else Fa(sx < 0 ? -42.6 : 55.4, zf, Math.PI, 2, -1, true);
        if (sx < 0) Fa(-55.4, sz > 0 ? -11.8 : zf, -Math.PI / 2, 2, -1, true); else Fa(55.4, sz > 0 ? 1.0 : -FONDO + 11.8, Math.PI / 2, 2, -1, true);
        Bx(m.estuco, 12.2, 16.2, 12.2, sx * 49, 0, zc); Bx(m.techo, 12.6, .3, 12.6, sx * 49, 16.2, zc);
      });
      Bx(m.techo, 108.6, .3, FONDO - .2, 0, 11.5, -FONDO / 2);
      // Lucernarios de los patios cubiertos y casetones de cubierta
      [-27, 0, 27].forEach(lx => {
        Bx(m.estuco, 11.4, .6, 29.6, lx, 11.8, -28.6); Bx(m.teja, 10.8, .1, 29, lx, 12.4, -28.6);
        for (let k = 0; k < 13; k++) Bx(m.estuco, 10.8, .12, .12, lx, 12.46, -14.2 - k * 2.4);
      });
      [[-13.5, -55, 9, 6], [13.5, -55, 9, 6], [-40, -30, 5, 8], [40, -40, 5, 8]].forEach(([lx, lz, w, d]) => { Bx(m.estuco, w, 1.6, d, lx, 11.8, lz); Bx(m.techo, w + .3, .12, d + .3, lx, 13.4, lz); });
      [-13.5, 13.5].forEach(lx => { for (let k = 0; k < 12; k++) Bx(m.panel, 12.5, .1, 1.5, lx, 11.82, -16 - k * 2.5); });
      [[0, 1.3, 0, 111], [0, -FONDO - 1.3, Math.PI, 111], [55.7, -FONDO / 2, Math.PI / 2, 73], [-55.7, -FONDO / 2, -Math.PI / 2, 73]].forEach(([lx, lz, ry, w]) => {
        const [x, z] = T(lx, lz); const q = plano(ext, mContacto, w, 2.6, x, .045, z, ry + r0, -Math.PI / 2); q.receiveShadow = false; q.renderOrder = 2; q.userData.sinAO = true;
      });
      // Césped a los lados de la entrada
      [-1, 1].forEach(sg => {
        Bx(m.cesped, 37.8, .14, 8.8, sg * 22.1, 0, 6.6);
        Bx(m.piedra, 38.1, .18, .15, sg * 22.1, 0, 11.07); Bx(m.piedra, .15, .18, 8.95, sg * 3.12, 0, 6.6); Bx(m.piedra, .15, .18, 8.95, sg * 41.08, 0, 6.6);
      });
    }
    manzana(false, 6);   // el Polo Digital
    manzana(true, -1);   // la manzana gemela, al otro lado del jardín (Museo Automovilístico)
    // Jardín central con la fuente
    B(m.camino, 6.1, .03, 64, 0, 0, 32); B(m.camino, 112, .03, 5, 0, 0, 32);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      B(m.cesped, 30, .14, 13, sx * 27, 0, 32 + sz * 11.2); B(m.seto, 30, .7, .7, sx * 27, 0, 32 + sz * 4.6);
      B(m.tierra, 6, .16, 6, sx * 27, 0, 32 + sz * 11.2);
    });
    [-1, 1].forEach(sg => [15, 49].forEach(z => {
      B(m.farola, .14, 5.2, .14, sg * 4.2, 0, z); B(m.farola, .5, .08, .5, sg * 4.2, 0, z);
      B(m.banco, 1.9, .07, .5, sg * 6.6, .42, z + 2); B(m.farola, .06, .42, .45, sg * 5.8, 0, z + 2); B(m.farola, .06, .42, .45, sg * 7.4, 0, z + 2);
    }));
    // Pabellones pequeños de la entrada desde la avenida (lado +x) y la propia avenida
    [[72, 6], [72, 46]].forEach(([x, z]) => {
      fachada(B, x, z + 12.8, 0, 3); fachada(B, x + 19.2, z, Math.PI, 3); fachada(B, x + 19.2, z + 12.8, Math.PI / 2, 2); fachada(B, x, z, -Math.PI / 2, 2);
      B(m.techo, 19.4, .3, 12.6, x + 9.6, 11.5, z + 6.4);
    });
    B(m.asfalto, 18, .04, 900, 112, 0, 30);
    for (let z = -400; z < 470; z += 9) B(m.raya, .18, .05, 3.6, 112, 0, z);
    B(m.piedra, 3, .16, 900, 101.5, 0, 30); B(m.piedra, 3, .16, 900, 122.5, 0, 30);
    // Lado del mar (−x): naves, calle Pacífico, paseo, playa
    for (let k = 0; k < 4; k++) { const z = -52 + k * 49; B(m.nave, 44, 13, 42, -92, 0, z); B(m.techo, 44.6, .3, 42.6, -92, 13, z); B(m.estuco, 30, 1.2, 10, -92, 13.3, z); }
    B(m.asfalto, 20, .04, 900, -138, 0, 30);
    for (let z = -400; z < 470; z += 9) B(m.raya, .18, .05, 3.6, -138, 0, z);
    B(m.camino, 18, .05, 900, -160, 0, 30);
    B(m.arena, 62, .3, 1400, -198, -.28, 30);
    B(m.asfalto, 240, .04, 12, -8, 0, -86); B(m.asfalto, 240, .04, 12, -8, 0, 150);
    for (let x = -120; x < 100; x += 9) { B(m.raya, 3.6, .05, .18, x, 0, -86); B(m.raya, 3.6, .05, .18, x, 0, 150); }
    B(m.albero, 14, .02, 64, -63, 0, 32); B(m.albero, 14, .02, 64, 63, 0, 32);
    // Chimenea de ladrillo junto al paseo
    B(m.ladrillo, 3.4, 4, 3.4, -158, 0, 96);
    // Ciudad alrededor (menos hacia el mar)
    for (let i = 0; i < 230; i++) {
      const a = r() * 6.283, d = 170 + r() * 620, x = Math.cos(a) * d, z = 30 + Math.sin(a) * d;
      if (x < -128 || (Math.abs(x) < 132 && z > -95 && z < 160) || (x > 98 && x < 126)) continue;
      const w = 16 + r() * 26, h0 = 14 + r() * 26 + (r() < .07 ? 28 : 0), h = Math.hypot(x, z - 25) < 225 ? Math.min(h0, 27) : h0;   // bajo la órbita de la cámara, nada alto
      const dd = 14 + r() * 20, ry = r() < .5 ? 0 : Math.PI / 2;
      B(m.bloque[i % 3], w, h, dd, x, 0, z, ry);
      B(m.estuco, w + .3, .9, dd + .3, x, h, z, ry); B(m.techo, w - .5, .1, dd - .5, x, h + .85, z, ry);
      B(m.estuco, 3.4, 2.6, 3.4, x + (r() - .5) * 4, h + .9, z + (r() - .5) * 4, ry);
    }
    E.vuelca(ext);
    const suelo = plano(ext, m.losa, 2000, 2400, 1000 - 168, 0, 30, 0, -Math.PI / 2);
    suelo.receiveShadow = true;
    plano(ext, m.mar, 4000, 6000, -2168 - 58, -.3, 30, 0, -Math.PI / 2);
    // Fuente
    {
      const pila = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, .6, 48, 1, true), m.piedra); pila.position.set(0, .3, 32); pila.castShadow = true; ext.add(pila);
      const borde = new THREE.Mesh(new THREE.RingGeometry(5.7, 6.3, 48), m.piedra); borde.rotation.x = -Math.PI / 2; borde.position.set(0, .6, 32); ext.add(borde);
      const ag = new THREE.Mesh(new THREE.CircleGeometry(5.8, 48), m.agua); ag.rotation.x = -Math.PI / 2; ag.position.set(0, .45, 32); ext.add(ag); m.agua.bumpMap.repeat.set(5, 5);
      cil(ext, m.piedra, .9, 1.4, 0, 0, 32, 24); cil(ext, m.piedra, 1.9, .16, 0, 1.4, 32, 32); cil(ext, m.piedra, .28, 1.1, 0, 1.5, 32, 16);
    }
    const mChorro = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: .55, depthWrite: false });
    const chorros = [];
    for (let k = 0; k < 9; k++) {
      const a = k / 8 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(k ? .12 : .2, k ? 1.6 : 3.2, 10, 1, true), mChorro);
      c.position.set(k ? Math.cos(a) * 3.6 : 0, k ? 1.25 : 4.2, 32 + (k ? Math.sin(a) * 3.6 : 0)); c.userData.sinAO = true; ext.add(c); chorros.push(c);
    }
    const NC = 26, coches = new THREE.InstancedMesh(caja, M({ roughness: .35, metalness: .5 }), NC * 2), datos = [], oc = new THREE.Object3D(), cc = new THREE.Color();
    for (let k = 0; k < NC; k++) {
      const via = k % 4, x = [107.5, 116.5, -133.5, -142.5][via], dir = via % 2 ? -1 : 1;
      datos.push({ x, dir, z0: r() * 860, v: 9 + r() * 6 });
      cc.set([0xd8d8d8, 0x2a2d33, 0xb3271f, 0x2c4f8a, 0xf0f0f0, 0x6f7479][k % 6]); coches.setColorAt(k * 2, cc); cc.set(0x1a2026); coches.setColorAt(k * 2 + 1, cc);
    }
    coches.castShadow = false; coches.frustumCulled = false; ext.add(coches);
    const mueve = seg => {
      datos.forEach((d, k) => {
        const z = -400 + ((d.z0 + d.dir * d.v * seg) % 860 + 860) % 860;
        const e = Math.max(.0001, ss(Math.min(z + 400, 460 - z) / 30));
        oc.position.set(d.x, .62 * e, z); oc.scale.set(1.8 * e, .75 * e, 4.3 * e); oc.rotation.set(0, 0, 0); oc.updateMatrix(); coches.setMatrixAt(k * 2, oc.matrix);
        oc.position.set(d.x, 1.25 * e, z - d.dir * .2); oc.scale.set(1.6 * e, .55 * e, 2.2 * e); oc.updateMatrix(); coches.setMatrixAt(k * 2 + 1, oc.matrix);
      });
      coches.instanceMatrix.needsUpdate = true;
      chorros.forEach((c, k) => { c.scale.y = 1 + Math.sin(seg * 5 + k * 1.7) * .08; });
    };
    mueve(0);
    // Chimenea (fuste) y árboles de copa redonda
    { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.55, 34, 16), m.ladrillo); c.position.set(-158, 21, 96); c.castShadow = true; ext.add(c); }
    {
      // Copas: varios lóbulos lisos deformados, con textura de hojas y la parte baja más oscura
      const ra = azar(9), col = new THREE.Color();
      const copa = () => {
        const gs = [];
        for (let k = 0; k < 7; k++) {
          const g = new THREE.SphereGeometry(1, 14, 10), q = g.attributes.position, f = ra() * 6, e = k ? .95 + ra() * .5 : 1.7;
          const ox = k ? (ra() - .5) * 2.9 : 0, oy = k ? (ra() - .35) * 1.9 : 0, oz = k ? (ra() - .5) * 2.9 : 0;
          for (let i = 0; i < q.count; i++) {
            const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
            const d = e * (1 + .16 * Math.sin(3.1 * x + f) * Math.sin(2.7 * y + f * 1.3) * Math.sin(3.3 * z + f * .7) + .07 * Math.sin(7 * x + f) * Math.sin(8 * z - f));
            q.setXYZ(i, x * d + ox, y * d * .82 + oy, z * d + oz);
          }
          g.computeVertexNormals(); gs.push(g);
        }
        const g = mergeGeometries(gs), q = g.attributes.position, c = new Float32Array(q.count * 3);
        for (let i = 0; i < q.count; i++) { const v = .42 + .7 * ss((q.getY(i) + 1.6) / 3.4) - .12 * ss(1 - Math.hypot(q.getX(i), q.getZ(i)) / 1.6); c[i * 3] = v * .96; c[i * 3 + 1] = v; c[i * 3 + 2] = v * .9; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
      };
      const tipos = [[], [], []], oa = new THREE.Object3D();
      const arbol = (x, z, e) => {
        cil(ext, mTroncoA, .17, 2.9 * e, x, 0, z, 8);
        oa.position.set(x, 4.1 * e, z); oa.rotation.set(0, ra() * 6.28, 0); oa.scale.set(e * (.9 + ra() * .2), e * (.9 + ra() * .25), e * (.9 + ra() * .2)); oa.updateMatrix();
        tipos[ra() * 3 | 0].push([oa.matrix.clone(), .8 + ra() * .4, .85 + ra() * .3]);
      };
      for (let z = -380; z < 440; z += 14) { arbol(101.5, z, .9 + ra() * .3); arbol(122.5, z + 7, .9 + ra() * .3); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => [-10, 0, 10].forEach(dx => { if (!(sx > 0 && sz < 0 && dx === 10)) arbol(sx * 27 + dx, 32 + sz * 14.5, 1 + ra() * .25); }));   // (falta uno: por ahí pasa la cámara)
      [[72, 30], [80, 34], [88, 28], [66, 36]].forEach(([x, z]) => arbol(x, z, 1.2));
      tipos.forEach(l => {
        if (!l.length) return;
        const im = new THREE.InstancedMesh(copa(), m.copa, l.length);
        l.forEach(([mx, a, b], i) => { im.setMatrixAt(i, mx); im.setColorAt(i, col.setRGB(a * b, a, a * .9)); });
        im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; ext.add(im);
      });
    }
    // Globos de las farolas
    [-1, 1].forEach(s => [15, 49].forEach(z => { const g = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), m.globo); g.position.set(s * 4.2, 5.35, z); ext.add(g); }));
    // Letras POLO DIGITAL sobre el césped
    {
      const g = new TextGeometry('POLO DIGITAL', { font: fuente, size: 1.3, height: .42, curveSegments: 8, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 2 });
      g.computeBoundingBox(); g.translate(-(g.boundingBox.max.x + g.boundingBox.min.x) / 2, 0, 0);
      const t = new THREE.Mesh(g, m.letras); t.position.set(-14.6, .16, 5.2); t.rotation.x = -.06; t.castShadow = true; t.receiveShadow = true; ext.add(t);
    }
    // Banderolas en las pilastras
    [[-3 * W / 2 - W, P.bNegra], [-W * 1.5 + W, P.bVerde], [W * 2.5, P.bGeek]].forEach(([x, c]) => plano(ext, cartel(c), .92, 5.1, x, 5.9, .17));
    // Placa sobre la puerta
    plano(ext, cartel(lienzo(512, 96, (g, w, h) => { g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; g.font = '600 40px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLO DIGITAL', w / 2, h / 2 + 2); })), 1.9, .34, 0, 4.5, .02);
    // Sierra al fondo
    {
      const pts = [], idx = [], N = 160, rr = azar(5);
      let hh = 160;
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2;
        hh += (rr() - .5) * 60; hh = Math.max(60, Math.min(330, hh));
        const norte = .04 + .96 * ss((Math.cos(a) + .55) / 1.2);
        pts.push(Math.cos(a) * 2300, -5, Math.sin(a) * 2300, Math.cos(a) * 2300, hh * norte, Math.sin(a) * 2300);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx);
      ext.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x8fa3b4, side: THREE.DoubleSide, fog: false })));
    }
    // Palmeras
    
    const mFronda = M({ map: tex(P.fronda, true, false), alphaTest: .35, side: THREE.DoubleSide, roughness: .7 });
    const viento = { value: 0 };
    mFronda.onBeforeCompile = sh => {
      sh.uniforms.uT = viento;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float k = uv.x * uv.x; float f = position.x * .9 + position.z * .7;
          transformed.y += sin(uT * 1.7 + f) * .16 * k; transformed.x += sin(uT * 1.1 + f * 1.3) * .10 * k; transformed.z += cos(uT * 1.3 + f) * .10 * k; }`);
    };
    const palmera = (x, z, h) => {
      const bx = (r() - .5) * 1.8, bz = (r() - .5) * 1.8;
      const tr = new THREE.CylinderGeometry(.19, .34, h, 10, 14); tr.translate(0, h / 2, 0);
      const p = tr.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = Math.pow(p.getY(i) / h, 2); p.setX(i, p.getX(i) + bx * k); p.setZ(i, p.getZ(i) + bz * k); }
      tr.computeVertexNormals();
      const t = new THREE.Mesh(tr, mTronco); t.position.set(x, 0, z); t.castShadow = true; ext.add(t);
      const gs = [], N = 30;
      for (let i = 0; i < N; i++) {
        const az = i * 2.399 + r(), e = mix(1.2, -.55, i / N) + (r() - .5) * .25, Lf = 3.3 + r() * 1.0;
        const g = new THREE.PlaneGeometry(Lf, 1.15, 10, 2); g.translate(Lf / 2, 0, 0); g.rotateX(-Math.PI / 2);
        const q = g.attributes.position;
        for (let k = 0; k < q.count; k++) {
          const tt = q.getX(k) / Lf, zz = q.getZ(k), an = e - 1.0 * tt;
          q.setXYZ(k, Lf * tt * Math.cos(an), Lf * tt * Math.sin(an) - .7 * tt * tt - Math.abs(zz) * .4, zz);
        }
        g.rotateY(az); g.translate(bx, h, bz); gs.push(g);
      }
      const co = mergeGeometries(gs); co.computeVertexNormals();
      const c = new THREE.Mesh(co, mFronda); c.userData.sinAO = true; c.position.set(x, 0, z); c.castShadow = true; c.receiveShadow = true; ext.add(c);
      const pi = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), mTronco); pi.position.set(x + bx, h - .1, z + bz); ext.add(pi);
    };
    const palmas = [[21, 13.5, 9.5], [-30.5, 14, 8.5], [30, 50.5, 9], [-22, 51, 10], [46, 13, 10.5], [-46, 50, 9.5]];
    for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4; palmas.push([Math.cos(a) * 12.5, 32 + Math.sin(a) * 12.5, 9 + (k % 3)]); }
    for (let z = -330; z < 400; z += 22) palmas.push([-160, z, 9 + (z / 22 & 1) * 2]);
    for (let k = 0; k < 4; k++) palmas.push([62, 8 + k * 16, 9.5 + (k & 1)]);
    palmas
      .forEach(([x, z, h]) => palmera(x, z, h));

    // ----- Interior: recepción y patio -----
    const int = new THREE.Group(); scene.add(int);
    const I = lote(), Bi = I.B, F = .45;
    // Recepción
    Bi(m.gris, 18, .06, 13.2, 0, F - .06, -7.2);
    Bi(m.osb, 18, .12, 13.2, 0, 5.0, -7.2);
    Bi(m.blanco, .3, 4.6, 13.2, -9.15, F, -7.2); Bi(m.blanco, .3, 4.6, 13.2, 9.15, F, -7.2);
    Bi(m.blanco, 7.3, 11.2, .6, -5.65, F, -13.9); Bi(m.blanco, 7.3, 11.2, .6, 5.65, F, -13.9); Bi(m.blanco, 4, 7.2, .6, 0, 4.45, -13.9);
    Bi(m.verde, 7, 4.55, .06, -5.5, F, -13.57); Bi(m.rosa, 7, 4.55, .06, 5.5, F, -13.57);
    Bi(m.osb, 6, .45, 1.4, -5.5, F, -12.85); Bi(m.osb, 6, .45, .7, -5.5, F + .45, -13.2);
    Bi(m.osb, 4.2, 1.15, .9, 5.6, F, -8.5); Bi(m.blanco, 4.4, .05, 1.05, 5.6, F + 1.15, -8.5);
    Bi(m.osb, 1.0, 4.55, 1.0, 3.3, F, -6); Bi(m.blanco, .6, 4.55, .6, -3.3, F, -7);
    Bi(m.blanco, 1.0, 3.4, .25, -5.4, F, -3.2);
    Bi(m.blanco, .7, 1.45, .35, 2.5, F, -10.6);
    Bi(m.rojo, .06, .06, 5, 6.5, 4.6, -5); Bi(m.verde, .06, .06, 5, 7.1, 4.4, -5); Bi(m.rojo, 3, .06, .06, 6.8, 4.5, -3);
    // Mesas y sillas de madera
    [[-5.2, -6.4], [-3.9, -8.2], [-6.6, -8.6]].forEach(([x, z], k) => {
      Bi(m.madera, .9, .04, .9, x, F + .7, z); Bi(m.farola, .06, .7, .06, x, F, z);
      [[.75, 0], [-.6, .5]].forEach(([dx, dz]) => { Bi(m.madera, .44, .04, .44, x + dx, F + .44, z + dz); Bi(m.madera, .44, .4, .04, x + dx, F + .5, z + dz + .2); Bi(m.farola, .4, .44, .03, x + dx, F, z + dz - .2); Bi(m.farola, .4, .44, .03, x + dx, F, z + dz + .2); });
    });
    plano(int, cartel(P.alfombra), 4.2, 3.2, -5, F + .006, -7.6, 0, -Math.PI / 2);
    plano(int, cartel(P.vegas, 1.35, true), 3.6, 2.52, -5.5, 3.25, -13.5);
    plano(int, cartel(P.lila, .9), .96, 3.3, -5.4, F + 1.7, -3.07);
    plano(int, cartel(P.mostrador), 4.2, 1.15, 5.6, F + .575, -8.04);
    plano(int, cartel(lienzo(256, 256, (g, w, h) => { g.fillStyle = '#16202c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2fe0c0'; g.fillRect(24, 30, 208, 60); g.fillStyle = '#8b7bff'; g.fillRect(24, 110, 96, 96); g.fillStyle = '#4aa8ff'; g.fillRect(136, 110, 96, 96); }), 1.1), .56, .56, 2.5, F + 1.2, -10.41, 0, -.35);
    [[-4, -4.5], [4.6, -4], [-5.6, -10.4], [2.3, -9.8], [6.2, -11.2]].forEach(([x, z]) => { cil(int, m.luz, .55, .34, x, 3.6, z, 28); Bi(m.farola, .024, 1.1, .024, x, 3.94, z); });
    // Patio principal
    const zc = -28.6, pl = 28.8;
    const sp = plano(int, M({ map: tex(P.patio, true, false), roughness: .42, envMapIntensity: .3 }), 11, pl, 0, F + .004, zc, 0, -Math.PI / 2);
    sp.receiveShadow = true;
    Bi(m.blanco, .4, 11.2, pl, -5.7, F, zc); Bi(m.blanco, .4, 11.2, pl, 5.7, F, zc); Bi(m.blanco, 11.8, 11.2, .4, 0, F, -43.2);
    plano(int, m.cielo, 9.6, pl - 1.6, 0, 11.3, zc, 0, Math.PI / 2);
    Bi(m.blanco, 11, .5, .8, 0, 10.95, -14.6); Bi(m.blanco, 11, .5, .8, 0, 10.95, -42.6); Bi(m.blanco, .7, .5, pl, -5.15, 10.95, zc); Bi(m.blanco, .7, .5, pl, 5.15, 10.95, zc);
    for (let k = 1; k < 12; k++) Bi(m.blanco, 9.6, .28, .1, 0, 11.0, -14.2 - k * 2.4);
    [-1.6, 1.6].forEach(x => Bi(m.blanco, .1, .28, pl, x, 11.0, zc));
    for (let k = 0; k < 6; k++) {
      const z = -17.6 - k * 4.4;
      [-1, 1].forEach(s => [[1.75, 4.0], [6.9, 3.2]].forEach(([y0, h]) => {
        const x = s * 5.47;
        Bi(m.vidrioInt, .04, h, 1.6, x, y0, z);
        Bi(m.carp, .1, h, .08, x - s * .02, y0, z - .8); Bi(m.carp, .1, h, .08, x - s * .02, y0, z + .8); Bi(m.carp, .1, h, .06, x - s * .02, y0, z);
        Bi(m.carp, .1, .08, 1.68, x - s * .02, y0, z); Bi(m.carp, .1, .08, 1.68, x - s * .02, y0 + h - .08, z); Bi(m.carp, .1, .06, 1.68, x - s * .02, y0 + h * .68, z);
        Bi(m.blanco, .22, .08, 1.9, x - s * .05, y0 - .08, z);
      }));
    }
    // Escenario, pantalla, sonido
    Bi(m.negro, 7.6, .5, 3.3, 0, F, -41.3);
    Bi(m.negro, 5.9, 3.4, .25, 0, 1.3, -42.75);
    const mPant = cartel(P.pantalla, 1.25), tIA = mPant.map, tClarke = fotoClarke ? tex(clarke(fotoClarke), true, false) : tIA;
    plano(int, mPant, 5.7, 3.20625, 0, 3.0, -42.61);
    [-1, 1].forEach(s => { Bi(m.negro, .46, .85, .42, s * 4.7, 5.3, -42.6); Bi(m.farola, .05, .05, .5, s * 4.7, 5.2, -42.9); });
    const mAro = M({ color: 0xffffff, roughness: .5, envMapIntensity: .2 });
    [[9.6, 5, 1.25], [8.75, 4, 1.25]].forEach(([y, n, d]) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d; const a = cil(int, mAro, .3, .14, x, y - .07, -42.95, 28); a.rotation.x = Math.PI / 2; const b = cil(int, m.negro, .19, .16, x, y - .08, -42.95, 24); b.rotation.x = Math.PI / 2; } });
    // Sillones del escenario, atril, rótulo de neón y enrollable
    const sillon = (x, z, mat, ry) => { const g = new THREE.Group(); const a = new THREE.Mesh(caja, mat); a.scale.set(.7, .16, .66); a.position.y = .42; const b = new THREE.Mesh(caja, mat); b.scale.set(.7, .5, .14); b.position.set(0, .68, -.3); const c = new THREE.Mesh(caja, m.farola); c.scale.set(.6, .34, .56); c.position.y = .17; [a, b, c].forEach(o => { o.castShadow = true; g.add(o); }); g.position.set(x, F + .5, z); g.rotation.y = ry; int.add(g); };
    sillon(-3.3, -40.6, m.celeste, .5); sillon(3.3, -40.6, m.amarillo, -.5);
    Bi(m.blanco, 1.9, .55, .5, 3.6, F, -38.9);
    plano(int, cartel(P.neon, 3.2, true), 1.8, .77, 3.6, F + .97, -38.9);
    plano(int, cartel(P.rollup), .85, 2.0, -4.3, F + 1.0, -39.6, .45);
    Bi(m.rojo, .22, .9, .6, -5.4, 1.5, -37.2);
    [[-5.48, 3.0, -15.6, Math.PI / 2], [5.48, 3.0, -15.6, -Math.PI / 2], [5.48, 3.0, -41, -Math.PI / 2]].forEach(([x, y, z, ry]) => plano(int, cartel(P.salida, 1.6), .4, .2, x, y, z, ry));
    // Lámparas naranjas colgadas y banderines de colores
    [[-2.6, -19], [2.6, -24], [-2.6, -30], [2.6, -35]].forEach(([x, z]) => { cil(int, m.lampara, .26, .42, x, 7.4, z, 20); Bi(m.farola, .024, 3.4, .024, x, 7.82, z); });
    const colB = [0xe9655c, 0x49b4ad, 0xf1d06a, 0xb7dcae, 0x4a8fd6, 0xf4f1ea].map(c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: .8, envMapIntensity: .2 }));
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-.6, 0, 0, .6, 0, 0, 0, -.85, 0], 3)); tri.computeVertexNormals();
    [-18.5, -23.5, -28.5, -33.5].forEach((z, j) => {
      Bi(m.farola, 10.6, .022, .022, 0, 9.2, z);
      for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(tri, colB[(i + j * 2) % colB.length]); t.position.set(-4.55 + i * 1.3, 9.2 - Math.sin((i + .5) / 8 * Math.PI) * .25, z); t.rotation.set((r() - .5) * .3, (r() - .5) * .5, 0); int.add(t); }
    });
    // Sillas: naranjas a un lado, amarillas al otro, pasillo central
    const sillas = [];
    for (let j = 0; j < 17; j++) {
      const z = -19.2 - j * 1.08;
      for (let i = 0; i < 4; i++) [-1, 1].forEach(s => {
        const x = s * (1.05 + i * .62) + (r() - .5) * .05, zz = z + (r() - .5) * .07, mat = s < 0 ? m.naranja : m.amarillo, y = F;
        const ry = (r() - .5) * .16, co = Math.cos(ry), si = Math.sin(ry), en = (dx, dz) => [x + dx * co + dz * si, zz - dx * si + dz * co];
        sillas.push({ x, z: zz, ry, j, i, s });
        Bi(mat, .46, .035, .44, x, y + .44, zz, ry); { const [bx, bz] = en(0, .21); Bi(mat, .44, .36, .03, bx, y + .56, bz, ry); }
        // Patas traseras de una pieza hasta lo alto del respaldo (por detrás de él) y patas delanteras bajo el asiento
        [[-.195, .243], [.195, .243]].forEach(([dx, dz]) => { const [bx, bz] = en(dx, dz); Bi(m.acero, .03, .9, .03, bx, y, bz, ry); });
        [[-.195, -.185], [.195, -.185]].forEach(([dx, dz]) => { const [bx, bz] = en(dx, dz); Bi(m.acero, .03, .44, .03, bx, y, bz, ry); });
      });
    }
    I.vuelca(int);
    const lr1 = new THREE.PointLight(0xffe9cc, 30, 18); lr1.position.set(-3, 3.6, -6);
    const lr2 = new THREE.PointLight(0xffe9cc, 30, 18); lr2.position.set(3.5, 3.6, -9.5);
    const lp1 = new THREE.SpotLight(0xf4f8ff, 260, 40, 1.15, .7, 1.6); lp1.position.set(0, 11.0, -28.5); lp1.target.position.set(0, 0, -29.5);
    lp1.castShadow = true; lp1.shadow.mapSize.set(2048, 2048); lp1.shadow.camera.near = 1; lp1.shadow.camera.far = 14; lp1.shadow.bias = -0.0008; lp1.shadow.radius = 6;
    scene.add(lp1.target);
    const lp2 = new THREE.PointLight(0xf2f7ff, 26, 34); lp2.position.set(0, 8.5, -20);
    const lp3 = new THREE.PointLight(0xfff4e6, 55, 30); lp3.position.set(0, 8, -39.5);
    scene.add(lr1, lr2, lp1, lp2, lp3);


    // ----- Robots: humanoides de varios modelos, perros y drones -----
    const robots = [];   // cada uno es una función (segundos) que lo coloca
    let viaje = 0;       // segundos de viaje de la cámara: el dron y el perro de la sala actúan a su compás
    let ovacion = 0;     // 0…1: el público aplaude cuando la cámara vuelve a la sala
    robots.push(seg => { m.agua.bumpMap.offset.set(seg * .035, seg * .021); });   // el agua de la fuente se mueve
    {
      const esf = new THREE.SphereGeometry(1, 20, 14), cilG = new THREE.CylinderGeometry(1, 1, 1, 20), caps = {};
      const cap = (ra, l) => caps[ra + '_' + l] || (caps[ra + '_' + l] = new THREE.CapsuleGeometry(ra, l, 6, 14));
      // (no entran en la oclusión ambiental: así cuestan la mitad de pintar)
      const G = (par, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (par === ext || par === int) g.userData.sinAO = true; par.add(g); return g; };
      let proyecta = false;
      const Pz = (par, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = proyecta; o.receiveShadow = true; par.add(o); return o; };
      const R = (c, ro, me, extra) => M({ color: c, roughness: ro, metalness: me, envMapIntensity: .8, ...extra });
      const luzM = (c, i = 2.6) => M({ color: 0x111111, emissive: c, emissiveIntensity: i, roughness: .4 });
      const rbox = new L[11].RoundedBoxGeometry(1, 1, 1, 4, .16), toro = new THREE.TorusGeometry(1, .13, 10, 32);
      const negro = R(0x15171a, .55, .25), brillo = R(0x08090b, .1, .7, { envMapIntensity: 1.5 }), goma = R(0x0c0d0f, .8, 0);
      const blancoO = R(0xe9e9e5, .42, .05), grisA = R(0xd3d8dc, .42, .25), oscA = R(0x3b4046, .45, .6), azulA = R(0x2d6fd2, .4, .3);
      const plataU = R(0xc9ced4, .3, .75), negroH = R(0x1c1e22, .4, .5), acero = R(0x9da3aa, .28, .9), grafito = R(0x3f4247, .5, .55), plataF = R(0x8e9299, .32, .85);
      const amarilloS = R(0xf3c318, .42, .1), plataG = R(0xd6dade, .32, .5);
      const anillo = luzM(0xdff6ff, 3), anilloG = luzM(0x35c8ff, 3.2), lineaF = luzM(0xffffff, 2.2), ledH = luzM(0x4d8dff, 2.6);
      // Actuador cilíndrico (eje transversal), como los de Atlas o los Unitree
      const act = (par, mat, ra, l, y = 0) => { const o = Pz(par, cilG, mat, 0, y, 0, ra, l, ra); o.rotation.z = Math.PI / 2; return o; };
      // Modelos: 0 Tesla Optimus · 1 Atlas eléctrico (Boston Dynamics) · 2 Unitree H1 · 3 Unitree G1 · 4 Figure 02
      const TIPOS = [
        { s: 1.0, k: .96, sup: blancoO, inf: blancoO, muslo: blancoO, esp: blancoO, junta: negro, mano: negro, pie: negro,
          torso: t => { Pz(t, cap(.072, .14), negro, 0, .13, 0); Pz(t, esf, negro, 0, .36, 0, .185, .19, .118); Pz(t, esf, blancoO, 0, .395, .034, .168, .14, .1); Pz(t, esf, blancoO, 0, .38, -.04, .176, .16, .1); Pz(t, cap(.036, .05), negro, 0, .575, 0); },
          pelvis: c => Pz(c, esf, blancoO, 0, 0, 0, .128, .09, .1),
          cabeza: c => { Pz(c, esf, blancoO, 0, .004, -.022, .098, .121, .1); Pz(c, esf, brillo, 0, 0, .014, .09, .116, .098); } },
        { s: 1.03, k: 1.08, cil: oscA, sup: grisA, inf: grisA, muslo: grisA, esp: grisA, junta: oscA, mano: oscA, pie: oscA,
          torso: t => { Pz(t, cilG, oscA, 0, .13, 0, .085, .16, .085); Pz(t, rbox, grisA, 0, .37, 0, .36, .32, .21); Pz(t, rbox, oscA, 0, .37, .1, .2, .16, .03); Pz(t, rbox, azulA, 0, .37, -.105, .22, .2, .04); Pz(t, cilG, oscA, 0, .57, 0, .045, .08, .045); },
          pelvis: c => Pz(c, rbox, grisA, 0, 0, 0, .27, .15, .17),
          cabeza: c => { const d = Pz(c, cilG, grisA, 0, .01, 0, .125, .08, .125); d.rotation.x = Math.PI / 2; const f = Pz(c, cilG, brillo, 0, .01, .008, .1, .08, .1); f.rotation.x = Math.PI / 2; Pz(c, toro, anillo, 0, .01, .046, .088); } },
        { s: 1.07, k: .84, cil: acero, sup: negroH, inf: negroH, muslo: negroH, esp: negroH, junta: negroH, mano: negro, pie: negro,
          torso: t => { Pz(t, cap(.07, .12), negroH, 0, .13, 0); Pz(t, rbox, negroH, 0, .37, 0, .3, .34, .17); Pz(t, rbox, acero, 0, .4, .078, .16, .12, .02); Pz(t, cap(.03, .05), negroH, 0, .575, 0); },
          pelvis: c => Pz(c, rbox, negroH, 0, 0, 0, .22, .13, .15),
          cabeza: c => { Pz(c, toro, negroH, 0, 0, 0, .092); Pz(c, esf, brillo, 0, 0, -.005, .082, .082, .05); Pz(c, cilG, acero, 0, .115, -.01, .04, .035, .04); Pz(c, caja, ledH, 0, -.04, .05, .05, .01, .01); } },
        { s: .77, k: 1.1, cil: negro, sup: plataU, inf: negro, muslo: plataU, esp: plataU, junta: negro, mano: negro, pie: negro,
          torso: t => { Pz(t, cap(.075, .12), negro, 0, .13, 0); Pz(t, rbox, plataU, 0, .37, 0, .33, .3, .2); Pz(t, rbox, negro, 0, .4, .095, .14, .1, .03); Pz(t, cap(.038, .05), negro, 0, .575, 0); },
          pelvis: c => Pz(c, rbox, negro, 0, 0, 0, .24, .13, .16),
          cabeza: c => { Pz(c, esf, plataU, 0, .005, -.02, .1, .118, .1); Pz(c, esf, brillo, 0, 0, .012, .094, .112, .1); Pz(c, toro, anilloG, 0, .005, .058, .073).scale.set(.073, .086, .05); } },
        { s: 1.0, k: .98, sup: grafito, inf: grafito, muslo: grafito, esp: grafito, junta: plataF, mano: negro, pie: negro,
          torso: t => { Pz(t, cap(.07, .13), plataF, 0, .13, 0); Pz(t, esf, grafito, 0, .37, 0, .19, .185, .125); Pz(t, rbox, negro, 0, .4, .1, .16, .12, .04); Pz(t, cap(.036, .05), negro, 0, .575, 0); },
          pelvis: c => Pz(c, esf, grafito, 0, 0, 0, .13, .095, .105),
          cabeza: c => { Pz(c, esf, grafito, 0, .004, -.02, .1, .122, .102); Pz(c, esf, brillo, 0, 0, .016, .09, .112, .096); Pz(c, caja, lineaF, 0, .05, .105, .07, .008, .008); } },
      ];
      // Sombra de contacto para los que se mueven (las sombras del sol se calculan una sola vez)
      const mMancha = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
        map: tex(lienzo(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(10,12,18,.78)'); gr.addColorStop(.5, 'rgba(10,12,18,.7)'); gr.addColorStop(.82, 'rgba(10,12,18,.3)'); gr.addColorStop(1, 'rgba(10,12,18,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), true, false) });
      const azSombra = Math.atan2(dirSol.x, dirSol.z) + Math.PI, largoS = Math.min(1.6, 1 / Math.tan(Math.asin(dirSol.y)));
      const mancha = (par, a, b, alSol = par.parent === ext) => {
        const piv = new THREE.Group(); par.add(piv);
        const q = new THREE.Mesh(new THREE.PlaneGeometry(a, alSol ? b + largoS * 1.5 : b), mMancha); q.rotation.x = -Math.PI / 2; q.position.set(0, .025, alSol ? largoS * .62 : 0); q.userData.sinAO = true; q.renderOrder = 3; piv.add(q);
        if (alSol) robots.push(() => { piv.rotation.y = azSombra - par.rotation.y; });
        return q;
      };

      function humano(t, grupo, fijo) {
        proyecta = fijo;
        const c = TIPOS[t], k = c.k, g = G(grupo), cad = G(g, 0, .91, 0); g.scale.setScalar(c.s);
        c.pelvis(cad);
        const torso = G(cad, 0, .05, 0); c.torso(torso);
        const cab = G(torso, 0, .68, 0); c.cabeza(cab);
        const art = (par, ra) => c.cil ? act(par, c.cil, ra * 1.05, ra * 1.7) : Pz(par, esf, c.junta, 0, 0, 0, ra);
        const br = [-1, 1].map(sg => {
          const h = G(torso, sg * (.2 * k + .05), .47, 0);
          art(h, .066 * k);
          Pz(h, cap(.044 * k, .2), c.sup, 0, -.155, 0);
          const cd = G(h, 0, -.31, 0);
          art(cd, .046 * k);
          Pz(cd, cap(.039 * k, .17), c.inf, 0, -.14, 0);
          Pz(cd, esf, c.mano, 0, -.3, 0, .036, .056, .046);
          return { h, c: cd };
        });
        const pi = [-1, 1].map(sg => {
          const h = G(cad, sg * .095 * k, -.02, 0);
          art(h, .074 * k);
          Pz(h, cap(.064 * k, .24), c.muslo, 0, -.21, 0);
          const r = G(h, 0, -.42, 0);
          art(r, .06 * k);
          Pz(r, cap(.052 * k, .25), c.esp, 0, -.21, 0);
          Pz(r, rbox, c.pie, 0, -.435, .05, .1 * k, .075, .25);
          return { h, r };
        });
        return { g, cad, torso, cab, br, pi };
      }
      // --- Posturas y movimientos de los humanoides ---
      const camina = (H, f) => {
        H.cad.position.y = .895 + .018 * Math.cos(2 * f); H.cad.rotation.set(.05, 0, 0);
        H.torso.rotation.set(.04, Math.sin(f) * .1, 0); H.cab.rotation.y = -Math.sin(f) * .06;
        for (let i = 0; i < 2; i++) {
          const ph = f + i * Math.PI;
          H.pi[i].h.rotation.x = -Math.sin(ph) * .52 - .05; H.pi[i].r.rotation.x = .1 + .95 * Math.max(0, Math.cos(ph)) ** 1.5;
          H.br[i].h.rotation.set(Math.sin(ph) * .5, 0, (i ? 1 : -1) * .06); H.br[i].c.rotation.x = -.3 - .25 * Math.max(0, Math.sin(ph));
        }
      };
      const sienta = (H, seg, fase) => {
        H.cad.position.y = .075; H.cad.rotation.set(0, 0, 0); H.torso.rotation.set(.04 + Math.sin(seg * .7 + fase) * .02, Math.sin(seg * .23 + fase) * .12, 0);
        H.cab.rotation.set(Math.sin(seg * .9 + fase * 2) * .07, Math.sin(seg * .41 + fase) * .55, 0);
        for (let i = 0; i < 2; i++) {
          H.pi[i].h.rotation.set(-Math.PI / 2 + .04, 0, (i ? 1 : -1) * .05); H.pi[i].r.rotation.x = Math.PI / 2 - .12;
          H.br[i].h.rotation.set(-.5, 0, (i ? 1 : -1) * .1); H.br[i].c.rotation.x = -.85;
        }
        if (ovacion > 0) {   // aplaude: manos al frente que se juntan y se separan, cada uno a su ritmo
          const o = ovacion, pal = .5 + .5 * Math.sin(seg * (9.5 + (fase % 3)) + fase * 5);
          H.cab.rotation.y *= 1 - o; H.torso.rotation.y *= 1 - o;
          for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1; H.br[i].h.rotation.set(mix(-.5, -.95, o), 0, sg * mix(.1, -.2 - .16 * pal, o)); H.br[i].c.rotation.x = mix(-.85, -1.25, o); }
        }
      };
      const saluda = (H, seg) => {   // de pie, con un brazo en alto que se mueve de lado a lado
        H.cad.position.y = .905; H.cad.rotation.set(0, 0, Math.sin(seg * 1.1) * .02); H.torso.rotation.set(.02, Math.sin(seg * .5) * .1, 0); H.cab.rotation.set(-.05, Math.sin(seg * .6) * .2, 0);
        for (let i = 0; i < 2; i++) { H.pi[i].h.rotation.set(0, 0, (i ? 1 : -1) * .04); H.pi[i].r.rotation.x = .03; }
        H.br[0].h.rotation.set(-.1, 0, -.08); H.br[0].c.rotation.x = -.25;
        H.br[1].h.rotation.set(-2.75, 0, .25 + Math.sin(seg * 5.2) * .3); H.br[1].c.rotation.x = -.35 + Math.sin(seg * 5.2 + .8) * .2;
      };
      const gesticula = (H, seg, fase) => {
        H.cad.position.y = .905; H.cad.rotation.set(0, Math.sin(seg * .35 + fase) * .25, Math.sin(seg * .5 + fase) * .02);
        H.torso.rotation.set(.02, Math.sin(seg * .6 + fase) * .12, 0); H.cab.rotation.set(0, Math.sin(seg * .8 + fase) * .35, 0);
        for (let i = 0; i < 2; i++) { H.pi[i].h.rotation.set(0, 0, (i ? 1 : -1) * .04); H.pi[i].r.rotation.x = .03; }
        H.br[0].h.rotation.set(-.2 + Math.sin(seg * 1.1 + fase) * .12, 0, -.08); H.br[0].c.rotation.x = -.5;
        H.br[1].h.rotation.set(-1.15 + Math.sin(seg * 1.7 + fase) * .3, 0, .3 + Math.sin(seg * 1.3) * .15); H.br[1].c.rotation.x = -1.0 + Math.sin(seg * 2.3 + fase) * .35;
      };
      const voltereta = (H, seg, fase, T = 2.8) => {   // salto mortal hacia atrás, en bucle
        const u = ((seg / T + fase) % 1 + 1) % 1;
        let q = 0, v = 0, gi = 0, alto = 0;
        if (u < .22) q = Math.sin(u / .22 * Math.PI / 2);
        else if (u < .72) { v = (u - .22) / .5; alto = 1.35 * 4 * v * (1 - v); gi = -Math.PI * 2 * sss(v); q = 1 - ss(v * 5); }
        else if (u < .86) q = Math.sin((u - .72) / .14 * Math.PI) * .9;
        const plie = Math.sin(Math.PI * v) ** 1.5;
        H.cad.position.y = .905 - q * .3 + alto; H.cad.rotation.set(gi + q * .1, 0, 0);
        H.torso.rotation.set(q * .55 + plie * .5, 0, 0); H.cab.rotation.set(plie * .3, 0, 0);
        for (let i = 0; i < 2; i++) {
          H.pi[i].h.rotation.set(-q * 1.15 - plie * 1.7, 0, 0); H.pi[i].r.rotation.x = q * 1.9 + plie * 2.0;
          H.br[i].h.rotation.set(q * .9 - (v > 0 ? 2.6 * (1 - plie) * ss(v * 6) * (1 - ss((v - .7) * 4)) : 0) - plie * 1.1, 0, (i ? 1 : -1) * .12); H.br[i].c.rotation.x = -.3 - plie * 1.2;
        }
      };
      const baila = (H, seg, fase) => {
        const w = seg * 4.2 + fase, b = .5 + .5 * Math.sin(w * 2);
        H.g.rotation.y = H.y0 + Math.sin(seg * .6 + fase) * .9;
        H.cad.position.y = .905 - .09 * b; H.cad.rotation.set(0, Math.sin(w) * .25, Math.sin(w) * .06);
        H.torso.rotation.set(.05, -Math.sin(w) * .3, Math.sin(w) * .14); H.cab.rotation.set(0, Math.sin(w * .5) * .4, -Math.sin(w) * .1);
        for (let i = 0; i < 2; i++) {
          const sg = i ? 1 : -1, a = Math.sin(w + i * Math.PI);
          H.pi[i].h.rotation.set(-.32 * b - .12 * Math.max(0, a), 0, sg * .1); H.pi[i].r.rotation.x = .64 * b + .3 * Math.max(0, a);
          H.br[i].h.rotation.set(-.6 - .9 * Math.max(0, a), 0, sg * (.35 + .9 * Math.max(0, -a))); H.br[i].c.rotation.x = -1.2 + .7 * a;
        }
      };

      const boxea = (H, seg, fase) => {
        const w = seg * 5.2 + fase, b = .5 + .5 * Math.sin(w * 2);
        H.cad.position.y = .86 - .04 * b; H.cad.rotation.set(.08, .4, 0); H.torso.rotation.set(.12, -.25 + Math.sin(w) * .4, 0); H.cab.rotation.set(0, -.15, 0);
        H.pi[0].h.rotation.set(-.4, 0, -.08); H.pi[0].r.rotation.x = .55; H.pi[1].h.rotation.set(.22, 0, .08); H.pi[1].r.rotation.x = .4;
        for (let i = 0; i < 2; i++) { const a = Math.max(0, Math.sin(w + i * Math.PI)) ** 3; H.br[i].h.rotation.set(-1.05 - .5 * a, 0, (i ? 1 : -1) * .15); H.br[i].c.rotation.x = -1.9 + 1.7 * a; }
      };

      function perro(mod, grupo, fijo) {   // 'spot' (Boston Dynamics) o 'go2' (Unitree)
        proyecta = fijo;
        const spot = mod === 'spot', g = G(grupo), cu = G(g, 0, .47, 0); g.scale.setScalar(spot ? 1.18 : .86);
        const cab = G(cu, 0, .03, .34);
        if (spot) {
          Pz(cu, rbox, amarilloS, 0, .01, 0, .25, .15, .74); Pz(cu, rbox, negro, 0, -.06, 0, .21, .07, .7);
          Pz(cu, rbox, brillo, 0, .0, .36, .2, .12, .05); Pz(cu, rbox, negro, 0, 0, -.36, .2, .12, .05);
          [-1, 1].forEach(sx => Pz(cu, caja, negro, sx * .126, .03, 0, .012, .04, .5));
        } else {
          Pz(cu, rbox, plataG, 0, .01, 0, .2, .12, .6); Pz(cu, rbox, negro, 0, .075, -.02, .12, .03, .46); Pz(cu, rbox, negro, 0, -.05, 0, .16, .05, .56);
          Pz(cab, rbox, negro, 0, .02, .05, .16, .12, .18); Pz(cab, rbox, plataG, 0, .075, .03, .13, .03, .14); Pz(cab, caja, lineaF, 0, .03, .142, .1, .018, .008); Pz(cab, cilG, brillo, 0, -.06, .07, .042, .04, .042);
        }
        const pa = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
          const h = G(cu, sx * (spot ? .15 : .13), -.02, sz * .27);
          Pz(h, cilG, negro, 0, 0, 0, .058, .07, .058).rotation.z = Math.PI / 2;
          if (spot) Pz(h, rbox, amarilloS, sx * .012, -.125, 0, .05, .26, .095); else Pz(h, cap(.038, .19), plataG, 0, -.125, 0);
          const r = G(h, 0, -.25, 0);
          Pz(r, esf, negro, 0, 0, 0, .04); Pz(r, cap(.024, .2), negro, 0, -.125, 0); Pz(r, esf, goma, 0, -.25, 0, .034);
          return { h, r };
        });
        return { g, cu, cab, pa };
      }
      const trota = (D, f) => {
        D.cu.position.y = .47 + .012 * Math.sin(2 * f); D.cu.rotation.set(Math.sin(2 * f + 1) * .025, 0, Math.sin(f) * .03); D.cab.rotation.set(-.1, Math.sin(f * .5) * .15, 0);
        D.pa.forEach((p, i) => { const ph = f + (i === 1 || i === 2 ? Math.PI : 0); p.h.rotation.x = .5 + Math.sin(ph) * .4; p.r.rotation.x = -1.0 - Math.max(0, -Math.cos(ph)) * .6; });
      };
      const sentado = (D, seg, fase) => {
        D.cu.position.y = .36; D.cu.rotation.set(-.5, 0, 0); D.cab.rotation.set(.35 + Math.sin(seg * .8 + fase) * .08, Math.sin(seg * .5 + fase) * .6, Math.sin(seg * 1.3 + fase) * .12);
        D.pa.forEach((p, i) => { if (i < 2) { p.h.rotation.x = .9; p.r.rotation.x = -.65; } else { p.h.rotation.x = 1.9; p.r.rotation.x = -2.39; } });
      };
      const mortal = (D, seg, fase, T = 2.4) => {
        const u = ((seg / T + fase) % 1 + 1) % 1; let q = 0, v = 0;
        if (u < .25) q = Math.sin(u / .25 * Math.PI / 2); else if (u < .7) { v = (u - .25) / .45; q = 1 - ss(v * 5); } else if (u < .85) q = Math.sin((u - .7) / .15 * Math.PI) * .8;
        const pl = Math.sin(Math.PI * v);
        D.cu.position.y = .47 - q * .16 + 1.0 * 4 * v * (1 - v); D.cu.rotation.set(-Math.PI * 2 * sss(v), 0, 0); D.cab.rotation.set(0, 0, 0);
        D.pa.forEach(p => { p.h.rotation.x = .5 + q * .45 + pl * .7; p.r.rotation.x = -1.0 - q * .8 - pl * 1.1; });
      };

      const mRotor = new THREE.MeshBasicMaterial({ color: 0x1c1f24, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });
      const mDron = R(0xeceff2, .3, .2), ledV = luzM(0x3dff7a), ledR = luzM(0xff3838);
      const mLuzB = M({ color: 0, emissive: 0xffffff, emissiveIntensity: 0 });
      robots.push(seg => { mLuzB.emissiveIntensity = (seg * .9) % 1 < .09 ? 16 : 0; });
      function dron(grupo, e) {
        proyecta = false;
        const g = G(grupo); g.scale.setScalar(e); g.rotation.order = 'YXZ';
        Pz(g, esf, negro, 0, 0, 0, .15, .06, .2); Pz(g, esf, mDron, 0, .03, -.01, .12, .05, .16); Pz(g, esf, negro, 0, -.06, .13, .05);
        [-1, 1].forEach(sg => { Pz(g, caja, negro, 0, 0, 0, .7, .024, .045).rotation.y = sg * Math.PI / 4; Pz(g, cap(.008, .3), negro, sg * .1, -.1, 0).rotation.x = Math.PI / 2; });
        Pz(g, esf, mLuzB, 0, -.085, -.02, .024);   // destello anticolisión
        const helices = [];
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
          Pz(g, cilG, negro, sx * .245, .03, sz * .245, .034, .06, .034);
          const d = new THREE.Mesh(new THREE.CircleGeometry(.2, 20), mRotor); d.rotation.x = -Math.PI / 2; d.position.set(sx * .245, .068, sz * .245); d.userData.sinAO = true; g.add(d);
          const h = Pz(g, caja, negro, sx * .245, .066, sz * .245, .38, .006, .03); h.userData.sinAO = true; helices.push(h);
          Pz(g, esf, sz > 0 ? ledV : ledR, sx * .245, -.012, sz * .245, .02);
        });
        return { g, helices };
      }
      const vuela = (D, seg, x, y, z, rumbo, cabeceo, alabeo) => { D.g.position.set(x, y, z); D.g.rotation.set(cabeceo, rumbo, alabeo); D.helices.forEach((h, i) => { h.rotation.y = seg * 47 + i * 1.3; }); };

      // Recorrido cerrado por una lista de puntos [x, z]: devuelve posición y rumbo (suavizado en las esquinas)
      const circuito = pts => {
        const n = pts.length, L = [], An = []; let tot = 0;
        for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; L.push(Math.hypot(b[0] - a[0], b[1] - a[1])); An.push(Math.atan2(b[0] - a[0], b[1] - a[1])); tot += L[i]; }
        const gira = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
        const en = d => {
          d = ((d % tot) + tot) % tot; let i = 0; while (i < n - 1 && d > L[i]) { d -= L[i]; i++; }
          const a = pts[i], b = pts[(i + 1) % n], t = d / L[i], c = Math.min(.7, L[i] / 2);
          let ang = An[i];
          if (d < c) ang = gira(An[(i + n - 1) % n], An[i], .5 + .5 * d / c); else if (L[i] - d < c) ang = gira(An[i], An[(i + 1) % n], .5 * (1 - (L[i] - d) / c));
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ang];
        };
        en.total = tot; return en;
      };
      const paseante = (tipo, grupo, pts, d0, y = 0, v = 1.25) => {
        const H = humano(tipo, grupo, false), c = circuito(pts), paso = 1.3 * TIPOS[tipo].s; mancha(H.g, 1.0, 1.0);
        robots.push(seg => { const d = d0 * c.total + v * seg, [x, z, a] = c(d); H.g.position.set(x, y, z); H.g.rotation.y = a; camina(H, d / paso * Math.PI * 2); });
      };
      const perroPaseante = (color, grupo, pts, d0, y = 0, v = 1.9) => {
        const D = perro(color, grupo, false), c = circuito(pts); mancha(D.g, .7, 1.2);
        robots.push(seg => { const d = d0 * c.total + v * seg, [x, z, a] = c(d); D.g.position.set(x, y, z); D.g.rotation.y = a; trota(D, d / .75 * Math.PI * 2); });
      };
      const AMARILLO = 'spot', GRIS = 'go2', ROJO = 'go2';

      // --- Sala: público sentado, uno presentando junto a la pantalla, un perro sentado y un dron ---
      [[2, 0, 1, 0], [3, 2, -1, 1], [3, 3, -1, 2], [5, 1, 1, 3], [6, 0, -1, 4], [8, 2, 1, 2], [9, 1, -1, 0], [11, 3, 1, 4], [12, 0, -1, 3], [14, 2, -1, 1], [15, 1, 1, 0]].forEach(([j, i, s, t], n) => {
        const q = sillas.find(a => a.j === j && a.i === i && a.s === s); if (!q) return;
        const H = humano(t, int, true); H.g.position.set(q.x - Math.sin(q.ry) * .07, F + .475, q.z + Math.cos(q.ry) * .07); H.g.rotation.y = Math.PI + q.ry;
        robots.push(seg => sienta(H, seg, n * 1.7));
      });
      { const H = humano(0, int, true); H.g.position.set(-3.15, F + .5, -39.95); H.g.rotation.y = .25; robots.push(seg => gesticula(H, seg, 0)); }
      { const D = perro(AMARILLO, int, true); D.g.position.set(4.35, F, -17.6); D.g.rotation.y = Math.PI - .5; robots.push(seg => sentado(D, seg, 1)); }
      { const D = dron(int, 1); robots.push(seg => vuela(D, seg, -3.1 + Math.sin(seg * .31) * .8, 6.3 + Math.sin(seg * .9) * .18, -29 + Math.sin(seg * .23) * 4, Math.sin(seg * .2) * .8 + Math.PI, .04, Math.cos(seg * .31) * .08)); }
      // Junto a la puerta, uno que saluda al que entra
      { const H = humano(2, ext, false); H.g.position.set(4.1, .03, 4.4); H.g.rotation.y = -.25; mancha(H.g, 1.0, 1.0); robots.push(seg => saluda(H, seg)); }
      // Un dron que graba al ponente desde lo alto, se lanza hacia la cámara, le pasa rozando por la derecha y se queda
      // suspendido sobre las butacas. Va con el reloj del viaje, así que siempre cruza en el mismo momento
      { const D = dron(int, .9), T = [0, 6.5, 8.3, 9.6, 11, 13, 15.5];
        const c = new THREE.CatmullRomCurve3([[-3.6, 3.9, -40.8], [-3.6, 3.9, -40.8], [-2.0, 3.25, -37.6], [-.1, 2.95, -33.9], [1.6, 3.4, -30.5], [2.9, 4.4, -31.6], [2.6, 4.8, -35]].map(q => new THREE.Vector3(...q)), false, 'centripetal');
        const en = (t, v) => { t = Math.min(T[T.length - 1], Math.max(0, t)); let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; let k = (t - T[i]) / (T[i + 1] - T[i]);
          if (i === 1) k = Math.pow(k, 1.7); if (i === T.length - 2) k = 1 - Math.pow(1 - k, 1.7); return c.getPoint((i + k) / (T.length - 1), v); };
        const a = new THREE.Vector3(), b = new THREE.Vector3();
        robots.push(seg => { en(viaje, a); en(viaje + .08, b); const dx = b.x - a.x, dz = b.z - a.z, v = Math.hypot(dx, dz) / .08, k = ss(v / 1.2);
          const rumbo = Math.atan2(dx * k + .12 * (1 - k), dz * k + (1 - k)), quieto = 1 - k;
          vuela(D, seg, a.x + Math.sin(seg * .7) * .06 * quieto, a.y + Math.sin(seg * 1.1) * .07 * quieto, a.z, rumbo, .16 * Math.min(1, v / 3), 0); }); }
      // Un perro que llega por el lateral, cruza por delante del escenario, enfila el pasillo hacia la salida detrás de la
      // cámara y al acabar las butacas tuerce a la derecha (del cuadro) y se sienta
      { const D = perro(GRIS, int, false); mancha(D.g, .7, 1.2);
        const recta = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), an = Math.atan2(x1 - x0, z1 - z0); return { L, en: d => [x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L, an] }; };
        const arco = (cx, cz, R, a0, giro) => { const L = R * Math.abs(giro), g = Math.sign(giro); return { L, en: d => { const an = a0 + giro * d / L; return [cx - R * g * Math.cos(an), cz + R * g * Math.sin(an), an]; } }; };
        const H = Math.PI / 2, tramos = [recta(-4.9, -14, -4.9, -37.2), arco(-3.7, -37.2, 1.2, Math.PI, -H), recta(-3.7, -38.4, -1.2, -38.4), arco(-1.2, -37.2, 1.2, H, -H),
          recta(0, -37.2, 0, -16.4), arco(1.2, -16.4, 1.2, 0, H), recta(1.2, -15.2, 5.2, -15.2)];
        const total = tramos.reduce((n, t) => n + t.L, 0), alPasillo = tramos.slice(0, 4).reduce((n, t) => n + t.L, 0) + .7, V = 1.9;
        robots.push(seg => { const d = Math.min(total, Math.max(0, alPasillo + V * (viaje - 12.5))); let r = d, i = 0; while (i < tramos.length - 1 && r > tramos[i].L) { r -= tramos[i].L; i++; }
          const [x, z, an] = tramos[i].en(r); D.g.position.set(x, F, z); D.g.rotation.y = an; if (d >= total) sentado(D, seg, 2); else trota(D, d / .75 * Math.PI * 2); }); }
      // --- Recepción: uno tras el mostrador y un perro dando vueltas ---
      { const H = humano(4, int, true); H.g.position.set(5.6, F, -9.55); H.g.rotation.y = -.3; robots.push(seg => gesticula(H, seg, 2)); }
      perroPaseante(GRIS, int, [[-7.7, -4.9], [-1.7, -4.9], [-1.7, -2.0], [-7.7, -2.0]], .2, F, 1.5);
      // --- Jardín: paseantes por los caminos, perros al trote, acróbatas en el césped, sentados en los bancos ---
      [[1, 0, .05], [1, 2, .55], [-1, 4, .3], [-1, 3, .8]].forEach(([sg, t, d0]) => paseante(t, ext, [[sg * 1.5, 3.4], [sg * 1.5, 27], [sg * 2.9, 27], [sg * 2.9, 3.4]], d0, .03));
      [[1, 3, .1], [1, 1, .6], [-1, 0, .35], [-1, 2, .85]].forEach(([sg, t, d0]) => paseante(t, ext, [[sg * 9, 30.6], [sg * 48, 30.6], [sg * 48, 33.4], [sg * 9, 33.4]], d0, .03));
      { const anillo = Array.from({ length: 20 }, (_, i) => { const a = -i / 20 * Math.PI * 2; return [Math.sin(a) * 8.6, 32 + Math.cos(a) * 8.6]; }); paseante(0, ext, anillo, .15, .03); paseante(4, ext, anillo, .65, .03); perroPaseante(AMARILLO, ext, anillo, .19, .03); }
      [[1, AMARILLO, .1], [1, GRIS, .62], [-1, ROJO, .4], [-1, AMARILLO, .9]].forEach(([sg, col, d0]) => perroPaseante(col, ext, [[sg * 5, 11.7], [sg * 38, 11.7], [sg * 38, 13.6], [sg * 5, 13.6]], d0));
      [[9.5, 6.4, 3, 0], [20.5, 7.3, 1, .45], [-27.5, 7.2, 3, .2]].forEach(([x, z, t, f]) => { const H = humano(t, ext, false); H.g.position.set(x, .14, z); H.g.rotation.y = .2; mancha(H.g, 1.1, 1.1); robots.push(seg => voltereta(H, seg, f)); });
      [[13, 7.6, 0, 0], [16.5, 5.6, 3, 2], [-31, 6, 0, 4], [-24.5, 5.4, 4, 1]].forEach(([x, z, t, f]) => { const H = humano(t, ext, false); H.g.position.set(x, .14, z); H.y0 = (x > 0 ? -.3 : .3); mancha(H.g, 1.1, 1.1); robots.push(seg => baila(H, seg, f)); });
      { const D = perro(AMARILLO, ext, false); D.g.position.set(24.5, .14, 6.3); D.g.rotation.y = -.6; mancha(D.g, .7, 1.2); robots.push(seg => mortal(D, seg, .3)); }
      [[-1, 17, -.45, 1], [-1, 17, .45, 3], [1, 17, .1, 2], [1, 51, -.3, 0], [-1, 51, .35, 1]].forEach(([sg, z, dz, t], n) => {
        const H = humano(t, ext, true); H.g.position.set(sg * 6.74, .49, z + dz); H.g.rotation.y = -sg * Math.PI / 2; robots.push(seg => sienta(H, seg, n * 2.1 + 5));
      });
      { const D = perro(GRIS, ext, true); D.g.position.set(-5.9, 0, 18.9); D.g.rotation.y = Math.PI / 2 + .3; robots.push(seg => sentado(D, seg, 3)); }
      // Interacciones: dos G1 entrenando combate, un Atlas que adiestra al Spot de los mortales y dos parejas charlando
      [[30.6, 7.4, Math.PI / 2, 0], [32.0, 7.4, -Math.PI / 2, 1.6]].forEach(([x, z, a, f]) => { const H = humano(3, ext, false); H.g.position.set(x, .14, z); H.g.rotation.y = a - .4; mancha(H.g, 1.1, 1.1); robots.push(seg => boxea(H, seg, f)); });
      { const H = humano(1, ext, false); H.g.position.set(26.4, .14, 4.9); H.g.rotation.y = -.95; mancha(H.g, 1.1, 1.1); robots.push(seg => gesticula(H, seg, 4)); }
      [[9.6, 38.6, .95, 0, 0], [10.7, 39.4, .95 + Math.PI, 2, 3], [-11.6, 22.4, .9, 4, 1], [-10.5, 23.2, .9 + Math.PI, 1, 5]].forEach(([x, z, a, t, f]) => { const H = humano(t, ext, false); H.g.position.set(x, 0, z); H.g.rotation.y = a; mancha(H.g, 1.1, 1.1); robots.push(seg => gesticula(H, seg, f)); });
      // --- Drones: dos circuitos sobre los jardines, una pareja patrullando la cornisa y uno alto ---
      [[27, 32, 13, 17, 14.5, .32, 0, 2.4], [27, 32, 9, 12, 17, -.41, 2, 2], [-27, 32, 14, 16, 15.5, -.3, 1, 2.4], [-27, 32, 8, 11, 13.5, .45, 4, 2], [0, 118, 44, 20, 44, .16, 3, 3.2]].forEach(([cx, cz, a, b, h, w, f, e]) => {
        const D = dron(ext, e);
        robots.push(seg => { const an = w * seg + f, dx = Math.cos(an) * a * w, dz = -Math.sin(an) * b * w; vuela(D, seg, cx + Math.sin(an) * a, h + Math.sin(seg * .7 + f) * .5, cz + Math.cos(an) * b, Math.atan2(dx, dz), .14, -Math.sign(w) * .28); });
      });
      [[0, 2.2], [3.1, 2.2]].forEach(([f, e]) => { const D = dron(ext, e); robots.push(seg => { const u = seg * .12 + f, x = Math.sin(u) * 46, vx = Math.cos(u); vuela(D, seg, x, 15.5 + Math.sin(seg * .8 + f) * .4, -5 + Math.sin(u * 2) * 2.5, vx > 0 ? Math.PI / 2 : -Math.PI / 2, .12 * Math.abs(vx), 0); }); });
      robots.forEach(f => f(0));
    }

    // ----- El cuarto de la ventana -----
    const cuarto = new THREE.Group(); scene.add(cuarto);
    const Cq = lote(), Bc = Cq.B, Y = 7, zv = 58;
    Bc(m.pared, 2.3, 3.4, .3, -2.0, Y, zv); Bc(m.pared, 2.3, 3.4, .3, 2.0, Y, zv);
    Bc(m.pared, 1.7, .85, .3, 0, Y, zv); Bc(m.pared, 1.7, .35, .3, 0, Y + 3.05, zv);
    Bc(m.pared, .3, 3.4, 6.6, -3.15, Y, 61.15); Bc(m.pared, .3, 3.4, 6.6, 3.15, Y, 61.15); Bc(m.pared, 6.6, 3.4, .3, 0, Y, 64.3);
    Bc(m.tarima, 6.6, .2, 6.6, 0, Y - .2, 61.15); Bc(m.pared, 6.6, .2, 6.6, 0, Y + 3.4, 61.15);
    Bc(m.hoja, .09, 2.2, .34, -.895, Y + .85, zv); Bc(m.hoja, .09, 2.2, .34, .895, Y + .85, zv);
    Bc(m.hoja, 1.88, .09, .34, 0, Y + 3.05, zv); Bc(m.hoja, 2.0, .06, .5, 0, Y + .82, zv + .08);
    Bc(m.pared, 6.0, .12, .03, 0, Y, 58.17);
    Cq.vuelca(cuarto);
    const hojas = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * .85, Y + .85, zv + .05);
      const pieza = (w, h, d, x, y, rx = 0) => { const o = new THREE.Mesh(caja, m.hoja); o.scale.set(w, h, d); o.position.set(-s * x, y, 0); o.rotation.x = rx; o.castShadow = true; g.add(o); };
      pieza(.08, 2.2, .05, .04, 1.1); pieza(.08, 2.2, .05, .81, 1.1);
      pieza(.85, .1, .05, .425, .05); pieza(.85, .1, .05, .425, 2.15); pieza(.85, .08, .05, .425, 1.1);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 17; i++) pieza(.7, .012, .075, .425, .14 + k * 1.05 + i * .056, -.33);
      cuarto.add(g); return g;
    });
    const fulgor = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.1, 1.85), transparent: true, fog: false }));
    fulgor.position.set(0, Y + 1.95, zv - .3); cuarto.add(fulgor);
    const lv = new THREE.PointLight(0xdfeaff, 0, 12); lv.position.set(0, Y + 2, zv + .9); scene.add(lv);

    // ----- Posproducción -----
    const rt = new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(1920, 1080);
    comp.addPass(new RenderPass(scene, camera));
    // Oclusión ambiental: oscurece rincones, huecos de ventana y encuentros con el suelo
    const gtao = new GTAOPass(scene, camera, 1920, 1080);
    gtao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 10, distanceFallOff: 1, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 10 });
    // En la pasada de oclusión no entran las piezas finas ni los robots (la lista se hace una vez, no en cada fotograma)
    { const ov = gtao.overrideVisibility.bind(gtao); let finas = null;
      gtao.overrideVisibility = () => {
        ov(); if (!finas) { finas = []; scene.traverse(o => { if (o.userData.sinAO) finas.push(o); }); }
        for (const o of finas) o.visible = false;
      }; }
    comp.addPass(gtao); gtao.setSize(960, 540);   // la oclusión se calcula a media resolución: no se nota y es lo más caro del fotograma
    const bloom = new UnrealBloomPass(new THREE.Vector2(1920, 1080), .42, .55, 1.3); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    // Etalonaje: algo más de contraste y color, y un viñeteado suave (nada en el paso 0, donde la diapositiva va tal cual)
    const etal = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, k: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float k, t; varying vec2 vUv;
        float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb;
          vec2 e = (vUv - .5) * dot(vUv - .5, vUv - .5) * .006 * k;
          vec3 ab = vec3(texture2D(tDiffuse, vUv - e).r, x.g, texture2D(tDiffuse, vUv + e).b);
          float l = dot(ab, vec3(.2126,.7152,.0722)); vec3 y = mix(vec3(l), ab, .96);
          y = mix(y, y*y*(3.-2.*y), .22);
          y += (gr(vUv * vec2(1920.,1080.) + fract(t) * 91.7) - .5) * .028 * (1. - l * .6);
          y *= mix(vec3(1.02,1.,.97), vec3(.97,1.,1.03), 1.-l);
          vec2 d = vUv - .5; y *= mix(.78, 1., smoothstep(.85, .3, length(d * vec2(1., .82))));
          gl_FragColor = vec4(mix(x, y, k), c.a); }`,
    });
    comp.addPass(etal);

    // ----- Recorrido de la cámara -----
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const curva = k => new THREE.CatmullRomCurve3(k, false, 'centripetal');
    const zP = -42.61 + 1.603125 / Math.tan(25 * Math.PI / 180);   // a esta distancia la pantalla llena el cuadro
    // Arranque: se despega de la pantalla, se acerca al robot ponente hasta un plano medio, lo rodea por delante sin prisa
    // y retrocede sobre las butacas hasta el pasillo
    const Ak = [[V(0, 3.0, zP), V(0, 3.0, -42.61)], [V(-1.2, 2.75, -38.4), V(-1.6, 2.7, -42)], [V(-2.3, 2.55, -37.9), V(-3.15, 2.4, -39.95)], [V(-2.1, 2.6, -36.1), V(-3.0, 2.35, -40)],
      [V(-.6, 2.9, -32.5), V(-1.5, 2.3, -40.5)], [V(.3, 3.3, -26), V(0, 2.4, -37)], [V(0, 2.3, -17.5), V(0, 3.4, -42.61)]];
    // Y sin parar: sale de espaldas por la puerta, pasea por el jardín a poca altura (acróbatas, sparring), sube rodeando la fuente,
    // baja por el otro lado, enfila el paseo central y vuelve a entrar hasta la pantalla, que ahora tiene la frase de Clarke
    const Bk = [[V(0, 2.3, -17.5), V(0, 3.4, -42.61)], [V(0, 2.05, -9), V(0, 3, -42.6)], [V(0, 2.0, -1.5), V(0, 3, -42.6)], [V(0, 2.2, 8), V(0, 3.2, -24)],
      [V(.3, 2.5, 15), V(1, 2.6, 0)], [V(7.5, 2.9, 19), V(11, 1.2, 7)], [V(15.5, 2.2, 12.6), V(14.5, 1.1, 6.6)], [V(24.5, 2.0, 11.4), V(20.5, 1.1, 5.7)],
      [V(33, 2.8, 17.5), V(25, 1.2, 17)], [V(33, 4.6, 27), V(18, 1.2, 33)], [V(29, 8, 41), V(5, 1.5, 34)], [V(18, 12, 51), V(0, 2.5, 30)], [V(0, 14.5, 56), V(0, 3, 22)],
      [V(-17, 13.5, 45.5), V(-4, 2, 24)], [V(-27, 8.5, 32), V(-11, 1.2, 22.6)], [V(-15.5, 4.8, 23), V(-5, 1.6, 12)], [V(-8, 3.8, 16), V(0, 2.6, 0)], [V(0, 3.1, 9.5), V(0, 2.8, -14)],
      [V(0, 2.1, 1.5), V(0, 3, -42.6)], [V(0, 2.05, -8), V(0, 3, -42.61)], [V(0, 2.45, -18), V(0, 3, -42.61)], [V(0, 2.9, -30), V(0, 3, -42.61)], [V(0, 3.0, zP), V(0, 3.0, -42.61)]];
    const K = Ak.concat(Bk.slice(1)), NK = K.length - 1, CAMBIO = (Ak.length + 6) / NK;   // desde aquí (la cámara mira al césped) la pantalla ya tiene a Clarke
    const cB = curva(K.map(k => k[0])), tB = curva(K.map(k => k[1]));
    const pos = V(0, 0, 0), mira = V(0, 0, 0), pa = V(0, 0, 0), PESO = [1, 3, 5, 6, 5, 3, 1];
    const EXT = .98, INT = 1.1;
    cuarto.visible = false;
    // Ritmo: muy despacio junto al ponente, despacio dentro, más ligero en el jardín y algo más aún en el vuelo. Tabla tiempo → punto de la curva
    const NT = 1800, tiempo = new Float32Array(NT + 1);
    { const a = V(0, 0, 0), b = V(0, 0, 0); cB.getPoint(0, a);
      for (let i = 1; i <= NT; i++) { cB.getPoint(i / NT, b); const v = mix(mix(3.3, 5.2, ss((b.z + 2) / 12)) + 3 * ss((b.y - 4) / 7), .95, 1 - ss((i / NT * NK - 3) / 4.5)); tiempo[i] = tiempo[i - 1] + a.distanceTo(b) / v; a.copy(b); } }
    const dur = tiempo[NT] / .95;
    const enB = u => { const x = u * tiempo[NT]; let a = 0, b = NT; while (b - a > 1) { const c = (a + b) >> 1; if (tiempo[c] > x) b = c; else a = c; } return (a + (x - tiempo[a]) / Math.max(1e-6, tiempo[b] - tiempo[a])) / NT; };
    function coloca(p, t) {
      const seg = t / 1000;
      cieloMat.uniforms.t.value = seg * .004; viento.value = seg; if (fondo) fondo.rotation.y = giro + seg * .0005;
      // Velocidad casi constante: solo arranca y frena suave
      const trap = (u, a) => u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) * (1 - u) / (2 * a * (1 - a)) : (u - a / 2) / (1 - a);
      // La cámara no pasa por los puntos de la curva: va por su media en una ventana de tiempo (±1,6 s la posición, ±3,2 s la
      // mirada), que redondea cualquier quiebro. La ventana se cierra en los extremos para clavar la pantalla
      const TT = tiempo[NT], tt = trap(Math.min(1, Math.max(0, p)), .05) * TT, sB = enB(tt / TT), W = ss(tt / 5) * ss((TT - tt) / 5);
      pos.set(0, 0, 0); mira.set(0, 0, 0);
      for (let j = -3; j <= 3; j++) { const k = PESO[j + 3] / 24;
        cB.getPoint(enB(Math.min(1, Math.max(0, (tt + j * W * 1.6 / 3) / TT))), pa); pos.addScaledVector(pa, k);
        tB.getPoint(enB(Math.min(1, Math.max(0, (tt + j * W * 3.2 / 3) / TT))), pa); mira.addScaledVector(pa, k); }
      { const tx = sB > CAMBIO ? tClarke : tIA; if (mPant.map !== tx) mPant.map = mPant.emissiveMap = tx; }
      ovacion = ss((sB * NK - (Ak.length + 16.6)) / 1.1); viaje = Math.max(0, p) * dur; mueve(seg); robots.forEach(f => f(seg));
      const fx = ss(p * dur / 8) * ss((1 - p) * dur / 1.35);   // el acabado de cine se retira al llegar a la pantalla, igual que al salir de ella
      const vivo = ss(p * dur / 4) * ss((1 - p) * dur / 1.35);
      pos.x += Math.sin(t * .00037) * .05 * vivo; pos.y += Math.sin(t * .00029) * .03 * vivo;
      camera.position.copy(pos); camera.lookAt(mira);
      { const n = mix(.15, 2.5, ss((pos.y - 9) / 14)); if (Math.abs(n - camera.near) > 1e-4) { camera.near = n; camera.updateProjectionMatrix(); } }
      const ki = ss((1 - pos.z) / 4) * (1 - ss((pos.y - 9) / 3)) * (Math.abs(pos.x) < 12 ? 1 : 0);
      renderer.toneMappingExposure = mix(EXT, INT, ki);
      hemi.intensity = mix(A ? .3 : .72, .3, ki);
      bloom.strength = mix(.42, .3, ki) * fx;
      etal.uniforms.k.value = fx; etal.uniforms.t.value = seg * 7.31;
      gtao.enabled = fx > .002; gtao.blendIntensity = fx;
      gtao.gtaoMaterial.uniforms.radius.value = mix(mix(1.4, 4.5, ss((pos.y - 6) / 50)), .9, ki);
    }
    // Las sombras no cambian (lo que se mueve no las proyecta): se calculan una sola vez
    sol.shadow.autoUpdate = false; sol.shadow.needsUpdate = true; lp1.shadow.autoUpdate = false; lp1.shadow.needsUpdate = true;
    renderer.compile(scene, camera);
    return { coloca, pinta: () => comp.render(), THREE, camera, scene, renderer, dur };
  }

  Deck.register({
    id: 'polo', steps: 2, title: 'IA agéntica (y salimos del Polo Digital)', kicker: 'Lo siguiente',
    html: `<div class="pd"><canvas class="pd-gl" width="1920" height="1080"></canvas></div>`,
    setup(root) {
      const ctx = { p: 0, meta: 0, esc: null, vivo: false };
      window.__polo = ctx;
      const caja = root.querySelector('.pd'), gl = root.querySelector('.pd-gl');
      let antes = 0;
      const cuadro = now => {
        if (!ctx.esc || !root.classList.contains('active')) { ctx.vivo = false; return; }
        const dt = Math.min(.05, (now - antes) / 1000); antes = now;
        // Un solo clic: el viaje entero dura lo que diga su tabla de ritmo. Hacia atrás se vuelve con un corte
        if (ctx.p < ctx.meta) ctx.p = Math.min(ctx.meta, ctx.p + dt / ctx.esc.dur); else ctx.p = ctx.meta;
        ctx.esc.coloca(ctx.p, now); ctx.esc.pinta();
        // Con la pantalla llenando el cuadro (al principio y al final) no se mueve nada: no hace falta seguir pintando
        if (ctx.p === ctx.meta) { ctx.vivo = false; return; }
        requestAnimationFrame(cuadro);
      };
      ctx.anda = () => { if (!ctx.vivo && ctx.esc) { ctx.vivo = true; antes = performance.now(); requestAnimationFrame(cuadro); } };
      const fuentes = document.fonts ? Promise.all(['700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '700 40px Lexend', '500 20px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();
      // Mientras three.js no esté (o si no hay conexión), la diapositiva se ve plana: el mismo lienzo que luego es la pantalla
      fuentes.then(() => { const c = diapositiva(); c.className = 'pd-plana'; caja.prepend(c); });
      Promise.all([libs(), fuentes]).then(async ([L]) => {
        const fuente = await new L[1].FontLoader().loadAsync(CDN + 'examples/fonts/helvetiker_bold.typeface.json');
        const foto = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'assets/clarke-1965.jpg'; });
        ctx.esc = construir(L, gl, fuente, await fotos(L), foto);
        ctx.esc.coloca(ctx.p, 0); ctx.esc.pinta();
        gl.classList.add('lista');
        if (root.classList.contains('active')) ctx.anda();
      }).catch(e => console.error('[polo] three.js no se ha cargado; la diapositiva se queda plana', e));
      return ctx;
    },
    go(ctx, step, { instant }) {
      ctx.meta = step >= 1 ? 1 : 0;
      if (instant || step < 0) ctx.p = ctx.meta;
      if (ctx.esc && instant) { ctx.esc.coloca(ctx.p, 0); ctx.esc.pinta(); }
      ctx.anda();
    },
  });
})();
