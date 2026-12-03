// 03b · Por qué un token vale lo que vale: la red neuronal vive en una GPU, las GPUs en servidores, los servidores en
// racks y los racks en centros de datos conectados a la red eléctrica. La cámara se aleja en cada clic (cada escena
// encoge hasta ser una pieza de la siguiente) y al final aparece el reparto del coste anual de un centro de datos.
// El dibujo es ILUSTRATIVO (isométrico, sin escala real). Los colores coinciden con los del gráfico:
// servidores (violeta), edificio (azul), redes (turquesa) y energía (ámbar). Datos del gráfico: Epoch AI (14-cost.js).
(() => {
  const { clamp } = SVG;
  const E = Anim.ease;
  const COLORS = ['c2', 'c5', 'c3', 'c4', 'c1'];

  // ---------- Isométrico ----------
  const iso = (x, y, z = 0) => [(x - y) * .866, (x + y) * .5 - z];
  const pt = (x, y, z) => iso(x, y, z).map(v => v.toFixed(1)).join(',');
  const poly = (pts, cls, extra = '') => `<path class="${cls}" d="M${pts.map(p => pt(...p)).join('L')}Z"${extra}/>`;
  // Caja: cara de arriba, cara izquierda (la que mira al frente, y+) y cara derecha (x+)
  const box = (x, y, z, w, d, h, c, cls = '') => `<g class="ib ${cls}" style="--c:var(--${c})">`
    + poly([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]], 'r')
    + poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]], 'l')
    + poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], 't') + '</g>';
  const line = (a, b, cls, extra = '') => `<path class="${cls}" d="M${pt(...a)}L${pt(...b)}"${extra}/>`;

  // ---------- 0 · La red neuronal: es la MISMA de la diapositiva anterior (03-network.js). Al entrar se copia su dibujo
  // tal como quedó; la red se va al centro, el resto se desvanece, y después se posa sobre el chip.
  // Su SVG (viewBox 1640×670) queda en el escenario desplazado (140, 220) y a escala 1; la red está centrada en (800, 392).
  const SRC = '[data-slide="network"] svg.net', OFF = [140, 220], NET_C = [800, 392];
  const F = 27 / 165;   // de las unidades de aquel dibujo a las del chip (las capas, a 27 de distancia)

  // Icono de red neuronal, en pequeño: es lo que queda grabado en el chip cuando el dibujo grande se funde con él
  const IC = [2, 3, 2], icx = l => (l - 1) * 30, icy = (n, i) => (i - (n - 1) / 2) * 24;
  let icon = '';
  IC.forEach((n, l) => { if (l < 2) for (let i = 0; i < n; i++) for (let j = 0; j < IC[l + 1]; j++) icon += `<line x1="${icx(l)}" y1="${icy(n, i)}" x2="${icx(l + 1)}" y2="${icy(IC[l + 1], j)}"/>`; });
  IC.forEach((n, l) => { for (let i = 0; i < n; i++) icon += `<circle cx="${icx(l)}" cy="${icy(n, i)}" r="6.5"/>`; });

  // ---------- 1 · Una GPU ----------
  const GW = 520, GD = 300;   // huella de la tarjeta
  let gpu = box(-GW / 2, -GD / 2, 0, GW, GD, 14, 'c2', 'pcb');
  // pistas del circuito, del chip hacia los bordes (por ellas corren pulsos)
  [[-70, -40, -250], [-70, 0, -250], [-70, 40, -250], [70, -40, 250], [70, 0, 250], [70, 40, 250]].forEach(([x0, y, x1], i) => { gpu += line([x0, y, 14.5], [x1, y, 14.5], 'i-trace', ` pathLength="1" style="--d:${i * 260}ms"`); });
  [[-40, -70, -140], [0, -70, -140], [40, -70, -140], [-40, 70, 140], [0, 70, 140], [40, 70, 140]].forEach(([x, y0, y1], i) => { gpu += line([x, y0, 14.5], [x, y1, 14.5], 'i-trace', ` pathLength="1" style="--d:${i * 260 + 130}ms"`); });
  for (let i = 0; i < 3; i++) gpu += box(-66 + i * 50, -138, 14, 34, 30, 9, 'c1', 'dim');             // memoria (detrás)
  for (let i = 0; i < 7; i++) gpu += box(-246 + i * 17, -128, 14, 7, 256, 46, 'c5', 'fin');            // disipador izquierdo
  gpu += box(-92, -92, 14, 184, 184, 9, 'c2', 'dim');                                                  // sustrato
  gpu += box(-72, -72, 23, 144, 144, 17, 'c1', 'chip');                                                // el chip
  for (let i = 0; i < 7; i++) gpu += box(134 + i * 17, -128, 14, 7, 256, 46, 'c5', 'fin');             // disipador derecho
  for (let i = 0; i < 3; i++) gpu += box(-66 + i * 50, 108, 14, 34, 30, 9, 'c1', 'dim');               // memoria (delante)
  for (let i = 0; i < 16; i++) gpu += box(-190 + i * 16, GD / 2, 2, 9, 12, 5, 'c3', 'pin');            // contactos
  const CHIP_Z = 40.5;

  // ---------- 2 · Un servidor con varias GPUs ----------
  const SW = 880, SD = 300, MW = 190, MD = 110;   // chasis y módulo (una GPU en pequeño)
  const mod = (i, j) => [-420 + i * 212, -135 + j * 140];
  let srv = box(-SW / 2, -SD / 2, 0, SW, SD, 26, 'c5', 'case');
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const [x, y] = mod(i, j);
    srv += box(x, y, 26, MW, MD, 9, 'c2', 'pcb') + box(x + 6, y + 8, 35, 40, MD - 16, 16, 'c5', 'fin') + box(x + MW - 46, y + 8, 35, 40, MD - 16, 16, 'c5', 'fin')
      + box(x + 68, y + 28, 35, 54, 54, 12, 'c1', 'chip');
  }
  const HERO1 = [mod(1, 1)[0] + MW / 2, mod(1, 1)[1] + MD / 2, 26];

  // ---------- 3 · Un rack ----------
  const RW = 320, RD = 130, RH = 590, TRAYS = 12, TZ = 24, TSTEP = 46;
  let rack = box(-RW / 2, -RD / 2, 0, RW, RD, RH, 'c5', 'frame');
  for (let k = 0; k < TRAYS; k++) {
    const z = TZ + k * TSTEP;
    rack += box(-RW / 2 + 10, -RD / 2 + 8, z, RW - 20, RD - 8, 32, 'c1', 'tray');
    for (let i = 0; i < 6; i++) { const [cx, cy] = iso(-RW / 2 + 34 + i * 18, RD / 2, z + 16); rack += `<circle class="i-led" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.6" style="--d:${((k * 5 + i * 3) % 11) * 170}ms;--n:var(--${i < 2 ? 'c2' : 'c1'})"/>`; }
  }
  const HERO2 = [0, 0, TZ + 7 * TSTEP];

  // ---------- 4 · Un centro de datos, con sus torres eléctricas ----------
  const FW = 1040, FD = 720, WALL = 150, KW = 36, KD = 16, KH = 66;
  let dc = box(-FW / 2, -FD / 2, -10, FW, FD, 10, 'c5', 'floor');
  // paredes del fondo (el edificio, abierto por delante para ver dentro)
  dc += `<g class="ib wall" style="--c:var(--c5)">` + poly([[-FW / 2, -FD / 2, 0], [FW / 2, -FD / 2, 0], [FW / 2, -FD / 2, WALL], [-FW / 2, -FD / 2, WALL]], 'l')
    + poly([[-FW / 2, -FD / 2, 0], [-FW / 2, FD / 2, 0], [-FW / 2, FD / 2, WALL], [-FW / 2, -FD / 2, WALL]], 'r') + '</g>';
  // red: un troncal por el pasillo central y un ramal por fila
  const ROWS_Y = [-290, -180, -70, 40, 150, 260], COLS_X = [-470, 60];
  dc += line([0, -330, .5], [0, 330, .5], 'i-netw');
  ROWS_Y.forEach(y => { dc += line([-470, y + KD + 14, .5], [470, y + KD + 14, .5], 'i-netw'); });
  const racks = [];
  ROWS_Y.forEach(y => COLS_X.forEach(x0 => { for (let i = 0; i < 10; i++) racks.push([x0 + i * 41, y]); }));
  racks.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  const HR = [60 + 3 * 41, 150];   // el rack del que venimos
  racks.forEach(([x, y]) => { dc += box(x, y, 0, KW, KD, KH, 'c1', 'mini' + (x === HR[0] && y === HR[1] ? ' hero' : '')); });
  const HERO3 = [HR[0] + KW / 2, HR[1] + KD / 2, 0];
  // torres de alta tensión, en fila hacia el fondo, y una subestación junto al edificio
  const pylon = (x, y, h) => {
    const b = 17, t = 4, L = (a, c) => line(a, c, 'i-pyl');
    let s = '';
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { s += L([x + sx * b, y + sy * b, 0], [x + sx * t, y + sy * t, h]); });
    for (let k = 0; k < 5; k++) { const f0 = k / 5, f1 = (k + 1) / 5, w0 = b + (t - b) * f0, w1 = b + (t - b) * f1;
      s += L([x - w0, y + w0, h * f0], [x + w1, y + w1, h * f1]) + L([x + w0, y + w0, h * f0], [x - w1, y + w1, h * f1])
        + L([x + w0, y - w0, h * f0], [x + w1, y + w1, h * f1]) + L([x + w0, y + w0, h * f0], [x + w1, y - w1, h * f1]); }
    [.68, .88].forEach(f => { s += L([x - 34, y, h * f], [x + 34, y, h * f]); });
    return s;
  };
  const PX = -690, PYS = [-420, -130, 160], PH = 190;
  let grid = '';
  PYS.forEach(y => { grid += pylon(PX, y, PH); });
  const cables = [];
  [[-34, .68], [34, .68], [-34, .88], [34, .88]].forEach(([dx, f]) => {
    for (let k = 0; k < PYS.length - 1; k++) {
      const a = iso(PX + dx, PYS[k], PH * f), b = iso(PX + dx, PYS[k + 1], PH * f), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26];
      cables.push(`M${a.map(v => v.toFixed(1))}Q${m.map(v => v.toFixed(1))} ${b.map(v => v.toFixed(1))}`);
    }
  });
  // de la última torre a la subestación, y de ahí al edificio
  { const a = iso(PX + 34, PYS[2], PH * .68), b = iso(-600, 250, 46), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 20];
    cables.push(`M${a.map(v => v.toFixed(1))}Q${m.map(v => v.toFixed(1))} ${b.map(v => v.toFixed(1))}`);
    cables.push(`M${pt(-580, 250, 20)}L${pt(-FW / 2, 250, 20)}`); }
  cables.forEach((d, i) => { grid += `<path class="i-cable" d="${d}"/><path class="i-flow" d="${d}" pathLength="1" style="--d:${(i % 4) * 300}ms"/>`; });
  grid += box(-640, 215, 0, 60, 70, 46, 'c3', 'sub');

  // ---------- Cámara: escala y centro de cada escena, y la pieza de la siguiente en la que se convierte ----------
  const K = [5.4, 1.25, .95, .86, .62];                                            // escala en pantalla de cada escena
  const CEN = [[960, 560], [960, 585], [960, 565], [960, 565 + .86 * RH / 2], [1010, 640]];
  const UNIT = [null, MW / GW, (RW - 20) / SW, KW / RW];                           // k → tamaño de la escena k dentro de la k+1
  const HERO = [null, HERO1, HERO2, HERO3];
  const LABELS = ['El modelo es una red neuronal', 'que se ejecuta en una GPU', 'Varias GPUs en cada servidor', 'Servidores apilados en un rack', 'Miles de racks en un centro de datos, conectado a la red eléctrica'];

  // ---------- 5 · El gráfico: coste anual de un centro de datos de IA de 1 GW (Epoch AI, mayo 2026), en M$ ----------
  const DATA = [
    { name: 'Servidores', usd: 5021, c: 'c1' },
    { name: 'Edificio', usd: 1387, c: 'c5' },
    { name: 'Redes', usd: 1167, c: 'c2' },
    { name: 'Energía', usd: 594, c: 'c3' },
    { name: 'Otros', usd: 342, c: 'c4' },
  ];
  const TOTAL = DATA.reduce((a, d) => a + d.usd, 0);
  { let acc = 0; DATA.forEach(d => { d.v = Math.round(d.usd / TOTAL * 100); d.a0 = acc / TOTAL; acc += d.usd; d.a1 = acc / TOTAL; }); }
  const PCX = 1420, PCY = 420, R1 = 235, R0 = 158, PAD = .01, TAU = Math.PI * 2, START = -Math.PI / 2;
  const pol = (r, a) => [PCX + r * Math.cos(a), PCY + r * Math.sin(a)];
  const arc = (r0, r1, a0, a1) => {
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = pol(r1, a0), [x1, y1] = pol(r1, a1), [x2, y2] = pol(r0, a1), [x3, y3] = pol(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  };
  const PIE = 5, LOCAL = 6, SWEEP_MS = 2000;

  // ---------- 6 · En local: una tarjeta gráfica de consumo, con sus ventiladores ----------
  // Datos de la GeForce RTX 5090 (página oficial de Nvidia y precio de salida, consultados el 3-12-2026):
  // 1.999 $, 32 GB de memoria y 575 W de consumo máximo. El coste al año es una ESTIMACIÓN PROPIA con estos supuestos:
  const CARD = { usd: 1999, watts: 575, gb: 32, years: 5, hours: 4, kwh: .25 };
  const HW = CARD.usd / CARD.years, EL = CARD.watts / 1000 * CARD.hours * 365 * CARD.kwh;   // $ al año: tarjeta y luz
  const CL = 560, CW = 230;
  let card = box(-CL / 2 + 6, -CW / 2 + 10, 0, CL - 12, CW - 20, 8, 'c2', 'pcb');
  for (let i = 0; i < 20; i++) card += box(-150 + i * 13, CW / 2 - 14, -13, 8, 4, 13, 'c3', 'pin');      // contactos de la ranura
  card += box(-CL / 2 + 10, -CW / 2 + 6, 8, CL - 20, CW - 12, 30, 'c5', 'fin');                          // disipador
  for (let i = 0; i < 44; i++) card += line([-CL / 2 + 16 + i * 12, CW / 2 - 6, 10], [-CL / 2 + 16 + i * 12, CW / 2 - 6, 36], 'i-finl');
  card += box(-CL / 2, -CW / 2, 38, CL, CW, 26, 'c2', 'shroud');                                          // carcasa
  // ventiladores: dibujados planos y volcados sobre la cara de arriba
  const blades = Array.from({ length: 9 }, (_, k) => `<path d="M20,-4 Q52,-34 82,-12 L84,8 Q54,-8 21,7 Z" transform="rotate(${k * 40})"/>`).join('');
  card += `<g transform="matrix(.866,.5,-.866,.5,0,-64.6)">` + [-182, 0, 182].map((x, i) =>
    `<g transform="translate(${x},0)"><circle class="i-fanring" r="94"/><g class="i-fan" style="--d:${-i * 370}ms">${blades}</g><circle class="i-fanhub" r="19"/></g>`).join('') + '</g>';
  card += line([-CL / 2 + 14, CW / 2, 52], [CL / 2 - 14, CW / 2, 52], 'i-ledline');                       // tira de luz
  card += box(CL / 2, -CW / 2 - 8, -34, 7, CW + 16, 112, 'c5', 'dim');                                   // chapa trasera
  card += box(40, -CW / 2 - 2, 44, 70, 16, 14, 'c3', 'dim');                                              // conector de corriente
  // …y un portátil, con texto generándose en la pantalla. Los dos están A ESCALA: la tarjeta mide 304 mm de largo
  // (CL = 560 unidades → MM unidades por milímetro) y el portátil es uno de 16 pulgadas (unos 357 × 250 mm).
  const MM = CL / 304;
  const LW = 357 * MM, LD = 250 * MM, LB = 11 * MM, LT = 5 * MM, LH = 244 * MM, LEAN = 110;
  const lid = (u, v, t = 0) => [u, -LD / 2 - LEAN * v - t, LB + LH * v];   // punto de la tapa: u a lo ancho, v de abajo (0) arriba (1), t hacia atrás
  const rect = (x0, y0, x1, y1, z, cls, extra) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], cls, extra);
  const lrect = (u0, v0, u1, v1, cls, extra) => poly([lid(u0, v0), lid(u1, v0), lid(u1, v1), lid(u0, v1)], cls, extra);
  let lap = poly([[-LW / 2 - 40, -LD / 2 - 40, 0], [LW / 2 + 40, -LD / 2 - 40, 0], [LW / 2 + 40, LD / 2 + 40, 0], [-LW / 2 - 40, LD / 2 + 40, 0]], 'i-shadow', ' style="--c:var(--c5)"');
  lap += box(-LW / 2, -LD / 2, 0, LW, LD, LB, 'c5', 'case');
  // teclado: cinco filas en su hueco, con la barra espaciadora, y el panel táctil debajo
  const KX = -LW / 2 + 46, KY = -LD / 2 + 44, KP = (LW - 92) / 14, KZ = LB + .5;
  lap += rect(KX - 8, KY - 8, KX + KP * 14 + 2, KY + KP * 5 + 2, KZ, 'i-well');
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) {
    if (r === 4 && k > 3 && k < 9) { if (k === 4) lap += rect(KX + k * KP, KY + r * KP, KX + 9 * KP - 6, KY + r * KP + KP - 6, KZ, 'i-key'); continue; }
    lap += rect(KX + k * KP, KY + r * KP, KX + k * KP + KP - 6, KY + r * KP + KP - 6, KZ, 'i-key');
  }
  lap += rect(-105, KY + KP * 5 + 22, 105, LD / 2 - 22, KZ, 'i-pad');
  // tapa: canto de arriba y del lado, bisagra, marco y pantalla
  lap += poly([lid(LW / 2, 0), lid(LW / 2, 1), lid(LW / 2, 1, LT), lid(LW / 2, 0, LT)], 'i-lid edge')
    + poly([lid(-LW / 2, 1), lid(LW / 2, 1), lid(LW / 2, 1, LT), lid(-LW / 2, 1, LT)], 'i-lid edge')
    + lrect(-LW / 2, 0, LW / 2, 1, 'i-lid') + lrect(-LW / 2 + 12, .07, LW / 2 - 12, .965, 'i-screen')
    + line(lid(-LW / 2 + 60, .012), lid(LW / 2 - 60, .012), 'i-hinge');
  // en pantalla: la petición (a la derecha) y la respuesta, token a token
  lap += lrect(40, .80, LW / 2 - 50, .89, 'i-bubble');
  [[90, 130, 70, 150], [120, 60, 150, 90], [150, 90, 130], [70, 190, 60, 120], [160, 100, 90, 60], [110, 140]].forEach((row, r) => {
    let u = -LW / 2 + 54;
    row.forEach((w, k) => { lap += line(lid(u, .70 - r * .1), lid(u + w, .70 - r * .1), 'i-txt', ` style="--n:var(--${COLORS[(r * 2 + k) % 5]});--d:${(r * 4 + k) * 240}ms"`); u += w + 22; });
  });
  card = poly([[-CL / 2 - 40, -CW / 2 - 40, -34], [CL / 2 + 40, -CW / 2 - 40, -34], [CL / 2 + 40, CW / 2 + 40, -34], [-CL / 2 - 40, CW / 2 + 40, -34]], 'i-shadow', ' style="--c:var(--c2)"') + card;
  const LS = .6;   // la misma escala para los dos
  const LOC = [HW, 0, 0, EL, 0].map(v => v / (HW + EL));   // el mismo gráfico, con el reparto en local (mismos colores)
  const usd0 = v => Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }) + ' $';

  Deck.register({
    id: 'infra',
    steps: LOCAL + 1,
    html: `
      ${Tpl.head({ n: '03', kicker: 'Por qué un token vale lo que vale', title: 'Detrás de cada token hay un centro de datos' })}
      <svg class="infra" viewBox="0 0 1920 1080">
        <g class="if-world">
          <g class="if-st" data-k="4">${grid}${dc}</g>
          <g class="if-st" data-k="3">${rack}</g>
          <g class="if-st" data-k="2">${srv}</g>
          <g class="if-st" data-k="1">${gpu}</g>
          <g class="if-rest chart net" transform="translate(${OFF})"></g>
          <path class="if-ext r"/><path class="if-ext l"/>
          <g class="if-net chart net"><rect class="if-frame" x="-60" y="-60" width="120" height="120" pathLength="1"/><g class="if-icon">${icon}</g><g transform="scale(${F}) translate(${-NET_C[0]},${-NET_C[1]})"></g></g>
        </g>
        <g class="if-pie">
          <circle class="if-ring" cx="${PCX}" cy="${PCY}" r="${(R0 + R1) / 2}" style="stroke-width:${R1 - R0}px"/>
          ${DATA.map(d => `<path class="if-seg" style="fill:var(--${d.c})"/>`).join('')}
          <text class="if-total a" x="${PCX}" y="${PCY + 8}">8.500 M$</text>
          <text class="if-total-l" x="${PCX}" y="${PCY + 46}">al año</text>
        </g>
        <g class="if-local">
          <g transform="translate(100,177) scale(${LS})"><g transform="translate(-470,-470)">${card}</g>${lap}</g>
        </g>
      </svg>
      ${LABELS.map((t, i) => `<p class="if-cap frag" data-in="${i}" data-out="${i + 1}" style="--d:${i ? 900 : 1900}ms">${t}</p>`).join('')}
      <div class="if-legend">
        <p class="if-legend-t frag" data-in="${PIE}" data-out="${LOCAL}" style="--d:300ms">Coste anual de un centro de datos de IA de 1 GW</p>
        ${DATA.map(d => `<div class="frag" data-in="${PIE}" data-out="${LOCAL}" style="--c:var(--${d.c});--d:${Math.round(500 + d.a0 * SWEEP_MS * .8)}ms"><i></i><b>${d.name}</b><span>${d.v} %</span></div>`).join('')}
      </div>
      <div class="if-side frag" data-in="${LOCAL}" style="left:150px;--c:var(--c1);--d:700ms"><i></i><b>IA en la <em>nube</em></b></div>
      <div class="if-side frag" data-in="${LOCAL}" style="left:1060px;--c:var(--c2);--d:1100ms"><i></i><b>IA en <em>local</em></b></div>
      ${Tpl.foot('Coste: Epoch AI, «AI datacenter cost breakdown» (2026)', PIE)}`,

    setup(root) {
      const world = root.querySelector('.if-world'), netG = root.querySelector('.if-net');
      const stage = {}; root.querySelectorAll('.if-st').forEach(g => { stage[g.dataset.k] = g; });
      const localG = root.querySelector('.if-local'), segs = [...root.querySelectorAll('.if-seg')], ring = root.querySelector('.if-ring'), pieG = root.querySelector('.if-pie');
      const restG = root.querySelector('.if-rest'), netIn = netG.lastElementChild, iconG = root.querySelector('.if-icon'), frame = root.querySelector('.if-frame'), ext = [...root.querySelectorAll('.if-ext')], chipPart = stage[1].querySelector('.chip'), parts = [...stage[1].children];
      const st = { c: 1, z: 0, pie: 0, sweep: 0, loc: 0 };
      // Copia el diagrama de la diapositiva anterior en su estado actual y separa la red del resto
      function grab() {
        const src = document.querySelector(SRC);
        if (!src) return;
        const copy = src.cloneNode(true);
        copy.querySelectorAll('.frag').forEach(n => n.classList.remove('frag', 'on'));
        restG.style.cssText = netG.style.cssText = src.style.cssText;
        const net = [], rest = [];
        [...copy.children].forEach((g, i) => {
          if (i) { g.classList.remove('frag', 'on'); rest.push(g); return; }
          [...g.children].forEach(n => ((n.matches('.net-node, .net-model') || (n.tagName === 'g' && n.querySelector('.net-link'))) ? net : rest).push(n));
        });
        restG.replaceChildren(...rest); netIn.replaceChildren(...net);
      }
      grab();
      const mix = (a, b, t) => a + (b - a) * t;
      // Posición y escala de cada escena para un punto z del recorrido (0 = red … 4 = centro de datos)
      function cam(z) {
        const out = {};
        const k = Math.min(3, Math.max(1, Math.floor(z))), t = z <= 1 ? 0 : E.inOutCubic(clamp(z - k));
        if (z <= 1) { out[1] = { s: K[1], p: CEN[1], o: z > 0 ? 1 : 0 }; return out; }
        // la escena k encoge hasta ser una pieza de la k+1; las dos se mueven juntas, como un solo plano que se aleja
        const h = iso(...HERO[k]), target = [CEN[k + 1][0] + K[k + 1] * h[0], CEN[k + 1][1] + K[k + 1] * h[1]];
        const sk = K[k] * Math.pow(K[k + 1] * UNIT[k] / K[k], t), sn = sk / UNIT[k];
        const pk = [mix(CEN[k][0], target[0], t), mix(CEN[k][1], target[1], t)];
        out[k] = { s: sk, p: pk, o: 1 - clamp((t - .5) / .35) };
        out[k + 1] = { s: sn, p: [pk[0] - sn * h[0], pk[1] - sn * h[1]], o: clamp((t - .12) / .45) };
        return out;
      }
      function draw() {
        const z = clamp(st.z, 0, 4), c = cam(z);
        for (const k in stage) {
          const v = c[k], g = stage[k];
          g.style.display = v && v.o > 0 ? '' : 'none';
          if (!v) continue;
          g.style.opacity = v.o;
          g.setAttribute('transform', `translate(${v.p[0].toFixed(2)},${v.p[1].toFixed(2)}) scale(${v.s.toFixed(4)})`);
        }
        // La GPU espera a que el chip esté casi en su sitio y entonces se monta pieza a pieza, de abajo arriba
        parts.forEach((n, i) => {
          const o = z >= 1 ? 1 : E.outCubic(clamp(((z - .55) / .45 - i / parts.length * .7) / .3));
          n.style.opacity = n === chipPart ? (z >= 1 ? 1 : 0) : o;   // (el chip lo pone el cuadrado de la red al girar)
          n.setAttribute('transform', o < 1 ? `translate(0,${((o - 1) * 26).toFixed(1)})` : '');
        });
        // La red: sale de donde estaba en el diagrama, va al centro (y el resto del diagrama se desvanece);
        // después se inclina y se posa sobre el chip, y viaja con la GPU
        const ce = E.inOutCubic(clamp(st.c));
        restG.style.opacity = 1 - clamp(st.c / .5);
        restG.style.display = st.c < .5 ? '' : 'none';
        const g1 = c[1];
        if (g1) {
          const t = E.inOutCubic(clamp(z / .8)), s = g1.s, ks = mix(1 / F, K[0], ce);
          const A = [ks, 0, 0, ks, mix(OFF[0] + NET_C[0], CEN[0][0], ce), mix(OFF[1] + NET_C[1], CEN[0][1], ce)];
          const sb = s * 1.2;   // (el cuadrado de la red, de 120, es la cara de arriba del chip, de 144)
          const B = [.866 * sb, .5 * sb, -.866 * sb, .5 * sb, g1.p[0], g1.p[1] - CHIP_Z * s];
          const M = A.map((a, i) => mix(a, B[i], t));
          netG.setAttribute('transform', `matrix(${M.map(v => v.toFixed(4)).join(',')})`);
          // La red se encuadra (el cuadrado se dibuja al llegar al centro) y ese cuadrado gira como un cubo: al inclinarse
          // le crecen los cantos, primero gruesos y después del grosor del chip, que es en lo que se convierte
          frame.style.display = z < 1 ? '' : 'none';
          frame.style.strokeDashoffset = 1 - clamp((st.c - .45) / .5);
          frame.style.strokeWidth = 1.4 / Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));   // siempre 1,4 px en pantalla
          // (el morado llega mientras el chip se coloca en la GPU; hasta entonces el cuadrado es solo un contorno,
          // y las neuronas toman el color de lo que tienen detrás)
          const purple = clamp((t - .12) / .7);
          frame.style.fillOpacity = purple;
          netG.style.setProperty('--p', purple);
          // El dibujo de la red se tiñe de morado al encuadrarse y se funde con el chip mientras este se coloca
          netG.style.setProperty('--v', clamp((st.c - .5) / .5));
          netIn.style.opacity = 1 - clamp((t - .3) / .5);
          iconG.style.opacity = clamp((t - .62) / .38);
          netG.classList.toggle('placed', z >= 1);
          const P = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
          const dep = s * (17 * t + 52 * Math.sin(Math.PI * t)), show = z > 0 && z < 1;
          [[[60, -60], [60, 60]], [[-60, 60], [60, 60]]].forEach(([p, q], i) => {
            const a = P(...p), b = P(...q);
            ext[i].style.display = show ? '' : 'none';
            ext[i].style.fillOpacity = .3 + .7 * purple;
            if (show) ext[i].setAttribute('d', `M${a}L${b}L${b[0]},${b[1] + dep}L${a[0]},${a[1] + dep}Z`);
          });
          netG.style.opacity = z <= 1 ? 1 : g1.o;
          netG.style.display = '';
        } else netG.style.display = 'none';
        // Al final todo se aparta a la izquierda para dejar sitio al gráfico
        const e = st.pie;
        // …y en el último paso el centro de datos se desliza fuera y en su lugar entran la tarjeta y el portátil;
        // el gráfico se queda y cambia sus datos
        const lo = st.loc, le = E.inOutCubic(lo);
        world.setAttribute('transform', `translate(${960 - 430 * e - 20 * le},${600 + 10 * e - 40 * le}) scale(${1 - .2 * e}) translate(-960,-600)`);
        world.style.opacity = 1;
        pieG.style.opacity = clamp(e * 2) * (1 - clamp(lo * 2.5));
        localG.style.display = lo > 0 ? '' : 'none';
        localG.style.opacity = clamp((lo - .3) / .6);
        localG.setAttribute('transform', `translate(${1400 + 500 * (1 - le)},490) scale(.8)`);
        const C = TAU * (R0 + R1) / 2;
        ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C * (1 - e);
        // (los sectores pasan del reparto del centro de datos al de la tarjeta: hardware y electricidad)
        let acc = 0;
        DATA.forEach((d, i) => {
          const a0 = acc; acc += d.usd / TOTAL;
          const a1 = Math.min(acc, st.sweep);
          if (a1 - a0 <= (PAD * 2.2) / TAU) { segs[i].setAttribute('d', ''); return; }
          const grow = E.outCubic(clamp((st.sweep - a0) / .09)), half = (R1 - R0) / 2 * grow, mid = (R0 + R1) / 2;
          segs[i].setAttribute('d', arc(mid - half, mid + half, START + a0 * TAU + PAD, START + a1 * TAU - PAD));
        });
      }
      draw();
      return { tw: Anim.controller('infra', st, draw), root, st, draw, grab };
    },

    go(ctx, s, { instant, dir }) {
      const tw = ctx.tw(instant);
      if (!instant) Sfx.cancel();
      // Al llegar desde la diapositiva de la red: se parte de su dibujo, tal cual, y la red se va al centro
      // (el motor entra primero en el paso -1, sin animación: ahí se copia el diagrama y todo queda donde estaba)
      if (s < 0) ctx.grab();
      tw('c', { c: s < 0 ? 0 : 1 }, { duration: 1700, delay: 150, easing: E.linear });
      const z = Math.min(4, s), far = Math.abs(z - ctx.z0) > 1.5;
      ctx.z0 = z;
      tw('z', { z }, { duration: far ? 1200 : z === 1 && dir > 0 ? 3200 : 2400, easing: E.linear });
      tw('pie', { pie: s >= PIE ? 1 : 0 }, { duration: 1500, easing: E.inOutCubic });
      tw('loc', { loc: s >= LOCAL ? 1 : 0 }, { duration: 1400, easing: E.inOutCubic });
      tw('sweep', { sweep: s >= PIE ? 1 : 0 }, { duration: SWEEP_MS, delay: s >= PIE ? 600 : 0, easing: E.inOutCubic });
    },
  });
})();
