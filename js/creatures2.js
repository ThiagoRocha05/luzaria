// Criaturas das novas regiões (Pântano, Vulcão, Grutas), subchefes e NPCs extras.
// Adiciona definições a Creatures.defs; Creatures.battle/map/portrait funcionam sem mudança.
// Golem de Cristal aceita variante: Creatures.battle('golem_cristal', frame, 'fogo'|'agua'|'planta').
(function () {
  if (!window.Creatures) return;
  const R = Gfx.ramp;
  const PAL = Creatures.PAL;
  const DARK = '#2a1d3d', WHITE = '#ffffff', BLUSH = '#ff8fae', MOUTH = '#7a2238', TONGUE = '#ff7a9a';

  // ---------- primitivas (mesmo vocabulário de creatures.js) ----------
  const E = (x, y, rx, ry, ramp, z, o) => Object.assign({ t: 'e', x, y, rx, ry, ramp, z }, o);
  const Rc = (x, y, w, h, r, ramp, z, o) => Object.assign({ t: 'r', x, y, w, h, r, ramp, z }, o);
  const P = (pts, ramp, z, o) => Object.assign({ t: 'p', pts, ramp, z }, o);
  const SE = (x, y, rx, ry, col, z, o) => Object.assign({ t: 'e', x, y, rx, ry, solid: col, z }, o);
  const SP = (pts, col, z, o) => Object.assign({ t: 'p', pts, solid: col, z }, o);
  const SR = (x, y, w, h, col, z, o) => Object.assign({ t: 'r', x, y, w, h, solid: col, z }, o);
  const px = (x, y, col, z = 60, o) => Object.assign({ t: 'r', x, y, w: 1, h: 1, solid: col, z }, o);
  const pxs = (list, col, z = 60, o) => list.map(([x, y]) => px(x, y, col, z, o));
  const mirror = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
  const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  function limb(x0, y0, x1, y1, w, ramp, z, o) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    return P([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], ramp, z, o);
  }
  function eye(x, y, rx, ry, z = 40, o = {}) {
    const s = [];
    if (o.sclera) s.push(SE(x, y, rx + 1, ry + 1, o.sclera, z - 1));
    s.push(SE(x, y, rx, ry, o.col || DARK, z));
    if (o.iris !== false && rx >= 2) s.push(SE(x, y + ry * 0.42, rx * 0.72, ry * 0.42, o.iris || '#4a3a9a', z + 1));
    const hx = x - rx * 0.32, hy = y - ry * 0.36;
    s.push(SE(hx, hy, Math.max(0.75, rx * 0.42), Math.max(0.8, ry * 0.36), WHITE, z + 2));
    if (rx >= 2.4) s.push(px(Math.floor(x + rx * 0.3), Math.floor(y + ry * 0.38), WHITE, z + 2));
    return s;
  }
  function meye(x, y, big, col = DARK, z = 60) {
    if (!big) return [px(x, y, col, z), px(x, y + 1, col, z)];
    return [px(x, y, WHITE, z), px(x + 1, y, col, z), px(x, y + 1, col, z), px(x + 1, y + 1, col, z)];
  }
  const blush = (x, y, rx = 2.5, ry = 1.3, z = 38, col = BLUSH) => SE(x, y, rx, ry, col, z);
  function brow(x, y, w, dir, side, z = 45, col = DARK, th = 2) {
    const inner = side < 0 ? x + w : x, outer = side < 0 ? x : x + w;
    const yi = y + dir * 2, yo = y - dir * 1;
    return SP([[outer, yo], [inner, yi], [inner, yi + th], [outer, yo + th]], col, z);
  }
  const catMouth = (x, y, col = DARK, z = 45) => pxs([[x - 3, y], [x - 2, y + 1], [x - 1, y], [x, y], [x + 1, y + 1], [x + 2, y]], col, z);
  const smile = (x, y, w, col = DARK, z = 45) => { const s = []; for (let i = 0; i < w; i++) s.push(px(x + i, y + (i === 0 || i === w - 1 ? 0 : 1), col, z)); return s; };
  const frown = (x, y, w, col = DARK, z = 45) => { const s = []; for (let i = 0; i < w; i++) s.push(px(x + i, y + (i === 0 || i === w - 1 ? 1 : 0), col, z)); return s; };
  function dMouth(x, y, rx, ry, z = 44) {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; pts.push([x + Math.cos(t) * rx, y + Math.sin(t) * ry]); }
    const tp = []; for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8; tp.push([x + Math.cos(t) * rx * 0.6, y + ry * 0.35 + Math.sin(t) * ry * 0.6]); }
    return [SP(pts, MOUTH, z), SP(tp, TONGUE, z + 1)];
  }
  const openMouth = (x, y, rx, ry, z = 44) => [SE(x, y, rx, ry, MOUTH, z), SE(x, y + ry * 0.45, rx * 0.65, ry * 0.5, TONGUE, z + 1)];
  const feet = (f, ramp, y = 21, xl = 5, xr = 9, w = 2.5) => [Rc(xl, y - (f === 1 ? 1 : 0), w, 3, 1, ramp, 1), Rc(xr, y - (f === 1 ? 0 : 1), w, 3, 1, ramp, 1)];
  // olho fechado feliz (arco ^) ou dormindo (arco u)
  function closedEye(x, y, w, up, col = DARK, z = 45) {
    const s = [], h = Math.floor(w / 2);
    for (let i = 0; i < w; i++) { const d = Math.abs(i - (w - 1) / 2); s.push(px(x + i, y + (up ? Math.round(d * 0.7) : -Math.round(d * 0.7)), col, z)); }
    return s;
  }

  // ---------- peças novas ----------
  // cristal facetado: base em (x,y), aponta para cima girado por tilt (+ = direita)
  function crystal(x, y, w, h, tilt, ramp, z, o) {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const rot = pts => pts.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
    const k = Math.min(h * 0.45, w * 0.6);
    const body = [[-w / 2, 0], [-w / 2, -h + k], [0, -h], [w / 2, -h + k], [w / 2, 0]];
    const facet = [[-w / 2 + 0.5, -0.5], [-w / 2 + 0.5, -h + k], [0, -h + 0.8], [-w * 0.05, -0.5]];
    const tip = rot([[-w * 0.18, -h + k * 0.9]])[0];
    return [P(rot(body), ramp, z, o), SP(rot(facet), ramp[1], z + 0.1), px(Math.floor(tip[0]), Math.floor(tip[1]), WHITE, z + 0.2)];
  }
  // folha pontuda: base (cx,cy), direção ang, comprimento len, meia-largura w
  function leaf(cx, cy, len, w, ang, ramp, z, vein) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const at = (t, k) => [cx + dx * len * t + nx * w * k, cy + dy * len * t + ny * w * k];
    const out = [P([at(0, 0), at(0.2, 0.75), at(0.5, 1), at(0.8, 0.6), at(1, 0), at(0.8, -0.6), at(0.5, -1), at(0.2, -0.75)], ramp, z)];
    if (vein) out.push(limb(cx + dx * len * 0.15, cy + dy * len * 0.15, cx + dx * len * 0.8, cy + dy * len * 0.8, 0.9, null, z + 0.1, { solid: ramp[3] }));
    return out;
  }
  // chama em gota (cores chapadas e brilhantes)
  function flame(x, y, h, w, z, cols = ['#ff6a1a', '#ffb02a', '#fff2a0'], o) {
    const tear = (hh, ww, yy) => [[x, yy - hh], [x + ww * 0.32, yy - hh * 0.62], [x + ww * 0.5, yy - hh * 0.3], [x + ww * 0.42, yy - hh * 0.08], [x + ww * 0.2, yy], [x - ww * 0.2, yy], [x - ww * 0.42, yy - hh * 0.08], [x - ww * 0.5, yy - hh * 0.3], [x - ww * 0.32, yy - hh * 0.62]];
    const s = [SP(tear(h, w, y), cols[0], z, o), SP(tear(h * 0.62, w * 0.62, y - 0.3), cols[1], z + 0.1)];
    if (h >= 5) s.push(SP(tear(h * 0.3, w * 0.34, y - 0.6), cols[2], z + 0.2));
    return s;
  }
  // brilhinhos sem contorno (vagalumes, brasas)
  const sparks = (list, col, z = 0.2) => list.map(([x, y]) => px(x, y, col, z, { noOutline: true }));
  // nuvenzinha de fumaça (círculos agrupados)
  const puff = (x, y, r, ramp, z) => [E(x, y, r, r * 0.85, ramp, z), E(x - r * 0.7, y + r * 0.3, r * 0.7, r * 0.6, ramp, z), E(x + r * 0.7, y + r * 0.3, r * 0.7, r * 0.6, ramp, z)];
  // letra Z do sono
  const zzz = (x, y, col = WHITE, z = 60) => pxs([[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3], [3, 3]].map(([a, b]) => [x + a, y + b]), col, z);

  const D = {};

  // =====================================================================
  // REGIÃO 3: PÂNTANO DAS LANTERNAS
  // =====================================================================
  function firefly(f, c) {
    const b = f === 1 ? 1 : 0, a = f === 2, up = f === 1 ? -2 : a ? -1 : 0;
    const s = [];
    // asas translúcidas atrás
    s.push(E(25, 11 + up, 4.5, 9, c.wing, 0.5, { rot: 0.45, flat: true, light: 0.2 }), E(31, 14 + up, 4, 8, c.wing, 0.45, { rot: 0.95, flat: true, light: 0.1 }));
    s.push(limb(23, 18, 27, 4 + up, 0.8, null, 0.6, { solid: c.wing[3] }), limb(26, 19, 36, 9 + up, 0.8, null, 0.55, { solid: c.wing[3] }));
    // abdômen luminoso
    s.push(E(29, 26 + b * 0.5, 8.5, 7, c.glow, 2, { rot: -0.45, light: a ? 0.35 : 0.2 }));
    s.push(SE(31, 24, 3, 2, c.glow[0], 2.2, { rot: -0.45 }));
    s.push(E(23.5, 24 + b * 0.5, 3.5, 6, c.body, 2.5, { rot: -0.45 }));
    const sp = a ? [[38, 18], [39, 30], [34, 35], [37, 24], [27, 35], [35, 15]] : [[38, 20 + b], [36, 33], [33, 36 - b]];
    s.push(...sparks(sp, c.glow[0]));
    // tórax e patinhas
    s.push(limb(14, 27, 11, 33, 1.6, c.body, 2.8), limb(20, 27, 22, 33, 1.6, c.body, 2.8));
    s.push(E(17, 25 + b * 0.5, 7, 5.5 - b * 0.5, c.body, 3));
    // antenas
    s.push(limb(12, 8 + b, 7, 1 + b, 1.2, null, 3.5, { solid: c.body[4] }), limb(20, 8 + b, 24, 1 + b, 1.2, null, 3.5, { solid: c.body[4] }));
    s.push(SE(7, 1.5 + b, 1.7, 1.5, c.glow[1], 3.6), SE(24, 1.5 + b, 1.7, 1.5, c.glow[1], 3.6));
    // cabeça
    s.push(E(16, 15 + b, 10, 8.5, c.body, 4), SE(12, 10 + b, 2.5, 1.4, c.body[1], 4.2, { rot: -0.4 }));
    const ey = 16 + b;
    s.push(...eye(12, ey, 2.8, 3.6, 40, { iris: c.iris }), ...eye(20.5, ey, 2.8, 3.6, 40, { iris: c.iris }));
    s.push(blush(8, ey + 4, 1.8, 1), blush(24.5, ey + 4, 1.8, 1));
    if (c.angry || a) s.push(brow(8, ey - 6, 5, 1, -1, 45, c.browCol), brow(18, ey - 6, 5, 1, 1, 45, c.browCol));
    if (a) s.push(...openMouth(16.5, ey + 5, 2, 1.6));
    else if (c.angry) s.push(...frown(15, ey + 4, 4, c.browCol));
    else s.push(...smile(15, ey + 4, 4, c.browCol));
    return s;
  }
  function fireflyMap(f, c) {
    const b = f === 1 ? 1 : 0;
    return [
      E(5, 4 - b, 2.2, 3.5, c.wing, 0.5, { rot: -0.5, flat: true, light: 0.2 }), E(10, 4 - b, 2.2, 3.5, c.wing, 0.5, { rot: 0.5, flat: true, light: 0.2 }),
      E(11.5, 11, 3.8, 3.2, c.glow, 1, { rot: -0.4, light: 0.25 }), px(13, 10, c.glow[0], 1.2),
      E(7, 9 + b * 0.5, 4.5, 4, c.body, 2), ...meye(5, 9 + b, false), ...meye(8, 9 + b, false),
      ...sparks([[15, 6 + b], [14, 15 - b]], c.glow[0]),
    ];
  }
  const VBRAVO = { body: R(162, 42, 38), glow: R(68, 95, 62), wing: R(150, 55, 86), iris: '#9ac020', browCol: '#142a22', angry: true };
  D.vagalume_bravo = {
    name: 'Vagalume Bravo', w: 40, h: 38,
    shapes: f => firefly(f, VBRAVO),
    map: { w: 16, h: 16, shapes: f => fireflyMap(f, VBRAVO) },
  };

  D.sapo_lama = {
    name: 'Sapo-Lama', w: 46, h: 38,
    shapes: f => {
      const mud = R(28, 42, 40), md = R(22, 40, 28), bel = R(42, 48, 72), moss = R(96, 55, 44), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // pernas traseiras
      s.push(E(8, 31, 7, 4.5, mud, 1, { rot: -0.2 }), E(38, 31, 7, 4.5, mud, 1, { rot: 0.2 }));
      s.push(E(5, 35, 4.5, 2, mud, 1.5), E(41, 35, 4.5, 2, mud, 1.5));
      // corpo
      s.push(E(23, 27 + b * 0.5, 15, 10 - b * 0.5, mud, 2), E(23, 30, 9.5, 6, bel, 3, { flat: true }));
      s.push(E(14, 34, 3.5, 2.2, mud, 5), E(32, 34, 3.5, 2.2, mud, 5));
      // cabeça larga e olhos no alto
      s.push(E(23, 20 + hy, 16, 8.5, mud, 4));
      s.push(E(15, 13 + hy, 6, 5.5, mud, 5), E(31, 13 + hy, 6, 5.5, mud, 5));
      // musgo nas costas e bochechas
      s.push(SE(8, 21 + hy, 2.2, 1.5, moss[1], 4.5), SE(38, 22 + hy, 2, 1.4, moss[1], 4.5), SE(20, 26 + b, 1.6, 1, moss[1], 3.5));
      // lama escorrendo da cabeça
      s.push(P(shift([[17, 10], [20, 7], [26, 7], [29, 10], [28, 13], [27, 16], [26, 13], [24, 14], [23, 18], [22, 14], [19, 13]], 0, hy), md, 6));
      s.push(SE(21, 8.5 + hy, 1.5, 0.8, md[1], 6.1));
      const ey = 13 + hy;
      s.push(...eye(15, ey, 3, 3.6, 40, { iris: '#c08020' }), ...eye(31, ey, 3, 3.6, 40, { iris: '#c08020' }));
      s.push(blush(10, 22 + hy, 2.4, 1.2), blush(36, 22 + hy, 2.4, 1.2));
      if (a) {
        s.push(...openMouth(23, 23 + hy, 4, 2.4));
        s.push(limb(20, 24 + hy, 3, 20, 2.6, null, 46, { solid: TONGUE }), SE(3, 20, 2.4, 2, TONGUE, 46));
        s.push(brow(11, ey - 6, 6, 1, -1, 45, '#3a2410'), brow(29, ey - 6, 6, 1, 1, 45, '#3a2410'));
      } else {
        // boca larga de sapo
        const m = [[13, 22], [14, 23], [15, 23], [16, 24], [17, 24], [18, 24], [19, 24], [20, 24], [21, 24], [22, 24], [23, 24], [24, 24], [25, 24], [26, 24], [27, 24], [28, 24], [29, 24], [30, 23], [31, 23], [32, 22]];
        s.push(...pxs(m.map(([x, y]) => [x, y + hy]), '#3a2410', 45));
      }
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const mud = R(28, 42, 40), md = R(22, 40, 28), b = f === 1 ? 1 : 0;
        return [
          E(2.5, 13, 2.5, 1.6, mud, 1), E(13.5, 13, 2.5, 1.6, mud, 1),
          E(8, 11 + b * 0.5, 6.5, 4.5 - b * 0.5, mud, 2), E(4.5, 6 + b, 2.5, 2.5, mud, 3), E(11.5, 6 + b, 2.5, 2.5, mud, 3),
          P([[6, 6 + b], [8, 4 + b], [10, 6 + b], [9, 9 + b], [7, 8 + b]], md, 4),
          ...meye(4, 6 + b, false), ...meye(11, 6 + b, false), SR(5, 11 + b, 6, 1, '#3a2410', 5),
        ];
      },
    },
  };

  D.cobrinha_cipo = {
    name: 'Cobrinha-Cipó', w: 44, h: 42,
    shapes: f => {
      const v = R(98, 58, 42), lf = R(128, 62, 48), bel = R(66, 62, 70), fl = R(330, 70, 74), b = f === 1 ? 1 : 0, a = f === 2, hy = (a ? -2 : 0) + b;
      const s = [];
      // ponta do rabo com folha
      s.push(limb(36, 35, 41, 30, 3, v, 0.8), ...leaf(41, 30, 7, 2.6, -1.2, lf, 0.9, true));
      // rolos do corpo
      s.push(E(22, 35, 17, 5.5, v, 1), E(22, 29 + b * 0.5, 13, 5, v, 2));
      // listras de cipó
      [[10, 33], [18, 36], [27, 36], [34, 33], [14, 28], [24, 30.5], [31, 27]].forEach(([x, y]) => s.push(SP([[x, y - 2], [x + 1.4, y - 2], [x + 2.4, y + 1.6], [x + 1, y + 1.6]], v[3], y > 31 ? 1.2 : 2.2)));
      // folhinhas brotando
      s.push(...leaf(6, 33, 6, 2.2, -2.6, lf, 1.3, true), ...leaf(34, 27, 5, 2, -0.5, lf, 2.3, true));
      s.push(SE(13, 31, 1.3, 1.3, fl[1], 2.4), px(13, 31, '#fff0a0', 2.5));
      // pescoço e cabeça
      s.push(limb(24, 28, 22, 18 + hy, 8, v, 3), E(22, 22 + hy, 4, 4.5, bel, 3.2, { flat: true }));
      s.push(...leaf(23, 9 + hy, 9, 3.2, -2.0, lf, 4.5, true), limb(26, 9 + hy, 29, 5 + hy, 1, null, 4.4, { solid: v[3] }), px(30, 4 + hy, v[3], 4.4));
      s.push(E(22, 15 + hy, 10, 8, v, 4));
      const ey = 15 + hy;
      s.push(...eye(17.5, ey, 2.8, 3.6, 40, { iris: '#b8680a' }), ...eye(26.5, ey, 2.8, 3.6, 40, { iris: '#b8680a' }));
      s.push(blush(13.5, ey + 4, 1.8, 1), blush(30.5, ey + 4, 1.8, 1));
      if (a) {
        s.push(...openMouth(22, ey + 5, 2.4, 2), limb(22, ey + 6, 22, ey + 10, 1, null, 46, { solid: '#ff4a6a' }), px(21, ey + 10, '#ff4a6a', 46), px(23, ey + 10, '#ff4a6a', 46));
        s.push(brow(13, ey - 6, 5, 1, -1), brow(24, ey - 6, 5, 1, 1));
      } else s.push(...catMouth(22, ey + 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const v = R(98, 58, 42), lf = R(128, 62, 48), b = f === 1 ? 1 : 0;
        return [
          E(8, 13.5, 6.5, 2.4, v, 1), E(8 + b, 11, 4.5, 2, v, 2), P([[13, 13], [16, 10], [14, 13]], lf, 1.5),
          E(7 + b, 6.5, 4, 3.5, v, 3), P([[7 + b, 3], [5 + b, 0], [9 + b, 1]], lf, 4),
          ...meye(5 + b, 6, false), ...meye(8 + b, 6, false),
        ];
      },
    },
  };

  D.lanterninha = {
    name: 'Lanterninha', w: 34, h: 42,
    shapes: f => {
      const am = R(36, 95, 62), cap = R(150, 35, 30), core = R(48, 100, 80), tas = R(355, 75, 55), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const y = b + (a ? -1 : 0);
      // chama-topete
      s.push(...flame(17, 9 + y, a ? 11 : 8 + (b ? 1 : 0), a ? 8 : 6, 1, ['#ff8a1a', '#ffc83a', '#fff6c0']));
      // corpo de papel
      s.push(E(17, 23 + y, 12, 11.5, am, 2, { light: 0.12 }), E(17, 24 + y, 7, 7, core, 2.3, { flat: true, light: 0.2, noInner: true }));
      [17.5, 29].forEach(yy => { const dy = (yy - 23) / 11.5, hw = Math.floor(12 * Math.sqrt(1 - dy * dy)); s.push(SR(17 - hw + 1, yy + y, hw * 2 - 2, 1, am[3], 2.6)); });
      // tampas
      s.push(Rc(11, 10 + y, 12, 3, 1, cap, 3), Rc(12, 33 + y, 10, 3, 1, cap, 3), SR(12, 10 + y, 3, 1, cap[1], 3.2));
      // franja
      s.push(limb(17, 36 + y, 17, 39 + y, 1.4, null, 2, { solid: tas[2] }), E(17, 39.5 + y, 2, 1.6, tas, 2.2));
      // bracinhos de fumacinha
      s.push(E(4, 25 + y, 2.4, 3, am, 1.5, { rot: 0.5 }), E(30, 25 + y, 2.4, 3, am, 1.5, { rot: -0.5 }));
      s.push(...sparks(a ? [[3, 14], [31, 12], [2, 33], [32, 35], [7, 6], [28, 4]] : [[3, 16 + b], [31, 18 - b], [30, 34]], '#fff2a0'));
      const ey = 23 + y;
      s.push(...eye(12.5, ey, 2.4, 3.2, 40, { iris: '#c05010' }), ...eye(21.5, ey, 2.4, 3.2, 40, { iris: '#c05010' }));
      s.push(blush(9, ey + 4, 1.8, 1, 38, '#ff7a6a'), blush(25, ey + 4, 1.8, 1, 38, '#ff7a6a'));
      if (a) s.push(...dMouth(17, ey + 4, 2.4, 2.4), brow(9, ey - 6, 5, 1, -1, 45, '#7a2a10'), brow(20, ey - 6, 5, 1, 1, 45, '#7a2a10'));
      else s.push(...smile(15, ey + 4, 4, '#7a2a10'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const am = R(36, 95, 62), cap = R(150, 35, 30), b = f === 1 ? 1 : 0;
        return [
          ...flame(8, 4 + b, 4, 3, 1),
          E(8, 9.5 + b, 5, 4.5, am, 2, { light: 0.15 }), SR(5, 4 + b, 6, 1.5, cap[2], 3), SR(5.5, 13.5 + b, 5, 1.5, cap[2], 3),
          ...meye(6, 9 + b, false), ...meye(9, 9 + b, false), SR(4, 8 + b, 1, 1, am[3], 2.5),
        ];
      },
    },
  };

  D.jacare_bocejo = {
    name: 'Jacaré Bocejo', w: 88, h: 72, boss: true,
    shapes: f => {
      const g = R(108, 42, 38), gd = R(112, 40, 30), bel = R(52, 55, 78), pad = R(118, 58, 46), flw = R(330, 75, 78), cl = R(45, 40, 88);
      const b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // rabo
      s.push(E(78, 60, 9, 5, g, 0.5, { rot: -0.8 }), P([[81, 54], [87, 42], [86, 56]], g, 0.4));
      [[76, 60], [80, 55], [84, 49]].forEach(([x, y]) => s.push(P([[x - 1.5, y], [x, y - 3.5], [x + 1.5, y]], gd, 0.6)));
      // pernas
      s.push(E(27, 64, 9, 6, g, 1), E(75, 64, 8, 6, g, 1));
      [[21, 69], [25, 70], [29, 70], [73, 70], [77, 70], [81, 69]].forEach(([x, y]) => s.push(SE(x, y, 1.3, 1, cl[1], 1.5)));
      // corpo e barriga com escamas
      s.push(E(51, 52 + b * 0.5, 29, 18 - b * 0.5, g, 2), E(51, 57, 18, 12.5, bel, 3, { flat: true }));
      [50, 55, 60, 65].forEach(yy => { const dy = (yy - 57) / 12.5, hw = Math.floor(18 * Math.sqrt(1 - dy * dy)) - 1; s.push(SR(51 - hw, yy, hw * 2, 1, bel[3], 3.3)); });
      // costas com calombos
      [[66, 36], [72, 40], [77, 46]].forEach(([x, y]) => s.push(P([[x - 2.5, y + 2], [x, y - 2], [x + 2.5, y + 2]], gd, 1.8)));
      // bracinhos
      s.push(E(27, 52, 5, 8, g, 4, { rot: 0.35 }), E(76, 53, 5, 8, g, 4, { rot: -0.35 }));
      s.push(E(29, 59, 5, 3.5, g, 4.2), E(74, 60, 5, 3.5, g, 4.2));
      // cabeça em 3/4, focinho comprido apontando para a heroína
      const H = [52, 34 + b], ang = a ? 0.4 : 0, ca = Math.cos(ang), sa = Math.sin(ang);
      const rot = ([x, y]) => [H[0] + (x - H[0]) * ca - (y - H[1]) * sa, H[1] + (x - H[0]) * sa + (y - H[1]) * ca];
      const rp = pts => pts.map(([x, y]) => rot([x, y + b]));
      const cy = (a ? -5 : 0) + b;
      // mandíbula de baixo (fixa)
      s.push(P(shift([[54, 34], [12, 34], [7, 36], [9, 40], [15, 42], [54, 43]], 0, b), g, 6.6));
      s.push(SP(shift([[52, 40], [15, 39.5], [11, 40], [15, 42], [52, 42.5]], 0, b), bel[2], 6.7));
      if (a) {
        s.push(SP([H, rot([7, 34 + b]), [7, 34 + b]], MOUTH, 6.75), SE(30, 33 + b, 15, 1.8, TONGUE, 6.8));
        [16, 24, 32, 40].forEach(x => s.push(SP([[x - 1.5, 34 + b], [x + 1.5, 34 + b], [x, 31 + b]], WHITE, 6.85)));
      }
      // crânio e olhos
      s.push(E(60, 26 + cy, 16, 11, g, 6.5));
      s.push(...[[70, 18], [74, 23]].map(([x, y]) => P([[x - 2, y + 2 + cy], [x, y - 2 + cy], [x + 2, y + 2 + cy]], gd, 6.4)));
      // focinho de cima (gira no bocejo)
      s.push(P(rp([[56, 21], [16, 23], [9, 24], [5, 27], [5, 31], [8, 34], [56, 34]]), g, 7));
      s.push(SP(rp([[48, 23], [16, 24.5], [11, 25.5], [20, 26], [48, 25.5]]), g[1], 7.1));
      const nt = rot([9, 25 + b]);
      s.push(E(nt[0], nt[1], 4, 2.8, g, 7.5), SE(nt[0] - 1.5, nt[1] + 0.5, 1, 0.8, gd[4], 7.6), SE(nt[0] + 1.5, nt[1] + 0.5, 1, 0.8, gd[4], 7.6));
      [14, 22, 30, 38].forEach(x => s.push(SP(rp([[x - 1.5, 34], [x + 1.5, 34], [x, 36.5]]), WHITE, 7.3)));
      if (!a) s.push(SR(8, 34 + b, 47, 1, gd[4], 7.2), px(55, 33 + b, gd[4], 7.2), px(56, 32 + b, gd[4], 7.2));
      // calombos dos olhos
      s.push(E(52, 15 + cy, 7, 6.5, g, 8), E(66, 14 + cy, 6, 5.5, g, 7.9));
      if (a) {
        s.push(...closedEye(48, 15 + cy, 8, false, '#1a2a10'), ...closedEye(63, 14 + cy, 7, false, '#1a2a10'));
        s.push(SE(46, 19 + cy, 1.2, 1.8, '#9ad0ff', 46));
      } else {
        s.push(...eye(52, 16 + cy, 3.6, 4.4, 40, { iris: '#d09020' }), ...eye(66, 15 + cy, 3.2, 4, 40, { iris: '#d09020' }));
        s.push(E(52, 11.6 + cy, 5, 2.6, g, 44, { noInner: true }), E(66, 11 + cy, 4.4, 2.4, g, 44, { noInner: true }));
        s.push(SR(48, 13 + cy, 9, 1, gd[4], 44.5), SR(62, 12 + cy, 8, 1, gd[4], 44.5));
        s.push(...zzz(76, 7 + b), ...zzz(82, 1 + b));
      }
      s.push(blush(47, 29 + cy, 3, 1.4), blush(70, 28 + cy, 2.4, 1.3));
      // vitória-régia com flor na cabeça
      s.push(E(60, 8 + cy, 7, 2.4, pad, 9), SP([[60, 8 + cy], [66, 6 + cy], [67, 8.5 + cy]], pad[3], 9.1));
      s.push(SE(57, 6 + cy, 2, 1.6, flw[1], 9.5), SE(55.5, 6.5 + cy, 1.4, 1.2, flw[2], 9.4), SE(58.5, 6.5 + cy, 1.4, 1.2, flw[2], 9.4), px(57, 6 + cy, '#fff0a0', 9.6));
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const g = R(108, 42, 38), bel = R(52, 55, 78), b = f === 1 ? 1 : 0;
        return [
          E(21, 18, 3, 2, g, 0.5, { rot: -0.6 }),
          E(8, 21, 3, 2, g, 1), E(19, 21, 3, 2, g, 1),
          E(14, 16, 8.5, 6.5, g, 2), E(14, 18, 5, 4, bel, 3, { flat: true }),
          E(16, 9 + b, 6, 4, g, 3.8), Rc(1, 9 + b, 15, 5, 2, g, 4), E(2.5, 9.5 + b, 2, 1.5, g, 4.5),
          SR(2, 13 + b, 13, 1, R(112, 40, 30)[4], 4.6), px(5, 14 + b, WHITE, 4.7), px(10, 14 + b, WHITE, 4.7),
          E(14, 6 + b, 2.5, 2.2, g, 5), E(19, 6 + b, 2.2, 2, g, 5), SR(13, 6 + b, 3, 1, DARK, 6), SR(18, 6 + b, 2, 1, DARK, 6),
          SE(17, 4 + b, 2.5, 1, R(118, 58, 46)[1], 6), px(16, 3 + b, '#ff8ac0', 6.5),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 6: VULCÃO BRASA
  // =====================================================================
  D.salamandra = {
    name: 'Salamandra', w: 46, h: 38,
    shapes: f => {
      const sk = R(10, 85, 54), bel = R(42, 95, 72), sp = R(48, 95, 62), gl = R(32, 100, 60), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // rabo com chama
      s.push(E(37, 28, 4, 7, sk, 0, { rot: 0.7 }), limb(39, 24, 41, 17, 3.4, sk, 0.2));
      s.push(...flame(41.5, 17, a ? 12 : 9 + b, a ? 7 : 6, 0.3));
      // patas de trás
      s.push(E(9, 32, 5, 3, sk, 1, { rot: -0.35 }), E(35, 33, 5, 3, sk, 1, { rot: 0.35 }));
      // corpo
      s.push(E(23, 28 + b * 0.5, 12, 7 - b * 0.5, sk, 2), E(23, 30, 7.5, 4, bel, 3, { flat: true }));
      s.push(SE(15, 25, 1.6, 1.2, sp[1], 2.4), SE(31, 26, 1.4, 1.1, sp[1], 2.4));
      // patas da frente
      s.push(Rc(13, 27, 5, 8, 2, sk, 4), Rc(28, 27, 5, 8, 2, sk, 4));
      s.push(E(15.5, 35, 3.6, 1.8, sk, 4.2), E(30.5, 35, 3.6, 1.8, sk, 4.2));
      // brânquias de fogo
      [[-0.5, 0], [0, 0], [0.5, 0]].forEach(([r], i) => {
        const yy = 10 + i * 4 + hy;
        s.push(E(9 - i * 0.5, yy, 3, 1.6, gl, 4.5, { rot: -0.6 + i * 0.6, light: 0.2 }), E(37 + i * 0.5, yy, 3, 1.6, gl, 4.5, { rot: 0.6 - i * 0.6, light: 0.2 }));
      });
      // cabeça larga
      s.push(E(23, 16 + hy, 14, 9.5, sk, 5));
      s.push(SE(23, 9 + hy, 1.8, 1.3, sp[1], 5.2), SE(18, 10 + hy, 1.2, 1, sp[1], 5.2), SE(28, 10 + hy, 1.2, 1, sp[1], 5.2));
      const ey = 15 + hy;
      s.push(...eye(17, ey, 3, 3.8, 40, { iris: '#a01a10' }), ...eye(29, ey, 3, 3.8, 40, { iris: '#a01a10' }));
      s.push(blush(12, ey + 4.5, 2, 1.1, 38, '#ffb080'), blush(34, ey + 4.5, 2, 1.1, 38, '#ffb080'));
      if (a) s.push(...openMouth(23, ey + 6, 3, 2), brow(13, ey - 7, 6, 1, -1, 45, '#5a1010'), brow(27, ey - 7, 6, 1, 1, 45, '#5a1010'));
      else s.push(...smile(20, ey + 5, 7, '#5a1010'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sk = R(10, 85, 54), gl = R(32, 100, 60), b = f === 1 ? 1 : 0;
        return [
          limb(12, 12, 14, 7, 2, sk, 0), ...flame(14.5, 7, 4 + b, 3, 0.3),
          E(8, 12.5, 4.5, 2.6, sk, 1), Rc(4, 12, 2, 3, 1, sk, 2), Rc(10, 12, 2, 3, 1, sk, 2),
          E(2.5, 6 + b, 1.6, 1, gl, 2.5, { rot: -0.4 }), E(13.5, 6 + b, 1.6, 1, gl, 2.5, { rot: 0.4 }),
          E(8, 7.5 + b, 5.5, 4, sk, 3), ...meye(5, 7 + b, false), ...meye(10, 7 + b, false), SR(7, 10 + b, 2, 1, '#5a1010', 4),
        ];
      },
    },
  };

  D.pedrinha_brasa = {
    name: 'Pedrinha-Brasa', w: 40, h: 38,
    shapes: f => {
      const rk = R(16, 30, 30), rk2 = R(20, 28, 40), lava = '#ff7a1a', hot = '#ffd84a', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const y = b;
      s.push(...flame(20, 9 + y, a ? 13 : 9 + b, a ? 10 : 7, 0.5), ...flame(13, 11 + y, a ? 7 : 5, 4, 0.4), ...flame(27, 11 + y, a ? 8 : 5, 4, 0.4));
      s.push(E(13, 35, 4.5, 2.5, rk, 1), E(27, 35, 4.5, 2.5, rk, 1));
      s.push(P(shift([[8, 31], [5, 22], [8, 14], [15, 9], [25, 9], [32, 14], [35, 22], [33, 31], [26, 35], [14, 35]], 0, y), rk, 2));
      s.push(SP(shift([[9, 16], [15, 11], [21, 11], [13, 17]], 0, y), rk2[1], 2.2), SP(shift([[30, 27], [33, 22], [32, 29]], 0, y), rk[3], 2.2));
      // rachaduras de lava
      const cr = [[[6, 22], [9, 24], [8, 28]], [[30, 12], [28, 15], [31, 17]], [[30, 33], [32, 29], [34, 30]], [[11, 13], [13, 16]]];
      cr.forEach(c => { for (let i = 0; i < c.length - 1; i++) s.push(limb(c[i][0], c[i][1] + y, c[i + 1][0], c[i + 1][1] + y, 1.6, null, 3, { solid: lava })); });
      s.push(px(8, 24 + y, hot, 3.2), px(29, 14 + y, hot, 3.2), px(32, 30 + y, hot, 3.2));
      s.push(...sparks(a ? [[4, 10], [36, 8], [2, 18], [37, 17], [9, 3], [31, 2]] : [[5, 12 - b], [35, 10 + b], [33, 4]], hot));
      const ey = 21 + y;
      s.push(...eye(15, ey, 3.2, 4, 40, { iris: '#ff7a10' }), ...eye(25, ey, 3.2, 4, 40, { iris: '#ff7a10' }));
      s.push(blush(11, ey + 4, 2, 1.1, 38, '#ff7a4a'), blush(29, ey + 4, 2, 1.1, 38, '#ff7a4a'));
      if (a) s.push(SE(20, ey + 5, 2.6, 2, '#ffb02a', 44), SE(20, ey + 5.5, 1.4, 1, '#fff2a0', 45), brow(11, ey - 6, 6, 1, -1, 45, '#1a0e10'), brow(23, ey - 6, 6, 1, 1, 45, '#1a0e10'));
      else s.push(...smile(18, ey + 4, 4, '#1a0e10'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const rk = R(16, 30, 30), b = f === 1 ? 1 : 0;
        return [
          ...flame(8, 5, 4 + b, 4, 0.5),
          P([[3, 14], [2, 9], [5, 5], [11, 5], [14, 9], [13, 14]], rk, 2), limb(3, 11, 5, 13, 1, null, 3, { solid: '#ff7a1a' }), limb(12, 8, 11, 10, 1, null, 3, { solid: '#ff7a1a' }),
          px(5, 9, '#ff6a10', 4), px(5, 10, DARK, 4), px(10, 9, '#ff6a10', 4), px(10, 10, DARK, 4),
        ];
      },
    },
  };

  D.morcego_fogo = {
    name: 'Morcego-Fogo', w: 54, h: 38,
    shapes: f => {
      const fur = R(355, 62, 40), wg = R(20, 88, 56), face = R(34, 85, 82), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const up = f === 1 ? -4 : a ? -6 : 0, y = 2;
      const wing = [[20, 15], [13, 5 + up], [6, 4 + up], [7, 9 + up], [1, 11 + up], [5, 15 + up * 0.5], [2, 20 + up * 0.3], [8, 20], [9, 25], [14, 21], [16, 25], [21, 21]];
      s.push(P(shift(wing, 0, y), wg, 1), P(shift(mirror(wing, 27), 0, y), wg, 1));
      s.push(limb(19, 15 + y, 12, 6 + up + y, 1.4, null, 1.5, { solid: fur[3] }), limb(35, 15 + y, 42, 6 + up + y, 1.4, null, 1.5, { solid: fur[3] }));
      s.push(limb(14, 9 + up + y, 9, 21 + y, 1, null, 1.4, { solid: wg[3] }), limb(40, 9 + up + y, 45, 21 + y, 1, null, 1.4, { solid: wg[3] }));
      // orelhas com pontinha de brasa
      s.push(P([[19, 13 + y], [16, 1 + y], [25, 8 + y]], fur, 2), P([[35, 13 + y], [38, 1 + y], [29, 8 + y]], fur, 2));
      s.push(SP([[20, 11 + y], [18, 4 + y], [23, 9 + y]], '#ff9a6a', 2.5), SP([[34, 11 + y], [36, 4 + y], [31, 9 + y]], '#ff9a6a', 2.5));
      // topete de fogo
      s.push(...flame(27, 9 + y, a ? 11 : 8 + b, a ? 8 : 6, 2.6));
      s.push(E(27, 18 + y, 10, 9.5, fur, 3), E(27, 20 + y, 7, 5.5, face, 3.5, { flat: true }));
      const ey = 17 + y;
      s.push(...eye(22.5, ey, 3, 3.8, 40, { iris: '#c02a10' }), ...eye(31.5, ey, 3, 3.8, 40, { iris: '#c02a10' }));
      s.push(SE(27, ey + 3.5, 1, 0.8, '#7a1a20', 44), blush(19.5, ey + 4, 1.8, 1, 38, '#ff6a6a'), blush(34.5, ey + 4, 1.8, 1, 38, '#ff6a6a'));
      if (a) s.push(...openMouth(27, ey + 6, 2.2, 1.8), px(25, ey + 5, WHITE, 46), px(29, ey + 5, WHITE, 46), brow(19, ey - 6, 5, 1, -1, 45, '#3a0a10'), brow(30, ey - 6, 5, 1, 1, 45, '#3a0a10'));
      else s.push(...smile(25, ey + 5, 4, '#5a1a20'), px(25, ey + 6, WHITE, 46), px(28, ey + 6, WHITE, 46));
      s.push(...pxs([[24, 28 + y], [25, 29 + y], [29, 28 + y], [28, 29 + y]], fur[3], 2));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(355, 62, 40), wg = R(20, 88, 56), b = f === 1 ? 1 : 0, up = b ? -3 : 0;
        return [
          P([[6, 8], [1, 3 + up], [0, 10 + up], [3, 11], [6, 12]], wg, 1), P([[10, 8], [15, 3 + up], [16, 10 + up], [13, 11], [10, 12]], wg, 1),
          P([[5, 7], [5, 3], [8, 6]], fur, 2), P([[11, 7], [11, 3], [8, 6]], fur, 2), ...flame(8, 5, 3, 3, 2.5),
          E(8, 9.5, 3.8, 3.8, fur, 3), px(6, 9, '#ffd84a', 4), px(9, 9, '#ffd84a', 4),
        ];
      },
    },
  };

  D.tartaruga_lava = {
    name: 'Tartaruga-Lava', w: 52, h: 42,
    shapes: f => {
      const rk = R(14, 30, 34), rim = R(18, 34, 44), sk = R(36, 85, 58), lava = '#ff7a1a', hot = '#ffd84a', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // patas
      s.push(E(9, 35, 5.5, 4, sk, 1), E(43, 35, 5.5, 4, sk, 1));
      [[6, 38], [9, 39], [12, 38], [40, 38], [43, 39], [46, 38]].forEach(([x, y]) => s.push(px(x, y, '#fff0c0', 1.5)));
      // vulcãozinho no casco
      const ey0 = b * 0.5;
      s.push(P([[21, 13 + ey0], [23, 6 + ey0], [29, 6 + ey0], [31, 13 + ey0]], rk, 2.4), SE(26, 6.5 + ey0, 3, 1.2, lava, 2.6));
      if (a) s.push(...flame(26, 6, 10, 7, 2.7), ...sparks([[18, 2], [34, 3], [22, 0], [31, 0]], hot));
      else s.push(...puff(26, 2.5 - b, 2.2, R(250, 20, 82), 2.3));
      // casco
      s.push(E(26, 23 + ey0, 20, 12.5 - b * 0.5, rk, 2), E(26, 31, 22, 4, rim, 2.8));
      [[12, 18], [26, 16], [40, 18]].forEach(([x, y]) => s.push(SE(x, y + ey0, 3.2, 2, rk[1], 2.3)));
      const cr = [[[19, 13], [18, 18], [20, 23], [19, 29]], [[33, 13], [34, 18], [32, 23], [33, 29]], [[7, 23], [12, 22], [19, 23]], [[33, 23], [40, 22], [45, 23]]];
      cr.forEach(c => { for (let i = 0; i < c.length - 1; i++) s.push(limb(c[i][0], c[i][1] + ey0, c[i + 1][0], c[i + 1][1] + ey0, 1.4, null, 2.5, { solid: lava })); });
      [10, 18, 26, 34, 42].forEach(x => s.push(px(x, 31, hot, 3)));
      // cabeça
      const hy = b;
      s.push(E(26, 31 + hy, 8.5, 7, sk, 5), SE(22, 27 + hy, 2, 1.2, sk[0], 5.2));
      const ey = 30 + hy;
      s.push(...eye(22.5, ey, 2.4, 3, 40, { iris: '#7a3010' }), ...eye(29.5, ey, 2.4, 3, 40, { iris: '#7a3010' }));
      s.push(blush(19, ey + 3.5, 1.6, 1, 38, '#ff7a5a'), blush(33, ey + 3.5, 1.6, 1, 38, '#ff7a5a'));
      if (a) s.push(...openMouth(26, ey + 4.5, 1.8, 1.4), brow(19, ey - 5, 5, 1, -1, 45, '#4a1a08'), brow(28, ey - 5, 5, 1, 1, 45, '#4a1a08'));
      else s.push(...smile(24, ey + 4, 4, '#4a1a08'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const rk = R(12, 28, 28), sk = R(36, 85, 58), b = f === 1 ? 1 : 0;
        return [
          E(3, 13 - (f ? 0 : 1), 2, 1.5, sk, 1), E(13, 13 - (f ? 1 : 0), 2, 1.5, sk, 1),
          P([[6, 5], [7, 2], [9, 2], [10, 5]], rk, 2.5), px(7, 2, '#ff7a1a', 3), px(8, 2, '#ffd84a', 3),
          E(8, 9, 7, 5, rk, 2), limb(3, 9, 7, 8, 1, null, 2.6, { solid: '#ff7a1a' }), limb(9, 8, 13, 9, 1, null, 2.6, { solid: '#ff7a1a' }),
          E(8, 12.5 + b * 0.5, 3, 2.5, sk, 4), px(7, 12 + b, DARK, 5), px(9, 12 + b, DARK, 5),
        ];
      },
    },
  };

  const DRG = R(350, 58, 40), DRGB = R(40, 85, 82), DRGH = R(38, 55, 86), DRGW = R(356, 55, 56), SMOKE = R(255, 22, 88);
  D.dragao_fumaca = {
    name: 'Dragão Fumacinha', w: 90, h: 80, boss: true,
    shapes: f => {
      const b = f === 1 ? 1 : 0, a = f === 2, wg = f === 1 ? -3 : 0;
      const s = [];
      // rabo
      s.push(E(71, 66, 12, 5, DRG, 0, { rot: -0.45 }), P([[78, 58], [89, 52], [86, 64]], DRGW, 0.2));
      // asas
      const wl = [[32, 44], [10, 16 + wg], [14, 27 + wg], [3, 32 + wg], [11, 38 + wg * 0.5], [5, 46 + wg * 0.3], [25, 54]];
      s.push(P(wl, DRG, 0.5, { light: -0.08 }), P(mirror(wl, 45), DRG, 0.5, { light: -0.08 }));
      const wi = [[31, 44], [13, 22 + wg], [16, 30 + wg], [8, 34 + wg], [14, 39 + wg * 0.5], [10, 45 + wg * 0.3], [26, 51]];
      s.push(SP(wi, DRGW[1], 0.6), SP(mirror(wi, 45), DRGW[1], 0.6));
      s.push(limb(31, 44, 10, 17 + wg, 1.6, null, 0.65, { solid: DRG[3] }), limb(59, 44, 80, 17 + wg, 1.6, null, 0.65, { solid: DRG[3] }));
      // corpo
      s.push(E(45, 58 + b * 0.5, 22, 18.5 - b * 0.5, DRG, 1, { light: -0.1 }), E(45, 61, 14, 13.5, DRGB, 2, { flat: true }));
      [53, 58, 63, 68].forEach(yy => { const dy = (yy - 61) / 13.5, hw = Math.floor(14 * Math.sqrt(1 - dy * dy)) - 1; s.push(SR(45 - hw, yy, hw * 2, 1, DRGB[3], 2.2)); });
      // pés e bracinhos
      s.push(E(32, 75, 8, 4.5, DRG, 3), E(58, 75, 8, 4.5, DRG, 3));
      [28, 32, 36, 54, 58, 62].forEach(x => s.push(SE(x, 78, 1.4, 1, DRGH[1], 3.2)));
      s.push(E(25, 58, 5, 7, DRG, 3, { rot: 0.4 }), E(65, 58, 5, 7, DRG, 3, { rot: -0.4 }));
      // espinhos nas costas da cabeça e chifres
      s.push(...[39, 45, 51].map((x, i) => P([[x - 3, 14 + b], [x, 6 + b - (i === 1 ? 2 : 0)], [x + 3, 14 + b]], DRGH, 2.8)));
      s.push(P(shift([[29, 22], [24, 3], [36, 15]], 0, b), DRGH, 3), P(shift([[61, 22], [66, 3], [54, 15]], 0, b), DRGH, 3));
      // orelhinhas
      s.push(P(shift([[23, 30], [14, 24], [24, 22]], 0, b), DRGW, 3.5), P(shift([[67, 30], [76, 24], [66, 22]], 0, b), DRGW, 3.5));
      // cabeça
      s.push(E(45, 30 + b, 24, 18, DRG, 4, { light: -0.12 }));
      s.push(E(45, 40 + b, 13, 7, DRGB, 5, { flat: true, light: 0.28, noInner: true }));
      s.push(SE(40, 37 + b, 1.6, 1.1, DRG[4], 6), SE(50, 37 + b, 1.6, 1.1, DRG[4], 6));
      const ey = 27 + b;
      s.push(...eye(35, ey, 4.6, 6, 40, { iris: '#d08020' }), ...eye(55, ey, 4.6, 6, 40, { iris: '#d08020' }));
      s.push(blush(28, ey + 8, 3, 1.5), blush(62, ey + 8, 3, 1.5));
      if (a) {
        s.push(SE(45, 44 + b, 3, 2.6, MOUTH, 44), SE(45, 45 + b, 1.8, 1.2, TONGUE, 45));
        s.push(...puff(31, 43 + b, 3, SMOKE, 30), ...puff(22, 40, 4, SMOKE, 30), ...puff(11, 33, 5, SMOKE, 30));
        s.push(...puff(59, 43 + b, 3, SMOKE, 30), ...puff(68, 40, 4, SMOKE, 30), ...puff(79, 33, 5, SMOKE, 30));
      } else s.push(...smile(42, 44 + b, 7, DRG[4]));
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const up = f === 1;
        return [
          E(19, 19, 4, 2, DRG, 0, { rot: -0.4 }),
          up ? P([[7, 13], [0, 3], [4, 13]], DRGW, 0.5) : P([[7, 13], [0, 14], [5, 17]], DRGW, 0.5),
          up ? P([[17, 13], [24, 3], [20, 13]], DRGW, 0.5) : P([[17, 13], [24, 14], [19, 17]], DRGW, 0.5),
          E(12, 17, 6, 5.5, DRG, 1, { light: -0.1 }), E(12, 18, 3.5, 3.5, DRGB, 2, { flat: true }),
          E(8.5, 22, 2.5, 1.6, DRG, 2.5), E(15.5, 22, 2.5, 1.6, DRG, 2.5),
          P([[6.5, 6], [6, 1], [9, 4]], DRGH, 3), P([[17.5, 6], [18, 1], [15, 4]], DRGH, 3),
          E(12, 9, 7.5, 5.5, DRG, 4, { light: -0.12 }), E(12, 12, 3.5, 2, DRGB, 5, { flat: true }),
          ...meye(8, 8, true), ...meye(15, 8, true), px(11, 11, DRG[4], 6), px(13, 11, DRG[4], 6),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 8: GRUTAS DE CRISTAL
  // =====================================================================
  D.toupeira_cristal = {
    name: 'Toupeira-Cristal', w: 46, h: 40,
    shapes: f => {
      const fur = R(238, 34, 40), bel = R(248, 28, 62), cl = R(40, 45, 86), cr1 = R(188, 78, 70), cr2 = R(290, 60, 76), ns = R(345, 75, 72), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // cristais nas costas
      const k = a ? 2 : 0;
      s.push(...crystal(12, 20, 5, 13 + k, -0.6, cr1, 0.5), ...crystal(17, 16, 5, 14 + k, -0.25, cr2, 0.6), ...crystal(23, 15, 6, 16 + k, 0.02, cr1, 0.7), ...crystal(29, 16, 5, 13 + k, 0.3, cr2, 0.6), ...crystal(34, 20, 5, 12 + k, 0.6, cr1, 0.5));
      // corpo
      s.push(E(23, 28 + b * 0.5, 16, 10.5 - b * 0.5, fur, 2), E(23, 31, 9, 6.5, bel, 3, { flat: true }));
      // garras-pá
      const cy = a ? -4 : 0;
      s.push(E(7, 30 + cy, 5.5, 4.2, cl, 4, { rot: 0.5 }), E(39, 30 + cy, 5.5, 4.2, cl, 4, { rot: -0.5 }));
      [[3, 31], [5, 34], [8, 35]].forEach(([x, y]) => s.push(SR(x, y + cy, 1, 2, cl[3], 4.2), SR(46 - x - 1, y + cy, 1, 2, cl[3], 4.2)));
      s.push(E(16, 37, 4, 2.2, cl, 4), E(30, 37, 4, 2.2, cl, 4));
      // cabeça
      s.push(E(23, 21 + hy, 12, 9, fur, 5));
      s.push(...crystal(23, 13 + hy, 3, 6, 0, cr2, 5.5));
      s.push(E(23, 25 + hy, 3.6, 2.6, ns, 6));
      const ey = 19 + hy;
      s.push(...eye(17.5, ey, 2.2, 2.8, 40, { iris: '#3a7ad0' }), ...eye(28.5, ey, 2.2, 2.8, 40, { iris: '#3a7ad0' }));
      s.push(blush(14, ey + 4, 1.8, 1), blush(32, ey + 4, 1.8, 1));
      s.push(px(22, 28 + hy, WHITE, 46), px(23, 28 + hy, WHITE, 46), px(21, 28 + hy, DARK, 45), px(24, 28 + hy, DARK, 45));
      if (a) s.push(brow(14, ey - 5, 5, 1, -1), brow(26, ey - 5, 5, 1, 1));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(238, 34, 40), cr1 = R(188, 78, 70), cr2 = R(290, 60, 76), b = f === 1 ? 1 : 0;
        return [
          ...crystal(5, 8, 2.5, 6, -0.5, cr1, 0.5), ...crystal(8, 7, 3, 7, 0, cr2, 0.6), ...crystal(11, 8, 2.5, 6, 0.5, cr1, 0.5),
          E(8, 11, 6.5, 4.5, fur, 1), E(2, 12.5 - b, 2, 1.5, R(40, 45, 86), 2), E(14, 12.5 - (1 - b), 2, 1.5, R(40, 45, 86), 2),
          E(8, 9.5 + b * 0.5, 4.5, 3.5, fur, 3), SE(8, 11 + b, 1.5, 1.1, '#ff7aa0', 4), px(6, 9 + b, DARK, 4), px(10, 9 + b, DARK, 4),
        ];
      },
    },
  };

  D.aranha_cristal = {
    name: 'Aranha-Cristal', w: 50, h: 40,
    shapes: f => {
      const cr = R(322, 70, 74), cr2 = R(300, 55, 64), lg = R(272, 45, 66), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // 8 patinhas
      const up = a ? -5 : 0;
      const legs = [[[18, 22], [9, 12 + up], [3, 19 + up]], [[18, 25], [6, 19 + up * 0.6], [1, 28]], [[19, 28], [7, 26], [3, 35]], [[20, 30], [11, 31], [9, 38]]];
      legs.forEach(([h, k, t], i) => {
        const kk = i === 3 ? [k[0], k[1] + b] : k;
        s.push(limb(h[0], h[1], kk[0], kk[1], 2.4, lg, 1), limb(kk[0], kk[1], t[0], t[1], 2, lg, 1.1), SE(t[0], t[1], 1.1, 1.1, cr[1], 1.2));
        s.push(limb(50 - h[0], h[1], 50 - kk[0], kk[1], 2.4, lg, 1), limb(50 - kk[0], kk[1], 50 - t[0], t[1], 2, lg, 1.1), SE(50 - t[0], t[1], 1.1, 1.1, cr[1], 1.2));
      });
      // abdômen de cristal facetado
      const gy = b;
      s.push(P(shift([[13, 14], [17, 6], [25, 2], [33, 6], [37, 14], [33, 21], [25, 24], [17, 21]], 0, gy), cr, 2));
      s.push(SP(shift([[19, 9], [25, 5], [31, 9], [29, 15], [21, 15]], 0, gy), cr[0], 2.2));
      s.push(SP(shift([[14, 14], [17, 7], [19, 9], [21, 15]], 0, gy), cr[1], 2.2), SP(shift([[36, 14], [33, 7], [31, 9], [29, 15]], 0, gy), cr[2], 2.2));
      s.push(SP(shift([[21, 15], [29, 15], [33, 20], [25, 23], [17, 20]], 0, gy), cr[3], 2.2), SP(shift([[14, 14], [21, 15], [17, 20]], 0, gy), cr[2], 2.2), SP(shift([[36, 14], [29, 15], [33, 20]], 0, gy), cr[3], 2.15));
      s.push(...pxs([[22, 7], [23, 7], [22, 8], [31, 12]], WHITE, 2.4));
      // cabeça
      s.push(E(25, 26 + b, 10.5, 8.5, cr2, 3));
      const ey = 26 + b;
      s.push(...eye(20.5, ey, 3, 3.8, 40, { iris: '#a040d0' }), ...eye(29.5, ey, 3, 3.8, 40, { iris: '#a040d0' }));
      s.push(SE(17, 20.5 + b, 1.3, 1.3, DARK, 40), SE(33, 20.5 + b, 1.3, 1.3, DARK, 40), px(16, 20 + b, WHITE, 42), px(32, 20 + b, WHITE, 42));
      s.push(blush(16, ey + 4.5, 1.8, 1), blush(34, ey + 4.5, 1.8, 1));
      if (a) s.push(...openMouth(25, ey + 5, 2, 1.6), px(23, ey + 7, WHITE, 46), px(27, ey + 7, WHITE, 46), brow(17, ey - 6, 5, 1, -1), brow(28, ey - 6, 5, 1, 1));
      else s.push(...catMouth(25, ey + 4), px(23, ey + 6, WHITE, 46), px(26, ey + 6, WHITE, 46));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const cr = R(322, 70, 74), cr2 = R(300, 55, 64), lg = R(272, 45, 66), b = f === 1 ? 1 : 0;
        const L = [[5, 9, 1, 6 - b], [5, 11, 0, 12], [5, 12, 1, 15 + b - 1], [11, 9, 15, 6 - (1 - b)], [11, 11, 16, 12], [11, 12, 15, 15 - b]];
        return [
          ...L.map(([x0, y0, x1, y1]) => limb(x0, y0, x1, y1, 1.2, null, 1, { solid: lg[2] })),
          E(8, 6, 4.5, 3.8, cr, 2), px(6, 4, WHITE, 2.5),
          E(8, 11, 4, 3.2, cr2, 3), ...meye(6, 10, true), ...meye(9, 10, true),
        ];
      },
    },
  };

  const VAZUL = { body: R(248, 42, 38), glow: R(186, 90, 66), wing: R(282, 50, 88), iris: '#30c0e0', browCol: '#1a1440', angry: false };
  D.vagalume_azul = {
    name: 'Vagalume Azul', w: 40, h: 38,
    shapes: f => firefly(f, VAZUL),
    map: { w: 16, h: 16, shapes: f => fireflyMap(f, VAZUL) },
  };

  D.golenzinho = {
    name: 'Golenzinho', w: 40, h: 44,
    shapes: f => {
      const st = R(255, 26, 52), st2 = R(258, 24, 40), cr1 = R(305, 62, 76), cr2 = R(192, 75, 70), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const y = b;
      // cristais no topo
      s.push(...crystal(13, 15 + y, 4, 9, -0.4, cr2, 1), ...crystal(20, 14 + y, 5, 13 + (a ? 2 : 0), 0, cr1, 1.1), ...crystal(27, 15 + y, 4, 8, 0.45, cr2, 1));
      // pernas
      s.push(Rc(11, 35, 7, 8, 2, st2, 1), Rc(22, 35, 7, 8, 2, st2, 1));
      // corpo-bloco
      s.push(P(shift([[8, 19], [12, 14], [28, 14], [32, 19], [33, 32], [28, 38], [12, 38], [7, 32]], 0, y), st, 2));
      s.push(SP(shift([[10, 19], [13, 16], [19, 16], [11, 23]], 0, y), st[0], 2.2));
      s.push(...crystal(30, 31 + y, 3, 5, 0.6, cr1, 2.4));
      // braços
      const ay = a ? -9 : 0;
      s.push(E(5, 27 + ay, 4, 5.5, st2, 3), E(35, 27 + ay, 4, 5.5, st2, 3), E(4.5, 32 + ay, 4, 3.5, st, 3.2), E(35.5, 32 + ay, 4, 3.5, st, 3.2));
      const ey = 23 + y;
      s.push(...eye(15, ey, 2.6, 3.4, 40, { iris: '#c040b0' }), ...eye(25, ey, 2.6, 3.4, 40, { iris: '#c040b0' }));
      s.push(blush(11, ey + 4, 1.8, 1), blush(29, ey + 4, 1.8, 1));
      if (a) s.push(...openMouth(20, ey + 5, 2, 1.6), brow(11, ey - 6, 6, 1, -1, 45, '#1a1430'), brow(23, ey - 6, 6, 1, 1, 45, '#1a1430'));
      else s.push(...smile(18, ey + 4, 4, '#1a1430'));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const st = R(255, 26, 52), cr1 = R(305, 62, 76), b = f === 1 ? 1 : 0;
        return [
          ...crystal(8, 5, 3, 5, 0, cr1, 0.5), ...crystal(5, 6, 2, 3, -0.4, R(192, 75, 70), 0.4),
          SR(4, 14, 3, 4 - b, st[3], 1), SR(9, 14, 3, 3 + b, st[3], 1),
          P([[3, 7], [5, 5], [11, 5], [13, 7], [13, 13], [11, 15], [5, 15], [3, 13]], st, 2), E(1.5, 11, 1.6, 2.2, st, 3), E(14.5, 11, 1.6, 2.2, st, 3),
          ...meye(5, 9, false), ...meye(10, 9, false),
        ];
      },
    },
  };

  const GOLEM_CR = { padrao: R(288, 62, 74), fogo: R(14, 88, 58), agua: R(198, 82, 62), planta: R(118, 62, 52) };
  D.golem_cristal = {
    name: 'Golem de Cristal', w: 92, h: 92, boss: true,
    shapes: (f, mood) => {
      const cr = GOLEM_CR[mood] || GOLEM_CR.padrao, st = R(248, 30, 38), st2 = R(252, 26, 50), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [], lit = a ? { light: 0.15 } : undefined;
      // cristais das costas
      s.push(...crystal(24, 36, 8, 24, -0.55, cr, 0.5, lit), ...crystal(68, 36, 8, 24, 0.55, cr, 0.5, lit));
      // pernas
      s.push(Rc(26, 70, 16, 20, 4, st, 1), Rc(50, 70, 16, 20, 4, st, 1), SR(26, 86, 16, 1, st[3], 1.2), SR(50, 86, 16, 1, st[3], 1.2));
      // corpo
      s.push(P([[18, 36 + b], [28, 28 + b], [64, 28 + b], [74, 36 + b], [76, 62], [66, 74], [26, 74], [16, 62]], st2, 2));
      s.push(SP([[22, 37 + b], [29, 31 + b], [42, 31 + b], [24, 46]], st2[0], 2.2), SP([[68, 60], [72, 50], [72, 62], [64, 71]], st2[3], 2.2));
      // núcleo
      s.push(P([[46, 40 + b], [55, 50 + b], [46, 62 + b], [37, 50 + b]], cr, 3, lit), SP([[46, 42 + b], [46, 59 + b], [39, 50 + b]], cr[0], 3.1), px(43, 47 + b, WHITE, 3.2), px(44, 46 + b, WHITE, 3.2));
      s.push(...crystal(30, 70, 4, 7, -0.3, cr, 3, lit), ...crystal(63, 69, 3, 6, 0.4, cr, 3, lit));
      // braços
      const ay = a ? -20 : 0;
      s.push(E(14, 46 + ay, 8, 12, st, 5), E(78, 46 + ay, 8, 12, st, 5));
      s.push(E(13, 63 + ay, 10, 8.5, st2, 6), E(79, 63 + ay, 10, 8.5, st2, 6));
      s.push(SR(9, 63 + ay, 1, 5, st2[3], 6.2), SR(13, 64 + ay, 1, 5, st2[3], 6.2), SR(79, 64 + ay, 1, 5, st2[3], 6.2), SR(83, 63 + ay, 1, 5, st2[3], 6.2));
      // ombreiras de cristal
      s.push(...crystal(9, 40 + ay, 6, 16, -0.55, cr, 7, lit), ...crystal(16, 37 + ay, 5, 12, -0.12, cr, 7.1, lit));
      s.push(...crystal(83, 40 + ay, 6, 16, 0.55, cr, 7, lit), ...crystal(76, 37 + ay, 5, 12, 0.12, cr, 7.1, lit));
      // cabeça
      s.push(...crystal(39, 12 + b, 5, 11, -0.35, cr, 3.5, lit), ...crystal(46, 11 + b, 6, 15, 0, cr, 3.6, lit), ...crystal(53, 12 + b, 5, 10, 0.35, cr, 3.5, lit));
      const hd = R(252, 24, 58);
      s.push(Rc(29, 9 + b, 34, 23, 8, hd, 4), SP([[33, 13 + b], [42, 12 + b], [33, 19 + b]], hd[0], 4.2));
      const ey = 21 + b;
      s.push(...eye(39, ey, 4, 5, 40, { iris: cr[1] }), ...eye(53, ey, 4, 5, 40, { iris: cr[1] }));
      s.push(brow(33, ey - 8, 8, 1, -1, 45, st[4], 2), brow(51, ey - 8, 8, 1, 1, 45, st[4], 2));
      s.push(blush(34, ey + 6, 2.2, 1.1, 38, '#ff9ac8'), blush(58, ey + 6, 2.2, 1.1, 38, '#ff9ac8'));
      if (a) s.push(...openMouth(46, ey + 7, 3, 2)); else s.push(...frown(44, ey + 6, 5, st[4]));
      if (a) s.push(...sparks([[4, 14], [88, 14], [10, 6], [82, 4], [46, 0], [30, 2], [62, 2]], cr[0]));
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const cr = GOLEM_CR.padrao, st = R(248, 30, 38), st2 = R(252, 26, 50), b = f === 1 ? 1 : 0;
        return [
          Rc(7, 18, 4, 6 - b, 1, st, 1), Rc(13, 18, 4, 5 + b, 1, st, 1),
          P([[5, 10], [8, 8], [16, 8], [19, 10], [19, 18], [16, 20], [8, 20], [5, 18]], st2, 2), P([[12, 11], [14, 14], [12, 17], [10, 14]], cr, 3),
          E(3, 14, 2.6, 4, st, 4), E(21, 14, 2.6, 4, st, 4), ...crystal(2, 11, 2.5, 5, -0.4, cr, 5), ...crystal(22, 11, 2.5, 5, 0.4, cr, 5),
          ...crystal(12, 3, 3, 4, 0, cr, 3.5), Rc(8, 2, 8, 7, 2, st2, 4), px(10, 5, cr[1], 5), px(13, 5, cr[1], 5),
        ];
      },
    },
  };

  // =====================================================================
  // SUBCHEFES
  // =====================================================================
  D.lobo_alfa = {
    name: 'Lobo Alfa', w: 66, h: 62, boss: true,
    shapes: f => {
      const fur = R(18, 48, 36), cr = R(34, 52, 80), lf = R(130, 55, 34), lf2 = R(22, 82, 52), lf3 = R(45, 85, 56), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // rabo
      s.push(E(53, 44, 6, 12, fur, 0, { rot: 0.75 }), ...leaf(57, 37, 10, 3.5, -1.0, lf2, 0.2, true));
      // corpo
      s.push(E(33, 47 + b * 0.5, 16, 12 - b * 0.5, fur, 1), E(33, 46, 8, 10, cr, 2, { flat: true }));
      s.push(Rc(22, 46, 8, 14, 3, fur, 3, { round: true }), Rc(36, 46, 8, 14, 3, fur, 3, { round: true }));
      s.push(E(26, 59, 4.5, 2.4, cr, 4), E(40, 59, 4.5, 2.4, cr, 4));
      // juba de folhas
      const cols = [lf, lf2, lf3, lf, lf2, lf3, lf, lf2, lf3, lf];
      for (let i = 0; i < 12; i++) {
        const A = Math.PI * (0.62 + 1.76 * i / 11);
        const x = 33 + Math.cos(A) * 12, y = 27 + hy + Math.sin(A) * 9.5;
        s.push(...leaf(x, y, 9, 3.6, A, cols[i % cols.length], 4.2 - Math.abs(Math.sin(A)) * 0.1, true));
      }
      // orelhas de folha
      const ear = [[22, 22], [16, 12], [15, 2], [23, 8], [28, 16]];
      s.push(P(shift(ear, 0, hy), lf, 4), P(shift(mirror(ear, 33), 0, hy), lf, 4));
      s.push(SP(shift([[22, 18], [17, 6], [18, 6], [23, 17]], 0, hy), lf[3], 4.5), SP(shift(mirror([[22, 18], [17, 6], [18, 6], [23, 17]], 33), 0, hy), lf[3], 4.5));
      // cabeça
      s.push(E(33, 26 + hy, 14, 11.5, fur, 5));
      s.push(SP(shift([[30, 15], [33, 20], [36, 15], [33, 17]], 0, hy), fur[1], 5.2));
      s.push(E(33, 32 + hy, 7.5, 5, cr, 6), SE(33, 29.5 + hy, 2.8, 1.9, DARK, 7), px(32, 28 + hy, '#8a7aa8', 8));
      const ey = 25 + hy;
      s.push(...eye(26, ey, 3.2, 4, 40, { iris: '#e0a020' }), ...eye(40, ey, 3.2, 4, 40, { iris: '#e0a020' }));
      s.push(brow(21, ey - 7, 8, 1, -1, 45, '#2a1408', 2), brow(37, ey - 7, 8, 1, 1, 45, '#2a1408', 2));
      s.push(blush(21, ey + 5, 2.2, 1.1), blush(45, ey + 5, 2.2, 1.1));
      if (a) s.push(...openMouth(33, 35 + hy, 3.2, 2.4), px(30, 33 + hy, WHITE, 46), px(36, 33 + hy, WHITE, 46));
      else s.push(...catMouth(33, 33 + hy), px(35, 34 + hy, WHITE, 46));
      return s;
    },
    map: {
      w: 20, h: 20, shapes: f => {
        const fur = R(18, 48, 36), cr = R(34, 52, 80), lf = R(130, 55, 34), lf2 = R(22, 82, 52), b = f === 1 ? 1 : 0;
        return [
          E(17, 13, 2.5, 4, lf2, 0, { rot: 0.5 }),
          E(10, 15, 6, 4, fur, 1), Rc(5.5, 15, 3, 5 - b, 1, fur, 2), Rc(11.5, 15, 3, 4 + b, 1, fur, 2),
          E(10, 10 + b, 7.5, 5, lf2, 2.5), E(6, 11 + b, 3, 3, lf, 2.6), E(14, 11 + b, 3, 3, lf, 2.6),
          P([[5, 7 + b], [3, 0 + b], [8, 4 + b]], lf, 3), P([[15, 7 + b], [17, 0 + b], [12, 4 + b]], lf, 3),
          E(10, 8 + b, 5.5, 4.5, fur, 4), E(10, 10 + b, 2.5, 1.7, cr, 5), px(9, 9 + b, DARK, 6), px(10, 9 + b, DARK, 6),
          ...meye(7, 7 + b, false), ...meye(12, 7 + b, false), px(6, 6 + b, DARK), px(13, 6 + b, DARK),
        ];
      },
    },
  };

  D.tubarao_bolha = {
    name: 'Tubarão-Bolha', w: 64, h: 64, boss: true,
    shapes: f => {
      const bub = R(188, 60, 86), sh = R(212, 58, 56), bel = R(205, 35, 94), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // bolha
      s.push(E(32, 33, 29 + b * 0.5, 29 - b * 0.5, bub, 0, { flat: true, light: 0.2 }));
      s.push(SP([[10, 22], [14, 13], [21, 8], [17, 14], [13, 22]], WHITE, 0.3), SE(12, 27, 1.2, 1.6, WHITE, 0.3), SE(50, 50, 2.5, 1.2, bub[0], 0.3, { rot: -0.7 }));
      s.push(SE(47, 14, 2, 2, bub[0], 0.3), SE(52, 19, 1.2, 1.2, bub[0], 0.3), SE(9, 44, 1.5, 1.5, bub[0], 0.3));
      const y = b;
      // nadadeiras
      s.push(P(shift([[27, 24], [33, 11], [39, 24]], 0, y), sh, 2), SP(shift([[31, 22], [33, 15], [34, 22]], 0, y), sh[1], 2.1));
      s.push(P([[46, 34], [57, 24], [55, 36], [58, 47], [46, 40]], sh, 1.5));
      s.push(P(shift([[17, 38], [7, 45], [19, 45]], 0, y), sh, 4), P(shift([[47, 38], [57, 45], [45, 45]], 0, y), sh, 4));
      // corpo
      s.push(E(32, 36 + y, 17, 13, sh, 3), E(32, 42 + y, 12, 7, bel, 3.5, { flat: true }));
      [[16, 33], [17, 36], [18, 39]].forEach(([x, yy]) => s.push(SR(x, yy + y, 2, 1, sh[3], 3.6), SR(64 - x - 2, yy + y, 2, 1, sh[3], 3.6)));
      const ey = 32 + y;
      s.push(...eye(25, ey, 3, 3.8, 40, { iris: '#2a6ad0' }), ...eye(39, ey, 3, 3.8, 40, { iris: '#2a6ad0' }));
      s.push(blush(20, ey + 5, 2, 1.1), blush(44, ey + 5, 2, 1.1));
      if (a) {
        s.push(SE(32, ey + 8, 6, 3.5, MOUTH, 44), SE(32, ey + 9.5, 3.5, 1.6, TONGUE, 45));
        [27, 30, 33, 36].forEach(x => s.push(SP([[x - 0.5, ey + 5], [x + 2, ey + 5], [x + 0.75, ey + 7.5]], WHITE, 46)));
        s.push(brow(20, ey - 7, 6, 1, -1, 45, '#14204a'), brow(34, ey - 7, 6, 1, 1, 45, '#14204a'));
      } else {
        s.push(SP([[24, ey + 6], [40, ey + 6], [37, ey + 8], [27, ey + 8]], MOUTH, 44));
        [26, 29, 32, 35].forEach(x => s.push(SP([[x, ey + 6], [x + 3, ey + 6], [x + 1.5, ey + 8]], WHITE, 45)));
      }
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const bub = R(188, 60, 86), sh = R(212, 58, 56), b = f === 1 ? 1 : 0;
        return [
          E(8, 8, 7.5 + b * 0.3, 7.5, bub, 0, { flat: true, light: 0.2 }), px(4, 4, WHITE, 0.5), px(3, 5, WHITE, 0.5),
          P([[7, 5], [8, 2], [10, 5]], sh, 1), P([[11, 8], [14, 6], [13, 11]], sh, 1),
          E(8, 9, 4.5, 3.5, sh, 2), SR(5, 11, 6, 1, WHITE, 3), px(6, 8, DARK, 3), px(10, 8, DARK, 3),
        ];
      },
    },
  };

  D.escaravelho_rei = {
    name: 'Escaravelho Rei', w: 64, h: 60, boss: true,
    shapes: f => {
      const sh = R(174, 72, 40), gd = PAL.ouro, bd = R(258, 32, 42), lp = R(226, 72, 48), sun = R(40, 95, 62), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // disco solar erguido
      const sy = a ? -2 : 0;
      s.push(E(32, 14 + sy, 10, 10, sun, 0.2, { light: 0.15 }), E(32, 14 + sy, 6, 6, R(48, 100, 75), 0.3, { flat: true, light: 0.2, noInner: true }));
      for (let i = 0; i < 8; i++) { const t = Math.PI * 2 * i / 8 + 0.2; s.push(SP([[32 + Math.cos(t - 0.18) * 10, 14 + sy + Math.sin(t - 0.18) * 10], [32 + Math.cos(t) * 13.5, 14 + sy + Math.sin(t) * 13.5], [32 + Math.cos(t + 0.18) * 10, 14 + sy + Math.sin(t + 0.18) * 10]], sun[1], 0.1)); }
      // patinhas segurando o sol e de apoio
      s.push(limb(20, 30, 16, 18 + sy, 2.6, bd, 1), limb(44, 30, 48, 18 + sy, 2.6, bd, 1));
      [[16, 40, 7, 46], [17, 46, 10, 56], [46, 40, 57, 46], [45, 46, 54, 56]].forEach(([x0, y0, x1, y1]) => s.push(limb(x0, y0, x1, y1 - (a ? 2 : 0), 2.6, bd, 1)));
      // casco com borda dourada
      s.push(E(32, 34 + b * 0.5, 23, 17 - b * 0.5, gd, 1.8), E(32, 34 + b * 0.5, 21, 15 - b * 0.5, sh, 2));
      s.push(SR(31, 20 + b, 2, 28, gd[2], 2.3));
      s.push(SE(22, 27 + b, 4.5, 2.2, sh[0], 2.2, { rot: -0.5 }));
      [[20, 36], [44, 36], [24, 42], [40, 42]].forEach(([x, y]) => s.push(SE(x, y + b, 2.2, 1.8, gd[1], 2.4), px(x, y + b, lp[1], 2.5)));
      // cabeça
      s.push(E(32, 47, 13, 9, bd, 5));
      s.push(SP([[24, 51], [21, 54], [25, 53]], gd[1], 5.5), SP([[40, 51], [43, 54], [39, 53]], gd[1], 5.5));
      // coroa
      const cy = 37 + b;
      s.push(P([[23, cy + 4], [23, cy - 3], [27, cy + 1], [32, cy - 5], [37, cy + 1], [41, cy - 3], [41, cy + 4]], gd, 6));
      s.push(SE(32, cy, 1.6, 1.6, lp[1], 6.5), SE(26, cy + 2, 1, 1, '#e04060', 6.5), SE(38, cy + 2, 1, 1, '#e04060', 6.5), px(31, cy - 1, WHITE, 6.6));
      const ey = 48;
      s.push(...eye(26.5, ey, 3, 3.6, 40, { iris: '#30c0c0' }), ...eye(37.5, ey, 3, 3.6, 40, { iris: '#30c0c0' }));
      s.push(brow(22, ey - 6, 6, 1, -1, 45, '#100a20'), brow(36, ey - 6, 6, 1, 1, 45, '#100a20'));
      s.push(blush(21.5, ey + 4, 1.8, 1), blush(42.5, ey + 4, 1.8, 1));
      if (a) s.push(...openMouth(32, ey + 5, 2.4, 1.8)); else s.push(...smile(30, ey + 4, 5, '#100a20'));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const sh = R(174, 72, 40), gd = PAL.ouro, bd = R(255, 34, 30), b = f === 1 ? 1 : 0;
        return [
          E(8, 3, 3, 3, R(40, 95, 62), 0, { light: 0.2 }),
          limb(4, 10, 1, 13 - b, 1.2, null, 1, { solid: bd[2] }), limb(12, 10, 15, 13 - (1 - b), 1.2, null, 1, { solid: bd[2] }),
          E(8, 10, 6.5, 5, gd, 1.8), E(8, 10, 5.5, 4, sh, 2), SR(7.5, 6, 1, 7, gd[2], 2.5),
          E(8, 14.5, 3.5, 2.5, bd, 3), P([[5, 13], [5, 11], [6.5, 12], [8, 10.5], [9.5, 12], [11, 11], [11, 13]], gd, 4),
          px(6, 15, '#30c0c0', 5), px(10, 15, '#30c0c0', 5),
        ];
      },
    },
  };

  D.lince_neve = {
    name: 'Lince-Neve', w: 64, h: 62, boss: true,
    shapes: f => {
      const fur = R(208, 30, 92), sp = R(214, 32, 74), cr = R(40, 25, 97), tuft = R(235, 30, 28), sc = R(342, 68, 60), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // rabo curto
      s.push(E(49, 50, 5, 8, fur, 0, { rot: 0.85 }), E(54, 45, 3, 3, tuft, 0.1));
      // corpo
      s.push(E(32, 48 + b * 0.5, 14, 12 - b * 0.5, fur, 1), E(32, 44, 7, 5.5, cr, 2, { flat: true }));
      [[22, 44], [42, 46], [24, 52]].forEach(([x, y]) => s.push(SE(x, y, 1.6, 1.3, sp[2], 1.5)));
      const py = a ? -2 : 0;
      s.push(Rc(23, 47 + py, 7, 12, 3, fur, 3, { round: true }), Rc(34, 47 + py, 7, 12, 3, fur, 3, { round: true }));
      s.push(E(26.5, 59, 5, 2.6, fur, 4), E(37.5, 59, 5, 2.6, fur, 4));
      [[25, 59], [27, 59], [36, 59], [38, 59]].forEach(([x, y]) => s.push(SR(x, y, 1, 2, sp[3], 4.2)));
      // orelhas com pincel
      s.push(P(shift([[20, 22], [19, 6], [29, 15]], 0, hy), fur, 4), P(shift([[44, 22], [45, 6], [35, 15]], 0, hy), fur, 4));
      s.push(SP(shift([[21, 19], [20.5, 10], [26, 15]], 0, hy), '#ffb0c8', 4.5), SP(shift([[43, 19], [43.5, 10], [38, 15]], 0, hy), '#ffb0c8', 4.5));
      s.push(limb(19, 7 + hy, 18, 2 + hy, 1.4, null, 4.6, { solid: tuft[2] }), limb(45, 7 + hy, 46, 2 + hy, 1.4, null, 4.6, { solid: tuft[2] }));
      // juba das bochechas
      const ruff = [[20, 24], [13, 32], [18, 31], [14, 37], [21, 34], [22, 38], [26, 34]];
      s.push(P(shift(ruff, 0, hy), fur, 4.8), P(shift(mirror(ruff, 32), 0, hy), fur, 4.8));
      // cabeça
      s.push(E(32, 26 + hy, 14, 11.5, fur, 5));
      s.push(...[[28, 17], [32, 16], [36, 17]].map(([x, y]) => SE(x, y + hy, 1.2, 1.6, sp[2], 5.2)));
      s.push(E(32, 31.5 + hy, 6.5, 4.5, cr, 6), SP(shift([[30, 29], [34, 29], [32, 31]], 0, hy), '#ff7aa0', 7));
      const ey = 25 + hy;
      s.push(...eye(25.5, ey, 3.2, 4, 40, { iris: '#30a0e0' }), ...eye(38.5, ey, 3.2, 4, 40, { iris: '#30a0e0' }));
      s.push(brow(20, ey - 7, 7, 1, -1, 45, '#2a3060'), brow(37, ey - 7, 7, 1, 1, 45, '#2a3060'));
      s.push(blush(20.5, ey + 5, 2, 1.1), blush(43.5, ey + 5, 2, 1.1));
      if (a) s.push(...openMouth(32, 34.5 + hy, 2.8, 2.2), px(29, 33 + hy, WHITE, 46), px(35, 33 + hy, WHITE, 46));
      else s.push(...catMouth(32, 32 + hy));
      // cachecol
      s.push(Rc(19, 36 + hy, 26, 5, 2, sc, 8), P([[38, 39 + hy], [44, 39 + hy], [45, 49 + hy], [40, 48 + hy]], sc, 7.9));
      s.push(SR(20, 37 + hy, 24, 1, sc[1], 8.1), SR(40, 46 + hy, 5, 1, WHITE, 8));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const fur = R(208, 30, 92), sc = R(342, 68, 60), tuft = R(235, 30, 28), b = f === 1 ? 1 : 0;
        return [
          E(13.5, 12, 2, 3, fur, 0, { rot: 0.6 }),
          E(8, 13, 5, 3.5, fur, 1), Rc(4.5, 13, 2.5, 5 - b, 1, fur, 2), Rc(9, 13, 2.5, 4 + b, 1, fur, 2),
          P([[4, 6 + b], [3, 0 + b], [7, 3 + b]], fur, 3), P([[12, 6 + b], [13, 0 + b], [9, 3 + b]], fur, 3), px(3, 0 + b, tuft[2], 3.5), px(12, 0 + b, tuft[2], 3.5),
          E(8, 7 + b, 5.5, 4.5, fur, 4), SR(3, 10 + b, 10, 2, sc[2], 5), px(7, 8 + b, '#ff7aa0', 6), px(8, 8 + b, '#ff7aa0', 6),
          ...meye(5, 6 + b, false), ...meye(10, 6 + b, false),
        ];
      },
    },
  };

  // =====================================================================
  // NPCs (mapa 16x24 + retrato 32x32)
  // =====================================================================
  const SKIN = ['#ffeedd', '#ffe0c8', '#f5b894', '#d08868', '#8a4a3a'];
  const SKIN3 = ['#e0a478', '#c98c62', '#a8703e', '#7a4a2a', '#4a2a18'];

  D.sabia = {
    name: 'Sábia do Pântano', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, sh = R(98, 38, 36), sk = R(80, 35, 62), pl = R(48, 45, 72), sw = R(280, 32, 48), wd = R(28, 45, 36);
        return [
          ...feet(f, sk, 21, 4, 8, 3),
          E(7, 14, 6.5, 7, sh, 1), SE(2, 12, 1.4, 1.4, sh[1], 1.5), SE(2.5, 17, 1.2, 1.2, sh[1], 1.5),
          Rc(3, 11, 8, 10, 3, pl, 3), SR(4, 15, 6, 1, pl[3], 3.2), SR(4, 18, 6, 1, pl[3], 3.2),
          P([[2, 10], [12, 10], [11, 14], [7, 16], [3, 14]], sw, 4), px(7, 13, PAL.ouro[1], 4.5),
          limb(13.5, 22, 13.5, 5, 1.2, wd, 2), SR(12, 4, 4, 1, wd[2], 5), Rc(12, 5, 4, 5, 1, R(46, 100, 66), 5, { light: 0.25 }), px(13, 6, '#fff6c0', 5.5),
          E(12, 14, 1.6, 2, sk, 4.5),
          E(7, 7 + b, 4.5, 3.8, sk, 5), SE(6, 3.5 + b, 3, 1.2, R(110, 50, 40)[1], 5.5),
          SR(4, 7 + b, 2, 1, DARK, 6), SR(8, 7 + b, 2, 1, DARK, 6), SR(4, 6 + b, 2, 1, WHITE, 6), SR(8, 6 + b, 2, 1, WHITE, 6), px(6, 9 + b, sk[4], 6), px(7, 9 + b, sk[4], 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sh = R(98, 38, 36), sk = R(80, 35, 62), sw = R(280, 32, 48), ms = R(110, 50, 40);
        return [
          E(16, 31, 15, 8, sh, 1), SE(4, 28, 2.4, 2, sh[1], 1.5), SE(28, 28, 2.4, 2, sh[1], 1.5),
          P([[4, 26], [28, 26], [24, 32], [8, 32]], sw, 2), SE(16, 28, 1.6, 1.6, PAL.ouro[1], 2.5),
          E(15, 15, 9.5, 9, sk, 3), ...[[10, 22], [20, 22]].map(([x, y]) => SR(x, y, 2, 1, sk[3], 3.5)),
          E(14, 6.5, 7, 2.6, ms, 4), SE(10, 5.5, 2, 1, ms[0], 4.2), px(18, 4, '#ff8ac0', 4.5), px(19, 4, '#ff8ac0', 4.5),
          ...closedEye(9, 15, 5, true, DARK), ...closedEye(16, 15, 5, true, DARK),
          SR(8, 12, 5, 1, WHITE, 42), SR(16, 12, 5, 1, WHITE, 42), SR(7, 11, 2, 1, WHITE, 42), SR(20, 11, 2, 1, WHITE, 42),
          ...smile(12, 20, 5, sk[4]), blush(8, 18, 1.6, 1), blush(22, 18, 1.6, 1),
          limb(28, 32, 28, 15, 1.4, R(28, 45, 36), 5), Rc(25, 15, 6, 7, 2, R(46, 100, 66), 6, { light: 0.25 }), SR(25, 14, 6, 1, R(28, 45, 36)[2], 6.5), SE(28, 18, 1.2, 1.6, '#fff6c0', 6.6),
        ];
      },
    },
  };

  D.ferreira_lava = {
    name: 'Ferreira Tatu', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, sh = R(18, 42, 52), sk = R(22, 48, 72), ap = R(26, 50, 34), bd = R(352, 75, 52), hm = R(220, 15, 60);
        return [
          ...feet(f, sk, 21, 4, 9, 3),
          E(8, 15, 6, 6.5, sh, 2), ...[11, 14, 17].map(y => SR(2, y, 12, 1, sh[3], 2.5)),
          Rc(4, 13, 8, 9, 2, ap, 3), SR(4, 13, 8, 1, ap[1], 3.5), SR(6, 17, 4, 2, ap[3], 3.5),
          E(2, 15, 1.6, 3.5, sk, 4), limb(14, 17, 14, 9, 1.4, R(28, 45, 40), 4), Rc(12, 6, 5, 3, 0, hm, 5), px(12, 7, '#ff9a3a', 5.5), px(16, 7, '#ff9a3a', 5.5),
          P([[4, 6 + b], [3, 2 + b], [6, 5 + b]], sh, 4.5), P([[12, 6 + b], [13, 2 + b], [10, 5 + b]], sh, 4.5),
          E(8, 8 + b, 4.5, 4, sh, 5), E(8, 10 + b, 2.5, 2, sk, 6), SP([[3, 6 + b], [8, 4 + b], [13, 6 + b], [8, 7 + b]], bd[2], 6.5), px(12, 7 + b, bd[3], 6.6),
          px(6, 8 + b, DARK, 7), px(9, 8 + b, DARK, 7), px(5, 7 + b, DARK, 7), px(10, 7 + b, DARK, 7), px(7, 11 + b, '#ff7aa0', 7), px(8, 11 + b, '#ff7aa0', 7),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sh = R(18, 42, 52), sk = R(22, 48, 72), ap = R(26, 50, 34), bd = R(352, 75, 52);
        return [
          E(16, 32, 14, 8, sh, 1), Rc(9, 26, 14, 6, 2, ap, 2), SR(9, 26, 14, 1, ap[1], 2.5),
          P([[7, 12], [4, 2], [12, 8]], sk, 2), P([[25, 12], [28, 2], [20, 8]], sk, 2),
          E(16, 16, 10, 9, sh, 3), ...[13].map(y => SR(7, y, 18, 1, sh[3], 3.5)),
          P([[5, 11], [16, 6], [27, 11], [16, 10]], bd, 4), SE(26, 12, 2, 1.6, bd[2], 4.1), P([[26, 12], [30, 16], [27, 16]], bd, 3.9), SE(12, 8.5, 1, 1, WHITE, 4.2), SE(20, 8.5, 1, 1, WHITE, 4.2),
          E(16, 21, 6, 4.5, sk, 4), SE(16, 19.5, 2, 1.4, '#ff7aa0', 5),
          ...eye(11.5, 16, 2.2, 2.8, 40, { iris: '#a04010' }), ...eye(20.5, 16, 2.2, 2.8, 40, { iris: '#a04010' }),
          ...pxs([[9, 13], [10, 13], [22, 13], [23, 13]], DARK, 45),
          ...smile(14, 23, 4, '#4a2a2a'), blush(8, 20, 1.6, 1), blush(24, 20, 1.6, 1), SE(7, 23, 1, 0.8, '#5a3a3a', 46),
        ];
      },
    },
  };

  D.toupeira_mae = {
    name: 'Mamãe Toupeira', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(270, 22, 40), cl = R(35, 40, 82), ap = R(340, 55, 78), sc = R(48, 80, 64);
        return [
          ...feet(f, cl, 21, 4, 9, 3),
          E(8, 16, 6.5, 6, fur, 2), Rc(4, 13, 8, 9, 2, ap, 3), SR(4, 13, 8, 1, ap[0], 3.5), px(6, 16, WHITE, 4), px(9, 18, WHITE, 4), px(7, 19, '#ffd84a', 4),
          E(1.5, 16, 1.8, 1.6, cl, 4), E(14.5, 16, 1.8, 1.6, cl, 4),
          E(8, 8 + b, 5.5, 4.5, fur, 5), P([[2, 6 + b], [8, 2 + b], [14, 6 + b], [13, 8 + b], [3, 8 + b]], sc, 6), px(12, 4 + b, '#ff7aa0', 6.5), px(11, 4 + b, '#ff7aa0', 6.5),
          SE(5.5, 9 + b, 1.8, 1.8, '#c8a040', 7), SE(10.5, 9 + b, 1.8, 1.8, '#c8a040', 7), px(5, 9 + b, '#e8f4ff', 7.5), px(10, 9 + b, '#e8f4ff', 7.5), px(6, 9 + b, '#e8f4ff', 7.5), px(11, 9 + b, '#e8f4ff', 7.5),
          px(8, 9 + b, '#c8a040', 7), SE(8, 11.5 + b, 1.4, 1, '#ff7aa0', 7),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(270, 22, 40), ap = R(340, 55, 78), gl = R(42, 60, 52), sc = R(48, 80, 64);
        return [
          E(16, 31, 13, 8, fur, 1), Rc(9, 26, 14, 6, 2, ap, 2), SE(13, 28, 1, 1, WHITE, 2.5), SE(19, 29, 1, 1, WHITE, 2.5),
          E(16, 17, 11, 10, fur, 2),
          P([[4, 13], [9, 5], [16, 3], [23, 5], [28, 13], [24, 11], [8, 11]], sc, 3), SE(24, 6, 2, 2, '#ff7aa0', 3.5), px(24, 6, '#fff0a0', 3.6),
          SE(10.5, 16, 5, 5, gl[2], 3), SE(21.5, 16, 5, 5, gl[2], 3), SE(10.5, 16, 3.6, 3.6, '#dff0ff', 4), SE(21.5, 16, 3.6, 3.6, '#dff0ff', 4), SR(14, 15, 4, 2, gl[2], 3),
          SE(10.5, 16.5, 1.3, 1.6, DARK, 5), SE(21.5, 16.5, 1.3, 1.6, DARK, 5), px(10, 15, WHITE, 6), px(21, 15, WHITE, 6), px(8, 13, WHITE, 6), px(19, 13, WHITE, 6),
          E(16, 23, 3.5, 2.5, R(345, 70, 72), 5), ...smile(14, 26, 4, '#140e22'), blush(6, 21, 1.6, 1), blush(26, 21, 1.6, 1),
        ];
      },
    },
  };

  D.pescador = {
    name: 'Gato Pescador', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(30, 80, 60), cr = R(38, 50, 92), vs = R(212, 55, 46), hat = R(46, 70, 72), wd = R(28, 45, 40);
        return [
          ...feet(f, fur, 21, 4, 9, 3),
          limb(1, 23, 1, 2, 1, wd, 1), SR(0, 2, 1, 14, '#e8f0ff', 0.5, { noOutline: true }),
          E(14, 18, 1.5, 3.5, fur, 1.5, { rot: 0.4 }),
          E(8, 16, 5.5, 5.5, cr, 2), Rc(3, 13, 10, 7, 2, vs, 3), SR(7, 13, 2, 7, cr[1], 3.2), px(4, 16, vs[0], 3.5),
          E(2.5, 15, 1.6, 3, fur, 4), E(13.5, 15, 1.6, 3.5, fur, 4),
          P([[4, 7 + b], [3, 2 + b], [7, 5 + b]], fur, 4.5), P([[12, 7 + b], [13, 2 + b], [9, 5 + b]], fur, 4.5),
          E(8, 9 + b, 5, 4, fur, 5), E(8, 11 + b, 2.5, 1.5, cr, 5.5), SR(6, 6 + b, 1, 2, fur[3], 5.6), SR(9, 6 + b, 1, 2, fur[3], 5.6),
          E(8, 5 + b, 7.5, 1.6, hat, 6), E(8, 3.5 + b, 4, 2.5, hat, 6.2), SR(4, 4 + b, 8, 1, '#d03a3a', 6.4),
          ...meye(5, 8 + b, false), ...meye(10, 8 + b, false), px(7, 10 + b, '#ff7aa0', 7), px(8, 10 + b, '#ff7aa0', 7),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(30, 80, 60), cr = R(38, 50, 92), vs = R(212, 55, 46), hat = R(46, 70, 72);
        return [
          E(16, 32, 14, 7, vs, 1), SP([[12, 26], [20, 26], [16, 32]], cr[1], 1.5),
          P([[6, 15], [5, 4], [13, 10]], fur, 2), P([[26, 15], [27, 4], [19, 10]], fur, 2), SP([[7, 12], [6.5, 7], [11, 10]], '#ffb0c4', 2.5), SP([[25, 12], [25.5, 7], [21, 10]], '#ffb0c4', 2.5),
          E(16, 18, 11, 9, fur, 3), ...[[13, 10], [16, 9.5], [19, 10]].map(([x, y]) => SR(x, y, 1, 3, fur[3], 3.5)),
          E(16, 23, 5.5, 3.5, cr, 4), SE(16, 21, 1.6, 1.1, '#ff7aa0', 5), ...catMouth(16, 22.5),
          ...eye(11, 18, 2.4, 3, 40, { iris: '#3a9a3a' }), ...eye(21, 18, 2.4, 3, 40, { iris: '#3a9a3a' }),
          ...pxs([[3, 21], [4, 21], [5, 21], [27, 21], [28, 21], [29, 21], [3, 23], [4, 22], [28, 22], [29, 23]], fur[4], 45),
          blush(8, 22, 1.6, 1), blush(24, 22, 1.6, 1),
          E(16, 9, 15, 3, hat, 6), E(16, 6, 8, 4.5, hat, 6.2), SR(8, 7, 16, 2, '#d03a3a', 6.4), ...[[5, 9], [10, 10], [22, 10], [27, 9]].map(([x, y]) => px(x, y, hat[3], 6.5)),
        ];
      },
    },
  };

  D.menino_lanterna = {
    name: 'Menino da Lanterna', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, coat = R(50, 90, 62), boot = R(140, 45, 36), hair = R(250, 25, 22);
        return [
          Rc(4, 20 - (f === 1 ? 1 : 0), 3, 4, 1, boot, 1), Rc(9, 20 - (f === 1 ? 0 : 1), 3, 4, 1, boot, 1),
          P([[3, 21], [5, 12], [11, 12], [13, 21]], coat, 2), SR(7.5, 13, 1, 8, coat[3], 2.5), px(6, 15, WHITE, 2.6), px(6, 18, WHITE, 2.6),
          E(2.5, 15, 1.5, 3, coat, 3), E(13.5, 14, 1.5, 2.5, coat, 3),
          limb(14, 13, 15, 16, 0.8, null, 3.5, { solid: '#5a4030' }), Rc(13, 16, 3, 4, 1, R(46, 100, 66), 4, { light: 0.25 }), px(14, 17, '#fff6c0', 4.5),
          E(8, 8 + b, 4.5, 4.2, SKIN3, 4.5), P([[3, 8 + b], [4, 3 + b], [8, 1.5 + b], [12, 3 + b], [13, 8 + b], [11, 6 + b], [5, 6 + b]], coat, 5),
          px(6, 6 + b, hair[2], 5.5), px(7, 6 + b, hair[2], 5.5), px(9, 6 + b, hair[2], 5.5),
          ...meye(5, 8 + b, true), ...meye(9, 8 + b, true), px(7, 11 + b, SKIN3[4], 6), px(8, 11 + b, SKIN3[4], 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const coat = R(50, 90, 62), hair = R(250, 25, 22);
        return [
          E(16, 32, 13, 7, coat, 1), SR(15, 26, 2, 6, coat[3], 1.5),
          E(16, 17, 9.5, 9.5, SKIN3, 3),
          P([[5, 22], [4, 12], [8, 5], [16, 2], [24, 5], [28, 12], [27, 22], [25, 13], [20, 9], [12, 9], [7, 13]], coat, 4),
          P([[9, 13], [12, 9], [16, 10], [20, 9], [23, 13], [19, 11], [16, 13], [13, 11]], hair, 4.5),
          ...eye(12, 18, 2.4, 3, 40, { iris: '#6a3a10' }), ...eye(20, 18, 2.4, 3, 40, { iris: '#6a3a10' }),
          ...pxs([[10, 22], [11, 23], [21, 22], [22, 23], [10, 24]], SKIN3[3], 42),
          ...smile(14, 23, 5, SKIN3[4]), blush(8, 22, 1.6, 1), blush(24, 22, 1.6, 1),
          Rc(25, 22, 6, 8, 2, R(46, 100, 66), 6, { light: 0.25 }), SR(25, 21, 6, 1, '#5a4030', 6.5), SE(28, 25, 1.2, 1.6, '#fff6c0', 6.6),
        ];
      },
    },
  };

  D.princesa_nuvem = {
    name: 'Princesa Nuvem', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, cl = R(250, 32, 93), hr = R(282, 50, 74), gd = PAL.ouro;
        return [
          E(4, 21, 3.5, 2.5, cl, 1), E(12, 21, 3.5, 2.5, cl, 1), E(8, 22, 4, 2, cl, 1.2),
          P([[3, 21], [5, 12], [11, 12], [13, 21]], cl, 2), E(8, 17, 3, 2, cl, 2.5), SR(5, 13, 6, 1, R(330, 60, 82)[1], 3),
          E(2.5, 15, 1.4, 3, SKIN, 3), E(13.5, 15, 1.4, 3, SKIN, 3),
          E(8, 9 + b, 6, 6, hr, 3.5), Rc(2.5, 9 + b, 3, 8, 1, hr, 3.6), Rc(10.5, 9 + b, 3, 8, 1, hr, 3.6),
          E(8, 9 + b, 4.2, 4, SKIN, 4.5), P([[3.5, 8 + b], [5, 5 + b], [8, 4 + b], [11, 5 + b], [12.5, 8 + b], [10, 6.5 + b], [6, 6.5 + b]], hr, 5),
          P([[5, 4 + b], [5, 1 + b], [6.5, 2.5 + b], [8, 0.5 + b], [9.5, 2.5 + b], [11, 1 + b], [11, 4 + b]], gd, 6), px(8, 2 + b, '#ff7aa0', 6.5),
          ...meye(5, 9 + b, true), ...meye(9, 9 + b, true), px(4, 11 + b, BLUSH, 6), px(11, 11 + b, BLUSH, 6), px(7, 12 + b, '#d05070', 6), px(8, 12 + b, '#d05070', 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const cl = R(250, 32, 93), hr = R(282, 50, 74), gd = PAL.ouro;
        return [
          E(16, 18, 13, 12, hr, 1), Rc(3, 18, 7, 14, 3, hr, 1.1), Rc(22, 18, 7, 14, 3, hr, 1.1),
          ...puff(10, 30, 4, cl, 2), ...puff(22, 30, 4, cl, 2), E(16, 29, 6, 4, cl, 2.1),
          E(16, 18, 8.5, 8.5, SKIN, 3),
          P([[7, 16], [9, 10], [16, 8], [23, 10], [25, 16], [21, 12], [16, 13], [11, 12]], hr, 4),
          P([[9, 9], [9, 3], [12, 6], [16, 1], [20, 6], [23, 3], [23, 9]], gd, 5), SE(16, 6, 1.6, 1.6, '#ff7aa0', 5.5), px(12, 7, '#9ad0ff', 5.5), px(20, 7, '#9ad0ff', 5.5),
          ...eye(12, 18, 2.4, 3.2, 40, { iris: '#8a50d0' }), ...eye(20, 18, 2.4, 3.2, 40, { iris: '#8a50d0' }),
          px(9, 15, DARK, 42), px(23, 15, DARK, 42),
          ...smile(14, 23, 4, '#c04060'), blush(9, 22, 2, 1.1), blush(23, 22, 2, 1.1),
        ];
      },
    },
  };

  D.cientista_coruja = {
    name: 'Cientista Coruja', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, fe = R(28, 42, 46), fc = R(38, 50, 84), coat = R(215, 18, 95), bk = PAL.ouro;
        return [
          px(5, 23, '#f0a030', 1), px(6, 23 - (f ? 1 : 0), '#f0a030', 1), px(9, 23 - (f ? 0 : 1), '#f0a030', 1), px(10, 23, '#f0a030', 1),
          Rc(3, 12, 10, 11, 2, coat, 2), SR(7.5, 14, 1, 9, coat[3], 2.5), SP([[6, 12], [8, 15], [10, 12]], fe[2], 2.6), px(4, 17, '#4a8ad0', 3), px(4, 18, '#4a8ad0', 3),
          E(2.5, 16, 1.6, 3.5, coat, 3), E(13.5, 15, 1.6, 3, coat, 3),
          Rc(13, 12, 3, 4, 1, R(130, 70, 60), 4, { light: 0.2 }), SR(13.5, 10.5, 2, 1.5, '#e8f0ff', 4), px(14, 13, WHITE, 4.5),
          P([[3, 5 + b], [4, 1 + b], [6, 4 + b]], fe, 4.5), P([[13, 5 + b], [12, 1 + b], [10, 4 + b]], fe, 4.5),
          E(8, 7.5 + b, 5.5, 5, fe, 5), E(5.8, 7.5 + b, 2.5, 2.5, fc, 5.5), E(10.2, 7.5 + b, 2.5, 2.5, fc, 5.5),
          SE(5.8, 7.5 + b, 2.3, 2.3, '#c8a040', 5.6), SE(10.2, 7.5 + b, 2.3, 2.3, '#c8a040', 5.6), SE(5.8, 7.5 + b, 1.6, 1.6, '#e8f4ff', 5.7), SE(10.2, 7.5 + b, 1.6, 1.6, '#e8f4ff', 5.7),
          px(6, 8 + b, DARK, 6), px(10, 8 + b, DARK, 6), SP([[7, 10 + b], [9, 10 + b], [8, 12 + b]], bk[1], 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fe = R(28, 42, 46), fc = R(38, 50, 84), coat = R(215, 18, 95), bk = PAL.ouro, gl = R(42, 60, 52);
        return [
          E(16, 32, 14, 7, coat, 1), SP([[12, 26], [16, 31], [20, 26]], fe[2], 1.5), SR(5, 29, 3, 1, '#4a8ad0', 1.6),
          P([[5, 10], [6, 2], [12, 7]], fe, 2), P([[27, 10], [26, 2], [20, 7]], fe, 2),
          E(16, 17, 12, 10.5, fe, 3), E(11, 16, 5.5, 5.5, fc, 3.5), E(21, 16, 5.5, 5.5, fc, 3.5),
          SE(11, 16, 5, 5, gl[2], 3.6), SE(21, 16, 5, 5, gl[2], 3.6), SE(11, 16, 3.8, 3.8, '#e8f4ff', 3.7), SE(21, 16, 3.8, 3.8, '#e8f4ff', 3.7), SR(15, 15, 2, 1.5, gl[2], 3.6),
          ...eye(11, 16.5, 2, 2.6, 40, { iris: '#c07010' }), ...eye(21, 16.5, 2, 2.6, 40, { iris: '#c07010' }),
          SP([[14, 21], [18, 21], [16, 25]], bk[1], 5), SR(14, 21, 4, 1, bk[0], 5.1),
          ...pxs([[13, 8], [16, 7], [19, 8], [14, 10], [18, 10]], fc[2], 4),
          blush(6, 21, 1.6, 1), blush(26, 21, 1.6, 1),
        ];
      },
    },
  };

  Object.assign(Creatures.defs, D);
})();
