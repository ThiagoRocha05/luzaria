// Criaturas, chefes, mascote e NPCs: figuras por primitivas (Gfx.renderFigure).
// Creatures.battle(id, frame, humor?) / Creatures.map(id, frame) / Creatures.portrait(id)
(function () {
  const R = Gfx.ramp;
  const OUT = '#241a30';
  const DARK = '#2a1d3d', WHITE = '#ffffff', BLUSH = '#ff8fae', MOUTH = '#7a2238', TONGUE = '#ff7a9a';

  // ---------- primitivas ----------
  const E = (x, y, rx, ry, ramp, z, o) => Object.assign({ t: 'e', x, y, rx, ry, ramp, z }, o);
  const Rc = (x, y, w, h, r, ramp, z, o) => Object.assign({ t: 'r', x, y, w, h, r, ramp, z }, o);
  const P = (pts, ramp, z, o) => Object.assign({ t: 'p', pts, ramp, z }, o);
  const SE = (x, y, rx, ry, col, z, o) => Object.assign({ t: 'e', x, y, rx, ry, solid: col, z }, o);
  const SP = (pts, col, z, o) => Object.assign({ t: 'p', pts, solid: col, z }, o);
  const SR = (x, y, w, h, col, z, o) => Object.assign({ t: 'r', x, y, w, h, solid: col, z }, o);
  const px = (x, y, col, z = 60) => ({ t: 'r', x, y, w: 1, h: 1, solid: col, z });
  const pxs = (list, col, z = 60) => list.map(([x, y]) => px(x, y, col, z));
  const mirror = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
  const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  const solid = c => [c, c, c, c, c];
  // membro/graveto: quadrilátero de espessura w entre dois pontos
  function limb(x0, y0, x1, y1, w, ramp, z, o) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    return P([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], ramp, z, o);
  }
  // desloca uma lista de formas
  function off(list, dx, dy) {
    return list.map(sh => { const c = Object.assign({}, sh); if (c.t === 'p') c.pts = shift(c.pts, dx, dy); else { c.x += dx; c.y += dy; } return c; });
  }

  // olho grande de batalha: pupila escura, íris na parte de baixo, brilho branco grande + pontinho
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
  // olho de mapa: 1x2 ou 2x2 com brilho
  function meye(x, y, big, col = DARK, z = 60) {
    if (!big) return [px(x, y, col, z), px(x, y + 1, col, z)];
    return [px(x, y, WHITE, z), px(x + 1, y, col, z), px(x, y + 1, col, z), px(x + 1, y + 1, col, z)];
  }
  const blush = (x, y, rx = 2.5, ry = 1.3, z = 38, col = BLUSH) => SE(x, y, rx, ry, col, z);
  // sobrancelha inclinada (polígono grosso): dir 1 = brava (desce para o centro), -1 = triste
  function brow(x, y, w, dir, side, z = 45, col = DARK, th = 2) {
    const inner = side < 0 ? x + w : x; // lado do centro do rosto
    const outer = side < 0 ? x : x + w;
    const yi = y + dir * 2, yo = y - dir * 1;
    return SP([[outer, yo], [inner, yi], [inner, yi + th], [outer, yo + th]], col, z);
  }
  // boquinha "w" de gato (pixels), centrada em x (x inteiro = entre pixels)
  const catMouth = (x, y, col = DARK, z = 45) => pxs([[x - 3, y], [x - 2, y + 1], [x - 1, y], [x, y], [x + 1, y + 1], [x + 2, y]], col, z);
  const smile = (x, y, w, col = DARK, z = 45) => { const s = []; for (let i = 0; i < w; i++) s.push(px(x + i, y + (i === 0 || i === w - 1 ? 0 : 1), col, z)); return s; };
  const frown = (x, y, w, col = DARK, z = 45) => { const s = []; for (let i = 0; i < w; i++) s.push(px(x + i, y + (i === 0 || i === w - 1 ? 1 : 0), col, z)); return s; };
  // boca em "D" (sorriso aberto): metade de baixo de uma elipse + língua
  function dMouth(x, y, rx, ry, z = 44) {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; pts.push([x + Math.cos(t) * rx, y + Math.sin(t) * ry]); }
    const tp = []; for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8; tp.push([x + Math.cos(t) * rx * 0.6, y + ry * 0.35 + Math.sin(t) * ry * 0.6]); }
    return [SP(pts, MOUTH, z), SP(tp, TONGUE, z + 1)];
  }
  // leque (concha de vieira): arco de a0 a a1 com borda ondulada
  function fan(cx, cy, rx, ry, a0, a1, n, ramp, z, ridge) {
    const pts = [[cx, cy]], out = [];
    for (let i = 0; i <= n * 2; i++) { const t = a0 + (a1 - a0) * i / (n * 2), k = i % 2 ? 1 : 0.9; pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
    out.push(P(pts, ramp, z));
    if (ridge) for (let i = 1; i < n; i++) { const t = a0 + (a1 - a0) * i / n; out.push(SP([[cx - 0.5, cy], [cx + 0.5, cy], [cx + Math.cos(t) * rx * 0.88 + 0.6, cy + Math.sin(t) * ry * 0.88], [cx + Math.cos(t) * rx * 0.88 - 0.6, cy + Math.sin(t) * ry * 0.88]], ridge, z + 0.2)); }
    return out;
  }
  const openMouth = (x, y, rx, ry, z = 44) => [SE(x, y, rx, ry, MOUTH, z), SE(x, y + ry * 0.45, rx * 0.65, ry * 0.5, TONGUE, z + 1)];

  // ---------- paletas por região ----------
  const PAL = {
    lima: R(92, 72, 56), grama: R(118, 55, 44), amarelo: R(44, 88, 62), creme: R(40, 55, 86), rosa: R(345, 70, 74),
    marrom: R(24, 50, 42), musgo: R(105, 45, 36), cogu: R(356, 76, 54), ferrugem: R(18, 60, 46),
    areia: R(38, 55, 74), mar: R(200, 70, 56), aqua: R(185, 65, 62), coral: R(8, 78, 56),
    laranja: R(26, 85, 56), brasa: R(10, 82, 52), cacto: R(125, 50, 44), ouro: R(45, 90, 58),
    gelo: R(195, 60, 80), neve: R(210, 35, 94), azul: R(222, 62, 46),
    lilas: R(268, 45, 80), nuvem: R(250, 35, 88), chuva: R(208, 75, 60),
  };

  const D = {};

  // =====================================================================
  // REGIÃO 1: VALE DO AMANHECER (pradaria)
  // =====================================================================
  D.gosminha = {
    name: 'Gosminha', w: 40, h: 36,
    shapes: f => {
      const g = PAL.lima, b = f === 1 ? 1 : 0, a = f === 2;
      const top = a ? -3 : b;
      const s = [
        E(20, 24 + b * 0.5 + (a ? -1 : 0), a ? 13 : 15, (a ? 12 : 11) - b * 0.5, g, 1),
        E(20, 17 + top, a ? 8 : 9, 10, g, 1),
        P([[20, 3 + top], [25, 12 + top], [15, 12 + top]], g, 1),
        SE(12.5, 17 + top, 1.6, 3.2, '#f4ffd8', 20, { rot: 0.5 }),
        px(15, 12 + top, '#f4ffd8', 20),
        SE(29, 30, 1.2, 1.2, R(92, 72, 56)[1], 3), SE(9, 28, 1, 1, R(92, 72, 56)[1], 3),
      ];
      const ey = 21 + (a ? -1 : b);
      s.push(...eye(15, ey, 3, 4.2, 40, { iris: '#2f7a3a' }), ...eye(25, ey, 3, 4.2, 40, { iris: '#2f7a3a' }));
      s.push(blush(10, ey + 5), blush(30, ey + 5));
      if (a) { s.push(...openMouth(20, ey + 7, 3, 2.5), brow(11, ey - 7, 6, 1, -1), brow(23, ey - 7, 6, 1, 1)); }
      else s.push(...catMouth(20, ey + 6));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const g = PAL.lima, b = f === 1 ? 1 : 0;
        return [
          E(8, 11.5 + b * 0.5, 6.5 + b * 0.5, 4 - b * 0.5, g, 1), E(8, 8 + b, 4, 4.5, g, 1), P([[8, 2 + b], [10.5, 6 + b], [5.5, 6 + b]], g, 1),
          px(5, 8 + b, '#f4ffd8', 20),
          ...meye(6, 9 + b, false), ...meye(9, 9 + b, false),
        ];
      },
    },
  };

  D.coelho_espinho = {
    name: 'Coelho-Espinho', w: 46, h: 44,
    shapes: f => {
      const fur = PAL.amarelo, sp = R(132, 58, 40), cr = PAL.creme, b = f === 1 ? 1 : 0, a = f === 2;
      const k = a ? 3 : 0; // espinhos eriçados
      const hy = b;
      const s = [];
      // leque de espinhos atrás (estrela)
      const star = [];
      const n = 6, cx = 20, cy = 27;
      for (let i = 0; i <= n * 2; i++) {
        const ang = Math.PI * (0.98 + 1.04 * i / (n * 2));
        const r = i % 2 === 0 ? 11 : 20 + k;
        star.push([cx + Math.cos(ang) * r * 1.0, cy + Math.sin(ang) * r * 0.85 + (i % 2 ? hy : 0)]);
      }
      star.push([cx + 10, cy + 10], [cx - 10, cy + 10]);
      s.push(P(star, sp, 0));
      s.push(P([[11, 30], [1 - k, 35], [12, 37]], sp, 0), P(mirror([[11, 30], [1 - k, 35], [12, 37]], 20), sp, 0));
      // orelhas
      s.push(E(14, 9 + hy, 3.5, 8.5, fur, 2, { rot: -0.22 }), E(26, 9 + hy, 3.5, 8.5, fur, 2, { rot: 0.22 }));
      s.push(SE(14.3, 9 + hy, 1.4, 6, '#ffb0c4', 3, { rot: -0.22 }), SE(25.7, 9 + hy, 1.4, 6, '#ffb0c4', 3, { rot: 0.22 }));
      // corpo e cabeça
      s.push(E(20, 33 + b * 0.5, 10, 8.5 - b * 0.5, fur, 3), E(20, 34, 6, 6, cr, 4, { flat: true }));
      s.push(E(20, 21 + hy, 11, 9, fur, 5));
      s.push(E(20, 25 + hy, 6, 3.5, cr, 6, { flat: true }));
      s.push(E(13, 40, 4.5, 2.6, fur, 6), E(27, 40, 4.5, 2.6, fur, 6));
      s.push(E(12.5, 33, 2.5, 3, fur, 6), E(27.5, 33, 2.5, 3, fur, 6));
      s.push(...eye(15.5, 20 + hy, 2.6, 3.6, 40, { iris: '#a0522a' }), ...eye(24.5, 20 + hy, 2.6, 3.6, 40, { iris: '#a0522a' }));
      s.push(SE(20, 23.5 + hy, 1.4, 1, '#ff6f91', 45), ...catMouth(20, 25 + hy));
      s.push(blush(11.5, 25 + hy), blush(28.5, 25 + hy));
      if (a) s.push(brow(12, 15 + hy, 6, 1, -1), brow(22, 15 + hy, 6, 1, 1));
      return off(s, 3, 0);
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = PAL.amarelo, sp = PAL.grama, b = f === 1 ? 1 : 0;
        return [
          P([[4, 10], [0, 9], [4, 13]], sp, 0), P([[12, 10], [16, 9], [12, 13]], sp, 0), P([[6, 7 + b], [8, 3 + b], [10, 7 + b]], sp, 0),
          E(5.5, 3 + b, 1.5, 3.2, fur, 2, { rot: -0.2 }), E(10.5, 3 + b, 1.5, 3.2, fur, 2, { rot: 0.2 }),
          E(8, 12.5, 4.5, 3, fur, 3), E(8, 8.5 + b, 5, 4, fur, 4),
          ...meye(5, 8 + b, false), ...meye(10, 8 + b, false), px(7, 10 + b, '#ff6f91'), px(8, 10 + b, '#ff6f91'),
        ];
      },
    },
  };

  D.besouro_casco = {
    name: 'Besouro-Casco', w: 46, h: 38,
    shapes: f => {
      const sh = R(96, 68, 46), hd = R(262, 38, 34), hn = PAL.ouro, wing = R(185, 60, 86), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // patinhas (3 de cada lado)
      [[15, 27, 6, 25], [15, 30, 4, 32], [17, 32, 9, 37]].forEach(([x0, y0, x1, y1]) => {
        const dx = a ? -2 : 0;
        s.push(limb(x0, y0, x1 + dx, y1, 2.4, hd, 1), limb(46 - x0, y0, 46 - x1 - dx, y1, 2.4, hd, 1));
      });
      const oy = b;
      if (a) {
        // casco aberto, asinhas aparecendo
        s.push(E(12, 12, 6, 11, wing, 0.5, { rot: -0.6, flat: true }), E(34, 12, 6, 11, wing, 0.5, { rot: 0.6, flat: true }));
        s.push(E(13, 18, 10, 12, sh, 2, { rot: 0.35 }), E(33, 18, 10, 12, sh, 2, { rot: -0.35 }));
        s.push(SE(9, 13, 2.6, 1.6, sh[0], 3, { rot: 0.9 }), SE(30, 11, 1.6, 1, sh[0], 3, { rot: -0.3 }));
      } else {
        s.push(E(23, 18 + oy, 19, 13, sh, 2));
        s.push(SR(22, 5 + oy, 2, 22, sh[4], 3));
        s.push(SE(14, 11 + oy, 4.5, 2.4, sh[0], 3, { rot: -0.45 }), SE(31, 10 + oy, 2, 1.2, sh[0], 3, { rot: 0.4 }));
        [[10, 19], [16, 23], [33, 20], [28, 14], [14, 15]].forEach(([x, y], i) => s.push(SE(x, y + oy, i === 4 ? 1.2 : 1.8, i === 4 ? 1.2 : 1.6, R(60, 80, 60)[1], 3)));
      }
      s.push(E(23, 29, 10, 7, hd, 5));
      const hy = a ? -3 : 0;
      s.push(P([[20, 25], [21, 12 + hy], [23, 7 + hy], [27, 5 + hy], [25, 10 + hy], [26, 25]], hn, 6));
      s.push(...eye(18.5, 29, 3, 3.6, 40, { iris: '#38a0ff' }), ...eye(27.5, 29, 3, 3.6, 40, { iris: '#38a0ff' }));
      s.push(...smile(21, 33, 4, '#140e22'), blush(14, 32, 1.8, 1.1), blush(32, 32, 1.8, 1.1));
      if (a) s.push(brow(14, 23, 6, 1, -1, 45, '#140e22'), brow(26, 23, 6, 1, 1, 45, '#140e22'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(96, 68, 46), hd = R(262, 38, 34), b = f === 1 ? 1 : 0;
        return [
          limb(5, 11, 1, 10 - b, 1.5, hd, 0), limb(11, 11, 15, 10 + b, 1.5, hd, 0), limb(5, 12, 1, 14 + b, 1.5, hd, 0), limb(11, 12, 15, 14 - b, 1.5, hd, 0),
          E(8, 7, 7, 5.5, sh, 2), SR(7.5, 2, 1, 7, sh[4], 3), px(4, 4, sh[0], 4), px(5, 4, sh[0], 4),
          E(8, 11.5, 4.5, 3, hd, 4),
          P([[7, 10], [8, 4], [9.5, 3], [9, 10]], PAL.ouro, 5), ...meye(5, 11, false, '#fff'), ...meye(10, 11, false, '#fff'),
        ];
      },
    },
  };

  D.cogumelo_soneca = {
    name: 'Cogumelo-Soneca', w: 36, h: 42,
    shapes: f => {
      const cap = R(38, 88, 58), st = PAL.creme, b = f === 1 ? 1 : 0, a = f === 2;
      const s = [
        E(18, 15 + b, 16, 11, cap, 3), SE(18, 22 + b, 11, 2.5, '#d89a6a', 4),
        SE(9, 11 + b, 3, 2.4, '#fff4dc', 5), SE(20, 7 + b, 3.6, 2.6, '#fff4dc', 5), SE(28.5, 14 + b, 2.6, 2.6, '#fff4dc', 5), SE(15, 15.5 + b, 1.8, 1.6, '#fff4dc', 5),
        px(8, 10 + b, WHITE, 6), px(19, 6 + b, WHITE, 6), px(18, 6 + b, WHITE, 6),
        Rc(9, 20, 18, 17, 7, st, 2, { round: true }),
        E(12, 38, 4.5, 2.6, R(30, 50, 60), 3), E(24, 38, 4.5, 2.6, R(30, 50, 60), 3),
        E(8.5, 29, 2.2, 3.2, st, 3), E(27.5, 29, 2.2, 3.2, st, 3),
        blush(12, 31, 2, 1.2), blush(24, 31, 2, 1.2),
      ];
      if (a) {
        // acordado e resmungão: pálpebras pesadas
        s.push(...eye(14, 28, 2.4, 3, 40, { iris: '#7a4a20' }), ...eye(22, 28, 2.4, 3, 40, { iris: '#7a4a20' }));
        s.push(SR(11, 24, 6, 3, R(40, 55, 86)[1], 47), SR(19, 24, 6, 3, R(40, 55, 86)[1], 47), SR(11, 27, 6, 1, DARK, 47), SR(19, 27, 6, 1, DARK, 47));
        s.push(...frown(16, 33, 4));
      } else {
        // dormindo: olhos fechados em arco e bolha
        s.push(...pxs([[12, 27], [13, 28], [14, 28], [15, 27], [20, 27], [21, 28], [22, 28], [23, 27]], DARK));
        s.push(SE(18, 33, 1.2, 1 + b * 0.4, MOUTH, 44));
        const r = 2.5 + b * 1.5;
        s.push(SE(22 + r * 0.6, 31 - r * 0.4, r, r, '#bfe8ff', 50), px(Math.floor(22 + r * 0.3), Math.floor(30 - r * 0.8), WHITE, 51));
      }
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const cap = R(38, 88, 58), st = PAL.creme, b = f === 1 ? 1 : 0;
        return [
          E(8, 6 + b, 7, 4.5, cap, 3), SE(5, 4.5 + b, 1.3, 1, '#fff', 5), SE(10, 3.5 + b, 1.5, 1, '#fff', 5), SE(12, 6.5 + b, 1, 1, '#fff', 5),
          Rc(4, 8, 8, 7, 3, st, 2), px(5, 11, DARK), px(6, 11, DARK), px(9, 11, DARK), px(10, 11, DARK),
        ];
      },
    },
  };

  D.javali = {
    name: 'Javali Resmungão', w: 88, h: 80, boss: true,
    shapes: f => {
      const fur = R(22, 58, 44), bel = R(34, 50, 74), sn = R(350, 60, 72), tf = R(40, 90, 60), tk = R(45, 25, 94), hoof = R(260, 25, 30);
      const b = f === 1 ? 1 : 0, a = f === 2, hy = (a ? 4 : 0) + b;
      const s = [];
      // pernas
      [[18, 62], [62, 62]].forEach(([x, y]) => { s.push(Rc(x, y, 9, 13, 3, fur, 1), Rc(x - 1, y + 10, 11, 5, 2, hoof, 2)); });
      [[30, 66], [50, 66]].forEach(([x, y]) => { s.push(Rc(x, y, 9, 10, 3, fur, 3), Rc(x - 1, y + 7, 11, 5, 2, hoof, 4)); });
      // corpo
      s.push(E(44, 50 + b * 0.5, 36, 22 - b * 0.5, fur, 2), E(44, 58, 18, 11, bel, 3, { flat: true }));
      // tufo (topete)
      const t = a ? 4 : 0;
      s.push(P(shift([[36, 26], [33, 15], [36, 8 - t], [43, 3 - t], [52, 2 - t], [58, 6 - t], [52, 6 - t], [47, 9], [53, 11 - t], [56, 16 - t], [50, 15], [47, 18], [50, 26]], 0, hy), tf, 6));
      s.push(P(shift([[38, 22], [31, 12 - t], [29, 6 - t], [35, 10], [41, 18]], 0, hy), tf, 5.5));
      // orelhas
      s.push(P([[22, 30 + hy], [16, 14 + hy], [33, 23 + hy]], fur, 5), P([[66, 30 + hy], [72, 14 + hy], [55, 23 + hy]], fur, 5));
      s.push(SP([[23, 27 + hy], [19, 18 + hy], [29, 24 + hy]], '#ff9ab0', 5.5), SP([[65, 27 + hy], [69, 18 + hy], [59, 24 + hy]], '#ff9ab0', 5.5));
      // cabeça
      s.push(E(44, 38 + hy, 24, 17, fur, 7));
      s.push(E(26, 44 + hy, 6, 5, fur, 7.5), E(62, 44 + hy, 6, 5, fur, 7.5)); // bochechas infladas
      // focinho
      s.push(E(44, 47 + hy, 11, 7.5, sn, 9), SE(40, 47 + hy, 2, 2.6, '#7a2a3a', 10), SE(48, 47 + hy, 2, 2.6, '#7a2a3a', 10));
      // presas
      s.push(P([[33, 51 + hy], [28, 47 + hy], [27, 42 + hy], [31, 46 + hy], [36, 49 + hy]], tk, 8.5), P([[55, 51 + hy], [60, 47 + hy], [61, 42 + hy], [57, 46 + hy], [52, 49 + hy]], tk, 8.5));
      // olhos bravos
      s.push(...eye(34, 35 + hy, 3.5, 4.2, 40, { iris: '#7a3a10', sclera: WHITE }), ...eye(54, 35 + hy, 3.5, 4.2, 40, { iris: '#7a3a10', sclera: WHITE }));
      s.push(brow(28, 28 + hy, 10, 1, -1, 45, '#3a1a10', 3), brow(50, 28 + hy, 10, 1, 1, 45, '#3a1a10', 3));
      s.push(blush(25, 44 + hy, 3, 1.5), blush(63, 44 + hy, 3, 1.5));
      // bico emburrado
      s.push(...frown(41, 56 + hy, 6, '#3a1a10'));
      if (a) {
        s.push(SE(31, 52 + hy, 3, 2.5, '#ffffff', 30), SE(27, 55 + hy, 2, 1.8, '#f0f4ff', 30), SE(57, 52 + hy, 3, 2.5, '#ffffff', 30), SE(61, 55 + hy, 2, 1.8, '#f0f4ff', 30));
      }
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const fur = R(22, 58, 44), sn = R(350, 60, 72), tf = R(40, 90, 60), b = f === 1 ? 1 : 0;
        return [
          Rc(4, 18, 4, 5, 1, fur, 1), Rc(16, 18, 4, 5, 1, fur, 1),
          E(12, 15, 10, 7, fur, 2),
          P(shift([[9, 7], [9, 3], [12, 0], [16, 0], [14, 2], [16, 4], [14, 7]], 0, b), tf, 6),
          P([[5, 9 + b], [3, 3 + b], [9, 6 + b]], fur, 3), P([[19, 9 + b], [21, 3 + b], [15, 6 + b]], fur, 3),
          E(12, 11 + b, 8, 6, fur, 5), E(12, 14 + b, 4, 2.6, sn, 6), px(11, 14 + b, '#7a2a3a', 7), px(13, 14 + b, '#7a2a3a', 7),
          px(7, 16 + b, '#fff', 7), px(17, 16 + b, '#fff', 7),
          ...meye(8, 10 + b, false), ...meye(15, 10 + b, false), px(7, 9 + b, '#3a1a10'), px(17, 9 + b, '#3a1a10'),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 2: FLORESTA SUSSURRANTE
  // =====================================================================
  D.lobo_folha = {
    name: 'Lobo-Folha', w: 48, h: 46,
    shapes: f => {
      const fur = R(24, 52, 44), cr = R(36, 55, 84), lf = R(112, 62, 44), b = f === 1 ? 1 : 0, a = f === 2, hy = b;
      const s = [];
      // rabo com ponta de folha
      s.push(E(38, 33, 4, 8, fur, 0, { rot: 0.7 }), P([[41, 27], [47, 17], [44, 28]], lf, 0.5), E(43, 24, 3, 6, lf, 0.4, { rot: 0.6 }));
      // corpo e patas
      s.push(E(24, 35 + b * 0.5, 11, 9 - b * 0.5, fur, 1), E(24, 33, 5.5, 7, cr, 2, { flat: true }));
      s.push(Rc(16, 36, 6, 9, 3, fur, 3, { round: true }), Rc(26, 36, 6, 9, 3, fur, 3, { round: true }));
      s.push(E(19, 43.5, 3.5, 2, cr, 4), E(29, 43.5, 3.5, 2, cr, 4));
      // orelhas de folha
      const ear = [[14, 15], [9, 7], [8, -1], [15, 4], [20, 10]];
      s.push(P(shift(ear, 0, hy), lf, 4), P(shift(mirror(ear, 24), 0, hy), lf, 4));
      s.push(SP(shift([[14, 12], [10, 2], [11, 2], [15, 11]], 0, hy), lf[3], 4.5), SP(shift(mirror([[14, 12], [10, 2], [11, 2], [15, 11]], 24), 0, hy), lf[3], 4.5));
      // cabeça
      s.push(E(24, 19 + hy, 12, 10, fur, 5));
      s.push(P(shift([[12, 20], [9, 26], [16, 24]], 0, hy), fur, 5), P(shift(mirror([[12, 20], [9, 26], [16, 24]], 24), 0, hy), fur, 5));
      s.push(E(24, 24.5 + hy, 6.5, 4.5, cr, 6), SE(24, 22 + hy, 2.5, 1.7, DARK, 7), px(23, 21 + hy, '#8a7aa8', 8));
      s.push(...eye(18.5, 18 + hy, 2.8, 3.8, 40, { iris: '#3aa05a' }), ...eye(29.5, 18 + hy, 2.8, 3.8, 40, { iris: '#3aa05a' }));
      s.push(blush(14.5, 23 + hy, 2, 1.2), blush(33.5, 23 + hy, 2, 1.2));
      if (a) { s.push(...openMouth(24, 26.5 + hy, 2.5, 2), px(22, 25 + hy, WHITE, 46), px(26, 25 + hy, WHITE, 46), brow(14, 13 + hy, 6, 1, -1), brow(28, 13 + hy, 6, 1, 1)); }
      else s.push(...catMouth(24, 25 + hy));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(24, 52, 44), cr = R(36, 55, 84), lf = R(112, 62, 44), b = f === 1 ? 1 : 0;
        return [
          E(13.5, 10, 2, 3.5, lf, 0, { rot: 0.5 }),
          E(8, 12, 5, 3.5, fur, 1), Rc(4.5, 12, 2.5, 4 - b, 1, fur, 2), Rc(9, 12, 2.5, 3 + b, 1, fur, 2),
          P([[4, 6 + b], [2, 0 + b], [7, 3 + b]], lf, 3), P([[12, 6 + b], [14, 0 + b], [9, 3 + b]], lf, 3),
          E(8, 7 + b, 5.5, 4.5, fur, 4), E(8, 9 + b, 2.5, 1.7, cr, 5), px(7, 8 + b, DARK, 6), px(8, 8 + b, DARK, 6),
          ...meye(5, 6 + b, false), ...meye(10, 6 + b, false),
        ];
      },
    },
  };

  D.corujinha = {
    name: 'Corujinha', w: 38, h: 42,
    shapes: f => {
      const fe = R(16, 58, 46), fc = R(36, 55, 84), wg = R(10, 55, 36), bk = PAL.ouro, b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // asas
      if (a) s.push(E(5, 18, 4, 10, wg, 1, { rot: 0.7 }), E(33, 18, 4, 10, wg, 1, { rot: -0.7 }));
      else s.push(E(6, 27, 4, 9, wg, 4, { rot: 0.15 }), E(32, 27, 4, 9, wg, 4, { rot: -0.15 }));
      s.push(E(19, 24 + b * 0.5, 14, 15 - b * 0.5, fe, 2));
      // tufos
      s.push(P(shift([[7, 14], [6, 2], [14, 9]], 0, b), fe, 2), P(shift(mirror([[7, 14], [6, 2], [14, 9]], 19), 0, b), fe, 2));
      // disco facial
      s.push(E(13.5, 19 + b, 6.5, 7, fc, 3), E(24.5, 19 + b, 6.5, 7, fc, 3));
      // barriga com penas
      s.push(E(19, 31, 8, 7, fc, 3, { flat: true }));
      [[16, 29], [21, 29], [14, 33], [19, 33], [24, 33]].forEach(([x, y]) => s.push(...pxs([[x, y], [x + 1, y + 1], [x + 2, y]], fe[2], 5)));
      // olhos com anel âmbar
      s.push(SE(13.5, 19 + b, 4.6, 4.8, '#ffb52e', 38), SE(24.5, 19 + b, 4.6, 4.8, '#ffb52e', 38));
      s.push(...eye(13.5, 19 + b, 3.2, 3.6, 40, { iris: '#7a3a10' }), ...eye(24.5, 19 + b, 3.2, 3.6, 40, { iris: '#7a3a10' }));
      s.push(P(shift([[17.5, 22], [20.5, 22], [19, 26]], 0, b), bk, 42));
      if (a) s.push(brow(9, 13 + b, 7, 1, -1), brow(22, 13 + b, 7, 1, 1));
      // pezinhos
      s.push(...pxs([[14, 39], [15, 39], [16, 39], [22, 39], [23, 39], [24, 39]], '#f0902a', 6));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fe = R(16, 58, 46), fc = R(36, 55, 84), b = f === 1 ? 1 : 0;
        return [
          P([[3, 6 + b], [3, 1 + b], [6, 4 + b]], fe, 1), P([[13, 6 + b], [13, 1 + b], [10, 4 + b]], fe, 1),
          E(8, 9 + b * 0.5, 6, 6.5 - b * 0.5, fe, 2), E(5.5, 7 + b, 2.5, 2.5, fc, 3), E(10.5, 7 + b, 2.5, 2.5, fc, 3),
          px(5, 7 + b, DARK), px(10, 7 + b, DARK), px(5, 6 + b, DARK), px(10, 6 + b, DARK), px(7, 9 + b, '#f0b030'), px(8, 9 + b, '#f0b030'),
          px(1 + b, 10, fe[3], 5), px(14 - b, 10, fe[3], 5),
        ];
      },
    },
  };

  D.planta_mordida = {
    name: 'Planta-Mordida', w: 42, h: 50,
    shapes: f => {
      const pe = R(340, 72, 64), ye = R(48, 92, 64), st = R(115, 55, 40), lf = R(120, 58, 46), dirt = R(25, 45, 34);
      const b = f === 1 ? 1 : 0, a = f === 2, hy = (a ? 2 : 0) + b, cx = 21, cy = 17 + hy;
      const s = [];
      // pétalas amarelas atrás
      for (let i = 0; i < 6; i++) { const t = -Math.PI / 2 + i * Math.PI / 3 + 0.3; s.push(E(cx + Math.cos(t) * 12, cy + Math.sin(t) * 10, 5.5, 4.5, ye, 1, { rot: t })); }
      // caule e folhas
      s.push(Rc(19, 26, 4, 18, 2, st, 0.5), E(11, 39, 8, 3.5, lf, 2, { rot: 0.45 }), E(31, 39, 8, 3.5, lf, 2, { rot: -0.45 }));
      s.push(SR(9, 38, 5, 1, lf[3], 2.5, { }), SR(28, 38, 5, 1, lf[3], 2.5));
      s.push(E(21, 46, 11, 3.5, dirt, 3));
      // cabeça botão
      s.push(E(cx, cy, 12, 10.5, pe, 4));
      s.push(...dMouth(cx, cy + 2, a ? 6 : 4.5, a ? 6 : 4));
      s.push(...eye(cx - 5, cy - 3, 2.6, 3.4, 40, { iris: '#c02a6a' }), ...eye(cx + 5, cy - 3, 2.6, 3.4, 40, { iris: '#c02a6a' }));
      s.push(blush(cx - 9, cy + 1, 1.8, 1.1, 38, '#ffd0e0'), blush(cx + 9, cy + 1, 1.8, 1.1, 38, '#ffd0e0'));
      if (a) s.push(brow(cx - 9, cy - 9, 6, 1, -1), brow(cx + 3, cy - 9, 6, 1, 1));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const pe = R(340, 72, 64), ye = R(48, 92, 64), lf = R(120, 58, 46), b = f === 1 ? 1 : 0;
        return [
          E(3.5, 5 + b, 2.5, 2, ye, 1), E(12.5, 5 + b, 2.5, 2, ye, 1), E(8, 1.5 + b, 2.5, 1.6, ye, 1),
          Rc(7, 9, 2, 6, 0, lf, 0.5), E(4.5, 14, 3.5, 1.5, lf, 2, { rot: 0.4 }), E(11.5, 14, 3.5, 1.5, lf, 2, { rot: -0.4 }),
          E(8, 6 + b, 5, 4.5, pe, 3), SR(5, 8 + b, 6, 1 + (b ? 0 : 1), MOUTH, 5), ...meye(5, 4 + b, false), ...meye(10, 4 + b, false),
        ];
      },
    },
  };

  D.sapo_bolha = {
    name: 'Sapo-Bolha', w: 42, h: 40,
    shapes: f => {
      const sk = R(150, 58, 44), bel = R(60, 60, 82), bub = '#c8f0ff', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      s.push(E(8, 36, 5, 2.5, sk, 1), E(34, 36, 5, 2.5, sk, 1));
      s.push(E(21, 28 + b * 0.5, 16, 10 - b * 0.5, sk, 2), E(21, 31, 10, 6, bel, 3, { flat: true }));
      s.push(E(13, 19 + b, 6, 5.5, sk, 3), E(29, 19 + b, 6, 5.5, sk, 3));
      s.push(...eye(13, 19 + b, 3.4, 3.8, 40, { iris: '#c86a10', sclera: WHITE }), ...eye(29, 19 + b, 3.4, 3.8, 40, { iris: '#c86a10', sclera: WHITE }));
      s.push(blush(9, 27 + b, 2.6, 1.4, 38, '#ff9a6a'), blush(33, 27 + b, 2.6, 1.4, 38, '#ff9a6a'));
      // pintas
      s.push(SE(31, 30, 1.5, 1.2, sk[3], 3.5), SE(10, 31, 1.2, 1, sk[3], 3.5));
      if (a) {
        s.push(SE(21, 27 + b, 4, 2.6, MOUTH, 44), SE(21, 31, 8, 7, bub, 50), SE(18, 28, 2, 1.6, WHITE, 51), px(25, 34, WHITE, 51));
        s.push(brow(9, 13, 6, 1, -1), brow(27, 13, 6, 1, 1));
      } else {
        const mouth = []; for (let x = 14; x <= 28; x++) mouth.push([x, 26 + b + (x > 15 && x < 27 ? 1 : 0)]);
        s.push(...pxs(mouth, sk[4], 44));
        const r = 4 + b;
        s.push(SE(21, 6 - b, r, r, bub, 50), SE(19.5, 4.5 - b, 1.3, 1.3, WHITE, 51), px(23, 8 - b, WHITE, 51));
      }
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sk = R(150, 58, 44), bel = R(60, 60, 82), b = f === 1 ? 1 : 0;
        return [
          E(8, 12 - b * 0.5, 7, 3.5 + b * 0.5, sk, 2), E(8, 13, 4, 2, bel, 3, { flat: true }),
          E(4.5, 8 - b, 2.5, 2.5, sk, 3), E(11.5, 8 - b, 2.5, 2.5, sk, 3), ...meye(4, 7 - b, true), ...meye(11, 7 - b, true),
          SR(5, 11 - b, 6, 1, sk[4], 5),
        ];
      },
    },
  };

  function cogumeloShapes(sc, f, mini) {
    // sc: escala (cogumelão = 1); retorna formas na grade 80x88
    const cap = R(356, 78, 54), st = R(38, 50, 86), spot = '#fff6e6', b = f === 1 ? 1 : 0, a = f === 2;
    const s = [];
    s.push(E(30, 83, 9, 4.5, R(30, 50, 55), 2), E(50, 83, 9, 4.5, R(30, 50, 55), 2));
    s.push(Rc(21, 40, 38, 42, 14, st, 1, { round: true }));
    if (a) s.push(E(14, 50, 5, 9, st, 3, { rot: 0.6 }), E(66, 50, 5, 9, st, 3, { rot: -0.6 }));
    else s.push(E(17, 64, 5, 8, st, 3, { rot: 0.3 }), E(63, 64, 5, 8, st, 3, { rot: -0.3 }));
    const cy = b;
    s.push(E(40, 27 + cy, 38, 24, cap, 4), SE(40, 44 + cy, 27, 5, '#d8946a', 5), SR(16, 42 + cy, 48, 1, '#b8705a', 5.5));
    [[20, 22, 7, 5.5], [41, 11, 8, 5], [60, 25, 7, 6.5], [33, 33, 4.5, 3.5], [70, 37, 3, 2.5], [9, 35, 3, 2.5], [52, 39, 3.2, 2.2]].forEach(([x, y, rx, ry]) => s.push(SE(x, y + cy, rx, ry, spot, 6)));
    s.push(SE(17, 19 + cy, 2, 1.3, WHITE, 7), SE(38, 9 + cy, 2.5, 1.2, WHITE, 7));
    const ey = 58 + cy;
    if (mini) {
      s.push(...eye(31, ey, 5, 6.5, 40, { iris: '#c0402a' }), ...eye(49, ey, 5, 6.5, 40, { iris: '#c0402a' }));
      s.push(blush(24, ey + 7, 4, 2), blush(56, ey + 7, 4, 2), ...openMouth(40, ey + 9, 3.5, 3));
    } else {
      s.push(...eye(31, ey, 4.2, 5.2, 40, { iris: '#c0402a', sclera: WHITE }), ...eye(49, ey, 4.2, 5.2, 40, { iris: '#c0402a', sclera: WHITE }));
      s.push(brow(24, ey - 10, 10, 1, -1, 45, DARK, 3), brow(46, ey - 10, 10, 1, 1, 45, DARK, 3));
      s.push(blush(24, ey + 8, 3.5, 1.8), blush(56, ey + 8, 3.5, 1.8));
      if (a) s.push(...openMouth(40, ey + 11, 6, 4.5)); else s.push(...frown(36, ey + 11, 8));
    }
    return s;
  }
  D.cogumelao = {
    name: 'Cogumelão', w: 80, h: 88, boss: true,
    shapes: f => cogumeloShapes(1, f, false),
    map: {
      w: 24, h: 24, shapes: f => {
        const cap = R(356, 78, 54), st = R(38, 50, 86), b = f === 1 ? 1 : 0;
        return [
          Rc(6, 11, 12, 12, 4, st, 1), E(12, 8 + b, 11, 7, cap, 3), SE(6, 6 + b, 2, 1.5, '#fff6e6', 4), SE(13, 3.5 + b, 2.5, 1.5, '#fff6e6', 4), SE(18, 8 + b, 2, 2, '#fff6e6', 4),
          SR(5, 14, 4, 1, DARK, 5), SR(15, 14, 4, 1, DARK, 5), ...meye(8, 15, false), ...meye(15, 15, false), SR(10, 20, 4, 1, DARK, 5),
        ];
      },
    },
  };
  D.cogumelinho = {
    name: 'Cogumelinho', w: 32, h: 34,
    shapes: f => {
      const cap = R(356, 78, 54), st = R(38, 50, 86), spot = '#fff6e6', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [
        E(11, 31, 3.5, 2, R(30, 50, 55), 2), E(21, 31, 3.5, 2, R(30, 50, 55), 2),
        Rc(8, 14, 16, 16, 6, st, 1, { round: true }),
        E(16, 11 + b, 15, 9.5, cap, 4), SE(16, 18 + b, 10, 2.2, '#d8946a', 5),
        SE(8, 9 + b, 2.6, 2.2, spot, 6), SE(17, 4.5 + b, 3, 2, spot, 6), SE(24, 11 + b, 2.6, 2.6, spot, 6), SE(13, 13 + b, 1.5, 1.2, spot, 6),
      ];
      const ey = 22 + b;
      s.push(...eye(12.5, ey, 2.4, 3.2, 40, { iris: '#c0402a' }), ...eye(19.5, ey, 2.4, 3.2, 40, { iris: '#c0402a' }));
      s.push(blush(9.5, ey + 3.5, 1.6, 1), blush(22.5, ey + 3.5, 1.6, 1));
      if (a) s.push(...openMouth(16, ey + 4.5, 1.8, 1.6), brow(9, ey - 5, 4, 1, -1), brow(19, ey - 5, 4, 1, 1)); else s.push(...smile(15, ey + 4, 3));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const cap = R(356, 78, 54), st = R(38, 50, 86), b = f === 1 ? 1 : 0;
        return [
          Rc(4, 8, 8, 7, 3, st, 2), E(8, 6 + b, 7, 4.5, cap, 3), SE(5, 4.5 + b, 1.3, 1, '#fff6e6', 5), SE(10, 3.5 + b, 1.5, 1, '#fff6e6', 5), SE(12, 6.5 + b, 1, 1, '#fff6e6', 5),
          ...meye(5, 10, false), ...meye(10, 10, false),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 3: COSTA DAS CONCHAS
  // =====================================================================
  function claw(cx, cy, sc, side, open, ramp, z) {
    // garra em V apontando para cima: palma + dois dedos. side -1 = esquerda
    const r = open ? 0.75 : 0.32;
    return [
      E(cx, cy + 3 * sc, 5.2 * sc, 4.6 * sc, ramp, z),
      E(cx + side * 2.2 * sc, cy - 2.5 * sc, 2.4 * sc, 5 * sc, ramp, z + 0.4, { rot: side * r }),
      E(cx - side * 2.2 * sc, cy - 1.5 * sc, 2 * sc, 4.2 * sc, ramp, z + 0.3, { rot: -side * r }),
      SE(cx - side * 1.5 * sc, cy + 2 * sc, 1.2 * sc, 0.9 * sc, ramp[0], z + 0.5),
    ];
  }
  D.caranguejinho = {
    name: 'Caranguejinho', w: 46, h: 34,
    shapes: f => {
      const sh = R(8, 80, 56), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // perninhas
      [[13, 24, 5, 30], [15, 26, 9, 32], [33, 24, 41, 30], [31, 26, 37, 32]].forEach(([x0, y0, x1, y1]) => s.push(limb(x0, y0, x1, y1, 2.2, sh, 0)));
      const cyw = a ? 11 : 15;
      s.push(limb(14, 20, 8, cyw + 2, 3, sh, 1), limb(32, 20, 38, cyw + 2, 3, sh, 1));
      s.push(...claw(6.5, cyw, 1, -1, a, sh, 2), ...claw(39.5, cyw, 1, 1, a, sh, 2));
      // corpo
      s.push(E(23, 21 + b * 0.5, 13, 8.5 - b * 0.5, sh, 3), SE(23, 25, 7, 2.5, R(20, 70, 76)[1], 3.5));
      // olhos em hastes
      s.push(Rc(17, 8 + b, 2, 8, 0, sh, 2.5), Rc(27, 8 + b, 2, 8, 0, sh, 2.5));
      s.push(...eye(18, 7 + b, 3, 3.6, 40, { iris: '#2a6ad0', sclera: WHITE }), ...eye(28, 7 + b, 3, 3.6, 40, { iris: '#2a6ad0', sclera: WHITE }));
      s.push(blush(15, 22 + b, 2, 1.2, 38, '#ffc0b0'), blush(31, 22 + b, 2, 1.2, 38, '#ffc0b0'));
      if (a) s.push(...frown(21, 23 + b, 4)); else s.push(...smile(21, 22 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(8, 80, 56), b = f === 1 ? 1 : 0;
        return [
          limb(4, 12, 1, 15, 1.4, sh, 0), limb(12, 12, 15, 15, 1.4, sh, 0),
          E(2.5, 7 - b, 2.5, 2, sh, 2), E(13.5, 7 - b, 2.5, 2, sh, 2), SR(2, 5 - b, 1, 1, OUT, 3), SR(13, 5 - b, 1, 1, OUT, 3),
          E(8, 11, 5.5, 3.5, sh, 3), Rc(5, 5, 1, 4, 0, sh, 2), Rc(10, 5, 1, 4, 0, sh, 2),
          SE(5.5, 5, 1.5, 1.5, WHITE, 4), SE(10.5, 5, 1.5, 1.5, WHITE, 4), px(5, 5, DARK, 5), px(10, 5, DARK, 5),
        ];
      },
    },
  };

  D.agua_viva = {
    name: 'Água-Viva', w: 38, h: 46,
    shapes: f => {
      const bell = R(188, 70, 66), ten = R(325, 65, 74), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // tentáculos ondulados
      [-8, -3, 3, 8].forEach((dx, i) => {
        for (let k = 0; k < 7; k++) {
          const w = Math.sin(k * 0.9 + i * 1.3 + f * 1.6) * (a ? 2.5 : 1.5);
          s.push(E(19 + dx + w + (a ? dx * 0.06 * k : 0), 25 + k * 3 + (a ? -2 : 0), 1.6, 2, ten, 1));
        }
      });
      s.push(SE(19, 23, 12, 3.5, R(188, 60, 82)[1], 2));
      for (let i = -3; i <= 3; i++) s.push(E(19 + i * 3.6, 22.5, 2, 2, bell, 3));
      s.push(E(19, 14 + b * 0.5, 15 - b * 0.5, 11 - b * 0.5, bell, 4, { light: 0.05 }));
      s.push(SE(12, 8 + b, 3, 1.8, WHITE, 5, { rot: -0.5 }), SE(26, 11 + b, 1.5, 1.5, R(188, 60, 85)[0], 5), SE(22, 6 + b, 1.2, 1.2, R(188, 60, 85)[0], 5));
      s.push(...eye(13.5, 15 + b, 2.6, 3.4, 40, { iris: '#1a7a9a' }), ...eye(24.5, 15 + b, 2.6, 3.4, 40, { iris: '#1a7a9a' }));
      s.push(blush(9.5, 19 + b, 2, 1.2), blush(28.5, 19 + b, 2, 1.2));
      if (a) s.push(...openMouth(19, 20 + b, 1.8, 1.5), brow(10, 10 + b, 5, 1, -1), brow(23, 10 + b, 5, 1, 1)); else s.push(...catMouth(19, 19 + b));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const bell = R(188, 70, 66), ten = R(325, 65, 74), b = f === 1 ? 1 : 0;
        const s = [];
        [4, 7, 9, 12].forEach((x, i) => s.push(Rc(x + ((i + f) % 2 ? 0 : 1) - 0.5, 9 - b, 1.5, 7 + b - (i % 2), 0, ten, 1)));
        s.push(E(8, 7 - b, 7, 5.5, bell, 3), ...meye(5, 7 - b, false), ...meye(10, 7 - b, false), px(4, 4 - b, WHITE, 5));
        return s;
      },
    },
  };

  D.gaivota_ladra = {
    name: 'Gaivota Ladra', w: 46, h: 42,
    shapes: f => {
      const wh = R(212, 30, 92), wg = R(218, 32, 72), bk = R(42, 92, 58), mask = '#2e2f6a', bag = R(30, 50, 50), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      if (a) {
        s.push(P([[14, 22], [2, 8], [4, 20], [9, 28]], wg, 1), P([[32, 22], [44, 8], [42, 20], [37, 28]], wg, 1));
        s.push(SP([[2, 8], [5, 9], [4, 13]], '#3a3a70', 1.5), SP([[44, 8], [41, 9], [42, 13]], '#3a3a70', 1.5));
      } else {
        s.push(E(10, 26, 5, 10, wg, 4, { rot: 0.25 }), SP([[7, 33], [11, 36], [6, 37]], '#3a3a70', 4.5));
      }
      s.push(E(23, 27 + b * 0.5, 12, 12 - b * 0.5, wh, 2));
      // saquinho roubado na asa direita
      if (!a) { s.push(E(36, 31, 5.5, 5, bag, 5), SR(34, 26, 4, 1.5, R(30, 50, 40)[3], 6), SE(37, 26, 2, 1.5, PAL.ouro[1], 4.5), E(35, 26, 4, 8, wg, 6, { rot: -0.25 })); }
      s.push(E(23, 14 + b, 10, 9, wh, 5));
      // máscara de bandido
      s.push(Rc(13, 10 + b, 20, 6, 3, null, 6, { solid: mask }), SP(shift([[13, 12], [9, 10], [10, 15], [13, 15]], 0, b), mask, 6));
      s.push(SE(18.5, 13 + b, 2.6, 2.8, WHITE, 40), SE(27.5, 13 + b, 2.6, 2.8, WHITE, 40), SE(19, 13.5 + b, 1.4, 2, DARK, 41), SE(28, 13.5 + b, 1.4, 2, DARK, 41), px(18, 12 + b, WHITE, 42), px(27, 12 + b, WHITE, 42));
      // bico
      s.push(P(shift([[19, 17], [29, 18], [23, 22]], 0, b), bk, 43), px(26, 18 + b, '#e04a3a', 44));
      if (a) s.push(brow(14, 8 + b, 6, 1, -1, 45, mask), brow(26, 8 + b, 6, 1, 1, 45, mask));
      s.push(...pxs([[18, 38], [19, 39], [17, 39], [27, 38], [28, 39], [26, 39]], '#f0902a', 3));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const wh = R(212, 30, 92), wg = R(218, 32, 72), b = f === 1 ? 1 : 0;
        return [
          E(2.5, 9 - b, 2, 4, wg, 1, { rot: b ? 0.9 : 0.3 }), E(13.5, 9 - b, 2, 4, wg, 1, { rot: b ? -0.9 : -0.3 }),
          E(8, 10.5, 5, 4.5, wh, 2), E(8, 5.5, 4, 3.5, wh, 3), SR(4, 4, 8, 2, '#2e2f6a', 4), px(6, 4, WHITE, 5), px(9, 4, WHITE, 5),
          SP([[7, 6], [11, 7], [8, 8]], '#f0a020', 5), px(6, 15, '#f0902a'), px(9, 15, '#f0902a'),
        ];
      },
    },
  };

  D.ostra_brava = {
    name: 'Ostra Brava', w: 42, h: 36,
    shapes: f => {
      const sh = R(318, 42, 78), fl = R(345, 62, 76), pearl = R(270, 20, 95), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const lid = a ? -4 : b;
      // concha de baixo
      s.push(...fan(21, 21, 19, 13, 0.08, Math.PI - 0.08, 6, sh, 2, sh[3]));
      // interior e pérola
      s.push(SE(21, 22, 15, 3 + (a ? 3 : 1) - lid * 0.3, '#5a1a4a', 3), E(21, 23.5, 12, 2.5, fl, 4, { flat: true }));
      s.push(E(21, 21 + (a ? -2 : 0), 4, 4, pearl, 5), px(19, 19 + (a ? -2 : 0), WHITE, 6));
      // tampa
      s.push(...fan(21, 21 + lid, 19, 19, Math.PI + 0.1, 2 * Math.PI - 0.1, 7, sh, 6, sh[3]));
      s.push(...eye(15, 12 + lid, 2.8, 3.4, 40, { iris: '#c0306a', sclera: WHITE }), ...eye(27, 12 + lid, 2.8, 3.4, 40, { iris: '#c0306a', sclera: WHITE }));
      s.push(brow(10, 5 + lid, 7, 1, -1), brow(25, 5 + lid, 7, 1, 1));
      s.push(blush(9.5, 17 + lid, 2, 1.1), blush(32.5, 17 + lid, 2, 1.1));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(318, 42, 78), b = f === 1 ? 1 : 0;
        return [
          ...fan(8, 10, 7.5, 5, 0.1, Math.PI - 0.1, 3, sh, 2), SE(8, 10.5, 5, 1 + b, '#5a1a4a', 3), SE(8, 10.5, 1.5, 1.5, '#fff4ff', 4),
          ...fan(8, 10 - b, 7.5, 8, Math.PI + 0.1, 2 * Math.PI - 0.1, 4, sh, 5), ...meye(5, 6 - b, false), ...meye(10, 6 - b, false), px(4, 4 - b, DARK), px(11, 4 - b, DARK),
        ];
      },
    },
  };

  D.rei_pinca = {
    name: 'Rei Pinça', w: 96, h: 80, boss: true,
    shapes: f => {
      const sh = R(4, 78, 52), bel = R(20, 70, 74), au = PAL.ouro, b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // pernas
      [[30, 56, 14, 70], [32, 60, 20, 76], [36, 62, 28, 77]].forEach(([x0, y0, x1, y1]) => { s.push(limb(x0, y0, x1, y1, 4, sh, 0), limb(96 - x0, y0, 96 - x1, y1, 4, sh, 0)); });
      // braços e garras
      const cy = a ? 22 : 40;
      s.push(limb(28, 50, 14, cy + 8, 6, sh, 1), limb(68, 50, 82, cy + 8, 6, sh, 1));
      s.push(...claw(13, cy, 2.5, -1, a, sh, 7), ...claw(83, cy, 2.5, 1, a, sh, 7));
      // corpo
      s.push(E(48, 48 + b * 0.5, 28, 17 - b * 0.5, sh, 3), E(48, 55, 15, 6, bel, 4, { flat: true }));
      s.push(SE(36, 40 + b, 4, 2, sh[0], 4), SE(60, 38 + b, 2, 1.2, sh[0], 4));
      // hastes dos olhos
      s.push(Rc(36, 22 + b, 3, 16, 1, sh, 2), Rc(57, 22 + b, 3, 16, 1, sh, 2));
      s.push(...eye(37.5, 20 + b, 4.5, 5.5, 40, { iris: '#1a6ad8', sclera: WHITE }), ...eye(58.5, 20 + b, 4.5, 5.5, 40, { iris: '#1a6ad8', sclera: WHITE }));
      s.push(brow(31, 11 + b, 9, 1, -1, 45, DARK, 2), brow(56, 11 + b, 9, 1, 1, 45, DARK, 2));
      // coroa
      const cr = [[37, 39], [35, 24], [42, 30], [48, 19], [54, 30], [61, 24], [59, 39]];
      s.push(P(shift(cr, 0, b), au, 8));
      s.push(SE(48, 34 + b, 2, 2.2, '#3ac0ff', 9), SE(42, 35 + b, 1.3, 1.3, '#ff4a7a', 9), SE(54, 35 + b, 1.3, 1.3, '#4ad07a', 9));
      s.push(SE(35.5, 24.5 + b, 1.6, 1.6, '#fff2a0', 9), SE(48, 19.5 + b, 1.6, 1.6, '#fff2a0', 9), SE(60.5, 24.5 + b, 1.6, 1.6, '#fff2a0', 9));
      // bigode e boca
      s.push(blush(32, 49 + b, 3, 1.5, 38, '#ffb0a0'), blush(64, 49 + b, 3, 1.5, 38, '#ffb0a0'));
      if (a) s.push(...openMouth(48, 49 + b, 4, 3)); else s.push(...frown(45, 48 + b, 6));
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const sh = R(4, 78, 52), b = f === 1 ? 1 : 0;
        return [
          limb(7, 17, 2, 22, 2, sh, 0), limb(17, 17, 22, 22, 2, sh, 0),
          E(3.5, 9 - b, 3.5, 3, sh, 2), E(20.5, 9 - b, 3.5, 3, sh, 2), SR(3, 6 - b, 1, 2, OUT, 3), SR(20, 6 - b, 1, 2, OUT, 3),
          E(12, 15, 8, 5.5, sh, 3), Rc(8, 6, 1.5, 6, 0, sh, 2), Rc(15, 6, 1.5, 6, 0, sh, 2),
          SE(8.5, 6, 2, 2, WHITE, 4), SE(15.5, 6, 2, 2, WHITE, 4), px(8, 6, DARK, 5), px(15, 6, DARK, 5),
          SP([[9, 12], [9, 8], [10.5, 10], [12, 7], [13.5, 10], [15, 8], [15, 12]], '#ffd040', 6),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 4: DESERTO DOURADO
  // =====================================================================
  D.escorpiao_brasa = {
    name: 'Escorpião-Brasa', w: 50, h: 42,
    shapes: f => {
      const sh = R(10, 80, 52), em = R(46, 96, 62), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // patinhas
      [[17, 31, 8, 37], [19, 33, 12, 40], [33, 31, 42, 37], [31, 33, 38, 40]].forEach(([x0, y0, x1, y1]) => s.push(limb(x0, y0, x1, y1, 2.4, sh, 0)));
      // cauda em arco por trás
      const tail = a ? [[25, 24, 5], [27, 17, 4.6], [31, 12, 4.2], [36, 11, 3.8], [40, 14, 3.4]] : [[25, 24, 5], [27, 17, 4.6], [30, 11, 4.2], [34, 7, 3.8], [38, 7, 3.4]];
      tail.forEach(([x, y, r], i) => s.push(E(x, y + (i > 1 ? b : 0), r, r * 0.9, sh, 1 + i * 0.1)));
      const st = a ? [41, 19] : [40, 11];
      s.push(P([[st[0] - 3, st[1] - 2 + b], [st[0] + 3, st[1] - 1 + b], [st[0] + 1, st[1] + 5 + b]], em, 2, { light: 0.15 }));
      s.push(SE(st[0], st[1] + 1 + b, 1.2, 1.2, '#fff6b0', 3));
      // pinças
      const py = a ? 20 : 25;
      s.push(limb(16, 30, 10, py + 3, 3, sh, 2), limb(34, 30, 40, py + 3, 3, sh, 2));
      s.push(...claw(8, py, 1, -1, a, sh, 3), ...claw(42, py, 1, 1, a, sh, 3));
      // corpo e cabeça
      s.push(E(25, 31 + b * 0.5, 11, 7 - b * 0.5, sh, 4), E(25, 28 + b, 9, 7, sh, 5));
      [[20, 34], [25, 35], [30, 34]].forEach(([x, y]) => s.push(SE(x, y, 1.6, 0.8, sh[3], 4.5)));
      s.push(...eye(21.5, 27 + b, 2.4, 3, 40, { iris: '#e05a10' }), ...eye(28.5, 27 + b, 2.4, 3, 40, { iris: '#e05a10' }));
      s.push(blush(18, 31 + b, 1.6, 1, 38, '#ffc070'), blush(32, 31 + b, 1.6, 1, 38, '#ffc070'));
      if (a) s.push(brow(17, 22 + b, 5, 1, -1), brow(28, 22 + b, 5, 1, 1), ...frown(23, 31 + b, 4)); else s.push(...smile(23, 31 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(10, 80, 52), b = f === 1 ? 1 : 0;
        return [
          limb(5, 12, 1, 15, 1.4, sh, 0), limb(11, 12, 15, 15, 1.4, sh, 0),
          E(8, 8, 2, 2, sh, 1), E(10, 4.5, 1.8, 1.8, sh, 1), SE(12, 3 - b, 1.6, 1.6, '#ffd040', 2),
          E(2.5, 9 - b, 2, 2, sh, 2), E(13.5, 9 - b, 2, 2, sh, 2),
          E(8, 12, 5, 3.5, sh, 3), ...meye(6, 11, false), ...meye(9, 11, false),
        ];
      },
    },
  };

  D.lagarto_miragem = {
    name: 'Lagarto-Miragem', w: 50, h: 38,
    shapes: f => {
      const sk = R(42, 72, 60), sp1 = '#3ad0c0', sp2 = '#ff7ab8', bel = R(48, 70, 82), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // rabo enrolado
      s.push(E(38, 30, 7, 3, sk, 0, { rot: -0.3 }), E(44, 25, 3.5, 2.8, sk, 0), E(44, 21, 2, 2, sk, 0));
      // patas abertas
      s.push(limb(16, 28, 7, 33, 4, sk, 1), limb(32, 28, 41, 33, 4, sk, 1), limb(18, 31, 13, 36, 4, sk, 1), limb(30, 31, 35, 36, 4, sk, 1));
      [[6, 33], [42, 33], [12, 36], [36, 36]].forEach(([x, y]) => s.push(SE(x, y, 2, 1.4, sk[1], 1.5)));
      // corpo
      s.push(E(24, 27 + b * 0.5, 12, 7 - b * 0.5, sk, 2), E(24, 30, 7, 3, bel, 3, { flat: true }));
      [[16, 24, sp1], [21, 22, sp2], [28, 22, sp1], [33, 25, sp2]].forEach(([x, y, c]) => s.push(SE(x, y + b, 1.8, 1.4, c, 3)));
      // cabeça com olhos saltados
      s.push(E(24, 16 + b, 11, 7, sk, 4));
      s.push(E(16, 12 + b, 5, 5, sk, 5), E(32, 12 + b, 5, 5, sk, 5));
      s.push(...eye(16, 12 + b, 3, 3.4, 40, { iris: '#c040a0', sclera: WHITE }), ...eye(32, 12 + b, 3, 3.4, 40, { iris: '#c040a0', sclera: WHITE }));
      s.push(SE(24, 10 + b, 1.6, 1.2, sp1, 5.5), px(22, 17 + b, sk[4], 45), px(26, 17 + b, sk[4], 45));
      if (a) {
        s.push(SE(24, 20 + b, 3, 1.8, MOUTH, 44), Rc(23, 20 + b, 2, 9, 1, R(345, 75, 70), 46), SE(24, 29 + b, 2.2, 1.6, TONGUE, 46));
        s.push(brow(12, 6 + b, 6, 1, -1), brow(30, 6 + b, 6, 1, 1));
      } else s.push(...smile(20, 19 + b, 9, sk[4]));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sk = R(42, 72, 60), b = f === 1 ? 1 : 0;
        return [
          E(13, 13, 3, 1.5, sk, 0), limb(5, 11, 1, 13 - b, 2, sk, 1), limb(11, 11, 15, 13 + b, 2, sk, 1),
          E(8, 11, 5, 3, sk, 2), px(6, 10, '#3ad0c0', 3), px(10, 10, '#ff7ab8', 3),
          E(8, 7, 4.5, 3, sk, 3), E(5, 5, 2, 2, sk, 4), E(11, 5, 2, 2, sk, 4), ...meye(4, 4, true), ...meye(10, 4, true),
        ];
      },
    },
  };

  D.cacto_bomba = {
    name: 'Cacto-Bomba', w: 36, h: 48,
    shapes: f => {
      const c = R(128, 52, 44), fl = R(330, 80, 70), fuse = R(30, 45, 40), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const ex = a ? 1.5 : 0;
      // bracinhos
      s.push(E(6, 28, 3, 5, c, 1, { rot: -0.2 }), E(30, 26, 3, 5, c, 1, { rot: 0.2 }));
      s.push(E(18, 31 + b * 0.5, 12 + ex, 13 - b * 0.5 + ex * 0.5, c, 2));
      // gomos
      [11, 15, 21, 25].forEach(x => s.push(SR(x, 22 + b, 1, 18 - b, c[3], 2.5)));
      // espinhos (pontinhos)
      [[9, 26], [13, 21], [23, 21], [27, 26], [10, 36], [26, 36], [18, 41]].forEach(([x, y]) => s.push(px(x, y + (y < 30 ? b : 0), '#fffbe0', 3)));
      // flor rosa
      s.push(E(10, 20 + b, 2.6, 2.2, fl, 4), E(13, 18 + b, 2.6, 2.2, fl, 4), SE(11.5, 19.5 + b, 1.1, 1.1, '#ffe040', 5));
      // pavio e faísca
      const sp = f === 1 ? 1 : 0;
      s.push(limb(19, 19 + b, 21, 12, 2, fuse, 1), limb(21, 12, 24, 8, 2, fuse, 1));
      const star = []; for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 + sp * 0.3, r = i % 2 ? 2 : 5 + sp; star.push([24 + Math.cos(t) * r, 6 + Math.sin(t) * r]); }
      s.push(SP(star, '#ffb020', 6), SE(24, 6, 2, 2, '#fff6a0', 7));
      // rosto
      const ey = 30 + b;
      s.push(...eye(14, ey, 2.5, 3.2, 40, { iris: '#2a7a3a' }), ...eye(22, ey, 2.5, 3.2, 40, { iris: '#2a7a3a' }));
      s.push(blush(10, ey + 4, 2.2, 1.3, 38, a ? '#ff5a5a' : BLUSH), blush(26, ey + 4, 2.2, 1.3, 38, a ? '#ff5a5a' : BLUSH));
      if (a) s.push(brow(10, ey - 7, 5, 1, -1), brow(21, ey - 7, 5, 1, 1), ...openMouth(18, ey + 5, 2.2, 1.8)); else s.push(...catMouth(18, ey + 4));
      s.push(E(13, 44, 3.5, 2, c, 3), E(23, 44, 3.5, 2, c, 3));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const c = R(128, 52, 44), b = f === 1 ? 1 : 0;
        return [
          limb(9, 6, 11, 3, 1.2, R(30, 45, 40), 1), SE(11.5, 2, 1.5 + b * 0.5, 1.5 + b * 0.5, '#ffb020', 2), px(11, 2, '#fff6a0', 3),
          E(8, 11.5, 6, 5.5, c, 2), SR(5, 8, 1, 7, c[3], 3), SR(10, 8, 1, 7, c[3], 3), SE(4.5, 7, 1.5, 1.3, '#ff6aa8', 4),
          ...meye(6, 10, false), ...meye(9, 10, false),
        ];
      },
    },
  };

  D.besourinho_areia = {
    name: 'Besourinho-Areia', w: 38, h: 30,
    shapes: f => {
      const sh = R(32, 82, 58), hd = R(16, 50, 34), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const jy = a ? -3 : 0;
      [[12, 21, 4, 19], [12, 23, 4, 27], [14, 24, 8, 29]].forEach(([x0, y0, x1, y1]) => s.push(limb(x0, y0 + jy, x1, y1 + (a ? -1 : 0), 2, hd, 0), limb(38 - x0, y0 + jy, 38 - x1, y1 + (a ? -1 : 0), 2, hd, 0)));
      s.push(E(19, 15 + b + jy, 15, 9.5, sh, 2), SR(18, 6 + b + jy, 2, 16, sh[4], 3));
      s.push(SE(12, 11 + b + jy, 3.5, 1.8, sh[0], 3, { rot: -0.4 }));
      [[9, 16], [27, 15], [24, 10]].forEach(([x, y]) => s.push(SE(x, y + b + jy, 1.5, 1.3, R(20, 85, 45)[2], 3)));
      s.push(E(19, 22 + jy, 7.5, 5, hd, 4));
      s.push(limb(16, 18 + jy, 12, 12 + jy, 1.2, hd, 3.5), limb(22, 18 + jy, 26, 12 + jy, 1.2, hd, 3.5));
      s.push(...eye(16, 22 + jy, 2, 2.6, 40, { iris: '#e0a020' }), ...eye(22, 22 + jy, 2, 2.6, 40, { iris: '#e0a020' }));
      s.push(blush(13, 24.5 + jy, 1.4, 0.9, 38, '#ff9070'), blush(25, 24.5 + jy, 1.4, 0.9, 38, '#ff9070'));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const sh = R(32, 82, 58), hd = R(16, 50, 34), b = f === 1 ? 1 : 0;
        return [
          limb(5, 11, 1, 10 - b, 1.3, hd, 0), limb(11, 11, 15, 10 + b, 1.3, hd, 0), limb(5, 12, 2, 14 + b, 1.3, hd, 0), limb(11, 12, 14, 14 - b, 1.3, hd, 0),
          E(8, 8, 6.5, 4.5, sh, 2), SR(7.5, 4, 1, 7, sh[4], 3), E(8, 12, 3.5, 2.5, hd, 4), px(6, 12, '#fff', 5), px(9, 12, '#fff', 5),
        ];
      },
    },
  };

  D.besouro_rolador = {
    name: 'Besouro Rolador', w: 96, h: 82, boss: true,
    shapes: f => {
      const sh = R(250, 58, 46), hd = R(262, 40, 32), hn = PAL.ouro, ball = R(36, 52, 70), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // bola de areia (atrás, à direita; erguida no ataque)
      const bx = a ? 56 : 67, by = a ? 27 : 50, br = a ? 25 : 27;
      s.push(E(bx, by, br, br, ball, 1));
      [[-10, -8, 3], [6, -14, 2.4], [12, 4, 3.2], [-4, 10, 2.6], [-14, 6, 1.8], [2, -2, 1.6], [16, -8, 1.6]].forEach(([dx, dy, r]) => s.push(SE(bx + dx * br / 28, by + dy * br / 28, r, r * 0.8, ball[3], 2)));
      [[-6, -16, 1.5], [-16, -4, 1.2]].forEach(([dx, dy, r]) => s.push(SE(bx + dx, by + dy, r, r, ball[0], 2)));
      // pernas
      [[20, 62, 8, 78], [28, 68, 24, 80], [42, 62, 52, 78]].forEach(([x0, y0, x1, y1]) => s.push(limb(x0, y0, x1, y1, 4, hd, 3)));
      // braços empurrando / erguendo (atrás da carapaça)
      if (a) s.push(limb(40, 46, 46, 34, 5, hd, 3.5), limb(24, 44, 34, 30, 5, hd, 3.5));
      else s.push(limb(44, 46, 52, 42, 5, hd, 3.5), limb(46, 56, 54, 56, 5, hd, 3.5));
      // carapaça
      s.push(E(32, 50 + b * 0.5, 23, 19 - b * 0.5, sh, 4), SR(31, 32 + b, 2, 34, sh[4], 5));
      s.push(SE(21, 40 + b, 6, 2.8, sh[0], 5, { rot: -0.5 }), SE(42, 38 + b, 2.4, 1.4, sh[0], 5));
      s.push(SE(16, 54 + b, 2.8, 2.2, R(200, 70, 60)[1], 5), SE(47, 56 + b, 2.2, 1.8, R(200, 70, 60)[1], 5), SE(24, 47 + b, 1.6, 1.4, R(200, 70, 60)[1], 5));
      // cabeça e chifre
      s.push(E(30, 64, 15, 11, hd, 7));
      s.push(P([[26, 57], [24, 44], [28, 32], [37, 27], [33, 39], [35, 57]], hn, 8));
      s.push(...eye(23, 64, 4, 4.8, 40, { iris: '#38a0ff', sclera: WHITE }), ...eye(37, 64, 4, 4.8, 40, { iris: '#38a0ff', sclera: WHITE }));
      s.push(brow(16, 55, 8, 1, -1, 45, '#140e22', 2), brow(34, 55, 8, 1, 1, 45, '#140e22', 2));
      s.push(blush(17, 71, 2.6, 1.3), blush(43, 71, 2.6, 1.3));
      if (a) s.push(...openMouth(30, 72, 3, 2.4)); else s.push(...frown(27, 72, 6, '#140e22'));
      return s;
    },
    map: {
      w: 24, h: 24, shapes: f => {
        const sh = R(250, 58, 46), hd = R(262, 40, 32), ball = R(36, 52, 70), b = f === 1 ? 1 : 0;
        return [
          E(16, 12, 7.5, 7.5, ball, 1), SE(14, 10, 1.4, 1, ball[3], 2), SE(19, 14, 1.2, 1, ball[3], 2),
          limb(6, 18, 2, 22 - b, 1.5, hd, 2), limb(10, 19, 12, 23 + b - 1, 1.5, hd, 2),
          E(8, 15, 6.5, 5, sh, 3), SR(7.5, 10, 1, 9, sh[4], 4), E(7, 19, 4.5, 3, hd, 5), P([[6, 17], [5, 12], [8, 10], [8, 17]], PAL.ouro, 6),
          px(5, 19, '#fff', 7), px(9, 19, '#fff', 7),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 5: PICOS GELADOS
  // =====================================================================
  D.pinguim_patinador = {
    name: 'Pinguim Patinador', w: 36, h: 48,
    shapes: f => {
      const bd = R(222, 62, 40), wh = PAL.neve, bk = R(38, 92, 58), sc = R(355, 75, 54), bl = R(200, 30, 86), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // patins
      s.push(SR(8, 45, 9, 1, '#c8e0ff', 1), SR(19, 45, 9, 1, '#c8e0ff', 1), Rc(10, 41, 6, 4, 1, bl, 1), Rc(20, 41, 6, 4, 1, bl, 1));
      s.push(E(13, 41, 3.5, 2, bk, 2), E(23, 41, 3.5, 2, bk, 2));
      // nadadeiras
      if (a) s.push(E(4, 16, 3, 8, bd, 1, { rot: 1.0 }), E(32, 16, 3, 8, bd, 1, { rot: -1.0 }));
      else s.push(E(6, 27, 3, 8, bd, 4, { rot: 0.35 }), E(30, 27, 3, 8, bd, 4, { rot: -0.35 }));
      s.push(E(18, 26 + b * 0.5, 12, 15 - b * 0.5, bd, 2), E(18, 30, 8, 10, wh, 3));
      s.push(E(18, 15 + b, 8.5, 6.5, wh, 3.5, { flat: true }));
      // cachecol
      s.push(Rc(9, 20 + b, 18, 4, 2, sc, 5, { round: true }), P(shift([[22, 22], [27, 22], [27, 31], [23, 30]], 0, b), sc, 5.5));
      s.push(SR(23, 27 + b, 4, 1, R(48, 90, 70)[1], 6));
      s.push(...eye(14.5, 14 + b, 2.4, 3, 40, { iris: '#2a6ad0' }), ...eye(21.5, 14 + b, 2.4, 3, 40, { iris: '#2a6ad0' }));
      s.push(P(shift([[16, 17], [20, 17], [18, 20]], 0, b), bk, 42));
      s.push(blush(11.5, 18 + b, 1.8, 1), blush(24.5, 18 + b, 1.8, 1));
      if (a) s.push(brow(11, 9 + b, 5, 1, -1), brow(20, 9 + b, 5, 1, 1));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const bd = R(222, 62, 40), b = f === 1 ? 1 : 0;
        return [
          SR(3 + b, 15, 4, 1, '#c8e0ff', 0), SR(9 - b, 15, 4, 1, '#c8e0ff', 0),
          E(2.5, 9, 1.5, 3.5, bd, 1, { rot: b ? 0.8 : 0.3 }), E(13.5, 9, 1.5, 3.5, bd, 1, { rot: b ? -0.8 : -0.3 }),
          E(8, 9, 5.5, 6, bd, 2), E(8, 10.5, 3.5, 4, PAL.neve, 3), SE(8, 6, 3.5, 2.5, '#f4f8ff', 3.5),
          SR(4, 8, 8, 2, '#e04a4a', 4), px(6, 5, DARK, 5), px(9, 5, DARK, 5), px(7, 7, '#f0a020', 5), px(8, 7, '#f0a020', 5),
        ];
      },
    },
  };

  D.golem_gelo = {
    name: 'Golem de Gelo', w: 60, h: 62,
    shapes: f => {
      const ic = R(196, 62, 78), ic2 = R(205, 55, 68), crk = '#ff4a3a', glow = '#ffb070', b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // pernas
      s.push(P([[18, 48], [28, 48], [27, 60], [16, 60]], ic2, 1), P([[32, 48], [42, 48], [44, 60], [33, 60]], ic2, 1));
      // braços em blocos
      const ay = a ? -16 : 0;
      s.push(P([[8, 22 + ay], [17, 20 + ay], [18, 40 + ay], [6, 42 + ay]], ic, 5), P([[52, 22 + ay], [43, 20 + ay], [42, 40 + ay], [54, 42 + ay]], ic, 5));
      s.push(P([[4, 40 + ay], [18, 38 + ay], [19, 48 + ay], [5, 50 + ay]], ic2, 6), P([[56, 40 + ay], [42, 38 + ay], [41, 48 + ay], [55, 50 + ay]], ic2, 6));
      // corpo
      s.push(P([[14, 20 + b], [46, 20 + b], [48, 46], [40, 52], [20, 52], [12, 46]], ic, 2));
      s.push(SP([[16, 22 + b], [26, 22 + b], [17, 34]], ic[0], 3));
      // cabeça
      s.push(P([[18, 4 + b], [42, 4 + b], [44, 20 + b], [16, 20 + b]], ic, 4));
      s.push(SP([[20, 6 + b], [28, 6 + b], [20, 11 + b]], ic[0], 4.5));
      // rachaduras vermelhas brilhantes
      const cracks = [[[22, 30], [26, 36], [24, 41], [28, 47]], [[38, 26], [35, 32], [39, 38]], [[36, 5], [34, 9], [37, 12]], [[10, 26], [13, 32]], [[50, 28], [47, 33]]];
      cracks.forEach((c, ci) => {
        for (let i = 0; i < c.length - 1; i++) {
          const yo = (ci === 2 || c[i][1] < 21) ? b : (ci >= 3 ? ay : 0);
          s.push(limb(c[i][0], c[i][1] + yo, c[i + 1][0], c[i + 1][1] + yo, 1.6, null, 7, { solid: crk }));
        }
      });
      s.push(px(25, 36, glow, 8), px(38, 32, glow, 8));
      // rosto
      s.push(...eye(25, 12 + b, 3, 3.8, 40, { iris: '#2a6ad0' }), ...eye(35, 12 + b, 3, 3.8, 40, { iris: '#2a6ad0' }));
      s.push(brow(19, 5 + b, 7, 1, -1, 45, '#1a3a6a', 2), brow(34, 5 + b, 7, 1, 1, 45, '#1a3a6a', 2));
      s.push(blush(21, 17 + b, 2, 1, 38, '#ffa0b0'), blush(39, 17 + b, 2, 1, 38, '#ffa0b0'));
      if (a) s.push(...openMouth(30, 18 + b, 2.5, 1.6)); else s.push(...frown(28, 17 + b, 4, '#1a3a6a'));
      return s;
    },
    map: {
      w: 16, h: 18, shapes: f => {
        const ic = R(196, 62, 78), b = f === 1 ? 1 : 0;
        return [
          SR(4, 14, 3, 4 - b, ic[3], 1), SR(9, 14, 3, 3 + b, ic[3], 1),
          P([[0, 7], [4, 7], [4, 13], [0, 13]], ic, 3), P([[16, 7], [12, 7], [12, 13], [16, 13]], ic, 3),
          P([[3, 6], [13, 6], [13, 15], [3, 15]], ic, 2), P([[4, 0], [12, 0], [12, 6], [4, 6]], ic, 4),
          SR(6, 9, 1, 3, '#ff4a3a', 5), SR(7, 11, 1, 2, '#ff4a3a', 5), px(6, 3, DARK, 5), px(9, 3, DARK, 5), px(6, 2, DARK, 5), px(9, 2, DARK, 5),
        ];
      },
    },
  };

  D.morcego_neve = {
    name: 'Morcego-Neve', w: 54, h: 36,
    shapes: f => {
      const fur = R(212, 28, 94), wg = R(205, 52, 74), ear = R(340, 60, 80), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const up = f === 1 ? -4 : a ? -6 : 0;
      const wing = [[20, 14], [10, 6 + up], [2, 10 + up], [4, 16 + up * 0.5], [7, 15 + up * 0.5], [9, 21], [13, 18], [15, 23], [21, 20]];
      s.push(P(wing, wg, 1), P(mirror(wing, 27), wg, 1));
      s.push(limb(19, 14, 10, 7 + up, 1.2, null, 1.5, { solid: wg[3] }), limb(35, 14, 44, 7 + up, 1.2, null, 1.5, { solid: wg[3] }));
      // orelhas
      s.push(P([[19, 12], [17, 1], [25, 8]], fur, 2), P([[35, 12], [37, 1], [29, 8]], fur, 2));
      s.push(SP([[20, 10], [19, 4], [23, 8]], '#ffb0c8', 2.5), SP([[34, 10], [35, 4], [31, 8]], '#ffb0c8', 2.5));
      s.push(E(27, 17, 10, 9.5, fur, 3));
      s.push(...eye(23, 16, 2.6, 3.2, 40, { iris: '#7a40c0' }), ...eye(31, 16, 2.6, 3.2, 40, { iris: '#7a40c0' }));
      s.push(SE(27, 19.5, 1, 0.8, '#ff8aaa', 44), px(25, 21, WHITE, 45), px(28, 21, WHITE, 45), ...smile(25, 21, 4, '#5a4a7a'));
      s.push(blush(20, 20, 1.8, 1), blush(34, 20, 1.8, 1));
      if (a) s.push(brow(19, 11, 5, 1, -1), brow(30, 11, 5, 1, 1));
      s.push(...pxs([[24, 27], [25, 28], [29, 27], [28, 28]], '#e0a0c0', 2));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(212, 28, 94), wg = R(205, 52, 74), b = f === 1 ? 1 : 0;
        const up = b ? -3 : 0;
        return [
          P([[6, 7], [1, 3 + up], [0, 9 + up], [3, 10], [6, 11]], wg, 1), P([[10, 7], [15, 3 + up], [16, 9 + up], [13, 10], [10, 11]], wg, 1),
          P([[5, 6], [5, 2], [8, 5]], fur, 2), P([[11, 6], [11, 2], [8, 5]], fur, 2),
          E(8, 8.5, 3.8, 3.8, fur, 3), px(6, 8, DARK, 4), px(9, 8, DARK, 4),
        ];
      },
    },
  };

  D.raposa_gelo = {
    name: 'Raposa-Gelo', w: 50, h: 44,
    shapes: f => {
      const fur = R(208, 32, 93), ac = R(196, 62, 72), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // rabo fofo
      s.push(E(37, 32, 9, 6.5, fur, 0, { rot: -0.6 }), E(43, 24, 5, 5, ac, 0.2));
      s.push(E(23, 33 + b * 0.5, 9, 8.5 - b * 0.5, fur, 1), Rc(16, 34, 5, 9, 2, fur, 2, { round: true }), Rc(25, 34, 5, 9, 2, fur, 2, { round: true }));
      s.push(SE(18.5, 42, 2.3, 1.2, ac[1], 3), SE(27.5, 42, 2.3, 1.2, ac[1], 3));
      // orelhas
      s.push(P(shift([[13, 14], [11, 1], [20, 9]], 0, b), fur, 2), P(shift([[33, 14], [35, 1], [26, 9]], 0, b), fur, 2));
      s.push(SP(shift([[14, 11], [13, 4], [18, 9]], 0, b), ac[1], 2.5), SP(shift([[32, 11], [33, 4], [28, 9]], 0, b), ac[1], 2.5));
      // cabeça com bochechas fofas
      s.push(E(23, 18 + b, 11, 9, fur, 4));
      s.push(P(shift([[12, 18], [7, 25], [15, 23], [14, 27], [19, 24]], 0, b), fur, 4), P(shift(mirror([[12, 18], [7, 25], [15, 23], [14, 27], [19, 24]], 23), 0, b), fur, 4));
      s.push(E(23, 23 + b, 4.5, 3, fur, 5), SE(23, 21.5 + b, 1.8, 1.3, DARK, 6));
      s.push(...eye(18, 17 + b, 2.6, 3.4, 40, { iris: '#28a0e0' }), ...eye(28, 17 + b, 2.6, 3.4, 40, { iris: '#28a0e0' }));
      s.push(blush(14.5, 21.5 + b, 1.8, 1.1), blush(31.5, 21.5 + b, 1.8, 1.1));
      if (a) s.push(brow(14, 12 + b, 5, 1, -1), brow(27, 12 + b, 5, 1, 1), ...openMouth(23, 25 + b, 1.8, 1.4)); else s.push(...catMouth(23, 24 + b));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const fur = R(208, 32, 93), ac = R(196, 62, 72), b = f === 1 ? 1 : 0;
        return [
          E(13, 10 - b, 2.5, 3.5, fur, 0, { rot: 0.4 }), px(14, 7 - b, ac[2], 1),
          E(8, 12, 4.5, 3.5, fur, 1), Rc(5, 12, 2, 4 - b, 1, fur, 2), Rc(9, 12, 2, 3 + b, 1, fur, 2),
          P([[4, 6], [3, 0], [7, 4]], fur, 3), P([[12, 6], [13, 0], [9, 4]], fur, 3),
          E(8, 7, 5, 4, fur, 4), px(7, 9, DARK, 5), px(8, 9, DARK, 5), ...meye(5, 6, false), ...meye(10, 6, false),
        ];
      },
    },
  };

  D.friozao = {
    name: 'Friozão', w: 90, h: 96, boss: true,
    shapes: f => {
      const sn = R(210, 32, 95), sc = R(355, 76, 54), st = R(25, 45, 34), hat = R(218, 62, 52), car = R(26, 92, 58), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // braços de graveto
      if (a) { s.push(limb(24, 50, 6, 26, 3, st, 1), limb(9, 31, 3, 26, 2, st, 1), limb(9, 31, 10, 22, 2, st, 1), limb(66, 50, 84, 26, 3, st, 1), limb(81, 31, 87, 26, 2, st, 1), limb(81, 31, 80, 22, 2, st, 1)); }
      else { s.push(limb(24, 52, 4, 60, 3, st, 1), limb(9, 58, 2, 53, 2, st, 1), limb(9, 58, 4, 66, 2, st, 1), limb(66, 52, 86, 60, 3, st, 1), limb(81, 58, 88, 53, 2, st, 1), limb(81, 58, 86, 66, 2, st, 1)); }
      // bolas de neve
      s.push(E(45, 77, 30, 18, sn, 2), E(45, 53 + b * 0.5, 23, 14 - b * 0.5, sn, 3), E(45, 30 + b, 19, 16, sn, 4));
      [[45, 52], [45, 59], [45, 73], [45, 83]].forEach(([x, y]) => s.push(SE(x, y + (y < 60 ? b : 0), 2.2, 2.2, '#2a2440', 5), px(x - 1, y - 1 + (y < 60 ? b : 0), '#6a6488', 6)));
      // gorro
      s.push(E(45, 13 + b, 15, 8, hat, 6), Rc(29, 13 + b, 32, 5, 2, R(48, 30, 92), 7), E(45, 4 + b, 4, 4, R(48, 30, 94), 7.5));
      [34, 40, 46, 52].forEach(x => s.push(SR(x, 7 + b, 1, 6, hat[3], 6.5)));
      // cachecol
      s.push(Rc(26, 42 + b, 38, 7, 3, sc, 8, { round: true }), P(shift([[52, 46], [60, 46], [62, 64], [53, 62]], 0, b), sc, 9));
      [[25, 45, 7], [30, 45, 6]].forEach(() => {});
      s.push(SR(53, 54 + b, 8, 2, R(48, 90, 70)[1], 10), SR(54, 59 + b, 7, 2, R(48, 90, 70)[1], 10));
      // rosto
      const ey = 29 + b;
      s.push(...eye(38, ey, 3.6, 4.4, 40, { col: '#2a2440', iris: '#4a5a9a' }), ...eye(52, ey, 3.6, 4.4, 40, { col: '#2a2440', iris: '#4a5a9a' }));
      s.push(brow(32, ey - 8, 8, 1, -1, 45, '#2a2440', 2), brow(50, ey - 8, 8, 1, 1, 45, '#2a2440', 2));
      s.push(P([[44, ey + 2], [46, ey + 5], [30, ey + 8]], car, 42), SR(38, ey + 5, 1, 1, car[3], 43));
      s.push(blush(33, ey + 6, 3, 1.4, 38, '#ffb0c4'), blush(57, ey + 6, 3, 1.4, 38, '#ffb0c4'));
      if (a) s.push(...openMouth(46, ey + 10, 4, 2.6)); else s.push(...pxs([[41, ey + 11], [43, ey + 10], [45, ey + 10], [47, ey + 10], [49, ey + 11]], '#2a2440', 44));
      return s;
    },
    map: {
      w: 24, h: 28, shapes: f => {
        const sn = R(210, 32, 95), sc = R(355, 76, 54), hat = R(218, 62, 52), st = R(25, 45, 34), b = f === 1 ? 1 : 0;
        return [
          limb(6, 15, 1, 12 - b, 1.3, st, 1), limb(18, 15, 23, 12 + b, 1.3, st, 1),
          E(12, 22, 9, 5.5, sn, 2), E(12, 15, 7, 4.5, sn, 3), E(12, 8, 5.5, 4.5, sn, 4),
          E(12, 4.5, 5, 3, hat, 5), SR(7, 5, 10, 1.5, '#f4f0e0', 6), SE(12, 1.5, 1.5, 1.5, '#f4f0e0', 6),
          SR(6, 11, 12, 2, sc[2], 7), SR(14, 12, 2, 5, sc[2], 7),
          px(10, 8, DARK, 8), px(14, 8, DARK, 8), px(10, 7, DARK, 8), px(14, 7, DARK, 8), px(11, 9, '#f08a30', 8), px(10, 10, '#f08a30', 8),
        ];
      },
    },
  };

  // =====================================================================
  // REGIÃO 6: CASTELO DAS NUVENS
  // =====================================================================
  const cloud = (puffs, ramp, z) => puffs.map(([x, y, rx, ry]) => E(x, y, rx, ry, ramp, z));
  D.nuvem_raio = {
    name: 'Nuvem-Raio', w: 46, h: 44,
    shapes: f => {
      const cl = R(268, 48, 80), bolt = R(50, 96, 62), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const k = a ? 1.4 : 1;
      const bp = [[20, 26], [27, 26], [24, 32], [29, 32], [18, 43], [21, 34], [16, 34]].map(([x, y]) => [23 + (x - 23) * k, 26 + (y - 26) * (a ? 1.05 : 0.95) + (f === 1 ? -1 : 0)]);
      s.push(P(bp, bolt, 1, { light: 0.15 }));
      s.push(...cloud([[11, 21 + b, 9, 8], [22, 15 + b, 11, 10], [34, 20 + b, 9, 8.5], [22, 24, 15, 7]], cl, 2));
      s.push(SE(15, 11 + b, 2.5, 1.5, WHITE, 3, { rot: -0.4 }));
      s.push(...eye(17, 19 + b, 2.6, 3.4, 40, { iris: '#c08a10' }), ...eye(28, 19 + b, 2.6, 3.4, 40, { iris: '#c08a10' }));
      s.push(brow(13, 13 + b, 6, 1, -1), brow(26, 13 + b, 6, 1, 1));
      s.push(blush(12.5, 24 + b, 2, 1.1), blush(32.5, 24 + b, 2, 1.1));
      if (a) s.push(...openMouth(22.5, 25 + b, 2.2, 1.8)); else s.push(...frown(21, 24 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const cl = R(268, 48, 80), b = f === 1 ? 1 : 0;
        return [
          SP([[7, 9], [10, 9], [8, 12], [10, 12], [6, 16], [7, 13], [5, 13]], '#ffd830', 1),
          ...cloud([[4, 7 - b, 3.5, 3], [8, 5 - b, 4.5, 4], [12, 7 - b, 3.5, 3], [8, 8.5 - b, 6, 2.5]], cl, 2),
          ...meye(5, 5 - b, false), ...meye(10, 5 - b, false), px(4, 4 - b, DARK), px(11, 4 - b, DARK),
        ];
      },
    },
  };

  D.gotinha_brava = {
    name: 'Gotinha Brava', w: 30, h: 38,
    shapes: f => {
      const w = R(206, 78, 60), b = f === 1 ? 1 : 0, a = f === 2;
      const lean = a ? 3 : 0;
      const s = [
        E(15, 25 + b * 0.5, 11, 11 - b * 0.5, w, 1),
        P([[15 + lean, 2 + b], [24, 20], [6, 20]], w, 1),
        SE(9.5, 21, 1.8, 4, R(200, 60, 88)[0], 3, { rot: 0.3 }), px(12 + Math.round(lean / 2), 10 + b, R(200, 60, 88)[0], 3),
      ];
      s.push(...eye(11, 24 + b, 2.4, 3.2, 40, { iris: '#1a5ab0' }), ...eye(19, 24 + b, 2.4, 3.2, 40, { iris: '#1a5ab0' }));
      s.push(brow(7, 18 + b, 5, 1, -1), brow(18, 18 + b, 5, 1, 1));
      s.push(blush(7.5, 29 + b, 1.8, 1), blush(22.5, 29 + b, 1.8, 1));
      if (a) s.push(...openMouth(15, 30 + b, 2, 1.6)); else s.push(...frown(13, 29 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const w = R(206, 78, 60), b = f === 1 ? 1 : 0;
        return [E(8, 10.5 + b * 0.5, 5, 5 - b * 0.5, w, 1), P([[8, 1 + b], [12, 8], [4, 8]], w, 1), px(5, 8, '#e0f4ff', 3),
          ...meye(6, 10, false), ...meye(9, 10, false), px(5, 9, DARK), px(10, 9, DARK)];
      },
    },
  };

  D.granizo = {
    name: 'Granizo', w: 34, h: 34,
    shapes: f => {
      const ic = R(222, 45, 86), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      const oct = []; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + Math.PI / 8; oct.push([17 + Math.cos(t) * 14, 18 + Math.sin(t) * (13 - b * 0.5) + b * 0.5]); }
      // cristaizinhos
      [[17, 2, 0], [3, 12, -1], [31, 12, 1]].forEach(([x, y, d]) => s.push(P([[x - 2, y + 4], [x + d * 1.5, y - (a ? 2 : 0)], [x + 2, y + 4]], R(200, 60, 82), 0)));
      s.push(P(oct, ic, 1));
      s.push(SP([[8, 9 + b], [16, 6 + b], [11, 14 + b]], ic[0], 2), SP([[24, 26], [28, 20], [27, 27]], ic[3], 2));
      s.push(...eye(12.5, 17 + b, 2.4, 3, 40, { iris: '#5a6ad8' }), ...eye(21.5, 17 + b, 2.4, 3, 40, { iris: '#5a6ad8' }));
      s.push(SR(10, 13 + b, 5, 2, ic[2], 42), SR(19, 13 + b, 5, 2, ic[2], 42), SR(10, 15 + b, 5, 1, DARK, 43), SR(19, 15 + b, 5, 1, DARK, 43));
      s.push(blush(8.5, 22 + b, 1.8, 1), blush(25.5, 22 + b, 1.8, 1));
      if (a) s.push(...openMouth(17, 24 + b, 2, 1.6), brow(9, 10 + b, 5, 1, -1), brow(20, 10 + b, 5, 1, 1)); else s.push(...frown(15, 23 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const ic = R(222, 45, 86), b = f === 1 ? 1 : 0;
        const oct = []; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + Math.PI / 8; oct.push([8 + Math.cos(t) * 6.5, 9 + Math.sin(t) * 6 + b]); }
        return [P(oct, ic, 1), px(4, 5 + b, WHITE, 2), px(5, 4 + b, WHITE, 2), ...meye(5, 8 + b, false), ...meye(10, 8 + b, false)];
      },
    },
  };

  D.nimbo_guarda = {
    name: 'Nimbo Guarda', w: 50, h: 60,
    shapes: f => {
      const cl = R(258, 38, 86), au = PAL.ouro, pole = R(28, 45, 40), pl = R(350, 75, 62), b = f === 1 ? 1 : 0, a = f === 2;
      const s = [];
      // lança
      const lx = a ? 41 : 42, tilt = a ? -6 : 0;
      s.push(limb(lx, 56, lx + tilt, 8, 2.4, pole, 1), P([[lx + tilt - 3, 9], [lx + tilt, 0], [lx + tilt + 3, 9]], au, 2));
      // corpo de nuvem
      s.push(...cloud([[24, 38 + b * 0.5, 15, 13 - b * 0.5], [12, 44, 7, 6], [36, 44, 7, 6], [17, 52, 6, 4.5], [31, 52, 6, 4.5], [24, 53, 7, 5]], cl, 3));
      s.push(E(39, 38 + (a ? -4 : 0), 4.5, 4, cl, 4), E(8, 40, 4.5, 4, cl, 4));
      // escudo pequeno
      s.push(E(10, 42, 6, 7, au, 5), SE(10, 42, 2.2, 2.6, '#ff6aa0', 6));
      // cabeça e capacete
      s.push(E(24, 26 + b, 11, 10, cl, 6));
      s.push(E(24, 18 + b, 10, 6.5, au, 7), Rc(13, 19 + b, 22, 3, 1, au, 7.5), SP(shift([[23, 12], [25, 12], [25.5, 6], [22.5, 6]], 0, b), au[1], 7.6));
      s.push(...cloud([[20, 7 + b, 3, 2.6], [24, 4.5 + b, 3, 2.5], [28, 7 + b, 3, 2.6]], pl, 8));
      s.push(...eye(20, 28 + b, 2.6, 3.2, 40, { iris: '#5a40b0' }), ...eye(28, 28 + b, 2.6, 3.2, 40, { iris: '#5a40b0' }));
      s.push(brow(16, 21.2 + b, 5, a ? 1 : 0.5, -1, 45, DARK, 1.5), brow(27, 21.2 + b, 5, a ? 1 : 0.5, 1, 45, DARK, 1.5));
      s.push(blush(16, 32 + b, 1.8, 1), blush(32, 32 + b, 1.8, 1), ...frown(22, 33 + b, 4));
      return s;
    },
    map: {
      w: 16, h: 20, shapes: f => {
        const cl = R(258, 38, 86), au = PAL.ouro, b = f === 1 ? 1 : 0;
        return [
          limb(14, 19, 14, 4, 1.2, R(28, 45, 40), 1), SP([[12.5, 5], [14, 1], [15.5, 5]], '#ffd040', 2),
          E(8, 14.5, 5.5, 4, cl, 3), E(4.5, 17.5, 2.5, 1.8 - b * 0.5, cl, 3), E(11, 17.5, 2.5, 1.3 + b * 0.5, cl, 3),
          E(7.5, 9 + b * 0.5, 5, 4, cl, 4), E(7.5, 6 + b * 0.5, 4.5, 2.6, au, 5), SE(7.5, 2.5 + b * 0.5, 1.5, 1.2, '#ff5a8a', 5.5),
          px(5, 9 + b, DARK, 6), px(9, 9 + b, DARK, 6), px(5, 10 + b, DARK, 6), px(9, 10 + b, DARK, 6),
        ];
      },
    },
  };

  D.chuvisca = {
    name: 'Rainha Chuvisca', w: 96, h: 80, boss: true,
    // humor: 'brava' | 'triste' | 'feliz'
    shapes: (f, mood = 'brava') => {
      const happy = mood === 'feliz', sad = mood === 'triste';
      const cl = happy ? R(345, 62, 90) : R(222, 24, 64), drop = R(206, 80, 62), au = PAL.ouro;
      const b = f === 1 ? 1 : 0, a = f === 2 && !happy;
      const s = [];
      const arm = a ? -8 : 0;
      // gotas de chuva penduradas (não quando feliz)
      if (!happy) [[26, 66], [40, 71], [56, 71], [70, 66]].forEach(([x, y], i) => { const yy = y + ((i + f) % 2); s.push(E(x, yy + 3, 2.6, 2.6, drop, 0.5), P([[x, yy - 3], [x + 2.4, yy + 2], [x - 2.4, yy + 2]], drop, 0.5)); });
      // corpo de nuvem
      s.push(...cloud([
        [48, 44 + b * 0.5, 30, 21 - b * 0.5], [22, 46 + arm * 0.5, 15, 13], [74, 46 + arm * 0.5, 15, 13], [33, 31 + b, 15, 12], [63, 31 + b, 15, 12], [48, 27 + b, 17, 13],
        [30, 58, 12, 8], [48, 61, 14, 8], [66, 58, 12, 8],
      ], cl, 2));
      s.push(E(9, 40 + arm, 6, 5.5, cl, 2.5), E(87, 40 + arm, 6, 5.5, cl, 2.5));
      s.push(SE(30, 24 + b, 4, 2, cl[0], 3, { rot: -0.5 }), SE(55, 18 + b, 3, 1.5, cl[0], 3));
      // coroa de gotas
      const cy = 18 + b;
      s.push(Rc(32, cy, 32, 5, 2, au, 5));
      [[36, 1.05], [42, 1.25], [48, 1.6], [54, 1.25], [60, 1.05]].forEach(([x, k]) => {
        const h = 9 * k, y0 = cy + 1;
        s.push(E(x, y0 - 2.5 * k, 2.8 * k, 2.8 * k, drop, 4), P([[x, y0 - 2.5 * k - h], [x + 2.7 * k, y0 - 3 * k], [x - 2.7 * k, y0 - 3 * k]], drop, 4));
        s.push(px(Math.floor(x - 1), Math.floor(y0 - 4 * k), '#e8f8ff', 4.5));
      });
      [[38, cy + 2.5, '#ff6aa0'], [48, cy + 2.5, '#ffe060'], [58, cy + 2.5, '#7ae0a0']].forEach(([x, y, c]) => s.push(SE(x, y, 1.4, 1.4, c, 6)));
      // olhos enormes
      const ey = 42 + b;
      const iris = happy ? '#e0508a' : '#3a6ad8';
      s.push(...eye(36.5, ey, 7.5, 9.5, 40, { iris, sclera: WHITE }), ...eye(59.5, ey, 7.5, 9.5, 40, { iris, sclera: WHITE }));
      // cílios de rainha
      s.push(...pxs([[27, ey - 8], [28, ey - 9], [28, ey - 7], [26, ey - 6]], DARK, 46), ...pxs([[69, ey - 8], [68, ey - 9], [68, ey - 7], [70, ey - 6]], DARK, 46));
      if (mood === 'brava') {
        s.push(brow(28, ey - 15, 14, 1.5, -1, 46, DARK, 3), brow(54, ey - 15, 14, 1.5, 1, 46, DARK, 3));
        if (a) s.push(...openMouth(48, ey + 14, 5, 3.5)); else s.push(...frown(43, ey + 13, 10), ...frown(44, ey + 14, 8));
        s.push(blush(27, ey + 9, 3.5, 1.6, 38, '#c0a0d8'), blush(69, ey + 9, 3.5, 1.6, 38, '#c0a0d8'));
      } else if (sad) {
        s.push(brow(28, ey - 15, 13, -1.2, -1, 46, DARK, 2), brow(55, ey - 15, 13, -1.2, 1, 46, DARK, 2));
        s.push(SE(33, ey - 1, 1.5, 1.5, WHITE, 43), SE(55, ey - 1, 1.5, 1.5, WHITE, 43));
        // lágrimas
        s.push(E(30, ey + 12 + b, 2, 2.6, drop, 47), P([[30, ey + 7 + b], [32, ey + 11 + b], [28, ey + 11 + b]], drop, 47));
        s.push(E(66, ey + 13, 2, 2.6, drop, 47), P([[66, ey + 8], [68, ey + 12], [64, ey + 12]], drop, 47));
        s.push(...pxs([[43, ey + 13], [44, ey + 12], [45, ey + 12], [46, ey + 13], [47, ey + 13], [48, ey + 12], [49, ey + 12], [50, ey + 13], [51, ey + 13], [52, ey + 12]], DARK, 45));
      } else {
        s.push(...dMouth(48, ey + 11, 5, 4.5));
        s.push(blush(27, ey + 9, 4.5, 2, 38, '#ff7aa8'), blush(69, ey + 9, 4.5, 2, 38, '#ff7aa8'));
        s.push(...pxs([[28, ey - 13], [29, ey - 14], [30, ey - 14], [31, ey - 13]], DARK, 46), ...pxs([[65, ey - 13], [66, ey - 14], [67, ey - 14], [68, ey - 13]], DARK, 46));
      }
      return s;
    },
    map: {
      w: 32, h: 28, shapes: f => {
        const cl = R(222, 24, 64), drop = R(206, 80, 62), b = f === 1 ? 1 : 0;
        return [
          ...cloud([[16, 16 + b * 0.5, 11, 7 - b * 0.5], [7, 16, 5.5, 5], [25, 16, 5.5, 5], [11, 11 + b, 5.5, 4.5], [21, 11 + b, 5.5, 4.5], [16, 10 + b, 6, 5], [11, 21, 4.5, 3], [21, 21, 4.5, 3]], cl, 2),
          SR(11, 5 + b, 10, 2, '#ffc830', 3), ...[12, 16, 20].map(x => SP([[x, 1 + b], [x + 1.6, 5 + b], [x - 1.6, 5 + b]], drop[1], 3)),
          SE(12, 14 + b, 2, 2.6, DARK, 4), SE(20, 14 + b, 2, 2.6, DARK, 4), px(11, 13 + b, WHITE, 5), px(19, 13 + b, WHITE, 5),
          SR(14, 19 + b, 4, 1, DARK, 5), px(9, 26 - b, drop[2], 1), px(23, 25 + b, drop[2], 1),
        ];
      },
    },
  };

  // =====================================================================
  // MASCOTE: PIPOCA
  // =====================================================================
  const PIP = R(27, 86, 58), PIPB = R(41, 100, 85);
  D.pipoca = {
    name: 'Pipoca', w: 34, h: 34, ally: true,
    shapes: f => {
      const b = f === 1 ? 1 : 0, a = f === 2, wg = f === 1 ? -2 : 0;
      const s = [];
      // rabo
      s.push(E(26, 27, 5, 2.5, PIP, 0, { rot: -0.4 }), P([[29, 22], [33, 21], [31, 26]], PIP, 0.2));
      // asinhas
      const wl = [[11, 18], [2, 9 + wg], [4, 14 + wg], [2, 19 + wg * 0.5], [9, 22]];
      s.push(P(wl, PIP, 0.5, { light: -0.1 }), P(mirror(wl, 17), PIP, 0.5, { light: -0.1 }));
      const wi = [[10, 18], [4, 12 + wg], [5, 16 + wg], [9, 20]];
      s.push(SP(wi, PIPB[2], 0.6), SP(mirror(wi, 17), PIPB[2], 0.6));
      // corpo
      s.push(E(17, 24 + b * 0.5, 8, 7.5 - b * 0.5, PIP, 1, { light: -0.12 }), E(17, 25, 5, 5.5, PIPB, 2, { flat: true }));
      s.push(E(12, 31, 3, 2, PIP, 3), E(22, 31, 3, 2, PIP, 3), E(10, 25, 2, 2.6, PIP, 3), E(24, 25, 2, 2.6, PIP, 3));
      // chifrinhos
      s.push(P(shift([[10, 9], [9, 2], [13, 6]], 0, b), PIPB, 3), P(shift([[24, 9], [25, 2], [21, 6]], 0, b), PIPB, 3));
      // cabeça
      s.push(E(17, 13 + b, 10, 8, PIP, 4, { light: -0.14 }), E(17, 17.5 + b, 5.5, 3, PIPB, 5, { flat: true, light: 0.3, noInner: true }));
      s.push(...eye(12.5, 12 + b, 2.6, 3.4, 40, { iris: '#7a3a10' }), ...eye(21.5, 12 + b, 2.6, 3.4, 40, { iris: '#7a3a10' }));
      s.push(px(15, 16 + b, PIP[3], 45), px(18, 16 + b, PIP[3], 45));
      s.push(blush(9, 16 + b, 2, 1.1), blush(25, 16 + b, 2, 1.1));
      if (a) s.push(...dMouth(17, 18 + b, 2.5, 2.4)); else s.push(...smile(15, 18 + b, 4, PIP[4]));
      return s;
    },
    map: {
      w: 16, h: 16, shapes: f => {
        const up = f === 1;
        return [
          up ? P([[5, 9], [0, 3], [3, 9]], PIPB, 0) : P([[5, 9], [0, 10], [4, 12]], PIPB, 0),
          up ? P([[11, 9], [16, 3], [13, 9]], PIPB, 0) : P([[11, 9], [16, 10], [12, 12]], PIPB, 0),
          E(8, 12, 4, 3.5, PIP, 1, { light: -0.12 }), E(8, 12.5, 2.2, 2.2, PIPB, 2, { flat: true }),
          P([[4.5, 4], [4, 0.5], [6.5, 3]], PIPB, 3), P([[11.5, 4], [12, 0.5], [9.5, 3]], PIPB, 3),
          E(8, 6.5, 5.5, 4.5, PIP, 4, { light: -0.14 }), ...meye(5, 6, true), ...meye(10, 6, true), px(7, 9, PIP[4], 6), px(8, 9, PIP[4], 6),
        ];
      },
    },
  };

  // =====================================================================
  // NPCs (mapa 16x24 bípedes / 16x16 bichos) + retrato 32x32
  // =====================================================================
  const SKIN = ['#ffeedd', '#ffe0c8', '#f5b894', '#d08868', '#8a4a3a'];
  const SKIN3 = ['#e0a478', '#c98c62', '#a8703e', '#7a4a2a', '#4a2a18'];
  // pés alternados para andar (16x24)
  const feet = (f, ramp, y = 21, xl = 5, xr = 9, w = 2.5) => [Rc(xl, y - (f === 1 ? 1 : 0), w, 3, 1, ramp, 1), Rc(xr, y - (f === 1 ? 0 : 1), w, 3, 1, ramp, 1)];

  D.vovo = {
    name: 'Vovó Ventania', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, dr = R(282, 42, 52), ap = R(40, 30, 94), hr = R(245, 14, 92), gl = '#c08a30';
        return [
          ...feet(f, R(20, 40, 35)),
          Rc(3, 13, 10, 9, 3, dr, 2), Rc(5, 14, 6, 8, 1, ap, 3), SR(4, 14 + b, 8, 1, ap[1], 3),
          E(2.5, 16, 1.5, 3, dr, 3), E(13.5, 16, 1.5, 3, dr, 3), px(2, 19, SKIN[2], 4), px(13, 19, SKIN[2], 4),
          E(8, 8 + b, 5.5, 5, SKIN, 4), E(8, 5.5 + b, 6, 3.5, hr, 5), E(8, 1.8 + b, 2.6, 2, hr, 5.5),
          ...pxs([[4, 8], [6, 8], [7, 8], [8, 8], [9, 8], [11, 8]].map(([x, y]) => [x, y + b]), gl, 6), px(5, 9 + b, DARK, 7), px(10, 9 + b, DARK, 7), px(5, 8 + b, '#eaf6ff', 6), px(10, 8 + b, '#eaf6ff', 6),
          px(7, 12 + b, '#c06070', 6), px(8, 12 + b, '#c06070', 6), px(3, 11 + b, BLUSH, 6), px(12, 11 + b, BLUSH, 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const dr = R(282, 42, 52), ap = R(40, 30, 94), hr = R(245, 14, 92), gl = R(40, 70, 50);
        return [
          E(16, 31, 14, 7, dr, 1), Rc(10, 26, 12, 6, 2, ap, 2),
          E(16, 16, 10, 10, SKIN, 3), E(16, 9, 11, 6, hr, 4), E(16, 3, 4.5, 3, hr, 4.5), E(6.5, 14, 2.6, 5, hr, 4), E(25.5, 14, 2.6, 5, hr, 4),
          SE(11.5, 16, 3.6, 3.6, gl[2], 5), SE(20.5, 16, 3.6, 3.6, gl[2], 5), SE(11.5, 16, 2.6, 2.6, '#eaf6ff', 6), SE(20.5, 16, 2.6, 2.6, '#eaf6ff', 6), SR(15, 15, 2, 1, gl[2], 5),
          ...pxs([[10, 17], [11, 16], [12, 16], [13, 17], [19, 17], [20, 16], [21, 16], [22, 17]], DARK, 7),
          ...smile(14, 22, 4, '#a04050'), blush(9, 20, 1.8, 1), blush(23, 20, 1.8, 1),
        ];
      },
    },
  };

  D.galinha = {
    name: 'Dona Cocó', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, wh = R(40, 35, 95), cm = R(355, 80, 55);
        return [
          px(6, 15, '#f0902a', 1), px(9, 15, '#f0902a', 1), px(6, 14, '#f0902a', 1), px(9, 14, '#f0902a', 1),
          E(8, 10, 6, 4.5, wh, 2), P([[2, 10], [0, 5], [4, 8]], wh, 1.5), E(9, 10.5, 3, 2, wh, 3, { light: -0.1 }),
          E(10, 5 + b, 3.5, 3.5, wh, 4), P([[9, 2 + b], [10, 0 + b], [11, 1.5 + b], [12, 0 + b], [12.5, 2.5 + b]], cm, 4.5),
          SP([[13, 5 + b], [16, 6 + b], [13, 7 + b]], '#f0b020', 5), px(13, 7 + b, cm[2], 5), px(11, 4 + b, DARK, 6),
          SE(7.5, 4 + b, 1.6, 1, '#ff7ab0', 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const wh = R(40, 35, 95), cm = R(355, 80, 55), bk = R(42, 92, 58);
        return [
          E(16, 30, 13, 8, wh, 1), E(16, 17, 10, 10, wh, 2),
          P([[11, 9], [12, 2], [15, 6], [17, 0], [19, 6], [22, 3], [22, 10]], cm, 3),
          SE(8, 7, 3, 2, '#ff7ab0', 4), SE(5.5, 7, 1.8, 1.6, '#ff7ab0', 4), SE(10.5, 7, 1.8, 1.6, '#ff7ab0', 4),
          P([[13, 19], [19, 19], [16, 24]], bk, 5), E(16, 25.5, 2, 2, cm, 4.5),
          ...eye(11.5, 16, 2.2, 2.8, 40, { iris: '#7a4a20' }), ...eye(20.5, 16, 2.2, 2.8, 40, { iris: '#7a4a20' }),
          blush(8.5, 20, 1.8, 1), blush(23.5, 20, 1.8, 1),
        ];
      },
    },
  };

  D.caracol = {
    name: 'Carteiro Caracol', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, sh = R(28, 70, 56), bd = R(80, 50, 72), cap = R(215, 70, 50), bag = R(30, 50, 42);
        return [
          E(8, 14, 7 + b * 0.5, 2, bd, 1),
          E(8, 8.5, 5, 5, sh, 2), SE(8, 8.5, 2.5, 2.5, sh[3], 3), SE(8.5, 8.5, 1, 1, sh[1], 3.5),
          Rc(9, 10, 6, 4, 1, bag, 4), SR(9, 11, 6, 1, PAL.ouro[1], 5),
          Rc(1, 7 + b, 4, 7, 2, bd, 4), px(1, 5 + b, bd[3], 3), px(4, 5 + b, bd[3], 3), px(1, 4 + b, DARK, 3), px(4, 4 + b, DARK, 3),
          E(3, 7 + b, 3, 1.6, cap, 5), SR(0, 8 + b, 3, 1, cap[3], 5),
          px(2, 9 + b, DARK, 6), px(3, 11 + b, '#c06070', 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sh = R(28, 70, 56), bd = R(80, 50, 72), cap = R(215, 70, 50), bag = R(30, 50, 42);
        return [
          E(24, 20, 9, 10, sh, 1), SE(24, 20, 5, 5, sh[3], 2), SE(25, 20, 2.4, 2.4, sh[1], 2.5),
          Rc(6, 14, 14, 18, 6, bd, 3), limb(9, 12, 7, 2, 1.6, bd, 2), limb(17, 12, 19, 2, 1.6, bd, 2), SE(7, 2, 1.6, 1.6, DARK, 2.5), SE(19, 2, 1.6, 1.6, DARK, 2.5),
          E(13, 12, 9, 4, cap, 4), Rc(2, 13, 10, 3, 1, cap, 4.5), SE(13, 9.5, 2, 1.5, PAL.ouro[1], 5),
          ...eye(10, 19, 2.2, 2.8, 40, { iris: '#3a6a20' }), ...eye(16, 19, 2.2, 2.8, 40, { iris: '#3a6a20' }),
          ...smile(11, 24, 4), blush(7.5, 23, 1.6, 1), blush(18.5, 23, 1.6, 1),
          limb(5, 26, 26, 31, 2, bag, 5), Rc(18, 25, 10, 7, 2, bag, 6), SR(18, 27, 10, 1, PAL.ouro[1], 7),
        ];
      },
    },
  };

  D.sapo_gugu = {
    name: 'Professor Gugu', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, sk = R(130, 52, 46), bel = R(60, 60, 84), cp = R(255, 30, 24), tas = '#ffd040';
        return [
          ...feet(f, sk, 21, 4, 9, 3),
          E(8, 16, 5.5, 5.5, sk, 2), E(8, 17, 3.5, 4, bel, 3, { flat: true }),
          E(2.5, 15, 1.5, 3, sk, 3), E(13.5, 15, 1.5, 3, sk, 3),
          E(8, 9.5 + b, 7, 4.5, sk, 4), E(4.5, 6.5 + b, 2.5, 2.5, sk, 4.5), E(11.5, 6.5 + b, 2.5, 2.5, sk, 4.5),
          SE(4.5, 6.5 + b, 2, 2, '#f8f4e0', 5), SE(11.5, 6.5 + b, 2, 2, '#f8f4e0', 5), px(4, 6 + b, DARK, 6), px(11, 6 + b, DARK, 6), SR(6.5, 6 + b, 3, 1, '#c08a30', 6),
          SR(5, 11 + b, 6, 1, sk[4], 6),
          SP([[1, 3 + b], [8, 0 + b], [15, 3 + b], [8, 5 + b]], cp[2], 7), SR(7, 3 + b, 1, 1, tas, 8), SR(13, 3 + b, 1, 4, tas, 8),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sk = R(130, 52, 46), bel = R(60, 60, 84), cp = R(255, 30, 24);
        return [
          E(16, 31, 12, 6, sk, 1), E(16, 31, 6, 4, bel, 1.5),
          E(16, 20, 13, 9, sk, 2), E(9, 13, 5, 5, sk, 3), E(23, 13, 5, 5, sk, 3),
          ...eye(9, 13, 2.6, 3, 40, { iris: '#c86a10', sclera: WHITE }), ...eye(23, 13, 2.6, 3, 40, { iris: '#c86a10', sclera: WHITE }),
          SE(9, 13, 4.6, 4.6, '#c08a30', 38), SE(23, 13, 4.6, 4.6, '#c08a30', 38), SE(9, 13, 3.8, 3.8, '#eaf6ff', 39), SE(23, 13, 3.8, 3.8, '#eaf6ff', 39), SR(13, 12, 6, 1, '#c08a30', 38),
          ...smile(9, 22, 14, sk[4]), blush(5, 22, 2, 1.1, 38, '#ff9a6a'), blush(27, 22, 2, 1.1, 38, '#ff9a6a'),
          SP([[2, 6], [16, 0], [30, 6], [16, 10]], cp[2], 50), SP([[9, 7], [23, 7], [22, 10], [10, 10]], cp[3], 49), SR(15, 4, 2, 2, '#ffd040', 51), limb(16, 5, 26, 7, 1, null, 51, { solid: '#ffd040' }), SR(26, 7, 1, 7, '#ffd040', 51),
        ];
      },
    },
  };

  D.esquilo = {
    name: 'Esquilo', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(22, 68, 50), cr = R(38, 55, 86);
        return [
          E(12, 7 - b, 3.5, 6.5, fur, 0, { rot: 0.25 }), E(12.5, 3 - b, 3, 2.5, fur, 0.2), SE(12.5, 6 - b, 1.2, 4, cr[1], 0.5, { rot: 0.25 }),
          E(7, 12, 3.5, 3.5, fur, 1), E(7, 12.5, 2, 2.4, cr, 2, { flat: true }), Rc(4, 14, 2, 2, 0, fur, 2), Rc(8, 14, 2, 2, 0, fur, 2),
          P([[3, 4 + b], [3, 1 + b], [5, 3 + b]], fur, 3), P([[9, 4 + b], [10, 1 + b], [8, 3 + b]], fur, 3),
          E(6.5, 6.5 + b, 4, 3.5, fur, 4), px(4, 6 + b, DARK, 5), px(8, 6 + b, DARK, 5), px(6, 8 + b, '#c06070', 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(22, 68, 50), cr = R(38, 55, 86);
        return [
          E(25, 16, 7, 14, fur, 0, { rot: 0.2 }), SE(25, 16, 3, 10, cr[1], 0.5, { rot: 0.2 }),
          E(14, 31, 10, 6, fur, 1), E(14, 31, 5, 4, cr, 1.5),
          P([[5, 10], [4, 1], [10, 6]], fur, 2), P([[23, 10], [24, 1], [18, 6]], fur, 2),
          E(14, 17, 10, 9, fur, 3), E(14, 21, 5, 3.5, cr, 4),
          ...eye(10, 15, 2.4, 3, 40, { iris: '#5a2a10' }), ...eye(18, 15, 2.4, 3, 40, { iris: '#5a2a10' }),
          SE(14, 19, 1.4, 1, '#7a2a3a', 45), px(13, 21, WHITE, 45), px(14, 21, WHITE, 45), blush(7, 19, 1.8, 1), blush(21, 19, 1.8, 1),
          E(9, 27, 3, 2.5, R(30, 50, 40), 5), E(19, 27, 3, 2.5, R(30, 50, 40), 5), SE(14, 25, 3, 2.6, R(30, 55, 38)[2], 5.5),
        ];
      },
    },
  };

  D.gaivota_capita = {
    name: 'Capitã Gaivota', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, wh = R(212, 30, 92), wg = R(218, 32, 72), hat = R(260, 35, 26), coat = R(220, 60, 40);
        return [
          px(5, 23, '#f0902a', 1), px(6, 23 - (f ? 1 : 0), '#f0902a', 1), px(9, 23 - (f ? 0 : 1), '#f0902a', 1), px(10, 23, '#f0902a', 1),
          SR(6, 20, 1, 3, '#f0902a', 1), SR(9, 20, 1, 3, '#f0902a', 1),
          E(8, 16, 5.5, 5.5, wh, 2), Rc(3, 12, 10, 8, 2, coat, 3), SR(7, 12, 2, 8, wh[1], 3.5), px(5, 15, PAL.ouro[1], 4), px(10, 15, PAL.ouro[1], 4),
          E(2.5, 15, 1.6, 3.5, coat, 4), E(13.5, 15, 1.6, 3.5, coat, 4),
          E(8, 8 + b, 4.5, 4, wh, 5), SP([[9, 8 + b], [14, 9 + b], [10, 11 + b]], '#f0b020', 6), px(6, 8 + b, DARK, 6), px(9, 7 + b, DARK, 6), SR(8, 7 + b, 3, 1, DARK, 6.5),
          SP([[1, 5 + b], [8, 1 + b], [15, 5 + b], [12, 6 + b], [4, 6 + b]], hat[2], 7), SR(3, 5 + b, 10, 1, PAL.ouro[1], 7.5), px(8, 3 + b, WHITE, 8),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const wh = R(212, 30, 92), hat = R(260, 35, 26), coat = R(220, 60, 40), bk = R(42, 92, 58);
        return [
          E(16, 32, 14, 7, coat, 1), SP([[12, 26], [20, 26], [16, 32]], wh[1], 1.5),
          E(16, 18, 10, 9.5, wh, 2),
          P([[15, 20], [28, 22], [17, 25]], bk, 5), px(25, 22, '#e04a3a', 6),
          ...eye(11, 16, 2.2, 2.8, 40, { iris: '#2a6ad0' }),
          SE(20, 16, 3.5, 3, '#2a2440', 41), limb(17, 13, 26, 18, 1.2, null, 40, { solid: '#2a2440' }), limb(6, 12, 17, 14, 1.2, null, 40, { solid: '#2a2440' }),
          blush(8, 21, 1.8, 1),
          P([[1, 11], [8, 4], [16, 2], [24, 4], [31, 11], [24, 9], [8, 9]], hat, 8), SR(6, 9, 20, 2, PAL.ouro[1], 9), SE(16, 5.5, 2.2, 2, WHITE, 9), px(15, 6, DARK, 10), px(17, 6, DARK, 10),
        ];
      },
    },
  };

  D.tartaruga = {
    name: 'Tartaruga', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, sh = R(105, 50, 40), sk = R(80, 45, 62);
        return [
          E(3, 14 - (f ? 0 : 1), 2, 1.5, sk, 1), E(13, 14 - (f ? 1 : 0), 2, 1.5, sk, 1),
          E(8, 9, 7, 5.5, sh, 2), SE(8, 8, 2, 1.8, sh[1], 3), SE(4.5, 9, 1.4, 1.4, sh[1], 3), SE(11.5, 9, 1.4, 1.4, sh[1], 3), SE(8, 11.5, 1.6, 1, sh[1], 3),
          SR(1, 12, 14, 1, R(40, 55, 70)[1], 3.5),
          E(8, 12.5 + b * 0.5, 3, 2.5, sk, 4), px(7, 12 + b, DARK, 5), px(9, 12 + b, DARK, 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sh = R(105, 50, 40), sk = R(80, 45, 62);
        return [
          E(16, 30, 15, 9, sh, 1), SE(16, 29, 4, 3, sh[1], 2), SE(7, 29, 3, 2.5, sh[1], 2), SE(25, 29, 3, 2.5, sh[1], 2), SR(1, 24, 30, 2, R(40, 55, 70)[1], 2.5),
          E(16, 15, 9, 9, sk, 3),
          ...eye(12, 14, 2.2, 2.6, 40, { iris: '#5a3a10' }), ...eye(20, 14, 2.2, 2.6, 40, { iris: '#5a3a10' }),
          SR(9, 11, 6, 1, sk[3], 42), SR(17, 11, 6, 1, sk[3], 42),
          ...smile(13, 20, 6, sk[4]), blush(9, 18, 1.6, 1), blush(23, 18, 1.6, 1),
        ];
      },
    },
  };

  D.sami = {
    name: 'Sami', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, dr = R(24, 85, 56), sc = R(176, 60, 46), hr = R(25, 50, 24);
        return [
          ...feet(f, R(30, 50, 40)),
          P([[4, 13], [12, 13], [13, 22], [3, 22]], dr, 2), SR(3, 19, 10, 1, PAL.ouro[1], 3),
          E(2.5, 16, 1.5, 3, SKIN3, 3), E(13.5, 16, 1.5, 3, SKIN3, 3),
          E(8, 8.5 + b, 5.5, 5, SKIN3, 4), E(8, 5 + b, 6.5, 4, sc, 5), P([[2, 6 + b], [4, 6 + b], [3, 14 + b], [1, 13 + b]], sc, 4.5), P([[12, 6 + b], [14, 6 + b], [15, 12 + b], [12, 11 + b]], sc, 4.5),
          SR(4, 7 + b, 8, 1, hr[2], 5.5), SR(3, 6 + b, 10, 1, PAL.ouro[1], 6),
          ...meye(5, 9 + b, false), ...meye(10, 9 + b, false), px(7, 12 + b, '#a03a3a', 6), px(8, 12 + b, '#a03a3a', 6),
          px(4, 11 + b, '#ff8a8a', 6), px(11, 11 + b, '#ff8a8a', 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const dr = R(24, 85, 56), sc = R(176, 60, 46), hr = R(25, 50, 24);
        return [
          E(16, 32, 13, 7, dr, 1), SE(16, 26.5, 4, 1.5, PAL.ouro[1], 1.5),
          E(16, 17, 9.5, 9.5, SKIN3, 3), E(16, 10, 12, 7, sc, 4), P([[4, 11], [8, 11], [9, 30], [3, 28]], sc, 3.5), P([[24, 11], [28, 11], [30, 26], [24, 26]], sc, 3.5),
          SR(7, 13, 18, 2, hr[2], 4.5), SR(6, 11, 20, 2, PAL.ouro[1], 5), SE(16, 11.5, 1.5, 1.5, '#ff4a7a', 5.5),
          ...eye(12, 18, 2.4, 3.2, 40, { iris: '#7a4a20' }), ...eye(20, 18, 2.4, 3.2, 40, { iris: '#7a4a20' }),
          ...smile(14, 23, 4, '#7a2a2a'), blush(8.5, 21.5, 1.8, 1, 38, '#ff8a7a'), blush(23.5, 21.5, 1.8, 1, 38, '#ff8a7a'),
        ];
      },
    },
  };

  D.camelo = {
    name: 'Camelo', npc: true,
    map: {
      w: 20, h: 22, shapes: f => {
        // de lado, olhando para a esquerda
        const b = f === 1 ? 1 : 0, fur = R(34, 55, 62), bl = R(350, 60, 55);
        return [
          Rc(5, 14, 2, 8 - (f ? 1 : 0), 0, fur, 1), Rc(14, 14, 2, 8 - (f ? 0 : 1), 0, fur, 1), Rc(8, 14, 2, 7, 0, fur, 0.5), Rc(16, 14, 2, 7, 0, fur, 0.5),
          E(11, 12, 7.5, 4, fur, 2), E(12, 8, 3.5, 3.5, fur, 2.5), P([[11, 6], [13, 6], [16, 9], [9, 10]], bl, 3), SR(10, 9, 6, 1, PAL.ouro[1], 3.5),
          limb(5, 12, 4, 5 + b, 3, fur, 3), E(3, 4 + b, 3.5, 2.5, fur, 4), px(1, 3 + b, DARK, 5), px(0, 5 + b, fur[3], 5), px(4, 1 + b, fur[2], 3.5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(34, 55, 62), bl = R(350, 60, 55);
        return [
          E(16, 32, 13, 6, fur, 1), P([[6, 28], [26, 28], [24, 32], [8, 32]], bl, 1.5),
          Rc(11, 18, 10, 12, 4, fur, 2), E(16, 14, 9, 8, fur, 3), E(16, 20, 7, 5, fur, 4, { light: 0.1 }),
          E(7, 8, 2, 3, fur, 2.5, { rot: -0.4 }), E(25, 8, 2, 3, fur, 2.5, { rot: 0.4 }),
          ...eye(12, 13, 2.2, 2.8, 40, { iris: '#5a3a10' }), ...eye(20, 13, 2.2, 2.8, 40, { iris: '#5a3a10' }),
          SR(9, 10, 6, 1, fur[3], 42), SR(17, 10, 6, 1, fur[3], 42),
          px(13, 19, fur[4], 45), px(18, 19, fur[4], 45), ...smile(13, 22, 6, fur[4]),
          E(16, 6, 4, 2.5, fur, 3.5),
        ];
      },
    },
  };

  D.ieti = {
    name: 'Iéti Fofão', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(205, 25, 95), fc = R(200, 50, 72);
        return [
          ...feet(f, fur, 21, 3, 9, 4),
          E(8, 15, 7, 7, fur, 2), E(1.5, 14, 2, 4, fur, 3), E(14.5, 14, 2, 4, fur, 3),
          E(8, 8 + b, 6.5, 6, fur, 4), P([[3, 5 + b], [1, 1 + b], [5, 3 + b]], R(40, 40, 80), 3.5), P([[13, 5 + b], [15, 1 + b], [11, 3 + b]], R(40, 40, 80), 3.5),
          E(8, 9 + b, 4, 3.5, fc, 5), px(6, 8 + b, DARK, 6), px(9, 8 + b, DARK, 6), SR(7, 11 + b, 2, 1, '#c05070', 6),
          px(3, 9 + b, BLUSH, 6), px(12, 9 + b, BLUSH, 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(205, 25, 95), fc = R(200, 50, 72), hn = R(40, 40, 80);
        const tuft = []; for (let i = 0; i < 12; i++) { const t = Math.PI * (1.05 + 0.9 * i / 11), r = i % 2 ? 15 : 12.5; tuft.push([16 + Math.cos(t) * r, 18 + Math.sin(t) * r]); }
        return [
          E(16, 32, 15, 8, fur, 1),
          P([[6, 8], [2, 1], [9, 4]], hn, 1.5), P([[26, 8], [30, 1], [23, 4]], hn, 1.5),
          E(16, 18, 13, 12, fur, 2), P(tuft.concat([[28, 18], [4, 18]]), fur, 2.2),
          E(16, 19, 8.5, 7.5, fc, 3),
          ...eye(12.5, 18, 2.2, 2.8, 40, { iris: '#2a6ad0' }), ...eye(19.5, 18, 2.2, 2.8, 40, { iris: '#2a6ad0' }),
          ...dMouth(16, 22, 3, 2.5), blush(9.5, 22, 1.6, 1), blush(22.5, 22, 1.6, 1),
        ];
      },
    },
  };

  D.pinguim = {
    name: 'Pinguim', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, bd = R(222, 62, 40), sc = R(130, 55, 45);
        return [
          SE(6, 15, 2, 1, '#f0a020', 1), SE(10, 15, 2, 1, '#f0a020', 1),
          E(2.5, 9, 1.5, 3.5, bd, 1, { rot: 0.3 - b * 0.3 }), E(13.5, 9, 1.5, 3.5, bd, 1, { rot: -0.3 + b * 0.3 }),
          E(8, 9, 5.5, 6, bd, 2), E(8, 10.5, 3.5, 4, PAL.neve, 3), SE(8, 6, 3.5, 2.5, '#f4f8ff', 3.5),
          SR(4, 8, 8, 2, sc[2], 4), SR(9, 9, 2, 3, sc[2], 4), px(6, 5, DARK, 5), px(9, 5, DARK, 5), px(7, 7, '#f0a020', 5), px(8, 7, '#f0a020', 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const bd = R(222, 62, 40), sc = R(130, 55, 45), bk = R(38, 92, 58);
        return [
          E(16, 30, 14, 9, bd, 1), E(16, 30, 8, 6, PAL.neve, 1.5),
          E(16, 15, 12, 11, bd, 2), E(16, 17, 9, 7, PAL.neve, 3, { flat: true }),
          Rc(5, 23, 22, 5, 2, sc, 4, { round: true }), P([[20, 25], [25, 25], [26, 32], [21, 32]], sc, 4.5),
          ...eye(12, 15, 2.4, 3, 40, { iris: '#2a6ad0' }), ...eye(20, 15, 2.4, 3, 40, { iris: '#2a6ad0' }),
          P([[13.5, 18], [18.5, 18], [16, 22]], bk, 42), blush(8.5, 19, 1.8, 1), blush(23.5, 19, 1.8, 1),
        ];
      },
    },
  };

  D.toupeira = {
    name: 'Toupeira', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(270, 22, 36), cl = R(35, 40, 82);
        return [
          E(8, 11, 6, 5, fur, 1), E(2.5, 12 - b, 2, 1.6, cl, 2), E(13.5, 12 - (1 - b), 2, 1.6, cl, 2),
          E(8, 6.5 + b * 0.5, 5, 4, fur, 3),
          SE(5.5, 6 + b, 2, 2, '#c8a040', 4), SE(10.5, 6 + b, 2, 2, '#c8a040', 4), SE(5.5, 6 + b, 1.2, 1.2, '#e8f4ff', 5), SE(10.5, 6 + b, 1.2, 1.2, '#e8f4ff', 5),
          px(7, 6 + b, '#c8a040', 4), px(8, 6 + b, '#c8a040', 4), SE(8, 9 + b, 1.5, 1.1, '#ff7aa0', 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(270, 22, 36), cl = R(35, 40, 82), gl = R(42, 60, 52);
        return [
          E(16, 30, 13, 8, fur, 1), E(5, 28, 4, 3, cl, 2), E(27, 28, 4, 3, cl, 2),
          E(16, 16, 11, 10, fur, 2),
          SE(10.5, 14, 5, 5, gl[2], 3), SE(21.5, 14, 5, 5, gl[2], 3), SE(10.5, 14, 3.6, 3.6, '#dff0ff', 4), SE(21.5, 14, 3.6, 3.6, '#dff0ff', 4), SR(14, 13, 4, 2, gl[2], 3),
          SE(10.5, 14.5, 1.2, 1.5, DARK, 5), SE(21.5, 14.5, 1.2, 1.5, DARK, 5), px(9, 12, WHITE, 6), px(20, 12, WHITE, 6),
          E(16, 21, 3.5, 2.5, R(345, 70, 72), 5), ...smile(14, 24, 4, '#140e22'), blush(7, 20, 1.6, 1), blush(25, 20, 1.6, 1),
        ];
      },
    },
  };

  D.nuvenzinha = {
    name: 'Nuvenzinha', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, cl = R(330, 45, 94);
        return [
          ...cloud([[4.5, 9 - b, 3.5, 3], [8, 7 - b, 4.5, 4], [11.5, 9 - b, 3.5, 3], [8, 10.5 - b, 6, 2.5]], cl, 2),
          px(6, 8 - b, DARK, 5), px(10, 8 - b, DARK, 5), px(4, 10 - b, BLUSH, 5), px(12, 10 - b, BLUSH, 5), px(8, 10 - b, '#c05070', 5),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const cl = R(330, 45, 94);
        return [
          ...cloud([[8, 19, 7, 6.5], [16, 14, 9, 8.5], [24, 19, 7, 6.5], [16, 22, 12, 6]], cl, 2), SE(11, 10, 2, 1.2, WHITE, 3, { rot: -0.4 }),
          ...eye(12, 17, 2.4, 3, 40, { iris: '#6a3ab0' }), ...eye(20, 17, 2.4, 3, 40, { iris: '#6a3ab0' }),
          ...catMouth(16, 22), blush(7.5, 22, 2, 1.1), blush(24.5, 22, 2, 1.1),
          SE(16, 6, 1.5, 1.5, '#ffe060', 3), // estrelinha
        ];
      },
    },
  };

  D.espelho = {
    name: 'Espelho Falante', npc: true,
    map: {
      w: 32, h: 48, shapes: f => {
        const au = PAL.ouro, gl = R(200, 55, 80), wood = R(25, 50, 36);
        const sh = f === 1 ? 2 : 0;
        return [
          Rc(5, 42, 22, 5, 2, wood, 1), Rc(14, 36, 4, 8, 1, au, 1.5),
          E(16, 20, 13, 18, au, 2), E(16, 20, 10, 15, gl, 3, { flat: true, light: 0.1 }),
          limb(10 + sh, 12, 6 + sh, 22, 2, null, 4, { solid: '#ffffff' }), limb(13 + sh, 10, 11 + sh, 14, 1.4, null, 4, { solid: '#f0faff' }),
          P([[13, 3], [16, -1], [19, 3], [16, 6]], au, 5), SE(16, 2.5, 1.6, 1.6, '#ff4a7a', 6),
          SE(4, 20, 1.6, 1.6, '#3ac0ff', 5), SE(28, 20, 1.6, 1.6, '#3ac0ff', 5), SE(16, 37.5, 1.6, 1.3, '#4ad07a', 5),
          // rostinho gentil no vidro
          ...pxs([[11, 21], [12, 20], [13, 20], [14, 21], [18, 21], [19, 20], [20, 20], [21, 21]], R(210, 50, 55)[3], 6),
          ...smile(14, 26, 4, R(210, 50, 55)[3]),
        ];
      },
    },
  };

  D.raposa = {
    name: 'Raposinha', npc: true,
    map: {
      w: 16, h: 16, shapes: f => {
        const b = f === 1 ? 1 : 0, fur = R(22, 85, 56), cr = R(40, 50, 92);
        return [
          E(13, 11, 2.5, 3.5, fur, 0, { rot: 0.5 }), px(14, 13, cr[1], 0.5),
          E(8, 12, 4.5, 3.5, fur, 1), E(8, 12.5, 2.2, 2.4, cr, 2, { flat: true }), Rc(5, 13, 2, 3, 1, fur, 2), Rc(9, 13, 2, 3, 1, fur, 2),
          P([[4, 6], [3, 0], [7, 4]], fur, 3), P([[12, 6], [13, 0], [9, 4]], fur, 3),
          E(8, 7 + b * 0.5, 5, 4, fur, 4), E(8, 9 + b * 0.5, 2.5, 1.6, cr, 5),
          px(5, 6, DARK, 6), px(10, 6, DARK, 6), px(4, 5, DARK, 6), px(11, 5, DARK, 6), px(7, 8 + b, DARK, 6), px(8, 8 + b, DARK, 6),
          px(9, 11 + b, '#9ad0ff', 6),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const fur = R(22, 85, 56), cr = R(40, 50, 92);
        return [
          E(16, 31, 11, 6, fur, 1), E(16, 31, 5, 4, cr, 1.5),
          P([[6, 13], [4, 1], [13, 8]], fur, 2), P([[26, 13], [28, 1], [19, 8]], fur, 2), SP([[7, 10], [6, 4], [11, 8]], '#3a1a1a', 2.5), SP([[25, 10], [26, 4], [21, 8]], '#3a1a1a', 2.5),
          E(16, 17, 11, 9, fur, 3), P([[5, 17], [2, 24], [10, 22], [12, 25]], cr, 3.5), P([[27, 17], [30, 24], [22, 22], [20, 25]], cr, 3.5),
          E(16, 22, 5, 3.5, cr, 4), SE(16, 20, 1.8, 1.3, DARK, 5),
          ...eye(11, 16, 2.6, 3.2, 40, { iris: '#7a4a10' }), ...eye(21, 16, 2.6, 3.2, 40, { iris: '#7a4a10' }),
          ...pxs([[8, 11], [9, 11], [10, 10], [11, 10], [21, 10], [22, 10], [23, 11], [24, 11]], DARK, 45),
          ...frown(14, 24, 4), blush(7, 20, 1.6, 1), blush(25, 20, 1.6, 1), SE(21, 25.5, 1, 1.4, '#9ad0ff', 46),
        ];
      },
    },
  };

  D.ferreiro_tatu = {
    name: 'Ferreiro Tatu', npc: true,
    map: {
      w: 16, h: 24, shapes: f => {
        const b = f === 1 ? 1 : 0, sh = R(28, 35, 58), sk = R(20, 40, 72), ap = R(25, 50, 36), hm = R(220, 15, 60);
        return [
          ...feet(f, sk, 21, 4, 9, 3),
          E(8, 15, 6, 6.5, sh, 2), ...[11, 14, 17].map(y => SR(2, y, 12, 1, sh[3], 2.5)),
          Rc(4, 13, 8, 9, 2, ap, 3), SR(4, 13, 8, 1, ap[1], 3.5),
          E(2, 15, 1.6, 3.5, sk, 4), limb(14, 17, 14, 9, 1.4, R(28, 45, 40), 4), Rc(12, 7, 5, 3, 0, hm, 5),
          E(8, 8 + b, 4.5, 4, sh, 5), E(8, 10 + b, 2.5, 2, sk, 6), P([[4, 6 + b], [3, 2 + b], [6, 5 + b]], sh, 4.5), P([[12, 6 + b], [13, 2 + b], [10, 5 + b]], sh, 4.5),
          px(6, 8 + b, DARK, 7), px(9, 8 + b, DARK, 7), px(7, 11 + b, '#ff7aa0', 7), px(8, 11 + b, '#ff7aa0', 7),
        ];
      },
    },
    portrait: {
      w: 32, h: 32, shapes: () => {
        const sh = R(28, 35, 58), sk = R(20, 40, 72), ap = R(25, 50, 36);
        return [
          E(16, 32, 14, 8, sh, 1), Rc(9, 26, 14, 6, 2, ap, 2),
          P([[7, 12], [4, 2], [12, 8]], sk, 2), P([[25, 12], [28, 2], [20, 8]], sk, 2),
          E(16, 16, 10, 9, sh, 3), ...[10, 13].map(y => SR(7, y, 18, 1, sh[3], 3.5)),
          E(16, 21, 6, 4.5, sk, 4), SE(16, 19.5, 2, 1.4, '#ff7aa0', 5),
          ...eye(11.5, 16, 2.2, 2.8, 40, { iris: '#5a3a10' }), ...eye(20.5, 16, 2.2, 2.8, 40, { iris: '#5a3a10' }),
          ...smile(14, 23, 4, '#4a2a2a'), blush(8, 20, 1.6, 1), blush(24, 20, 1.6, 1),
        ];
      },
    },
  };

  // =====================================================================
  // API
  // =====================================================================
  const cache = {};
  function render(shapes, w, h) { return Gfx.renderFigure(shapes, w, h, { outline: OUT, innerLines: true }); }
  function battle(id, frame = 0, mood) {
    const d = D[id]; if (!d || !d.shapes) return null;
    const key = 'b|' + id + '|' + frame + '|' + (mood || '');
    if (!cache[key]) cache[key] = render(d.shapes(frame | 0, mood), d.w, d.h);
    return cache[key];
  }
  function map(id, frame = 0) {
    const d = D[id]; if (!d || !d.map) return null;
    const key = 'm|' + id + '|' + frame;
    if (!cache[key]) cache[key] = render(d.map.shapes(frame | 0), d.map.w, d.map.h);
    return cache[key];
  }
  function portrait(id) {
    const d = D[id]; if (!d || !d.portrait) return null;
    const key = 'p|' + id;
    if (!cache[key]) cache[key] = render(d.portrait.shapes(0), d.portrait.w, d.portrait.h);
    return cache[key];
  }
  window.Creatures = { defs: D, battle, map, portrait, PAL, clearCache: () => { for (const k in cache) delete cache[k]; } };
})();
