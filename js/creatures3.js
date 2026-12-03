// Criaturas novas (rodada B4a): 2 espécies por região 1 a 9, e a Paleta Dourada.
// Adiciona definições a Creatures.defs; Creatures.battle/map/portrait funcionam sem mudança.
// Dourado: Creatures.golden(id, frame, kind = 'battle'|'map'|'portrait', mood?) reaproveita as
// formas da espécie trocando as rampas por rampas douradas, com faixa de brilho e estrelinhas.
(function () {
  if (!window.Creatures) return;
  const R = Gfx.ramp;
  const DARK = '#2a1d3d', WHITE = '#ffffff', BLUSH = '#ff8fae', MOUTH = '#7a2238', TONGUE = '#ff7a9a';

  // ---------- primitivas (mesmo vocabulário de creatures.js / creatures2.js) ----------
  const E = (x, y, rx, ry, ramp, z, o) => Object.assign({ t: 'e', x, y, rx, ry, ramp, z }, o);
  const Rc = (x, y, w, h, r, ramp, z, o) => Object.assign({ t: 'r', x, y, w, h, r, ramp, z }, o);
  const P = (pts, ramp, z, o) => Object.assign({ t: 'p', pts, ramp, z }, o);
  const SE = (x, y, rx, ry, col, z, o) => Object.assign({ t: 'e', x, y, rx, ry, solid: col, z }, o);
  const SP = (pts, col, z, o) => Object.assign({ t: 'p', pts, solid: col, z }, o);
  const SR = (x, y, w, h, col, z, o) => Object.assign({ t: 'r', x, y, w, h, solid: col, z }, o);
  const px = (x, y, col, z = 60, o) => Object.assign({ t: 'r', x, y, w: 1, h: 1, solid: col, z }, o);
  const pxs = (list, col, z = 60, o) => list.map(([x, y]) => px(x, y, col, z, o));
  function limb(x0, y0, x1, y1, w, ramp, z, o) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    return P([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], ramp, z, o);
  }
  function eye(x, y, rx, ry, z = 40, o = {}) {
    const s = [];
    if (o.sclera) s.push(SE(x, y, rx + 1, ry + 1, o.sclera, z - 1));
    s.push(SE(x, y, rx, ry, o.col || DARK, z));
    if (o.iris !== false && rx >= 2) s.push(SE(x, y + ry * 0.42, rx * 0.72, ry * 0.42, o.iris || '#4a3a9a', z + 1));
    s.push(SE(x - rx * 0.32, y - ry * 0.36, Math.max(0.75, rx * 0.42), Math.max(0.8, ry * 0.36), WHITE, z + 2));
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
  const openMouth = (x, y, rx, ry, z = 44) => [SE(x, y, rx, ry, MOUTH, z), SE(x, y + ry * 0.45, rx * 0.65, ry * 0.5, TONGUE, z + 1)];
  function closedEye(x, y, w, up, col = DARK, z = 45) {
    const s = [];
    for (let i = 0; i < w; i++) { const d = Math.abs(i - (w - 1) / 2); s.push(px(x + i, y + (up ? Math.round(d * 0.7) : -Math.round(d * 0.7)), col, z)); }
    return s;
  }
  function crystal(x, y, w, h, tilt, ramp, z) {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const rot = pts => pts.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
    const k = Math.min(h * 0.45, w * 0.6);
    const body = [[-w / 2, 0], [-w / 2, -h + k], [0, -h], [w / 2, -h + k], [w / 2, 0]];
    const facet = [[-w / 2 + 0.5, -0.5], [-w / 2 + 0.5, -h + k], [0, -h + 0.8], [-w * 0.05, -0.5]];
    return [P(rot(body), ramp, z), SP(rot(facet), ramp[1], z + 0.1)];
  }
  function leaf(cx, cy, len, w, ang, ramp, z) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const at = (t, k) => [cx + dx * len * t + nx * w * k, cy + dy * len * t + ny * w * k];
    return [P([at(0, 0), at(0.2, 0.75), at(0.5, 1), at(0.8, 0.6), at(1, 0), at(0.8, -0.6), at(0.5, -1), at(0.2, -0.75)], ramp, z),
      limb(cx + dx * len * 0.15, cy + dy * len * 0.15, cx + dx * len * 0.8, cy + dy * len * 0.8, 0.9, null, z + 0.1, { solid: ramp[3] })];
  }
  function flame(x, y, h, w, z, cols = ['#ff6a1a', '#ffb02a', '#fff2a0']) {
    const tear = (hh, ww, yy) => [[x, yy - hh], [x + ww * 0.32, yy - hh * 0.62], [x + ww * 0.5, yy - hh * 0.3], [x + ww * 0.42, yy - hh * 0.08], [x + ww * 0.2, yy], [x - ww * 0.2, yy], [x - ww * 0.42, yy - hh * 0.08], [x - ww * 0.5, yy - hh * 0.3], [x - ww * 0.32, yy - hh * 0.62]];
    const s = [SP(tear(h, w, y), cols[0], z), SP(tear(h * 0.62, w * 0.62, y - 0.3), cols[1], z + 0.1)];
    if (h >= 5) s.push(SP(tear(h * 0.3, w * 0.34, y - 0.6), cols[2], z + 0.2));
    return s;
  }
  const sparks = (list, col, z = 0.2) => list.map(([x, y]) => Object.assign(px(x, y, col, z), { noOutline: true }));
  const zzz = (x, y, col = WHITE, z = 60) => pxs([[0, 0], [1, 0], [2, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3]].map(([a, b]) => [x + a, y + b]), col, z);
  // estrela de n pontas (polígono)
  function star(cx, cy, r0, r1, n, rot, wob = 0) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + Math.PI * i / n, r = i % 2 ? r1 : r0 + (i % 4 === 0 ? wob : -wob); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  }

  const D = {};

  // =====================================================================
  // REGIÃO 1: VALE DO AMANHECER
  // =====================================================================
  // Fiapinho: carneirinho de lã (fofo e fraco)
  D.bolinha_la = {
    name: 'Fiapinho', w: 40, h: 36,
    shapes: f => {
      const wool = R(42, 38, 80), face = R(18, 40, 62), leg = R(260, 18, 34), horn = R(36, 45, 60), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -2 : b;
      const s = [];
      s.push(Rc(11, 27, 3, 6, 1, leg, 1), Rc(16, 28, 3, 6, 1, leg, 1), Rc(22, 28, 3, 6, 1, leg, 1), Rc(27, 27, 3, 6, 1, leg, 1));
      s.push(E(20, 20 + y * 0.5, 14, 10 - b * 0.5, wool, 2));
      [[8, 17], [12, 11], [20, 9], [28, 11], [32, 17], [31, 25], [9, 25], [20, 28]].forEach(([x, yy], i) => s.push(E(x, yy + y * 0.5, 5.5, 5, wool, 2.2 + i * 0.01)));
      s.push(E(34, 19 + y * 0.5, 2.5, 2.5, wool, 2.1));
      // cabeça
      s.push(E(12, 9 + y, 4, 2, face, 3, { rot: -0.5 }), E(28, 9 + y, 4, 2, face, 3, { rot: 0.5 }));
      s.push(E(20, 17 + y, 8, 7, face, 4));
      s.push(E(15, 10 + y, 3.4, 3, wool, 5), E(20, 9 + y, 3.6, 3.2, wool, 5.1), E(25, 10 + y, 3.4, 3, wool, 5));
      s.push(P([[13, 13 + y], [10, 15 + y], [11, 18 + y], [13, 16 + y]], horn, 4.5), P([[27, 13 + y], [30, 15 + y], [29, 18 + y], [27, 16 + y]], horn, 4.5));
      const ey = 17 + y;
      s.push(...eye(17, ey, 2.2, 3, 40, { iris: '#5a3a8a' }), ...eye(23, ey, 2.2, 3, 40, { iris: '#5a3a8a' }));
      s.push(blush(14, ey + 3.5, 1.6, 1), blush(26, ey + 3.5, 1.6, 1));
      if (a) s.push(...openMouth(20, ey + 4.5, 1.8, 1.5), brow(14, ey - 5, 4, 1, -1, 45), brow(22, ey - 5, 4, 1, 1, 45));
      else s.push(...catMouth(20.5, ey + 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const wool = R(42, 38, 80), face = R(18, 40, 62), leg = R(260, 18, 34), b = f === 1 ? 1 : 0;
        return [
          SR(4, 12, 1.5, 3, leg[3], 1), SR(10.5, 12, 1.5, 3, leg[3], 1),
          E(8.5, 9 + b * 0.5, 6.5, 4.5 - b * 0.5, wool, 2), E(4, 7 + b * 0.5, 3, 3, wool, 2.1), E(12, 7 + b * 0.5, 3, 3, wool, 2.1),
          E(6, 8 + b, 3.4, 3, face, 3), E(6, 5.5 + b, 2.4, 1.6, wool, 3.2),
          ...meye(4, 8 + b, false), ...meye(7, 8 + b, false),
        ];
      },
    },
  };

  // Cavucão: minhoca de capacete de folha que sai da terra
  D.minhoca_tatu = {
    name: 'Cavucão', w: 40, h: 44,
    shapes: f => {
      const pink = R(350, 52, 64), dirt = R(28, 45, 36), lf = R(110, 55, 45), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const lean = a ? 4 : (b ? 1 : -1), top = a ? 9 : 11 + b;
      // monte de terra (frente) e pedrinhas
      s.push(E(20, 39, 18, 6, dirt, 6), SE(9, 37, 1.5, 1, dirt[1], 6.2), SE(29, 36, 1.2, 0.8, dirt[1], 6.2), SE(24, 41, 1.6, 1, dirt[3], 6.2));
      // corpo em gomos
      const seg = [[20, 36], [20 + lean * 0.3, 31], [20 + lean * 0.6, 26], [20 + lean * 0.85, 21]];
      seg.forEach(([x, y], i) => s.push(E(x, y, 6.5 - i * 0.3, 4, pink, 2 + i * 0.1)));
      seg.slice(1).forEach(([x, y]) => s.push(SR(x - 5, y - 2.5, 10, 1, pink[3], 2.6)));
      // cabeça
      const hx = 20 + lean, hy = top + 3;
      s.push(E(hx, hy + 2, 9, 7.5, pink, 3));
      s.push(...leaf(hx - 7, hy - 3, 14, 4, -0.1, lf, 4), SE(hx, hy - 4, 1.2, 1.2, lf[3], 4.3));
      const ey = hy + 2;
      s.push(...eye(hx - 3.5, ey, 2.2, 3, 40, { iris: '#7a3a2a' }), ...eye(hx + 3.5, ey, 2.2, 3, 40, { iris: '#7a3a2a' }));
      s.push(blush(hx - 6.5, ey + 3.5, 1.6, 1), blush(hx + 6.5, ey + 3.5, 1.6, 1));
      if (a) s.push(...openMouth(hx, ey + 4.5, 2, 1.8), brow(hx - 6, ey - 5, 4, 1, -1), brow(hx + 2, ey - 5, 4, 1, 1));
      else s.push(...smile(hx - 1.5, ey + 4, 4));
      if (a) s.push(...sparks([[6, 30], [33, 28], [4, 35]], dirt[1]));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const pink = R(350, 52, 64), dirt = R(28, 45, 36), lf = R(110, 55, 45), b = f === 1 ? 1 : 0;
        return [
          E(8, 13.5, 7, 2.6, dirt, 4),
          E(8, 11, 3, 2.5, pink, 1), E(8 + b * 0.5, 7.5 - b, 4.2, 3.6, pink, 2),
          P([[4 + b, 4.5 - b], [8 + b, 2.5 - b], [12 + b, 4.5 - b], [8 + b, 5 - b]], lf, 3),
          ...meye(6 + b, 7 - b, false), ...meye(9 + b, 7 - b, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 2: FLORESTA SUSSURRANTE
  // =====================================================================
  // Bolotinha: esquilo com bolota (fofo e fraco)
  D.esquilo_bolota = {
    name: 'Bolotinha', w: 42, h: 42,
    shapes: f => {
      const fur = R(24, 68, 54), bel = R(36, 55, 80), acorn = R(30, 55, 40), cap = R(32, 35, 28), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -3 : b;
      const s = [];
      // rabo enorme
      s.push(E(32, 20 + b, 8, 14, fur, 1, { rot: 0.25 }), E(30, 9 + b, 6, 5, fur, 1.1, { rot: 0.4 }));
      s.push(SE(34, 18 + b, 3, 8, fur[1], 1.2, { rot: 0.25 }), SE(29, 7 + b, 2.5, 1.6, bel[1], 1.3));
      // patas de trás
      s.push(E(12, 36, 4, 2.4, fur, 2), E(24, 36, 4, 2.4, fur, 2));
      // corpo
      s.push(E(18, 29 + y * 0.5, 9, 8.5, fur, 3), E(18, 30 + y * 0.5, 5.5, 6, bel, 3.2, { flat: true }));
      // bolota nas mãos
      const ay = 29 + y;
      s.push(E(18, ay, 4, 4.5, acorn, 5), Rc(13.5, ay - 6, 9, 3.5, 2, cap, 5.2), SR(17.5, ay - 8, 1, 2, cap[4], 5.1));
      s.push(SE(16.5, ay - 1, 1, 1.5, acorn[0], 5.1));
      s.push(E(13, ay + 1, 2.4, 2, fur, 5.5), E(23, ay + 1, 2.4, 2, fur, 5.5));
      // cabeça
      const hy = 15 + y;
      s.push(P([[9, hy - 4], [10, hy - 12], [14, hy - 6]], fur, 3.8), P([[27, hy - 4], [26, hy - 12], [22, hy - 6]], fur, 3.8));
      s.push(SP([[10.5, hy - 5], [11, hy - 9.5], [13, hy - 6]], BLUSH, 3.9), SP([[25.5, hy - 5], [25, hy - 9.5], [23, hy - 6]], BLUSH, 3.9));
      s.push(E(18, hy, 9.5, 8, fur, 4), E(18, hy + 3, 5.5, 3.6, bel, 4.2, { flat: true }));
      s.push(...eye(14, hy - 1, 2.6, 3.4, 40, { iris: '#6a3a10' }), ...eye(22, hy - 1, 2.6, 3.4, 40, { iris: '#6a3a10' }));
      s.push(SE(18, hy + 2, 1.3, 0.9, DARK, 44), blush(11, hy + 3, 1.8, 1), blush(25, hy + 3, 1.8, 1));
      if (a) s.push(...openMouth(18, hy + 4.5, 1.6, 1.3), brow(10, hy - 7, 5, 1, -1), brow(20, hy - 7, 5, 1, 1));
      else s.push(SR(17, hy + 3.5, 2, 1.6, WHITE, 45), px(18, hy + 3.5, '#d0c8c0', 46));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(24, 68, 54), acorn = R(30, 55, 40), b = f === 1 ? 1 : 0;
        return [
          E(12, 7 + b, 3.5, 6, fur, 1, { rot: 0.3 }),
          E(7, 12 - b * 0.5, 4, 3.4, fur, 2), E(7, 6.5 - b, 4.4, 3.8, fur, 3),
          P([[3.5, 4 - b], [4, 0.5 - b], [6, 3 - b]], fur, 2.5), P([[10.5, 4 - b], [10, 0.5 - b], [8, 3 - b]], fur, 2.5),
          E(7, 12 - b * 0.5, 1.8, 2, acorn, 4),
          ...meye(5, 6 - b, false), ...meye(8, 6 - b, false),
        ];
      },
    },
  };

  // Toquinho: toco de árvore que se esconde (emboscada)
  D.toco_vivo = {
    name: 'Toquinho', w: 42, h: 42,
    shapes: f => {
      const bark = R(26, 38, 34), wood = R(36, 50, 62), moss = R(100, 50, 42), mush = R(4, 70, 52), lf = R(115, 55, 46), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const y = a ? -2 : 0;
      // raízes
      s.push(P([[6, 38], [2, 41], [10, 41], [12, 36]], bark, 1), P([[36, 38], [40, 41], [32, 41], [30, 36]], bark, 1), P([[18, 39], [16, 42], [24, 42], [23, 39]], bark, 1));
      // tronco
      s.push(Rc(7, 13 + y, 28, 27 - y, 5, bark, 2));
      [[11, 18], [30, 21], [13, 33], [28, 34]].forEach(([x, yy]) => s.push(SR(x, yy + y, 1, 5, bark[3], 2.4)));
      // topo com anéis
      s.push(E(21, 13 + y, 14, 4.5, wood, 3, { flat: true, light: 0.1 }), E(21, 13 + y, 9, 2.8, wood, 3.1, { flat: true, noInner: true }));
      s.push(SE(21, 13 + y, 4.5, 1.3, wood[3], 3.2), SE(21, 13 + y, 1.4, 0.5, wood[3], 3.3));
      // brotinho
      s.push(limb(23, 12 + y, 25, 5 + y - b, 1, null, 3.6, { solid: lf[3] }), ...leaf(25, 5 + y - b, 7, 2.4, -0.6, lf, 3.7), ...leaf(25, 6 + y - b, 6, 2.2, -2.6, lf, 3.7));
      // musgo e cogumelo
      s.push(E(10, 37, 5, 2.5, moss, 4), E(33, 26 + y, 3, 4, moss, 4));
      s.push(SR(36, 30 + y, 1.5, 3, '#f0e6d0', 4.5), E(37, 29 + y, 3.5, 2.2, mush, 4.6), px(36, 28 + y, WHITE, 4.7), px(38, 29 + y, WHITE, 4.7));
      // rosto no oco
      const ey = 24 + y;
      s.push(E(21, ey + 1, 9.5, 7, bark, 3.5, { flat: true, light: -0.25 }));
      if (b && !a) s.push(...closedEye(15, ey, 5, false, '#f8e0a0'), ...closedEye(23, ey, 5, false, '#f8e0a0'));
      else s.push(...eye(17.5, ey, 2.6, 3.2, 40, { col: '#1a1020', iris: '#e0a020' }), ...eye(25, ey, 2.6, 3.2, 40, { col: '#1a1020', iris: '#e0a020' }));
      if (a) s.push(...openMouth(21, ey + 5, 2.4, 1.8), brow(13, ey - 6, 5, 1, -1, 45, '#1a1020'), brow(23, ey - 6, 5, 1, 1, 45, '#1a1020'));
      else s.push(...smile(19, ey + 4.5, 5, '#f8e0a0'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const bark = R(26, 38, 34), wood = R(36, 50, 62), lf = R(115, 55, 46), b = f === 1 ? 1 : 0;
        return [
          P([[2, 15], [4, 12], [12, 12], [14, 15]], bark, 1),
          Rc(3, 5, 10, 10, 2, bark, 2), E(8, 5, 5, 1.8, wood, 3, { flat: true }),
          P([[8, 4], [10, 0 + b], [11, 2 + b]], lf, 4),
          ...(b ? [px(5, 9, '#f8e0a0'), px(6, 9, '#f8e0a0'), px(9, 9, '#f8e0a0'), px(10, 9, '#f8e0a0')] : [...meye(5, 8, false, '#f8e0a0'), ...meye(10, 8, false, '#f8e0a0')]),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 3: PÂNTANO DAS LANTERNAS
  // =====================================================================
  // Zunzum: libélula ligeira
  D.libelula = {
    name: 'Zunzum', w: 46, h: 38,
    shapes: f => {
      const body = R(180, 65, 46), wing = R(190, 45, 82), tail = R(200, 60, 44), b = f === 1 ? 1 : 0, a = f === 2, y = b ? -1 : 0, wf = b ? 0.25 : -0.1;
      const s = [];
      // asas (atrás)
      s.push(E(24, 9 + y, 13, 4, wing, 0.5, { rot: -0.35 - wf, flat: true, light: 0.25 }), E(28, 13 + y, 12, 3.5, wing, 0.4, { rot: 0.05 + wf, flat: true, light: 0.2 }));
      s.push(limb(16, 15 + y, 34, 4 + y, 0.8, null, 0.55, { solid: wing[3] }), limb(17, 16 + y, 38, 14 + y, 0.8, null, 0.45, { solid: wing[3] }));
      // cauda em gomos
      for (let i = 0; i < 6; i++) s.push(E(22 + i * 3.6, 25 + i * 0.9 + y + (a ? -i * 0.6 : 0), 2.6, 2.2, i % 2 ? tail : body, 1 + i * 0.01));
      s.push(SE(43, 30 + y + (a ? -3 : 0), 1.6, 1.6, '#ffd040', 1.2));
      // tórax e perninhas
      s.push(limb(14, 26 + y, 11, 32, 1.2, null, 2, { solid: DARK }), limb(19, 26 + y, 20, 32, 1.2, null, 2, { solid: DARK }));
      s.push(E(18, 22 + y, 6, 5, body, 2.5));
      // asas da frente (finas, por cima)
      s.push(E(10, 11 + y, 9, 3, wing, 2.6, { rot: 0.5 + wf, flat: true, light: 0.25 }));
      // cabeça com olhões
      const hy = 18 + y;
      s.push(E(11, hy, 8, 7, body, 3));
      s.push(...eye(7.5, hy - 1.5, 3.4, 4, 40, { iris: '#20a0c0' }), ...eye(15, hy - 1.5, 3.4, 4, 40, { iris: '#20a0c0' }));
      s.push(blush(5, hy + 3.5, 1.6, 1), blush(17.5, hy + 3.5, 1.6, 1));
      if (a) s.push(...openMouth(11, hy + 4.5, 1.8, 1.4), brow(4, hy - 7, 5, 1, -1), brow(13, hy - 7, 5, 1, 1));
      else s.push(...smile(9.5, hy + 4, 4));
      if (a) s.push(...sparks([[2, 8], [3, 27], [40, 6]], '#c0f0ff'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const body = R(180, 65, 46), wing = R(190, 45, 82), b = f === 1 ? 1 : 0;
        return [
          E(8, 4 + b, 6.5, 2, wing, 0.5, { rot: -0.2 - b * 0.3, flat: true, light: 0.25 }), E(9, 6 + b, 6, 1.8, wing, 0.5, { rot: 0.2 + b * 0.3, flat: true, light: 0.25 }),
          E(11, 10 + b, 2, 1.6, body, 1), E(13.5, 11 + b, 1.6, 1.3, body, 1),
          E(5.5, 8 + b, 3.6, 3.2, body, 2), ...meye(3, 7 + b, true), ...meye(6, 7 + b, true),
        ];
      },
    },
  };

  // Lesmolenga: caramujo sonolento de casco de musgo (fofo e fraco)
  D.caramujo_musgo = {
    name: 'Lesmolenga', w: 44, h: 38,
    shapes: f => {
      const body = R(48, 50, 68), shell = R(95, 38, 46), moss = R(110, 50, 38), flw = R(320, 60, 70), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // pé (corpo comprido)
      s.push(P([[3, 34], [6, 28], [14, 26], [36, 27], [42, 33], [40, 36], [6, 36]], body, 1));
      s.push(SE(26, 35, 9, 1, body[3], 1.2));
      // casco em espiral
      const cx = 27, cy = 19 + b * 0.5;
      s.push(E(cx, cy, 12, 11.5, shell, 2));
      s.push(E(cx + 1, cy + 0.5, 7.5, 7, shell, 2.2, { flat: true, light: 0.08 }), E(cx + 2, cy + 1, 3.5, 3.3, shell, 2.4, { flat: true, light: 0.12 }));
      s.push(SE(cx + 2, cy + 1, 1.2, 1.2, shell[3], 2.5));
      // musgo e florzinha
      s.push(E(cx - 4, cy - 10, 5, 2.4, moss, 3), E(cx + 4, cy - 10.5, 4, 2, moss, 3));
      s.push(SE(cx + 5, cy - 12.5, 1.6, 1.6, flw[1], 3.3), px(cx + 5, cy - 13, '#fff0a0', 3.4));
      // cabeça e antenas com olhos
      const hy = 22 - (a ? 2 : 0);
      s.push(E(10, hy, 7, 6.5, body, 4));
      const tip = a ? -4 : b;
      s.push(limb(8, hy - 5, 5, hy - 13 + tip, 1.4, body, 3.5), limb(12, hy - 5, 15, hy - 13 + tip, 1.4, body, 3.5));
      s.push(E(5, hy - 14 + tip, 2.2, 2.2, body, 3.6), E(15, hy - 14 + tip, 2.2, 2.2, body, 3.6));
      if (a) s.push(...eye(7.5, hy, 2, 2.6, 40, { iris: '#5a7a20' }), ...eye(13, hy, 2, 2.6, 40, { iris: '#5a7a20' }), brow(5, hy - 4.5, 4, 1, -1), brow(11, hy - 4.5, 4, 1, 1));
      else {
        s.push(...closedEye(6, hy, 4, false), ...closedEye(11.5, hy, 4, false));
        s.push(...zzz(17 + b, 3 - b, '#e8f4ff'));
      }
      s.push(blush(5.5, hy + 3, 1.6, 1), blush(14.5, hy + 3, 1.6, 1));
      if (a) s.push(...openMouth(10, hy + 3.5, 1.6, 1.3));
      else s.push(...smile(9, hy + 3, 3));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const body = R(48, 50, 68), shell = R(95, 38, 46), moss = R(110, 50, 38), b = f === 1 ? 1 : 0;
        return [
          P([[1, 14], [3, 11], [14, 11], [15, 14]], body, 1),
          E(10, 8 + b * 0.3, 5, 4.6, shell, 2), SE(10.5, 8.5, 1.8, 1.8, shell[3], 2.2), E(9, 3.5, 3, 1.2, moss, 3),
          E(4, 9.5, 2.8, 2.6, body, 3), limb(3, 8, 2, 5 + b, 0.9, null, 2.5, { solid: body[3] }), limb(5, 8, 6, 5 + b, 0.9, null, 2.5, { solid: body[3] }),
          SR(2.5, 9.5, 1.5, 1, DARK, 5), SR(4.5, 9.5, 1.5, 1, DARK, 5),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 4: COSTA DAS CONCHAS
  // =====================================================================
  // Estrelita: estrela-do-mar que cura as amigas (fofa e fraca)
  D.estrela_mar = {
    name: 'Estrelita', w: 42, h: 42,
    shapes: f => {
      const c = R(8, 72, 62), dot = R(40, 80, 72), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const rot = -Math.PI / 2 + (a ? 0.25 : b ? 0.06 : -0.06);
      s.push(P(star(21, 23 + b * 0.5, 19, 8.5, 5, rot), c, 2));
      // pontinhos nas pontas
      for (let i = 0; i < 5; i++) {
        const ang = rot + i * Math.PI * 2 / 5;
        s.push(SE(21 + Math.cos(ang) * 13, 23 + b * 0.5 + Math.sin(ang) * 13, 1.4, 1.4, dot[1], 2.5));
        s.push(px(Math.round(21 + Math.cos(ang) * 8.5), Math.round(23 + b * 0.5 + Math.sin(ang) * 8.5), c[0], 2.4));
      }
      s.push(E(21, 24 + b * 0.5, 8, 7, c, 3, { light: 0.12 }));
      const ey = 22 + b * 0.5;
      s.push(...eye(18, ey, 2.2, 3, 40, { iris: '#2a6ab0' }), ...eye(24, ey, 2.2, 3, 40, { iris: '#2a6ab0' }));
      s.push(blush(15, ey + 3.5, 1.5, 1, 38, '#ff6a8a'), blush(27, ey + 3.5, 1.5, 1, 38, '#ff6a8a'));
      if (a) s.push(...openMouth(21, ey + 4.5, 1.8, 1.5), brow(15, ey - 5, 4, 1, -1, 45, '#6a1a2a'), brow(23, ey - 5, 4, 1, 1, 45, '#6a1a2a'));
      else s.push(...catMouth(21.5, ey + 4, '#6a1a2a'));
      if (!a) s.push(...sparks(b ? [[4, 6], [37, 10]] : [[6, 9], [36, 5]], '#fff6c0'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const c = R(8, 72, 62), b = f === 1 ? 1 : 0;
        return [P(star(8, 9, 7.5, 3.4, 5, -Math.PI / 2 + (b ? 0.2 : -0.1)), c, 2), ...meye(6, 8, false, '#4a1020'), ...meye(9, 8, false, '#4a1020')];
      },
    },
  };

  // Borrapolvo: polvinho que se esconde e solta tinta
  D.polvo_tinta = {
    name: 'Borrapolvo', w: 44, h: 42,
    shapes: f => {
      const c = R(290, 42, 54), spot = R(300, 40, 70), ink = '#2a2040', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // tentáculos ondulados
      const tw = b ? 1.5 : -1.5;
      [[-14, 0.9], [-8, 0.35], [-2, -0.1], [4, 0.1], [10, -0.4], [15, -0.9]].forEach(([dx, cur], i) => {
        const x0 = 22 + dx * 0.55, y0 = 27, x1 = 22 + dx, y1 = 37, x2 = 22 + dx + (i % 2 ? tw : -tw) + cur * 4, y2 = 40;
        s.push(limb(x0, y0, x1, y1, 4.2, c, 1 + i * 0.01), limb(x1, y1, x2, y2, 3, c, 1.05 + i * 0.01), SE(x2, y2, 1.6, 1.3, c[1], 1.1 + i * 0.01));
        s.push(SE(x1 - 0.5, y1 - 1, 0.9, 0.9, spot[0], 1.2 + i * 0.01));
      });
      // cabeça
      const hy = 18 + (a ? -2 : b * 0.5);
      s.push(E(22, hy, 14, 13, c, 2));
      [[14, hy - 6, 2], [28, hy - 8, 1.6], [31, hy - 1, 1.4], [18, hy - 10, 1.3]].forEach(([x, y, r]) => s.push(SE(x, y, r, r, spot[1], 2.3)));
      const ey = hy + 3;
      s.push(...eye(17, ey, 2.8, 3.6, 40, { iris: '#e09020' }), ...eye(27, ey, 2.8, 3.6, 40, { iris: '#e09020' }));
      s.push(blush(13, ey + 4, 1.8, 1), blush(31, ey + 4, 1.8, 1));
      if (a) {
        s.push(SE(22, ey + 6, 2.2, 2, MOUTH, 44), brow(13, ey - 6, 5, 1, -1), brow(24, ey - 6, 5, 1, 1));
        s.push(SE(9, ey + 10, 4, 3, ink, 50), SE(5, ey + 6, 2.5, 2, ink, 50), SE(4, ey + 13, 2, 1.8, ink, 50), px(8, ey + 9, '#6a5a90', 51));
      } else s.push(SE(22, ey + 5.5, 1.4, 1.1, MOUTH, 44));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const c = R(290, 42, 54), b = f === 1 ? 1 : 0;
        return [
          limb(4, 10, 3 - b, 15, 2, c, 1), limb(7, 11, 6 + b, 15, 2, c, 1), limb(10, 11, 10 - b, 15, 2, c, 1), limb(12, 10, 13 + b, 15, 2, c, 1),
          E(8, 7, 6, 5.5, c, 2), ...meye(5, 7, true), ...meye(9, 7, true),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 5: DESERTO DOURADO
  // =====================================================================
  // Orelhudo: raposinha do deserto, tímida (fofa e fraca)
  D.feneco = {
    name: 'Orelhudo', w: 42, h: 46,
    shapes: f => {
      const fur = R(36, 55, 64), inner = R(10, 55, 74), bel = R(42, 40, 84), tip = R(26, 40, 40), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -2 : b;
      const s = [];
      // rabo
      s.push(E(33, 37, 7, 4, fur, 1, { rot: -0.5 }), E(38, 33, 3, 2.5, tip, 1.1, { rot: -0.5 }));
      // corpo e patas
      s.push(E(20, 36 + y * 0.3, 9, 8, fur, 2), E(20, 37 + y * 0.3, 5.5, 5.5, bel, 2.2, { flat: true }));
      s.push(Rc(14, 40, 4, 5, 2, fur, 2.5), Rc(22, 40, 4, 5, 2, fur, 2.5));
      // orelhonas
      const hy = 24 + y, tw = a ? 0 : b ? 0.08 : -0.08;
      s.push(P([[12, hy - 4], [3, hy - 22 + (b ? 1 : 0)], [16, hy - 9]], fur, 3, { rot: tw }), P([[28, hy - 4], [37, hy - 22 + (b ? 1 : 0)], [24, hy - 9]], fur, 3));
      s.push(SP([[12, hy - 6], [5.5, hy - 19 + (b ? 1 : 0)], [14.5, hy - 9]], inner[1], 3.1), SP([[28, hy - 6], [34.5, hy - 19 + (b ? 1 : 0)], [25.5, hy - 9]], inner[1], 3.1));
      // cabeça
      s.push(E(20, hy, 10, 8.5, fur, 4), E(20, hy + 4, 6, 3.6, bel, 4.2, { flat: true }));
      s.push(SE(20, hy + 2.5, 1.5, 1, DARK, 45));
      if (a) s.push(...eye(15.5, hy - 1, 2.6, 3.4, 40, { iris: '#8a4a10' }), ...eye(24.5, hy - 1, 2.6, 3.4, 40, { iris: '#8a4a10' }), brow(11, hy - 7, 5, 1, -1), brow(22, hy - 7, 5, 1, 1));
      else s.push(...eye(15.5, hy - 1, 2.8, 3.8, 40, { iris: '#8a4a10' }), ...eye(24.5, hy - 1, 2.8, 3.8, 40, { iris: '#8a4a10' }), brow(12, hy - 7, 4, -1, -1, 45, tip[3], 1), brow(24, hy - 7, 4, -1, 1, 45, tip[3], 1));
      s.push(blush(12, hy + 3, 1.8, 1), blush(28, hy + 3, 1.8, 1));
      if (a) s.push(...openMouth(20, hy + 5, 1.6, 1.3));
      else s.push(...catMouth(20.5, hy + 4));
      if (!a && b) s.push(...sparks([[6, hy + 6], [34, hy + 4]], '#a0d0ff'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(36, 55, 64), inner = R(10, 55, 74), b = f === 1 ? 1 : 0;
        return [
          E(13, 13, 2.5, 1.6, fur, 1),
          E(8, 12.5, 4, 3, fur, 2),
          P([[4, 7 - b], [1, 0], [7, 5 - b]], fur, 2.5), P([[12, 7 - b], [15, 0], [9, 5 - b]], fur, 2.5),
          SP([[4, 5.5 - b], [2.5, 2], [6, 5 - b]], inner[1], 2.6), SP([[12, 5.5 - b], [13.5, 2], [10, 5 - b]], inner[1], 2.6),
          E(8, 7.5 - b, 4, 3.2, fur, 3), ...meye(6, 7 - b, false), ...meye(9, 7 - b, false),
        ];
      },
    },
  };

  // Rolatatu: tatu-bola que rola e cava
  D.tatu_bola = {
    name: 'Rolatatu', w: 46, h: 38,
    shapes: f => {
      const sh = R(30, 28, 50), band = R(32, 30, 38), skin = R(18, 35, 66), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      if (a) {
        // enrolado em bola
        s.push(E(23, 21, 15, 15, sh, 2));
        for (let i = -2; i <= 2; i++) s.push(limb(23 + i * 5 - 3, 7.5 + Math.abs(i) * 1.5, 23 + i * 5 + 3, 34.5 - Math.abs(i) * 1.5, 1.4, null, 2.3, { solid: band[3] }));
        s.push(SE(17, 12, 3, 2, sh[0], 2.4, { rot: -0.6 }));
        s.push(...sparks([[3, 30], [6, 35], [42, 32], [2, 25]], '#f0d8a0'));
        s.push(...eye(28, 21, 2, 2.6, 40, { iris: '#7a3a10' }), brow(25, 16, 4, 1, 1));
        return s;
      }
      // patas
      s.push(Rc(10, 30, 4, 6, 2, skin, 1), Rc(18, 31 - b, 4, 5, 2, skin, 1), Rc(28, 31, 4, 5, 2, skin, 1), Rc(35, 30 - b, 4, 6, 2, skin, 1));
      // rabo
      s.push(limb(40, 26, 45, 31, 2.5, sh, 1.5));
      // carapaça com faixas
      s.push(E(27, 22 + b * 0.5, 15, 11, sh, 2));
      for (let i = 0; i < 5; i++) { const x = 18 + i * 4.5; s.push(limb(x, 12.5 + Math.abs(i - 2) * 0.6 + b * 0.5, x + 1, 31 + b * 0.5, 1.2, null, 2.3, { solid: band[3] })); }
      [[17, 16], [23, 14], [30, 14], [36, 17]].forEach(([x, y]) => s.push(px(x, y + b, sh[0], 2.4)));
      // cabeça
      const hy = 23 + b;
      s.push(P([[9, hy - 6], [7, hy - 12], [12, hy - 7]], skin, 2.8), P([[14, hy - 7], [15, hy - 13], [17, hy - 6]], skin, 2.8));
      s.push(E(11, hy, 8, 6.5, skin, 3), E(4.5, hy + 2, 3.5, 2.6, skin, 3.2), SE(2.5, hy + 1.5, 1.2, 1, DARK, 45));
      s.push(...eye(10, hy - 1, 2.4, 3, 40, { iris: '#7a3a10' }));
      s.push(blush(12, hy + 3, 1.8, 1));
      s.push(...smile(5, hy + 4, 3));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(30, 28, 50), band = R(32, 30, 38), skin = R(18, 35, 66), b = f === 1 ? 1 : 0;
        return [
          SR(5, 12, 2, 3 - b, skin[3], 1), SR(11, 12, 2, 2 + b, skin[3], 1),
          E(9.5, 9 + b * 0.3, 6, 4.6, sh, 2), SR(7, 5, 1, 8, band[3], 2.2), SR(10, 4.6, 1, 8.6, band[3], 2.2), SR(13, 5.4, 1, 7, band[3], 2.2),
          E(4, 10, 3.2, 2.6, skin, 3), ...meye(3, 9, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 6: VULCÃO RONCADOR
  // =====================================================================
  // Faisquinha: pintinho de brasa saltitante (fofo e fraco)
  D.pintinho_brasa = {
    name: 'Faisquinha', w: 36, h: 38,
    shapes: f => {
      const c = R(30, 92, 56), bel = R(46, 95, 70), beak = R(40, 90, 50), leg = R(20, 70, 42), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -3 : b ? -2 : 0;
      const s = [];
      s.push(limb(14, 31, 13, 36, 1.4, null, 1, { solid: leg[2] }), limb(21, 31, 22, 36, 1.4, null, 1, { solid: leg[2] }));
      s.push(SR(11, 36, 4, 1, leg[3], 1.1), SR(20, 36, 4, 1, leg[3], 1.1));
      // topete de fogo
      s.push(...flame(18, 10 + y, a ? 10 : 7 + b, a ? 7 : 5, 1.5));
      // corpo redondo
      s.push(E(18, 22 + y, 12, 11, c, 2), E(18, 25 + y, 7, 6, bel, 2.2, { flat: true }));
      // asinhas
      const wy = b ? -2 : 0;
      s.push(E(6, 22 + y + wy, 3.4, 5, c, 2.5, { rot: 0.6 + (b ? 0.3 : 0) }), E(30, 22 + y + wy, 3.4, 5, c, 2.5, { rot: -0.6 - (b ? 0.3 : 0) }));
      const ey = 19 + y;
      s.push(...eye(14, ey, 2.4, 3.2, 40, { iris: '#a02010' }), ...eye(22, ey, 2.4, 3.2, 40, { iris: '#a02010' }));
      s.push(blush(10.5, ey + 4, 1.6, 1, 38, '#ff5a4a'), blush(25.5, ey + 4, 1.6, 1, 38, '#ff5a4a'));
      if (a) s.push(P([[15, ey + 3], [21, ey + 3], [18, ey + 5]], beak, 42), P([[15.5, ey + 6.5], [20.5, ey + 6.5], [18, ey + 5.2]], beak, 42), brow(10, ey - 5, 5, 1, -1), brow(20, ey - 5, 5, 1, 1));
      else s.push(P([[15.5, ey + 3], [20.5, ey + 3], [18, ey + 6]], beak, 42));
      s.push(...sparks(a ? [[3, 8], [33, 6], [5, 14], [31, 15]] : [[5 + b, 10], [31, 12 - b]], '#ffe070'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const c = R(30, 92, 56), beak = R(40, 90, 50), b = f === 1 ? 1 : 0;
        return [
          SR(6, 13, 1, 2.5, '#a04020', 1), SR(9, 13, 1, 2.5, '#a04020', 1),
          ...flame(8, 4 - b * 2, 3.5, 3, 1.5),
          E(8, 9 - b * 2, 5, 4.5, c, 2), ...meye(6, 8 - b * 2, false), ...meye(9, 8 - b * 2, false),
          SP([[7, 10 - b * 2], [9.5, 10 - b * 2], [8.2, 11.5 - b * 2]], beak[2], 3),
        ];
      },
    },
  };

  // Borbulava: bolha de lava que patrulha e estoura
  D.bolha_lava = {
    name: 'Borbulava', w: 40, h: 40,
    shapes: f => {
      const lava = R(14, 88, 50), crust = R(10, 25, 22), glow = '#ffd060', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const sq = a ? 2 : b, hy = 24 + (a ? -1 : 0);
      s.push(E(20, 33, 16 + sq, 5, lava, 1));
      s.push(E(20, hy, 14 + sq * 0.5, 13 - sq * 0.5, lava, 2, { light: 0.15 }));
      // crosta escura com rachaduras brilhantes
      s.push(P([[8, hy - 6], [13, hy - 12], [19, hy - 13], [17, hy - 8], [11, hy - 4]], crust, 3), P([[24, hy - 12], [31, hy - 9], [33, hy - 3], [27, hy - 6]], crust, 3));
      s.push(P([[5, hy + 5], [9, hy + 3], [11, hy + 8], [6, hy + 9]], crust, 3), P([[30, hy + 5], [35, hy + 4], [34, hy + 9]], crust, 3));
      s.push(...pxs([[14, hy - 9], [15, hy - 10], [28, hy - 8], [29, hy - 7], [8, hy + 6]], glow, 3.5));
      // bolhas subindo
      s.push(E(10, 9 - b * 2, 2.6, 2.6, lava, 1.5), E(31, 6 + b, 1.8, 1.8, lava, 1.5), E(23, 3 - b, 1.4, 1.4, lava, 1.5));
      if (a) s.push(...sparks([[4, 10], [36, 12], [20, 1], [2, 22], [38, 24]], glow));
      const ey = hy + 1;
      s.push(...eye(15, ey, 2.6, 3.4, 40, { iris: '#ff8020' }), ...eye(25, ey, 2.6, 3.4, 40, { iris: '#ff8020' }));
      s.push(blush(11, ey + 4, 1.7, 1, 38, '#ffb0a0'), blush(29, ey + 4, 1.7, 1, 38, '#ffb0a0'));
      if (a) s.push(...openMouth(20, ey + 5, 2.8, 2.2), brow(11, ey - 6, 5, 1, -1), brow(22, ey - 6, 5, 1, 1));
      else s.push(...smile(18, ey + 4.5, 5));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const lava = R(14, 88, 50), crust = R(10, 25, 22), b = f === 1 ? 1 : 0;
        return [
          E(8, 10.5, 6.5 + b * 0.5, 4.8 - b * 0.5, lava, 1, { light: 0.15 }),
          P([[4, 8], [7, 6], [9, 7], [6, 9]], crust, 2), E(12.5, 3 - b, 1.2, 1.2, lava, 1.5),
          ...meye(6, 10, false), ...meye(9, 10, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 7: PICOS GELADOS
  // =====================================================================
  // Fofoca: foquinha dorminhoca (fofa e fraca)
  D.foquinha = {
    name: 'Fofoca', w: 46, h: 36,
    shapes: f => {
      const fur = R(208, 16, 78), spot = R(215, 18, 62), nose = R(340, 30, 40), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // nadadeira traseira
      s.push(P([[36, 28], [45, 24 - b], [44, 32], [38, 32]], fur, 1));
      // corpo de gota
      s.push(E(24, 25 + b * 0.5, 15, 9 - b * 0.5, fur, 2));
      [[28, 20], [33, 24], [24, 21]].forEach(([x, y]) => s.push(SE(x, y + b * 0.5, 1.4, 1, spot[1], 2.3)));
      s.push(E(17, 32, 4.5, 2, fur, 2.5, { rot: 0.4 }));
      // cabeça
      const hy = 19 - (a ? 2 : 0);
      s.push(E(13, hy, 10, 9, fur, 3));
      if (a || !b) s.push(...eye(9, hy - 1, 3, 3.8, 40, { iris: '#3a4a6a' }), ...eye(17, hy - 1, 3, 3.8, 40, { iris: '#3a4a6a' }));
      else s.push(...closedEye(7, hy, 5, false), ...closedEye(15, hy, 5, false), ...zzz(24, 4, '#ffffff'));
      s.push(SE(13, hy + 3, 2.2, 1.4, nose[2], 44), px(12, hy + 2.5, nose[0], 45));
      s.push(blush(6, hy + 4, 1.8, 1), blush(20, hy + 4, 1.8, 1));
      s.push(...pxs([[4, hy + 3], [3, hy + 4], [22, hy + 3], [23, hy + 4]], spot[3], 46));
      if (a) s.push(...openMouth(13, hy + 6, 1.6, 1.4), brow(5, hy - 6, 5, 1, -1), brow(15, hy - 6, 5, 1, 1));
      else s.push(...catMouth(13.5, hy + 5));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(208, 16, 78), b = f === 1 ? 1 : 0;
        return [
          P([[12, 11], [16, 9], [15, 14]], fur, 1),
          E(9, 11 + b * 0.3, 6, 3.6, fur, 2), E(5, 8.5, 4, 3.6, fur, 3),
          ...(b ? [SR(3, 8, 2, 1, DARK, 5), SR(6, 8, 2, 1, DARK, 5)] : [...meye(3, 7, true), ...meye(6, 7, true)]),
          px(5, 10, '#6a3040', 5),
        ];
      },
    },
  };

  // Geloriço: ouriço com espinhos de gelo, finge ser monte de neve
  D.ourico_neve = {
    name: 'Geloriço', w: 46, h: 38,
    shapes: f => {
      const ice = R(195, 55, 70), fur = R(24, 32, 46), face = R(32, 38, 70), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // espinhos de cristal (atrás)
      const sp = a ? 1.25 : 1;
      [[10, 20, -1.2], [14, 13, -0.8], [21, 9, -0.35], [28, 9, 0.1], [34, 12, 0.5], [39, 18, 0.9], [41, 25, 1.3], [17, 17, -0.6], [31, 15, 0.3]].forEach(([x, y, t], i) => s.push(...crystal(x, y + 3 + b * 0.5, 5, (9 + (i % 3)) * sp, t, ice, 1 + i * 0.01)));
      // corpo
      s.push(E(26, 27 + b * 0.5, 15, 9, fur, 2));
      s.push(Rc(15, 32, 4, 4, 2, fur, 2.2), Rc(32, 32, 4, 4, 2, fur, 2.2));
      // rosto
      const hy = 26;
      s.push(E(12, hy, 8, 7, face, 3), E(5, hy + 2, 3, 2.4, face, 3.1), SE(3, hy + 1.6, 1.3, 1.1, DARK, 45));
      s.push(...eye(11, hy - 1, 2.4, 3, 40, { iris: '#2a6a9a' }));
      s.push(blush(13, hy + 3, 1.8, 1));
      if (a) s.push(...openMouth(7, hy + 4.5, 1.5, 1.2), brow(8, hy - 6, 5, 1, 1));
      else s.push(...smile(5.5, hy + 4, 3));
      s.push(SE(15, hy - 5.5, 2, 1.2, fur[1], 3.2));
      if (a) s.push(...sparks([[44, 6], [3, 10], [24, 1], [45, 32]], '#e0ffff'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const ice = R(195, 55, 70), fur = R(24, 32, 46), face = R(32, 38, 70), b = f === 1 ? 1 : 0;
        return [
          ...crystal(6, 8, 2.6, 5, -0.7, ice, 1), ...crystal(9, 7, 2.6, 6, 0, ice, 1), ...crystal(12, 8, 2.6, 5, 0.7, ice, 1),
          E(9, 11 + b * 0.3, 6, 3.6, fur, 2), E(4, 11, 3, 2.8, face, 3), ...meye(3, 10, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 8: GRUTAS DE CRISTAL
  // =====================================================================
  // Luzinho: cogumelo que brilha no escuro, tímido (fofo e fraco)
  D.cogumelo_luz = {
    name: 'Luzinho', w: 34, h: 40,
    shapes: f => {
      const cap = R(178, 70, 52), dots = '#d8fff8', stem = R(48, 30, 82), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -2 : b;
      const s = [];
      // pézinhos
      s.push(E(12, 37, 3, 1.8, stem, 1), E(22, 37, 3, 1.8, stem, 1));
      // caule-corpo
      s.push(Rc(9, 18 + y, 16, 19 - y, 6, stem, 2));
      // chapéu
      s.push(P([[1, 19 + y], [3, 11 + y], [9, 5 + y], [17, 3 + y], [25, 5 + y], [31, 11 + y], [33, 19 + y], [24, 21 + y], [10, 21 + y]], cap, 3, { light: 0.15 }));
      s.push(SE(17, 20 + y, 13, 1.4, cap[3], 3.1));
      [[9, 11, 2.2], [17, 7, 2], [25, 11, 2.2], [13, 16, 1.5], [22, 16, 1.4], [4, 16, 1.2], [30, 16, 1.2]].forEach(([x, yy, r]) => s.push(SE(x, yy + y, r, r * 0.85, dots, 3.3)));
      // brilho em volta
      s.push(...sparks(a || b ? [[1, 4], [32, 3], [2, 27], [31, 29], [17, 0]] : [[2, 6], [31, 25], [30, 2]], '#a0fff0'));
      const ey = 26 + y;
      s.push(...eye(14, ey, 2.2, 3, 40, { iris: '#20a090' }), ...eye(20, ey, 2.2, 3, 40, { iris: '#20a090' }));
      s.push(blush(11, ey + 3.5, 1.5, 1), blush(23, ey + 3.5, 1.5, 1));
      if (a) s.push(...openMouth(17, ey + 4.5, 1.6, 1.3), brow(11, ey - 5, 4, 1, -1), brow(19, ey - 5, 4, 1, 1));
      else s.push(brow(12, ey - 5, 3, -1, -1, 45, DARK, 1), brow(19, ey - 5, 3, -1, 1, 45, DARK, 1), ...smile(16, ey + 4, 3));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const cap = R(178, 70, 52), stem = R(48, 30, 82), b = f === 1 ? 1 : 0;
        return [
          Rc(5, 8 - b, 6, 7 + b, 2, stem, 1),
          P([[1, 9 - b], [3, 4 - b], [8, 1.5 - b], [13, 4 - b], [15, 9 - b]], cap, 2, { light: 0.15 }),
          SE(5, 5 - b, 1, 1, '#d8fff8', 3), SE(10, 4.5 - b, 1, 1, '#d8fff8', 3),
          ...meye(6, 10 - b, false), ...meye(9, 10 - b, false),
          ...sparks([[1, 2 + b], [14, 12 - b]], '#a0fff0'),
        ];
      },
    },
  };

  // Quartzobra: cobra de quartzo que patrulha os túneis
  D.cobra_quartzo = {
    name: 'Quartzobra', w: 46, h: 42,
    shapes: f => {
      const c = R(272, 45, 56), bel = R(290, 30, 78), q = R(300, 55, 78), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // corpo enrolado
      s.push(E(24, 36, 18, 5.5, c, 1), E(24, 30 + b * 0.5, 13, 5, c, 2));
      s.push(SE(24, 38, 12, 1.4, bel[1], 1.2));
      // cristais nas costas
      [[10, 33, -0.6], [17, 31, -0.2], [32, 31, 0.2], [39, 33, 0.6], [20, 27, -0.15], [28, 27, 0.15]].forEach(([x, y, t], i) => s.push(...crystal(x, y + (i > 3 ? b * 0.5 : 0), 3.6, 6 + (i % 2), t, q, (i > 3 ? 2.1 : 1.1) + i * 0.01)));
      // ponta do rabo cristal
      s.push(...crystal(42, 36, 3, 6, 1.1, q, 1.3));
      // pescoço e cabeça
      const hx = a ? 16 : 22, hy = (a ? 12 : 14) + b;
      s.push(limb(26, 29, hx, hy + 5, 8, c, 3), E(hx + 0.5, hy + 8, 3.6, 4, bel, 3.2, { flat: true }));
      s.push(E(hx, hy, 10, 8, c, 4));
      s.push(...crystal(hx - 4, hy - 6, 3, 6, -0.4, q, 4.5), ...crystal(hx + 4, hy - 6, 3, 6, 0.4, q, 4.5));
      const ey = hy;
      s.push(...eye(hx - 4, ey, 2.8, 3.5, 40, { iris: '#c040c0' }), ...eye(hx + 4, ey, 2.8, 3.5, 40, { iris: '#c040c0' }));
      s.push(blush(hx - 7.5, ey + 4, 1.6, 1), blush(hx + 7.5, ey + 4, 1.6, 1));
      if (a) s.push(...openMouth(hx, ey + 5, 2.4, 2), limb(hx, ey + 6, hx - 1, ey + 10, 1, null, 46, { solid: '#ff4a6a' }), brow(hx - 8, ey - 6, 5, 1, -1), brow(hx + 3, ey - 6, 5, 1, 1));
      else s.push(...catMouth(hx + 0.5, ey + 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const c = R(272, 45, 56), q = R(300, 55, 78), b = f === 1 ? 1 : 0;
        return [
          E(8, 13.5, 7, 2.4, c, 1), E(9 - b, 11, 4.5, 2, c, 2), ...crystal(12, 12, 2, 3.5, 0.5, q, 1.5),
          E(7 - b, 6.5, 4, 3.4, c, 3), ...crystal(7 - b, 4, 2, 3.5, 0, q, 3.5),
          ...meye(5 - b, 6, false), ...meye(8 - b, 6, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 9: CASTELO DAS NUVENS
  // =====================================================================
  // Algodoce: nuvenzinha de algodão-doce com orelhas (fofa e fraca)
  D.ovelha_nuvem = {
    name: 'Algodoce', w: 42, h: 40,
    shapes: f => {
      const pink = R(330, 60, 80), blue = R(200, 55, 80), b = f === 1 ? 1 : 0, a = f === 2, y = a ? -2 : (b ? -1.5 : 0);
      const s = [];
      // orelhas
      s.push(E(13, 8 + y, 3.2, 7, pink, 1, { rot: -0.3 }), E(29, 8 + y, 3.2, 7, pink, 1, { rot: 0.3 }));
      s.push(SE(13, 8.5 + y, 1.4, 4.5, '#ffb0d0', 1.1, { rot: -0.3 }), SE(29, 8.5 + y, 1.4, 4.5, '#ffb0d0', 1.1, { rot: 0.3 }));
      // nuvem fofa
      s.push(E(21, 23 + y, 15, 10, pink, 2));
      [[8, 25, 6], [14, 17, 6.5], [22, 15, 7], [30, 18, 6], [34, 26, 5.5], [21, 30, 7], [11, 30, 5], [31, 31, 5]].forEach(([x, yy, r], i) => s.push(E(x, yy + y, r, r * 0.9, i % 3 === 2 ? blue : pink, 2.1 + i * 0.01)));
      // gotinhas de açúcar
      s.push(...sparks([[6, 36 - b], [20, 39 - b], [35, 37 - b]], '#ffe0f0'), ...sparks([[3, 8 + b], [39, 12 - b]], '#ffffff'));
      const ey = 22 + y;
      s.push(...eye(16.5, ey, 2.5, 3.3, 40, { iris: '#c04080' }), ...eye(25.5, ey, 2.5, 3.3, 40, { iris: '#c04080' }));
      s.push(blush(12.5, ey + 4, 2, 1.1, 38, '#ff6aa0'), blush(29.5, ey + 4, 2, 1.1, 38, '#ff6aa0'));
      if (a) s.push(...openMouth(21, ey + 5, 1.8, 1.5), brow(13, ey - 5.5, 4, 1, -1), brow(23, ey - 5.5, 4, 1, 1));
      else s.push(...catMouth(21.5, ey + 4.5));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const pink = R(330, 60, 80), blue = R(200, 55, 80), b = f === 1 ? 1 : 0;
        return [
          E(5, 3 - b, 1.5, 3, pink, 1, { rot: -0.3 }), E(11, 3 - b, 1.5, 3, pink, 1, { rot: 0.3 }),
          E(8, 9 - b, 6.5, 4.5, pink, 2), E(3.5, 10 - b, 3, 2.8, pink, 2.1), E(12.5, 10 - b, 3, 2.8, blue, 2.1), E(8, 6.5 - b, 3.6, 3, pink, 2.2),
          ...meye(6, 8 - b, false), ...meye(9, 8 - b, false),
        ];
      },
    },
  };

  // Ventoinha: pipa-passarinho que voa com o vento
  D.pipa_vento = {
    name: 'Ventoinha', w: 42, h: 46,
    shapes: f => {
      const blue = R(205, 62, 54), yel = R(48, 90, 60), red = R(355, 72, 58), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const tilt = a ? 0.35 : b ? 0.08 : -0.08, cx = 20, cy = 17 + (b ? -1 : 0);
      const rot = pts => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(tilt) - (y - cy) * Math.sin(tilt), cy + (x - cx) * Math.sin(tilt) + (y - cy) * Math.cos(tilt)]);
      // rabo de laços
      const tail = [[20, 31], [17 + b * 2, 35], [22 - b * 2, 39], [18 + b * 2, 43]];
      for (let i = 0; i < tail.length - 1; i++) s.push(limb(tail[i][0], tail[i][1], tail[i + 1][0], tail[i + 1][1], 0.9, null, 0.5, { solid: '#e8e0f0' }));
      tail.slice(1).forEach(([x, y], i) => s.push(P([[x - 3, y - 2], [x, y], [x - 3, y + 2]], i % 2 ? yel : red, 0.6), P([[x + 3, y - 2], [x, y], [x + 3, y + 2]], i % 2 ? yel : red, 0.6)));
      // losango em 4 gomos
      const T = [cx, cy - 15], Rr = [cx + 15, cy], B = [cx, cy + 15], Lf = [cx - 15, cy], C = [cx, cy];
      s.push(P(rot([T, Rr, C]), blue, 2), P(rot([Rr, B, C]), yel, 2.01), P(rot([B, Lf, C]), blue, 2.02), P(rot([Lf, T, C]), yel, 2.03));
      s.push(limb(...rot([T])[0], ...rot([B])[0], 0.8, null, 2.2, { solid: '#7a5a3a' }), limb(...rot([Lf])[0], ...rot([Rr])[0], 0.8, null, 2.2, { solid: '#7a5a3a' }));
      // asinhas
      const wf = b ? -3 : 0;
      s.push(E(3, cy + 2 + wf, 4, 2, blue, 1.5, { rot: -0.4 + (b ? -0.3 : 0) }), E(37, cy + 2 + wf, 4, 2, blue, 1.5, { rot: 0.4 + (b ? 0.3 : 0) }));
      // rosto
      const ey = cy + 1;
      s.push(E(cx, ey + 1, 7, 5.5, yel, 3, { light: 0.1 }));
      s.push(...eye(cx - 3.2, ey, 2.2, 3, 40, { iris: '#2a5ab0' }), ...eye(cx + 3.2, ey, 2.2, 3, 40, { iris: '#2a5ab0' }));
      s.push(P([[cx - 1.5, ey + 3], [cx + 1.5, ey + 3], [cx, ey + 5]], red, 42));
      if (a) s.push(brow(cx - 6, ey - 5, 4, 1, -1), brow(cx + 2, ey - 5, 4, 1, 1), ...sparks([[2, 4], [38, 2], [40, 30], [1, 30]], '#e8f8ff'));
      else s.push(...sparks([[3 + b, 6], [37 - b, 8]], '#e8f8ff'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const blue = R(205, 62, 54), yel = R(48, 90, 60), red = R(355, 72, 58), b = f === 1 ? 1 : 0;
        return [
          limb(8, 11, 6 + b * 2, 15, 0.8, null, 0.5, { solid: '#e8e0f0' }), SE(6 + b * 2, 14.5, 1.3, 1, red[2], 0.6),
          P([[8, 0 + b], [14, 6 + b], [8, 6 + b]], blue, 2), P([[14, 6 + b], [8, 12 + b], [8, 6 + b]], yel, 2.01), P([[8, 12 + b], [2, 6 + b], [8, 6 + b]], blue, 2.02), P([[2, 6 + b], [8, 0 + b], [8, 6 + b]], yel, 2.03),
          ...meye(6, 5 + b, false), ...meye(9, 5 + b, false),
        ];
      },
    },
  };

  Object.assign(Creatures.defs, D);

  // =====================================================================
  // PALETA DOURADA
  // =====================================================================
  const lum = c => { const [r, g, b] = Gfx.rgb(c); const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255; return { l: (mx + mn) / 2 * 100, s: mx - mn, r, g, b }; };
  const gRampCache = {}, gSolidCache = {};
  function goldRamp(ramp) {
    const k = ramp[2];
    if (!gRampCache[k]) {
      const L = lum(k).l;
      gRampCache[k] = R(44 - (L < 40 ? 6 : 0), 88, Math.max(34, Math.min(66, 30 + L * 0.48)));
    }
    return gRampCache[k];
  }
  function goldSolid(col) {
    if (gSolidCache[col]) return gSolidCache[col];
    const c = lum(col);
    let out;
    // mantém olhos escuros, brilhos brancos, bochechas/boca rosadas
    if (c.l < 24 || c.l > 93) out = col;
    else if (c.r > c.g + 40 && c.r > c.b + 10 && c.s > 0.35 && c.b > c.g - 20) out = col;
    else out = `hsl(${46 - (c.l < 45 ? 6 : 0)},92%,${Math.round(Math.max(30, Math.min(88, 26 + c.l * 0.62)))}%)`;
    return (gSolidCache[col] = out);
  }
  const goldShapes = shapes => shapes.map(s => {
    const o = Object.assign({}, s);
    if (s.ramp) o.ramp = goldRamp(s.ramp);
    else if (s.solid) o.solid = goldSolid(s.solid);
    return o;
  });
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  // faixa de brilho diagonal + estrelinhas (posição muda com o quadro)
  function shine(c, id, frame) {
    const w = c.width, h = c.height, x = c.getContext('2d'), img = x.getImageData(0, 0, w, h), d = img.data;
    const band = ((frame | 0) % 2 ? 0.62 : 0.32) * (w + h), bw = Math.max(2, (w + h) * 0.05);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const i = (yy * w + xx) * 4; if (d[i + 3] < 200) continue;
      const lu = d[i] + d[i + 1] + d[i + 2]; if (lu < 160) continue; // não clareia o contorno
      const k = Math.abs(xx + yy - band);
      if (k < bw) { const t = 1 - k / bw; d[i] = Math.min(255, d[i] + 90 * t); d[i + 1] = Math.min(255, d[i + 1] + 80 * t); d[i + 2] = Math.min(255, d[i + 2] + 50 * t); }
    }
    x.putImageData(img, 0, 0);
    // estrelinhas em pontos da borda superior
    const big = w > 24, n = big ? 3 : 1, seed = hash(id) + (frame | 0) * 977;
    const tops = [];
    for (let xx = 2; xx < w - 2; xx++) for (let yy = 0; yy < h; yy++) if (d[(yy * w + xx) * 4 + 3] > 200) { tops.push([xx, yy]); break; }
    for (let k = 0; k < n && tops.length; k++) {
      const [sx, sy] = tops[(seed * (k + 3) * 7919) % tops.length];
      const yy = Math.max(1, sy + (big ? 1 : 0));
      x.fillStyle = '#fff6c0';
      if (big) { x.fillRect(sx - 2, yy, 5, 1); x.fillRect(sx, yy - 2, 1, 5); }
      else { x.fillRect(sx - 1, yy, 3, 1); x.fillRect(sx, yy - 1, 1, 3); }
      x.fillStyle = '#ffffff'; x.fillRect(sx, yy, 1, 1);
    }
    return c;
  }
  const gcache = {};
  function golden(id, frame = 0, kind = 'battle', mood) {
    const d = Creatures.defs[id]; if (!d) return null;
    let src, w, h;
    if (kind === 'map') { if (!d.map) return null; src = d.map.shapes(frame | 0); w = d.map.w; h = d.map.h; }
    else if (kind === 'portrait') { if (!d.portrait) return golden(id, 0, 'map'); src = d.portrait.shapes(0); w = d.portrait.w; h = d.portrait.h; }
    else { if (!d.shapes) return null; src = d.shapes(frame | 0, mood); w = d.w; h = d.h; }
    const key = kind + '|' + id + '|' + frame + '|' + (mood || '');
    if (!gcache[key]) gcache[key] = shine(Gfx.renderFigure(goldShapes(src), w, h, { outline: '#4a2a0c', innerLines: true }), id, frame);
    return gcache[key];
  }
  Creatures.golden = golden;
  const oldClear = Creatures.clearCache;
  Creatures.clearCache = () => { if (oldClear) oldClear(); for (const k in gcache) delete gcache[k]; };
})();
