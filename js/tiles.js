// Tiles procedurais por bioma. Cada tela (24x13) é "assada" num canvas; água, flores e grama animam ao vivo.
(function () {
  const TS = 16, COLS = 24, ROWS = 13;
  const BIOMES = {
    vale: { g: ['#2f6b3a', '#4a9a3c', '#78c24a', '#b4e46a'], p: ['#7a4a2c', '#a8743e', '#c8975a', '#e0bc80'], acc: ['#f2d14a', '#e86a8a', '#ffffff', '#9a7ae8'], tree: 'round', cliff: ['#5a3e2c', '#8a5a34', '#b07a48', '#3a2618'], water: ['#1e3a7a', '#2a62b8', '#4a9ae0', '#9ad8ff'], sky: ['#5aa8f0', '#e8f6ff'], amb: 'petal' },
    floresta: { g: ['#1c3d32', '#2e6040', '#4d8a48', '#86b85a'], p: ['#4a3424', '#6a4a30', '#8a6440', '#a88058'], acc: ['#c84a5a', '#e6f27a', '#f0f0e0', '#8ac8f0'], tree: 'big', cliff: ['#3a3a2c', '#5a5440', '#7a7458', '#22201a'], water: ['#123a4a', '#1e5a6a', '#3a8a8a', '#8ad0c0'], sky: ['#2a5a50', '#a8d8a0'], amb: 'firefly' },
    costa: { g: ['#3a7a4a', '#5aa45a', '#88c86a', '#bce48a'], p: ['#c8a060', '#e0c080', '#f0dca0', '#fff2c8'], acc: ['#f08aa0', '#ffffff', '#ffd84a', '#5ac8d8'], tree: 'palm', cliff: ['#7a6a5a', '#a8907a', '#c8b098', '#4a3a30'], water: ['#1a5a9a', '#2a8ac8', '#4ac0e8', '#b0f0ff'], sky: ['#4ab0f0', '#e0faff'], amb: 'bubble' },
    deserto: { g: ['#a8643a', '#d89a58', '#f0c47a', '#fbe6a8'], p: ['#9a5a34', '#c07c48', '#d89a60', '#ecb878'], acc: ['#4a8a5a', '#3ac0c0', '#e85a5a', '#ffffff'], tree: 'cactus', cliff: ['#7a4a3a', '#a8603e', '#c8845a', '#4a2a20'], water: ['#1a6a8a', '#2a9ab8', '#4ac8d8', '#b0f8f0'], sky: ['#f08850', '#ffe8b0'], amb: 'sand' },
    picos: { g: ['#7a8ab8', '#a8bce0', '#d8e6f8', '#ffffff'], p: ['#6a7aa0', '#8a9ac0', '#b0c0dc', '#d0dcf0'], acc: ['#6ac8e8', '#b0f0ff', '#e86a8a', '#ffffff'], tree: 'pine', cliff: ['#4a5a7a', '#6a7a9a', '#9aaac8', '#2a3450'], water: ['#3a6aa8', '#5a9ad8', '#8ac8f0', '#d8f4ff'], sky: ['#6080c0', '#e0ecff'], amb: 'snow' },
    ceu: { g: ['#a8a0d8', '#c8c4ec', '#e4e4fa', '#ffffff'], p: ['#c8902a', '#e0b040', '#ffd84a', '#fff0a0'], acc: ['#ff9ac8', '#9ae8ff', '#ffe04a', '#ffffff'], tree: 'cloud', cliff: ['#7a74b0', '#9a94cc', '#c0bce4', '#4a447a'], water: ['#5a7ae0', '#7a9cf0', '#a8c4ff', '#e0ecff'], sky: ['#4a7ae0', '#bce0ff'], amb: 'sparkle' },
    casa: { g: ['#6a4428', '#8a5a34', '#a8703e', '#c08a52'], p: ['#7a3a3a', '#a84a4a', '#c86a5a', '#e8907a'], acc: ['#f2d14a', '#e86a8a', '#ffffff', '#5ac8d8'], tree: 'round', cliff: ['#c8b090', '#e0cca8', '#f0e4c8', '#7a6448'], water: ['#1e3a7a', '#2a62b8', '#4a9ae0', '#9ad8ff'], sky: ['#000', '#000'], amb: null },
    caverna: { g: ['#3a3450', '#4a4466', '#5a5478', '#6a6488'], p: ['#4a4060', '#5a5074', '#6a6088', '#7a709a'], acc: ['#8ae8ff', '#ff9ac8', '#ffe04a', '#ffffff'], tree: 'crystal', cliff: ['#2a2440', '#3e3658', '#5a5078', '#18142a'], water: ['#1a2a5a', '#2a4a8a', '#4a7ac0', '#8ac0f0'], sky: ['#000', '#000'], amb: 'sparkle' },
  };
  BIOMES.pantano = { g: ['#2a3a2a', '#3e5a36', '#5a7a44', '#8aa860'], p: ['#4a3a2a', '#6a5236', '#8a6e48', '#a88a5e'], acc: ['#e6f27a', '#8ae8c8', '#c87ad0', '#ffffff'], tree: 'big', cliff: ['#3a3a30', '#545444', '#6e6e58', '#22221a'], water: ['#1e3a2a', '#2e5a3a', '#4a7a4a', '#8ab880'], sky: ['#3a4a5a', '#a8c0a0'], amb: 'firefly' };
  BIOMES.vulcao = { g: ['#2a1420', '#4a2030', '#6a3034', '#8a4a40'], p: ['#3a2a2a', '#5a4040', '#7a5a50', '#9a7868'], acc: ['#ff9a2a', '#ffe060', '#e84a1a', '#ffffff'], tree: 'crystal', cliff: ['#3a1e24', '#5a2e30', '#7a4440', '#1a0c10'], water: ['#a8200a', '#e84a1a', '#ff9a2a', '#ffe060'], sky: ['#3a1828', '#c84a30'], amb: 'ember' };
  BIOMES.grutas = Object.assign({}, BIOMES.caverna, { acc: ['#8ae8ff', '#ff9ac8', '#c8a0ff', '#ffffff'], tree: 'crystal', amb: 'sparkle' });
  BIOMES.masmorra_costa = Object.assign({}, BIOMES.caverna, { g: ['#3a4a5a', '#4a5e70', '#5a7086', '#6e869a'], cliff: ['#2a3444', '#3e4a5e', '#56667a', '#1a202a'], water: BIOMES.costa.water });
  BIOMES.masmorra_pantano = Object.assign({}, BIOMES.caverna, { g: ['#2a3a30', '#384a3c', '#465a48', '#566a56'], cliff: ['#222a22', '#343e32', '#4a5444', '#121812'], water: BIOMES.pantano.water });
  BIOMES.masmorra_vulcao = Object.assign({}, BIOMES.caverna, { g: ['#3a2026', '#4a2a30', '#5a343a', '#6a4046'], cliff: ['#2a1418', '#3e2024', '#5a3034', '#160a0c'], water: BIOMES.vulcao.water });
  // variantes de masmorra herdam cores do bioma da região
  BIOMES.masmorra_vale = Object.assign({}, BIOMES.caverna, { g: ['#4a5a3a', '#5a6a46', '#6a7a54', '#7a8a62'], cliff: ['#3a3a2a', '#5a5a40', '#7a7a58', '#22221a'] });
  BIOMES.masmorra_floresta = Object.assign({}, BIOMES.caverna, { g: ['#2a3a2a', '#3a4a36', '#4a5a42', '#5a6a50'], cliff: ['#2a2a22', '#44443a', '#5e5e50', '#18180f'], acc: ['#e6f27a', '#c84a5a', '#ffffff', '#8ac8f0'] });

  const SOLID = new Set(['#', 'T', '~', 'o', 'h', 'x', 'H', 'W', '%', 'Y', 'c', 'g', 'k', 'w']);
  const isWaterLike = ch => ch === '~';

  function hsh(x, y, s) { return hash(x, y, s); }
  const mixCache = {};
  function mixc(a, b, k) { const key = a + b + k; if (mixCache[key]) return mixCache[key]; const A = Gfx.rgb(a), B2 = Gfx.rgb(b); return (mixCache[key] = `rgb(${A.map((v, i) => Math.round(v + (B2[i] - v) * k)).join(',')})`); }
  function px(ctx, c, x, y, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  // ---- Chão ----
  // Manchas por ruído suave (duas escalas) com Bayer só na fronteira; depois tufos, lâminas, pedrinhas e florzinhas.
  function vnoise(x, y, cell, sd) {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy;
    const sm = t => t * t * (3 - 2 * t), u = sm(fx), v = sm(fy);
    const a = hash(gx, gy, sd), b = hash(gx + 1, gy, sd), c = hash(gx, gy + 1, sd), d = hash(gx + 1, gy + 1, sd);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 0.07);
  const gcolCache = {};
  function groundCols(B) {
    const k = B.g.join(); if (gcolCache[k]) return gcolCache[k];
    return (gcolCache[k] = [mixc(B.g[1], B.g[0], 0.32), mixc(B.g[1], B.g[0], 0.12), B.g[1], mixc(B.g[1], B.g[2], 0.3)].map(Gfx.rgb));
  }
  const FLOWERY = { petal: 1, firefly: 1, bubble: 1, sparkle: 0 };
  // Detalhes miúdos por bioma (assados no chão). Alguns deixam um "brilho" vivo (glints) que pisca no mundo.
  const DET_BY_NAME = { vale: 'clover', floresta: 'mush', masmorra_floresta: 'mush', pantano: 'reed', masmorra_pantano: 'reed', costa: 'shell', masmorra_costa: 'shell',
    deserto: 'bone', masmorra_deserto: 'bone', vulcao: 'ember', masmorra_vulcao: 'ember', picos: 'ice', ceu: 'star', castelo_nuvem: 'star', torre_aurora: 'star',
    caverna: 'crys', grutas: 'crys', masmorra_vale: 'crys' };
  let curDet = null, curGlints = null;
  function drawDetail(ctx, B, x, y, tx, ty, seed, onSand) {
    if (!curDet) return;
    const d = hsh(tx * 3 + 1, ty * 5 + 2, seed + 31);
    if (d > (onSand ? 0.1 : 0.075)) return;
    const ox = x + 3 + ((d * 7919) | 0) % 9, oy = y + 4 + ((d * 104729) | 0) % 8, alt = ((d * 1000) | 0) % 2;
    const g = B.g, sh = 'rgba(30,20,60,0.25)';
    switch (curDet) {
      case 'mush': // cogumelinhos
        px(ctx, sh, ox - 1, oy + 3, 5, 1); px(ctx, '#f0e8d0', ox + 1, oy + 1, 1, 2); px(ctx, '#241a30', ox - 1, oy - 1, 5, 2); px(ctx, alt ? '#e85a5a' : '#c87ad0', ox, oy - 1, 3, 2); px(ctx, '#ffffff', ox + 1, oy - 1);
        if (d < 0.03) { px(ctx, '#f0e8d0', ox + 5, oy + 2, 1, 1); px(ctx, '#e8a040', ox + 4, oy + 1, 3, 1); }
        break;
      case 'clover': // trevo e joaninha
        px(ctx, g[3], ox, oy, 2, 1); px(ctx, g[3], ox + 3, oy, 2, 1); px(ctx, g[2], ox + 1, oy + 1, 3, 1); px(ctx, g[0], ox + 2, oy + 2, 1, 2);
        if (alt) { px(ctx, '#241a30', ox + 6, oy + 2, 3, 2); px(ctx, '#e83a3a', ox + 6, oy + 2, 2, 1); px(ctx, '#ffffff', ox + 6, oy + 2); }
        break;
      case 'reed': // juncos com taboa
        px(ctx, g[0], ox, oy, 1, 5); px(ctx, g[2], ox + 2, oy - 1, 1, 6); px(ctx, g[3], ox + 4, oy + 1, 1, 4); px(ctx, '#6a4428', ox + 2, oy - 3, 1, 2); break;
      case 'shell': // conchas e estrelas-do-mar
        if (alt) { px(ctx, '#f08a6a', ox + 1, oy, 1, 3); px(ctx, '#f08a6a', ox, oy + 1, 3, 1); px(ctx, '#ffb090', ox + 1, oy + 1); }
        else { px(ctx, '#c87890', ox, oy + 1, 4, 2); px(ctx, '#ffd0d8', ox, oy, 3, 2); px(ctx, '#ffffff', ox, oy); }
        break;
      case 'bone': // ossinhos e pedrinhas
        if (alt) { px(ctx, sh, ox, oy + 2, 6, 1); px(ctx, '#f4ecd8', ox + 1, oy, 4, 1); px(ctx, '#f4ecd8', ox, oy - 1, 1, 3); px(ctx, '#f4ecd8', ox + 5, oy - 1, 1, 3); px(ctx, '#c8b898', ox + 1, oy + 1, 4, 1); }
        else { const c = B.cliff; px(ctx, c[0], ox, oy + 1, 3, 2); px(ctx, c[2], ox, oy, 2, 1); px(ctx, c[1], ox + 4, oy + 2, 2, 1); px(ctx, c[2], ox + 4, oy + 1, 1, 1); }
        break;
      case 'ember': // brasa no chão (pisca)
        px(ctx, '#1a0c10', ox - 1, oy + 1, 5, 1); px(ctx, '#1a0c10', ox + 1, oy, 2, 3); px(ctx, '#a8200a', ox + 1, oy + 1, 2, 1);
        if (curGlints) curGlints.push({ x: ox + 1, y: oy + 1, c: '#ffb040', ph: d * 60 });
        break;
      case 'ice': // lasquinha de gelo
        px(ctx, '#ffffff', ox + 1, oy - 1, 1, 4); px(ctx, '#b0e0ff', ox, oy + 1, 3, 1); px(ctx, '#d8f4ff', ox + 3, oy + 2, 1, 1);
        if (curGlints && alt) curGlints.push({ x: ox + 1, y: oy - 1, c: '#ffffff', ph: d * 60 });
        break;
      case 'star': // estrelinha caída
        px(ctx, '#ffe060', ox + 1, oy - 1, 1, 3); px(ctx, '#ffe060', ox, oy, 3, 1); px(ctx, '#fff8c0', ox + 1, oy);
        if (curGlints) curGlints.push({ x: ox + 1, y: oy, c: '#ffffff', ph: d * 60 });
        break;
      case 'crys': { // cristalzinho
        const c = alt ? ['#8ae8ff', '#4a9ac8'] : ['#ff9ac8', '#b05a8a'];
        px(ctx, sh, ox - 1, oy + 3, 5, 1); px(ctx, c[1], ox, oy, 3, 3); px(ctx, c[0], ox + 1, oy - 2, 1, 4); px(ctx, c[0], ox, oy + 1, 1, 1); px(ctx, '#ffffff', ox + 1, oy - 2);
        if (curGlints) curGlints.push({ x: ox + 1, y: oy - 2, c: '#ffffff', ph: d * 60 });
        break;
      }
    }
  }
  function drawGround(ctx, B, x, y, tx, ty, seed) {
    const g = B.g, C = groundCols(B);
    const img = ctx.createImageData(TS, TS), d = img.data;
    for (let py = 0; py < TS; py++) for (let pxx = 0; pxx < TS; pxx++) {
      const wx = tx * TS + pxx, wy = ty * TS + py;
      const n = vnoise(wx, wy, 44, seed + 40) * 0.72 + vnoise(wx, wy, 11, seed + 41) * 0.28 + BAY4[(py & 3) * 4 + (pxx & 3)];
      const col = n < 0.3 ? C[0] : n < 0.4 ? C[1] : n > 0.68 ? C[3] : C[2];
      const o = (py * TS + pxx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    ctx.putImageData(img, x, y);
    const v = hsh(tx, ty, seed);
    // tufos em "v"
    const n = ((v * 7) | 0) % 3;
    for (let i = 0; i < n; i++) {
      const a = hsh(tx * 3 + i, ty * 7 - i, seed + 9);
      const ox = x + 1 + ((a * 1000) | 0) % 13, oy = y + 2 + ((a * 7000) | 0) % 11;
      px(ctx, g[3], ox, oy); px(ctx, g[3], ox + 2, oy); px(ctx, g[2], ox + 1, oy + 1); px(ctx, g[0], ox, oy + 1); px(ctx, g[0], ox + 2, oy + 1);
    }
    // lâminas soltas
    for (let i = 0; i < 3; i++) {
      const a = hsh(tx * 5 + i, ty * 11 + i, seed + 19); if (a > 0.6) continue;
      const ox = x + ((a * 3000) | 0) % 15, oy = y + 1 + ((a * 9000) | 0) % 13;
      px(ctx, g[2], ox, oy, 1, 2); px(ctx, g[0], ox, oy + 2);
    }
    // pedrinhas
    if (v > 0.86) {
      const c = B.cliff, ox = x + 2 + ((v * 1300) | 0) % 11, oy = y + 3 + ((v * 7100) | 0) % 10;
      px(ctx, 'rgba(30,20,60,0.25)', ox, oy + 2, 3, 1); px(ctx, c[1], ox, oy, 3, 2); px(ctx, c[2], ox, oy, 2, 1); if (v > 0.93) { px(ctx, c[1], ox + 5, oy + 3, 2, 1); px(ctx, c[2], ox + 5, oy + 3); }
    } else if (v < 0.07 && FLOWERY[B.amb]) { // florzinha
      const ox = x + 3 + ((v * 9000) | 0) % 10, oy = y + 3 + ((v * 50000) | 0) % 10, col = B.acc[((v * 1000) | 0) % 2 ? 2 : 0];
      px(ctx, g[0], ox, oy + 1); px(ctx, col, ox - 1, oy); px(ctx, col, ox + 1, oy); px(ctx, col, ox, oy - 1); px(ctx, '#ffe860', ox, oy);
    } else drawDetail(ctx, B, x, y, tx, ty, seed, false);
  }
  function drawPath(ctx, B, x, y, tx, ty, nb, seed) {
    const p = B.p, g = B.g;
    px(ctx, p[2], x, y, TS, TS);
    for (let i = 0; i < 6; i++) { const a = hsh(tx * 5 + i, ty * 3, seed + 3); const ox = x + ((a * 1000) | 0) % 15, oy = y + ((a * 9000) | 0) % 15; px(ctx, i % 2 ? p[1] : p[3], ox, oy, i === 0 ? 2 : 1, 1); if (i === 0) px(ctx, p[0], ox, oy + 1, 2, 1); }
    const st = hsh(tx, ty * 13, seed + 4);
    if (st < 0.35) { const ox = x + 3 + ((st * 3000) | 0) % 9, oy = y + 3 + ((st * 9000) | 0) % 9; px(ctx, p[0], ox, oy + 2, 4, 1); px(ctx, p[3], ox, oy, 4, 2); px(ctx, '#fff6e0', ox, oy, 2, 1); }
    if (st > 0.8) { const ox = x + 2 + ((st * 700) | 0) % 10; px(ctx, p[1], ox, y + 6, 3, 1); px(ctx, p[1], ox + 3, y + 7, 2, 1); }
    // bordas orgânicas contra o chão
    const isP = ch => ch === ',' || ch === '=' || ch === 'D' || ch === '_' || ch === 'i';
    const edges = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
    for (const [, dx, dy] of edges) {
      const ch = nb(dx, dy); if (isP(ch) || ch === '#' || ch === '~' || ch === 'H' || ch === 'W') continue;
      for (let k = 0; k < TS; k++) {
        const d = 1 + ((hsh(tx * 16 + k * (dy ? 1 : 0), ty * 16 + k * (dx ? 1 : 0), seed + 11) * 3) | 0);
        const bl = hsh(tx * 16 + k, ty * 16 + dx * 3 + dy * 7, seed + 12);
        if (dy) { const yy = dy < 0 ? y : y + TS - d; px(ctx, g[1], x + k, yy, 1, d); px(ctx, dy < 0 ? p[1] : p[3], x + k, dy < 0 ? y + d : y + TS - d - 1); if (bl < 0.14) px(ctx, g[2], x + k, dy < 0 ? y + d : y + TS - d - 2, 1, 2); }
        else { const xx = dx < 0 ? x : x + TS - d; px(ctx, g[1], xx, y + k, d, 1); px(ctx, p[1], dx < 0 ? x + d : x + TS - d - 1, y + k); if (bl < 0.14) px(ctx, g[2], dx < 0 ? x + d : x + TS - d - 2, y + k, 2, 1); }
      }
    }
  }
  function drawSecondary(ctx, B, x, y, tx, ty, seed, nb) { // ':' areia/neve/terra alternativa
    const p = B.p, A = Gfx.rgb(p[3]), M = Gfx.rgb(mixc(p[3], p[2], 0.45)), D2 = Gfx.rgb(mixc(p[3], p[2], 0.8));
    const img = ctx.createImageData(TS, TS), d = img.data;
    for (let py = 0; py < TS; py++) for (let pxx = 0; pxx < TS; pxx++) {
      const wx = tx * TS + pxx, wy = ty * TS + py;
      let n = vnoise(wx, wy, 30, seed + 60) * 0.7 + vnoise(wx, wy, 9, seed + 61) * 0.3 + BAY4[(py & 3) * 4 + (pxx & 3)];
      if (B.amb === 'sand') n += Math.sin(wx * 0.18 + wy * 0.5 + vnoise(wx, wy, 20, seed) * 4) * 0.12; // dunas
      const col = n > 0.62 ? D2 : n > 0.45 ? M : A;
      const o = (py * TS + pxx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    ctx.putImageData(img, x, y);
    const a = hsh(tx, ty, seed + 21);
    if (B.amb === 'bubble' && a < 0.18) { const ox = x + 3 + ((a * 900) | 0) % 9, oy = y + 4 + ((a * 5000) | 0) % 8; px(ctx, '#f8b0c0', ox, oy, 3, 2); px(ctx, '#ffffff', ox, oy); px(ctx, '#c87890', ox + 1, oy + 2, 2, 1); }
    else if (B.amb === 'snow' && a < 0.3) { px(ctx, '#ffffff', x + ((a * 900) | 0) % 15, y + ((a * 5000) | 0) % 15); }
    else if (B.amb === 'ember' && a < 0.15) { const ox = x + 3 + ((a * 900) | 0) % 9, oy = y + 5 + ((a * 5000) | 0) % 7; px(ctx, p[0], ox, oy, 4, 1); px(ctx, p[0], ox + 3, oy + 1, 3, 1); px(ctx, '#ff9a2a', ox + 2, oy); }
    else if (a < 0.25) { const ox = x + 2 + ((a * 900) | 0) % 11, oy = y + 3 + ((a * 5000) | 0) % 10; px(ctx, p[1], ox, oy + 1, 2, 1); px(ctx, p[2], ox, oy, 2, 1); }
    else drawDetail(ctx, B, x, y, tx, ty, seed, true);
    // borda orgânica contra o chão comum
    if (!nb) return;
    const isSec = ch => ch === ':' || ch === '#' || ch === '~' || ch === 'H' || ch === 'W' || ch === ',' || ch === 'D' || ch === '=' || ch == null;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      if (isSec(nb(dx, dy))) continue;
      for (let k = 0; k < TS; k++) {
        const dd = ((hsh(tx * 16 + k * (dy ? 1 : 0), ty * 16 + k * (dx ? 1 : 0), seed + 23) * 3) | 0);
        if (dy) { const yy = dy < 0 ? y : y + TS - dd; if (dd) px(ctx, B.g[1], x + k, yy, 1, dd); px(ctx, p[2], x + k, dy < 0 ? y + dd : y + TS - dd - 1); }
        else { const xx = dx < 0 ? x : x + TS - dd; if (dd) px(ctx, B.g[1], xx, y + k, dd, 1); px(ctx, p[2], dx < 0 ? x + dd : x + TS - dd - 1, y + k); }
      }
    }
  }
  function drawCliff(ctx, B, x, y, tx, ty, nb, seed) {
    const c = B.cliff, g = B.g;
    const below = nb(0, 1), above = nb(0, -1);
    if (below !== '#') {
      // face frontal
      px(ctx, c[1], x, y, TS, TS);
      for (let k = 0; k < TS; k += 3) { const a = hsh(tx * 16 + k, ty, seed + 5); px(ctx, c[0], x + k + ((a * 2) | 0), y + 3, 1, TS - 6); px(ctx, c[2], x + k + 1, y + 2 + ((a * 4) | 0), 1, 4); }
      px(ctx, c[3], x, y + TS - 2, TS, 2); // oclusão na base
      if (above !== '#') { px(ctx, g[2], x, y, TS, 3); px(ctx, g[3], x, y, TS, 1); px(ctx, c[2], x, y + 3, TS, 1); }
      else px(ctx, c[2], x, y, TS, 1);
    } else {
      // topo do penhasco (planalto)
      px(ctx, g[1], x, y, TS, TS);
      const a = hsh(tx, ty, seed + 7); if (a < 0.4) px(ctx, g[2], x + 3 + ((a * 30) | 0) % 8, y + 4, 4, 2);
      if (above !== '#') { px(ctx, g[3], x, y, TS, 1); px(ctx, c[3], x, y - 0, TS, 0); }
      if (nb(-1, 0) !== '#') { px(ctx, c[2], x, y, 2, TS); px(ctx, c[3], x, y, 1, TS); }
      if (nb(1, 0) !== '#') { px(ctx, c[1], x + TS - 2, y, 2, TS); px(ctx, c[3], x + TS - 1, y, 1, TS); }
      if (above !== '#') { px(ctx, c[0], x, y, TS, 1); }
    }
  }
  function drawWater(ctx, B, x, y, tx, ty, nb, t) {
    const w = B.water;
    px(ctx, w[1], x, y, TS, TS);
    const deep = nb(0, -1) === '~' && nb(0, 1) === '~' && nb(-1, 0) === '~' && nb(1, 0) === '~';
    if (deep) { for (let yy = 0; yy < TS; yy += 2) for (let xx = (yy / 2) % 2; xx < TS; xx += 4) px(ctx, w[0], x + xx, y + yy + 1); }
    // brilhos deslizando
    for (let i = 0; i < 2; i++) {
      const a = hsh(tx * 2 + i, ty, 77);
      const ox = ((a * 16 + t * 6 + Math.sin(t * 2 + tx + i) * 2) % 20 + 20) % 20 - 3, oy = 3 + i * 7 + ((a * 5) | 0) % 3;
      const len = 3 + ((a * 3) | 0);
      for (let k = 0; k < len; k++) { const xx = ox + k; if (xx >= 0 && xx < TS) px(ctx, k === 0 || k === len - 1 ? w[2] : w[3], x + xx, y + oy); }
    }
    const land = ch => ch !== '~' && ch !== '=' && ch !== undefined && ch !== null;
    const up = nb(0, -1);
    // reflexo escuro e ondulante de árvores, casas e penhascos na margem de cima
    if (up === 'T' || up === 'H' || up === '#' || up === 'W') { const wob = Math.round(Math.sin(t * 1.6 + tx * 0.9) * 1.2); px(ctx, 'rgba(10,20,40,0.28)', x + 1 + wob, y + 3, TS - 2, 4); px(ctx, 'rgba(10,20,40,0.16)', x + 2 - wob, y + 7, TS - 4, 2); }
    const pl = hsh(tx, ty, 91);
    if (B.amb === 'ember') { // lava: bolhas que estouram
      const k = (t * 0.7 + pl * 5) % 1; if (k < 0.3) { const bx = x + 3 + ((pl * 911) | 0) % 9, by = y + 4 + ((pl * 5003) | 0) % 8, r = k < 0.2 ? 1 : 2; px(ctx, w[3], bx - r, by, r * 2 + 1, 1); px(ctx, w[3], bx, by - r, 1, r * 2 + 1); if (k > 0.2) px(ctx, w[1], bx, by, 1, 1); }
    } else if (FLOWERY[B.amb] && !land(up) && pl < 0.13) { // vitória-régia
      const bob = Math.sin(t * 1.3 + tx + ty) > 0 ? 1 : 0, lx = x + 3 + ((pl * 911) | 0) % 6, ly = y + 5 + ((pl * 5003) | 0) % 5 + bob;
      px(ctx, w[0], lx, ly + 3, 7, 1); px(ctx, '#3a8a3a', lx, ly, 7, 3); px(ctx, '#3a8a3a', lx + 1, ly - 1, 5, 5); px(ctx, '#6ac05a', lx + 1, ly - 1, 3, 2); px(ctx, w[1], lx + 4, ly + 1, 3, 1);
      if (pl < 0.045) { px(ctx, '#ff9ac8', lx + 2, ly - 2, 3, 2); px(ctx, '#ffffff', lx + 3, ly - 2); px(ctx, '#ffe060', lx + 3, ly - 1); }
    } else if (B.amb === 'bubble' && pl < 0.1) { // algas balançando no raso
      const sw = Math.sin(t * 1.8 + tx) > 0 ? 1 : 0, ax = x + 4 + ((pl * 911) | 0) % 8;
      px(ctx, '#2a7a5a', ax, y + 9, 1, 6); px(ctx, '#3a9a6a', ax + sw, y + 7, 1, 3); px(ctx, '#2a7a5a', ax + 3, y + 11, 1, 4); px(ctx, '#3a9a6a', ax + 3 - sw, y + 10, 1, 2);
    }
    // margem com espuma
    const f = (Math.floor(t * 4 + tx + ty) % 4);
    if (land(up)) {
      px(ctx, B.cliff[3], x, y, TS, 2); px(ctx, w[3], x, y + 2, TS, 1); for (let k = f; k < TS; k += 4) px(ctx, '#ffffff', x + k, y + 3);
      if (FLOWERY[B.amb] && pl > 0.72 && up !== '=') { const sw = Math.sin(t * 1.5 + tx * 2) > 0.4 ? 1 : 0, rx = x + 2 + ((pl * 977) | 0) % 9; // juncos na margem
        px(ctx, '#2f6b3a', rx, y + 1, 1, 6); px(ctx, '#4a9a3c', rx + 2 + sw, y, 1, 5); px(ctx, '#6a4428', rx + 2 + sw, y - 2, 1, 2); px(ctx, '#4a9a3c', rx + 4, y + 2, 1, 4); }
    }
    if (land(nb(0, 1))) { px(ctx, w[3], x, y + TS - 2, TS, 1); for (let k = (f + 2) % 4; k < TS; k += 4) px(ctx, '#ffffff', x + k, y + TS - 1); }
    if (land(nb(-1, 0))) { px(ctx, w[3], x, y, 1, TS); px(ctx, w[2], x + 1, y, 1, TS); }
    if (land(nb(1, 0))) { px(ctx, w[3], x + TS - 1, y, 1, TS); px(ctx, w[2], x + TS - 2, y, 1, TS); }
  }
  function drawBridge(ctx, B, x, y, nb) {
    const vert = nb(0, -1) === '=' || nb(0, 1) === '=' || (nb(0, -1) !== '~' && nb(0, 1) !== '~' && nb(-1, 0) === '~');
    const wood = ['#5a3418', '#8a5428', '#b0783c', '#d09a58'];
    if (!vert) {
      px(ctx, wood[0], x, y + 1, TS, 14);
      for (let k = 0; k < TS; k += 4) { px(ctx, wood[2], x + k, y + 2, 3, 12); px(ctx, wood[3], x + k, y + 2, 3, 1); px(ctx, wood[1], x + k, y + 12, 3, 2); }
      px(ctx, wood[0], x, y, TS, 1); px(ctx, '#3a2010', x, y + 15, TS, 1);
    } else {
      px(ctx, wood[0], x + 1, y, 14, TS);
      for (let k = 0; k < TS; k += 4) { px(ctx, wood[2], x + 2, y + k, 12, 3); px(ctx, wood[3], x + 2, y + k, 12, 1); }
      px(ctx, '#3a2010', x, y, 1, TS); px(ctx, '#3a2010', x + 15, y, 1, TS);
    }
  }
  function drawRock(ctx, B, x, y) {
    const c = B.cliff;
    px(ctx, 'rgba(30,20,60,0.3)', x + 2, y + 11, 13, 4);
    ctx.fillStyle = c[3]; ctx.fillRect(x + 3, y + 3, 10, 10); ctx.fillRect(x + 2, y + 5, 12, 7); ctx.fillRect(x + 4, y + 2, 8, 12);
    px(ctx, c[1], x + 4, y + 4, 8, 8); px(ctx, c[1], x + 3, y + 6, 10, 5);
    px(ctx, c[2], x + 4, y + 4, 5, 3); px(ctx, c[2], x + 3, y + 6, 2, 2); px(ctx, '#ffffff', x + 5, y + 4, 2, 1);
    px(ctx, c[0], x + 8, y + 10, 5, 2);
  }
  function drawFence(ctx, B, x, y, nb) {
    const w = ['#5a3418', '#8a5428', '#b0783c', '#e0b070'];
    px(ctx, 'rgba(30,20,60,0.25)', x, y + 13, TS, 2);
    px(ctx, w[0], x, y + 5, TS, 2); px(ctx, w[2], x, y + 4, TS, 1); px(ctx, w[0], x, y + 10, TS, 2); px(ctx, w[2], x, y + 9, TS, 1);
    for (const ox of [2, 11]) { px(ctx, w[0], x + ox, y + 2, 4, 12); px(ctx, w[2], x + ox + 1, y + 3, 2, 10); px(ctx, w[3], x + ox + 1, y + 3, 1, 1); }
  }
  function drawThorn(ctx, B, x, y, tx, ty) {
    const P = ['#3a1a4a', '#6a2a7a', '#9a4aaa', '#c87ad0'];
    px(ctx, 'rgba(30,20,60,0.3)', x + 1, y + 12, 14, 3);
    for (let i = 0; i < 7; i++) { const a = hsh(tx * 7 + i, ty, 3); const cx = x + 3 + ((a * 100) | 0) % 10, cy = y + 3 + ((a * 900) | 0) % 9; px(ctx, P[0], cx - 2, cy - 2, 5, 5); px(ctx, P[1], cx - 1, cy - 2, 4, 4); px(ctx, P[2], cx - 1, cy - 1, 2, 2); }
    for (let i = 0; i < 6; i++) { const a = hsh(tx + i * 3, ty * 5, 8); px(ctx, P[3], x + ((a * 100) | 0) % 15, y + ((a * 700) | 0) % 13); }
  }
  function drawBush(ctx, B, x, y) {
    const g = B.g;
    px(ctx, 'rgba(30,20,60,0.3)', x + 1, y + 11, 14, 4);
    ctx.fillStyle = g[0]; ctx.fillRect(x + 1, y + 4, 14, 10); ctx.fillRect(x + 3, y + 2, 10, 13);
    px(ctx, g[1], x + 2, y + 4, 12, 8); px(ctx, g[1], x + 4, y + 3, 8, 10);
    px(ctx, g[2], x + 3, y + 4, 6, 4); px(ctx, g[3], x + 4, y + 4, 2, 1); px(ctx, g[2], x + 9, y + 7, 3, 2);
  }
  function drawGap(ctx, B, x, y, nb) { // buraco
    px(ctx, '#141018', x, y, TS, TS);
    if (nb(0, -1) !== 'g') { px(ctx, B.cliff[1], x, y, TS, 4); px(ctx, B.cliff[0], x, y + 4, TS, 2); }
  }
  function drawIceFloor(ctx, B, x, y, tx, ty) {
    px(ctx, '#a8dcf4', x, y, TS, TS); px(ctx, '#d8f4ff', x + 2, y + 2, 5, 1); px(ctx, '#d8f4ff', x + 9, y + 9, 4, 1); px(ctx, '#ffffff', x + 3, y + 2, 1, 1);
    px(ctx, '#88c0e0', x, y + 15, TS, 1);
  }
  function drawFlowers(ctx, B, x, y, tx, ty, t) {
    for (let i = 0; i < 3; i++) {
      const a = hsh(tx * 4 + i, ty * 2, 13); const fx = x + 2 + ((a * 100) | 0) % 11, fy = y + 3 + ((a * 900) | 0) % 9;
      const sway = Math.sin(t * 2 + tx + i) > 0.3 ? 1 : 0; const col = B.acc[((a * 10) | 0) % 2];
      px(ctx, B.g[0], fx, fy + 2, 1, 2); px(ctx, col, fx - 1 + sway, fy, 3, 1); px(ctx, col, fx + sway, fy - 1, 1, 3); px(ctx, '#ffe860', fx + sway, fy, 1, 1);
    }
  }
  function drawTallGrass(ctx, B, x, y, tx, ty, t) {
    const g = B.g;
    for (let i = 0; i < 4; i++) {
      const cx = x + i * 4, sway = Math.sin(t * 2.2 + tx * 0.8 + ty * 0.5 + i * 1.3) > 0.45 ? 1 : 0;
      const h = 10 + ((hsh(tx * 4 + i, ty, 4) * 4) | 0);
      const top = y + 16 - h;
      // folha em "v" larga: base escura, meio, brilho na ponta
      px(ctx, g[0], cx, top + 4, 4, h - 4);
      px(ctx, g[1], cx + sway, top + 2, 2, h - 5);
      px(ctx, g[2], cx + 2 + sway, top + 1, 1, h - 6);
      px(ctx, g[3], cx + 2 + sway, top, 1, 2);
      px(ctx, g[2], cx + sway, top + 1, 1, 2);
      px(ctx, g[0], cx + 3, top + 6, 1, h - 7);
    }
  }

  // ---- Objetos altos (copas na camada de cima) ----
  // 8 variantes por bioma: formato, tom, tamanho, altura e enfeites (frutas, flores, cogumelos, neve).
  function foliage(B, k) {
    const tgt = k > 0 ? '#e8e070' : '#103848', a = Math.abs(k) * 0.16;
    const g = B.g.map(c => a ? mixc(c, tgt, a) : c);
    return [g[3], g[2], g[1], g[0], mixc(g[0], '#0a1410', 0.55)];
  }
  // textura de folhas: pequenos "arcos" claros sobre escuros dentro da copa
  function leafTexture(c, ramp, ymax, seed) {
    const x = c.getContext('2d'), img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    const R = ramp.map(Gfx.rgb);
    const idx = o => { for (let i = 0; i < 4; i++) if (d[o] === R[i][0] && d[o + 1] === R[i][1] && d[o + 2] === R[i][2]) return i; return -1; };
    const set = (o, i) => { d[o] = R[i][0]; d[o + 1] = R[i][1]; d[o + 2] = R[i][2]; };
    for (let yy = 2; yy < Math.min(ymax, c.height - 2); yy++) for (let xx = 1; xx < c.width - 2; xx++) {
      const o = (yy * c.width + xx) * 4; if (!d[o + 3]) continue;
      const i = idx(o); if (i < 0) continue;
      const hsv = hash(xx, yy, seed);
      if (hsv < 0.09 && i > 0) { // folha clara com sombra embaixo
        const ob = o + c.width * 4, ib = idx(ob);
        set(o, i - 1); if (ib >= 0 && ib < 3) set(ob, Math.min(3, ib + 1));
        const or = o + 4; if (idx(or) === i) set(or, i - 1);
      } else if (hsv > 0.95 && i < 3) set(o, i + 1);
    }
    x.putImageData(img, 0, 0);
  }
  function treeCanvas(kind, B, v) {
    const vi = Math.min(7, (v * 8) | 0);
    const key = kind + B.g.join() + vi;
    if (treeCache[key]) return treeCache[key];
    let S = [], w = 32, h = 44;
    const R = Gfx.ramp;
    const rnd = k => hash(vi * 13 + k, kind.length * 7 + 3, 91);
    const shift = [0, 0.6, -0.6, 0, 1, -1, 0.3, -0.4][vi];
    const gr = foliage(B, shift);
    const trunk = R(25 + (vi % 3) * 4, 38, 30 + (vi % 2) * 4);
    let texY = 0;
    if (kind === 'round' || kind === 'big') {
      const big = kind === 'big';
      const T = big ? [
        [[16, 14, 13, 11], [8, 20, 8, 7], [24, 20, 8, 7], [16, 24, 11, 6], [11, 10, 6, 6], [21, 9, 7, 6]],
        [[16, 13, 12, 12], [7, 19, 7, 7], [25, 18, 7, 7], [16, 24, 12, 6], [16, 5, 7, 5]],
        [[16, 15, 14, 10], [6, 21, 7, 6], [26, 21, 7, 6], [10, 9, 7, 6], [22, 10, 8, 6], [16, 25, 10, 5]],
      ] : [
        [[16, 15, 12, 10], [9, 21, 7, 6], [23, 21, 7, 6], [16, 24, 10, 5]],
        [[16, 12, 10, 11], [10, 19, 6, 6], [22, 18, 6, 6], [16, 23, 9, 5], [16, 5, 6, 4]],
        [[16, 16, 13, 9], [7, 19, 7, 6], [25, 19, 7, 6], [12, 10, 7, 6], [21, 11, 7, 6], [16, 24, 11, 5]],
      ];
      const tpl = T[vi % 3];
      const sc = 0.86 + rnd(1) * 0.22, dy = Math.round(rnd(2) * 4) - 1, jx = Math.round((rnd(3) - 0.5) * 2);
      const tw = big ? 7 : 6;
      S.push({ t: 'r', x: 16 - tw / 2, y: 24, w: tw, h: 18, ramp: trunk, z: 1 });
      if (big) { S.push({ t: 'p', pts: [[10, 42], [13, 36], [15, 42]], ramp: trunk, z: 1.1 }); S.push({ t: 'p', pts: [[22, 42], [19, 36], [17, 42]], ramp: trunk, z: 1.1 }); }
      const blobs = tpl.map(b => [16 + (b[0] - 16) * sc + jx, Math.max(b[3] * sc + 0.5, 26 - (26 - b[1]) * sc + dy), b[2] * sc, b[3] * sc]);
      blobs.forEach((b, i) => S.push({ t: 'e', x: b[0], y: b[1], rx: b[2], ry: b[3], ramp: gr, z: 2 + (i === 0 ? 1 : 0) }));
      const c0 = blobs[0];
      if (!big && vi === 3) { // maçãs
        const ap = R(355, 75, 52);
        for (let k = 0; k < 4; k++) S.push({ t: 'e', x: c0[0] + (rnd(10 + k) - 0.5) * c0[2] * 1.4, y: c0[1] + (rnd(20 + k) - 0.2) * c0[3] * 0.9, rx: 1.4, ry: 1.4, ramp: ap, z: 6 });
      } else if (!big && vi === 7) { // florzinhas
        for (let k = 0; k < 7; k++) S.push({ t: 'r', x: Math.round(c0[0] + (rnd(30 + k) - 0.5) * c0[2] * 1.6), y: Math.round(c0[1] + (rnd(40 + k) - 0.5) * c0[3] * 1.4), w: 1, h: 1, solid: k % 2 ? '#ffffff' : B.acc[1], z: 6, noOutline: true });
      } else if (big && vi === 1) { // frutinhas brilhantes
        for (let k = 0; k < 4; k++) S.push({ t: 'e', x: c0[0] + (rnd(10 + k) - 0.5) * c0[2] * 1.4, y: c0[1] + (rnd(20 + k) - 0.3) * c0[3], rx: 1.2, ry: 1.2, solid: B.acc[0], z: 6 });
      }
      if (big && vi % 3 === 2) { // cogumelo no pé
        S.push({ t: 'r', x: 22, y: 39, w: 2, h: 3, ramp: R(40, 30, 85), z: 3 });
        S.push({ t: 'e', x: 23, y: 38.5, rx: 3, ry: 2, ramp: R(355, 65, 52), z: 3.1 });
        S.push({ t: 'r', x: 22, y: 37, w: 1, h: 1, solid: '#ffffff', z: 3.2, noOutline: true });
      }
      texY = 31;
    } else if (kind === 'pine') {
      const pg = R(165 + shift * 12, 28 + (vi % 3) * 4, 28 + shift * 4);
      const wd = 2.4 + rnd(1) * 1.4, top = Math.round(rnd(2) * 4);
      S.push({ t: 'r', x: 14, y: 33, w: 4, h: 9, ramp: trunk, z: 1 });
      const tiers = vi % 2 ? 4 : 3, span = (36 - top) / tiers;
      for (let i = 0; i < tiers; i++) {
        const t0 = top + i * span * 0.85, bot = t0 + span + 8;
        S.push({ t: 'p', pts: [[16, t0], [16 + 6 + i * wd, bot], [16 - 6 - i * wd, bot]], ramp: pg, z: 2 + i });
        if (B.amb === 'snow' && (i === 0 || rnd(5 + i) > 0.45)) S.push({ t: 'p', pts: [[16, t0 + 0.5], [16 + 3 + i * wd * 0.5, t0 + span * 0.5 + 1], [16 - 3 - i * wd * 0.5, t0 + span * 0.5 + 1]], solid: '#f4f8ff', z: 2.5 + i, noOutline: true });
      }
      texY = 30;
    } else if (kind === 'palm') {
      const lean = vi % 2 ? 1 : -1, tx = 16 + lean * (2 + rnd(1) * 3), ty = 12 + Math.round(rnd(2) * 4);
      S.push({ t: 'l', x1: 16, y1: 42, x2: tx, y2: ty + 2, w: 4, ramp: R(30, 45, 45), z: 1 });
      for (let k = 0; k < 4; k++) { const yy = ty + 6 + k * 7; if (yy < 41) S.push({ t: 'r', x: Math.round(16 + (tx - 16) * (1 - (yy - ty) / 30)) - 2, y: yy, w: 4, h: 1, solid: '#6a4428', z: 1.5, noOutline: true }); }
      const lf = R(110 + shift * 10, 55, 42), n = 5 + (vi % 2);
      for (let i = 0; i < n; i++) { const ang = -Math.PI + (i + 0.5) * Math.PI / n + (rnd(10 + i) - 0.5) * 0.4; S.push({ t: 'e', x: tx + Math.cos(ang) * 7, y: ty + Math.sin(ang) * 3 + 2, rx: 8, ry: 2.6, rot: ang + Math.PI / 2 * 0 + (Math.cos(ang) > 0 ? 0.35 : -0.35), ramp: lf, z: 3 + (i % 2) * 0.1 }); }
      if (vi % 3 !== 1) for (let k = 0; k < 2 + (vi % 2); k++) S.push({ t: 'e', x: tx - 2 + k * 2.5, y: ty + 4, rx: 1.7, ry: 1.7, ramp: R(30, 50, 35), z: 4 });
    } else if (kind === 'cactus') {
      const cg = R(120 + shift * 10, 40, 40 + shift * 3);
      const type = vi % 4;
      if (type === 3) { // cacto barril baixinho
        S.push({ t: 'e', x: 16, y: 35, rx: 7, ry: 7, ramp: cg, z: 2 });
        S.push({ t: 'e', x: 16, y: 28.5, rx: 2.2, ry: 1.6, solid: vi > 4 ? '#ffd84a' : '#ff8ab0', z: 5 });
      } else {
        const ht = 14 + Math.round(rnd(1) * 6);
        S.push({ t: 'r', x: 12, y: ht, w: 8, h: 42 - ht, r: 4, ramp: cg, z: 2 });
        if (type !== 2) { S.push({ t: 'r', x: 5, y: ht + 6, w: 6, h: 12, r: 3, ramp: cg, z: 1 }); S.push({ t: 'r', x: 9, y: ht + 14, w: 6, h: 4, ramp: cg, z: 1 }); }
        if (type !== 1) { S.push({ t: 'r', x: 21, y: ht + 2, w: 6, h: 12, r: 3, ramp: cg, z: 1 }); S.push({ t: 'r', x: 17, y: ht + 10, w: 6, h: 4, ramp: cg, z: 1 }); }
        for (let k = 0; k < 4; k++) S.push({ t: 'r', x: 14 + (k % 2) * 3, y: ht + 5 + k * 5, w: 1, h: 1, solid: '#f0f0d0', z: 3, noOutline: true });
        if (v > 0.5) S.push({ t: 'e', x: 16, y: ht, rx: 3, ry: 2, solid: vi % 2 ? '#ffd84a' : '#ff8ab0', z: 5 });
      }
    } else if (kind === 'cloud') {
      const cr = R(250 + shift * 20, 40, 90), sc = 0.8 + rnd(1) * 0.3;
      [[16, 26, 12, 9], [8, 30, 7, 6], [24, 30, 7, 6], [16, 20, 7, 6], [10 + vi, 23, 5, 4]].forEach(b => S.push({ t: 'e', x: 16 + (b[0] - 16) * sc, y: 34 - (34 - b[1]) * sc, rx: b[2] * sc, ry: b[3] * sc, ramp: cr, z: 2 }));
    } else if (kind === 'crystal') {
      const hues = B === BIOMES.vulcao ? [15, 30, 0, 45] : [190, 300, 160, 260];
      const cc = R(hues[vi % 4], 75, 62), c2 = R(hues[(vi + 1) % 4], 60, 65);
      const t0 = 6 + Math.round(rnd(1) * 8);
      S.push({ t: 'p', pts: [[16, t0], [22, t0 + 14], [16, 42], [10, t0 + 14]], ramp: cc, z: 2 });
      if (vi % 3 !== 2) S.push({ t: 'p', pts: [[8, 22], [12, 30], [8, 42], [4, 30]], ramp: c2, z: 1 });
      S.push({ t: 'p', pts: [[25, 18 + (vi % 3) * 3], [29, 30], [25, 42], [21, 30]], ramp: cc, z: 1 });
      S.push({ t: 'l', x1: 14.5, y1: t0 + 5, x2: 13, y2: t0 + 16, w: 1.2, solid: '#ffffff', z: 3, noOutline: true, noInner: true });
    }
    const c = Gfx.renderFigure(S, w, h, { outline: '#141820', innerLines: false });
    if (texY) leafTexture(c, gr, texY, vi + 7);
    treeCache[key] = c; return c;
  }
  const treeCache = {};

  // ---- Casas (blocos contíguos de 'H') ----
  function drawHouse(base, over, rect, B, seed, roofHue) {
    const { x, y, w, h } = rect; // em tiles
    const X = x * TS, Y = y * TS, W = w * TS, Hh = h * TS;
    const R = Gfx.ramp;
    const roof = R(roofHue, 55, 50), wall = B === BIOMES.deserto ? R(35, 45, 72) : B === BIOMES.picos ? R(210, 25, 85) : R(40, 35, 82), wood = R(25, 45, 35);
    const wallH = Math.max(TS + 4, Math.round(Hh * 0.45));
    const ctx = base.getContext('2d');
    // parede
    ctx.fillStyle = 'rgba(30,20,60,0.35)'; ctx.fillRect(X + 2, Y + Hh - 2, W, 4);
    px(ctx, wall[4], X, Y + Hh - wallH, W, wallH); px(ctx, wall[2], X + 1, Y + Hh - wallH, W - 2, wallH - 1); px(ctx, wall[1], X + 1, Y + Hh - wallH, W - 2, 2);
    for (let k = 0; k < W; k += 8) px(ctx, wall[3], X + k, Y + Hh - wallH + 3, 1, wallH - 4);
    px(ctx, wood[2], X, Y + Hh - 3, W, 3); px(ctx, wood[4], X, Y + Hh - 1, W, 1);
    // janelas
    for (let tx = 0; tx < w; tx++) {
      if (tx === Math.floor(w / 2)) continue;
      const wx = X + tx * TS + 4, wy = Y + Hh - wallH + 5;
      px(ctx, wood[4], wx - 1, wy - 1, 10, 9); px(ctx, '#6ac0f0', wx, wy, 8, 7); px(ctx, '#b0e8ff', wx, wy, 3, 3); px(ctx, wood[2], wx + 3, wy, 1, 7); px(ctx, wood[2], wx, wy + 3, 8, 1);
      px(ctx, '#e86a8a', wx, wy + 8, 8, 2); px(ctx, '#78c24a', wx + 1, wy + 8, 1, 1); px(ctx, '#78c24a', wx + 5, wy + 8, 1, 1);
    }
    // telhado (desenhado na camada de cima e na base)
    const roofH = Hh - wallH + 6;
    const draw = c => {
      const g = c.getContext('2d');
      g.fillStyle = roof[4]; g.fillRect(X - 3, Y + 1, W + 6, roofH);
      for (let r = 0; r < roofH - 2; r++) {
        const inset = Math.max(0, Math.round((1 - r / (roofH * 0.35)) * 4));
        g.fillStyle = r % 4 === 3 ? roof[3] : (r < roofH * 0.4 ? roof[1] : roof[2]);
        g.fillRect(X - 2 + inset, Y + 2 + r, W + 4 - inset * 2, 1);
      }
      for (let k = 0; k < W + 4; k += 6) for (let r = 4; r < roofH - 3; r += 4) g.fillStyle = roof[3], g.fillRect(X - 2 + k + ((r / 4) % 2) * 3, Y + 2 + r, 1, 3);
      g.fillStyle = roof[0]; g.fillRect(X, Y + 2, W, 1);
      g.fillStyle = roof[4]; g.fillRect(X - 3, Y + roofH, W + 6, 1);
      // chaminé
      g.fillStyle = '#7a4a3a'; g.fillRect(X + W - 14, Y - 6, 7, 10); g.fillStyle = '#a8644a'; g.fillRect(X + W - 13, Y - 6, 5, 2);
    };
    draw(base); draw(over);
  }

  // ---- Kit de masmorra ----
  // Enfeites automáticos para masmorras e cavernas (teias, ossinhos, cristais, tochas, poças, rachaduras, musgo,
  // runas, variação de piso e sombras de profundidade). Tudo determinístico (hash da posição) e assado no bake;
  // só as chamas das tochas são desenhadas por quadro (drawLive). O plano é calculado uma vez por tela, a partir
  // do primeiro bake (com as letras das entidades ainda no mapa), e reaproveitado nos rebakes.
  const DUNGEON_RE = /^(masmorra_|grutas|caverna)/;
  const MOSS_GREEN = ['#2f6a3a', '#4f9a48', '#86c45a'];
  const KIT = {
    default: { moss: MOSS_GREEN, puddle: 2, web: 3, bones: 2, crys: 2, rune: 0.5, torch: 3, crack: 0.06 },
    masmorra_vale: { moss: MOSS_GREEN, puddle: 2, web: 3, bones: 2, crys: 1, rune: 0.5, torch: 3, crack: 0.06 },
    masmorra_floresta: { moss: ['#2a6a3a', '#4a9a50', '#9ad060'], puddle: 2, web: 3, bones: 1, crys: 1, rune: 0.5, torch: 3, crack: 0.05 },
    masmorra_pantano: { moss: ['#3a5a2a', '#5a8a3a', '#a0c860'], puddle: 3, web: 3, bones: 2, crys: 1, rune: 0.45, torch: 2, crack: 0.05 },
    masmorra_costa: { moss: ['#2a7a72', '#3ab0a0', '#8aeed0'], puddle: 3, web: 2, bones: 2, crys: 2, rune: 0.5, torch: 3, crack: 0.06 },
    masmorra_deserto: { moss: null, puddle: 0, web: 3, bones: 3, crys: 1, rune: 0.6, torch: 3, crack: 0.09 },
    masmorra_vulcao: { moss: null, puddle: 0, web: 1, bones: 1, crys: 1, rune: 0.5, torch: 2, crack: 0.1, glow: true },
    grutas: { moss: ['#3a5a8a', '#4a8ac0', '#9af0ff'], puddle: 2, web: 3, bones: 1, crys: 3, rune: 0.55, torch: 2, crack: 0.06 },
    caverna: { moss: ['#3a5a8a', '#4a8ac0', '#9af0ff'], puddle: 2, web: 3, bones: 1, crys: 3, rune: 0.55, torch: 2, crack: 0.06 },
  };
  const TONE_FLOOR = new Set('.,:CSFBbILKRMZ*_$^u'.split(''));
  const kitPlans = {};
  let toneScratch = null, toneImg = null;
  const rgba = (c, a) => { const v = Gfx.rgb(c); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };
  function line(ctx, c, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy;
    for (let n = 0; n < 40; n++) { px(ctx, c, x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = e * 2; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
  }
  // o detalhe miúdo de drawDetail cairia nesta casa? (para não encavalar)
  function detHit(tx, ty, seed, det) { return !!det && hsh(tx * 3 + 1, ty * 5 + 2, seed + 31) <= 0.1; }

  function buildKit(screen, seed) {
    const map = screen.map, cfg = KIT[screen.biome] || KIT.default, N = COLS * ROWS;
    const ch = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? '#' : map[y][x];
    const own = new Uint8Array(N), near = new Uint8Array(N), taken = new Uint8Array(N);
    const ring = (arr, x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < COLS && b < ROWS) arr[b * COLS + a] = 1; } };
    const det = DET_BY_NAME[screen.biome];
    // tiles com função ou ocupados
    for (const k in (screen.at || {})) { const [a, b] = k.split(',').map(Number); ring(own, a, b, 0); ring(near, a, b, 1); }
    (screen.warps || []).forEach(w => { ring(own, w.x, w.y, 1); ring(near, w.x, w.y, 2); });
    (screen.npcs || []).forEach(n => { ring(own, n.x, n.y, 0); ring(near, n.x, n.y, 1); });
    (screen.enemies || []).forEach(e => { ring(own, e.x, e.y, 0); ring(near, e.x, e.y, 1); });
    (screen.deco || []).forEach(d => { ring(own, d.x, d.y, 0); ring(near, d.x, d.y, 1); });
    (screen.triggers || []).forEach(t => { for (let yy = t.y - 1; yy <= t.y + (t.h || 1); yy++) for (let xx = t.x - 1; xx <= t.x + (t.w || 1); xx++) { if (xx >= 0 && yy >= 0 && xx < COLS && yy < ROWS) { near[yy * COLS + xx] = 1; if (xx >= t.x && yy >= t.y && xx < t.x + (t.w || 1) && yy < t.y + (t.h || 1)) own[yy * COLS + xx] = 1; } } });
    (screen._busy || []).forEach(o => { ring(own, o.x, o.y, 0); ring(near, o.x, o.y, 1); });
    let hasR = false, hasPuz = false;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = ch(x, y);
      if (c !== '.') own[y * COLS + x] = 1;
      if (!'#.,:~'.includes(c)) ring(near, x, y, 1);
      if (c === 'R') hasR = true; if ('*MZ'.includes(c)) hasPuz = true;
      // saídas nas bordas do mapa
      if ((x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) && !SOLID.has(c) && c !== '#') { ring(own, x, y, 1); ring(near, x, y, 2); }
    }
    const idx = []; for (let i = 0; i < N; i++) idx.push(i);
    const order = idx.map(i => [hsh(i % COLS, (i / COLS) | 0, seed + 300), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[1]);
    const items = [];
    const tx = i => i % COLS, ty = i => (i / COLS) | 0;
    const freeSmall = i => !own[i] && !taken[i];
    const freeBig = i => !own[i] && !near[i] && !taken[i] && !detHit(tx(i), ty(i), seed, det) && tx(i) > 1 && ty(i) > 1 && tx(i) < COLS - 2 && ty(i) < ROWS - 2;
    const take = (i, r = 1) => ring(taken, tx(i), ty(i), r);
    const put = (k, i, extra) => { items.push(Object.assign({ k, tx: tx(i), ty: ty(i), v: hsh(tx(i), ty(i), seed + 17) }, extra)); };
    const wallN = i => ch(tx(i), ty(i) - 1) === '#', wallW = i => ch(tx(i) - 1, ty(i)) === '#', wallE = i => ch(tx(i) + 1, ty(i)) === '#';
    // tochas na parede (só onde há parede frontal, longe de portas, sem puzzle de tocha e fora de salas escuras)
    const torches = [];
    if (!screen.dark && !hasR) for (const i of order) {
      if (torches.length >= cfg.torch) break;
      const x = tx(i), y = ty(i); if (y < 1 || y > ROWS - 3 || x < 2 || x > COLS - 3) continue;
      if (ch(x, y) !== '#' || ch(x, y - 1) !== '#' || ch(x - 1, y) !== '#' || ch(x + 1, y) !== '#' || ch(x, y + 1) !== '.') continue;
      let ok = true;
      for (let dy = 0; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (y + dy) * COLS + x + dx; if (j < 0 || j >= N) continue; if (dy > 0 && own[j] && ch(x + dx, y + dy) !== '.') ok = false; if (dy > 0 && Math.abs(dx) <= 1 && near[j]) ok = false; if ('^DK'.includes(ch(x + dx, y + dy))) ok = false; }
      if (!ok || torches.some(t => Math.hypot(t.x - x, t.y - y) < 6)) continue;
      torches.push({ x, y }); put('torch', i, { ph: hsh(x, y, seed + 5) * 6.28 });
    }
    // teias nos cantos (dois muros se encontrando)
    let webs = 0;
    for (const i of order) {
      if (webs >= cfg.web) break;
      if (!freeSmall(i) || !wallN(i) || (!wallW(i) && !wallE(i)) || hsh(tx(i), ty(i), seed + 12) > 0.85) continue;
      put('web', i, { side: wallW(i) ? -1 : 1 }); take(i, 2); webs++;
    }
    // runa no chão: no máximo uma, em espaço aberto
    if (hsh(seed, 3, 91) < cfg.rune) for (const i of order) {
      if (!freeBig(i)) continue; let open = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ch(tx(i) + dx, ty(i) + dy) !== '.') open = false;
      if (!open) continue; put('rune', i, { col: (hsh(tx(i), ty(i), seed + 8) * 3) | 0 }); take(i, 2); break;
    }
    // cristais junto à parede
    let n = hasPuz ? 0 : cfg.crys;
    for (const i of order) { if (n <= 0) break; if (!freeBig(i) || !(wallN(i) || wallW(i) || wallE(i)) || hsh(tx(i), ty(i), seed + 13) > 0.5) continue; put('crys', i); take(i, 2); n--; }
    // ossinhos
    n = cfg.bones;
    for (const i of order) { if (n <= 0) break; if (!freeBig(i) || hsh(tx(i), ty(i), seed + 14) > 0.4) continue; put('bone', i); take(i, 2); n--; }
    // poças
    n = cfg.puddle;
    for (const i of order) { if (n <= 0) break; if (!freeBig(i) || hsh(tx(i), ty(i), seed + 15) > 0.4) continue; put('puddle', i); take(i, 2); n--; }
    // musgo no pé das paredes frontais e em manchas no chão
    if (cfg.moss) {
      let m = 0;
      for (const i of order) {
        if (m >= 4) break; const x = tx(i), y = ty(i);
        if (ch(x, y) === '#' && ch(x, y + 1) === '.' && ch(x, y - 1) === '#' && !'^DK'.includes(ch(x - 1, y)) && !'^DK'.includes(ch(x + 1, y)) && !own[(y + 1) * COLS + x] && hsh(x, y, seed + 16) < 0.5) { put('mossw', i); m++; }
      }
      m = 0;
      for (const i of order) { if (m >= 3) break; if (!freeBig(i) || !wallN(i) || hsh(tx(i), ty(i), seed + 18) > 0.5) continue; put('mossf', i); take(i, 1); m++; }
    }
    // rachaduras (pequenas, só no próprio chão livre)
    for (const i of order) { if (!freeSmall(i) || hsh(tx(i), ty(i), seed + 19) > cfg.crack) continue; put('crack', i); take(i, 1); }
    return { items, map: map.slice(), cfg };
  }

  function toneTile(ctx, B, x, y, tx, ty, seed) {
    if (!toneScratch) { toneScratch = Gfx.makeCanvas(TS, TS); toneImg = toneScratch.getContext('2d').createImageData(TS, TS); }
    const d = toneImg.data, hi = Gfx.rgb(B.g[3]);
    for (let py = 0; py < TS; py++) for (let pxx = 0; pxx < TS; pxx++) {
      const wx = tx * TS + pxx, wy = ty * TS + py;
      const n = vnoise(wx, wy, 56, seed + 90) * 0.68 + vnoise(wx, wy, 13, seed + 91) * 0.32 + BAY4[(py & 3) * 4 + (pxx & 3)];
      const o = (py * TS + pxx) * 4;
      if (n < 0.34) { d[o] = 18; d[o + 1] = 10; d[o + 2] = 40; d[o + 3] = n < 0.26 ? 34 : 20; }
      else if (n > 0.68) { d[o] = hi[0]; d[o + 1] = hi[1]; d[o + 2] = hi[2]; d[o + 3] = n > 0.76 ? 38 : 24; }
      else d[o + 3] = 0;
    }
    toneScratch.getContext('2d').putImageData(toneImg, 0, 0);
    ctx.drawImage(toneScratch, x, y);
    // lajotas: emenda rara, discreta
    const v = hsh(tx, ty, seed + 95);
    if (v < 0.2) {
      const sy = 4 + ((v * 200) | 0) % 8, sx = ((v * 900) | 0) % 5, len = 7 + ((v * 70) | 0) % 5;
      px(ctx, 'rgba(18,10,40,0.2)', x + sx, y + sy, len, 1); px(ctx, 'rgba(255,255,255,0.08)', x + sx, y + sy + 1, len, 1);
      if (v < 0.09) { px(ctx, 'rgba(18,10,40,0.2)', x + sx + len - 1, y + sy, 1, 4); px(ctx, 'rgba(255,255,255,0.08)', x + sx + len, y + sy, 1, 4); }
    }
  }
  function shadeTile(ctx, x, y, up, lf, rt, ul, ur) {
    const S = 'rgba(20,10,50,';
    if (up) { px(ctx, S + '0.32)', x, y, TS, 1); px(ctx, S + '0.22)', x, y + 1, TS, 1); px(ctx, S + '0.14)', x, y + 2, TS, 1); px(ctx, S + '0.07)', x, y + 3, TS, 1); }
    if (lf) { px(ctx, S + '0.22)', x, y, 1, TS); px(ctx, S + '0.12)', x + 1, y, 1, TS); px(ctx, S + '0.06)', x + 2, y, 1, TS); }
    if (rt) { px(ctx, S + '0.16)', x + TS - 1, y, 1, TS); px(ctx, S + '0.08)', x + TS - 2, y, 1, TS); }
    if (up && lf) px(ctx, S + '0.2)', x, y, 3, 3);
    if (up && rt) px(ctx, S + '0.16)', x + TS - 3, y, 3, 3);
    if (!up && !lf && ul) px(ctx, S + '0.14)', x, y, 3, 3);
    if (!up && !rt && ur) px(ctx, S + '0.1)', x + TS - 3, y, 3, 3);
  }

  function drawWeb(ctx, x, y, side, glints) {
    const sx = side < 0 ? 1 : -1, cx = side < 0 ? x : x + TS - 1, R = 9, A = [0, 0.42, 0.78, 1.14, 1.5708];
    const P = (a, r) => [Math.round(Math.cos(a) * r) * sx, Math.round(Math.sin(a) * r)];
    const rc = 'rgba(244,240,255,0.78)', ac = 'rgba(244,240,255,0.5)';
    for (const r of [3, 5, 7]) for (let k = 0; k < A.length - 1; k++) { const p = P(A[k], r), q = P(A[k + 1], r * (k % 2 ? 0.92 : 0.97)); line(ctx, ac, cx + p[0], y + p[1], cx + q[0], y + q[1]); }
    for (const a of A) { const p = P(a, R); line(ctx, rc, cx, y, cx + p[0], y + p[1]); }
    if (glints) glints.push({ x: cx + sx * 4, y: y + 4, c: '#ffffff', ph: 1 + side });
  }
  function drawBone(ctx, x, y, v) {
    const sh = 'rgba(30,20,60,0.28)', o = '#f6eedc', s = '#cbbd9a', h = '#ffffff';
    const ox = x + 3 + ((v * 90) | 0) % 4, oy = y + 4 + ((v * 70) | 0) % 5, kind = ((v * 1000) | 0) % 3;
    const horiz = (X, Y, w) => { // osso deitado: duas bolinhas em cada ponta
      px(ctx, sh, X + 1, Y + 5, w, 1);
      px(ctx, o, X, Y, 2, 2); px(ctx, o, X, Y + 3, 2, 2); px(ctx, o, X + w - 1, Y, 2, 2); px(ctx, o, X + w - 1, Y + 3, 2, 2);
      px(ctx, o, X + 1, Y + 1, w, 3); px(ctx, s, X + 1, Y + 3, w, 1); px(ctx, s, X, Y + 4, 2, 1); px(ctx, s, X + w - 1, Y + 4, 2, 1); px(ctx, h, X + 2, Y + 1, w - 2, 1);
    };
    const vert = (X, Y, hh) => { // osso em pé
      px(ctx, sh, X, Y + hh + 1, 5, 1);
      px(ctx, o, X, Y, 2, 2); px(ctx, o, X + 3, Y, 2, 2); px(ctx, o, X, Y + hh - 1, 2, 2); px(ctx, o, X + 3, Y + hh - 1, 2, 2);
      px(ctx, o, X + 1, Y + 1, 3, hh); px(ctx, s, X + 3, Y + 1, 1, hh); px(ctx, s, X + 4, Y + 1, 1, 1); px(ctx, s, X + 4, Y + hh - 1, 1, 2); px(ctx, h, X + 1, Y + 2, 1, hh - 3);
    };
    if (kind === 0) horiz(ox, oy + 2, 7);
    else if (kind === 1) vert(ox + 1, oy, 7);
    else { horiz(ox - 1, oy, 6); horiz(ox + 2, oy + 5, 5); }
  }
  function drawCrystals(ctx, B, x, y, v, glints) {
    const pick = c => B.acc[c % 3], by = y + 12 + ((v * 30) | 0) % 2, bx = x + 4 + ((v * 50) | 0) % 4, c0 = pick(((v * 100) | 0) % 3);
    px(ctx, 'rgba(30,20,60,0.3)', bx - 1, by, 11, 2); px(ctx, rgba(c0, 0.22), bx - 2, by - 1, 13, 3);
    const shard = (cx, base, h, c) => {
      const dk = mixc(c, '#201840', 0.45), lt = mixc(c, '#ffffff', 0.55);
      px(ctx, c, cx, base - h + 1, 1, 1);
      for (let r = 1; r < h; r++) { px(ctx, dk, cx - 1, base - h + 1 + r, 1, 1); px(ctx, c, cx, base - h + 1 + r, 1, 1); px(ctx, c, cx + 1, base - h + 1 + r, 1, 1); }
      px(ctx, dk, cx - 1, base, 3, 1); px(ctx, lt, cx, base - h + 2, 1, Math.max(1, h - 4));
      if (glints) glints.push({ x: cx, y: base - h, c: '#ffffff', ph: cx * 0.7 + v * 20 });
    };
    shard(bx + 5, by, 6, pick(((v * 100) | 0) + 1)); shard(bx + 2, by, 4, c0); shard(bx + 8, by, 3, pick(((v * 100) | 0) + 2));
  }
  function drawPuddle(ctx, B, x, y, v, glints) {
    const w = B.water, cx = x + 8 + ((v * 40) | 0) % 3 - 1, cy = y + 9 + ((v * 60) | 0) % 3 - 1, W = 4 + ((v * 90) | 0) % 2;
    const rows = [[-2, W - 2], [-1, W], [0, W + 1], [1, W], [2, W - 2]];
    const rim = mixc(w[0], B.g[0], 0.4);
    for (const r of rows) px(ctx, rim, cx - r[1] - 1, cy + r[0], r[1] * 2 + 2, 1);
    px(ctx, rim, cx - rows[0][1], cy - 3, rows[0][1] * 2, 1); px(ctx, rim, cx - rows[4][1], cy + 3, rows[4][1] * 2, 1);
    for (const r of rows) px(ctx, mixc(w[1], B.g[1], 0.15), cx - r[1], cy + r[0], r[1] * 2, 1);
    px(ctx, w[2], cx - W + 1, cy - 1, W, 1); px(ctx, w[3], cx - W + 2, cy - 1, 2, 1); px(ctx, w[2], cx + 1, cy + 1, 2, 1);
    if (glints) glints.push({ x: cx - W + 2, y: cy - 1, c: '#ffffff', ph: v * 40 });
  }
  function drawRune(ctx, B, x, y, v, col, glints) {
    const c = B.acc[col], cx = x + 8, cy = y + 8, pat = ((v * 1000) | 0) % 3;
    const ring = (dy, color) => { for (let a = 0; a < 28; a++) { const t = a / 28 * 6.2832; px(ctx, color, Math.round(cx + Math.cos(t) * 6), Math.round(cy + dy + Math.sin(t) * 5.2)); } };
    ctx.fillStyle = rgba(c, 0.1); for (let dy = -4; dy <= 4; dy++) { const w = Math.round(Math.sqrt(36 - dy * dy * 1.3)); ctx.fillRect(cx - w, cy + dy, w * 2, 1); }
    ring(1, 'rgba(18,10,40,0.35)'); ring(0, rgba(c, 0.7));
    const g = rgba(mixc(c, '#ffffff', 0.35), 0.85), sh = 'rgba(18,10,40,0.3)';
    const gl = (a, b, w, h) => { px(ctx, sh, cx + a, cy + b + 1, w, h); px(ctx, g, cx + a, cy + b, w, h); };
    if (pat === 0) { gl(-1, -3, 2, 6); gl(-3, -1, 6, 2); }
    else if (pat === 1) { gl(-1, -3, 2, 1); gl(-2, -2, 1, 1); gl(1, -2, 1, 1); gl(-3, -1, 1, 2); gl(2, -1, 1, 2); gl(-3, 1, 6, 1); }
    else { gl(-3, -3, 1, 2); gl(2, -3, 1, 2); gl(-2, -1, 1, 1); gl(1, -1, 1, 1); gl(-1, 0, 2, 3); }
    if (glints) { glints.push({ x: cx, y: cy - 6, c: '#ffffff', ph: v * 30 }); glints.push({ x: cx + 6, y: cy, c: '#ffffff', ph: v * 30 + 2 }); glints.push({ x: cx - 6, y: cy, c: '#ffffff', ph: v * 30 + 4 }); }
  }
  function drawCrack(ctx, cfg, x, y, v, seed, tx, ty) {
    const pts = []; let cx = 2 + ((v * 977) | 0) % 6, cy = 3 + ((v * 313) | 0) % 8, dir = v < 0.5 ? 1 : -1;
    if (dir < 0) cx = 13 - ((v * 977) | 0) % 6;
    const len = 6 + ((v * 55) | 0) % 5;
    for (let k = 0; k < len; k++) {
      pts.push([cx, cy]); const r = hsh(tx * 11 + k, ty * 7, seed + 21);
      cx += dir * (r < 0.7 ? 1 : 0); cy += r < 0.3 ? -1 : r < 0.6 ? 1 : 0; if (r > 0.9) cx += dir;
      cx = Math.max(1, Math.min(14, cx)); cy = Math.max(2, Math.min(13, cy));
      if (k === 3) { const b = hsh(tx, ty, seed + 22); const bx = cx, by = cy; pts.push([bx, by + 1], [bx, by + 2], [bx + dir, by + 3 > 13 ? 13 : by + 3]); }
    }
    if (cfg.glow) {
      for (const p of pts) px(ctx, 'rgba(26,10,14,0.55)', x + p[0], y + p[1] + 1);
      pts.forEach((p, i) => px(ctx, i % 3 === 0 ? '#ffd060' : '#ff8a2a', x + p[0], y + p[1]));
    } else {
      for (const p of pts) px(ctx, 'rgba(15,8,35,0.5)', x + p[0], y + p[1]);
      for (const p of pts) px(ctx, 'rgba(255,255,255,0.1)', x + p[0], y + p[1] + 1);
    }
  }
  function drawMossWall(ctx, cols, x, y, v) {
    const cnt = 1 + (v < 0.5 ? 1 : 0);
    for (let i = 0; i < cnt; i++) {
      const a = hsh(x, y + i, 33), w = 4 + ((a * 50) | 0) % 5, ox = x + 1 + ((a * 700) | 0) % (TS - w - 1), top = y + 10;
      px(ctx, cols[0], ox, top + 2, w, 2); px(ctx, cols[1], ox + 1, top + 1, w - 2, 2); px(ctx, cols[2], ox + 1, top + 1, Math.max(1, w - 4), 1);
      px(ctx, cols[0], ox, top + 1, 1, 1);
      px(ctx, cols[1], ox + 1, top - 1, 1, 2); px(ctx, cols[0], ox + w - 2, top, 1, 3);
      if (a > 0.55) px(ctx, '#ffe6f0', ox + 2, top, 1, 1);
    }
  }
  function drawMossFloor(ctx, cols, x, y, v) {
    const bl = [[3, 2, 6], [8, 3, 5], [5, 5, 4]];
    bl.forEach((b, i) => { const a = hsh(x + i, y, 35), ox = x + b[0] + ((a * 5) | 0) - 2, oy = y + b[1] + ((a * 9) | 0) % 2, w = b[2];
      px(ctx, cols[0], ox, oy + 1, w, 2); px(ctx, cols[1], ox + 1, oy, w - 2, 2); px(ctx, cols[2], ox + 1, oy, Math.max(1, w - 3), 1); });
    if (v > 0.4) px(ctx, '#ffe6f0', x + 5 + ((v * 90) | 0) % 5, y + 5, 1, 1);
  }
  function drawSconce(ctx, x, y) {
    // halo quente fixo na parede e no chão logo abaixo (a luz viva vem de drawLive)
    ctx.fillStyle = 'rgba(255,160,60,0.07)'; for (const r of [18, 12]) { ctx.beginPath(); ctx.arc(x + 8, y + 8, r, 0, 6.2832); ctx.fill(); }
    px(ctx, 'rgba(18,10,40,0.35)', x + 5, y + 12, 6, 2);
    px(ctx, '#2a2038', x + 7, y + 10, 2, 4); px(ctx, '#5a4a68', x + 7, y + 10, 1, 4);
    px(ctx, '#241a30', x + 5, y + 8, 6, 3); px(ctx, '#7a6a88', x + 5, y + 8, 6, 1); px(ctx, '#3a3048', x + 6, y + 9, 4, 1);
    px(ctx, '#d89a3a', x + 6, y + 8, 4, 1);
  }
  function drawTorchLive(ctx, x, y, t, ph) {
    const f = ((t * 8 + ph) | 0) % 4, h = [5, 6, 5, 4][f], sw = [0, 0, 1, -1][f], by = y + 8;
    ctx.fillStyle = '#e84a1a'; ctx.fillRect(x + 6, by - h + 2, 4, h - 2); ctx.fillRect(x + 7 + sw, by - h, 2, 2);
    ctx.fillStyle = '#ff9a2a'; ctx.fillRect(x + 7, by - h + 3, 2, h - 3);
    ctx.fillStyle = '#ffe060'; ctx.fillRect(x + 7, by - 3, 2, 3);
  }
  function drawTorchGlow(ctx, x, y, t, ph) {
    const fl = 0.82 + 0.12 * Math.sin(t * 9 + ph) + 0.06 * Math.sin(t * 23 + ph * 2);
    ctx.fillStyle = '#ffa03c';
    ctx.globalAlpha = 0.05 * fl; ctx.beginPath(); ctx.arc(x + 8, y + 10, 34, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 0.06 * fl; ctx.beginPath(); ctx.arc(x + 8, y + 10, 23, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 0.09 * fl; ctx.beginPath(); ctx.arc(x + 8, y + 8, 13, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function dungeonKit(ctx, B, screen, seed, live, glints) {
    const id = screen.id; let plan = id && kitPlans[id];
    if (!plan) { plan = buildKit(screen, seed); if (id && screen._busy) kitPlans[id] = plan; }
    const pm = plan.map, cfg = plan.cfg;
    const pc = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? '#' : pm[y][x];
    // 1) variação de piso e sombras de profundidade
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const c = pc(tx, ty); if (!TONE_FLOOR.has(c)) continue;
      const x = tx * TS, y = ty * TS;
      toneTile(ctx, B, x, y, tx, ty, seed);
      const up = pc(tx, ty - 1) === '#', lf = pc(tx - 1, ty) === '#', rt = pc(tx + 1, ty) === '#';
      shadeTile(ctx, x, y, up, lf, rt, pc(tx - 1, ty - 1) === '#', pc(tx + 1, ty - 1) === '#');
    }
    // 2) enfeites
    const mc = cfg.moss;
    for (const it of plan.items) {
      const x = it.tx * TS, y = it.ty * TS;
      switch (it.k) {
        case 'torch': drawSconce(ctx, x, y); live.push({ k: 'torch', tx: it.tx, ty: it.ty, ph: it.ph }); break;
        case 'web': drawWeb(ctx, x, y, it.side, glints); break;
        case 'rune': drawRune(ctx, B, x, y, it.v, it.col, glints); break;
        case 'crys': drawCrystals(ctx, B, x, y, it.v, glints); break;
        case 'bone': drawBone(ctx, x, y, it.v); break;
        case 'puddle': drawPuddle(ctx, B, x, y, it.v, glints); break;
        case 'mossw': drawMossWall(ctx, mc, x, y, it.v); break;
        case 'mossf': drawMossFloor(ctx, mc, x, y, it.v); break;
        case 'crack': drawCrack(ctx, cfg, x, y, it.v, seed, it.tx, it.ty); break;
      }
    }
  }

  // ---- Bake de uma tela ----
  function bake(screen) {
    const B = BIOMES[screen.biome] || BIOMES.vale;
    const map = screen.map;
    const at = (x, y) => (y < 0 || y >= ROWS || x < 0 || x >= COLS) ? (map[Math.max(0, Math.min(ROWS - 1, y))] || '')[Math.max(0, Math.min(COLS - 1, x))] : map[y][x];
    const base = Gfx.makeCanvas(COLS * TS, ROWS * TS), over = Gfx.makeCanvas(COLS * TS, ROWS * TS + 40);
    const ctx = base.getContext('2d'), octx = over.getContext('2d');
    const seed = screen.seed || 1;
    const live = []; // tiles animados
    const chimneys = [], trees = [], glints = [];
    curDet = DET_BY_NAME[screen.biome] || null; curGlints = glints;
    const groundUnder = ch => ':'.includes(ch) ? 'sec' : 'g';
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const ch = at(tx, ty), x = tx * TS, y = ty * TS;
      const nb = (dx, dy) => at(tx + dx, ty + dy);
      // chão base
      if (screen.biome === 'casa') { drawCasaFloor(ctx, B, x, y, tx, ty, ch, nb); continue; }
      if (ch === ',' || ch === 'D') drawPath(ctx, B, x, y, tx, ty, nb, seed);
      else if (ch === ':') drawSecondary(ctx, B, x, y, tx, ty, seed, nb);
      else drawGround(ctx, B, x, y, tx, ty, seed);
      switch (ch) {
        case '#': drawCliff(ctx, B, x, y, tx, ty, nb, seed); break;
        case '~': live.push({ k: 'water', tx, ty }); break;
        case '=': drawBridge(ctx, B, x, y, nb); break;
        case 'o': drawRock(ctx, B, x, y); break;
        case 'h': drawFence(ctx, B, x, y, nb); break;
        case 'x': drawThorn(ctx, B, x, y, tx, ty); break;
        case '%': drawBush(ctx, B, x, y); break;
        case 'g': drawGap(ctx, B, x, y, nb); break;
        case 'i': drawIceFloor(ctx, B, x, y, tx, ty); break;
        case 'w': { // gelo fino sobre água
          px(ctx, '#5a9ad8', x, y, TS, TS); px(ctx, '#b8e4f8', x + 1, y + 1, TS - 2, TS - 2); px(ctx, '#e4f8ff', x + 2, y + 2, 5, 1);
          px(ctx, '#7ab8e0', x + 4, y + 6, 6, 1); px(ctx, '#7ab8e0', x + 9, y + 7, 1, 4); px(ctx, '#7ab8e0', x + 3, y + 11, 4, 1); break; }
        case 'k': { // parede rachada (quebrar)
          drawCliff(ctx, B, x, y, tx, ty, nb, seed);
          const c = B.cliff; px(ctx, c[3], x + 7, y + 3, 1, 4); px(ctx, c[3], x + 6, y + 6, 1, 3); px(ctx, c[3], x + 8, y + 7, 2, 1); px(ctx, c[3], x + 9, y + 8, 1, 4); px(ctx, c[3], x + 4, y + 9, 2, 1); px(ctx, '#8ae8ff', x + 7, y + 7, 1, 1); break; }
        case 'f': live.push({ k: 'flower', tx, ty }); break;
        case '"': live.push({ k: 'grass', tx, ty }); break;
        case 'c': px(ctx, B.water[1], x, y, TS, TS); live.push({ k: 'void', tx, ty }); break;
        case 'T': case 'Y': {
          const v = hsh(tx, ty, seed + 1);
          const kind = ch === 'Y' ? 'cactus' : B.tree;
          const tc = treeCanvas(kind, B, v);
          const jx = Math.round((hsh(tx, ty, seed + 2) - 0.5) * 4);
          px(ctx, 'rgba(30,20,60,0.3)', x - 3 + jx, y + 10, 22, 6); px(ctx, 'rgba(30,20,60,0.18)', x - 1 + jx, y + 9, 18, 1);
          // tronco na base, copa por cima
          ctx.drawImage(tc, 0, 30, 32, 14, x - 8 + jx, y + 2, 32, 14);
          octx.drawImage(tc, 0, 0, 32, 30, x - 8 + jx, y - 28 + 40, 32, 30);
          if (kind === 'round' || kind === 'big') trees.push({ x: x + 8 + jx, y: y - 14 });
          break;
        }
      }
    }
    // casas
    const seen = new Set();
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      if (map[ty][tx] !== 'H' || seen.has(tx + ',' + ty)) continue;
      let w = 0; while (tx + w < COLS && map[ty][tx + w] === 'H') w++;
      let h = 0; while (ty + h < ROWS && map[ty + h][tx] === 'H') h++;
      // inclui a fileira da porta (D) logo abaixo como parte da parede
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) seen.add((tx + xx) + ',' + (ty + yy));
      const hasDoor = ty + h < ROWS && map[ty + h].slice(tx, tx + w).includes('D');
      const rect = { x: tx, y: ty, w, h: h + (hasDoor ? 0 : 0) };
      const hue = (screen.roofs && screen.roofs.shift()) || [8, 200, 140, 30, 280][(tx * 7 + ty) % 5];
      const overShift = Gfx.makeCanvas(over.width, over.height);
      drawHouse(base, overShift, rect, B, seed, hue);
      chimneys.push({ x: rect.x * TS + rect.w * TS - 11, y: rect.y * TS - 7 });
      // copia telhado para a camada over (com deslocamento de 40)
      octx.drawImage(overShift, 0, 0, over.width, over.height - 40, 0, 40, over.width, over.height - 40);
      // porta
      if (hasDoor) {
        const dx = map[ty + h].indexOf('D', tx);
        const X = dx * TS, Y = (ty + h) * TS - 14;
        px(ctx, '#3a2010', X + 3, Y, 10, 14); px(ctx, '#7a4a28', X + 4, Y + 1, 8, 13); px(ctx, '#9a6234', X + 5, Y + 2, 2, 11); px(ctx, '#ffd84a', X + 10, Y + 7, 1, 2);
      }
    }
    if (DUNGEON_RE.test(screen.biome || '')) dungeonKit(ctx, B, screen, seed, live, glints);
    curDet = null; curGlints = null;
    return { base, over, live, B, chimneys, trees, glints };
  }
  function drawCasaFloor(ctx, B, x, y, tx, ty, ch, nb) {
    if (ch === '#' || ch === 'W') {
      const c = B.cliff;
      px(ctx, c[1], x, y, TS, TS);
      if (nb(0, 1) !== '#' && nb(0, 1) !== 'W') { px(ctx, c[2], x, y, TS, TS - 4); for (let k = 2; k < TS; k += 8) px(ctx, c[0], x + k, y + 2, 4, 6); px(ctx, '#7a5a3a', x, y + TS - 4, TS, 4); px(ctx, '#5a3a20', x, y + TS - 1, TS, 1); }
      else { px(ctx, '#3a2a20', x, y, TS, TS); }
      return;
    }
    // assoalho de madeira
    const g = B.g;
    px(ctx, g[1], x, y, TS, TS);
    for (let k = 0; k < TS; k += 4) { px(ctx, g[2], x, y + k, TS, 3); px(ctx, g[0], x + ((tx * 5 + k) % 16), y + k, 1, 3); }
    if (ch === ',') {
      const r = c => c === ',';
      px(ctx, B.p[2], x, y, TS, TS);
      for (let k = 0; k < TS; k += 4) for (let j = (k / 4) % 2 * 2; j < TS; j += 4) px(ctx, B.p[1], x + j, y + k, 2, 2);
      if (!r(nb(0, -1))) { px(ctx, B.p[0], x, y, TS, 2); px(ctx, '#f2d14a', x, y + 2, TS, 1); }
      if (!r(nb(0, 1))) { px(ctx, B.p[0], x, y + TS - 2, TS, 2); px(ctx, '#f2d14a', x, y + TS - 3, TS, 1); }
      if (!r(nb(-1, 0))) { px(ctx, B.p[0], x, y, 2, TS); px(ctx, '#f2d14a', x + 2, y, 1, TS); }
      if (!r(nb(1, 0))) { px(ctx, B.p[0], x + TS - 2, y, 2, TS); px(ctx, '#f2d14a', x + TS - 3, y, 1, TS); }
    }
  }

  // ---- Desenho por frame dos tiles animados ----
  function drawLive(ctx, baked, screen, t, ox = 0, oy = 0) {
    const B = baked.B, map = screen.map;
    const at = (x, y) => (y < 0 || y >= ROWS || x < 0 || x >= COLS) ? map[Math.max(0, Math.min(ROWS - 1, y))][Math.max(0, Math.min(COLS - 1, x))] : map[y][x];
    let clipped = false;
    for (const L of baked.live) {
      const x = L.tx * TS + ox, y = L.ty * TS + oy;
      const nb = (dx, dy) => at(L.tx + dx, L.ty + dy);
      if (L.k === 'water') drawWater(ctx, B, x, y, L.tx, L.ty, nb, t);
      else if (L.k === 'flower') { ctx.drawImage(baked.base, L.tx * TS, L.ty * TS, TS, TS, x, y, TS, TS); drawFlowers(ctx, B, x, y, L.tx, L.ty, t); }
      else if (L.k === 'grass') { ctx.drawImage(baked.base, L.tx * TS, L.ty * TS, TS, TS, x, y, TS, TS); drawTallGrass(ctx, B, x, y, L.tx, L.ty, t); }
      else if (L.k === 'torch') { if (!clipped) { clipped = true; ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, COLS * TS, ROWS * TS); ctx.clip(); } drawTorchGlow(ctx, x, y, t, L.ph); drawTorchLive(ctx, x, y, t, L.ph); }
      else if (L.k === 'void') { px(ctx, B.sky[1], x, y, TS, TS); const a = hsh(L.tx, L.ty, 5); px(ctx, '#ffffff', x + ((a * 13 + t * 3) % 16 | 0), y + ((a * 97) | 0) % 14, 3, 1); }
    }
    if (clipped) ctx.restore();
  }
  // grama alta por cima dos pés da personagem
  function drawGrassOver(ctx, screen, baked, t, ox = 0, oy = 0) {
    const B = baked.B;
    for (const L of baked.live) if (L.k === 'grass') {
      const x = L.tx * TS + ox, y = L.ty * TS + oy;
      drawTallGrass(ctx, B, x, y, L.tx, L.ty, t);
    }
  }

  // Objetos interativos do mapa: arbusto (corta) e pote (quebra). Canvas 16x16 em cache por bioma.
  const objCache = {};
  const POT_COLORS = { deserto: ['#5a2a1a', '#b8643a', '#e09a5a', '#f8c890'], picos: ['#2a3a5a', '#5a7ab0', '#8ab0e0', '#d8ecff'], caverna: ['#2a2440', '#6a5a9a', '#9a8ac8', '#d0c8f0'],
    vulcao: ['#2a1418', '#7a3a30', '#a85a40', '#e09060'], ceu: ['#5a4a8a', '#a89ae0', '#d0c8f8', '#ffffff'], def: ['#4a2a18', '#a8603e', '#c8845a', '#f0c090'] };
  function objSprite(kind, B, biome) {
    const key = kind + ':' + (biome || '') + ':' + B.g.join();
    if (objCache[key]) return objCache[key];
    const c = Gfx.makeCanvas(16, 16), x = c.getContext('2d');
    if (kind === 'bush') {
      drawBush(x, B, 0, 0);
      const a = B.acc[0]; px(x, a, 5, 6); px(x, a, 10, 9); px(x, '#ffffff', 5, 6); // frutinhas: chama a atenção
    } else if (kind === 'pot') {
      const grp = /deserto/.test(biome) ? 'deserto' : /picos/.test(biome) ? 'picos' : /vulcao/.test(biome) ? 'vulcao' : /ceu|castelo|torre/.test(biome) ? 'ceu' : /caverna|grutas|masmorra/.test(biome) ? 'caverna' : 'def';
      const P = POT_COLORS[grp];
      px(x, 'rgba(30,20,60,0.3)', 2, 13, 12, 3);
      px(x, '#241a30', 3, 4, 10, 11); px(x, '#241a30', 2, 6, 12, 7); px(x, '#241a30', 4, 1, 8, 4);
      px(x, P[1], 3, 6, 10, 7); px(x, P[1], 4, 5, 8, 9); px(x, P[2], 4, 6, 4, 5); px(x, P[3], 5, 6, 1, 3);
      px(x, P[0], 4, 12, 8, 1); px(x, P[0], 9, 7, 3, 5);
      px(x, P[2], 5, 2, 6, 2); px(x, P[3], 5, 2, 3, 1); px(x, '#241a30', 6, 3, 4, 1); // boca
      px(x, P[3], 3, 9, 10, 1); px(x, P[0], 3, 10, 10, 1); // faixa
    }
    objCache[key] = c; return c;
  }

  window.Tiles = { TS, COLS, ROWS, BIOMES, SOLID, bake, drawLive, drawGrassOver, treeCanvas, objSprite };
})();
