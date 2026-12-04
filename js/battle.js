// Batalha por turnos estilo Pokémon: heroína de costas, inimigos à frente, timing opcional e modo AUTO.
(function () {
  const W = Engine.W, H = Engine.H;
  const wait = s => new Promise(r => Tween.wait(s, r));
  const R = Gfx.ramp;

  // ---------- Névoa (filtro nos inimigos) ----------
  const mistCache = {};
  function mistify(src, key) {
    if (key && mistCache[key]) return mistCache[key];
    const c = Gfx.makeCanvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const l = d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
      d[i] = l * 0.55 + d[i] * 0.2 + 30; d[i + 1] = l * 0.5 + d[i + 1] * 0.15 + 18; d[i + 2] = l * 0.6 + d[i + 2] * 0.2 + 60;
    }
    x.putImageData(img, 0, 0);
    if (key) mistCache[key] = c;
    return c;
  }

  // ---------- Fundo por bioma ----------
  // Camadas: céu em faixas, distante (montanhas/mar/dunas/castelo), intermediária com elementos do bioma,
  // chão em perspectiva, objetos de canto e plataformas elípticas com espessura. Nuvens e partículas animam no render.
  const bgCache = {};
  const HZ = 116;
  function bgKind(biome) {
    if (biome === 'casa') return 'casa';
    if (biome === 'grutas' || biome === 'caverna') return 'gruta';
    if (biome.startsWith('masmorra')) return 'masmorra';
    return biome;
  }
  function background(biome) {
    if (bgCache[biome]) return bgCache[biome];
    const B = Tiles.BIOMES[biome] || Tiles.BIOMES.vale;
    const kind = bgKind(biome);
    const c = Gfx.makeCanvas(W, H), x = c.getContext('2d');
    const F = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
    const bands = (top, bot, y0, y1, n) => { const T = Gfx.rgb(top), Bt = Gfx.rgb(bot); for (let i = 0; i < n; i++) { const k = i / (n - 1); F(`rgb(${T.map((v, j) => Math.round(v + (Bt[j] - v) * k)).join(',')})`, 0, y0 + Math.floor(i * (y1 - y0) / n), W, Math.ceil((y1 - y0) / n) + 1); } };
    const ridge = (y0, amp, col, seed, lit) => {
      let arr = [y0 + (hash(seed, 1) - 0.5) * amp, y0 + (hash(seed, 2) - 0.5) * amp];
      for (let lvl = 0; lvl < 6; lvl++) { const nx = []; for (let i = 0; i < arr.length - 1; i++) nx.push(arr[i], (arr[i] + arr[i + 1]) / 2 + (hash(seed + lvl, i) - 0.5) * amp / (lvl + 1)); nx.push(arr[arr.length - 1]); arr = nx; }
      const step = W / (arr.length - 1);
      for (let i = 0; i < arr.length; i++) { F(col, i * step, arr[i], step + 1, H); if (lit) F(lit, i * step, arr[i], step + 1, 1); }
      return arr.map((v, i) => [i * step, v]);
    };
    const blob = (cx, cy, rx, ry, col) => { for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2))); F(col, cx - w, cy + yy, w * 2, 1); } };
    const tri = (cx, top, half, base, colL, colR) => { for (let yy = top; yy < base; yy++) { const w = (yy - top) / (base - top) * half; F(colL, cx - w, yy, w, 1); F(colR, cx, yy, w, 1); } };
    const prop = (k, v, X, Y) => x.drawImage(Tiles.treeCanvas(k, B, v), Math.round(X), Math.round(Y));
    const indoor = kind === 'casa' || kind === 'gruta' || kind === 'masmorra';
    const gnd = kind === 'costa' ? [B.p[0], B.p[1], B.p[2], B.p[3]] : B.g;

    // ---- céu ----
    if (indoor) bands(B.cliff[3], B.cliff[1], 0, HZ, 8);
    else if (kind === 'floresta' || kind === 'pantano') bands(B.sky[0], B.sky[1], 0, HZ, 8);
    else bands(B.sky[0], B.sky[1], 0, HZ, 10);

    // ---- distante e intermediária ----
    switch (kind) {
      case 'vale': {
        ridge(70, 46, mix(B.sky[1], '#7a8ac8', 0.5), 11, '#ffffff');
        for (const [mx, my] of [[60, 58], [250, 52]]) tri(mx, my, 10, my + 8, '#ffffff', '#dde8f8');
        ridge(96, 26, mix(B.sky[1], B.g[0], 0.5), 21, mix(B.sky[1], B.g[2], 0.5));
        for (let i = 0; i < 22; i++) blob(i * 19 + hash(i, 4) * 8, 104 + hash(i, 5) * 5, 9 + hash(i, 6) * 4, 6, mix(B.g[0], B.sky[1], 0.25));
        for (let i = 0; i < 22; i++) blob(i * 19 + hash(i, 4) * 8 - 2, 102 + hash(i, 5) * 5, 5, 3, mix(B.g[1], B.sky[1], 0.3));
        break;
      }
      case 'floresta': case 'pantano': {
        const sw = kind === 'pantano';
        // troncos distantes e próximos
        for (let i = 0; i < 14; i++) { const tx = hash(i, 8) * W, tw = 6 + hash(i, 9) * 6; F(mix(B.sky[1], B.g[0], 0.55), tx, 0, tw, HZ); F(mix(B.sky[1], B.g[0], 0.4), tx, 0, 2, HZ); }
        for (let i = 0; i < 7; i++) { const tx = hash(i, 18) * W, tw = 10 + hash(i, 19) * 8; F(mix(B.g[0], '#1a1410', 0.5), tx, 0, tw, HZ + 4); F(mix(B.g[0], B.p[1], 0.4), tx + 2, 0, 2, HZ + 4); for (let k = 10; k < HZ; k += 14) F(mix(B.g[0], '#000', 0.4), tx + tw - 3, k, 2, 5); }
        // copa no topo
        for (let i = 0; i < 26; i++) blob(i * 16 + hash(i, 2) * 6, 4 + hash(i, 3) * 8, 14, 11, B.g[0]);
        for (let i = 0; i < 26; i++) blob(i * 16 + hash(i, 2) * 6 - 3, 2 + hash(i, 3) * 8, 7, 5, B.g[1]);
        if (!sw) { // raios de luz
          x.fillStyle = 'rgba(255,250,200,0.10)';
          for (const rx0 of [70, 180, 300]) { x.beginPath(); x.moveTo(rx0, 0); x.lineTo(rx0 + 18, 0); x.lineTo(rx0 + 58, HZ); x.lineTo(rx0 + 34, HZ); x.fill(); }
        } else { // árvores mortas e névoa em faixas
          const dead = '#3a3a34', dl = '#5a5a4a';
          for (const [tx, th] of [[110, 70], [250, 84], [340, 60]]) {
            F(dead, tx, HZ - th, 6, th); F(dl, tx, HZ - th, 1, th);
            for (const [bx, by, bw, d] of [[0, 12, 16, -1], [6, 22, 18, 1], [0, 34, 12, -1]]) for (let k = 0; k < bw; k++) F(dead, tx + bx + d * k, HZ - th + by - Math.floor(k / 3), 2, 2);
          }
          for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(210,230,210,' + (0.10 + i * 0.03) + ')'; for (let xx = 0; xx < W; xx += 2) x.fillRect(xx, 40 + i * 18 + Math.round(Math.sin(xx * 0.04 + i) * 3), 2, 6); }
        }
        if (sw) { F(B.water[1], 0, HZ - 10, W, 10); for (let i = 0; i < 30; i++) F(B.water[3], hash(i, 31) * W, HZ - 9 + hash(i, 32) * 8, 4 + hash(i, 33) * 6, 1); F('rgba(200,220,200,0.18)', 0, HZ - 24, W, 14); }
        else ridge(108, 10, B.g[0], 41, B.g[1]);
        break;
      }
      case 'costa': {
        F(mix(B.water[2], B.sky[1], 0.4), 0, 84, W, 4);
        F(B.water[2], 0, 88, W, HZ - 88);
        for (let i = 0; i < 60; i++) { const yy = 88 + hash(i, 3) * (HZ - 90); F(i % 3 ? B.water[3] : '#ffffff', hash(i, 4) * W, yy, 2 + hash(i, 5) * 8, 1); }
        blob(300, 86, 26, 6, mix(B.g[1], B.sky[1], 0.4)); blob(300, 82, 12, 4, mix(B.g[2], B.sky[1], 0.4));
        F(B.water[3], 0, HZ - 2, W, 1); F('#ffffff', 0, HZ - 1, W, 1);
        prop('palm', 0.1, -6, HZ - 38); prop('palm', 0.6, 24, HZ - 34); prop('palm', 0.3, W - 40, HZ - 40);
        break;
      }
      case 'deserto': {
        blob(300, 38, 15, 15, '#fff2b0'); blob(300, 38, 12, 12, '#ffe070');
        tri(230, 58, 40, HZ - 6, '#f0c47a', '#b87848'); for (let yy = 66; yy < HZ - 6; yy += 6) F('rgba(90,50,30,0.25)', 230 - (yy - 58) / (HZ - 64) * 40, yy, (yy - 58) / (HZ - 64) * 80, 1);
        tri(150, 82, 22, HZ - 6, mix('#f0c47a', B.sky[1], 0.3), mix('#b87848', B.sky[1], 0.3));
        for (let L = 0; L < 3; L++) { const base = 96 + L * 8, col = [mix(B.g[2], B.sky[1], 0.35), B.g[2], B.g[1]][L]; for (let xx = 0; xx < W; xx++) { const yy = base + Math.sin(xx * 0.03 + L * 2) * 4 + Math.sin(xx * 0.07 + L) * 2; F(col, xx, yy, 1, H); F(B.g[3], xx, yy, 1, 1); } }
        prop('cactus', 0.1, 12, HZ - 30); prop('cactus', 0.9, W - 44, HZ - 34);
        break;
      }
      case 'picos': {
        const pk = ridge(58, 70, mix(B.cliff[1], B.sky[1], 0.3), 51, '#ffffff');
        for (let i = 0; i < pk.length; i += 2) if (pk[i][1] < 66) F('#f4f8ff', pk[i][0], pk[i][1], 7, (66 - pk[i][1]) * 0.6 + 2);
        ridge(92, 30, mix(B.cliff[2], B.sky[1], 0.25), 57, '#ffffff');
        for (let i = 0; i < 9; i++) prop('pine', hash(i, 7), i * 46 - 10 + hash(i, 8) * 14, HZ - 40 + hash(i, 9) * 6);
        break;
      }
      case 'vulcao': {
        tri(200, 30, 90, HZ, '#4a2030', '#2a1020'); F('#ff9a2a', 188, 30, 24, 3); F('#ffe060', 194, 30, 12, 1);
        for (const [sx, d] of [[196, -1], [205, 1]]) for (let yy = 33; yy < HZ; yy++) { const xx = sx + d * (yy - 33) * 0.35 + Math.sin(yy * 0.3) * 2; F(yy % 9 < 6 ? '#e84a1a' : '#ff9a2a', xx, yy, 2, 1); }
        x.fillStyle = 'rgba(80,60,70,0.35)'; for (let i = 0; i < 6; i++) blob(200 + i * 9 - 20, 22 - i * 4, 14 + i * 2, 6, 'rgba(70,50,60,0.45)');
        ridge(100, 22, B.g[0], 61, B.g[2]);
        F(B.water[1], 0, HZ - 6, W, 6); for (let i = 0; i < 40; i++) F(i % 2 ? B.water[3] : B.water[2], hash(i, 61) * W, HZ - 6 + hash(i, 62) * 5, 3 + hash(i, 63) * 6, 1);
        F('rgba(255,120,40,0.18)', 0, HZ - 18, W, 12);
        break;
      }
      case 'ceu': {
        // castelo distante
        const cc = mix('#8a84c8', B.sky[1], 0.35), cl = mix('#b8b4e8', B.sky[1], 0.35), roof = mix('#e86a8a', B.sky[1], 0.4);
        F(cc, 250, 60, 70, 40); for (let k = 0; k < 70; k += 8) F(cc, 250 + k, 56, 5, 4);
        for (const [tx, th] of [[244, 50], [282, 64], [318, 46]]) { F(cl, tx, 100 - th, 12, th); tri(tx + 6, 100 - th - 14, 8, 100 - th, roof, mix(roof, '#4a447a', 0.3)); F('#ffe070', tx + 4, 100 - th + 8, 3, 4); }
        // ilhas flutuantes
        for (const [ix, iy, r] of [[70, 50, 22], [150, 74, 12]]) { blob(ix, iy, r, 4, mix(B.g[1], B.sky[1], 0.2)); tri(ix, iy, r * 0.8, iy + r * 0.8, mix(B.cliff[1], B.sky[1], 0.2), mix(B.cliff[0], B.sky[1], 0.2)); }
        // mar de nuvens
        for (let i = 0; i < 30; i++) blob(i * 14 + hash(i, 4) * 6, HZ - 6 + hash(i, 5) * 4, 14, 8, '#f4f4ff');
        for (let i = 0; i < 30; i++) blob(i * 14 + hash(i, 4) * 6 + 3, HZ - 2 + hash(i, 5) * 4, 12, 6, '#dcdcf4');
        break;
      }
      case 'gruta': case 'masmorra': {
        ridge(68, 40, B.cliff[2], 3, B.cliff[1]); ridge(94, 26, B.cliff[1], 7, B.cliff[2]);
        // estalactites
        for (let i = 0; i < 18; i++) { const sx = hash(i, 11) * W, len = 10 + hash(i, 12) * 26; tri(sx, 0, 4 + hash(i, 13) * 4, len, B.cliff[1], B.cliff[0]); }
        for (let i = 0; i < 18; i++) { const sx = hash(i, 11) * W; F(B.cliff[3], sx - 6, 0, 12, 3); }
        F(B.cliff[3], 0, 0, W, 4);
        if (kind === 'gruta') { prop('crystal', 0.1, 20, HZ - 40); prop('crystal', 0.6, W - 50, HZ - 44); prop('crystal', 0.35, 150, HZ - 46); }
        else { for (const tx of [40, W - 60]) { F(B.cliff[0], tx, 30, 20, HZ - 30); F(B.cliff[2], tx + 2, 30, 4, HZ - 30); F(B.cliff[3], tx - 2, 26, 24, 5); F('#ff9a2a', tx + 8, 50, 4, 6); F('#ffe060', tx + 9, 48, 2, 3); } }
        for (let i = 0; i < 40; i++) F(B.acc[i % 3], hash(i, 3) * W, 6 + hash(i, 9) * 90, 1, 1);
        break;
      }
      case 'casa': {
        for (let k = 0; k < W; k += 12) { F(B.cliff[1], k, 0, 11, HZ); F(B.cliff[2], k, 0, 2, HZ); }
        F('#7a5a3a', 0, HZ - 10, W, 10); F('#5a3a20', 0, HZ - 1, W, 1);
        F('#5a3a20', 150, 24, 84, 54); F('#9ad8ff', 154, 28, 76, 46); F('#d8f4ff', 154, 28, 22, 18); F('#5a3a20', 190, 28, 4, 46); F('#5a3a20', 154, 50, 76, 3);
        break;
      }
      default: ridge(80, 50, mix(B.sky[1], B.cliff[1], 0.45), 11); ridge(100, 30, mix(B.sky[1], B.g[0], 0.55), 21);
    }

    // ---- chão em perspectiva ----
    let yy = HZ, band = 0;
    while (yy < H) { const hgt = 2 + Math.floor((yy - HZ) / 9); F(band % 2 ? gnd[1] : gnd[2], 0, yy, W, hgt); yy += hgt; band++; }
    for (let y2 = HZ + 2; y2 < H; y2 += 2) {
      const sc = 1 + (y2 - HZ) / 26;
      for (let i = 0; i < 9; i++) { const tx = (hash(i, y2) * W) | 0; F(gnd[3], tx, y2, Math.round(sc), 1); F(gnd[0], tx + 1, y2 + 1, Math.round(sc * 2), 1); }
    }
    F(gnd[0], 0, HZ, W, 1); F('rgba(255,255,255,0.16)', 0, HZ - 1, W, 1);
    // ---- objetos de canto (moldura) ----
    const mush = (mx, my, s) => { F(mix(B.cliff[2], '#ffffff', 0.4), mx - s, my - 3 * s, 2 * s, 3 * s); blob(mx, my - 3 * s, 4 * s, 2 * s, '#c84a5a'); blob(mx - s, my - 3.5 * s, 2 * s, s, '#e87a7a'); F('#ffffff', mx - 2 * s, my - 4 * s, s, s); F('#ffffff', mx + s, my - 3 * s, s, s); };
    const rock = (rx, ry, s, col) => { blob(rx, ry, 7 * s, 4 * s, col[3]); blob(rx, ry - 1, 6 * s, 3 * s, col[1]); blob(rx - 2 * s, ry - 2 * s, 3 * s, 1.5 * s, col[2]); };
    const tuft = (cx, cy, s, g) => { for (let k = 0; k < 5; k++) { F(g[0], cx + k * s - 1, cy - (k % 2 ? 3 : 5) * s, s + 1, (k % 2 ? 3 : 5) * s + 1); F(g[2], cx + k * s, cy - (k % 2 ? 3 : 5) * s, Math.max(1, s - 1), 2); } };
    if (kind === 'floresta' || kind === 'pantano') {
      F('#5a3a24', -4, H - 34, 70, 12); F('#7a5234', -4, H - 34, 70, 3); blob(66, H - 28, 4, 6, '#a87a50'); blob(66, H - 28, 2, 3, '#7a5234');
      mush(W - 40, HZ + 26, 2); mush(W - 24, HZ + 22, 1); mush(20, HZ + 14, 1);
      if (kind === 'pantano') for (let i = 0; i < 6; i++) { F('#4a6a3a', W - 90 + i * 6, HZ + 8 - (i % 3) * 4, 1, 14 + (i % 3) * 4); F('#7a5a3a', W - 90 + i * 6, HZ + 6 - (i % 3) * 4, 2, 4); }
    } else if (kind === 'costa') {
      for (let i = 0; i < 4; i++) { const sx = 30 + i * 90 + hash(i, 1) * 30, sy = HZ + 20 + hash(i, 2) * 60; F('#f8b0c0', sx, sy, 4, 3); F('#ffffff', sx, sy, 2, 1); F('#c87890', sx + 1, sy + 3, 3, 1); }
      rock(W - 30, HZ + 30, 1, B.cliff);
    } else if (kind === 'deserto') { rock(30, HZ + 22, 1, B.cliff); F('#f0f0e0', W - 70, HZ + 30, 10, 2); F('#f0f0e0', W - 66, HZ + 28, 2, 6); }
    else if (kind === 'picos') { rock(24, HZ + 22, 1, B.cliff); F('#ffffff', 14, HZ + 16, 16, 2); rock(W - 40, HZ + 36, 1, B.cliff); F('#ffffff', W - 50, HZ + 30, 18, 2); }
    else if (kind === 'vulcao') { rock(26, HZ + 24, 1, B.cliff); rock(W - 34, HZ + 40, 1, B.cliff); for (let i = 0; i < 5; i++) F('#ff9a2a', 60 + i * 70 + hash(i, 4) * 20, HZ + 10 + hash(i, 5) * 80, 2, 1); }
    else if (kind === 'gruta' || kind === 'masmorra') { rock(24, HZ + 20, 1, B.cliff); rock(W - 30, HZ + 34, 1, B.cliff); }
    else if (kind === 'vale') { tuft(-4, HZ + 30, 2, B.g); tuft(W - 30, HZ + 20, 2, B.g); for (let i = 0; i < 8; i++) { const fx = hash(i, 71) * W, fy = HZ + 6 + hash(i, 72) * 90; F(B.g[0], fx, fy + 1, 1, 2); F(B.acc[i % 2], fx - 1, fy, 3, 1); F(B.acc[i % 2], fx, fy - 1, 1, 3); F('#ffe860', fx, fy, 1, 1); } }

    // ---- plataformas elípticas com espessura ----
    const top = kind === 'costa' ? gnd : kind === 'ceu' ? ['#c8c4ec', '#e4e4fa', '#f4f4ff', '#ffffff'] : B.g;
    const side = kind === 'ceu' ? ['#9a94cc', '#b8b4e0'] : [B.cliff[3], B.cliff[1]];
    const plat = (cx, cy, rx, ry) => {
      for (let k = 4; k >= 1; k--) for (let y2 = 0; y2 <= ry; y2++) { const w = Math.round(rx * Math.sqrt(1 - (y2 / ry) ** 2)); F(k > 2 ? side[0] : side[1], cx - w, cy + y2 + k, w * 2, 1); }
      F('rgba(30,20,60,0.25)', cx - rx + 10, cy + ry + 5, rx * 2 - 20, 2);
      for (let y2 = -ry; y2 <= ry; y2++) { const w = Math.round(rx * Math.sqrt(1 - (y2 / ry) ** 2)); F(y2 < -ry * 0.5 ? top[3] : y2 < ry * 0.25 ? top[2] : top[1], cx - w, cy + y2, w * 2, 1); }
      for (let y2 = -ry; y2 <= ry; y2++) { const w = Math.round(rx * Math.sqrt(1 - (y2 / ry) ** 2)); F(top[3], cx - w, cy + y2, 1, 1); F(top[0], cx + w - 1, cy + y2, 1, 1); }
      for (let i = -rx + 8; i < rx - 8; i += 6) { const h2 = 1 + ((i * 7) & 1); F(top[0], cx + i, cy - ry * 0.2 + ((i * 13) % 5), 2, 1); F(top[3], cx + i + 3, cy + ((i * 5) % 6) - 2, 1, h2); }
    };
    plat(Math.round(W * 0.72), 98, 64, 14);
    plat(Math.round(W * 0.21), 158, 74, 15);
    bgCache[biome] = c; return c;
  }
  // camada animada por cima do fundo: nuvens que andam e partículas do bioma (sem estado)
  function bgAnim(ctx, biome, t) {
    const B = Tiles.BIOMES[biome] || Tiles.BIOMES.vale, kind = bgKind(biome);
    const F = (col, X, Y, w, h) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X), Math.round(Y), w, h); };
    if (['vale', 'costa', 'deserto', 'picos', 'ceu'].includes(kind)) {
      for (let i = 0; i < 4; i++) {
        const cx = ((hash(i, 5) * (W + 80) + t * (3 + i * 1.5)) % (W + 80)) - 40, cy = 10 + hash(i, 6) * 36;
        F('rgba(255,255,255,0.85)', cx, cy, 30, 5); F('rgba(255,255,255,0.85)', cx + 6, cy - 3, 16, 4); F('rgba(255,255,255,0.85)', cx + 18, cy - 5, 8, 3); F('rgba(200,210,240,0.6)', cx + 2, cy + 5, 26, 1);
      }
    }
    const P = { floresta: ['#e6f27a', 'firefly'], pantano: ['#e6f27a', 'firefly'], picos: ['#ffffff', 'snow'], vulcao: ['#ff9a2a', 'ember'], gruta: ['#8ae8ff', 'spark'], ceu: ['#fff6a0', 'spark'], costa: ['#ffffff', 'glint'], vale: ['#f8b0c8', 'petal'] }[kind];
    if (!P) return;
    for (let i = 0; i < 14; i++) {
      const a = hash(i, 17), b = hash(i, 23);
      let px, py, on = true;
      if (P[1] === 'snow') { px = (a * W + Math.sin(t + i) * 8) % W; py = (b * H + t * (14 + i % 4 * 5)) % H; }
      else if (P[1] === 'ember') { px = (a * W + Math.sin(t * 2 + i) * 6) % W; py = H - ((b * H + t * (16 + i % 3 * 8)) % H); }
      else if (P[1] === 'petal') { px = (a * W + t * 12) % W; py = (b * HZ + t * 6 + Math.sin(t * 2 + i) * 6) % H; }
      else if (P[1] === 'glint') { px = a * W; py = 90 + b * 24; on = Math.sin(t * 3 + i * 7) > 0.7; }
      else { px = a * W + Math.sin(t * 0.8 + i) * 10; py = 20 + b * (HZ + 40) + Math.cos(t * 0.6 + i) * 8; on = Math.sin(t * 2 + i * 3) > -0.2; }
      if (!on) continue;
      F(P[0], px, py, P[1] === 'snow' && i % 3 === 0 ? 2 : 1, 1);
      if (P[1] === 'firefly' || P[1] === 'spark') { ctx.fillStyle = 'rgba(255,250,180,0.35)'; ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3); }
      if (P[1] === 'petal') F('#ffffff', px + 1, py, 1, 1);
    }
  }
  function mix(a, b, k) { const A = Gfx.rgb(a), B2 = Gfx.rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B2[i] - v) * k)).join(',')})`; }

  // ---------- Cena ----------
  const BTN = (() => {
    const bw = 92, bh = 30, gx = 4, gy = 4, x0 = W - (bw * 2 + gx) - 6, y0 = H - (bh * 2 + gy) - 6;
    return {
      lutar: { x: x0, y: y0, w: bw, h: bh, h1: 355, label: 'Lutar', icon: 'lutar' },
      golpes: { x: x0 + bw + gx, y: y0, w: bw, h: bh, h1: 275, s1: 55, label: 'Golpes', icon: 'golpes' },
      mochila: { x: x0, y: y0 + bh + gy, w: bw, h: bh, h1: 40, l1: 50, label: 'Mochila', icon: 'mochila' },
      defender: { x: x0 + bw + gx, y: y0 + bh + gy, w: bw, h: bh, h1: 210, label: 'Defender', icon: 'defender' },
      fugir: { x: 4, y: 29, w: 58, h: 22, h1: 220, s1: 10, l1: 55, label: 'Fugir', icon: 'fugir' },
      auto: { x: 4, y: 3, w: 58, h: 22, h1: 140, s1: 50, l1: 45, label: 'AUTO' },
      conversar: { h1: 200, label: 'Conversar', icon: 'conversar' },
      abracar: { h1: 330, label: 'Abraçar', icon: 'abracar' },
      voltar: { x: W - 66, y: H - 100, w: 60, h: 18, h1: 220, s1: 10, l1: 55, label: 'Voltar' },
    };
  })();
  const ENEMY_SLOTS = { 1: [[0.72, 0]], 2: [[0.63, 0], [0.82, 0]], 3: [[0.6, 2], [0.73, -4], [0.86, 2]] };

  // ---------- Dados de animação e comportamentos (só da batalha) ----------
  const BASE_X = Math.round(W * 0.21), BASE_Y = 156;
  // como cada inimigo ataca: investida (padrão), salto ou projétil
  const ATK_STYLE = {
    salto: ['gosminha', 'coelho_espinho', 'cogumelo_soneca', 'sapo_bolha', 'sapo_lama', 'cogumelao', 'cogumelinho', 'caranguejinho', 'rei_pinca', 'pinguim_patinador', 'cacto_bomba', 'golenzinho', 'gotinha_brava', 'granizo', 'raposa_gelo', 'lince_neve', 'lobo_folha', 'lobo_alfa', 'aranha_cristal', 'toupeira_cristal'],
    projetil: ['corujinha', 'agua_viva', 'planta_mordida', 'ostra_brava', 'lanterninha', 'vagalume_bravo', 'vagalume_azul', 'nuvem_raio', 'nimbo_guarda', 'chuvisca', 'golem_cristal', 'golem_gelo', 'escorpiao_brasa', 'dragao_fumaca', 'tubarao_bolha', 'cobrinha_cipo', 'sombra_nevoa', 'escaravelho_rei'],
  };
  const STYLE_OF = {}; for (const k in ATK_STYLE) for (const t of ATK_STYLE[k]) STYLE_OF[t] = k;
  const PROJ_LABEL = ['GOTA', 'CHUVA', 'GRANIZO', 'BOLA', 'NEVASCA', 'SOPRO', 'BRILHÃO', 'BRILHO DOURADO', 'BOLA DE AREIA', 'ONDA', 'SPLASH', 'NÉVOA'];
  const SKY_LABEL = ['RAIO'];
  // comportamentos novos: esconder-se por um turno ou erguer escudo de elemento por 2 turnos
  const BEHAVIOR = {
    coelho_espinho: 'hide', cobrinha_cipo: 'hide', lagarto_miragem: 'hide', raposa_gelo: 'hide', aranha_cristal: 'hide', salamandra: 'hide',
    planta_mordida: 'shield', sapo_bolha: 'shield', agua_viva: 'shield', lanterninha: 'shield', golenzinho: 'shield', pinguim_patinador: 'shield', escorpiao_brasa: 'shield', gotinha_brava: 'shield',
  };
  const ELEM_COL = { fogo: ['#ffe060', '#ff9a2a', '#e84a1a'], agua: ['#d8f8ff', '#4aa8ff', '#2a68d8'], planta: ['#d8ffb0', '#5ad04a', '#2a8a3a'], sol: ['#ffffff', '#ffe870', '#ffb820'], nevoa: ['#ffffff', '#c8b8f0', '#8a7ab8'], pipoca: ['#ffffff', '#fff4c0', '#ffe080'] };
  const RAINBOW = ['#ff5a5a', '#ff9a2a', '#ffe04a', '#5ad04a', '#4aa8ff', '#b07aff'];
  const ELEM_NAME = { fogo: 'fogo', agua: 'água', planta: 'planta', sol: 'sol' };
  const counterOf = el => ['fogo', 'agua', 'planta'].find(a => Data.elemMult(a, el) > 1);
  const HERO_POSES = ['idle', 'attack', 'hurt', 'windup', 'strike', 'thrust', 'win'];
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // som novo com reserva: enquanto o designer não cria o nome novo, toca o antigo
  const sfxNew = (name, fb) => { Audio.sfx(name); if (fb && !(Audio.has && Audio.has(name))) Audio.sfx(fb); };
  const elastic = p => p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
  // nome curto do golpe (faixa) e som próprio por tipo de arma
  const WEAPON_TAG = { espada: 'Espadada!', madeira: 'Espadada!', machado: 'Machadada!', martelo: 'Martelada!', lanca: 'Lançada!', varinha: 'Magia!' };
  // tempo do início da animação até o impacto (para o anel fechar junto com o golpe)
  const WEAPON_LEAD = { espada: 0.05, machado: 0.13, martelo: 0.16, lanca: 0.07, varinha: 0.24 };
  const AUTO_SPEED = 2; // AUTO roda a batalha em 2x
  function drawStar(ctx, x, y, r, rot, col) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }

  const Battle = {
    mistify,
    start(list, opts = {}) {
      return new Promise(resolve => {
        const sc = Object.create(Scene);
        sc.init(list, opts, resolve);
        Engine.push(sc);
      });
    },
  };

  const Scene = {
    isBattle: true,
    init(list, opts, resolve) {
      this.opts = opts; this.resolve = resolve;
      this.biome = opts.biome || 'vale';
      this.enemies = list.map((e, i) => this.makeEnemy(e.type, e.lvl, i));
      this.enemies.forEach((e, i) => { if (list[i].golden && !e.boss && !Data.isBossLike(e.type)) { e.golden = true; e.coins *= 3; } });
      this.layout();
      const P = Game.p, st = Game.stats();
      this.st = st;
      this.hero = { stars: 1 + (st.perks.star ? 1 : 0), defending: false, sleep: 0, poison: 0, buff: 0, buffT: 0, x: -80, y: 0, s: 1, kx: 0, pose: 'idle', hurtT: 0, flash: 0, savedFatal: false };
      this.turn = 0; this.ui = 'none'; this.msg = ''; this.msgShown = 0; this.nums = []; this.auto = !!Game.p.auto; this.ring = null; this.block = null;
      this.t = 0; this.pipT = 0; this.over = false;
      this.fxl = []; this.hitstop = 0; this.pip = { x: 0, y: 0 }; this.cine = 0; this.banner = null; this.vic = null;
      this.tag = null; this.tapLock = 0; this.sayW = null; this.cedoT = 0; this.ringLate = null; this.atkCount = 0;
      for (const pz of HERO_POSES) Hero.battleSprite(P.look, P.equip, pz, P.gender); // pré-aquece o cache das poses
      this.boss = this.enemies.some(e => e.boss);
      Audio.play(this.boss ? (opts.music || 'boss') : 'battle');
      this.run();
    },
    touchRole() { return 'tap'; },
    makeEnemy(type, lvl, i) {
      const s = Data.enemyStats(type, lvl);
      return Object.assign(s, { hp: s.maxhp, i, x: W + 60, y: 0, flash: 0, shell: false, charging: false, stunned: 0, buff: 1, poisoned: 0, dead: false, alpha: 1, shiny: false, decoy: false, hop: 0, lunge: 0, turns: 0, bomb: 0, freed: false,
        ax: 0, ay: 0, rec: 0, sq: 0, hideK: 0, hidden: false, tired: 0, shieldT: 0, shieldElem: null, atkAnim: null, beh: s.boss ? null : BEHAVIOR[type] || null });
    },
    layout() {
      const live = this.enemies.filter(e => !e.removed);
      const slots = ENEMY_SLOTS[Math.min(3, live.length)] || ENEMY_SLOTS[1];
      live.forEach((e, k) => { e.tx = Math.round(W * slots[k][0]); e.ty = 100 + slots[k][1]; });
    },
    sprite(e, frame) {
      if (!window.Creatures || !Creatures.defs[e.type]) return placeholder(e.type);
      if (e.golden && Creatures.golden) { const g = Creatures.golden(e.type, frame, 'battle'); if (g) return g; }
      const c = e.type === 'chuvisca' ? Creatures.battle(e.type, frame, e.mood || 'brava') : Creatures.battle(e.type, frame);
      return e.freed || e.type === 'chuvisca' ? c : mistify(c, 'b' + e.type + frame + (e.mood || ''));
    },
    // ---------- Fluxo principal ----------
    async run() {
      const P = Game.p;
      // entrada
      Tween.to(this.hero, { x: 0 }, 0.5, 'outQuad');
      this.enemies.forEach(e => { Tween.to(e, { x: e.tx }, 0.5, 'outQuad'); });
      await wait(0.55);
      // grito curto de cada bicho (balão); com a narração em "tudo" a voz também fala
      const crier = this.enemies.filter(e => !e.decoy && !e.boss && Data.ENEMIES[e.type] && Data.ENEMIES[e.type].cry);
      crier.forEach(e => { e.cryT = 1.1; e.cryTxt = Data.ENEMIES[e.type].cry; });
      if (crier.length && window.Voice && Voice.mode === 'tudo') Voice.say(crier[0].cryTxt, 1.2);
      if (this.enemies.some(e => e.golden)) { Audio.sfx('star'); this.sparkle(this.enemies.find(e => e.golden).x, this.enemies.find(e => e.golden).ty - 30, ['#fff6a0', '#ffd84a', '#ffffff']); }
      const names = this.enemies.filter(e => !e.decoy).map(e => e.golden ? e.name + ' Dourado' : e.name);
      const uniq = [...new Set(names)];
      await this.say(this.boss ? `${uniq[0]} quer lutar!` : (names.length > 1 ? `${uniq.join(' e ')} apareceram!` : `${names[0]} apareceu!`), true);
      if (this.opts.first) { await this.say('Ataque surpresa! Você começa!'); const e = this.alive()[0]; if (e) { this.damageEnemy(e, Math.max(1, Math.round(e.maxhp * 0.12)), false); await wait(0.4); } }
      // Abraço de Coragem após derrotas no chefe
      if (this.boss && P.flags.pipoca && (P.losses[this.enemies[0].type] || 0) >= 2) {
        await UI.dialog('Pipoca', 'Quer um Abraço de Coragem? Você fica mais forte nessa luta!', { portrait: Creatures && Creatures.defs.pipoca ? Creatures.map('pipoca', 0) : null, color: '#f08a3a', pitch: 1.6 });
        const c = await UI.choice('', [{ label: 'Quero!', icon: 'abracar', hue: 330 }, { label: 'Não precisa', icon: 'lutar', hue: 215 }]);
        if (c === 0) { this.hero.courage = true; Audio.sfx('heal'); await this.say('Você se sente corajos{o|a}!'); }
      }
      this.updateBossIntro && 0;
      while (!this.over) {
        this.turn++;
        const fastEnemy = this.alive().some(e => e.agi > this.st.agi * 1.3 && !e.boss) && !this.opts.first;
        if (fastEnemy && this.turn > 1) { await this.enemyPhase(); if (this.over) break; }
        await this.playerPhase();
        if (this.over) break;
        if (this.checkWin()) { await this.victory(); break; }
        await this.pipocaPhase();
        if (this.checkWin()) { await this.victory(); break; }
        if (!fastEnemy || this.turn === 1) await this.enemyPhase();
        if (this.over) break;
        if (this.checkWin()) { await this.victory(); break; }
        // efeitos de fim de turno
        if (this.hero.poison > 0) { this.hero.poison--; const d = Math.max(1, Math.round(this.st.maxhp * 0.05)); P.hp = Math.max(1, P.hp - d); this.num(this.heroPos().x, this.heroPos().y - 30, d, '#b07aff'); this.setTag('O veneno doeu um pouco.', '#b07aff'); await wait(0.5); }
        if (this.st.perks.regen && P.hp < this.st.maxhp) { P.hp = Math.min(this.st.maxhp, P.hp + 3); this.num(this.heroPos().x, this.heroPos().y - 30, 3, '#5ad04a', '+'); }
        if (this.hero.buffT > 0) this.hero.buffT--;
      }
    },
    alive() { return this.enemies.filter(e => !e.dead && !e.removed); },
    checkWin() { return this.alive().filter(e => !e.decoy).length === 0; },
    heroPos() { return { x: Math.round(BASE_X + this.hero.x), y: Math.round(BASE_Y + (this.hero.y || 0)) }; },
    // fala na caixa de texto; um toque pula depois que ela terminou de aparecer
    say(text, voice) {
      text = UI.fmt(text); this.msg = text; this.msgShown = 0;
      if (voice && Game.settings.voice) Voice.say(text);
      const s = { done: false };
      return new Promise(res => {
        s.end = () => { if (s.done) return; s.done = true; if (this.sayW === s) this.sayW = null; res(); };
        this.sayW = s;
        Tween.wait(Math.min(1.4, 0.45 + text.length * 0.022), s.end);
      });
    },
    // faixa curta com o nome do golpe (não espera)
    setTag(text, col) { this.tag = { text: UI.fmt(text), t: 0, col: col || '#ffffff' }; },
    // texto grande com efeito elástico (Perfeito!, Combo!, Super eficaz!, Cedo!, Quase!)
    pop(x, y, text, color, scale = 3) {
      const w = Font.width(text) * scale;
      x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
      for (let i = this.nums.length - 1; i >= 0; i--) if (this.nums[i].pop && Math.abs(this.nums[i].y - y) < 14) this.nums.splice(i, 1);
      this.nums.push({ x, y, text, color, t: 0, vy: 0, oy: 0, pop: scale, life: 70 });
    },
    // fraqueza declarada no inimigo (e.weak); Friozão sem o campo: fogo
    weakOf(e) { return e ? (e.weak || (e.type === 'friozao' ? 'fogo' : null)) : null; },
    multVs(elem, e) {
      let m = Data.elemMult(elem, e.elem);
      if (elem && this.weakOf(e) === elem) m = Math.max(m, 1.5);
      if (e.type === 'chuvisca' && elem === 'sol') m = 1.5;
      return m;
    },
    // ---------- Turno da heroína ----------
    async playerPhase() {
      const P = Game.p, h = this.hero;
      h.defending = false;
      if (this.turn > 1 && this.turn % 2 === 1) h.stars = Math.min(5, h.stars + 1);
      if (h.sleep > 0) {
        h.sleep--; if (h.sleep === 0 || Math.random() < 0.35) { h.sleep = 0; await this.say('Você acordou!'); }
        else { await this.say('Zzz... você está dormindo.'); return; }
      }
      let act;
      if (this.auto) { this.msg = ''; await wait(0.35); act = this.autoPick(); }
      else act = await this.chooseAction();
      if (act.kind === 'auto') { act = this.autoPick(); }
      await this.doAction(act);
    },
    chooseAction() {
      return new Promise(res => { this.ui = 'menu'; this.msg = ''; this.tapLock = Math.max(this.tapLock, 0.15); this.pick = a => { this.ui = 'none'; res(a); }; });
    },
    autoPick() {
      const P = Game.p, h = this.hero, st = this.st;
      const btns = this.menuButtons();
      if (btns.includes('conversar')) return { kind: (this.talkCount || 0) >= 2 ? 'hug' : 'talk' };
      const targets = this.alive();
      const visible = targets.filter(e => !e.hidden);
      const real = visible.filter(e => !e.decoy);
      // cura
      const hpk = P.hp / st.maxhp;
      if (hpk < 0.35) {
        if (P.skills.includes('cura') && h.stars >= 2) return { kind: 'skill', id: 'cura' };
        const food = ['pao', 'maca'].find(i => P.bag[i] > 0); if (food) return { kind: 'item', id: food };
      }
      if ((h.sleep || h.poison) && P.bag.antidoto > 0 && hpk < 0.6) return { kind: 'item', id: 'antidoto' };
      // todos escondidos: defende e junta estrela
      if (!visible.length) return { kind: 'defend' };
      let target = real.find(e => this.isWeak(e)) || real.find(e => e.shiny) || real.slice().sort((a, b) => a.hp - b.hp)[0] || visible[0];
      // inimigo carregando: defender
      if (targets.some(e => e.charging && !e.stunned)) return { kind: 'defend' };
      // fraqueza declarada (ex.: Friozão e fogo): golpe do elemento certo
      const wk = this.weakOf(target);
      const wkSkill = wk ? P.skillSlots.filter(id => Data.SKILLS[id].elem === wk && Data.SKILLS[id].power && Data.SKILLS[id].cost <= h.stars).sort((a, b) => this.estimate(b, target) - this.estimate(a, target))[0] : null;
      // chefe que junta forças (Friozão): guarda uma estrela para a hora em que ele junta neve
      const reserve = wkSkill && 'gathering' in target && !target.gathering && h.stars < Data.SKILLS[wkSkill].cost * 2;
      if (wkSkill && !reserve && (target.gathering || !this.canDupla())) return { kind: 'skill', id: wkSkill, target };
      // barra de estrelas cheia: Ataque em Dupla com o Pipoca
      if (this.canDupla()) return { kind: 'dupla', target };
      if ((wk && st.elem === wk) || reserve) return { kind: 'attack', target };
      if (target.shell) { // casco: espera ou usa golpe mágico
        const sk = this.bestSkill(target, true); if (sk) return { kind: 'skill', id: sk.id, target };
        return { kind: 'defend' };
      }
      // inimigos que só sentem o elemento certo (Golem de Cristal): golpe eficaz ou junta estrela
      if (target.ai[0] === 'boss_golem') {
        const eff = this.bestSkill(target);
        if (eff && Data.elemMult(Data.SKILLS[eff.id].elem, target.elem) > 1) return { kind: 'skill', id: eff.id, target };
        if (Data.elemMult(st.elem, target.elem) > 1) return { kind: 'attack', target };
        return { kind: 'defend' };
      }
      const sk = this.bestSkill(target);
      const atkDmg = this.estimate(null, target);
      if (sk && sk.dmg > atkDmg * 1.15) return { kind: 'skill', id: sk.id, target };
      if (target.shieldElem && atkDmg < this.estimate(null, Object.assign({}, target, { shieldElem: null })) * 0.5) return { kind: 'defend' };
      return { kind: 'attack', target };
    },
    // multiplicador de elemento contra o alvo, contando o escudo de elemento
    elemVs(elem, t) {
      if (t.shieldElem) return elem && Data.elemMult(elem, t.shieldElem) > 1 ? Math.max(1, Data.elemMult(elem, t.elem)) : 0.3;
      return this.multVs(elem, t);
    },
    estimate(skillId, target) {
      const st = this.st; const atk = st.atk * (this.hero.buffT > 0 ? 1.3 : 1);
      if (!skillId) { const W2 = Data.WEAPON_TYPES[st.wtype] || { atk: 1, acc: 1 }; return (atk - target.def / 2) * this.elemVs(st.elem, target) * (W2.acc || 1); }
      const s = Data.SKILLS[skillId]; const mag = (Data.WEAPON_TYPES[st.wtype] || { magic: 1 }).magic || 1;
      return (atk * s.power / 10 * mag - target.def / 2) * this.elemVs(s.elem, target) * (s.hits || 1);
    },
    bestSkill(target, magicOnly) {
      const P = Game.p, h = this.hero; let best = null;
      for (const id of P.skillSlots) {
        const s = Data.SKILLS[id]; if (!s.power || s.cost > h.stars) continue;
        const dmg = this.estimate(id, target);
        if (!best || dmg > best.dmg) best = { id, dmg };
      }
      return best;
    },
    // fraqueza visível: tonto, cansado ou com a guarda aberta
    isWeak(e) { return !!e && !e.dead && !e.removed && !e.decoy && !e.hidden && (e.stunned > 0 || e.tired > 0 || (e.ai[0] === 'boss_pinca' && e.charging)); },
    canDupla() { return !!Game.p.flags.pipoca && this.hero.stars >= 5 && this.menuButtons().includes('lutar') && !this.opts.noDupla; },
    async doAction(act) {
      const P = Game.p, h = this.hero, st = this.st;
      const targets = this.alive();
      let target = act.target || targets.find(e => !e.hidden) || targets[0];
      if (act.kind === 'attack') {
        if (!this.auto && targets.length > 1 && !act.target) target = await this.chooseTarget();
        await this.heroAttack(target, null);
      } else if (act.kind === 'dupla') {
        if (!this.auto && targets.length > 1 && !act.target) target = await this.chooseTarget();
        await this.duplaAttack(target);
      } else if (act.kind === 'skill') {
        const s = Data.SKILLS[act.id];
        h.stars -= s.cost;
        if (s.heal) { this.setTag(s.name + '!', '#9aff8a'); await wait(0.25); Audio.sfx('heal'); h.pose = 'attack'; this.healFx(); const v = Math.round(st.maxhp * s.heal); P.hp = Math.min(st.maxhp, P.hp + v); this.num(this.heroPos().x, this.heroPos().y - 40, v, '#5ad04a', '+'); this.sparkle(this.heroPos().x, this.heroPos().y - 30, ['#9aff8a', '#ffffff']); await wait(0.6); h.pose = 'idle'; return; }
        if (s.buff) { this.setTag('Coragem! Mais força!', '#ff8a5a'); await wait(0.25); Audio.sfx('magic'); h.pose = 'win'; this.auraFx(['#ff8a5a', '#ffe060', '#ffffff']); h.buffT = 3; this.sparkle(this.heroPos().x, this.heroPos().y - 30, ['#ff8a5a', '#ffe060']); await wait(0.6); h.pose = 'idle'; return; }
        if (!this.auto && targets.length > 1 && !act.target) target = await this.chooseTarget();
        await this.heroAttack(target, act.id);
      } else if (act.kind === 'item') {
        const it = Data.ITEMS[act.id]; P.bag[act.id]--; if (P.bag[act.id] <= 0) delete P.bag[act.id];
        this.setTag(it.name + '!', '#f0c040'); await wait(0.25);
        if (it.heal) { const v = Math.min(st.maxhp - P.hp, it.heal); P.hp += v; Audio.sfx('heal'); this.healFx(); this.num(this.heroPos().x, this.heroPos().y - 40, it.heal, '#5ad04a', '+'); }
        if (it.stars) { h.stars = Math.min(5, h.stars + it.stars); Audio.sfx('star'); }
        if (it.cure) { h.sleep = 0; h.poison = 0; }
        if (it.revive) { h.feather = true; await this.say('A pena vai te proteger!'); }
        await wait(0.4);
      } else if (act.kind === 'defend') {
        h.defending = true; h.stars = Math.min(5, h.stars + 1); Audio.sfx('block');
        const hp = this.heroPos(); this.ringFx(hp.x, hp.y - 40, '#8ad8ff', 0.35, 34);
        this.setTag('Defender! +1 estrela', '#8ad8ff'); this.pop(hp.x, hp.y - 96, '+1', '#ffd84a', 2);
        await wait(0.5);
      } else if (act.kind === 'flee') {
        if (this.boss) { await this.say('Não dá para fugir dessa luta!'); return; }
        const ok = st.agi >= Math.max(...targets.map(e => e.agi)) || Math.random() < 0.7;
        if (ok) { Audio.sfx('back'); Tween.to(h, { x: -110 }, 0.35, 'inQuad'); await this.say('Você fugiu!'); await this.finish('flee'); }
        else await this.say('Não conseguiu fugir!');
      } else if (act.kind === 'talk' || act.kind === 'hug') {
        if (act.kind === 'talk') this.talkCount = (this.talkCount || 0) + 1;
        if (this.opts.special) await this.opts.special(this, act);
      }
    },
    chooseTarget() {
      return new Promise(res => {
        const list = this.alive();
        if (list.length === 1) return res(list[0]);
        this.ui = 'target'; this.targetSel = 0; this.msg = 'Toque no alvo!';
        this.pickTarget = e => { this.ui = 'none'; res(e); };
      });
    },
    // ---------- Ataque da heroína ----------
    async heroAttack(target, skillId) {
      const P = Game.p, h = this.hero, st = this.st;
      const s = skillId ? Data.SKILLS[skillId] : null;
      const wt = Data.WEAPON_TYPES[st.wtype] || { name: 'Espada', atk: 1, acc: 1, magic: 1 };
      const wtype = Data.WEAPON_TYPES[st.wtype] ? st.wtype : 'espada';
      this.msg = '';
      this.setTag(s ? s.name + '!' : (WEAPON_TAG[st.wtype] || WEAPON_TAG[wtype] || 'Ataque!'), s && s.elem && ELEM_COL[s.elem] ? ELEM_COL[s.elem][1] : '#ffd84a');
      const melee = s ? !s.elem : wtype !== 'varinha';
      if (melee) await this.dashTo(target, wtype);
      else { h.pose = 'attack'; Tween.to(h, { x: 14 }, 0.12); await wait(0.12); }
      // timing: o anel encolhe enquanto ela prepara o golpe e fecha no impacto
      let ring = null;
      if (!this.auto) {
        h.pose = 'windup';
        ring = this.ringPrompt(target, { lead: this.leadTime(s, skillId, wtype, target) });
        await ring.go;
      }
      const hits = s && s.hits ? s.hits : 1;
      let timing = 'none';
      for (let k = 0; k < hits; k++) {
        if (target.dead) break;
        timing = await this.strike(target, s, skillId, wt, wtype, k ? timing : 'none', k, 1, k === 0 && ring ? ring.result : null);
      }
      // combo de timing: acertou o anel perfeito? um anel menor dá um segundo golpe (sem texto novo)
      if (!s && timing === 'perfect' && !this.auto && !target.dead && target.hp > 0 && !target.hidden) {
        h.pose = 'windup';
        const t2 = await this.ringPrompt(target, { dur: 0.5, small: true }).result;
        if (t2 === 'perfect') { Audio.sfx('star'); this.pop(target.x, target.ty - 66, 'Combo!', '#ff8ad8', 3); await this.strike(target, null, null, wt, wtype, 'combo', 0, 0.7); }
      }
      h.pose = 'idle'; Tween.to(h, { x: 0, y: 0, s: 1 }, 0.22, 'outQuad'); await wait(0.14);
      if (target.hp <= 0 && !target.dead) await this.defeatEnemy(target);
      // reações de chefe ao dano
      if (this.onHit) await this.onHit(target);
      if (target.decoy && target.dead) { await this.say('Era de mentira! Ele soltou esporos em você!'); const d = Math.max(1, Math.round(this.st.maxhp * 0.08)); Game.p.hp = Math.max(1, Game.p.hp - d); this.num(this.heroPos().x, this.heroPos().y - 50, d, '#ff6a6a'); sfxNew('hurt', 'hit'); }
    },
    // segundos entre o início da animação e o impacto
    leadTime(s, id, wtype, target) {
      if (!s) return WEAPON_LEAD[wtype] || 0.05;
      if (!s.elem) return WEAPON_LEAD.machado;
      if (s.elem === 'fogo') return id === 'fogueira' ? 0.36 : 0.3;
      if (s.elem === 'agua') { if (id === 'redemoinho') return 0.3; const x0 = this.heroPos().x - 20, span = W + 40 - x0; return clamp01((target.x - x0) / span) * 0.7; }
      if (s.elem === 'planta') return 0.32;
      return 0.28;
    },
    // um golpe: animação até o impacto, depois dano, tremor e hitstop. gate = resultado do anel (chega no impacto)
    async strike(target, s, skillId, wt, wtype, timing, k, scale, gate) {
      const h = this.hero, st = this.st;
      if (target.hidden) {
        if (s) await this.skillAnim(skillId, s, target, k); else await this.weaponAnim(wtype, target);
        if (gate) await gate;
        Audio.sfx('miss'); this.num(target.x, target.ty - 40, 'Escondido!', '#ffffff'); await wait(0.35); return 'none';
      }
      const anim = (s ? await this.skillAnim(skillId, s, target, k) : await this.weaponAnim(wtype, target)) || {};
      if (gate) timing = await gate;
      const acc = s ? 0.95 : wt.acc;
      let miss = false;
      if (target.ai.includes('evasive') && !s && Math.random() < 0.3 && timing !== 'perfect') miss = true;
      else if (Math.random() > acc && timing !== 'perfect' && !this.missedLast) { this.missedLast = true; miss = true; }
      if (miss) { Audio.sfx('miss'); target.rec = -0.8; Tween.to(target, { rec: 0 }, 0.3); this.num(target.x, target.ty - 40, 'Errou!', '#ffffff'); await wait(0.4); return timing; }
      this.missedLast = false;
      const elem = s ? s.elem : st.elem;
      const power = s ? s.power * (wt.magic || 1) : 10;
      let atk = st.atk * (h.buffT > 0 ? 1.3 : 1) * (h.courage ? 1.25 : 1);
      const mult = this.multVs(elem, target);
      const tmul = timing === 'perfect' ? 1.5 : 1;
      let dmg = Math.max(1, Math.round((atk * power / 10 - target.def / 2) * mult * tmul * scale * (0.9 + Math.random() * 0.2)));
      if (target.tired) dmg = Math.round(dmg * 1.5);
      if (target.shieldElem) {
        if (elem && Data.elemMult(elem, target.shieldElem) > 1) this.breakShield(target);
        else { dmg = Math.max(1, Math.round(dmg * 0.3)); this.num(target.x, target.ty - 64, 'Escudo!', '#8ad8ff'); }
      }
      if (target.shell) dmg = Math.max(1, Math.round(dmg / 3));
      if (target.stunned) dmg *= 2;
      if (target.decoy) dmg = target.hp;
      this.fx(elem, target);
      if (timing === 'perfect') Audio.sfx('crit');
      else if (elem && s) Audio.sfx({ fogo: 'fire', agua: 'water', planta: 'leaf', sol: 'light' }[elem] || 'hit');
      else sfxNew('hit_' + (wtype === 'madeira' ? 'espada' : wtype), 'hit');
      if (timing === 'perfect') { Audio.sfx('perfect'); this.pop(target.x, target.ty - 66, 'Perfeito!', '#ffd84a', 3); h.stars = Math.min(5, h.stars + 1); }
      // eficácia anunciada no impacto, antes do PUF
      if (mult > 1 && !target.decoy && !target.shieldElem) this.pop(target.x, target.ty - 6, 'Super eficaz!', '#ff8a5a', timing === 'perfect' ? 2 : 2.5);
      else if (mult < 1 && !target.shieldElem) this.num(target.x, target.ty - 60, 'Pouco eficaz', '#b0a8c0');
      if (target.shell) this.num(target.x, target.ty - 60, 'Casco!', '#8ad8ff');
      const weak = this.isWeak(target);
      this.damageEnemy(target, dmg, timing === 'perfect', mult);
      if (st.wtype === 'martelo' && Math.random() < 0.15 && !target.boss) { target.stunned = 1; this.num(target.x, target.ty - 70, 'Tonto!', '#ffffff'); }
      if (timing === 'perfect' || anim.strong || mult > 1 || weak) await this.hitStop(anim.heavy || weak ? 9 : 6);
      await wait(mult > 1 ? 0.4 : 0.24);
      return timing;
    },
    breakShield(e) {
      e.shieldElem = null; e.shieldT = 0; e.tired = 2;
      Audio.sfx('crit'); Engine.flash = 0.35; Engine.flashColor = '#ffffff';
      Gfx.Particles.burst(e.x, e.ty - 24, 22, { colors: ['#ffffff', '#bfe8ff', '#8ad8ff'], speed: 2.6, life: 30, drag: 0.92, size: 2 });
      this.num(e.x, e.ty - 80, 'Quebrou!', '#8ad8ff');
    },
    hitStop(frames) { this.hitstop = frames; return wait(frames / 60); },
    // a heroína corre até o inimigo (fica um pouco menor: está mais longe da câmera)
    async dashTo(target, wtype) {
      const h = this.hero; h.pose = 'windup';
      const reach = wtype === 'lanca' ? 86 : 60;
      const hp = this.heroPos();
      Gfx.Particles.burst(hp.x, hp.y, 8, { colors: ['#e8dcc8', '#c8b898'], speed: 1.2, life: 18, angle: Math.PI, spread: 1.2, size: 2 });
      Tween.to(h, { x: target.x - reach - BASE_X, y: target.ty + 30 - BASE_Y, s: 0.86 }, 0.2, 'outQuad');
      await wait(0.2);
    },
    weaponColor() {
      const a = Game.p.equip.arma;
      if (a && a.elem && ELEM_COL[a.elem]) return ELEM_COL[a.elem][1];
      return a && Hero.MATERIALS[a.mat] ? Hero.MATERIALS[a.mat].ramp[1] : '#e8d8b0';
    },
    // golpe da arma: cada tipo tem seu arco; resolve no momento do impacto
    async weaponAnim(wtype, target) {
      const h = this.hero, cx = target.x, cy = target.ty - 24, col = this.weaponColor();
      if (wtype === 'machado') {
        h.pose = 'strike';
        this.addFx(0.34, (ctx, t) => {
          const k = t / 0.34, head = -Math.PI * 0.6 + k * Math.PI * 3.2;
          ctx.globalAlpha = 1 - clamp01((k - 0.7) / 0.3); ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) { ctx.strokeStyle = i ? col : '#ffffff'; ctx.lineWidth = 6 - i * 2; ctx.beginPath(); ctx.ellipse(cx, cy, 30, 17, -0.2, head - 1.3 - i * 0.5, head - i * 0.5); ctx.stroke(); }
          ctx.globalAlpha = 1;
        });
        await wait(0.13); return { strong: true };
      }
      if (wtype === 'martelo') {
        Tween.to(h, { y: h.y - 9 }, 0.1, 'outQuad'); await wait(0.1);
        h.pose = 'strike'; Tween.to(h, { y: h.y + 9 }, 0.06, 'inQuad');
        this.addFx(0.18, (ctx, t) => {
          const k = t / 0.18, a0 = -2.2, head = a0 + 2.7 * clamp01(k * 1.8);
          ctx.globalAlpha = 1 - clamp01((k - 0.6) / 0.4); ctx.lineCap = 'round';
          ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx - 16, cy - 2, 30, Math.max(a0, head - 1.6), head); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx - 16, cy - 2, 32, Math.max(a0, head - 1.4), head); ctx.stroke();
          ctx.globalAlpha = 1;
        });
        await wait(0.06);
        // tremor: onda de choque no chão e poeira
        Engine.shake = 11;
        this.addFx(0.4, (ctx, t) => { const k = t / 0.4; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, target.ty + 1, 8 + k * 56, 2 + k * 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; });
        Gfx.Particles.burst(cx, target.ty, 16, { colors: ['#e8dcc8', '#b8a888', '#ffffff'], speed: 2.4, life: 26, angle: -Math.PI / 2, spread: 2.6, g: 0.12, size: 2 });
        return { strong: true, heavy: true };
      }
      if (wtype === 'lanca') {
        h.pose = 'thrust'; Tween.to(h, { x: h.x + 16 }, 0.07, 'outQuad');
        const hp = this.heroPos(), x0 = hp.x + 16, y0 = hp.y - 58;
        this.addFx(0.24, (ctx, t) => {
          const k = t / 0.24, hd = clamp01(k * 2.2), tl = clamp01(k * 2.2 - 0.7);
          ctx.globalAlpha = 1 - clamp01((k - 0.6) / 0.4);
          for (let i = -1; i <= 1; i++) {
            const ox = i * 3, oy = -i * 5;
            ctx.strokeStyle = i ? col : '#ffffff'; ctx.lineWidth = i ? 2 : 3; ctx.beginPath();
            ctx.moveTo(x0 + ox + (cx - x0) * tl, y0 + oy + (cy - y0) * tl); ctx.lineTo(x0 + ox + (cx - x0) * hd, y0 + oy + (cy - y0) * hd); ctx.stroke();
          }
          if (k > 0.3) drawStar(ctx, cx, cy, 6 + (1 - k) * 8, k * 3, '#ffffff');
          ctx.globalAlpha = 1;
        });
        await wait(0.07); return {};
      }
      if (wtype === 'varinha') {
        h.pose = 'attack'; Audio.sfx('magic');
        const hp = this.heroPos(), a = Game.p.equip.arma;
        await this.projectile(hp.x + 26, hp.y - 72, cx, cy, 0.24, a && a.elem && ELEM_COL[a.elem] ? ELEM_COL[a.elem] : ['#ffffff', '#ff9ae8', '#d06ac8'], 4, 14);
        this.ringFx(cx, cy, '#ff9ae8', 0.25, 20);
        return {};
      }
      // espada (e de madeira): corte em meia-lua
      h.pose = 'strike';
      this.addFx(0.22, (ctx, t) => {
        const k = t / 0.22, a0 = -2.5, a1 = 0.9, head = a0 + (a1 - a0) * clamp01(k * 1.7), tail = a0 + (a1 - a0) * clamp01(k * 1.7 - 0.55);
        ctx.globalAlpha = 1 - clamp01((k - 0.6) / 0.4); ctx.lineCap = 'round';
        ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx - 6, cy + 2, 26, tail, head); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx - 6, cy + 2, 28, tail, head); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      await wait(0.05); return {};
    },
    // golpes especiais: animação própria por elemento; resolve no impacto
    async skillAnim(id, s, target, k) {
      const h = this.hero, cx = target.x, cy = target.ty - 24, hp = this.heroPos();
      if (!s.elem) { return this.weaponAnim('machado', target); } // Giro Duplo
      h.pose = 'attack';
      const C = ELEM_COL[s.elem] || ELEM_COL.sol;
      if (s.elem === 'fogo') {
        const big = id === 'fogueira';
        Audio.sfx('fire');
        await this.projectile(hp.x + 24, hp.y - 70, cx, cy, big ? 0.36 : 0.3, C, big ? 8 : 5, 22);
        this.ringFx(cx, cy, '#ff9a2a', 0.3, big ? 40 : 26); Engine.flash = 0.3; Engine.flashColor = '#ffb050'; Engine.shake = big ? 9 : 5;
        if (big) for (let i = 0; i < 3; i++) this.flameFx(cx - 18 + i * 18, target.ty + 2, 0.45 + i * 0.08);
        return { strong: big };
      }
      if (s.elem === 'agua') {
        Audio.sfx('water');
        if (id === 'redemoinho') {
          this.addFx(0.6, (ctx, t) => {
            const kk = t / 0.6; ctx.globalAlpha = 1 - clamp01((kk - 0.75) / 0.25); ctx.lineCap = 'round';
            for (let i = 0; i < 4; i++) { const r = 8 + i * 7, a = t * 14 + i * 1.6, yy = target.ty - 6 - i * 10 * clamp01(kk * 2); ctx.strokeStyle = i % 2 ? C[1] : C[0]; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, yy, r, r * 0.35, 0, a, a + 3.6); ctx.stroke(); }
            ctx.globalAlpha = 1;
          }, f => { if (Engine.frame % 2) Gfx.Particles.add({ x: cx + (Math.random() - 0.5) * 30, y: target.ty - Math.random() * 40, vy: -1.2, life: 18, color: C[Math.random() * 2 | 0], size: 2 }); });
          await wait(0.3); Engine.shake = 7; return { strong: true };
        }
        // onda que atravessa a tela
        const dur = 0.7, x0 = hp.x - 20, span = W + 40 - x0, imp = clamp01((cx - x0) / span) * dur;
        const baseAt = xx => Math.round(BASE_Y + (target.ty + 8 - BASE_Y) * clamp01((xx - x0) / Math.max(1, cx - x0)));
        this.addFx(dur, (ctx, t) => {
          const crest = x0 + span * (t / dur);
          for (let xx = Math.max(0, Math.floor(crest - 150)); xx < Math.min(W, crest); xx += 3) {
            const env = 1 - (crest - xx) / 150, hgt = 46 * env * env + 4, base = baseAt(xx);
            const top = Math.round(base - hgt - Math.sin(xx * 0.15 + t * 12) * 3);
            ctx.fillStyle = env > 0.6 ? C[1] : C[2]; ctx.fillRect(xx, top, 3, base - top);
            ctx.fillStyle = C[0]; ctx.fillRect(xx, top, 3, 2);
          }
        }, f => { const crest = x0 + span * (f.t / dur); if (crest > 0 && crest < W) Gfx.Particles.add({ x: crest, y: baseAt(crest) - 48 + Math.random() * 10, vx: 1 + Math.random(), vy: -1.5 - Math.random(), g: 0.15, life: 20, color: '#ffffff', size: 2 }); });
        await wait(imp); Engine.shake = 5; return {};
      }
      if (s.elem === 'planta') {
        Audio.sfx('leaf');
        const big = id === 'floresta', n = big ? 5 : 3, grow = 0.32, dur = 0.8;
        this.addFx(dur, (ctx, t) => {
          const g = t < grow ? t / grow : t > dur - 0.25 ? (dur - t) / 0.25 : 1;
          for (let i = 0; i < n; i++) {
            const bx = cx + (i - (n - 1) / 2) * (big ? 11 : 13), by = target.ty + 3, hh = (big ? 52 : 42) * g;
            for (let yy = 0; yy < hh; yy += 3) {
              const xx = Math.round(bx + Math.sin(yy * 0.16 + i * 2 + t * 4) * 6 * (yy / 40));
              ctx.fillStyle = yy % 6 ? C[2] : C[1]; ctx.fillRect(xx - 1, by - yy, 3, 3);
              if (yy % 12 === 9) { ctx.fillStyle = C[1]; ctx.fillRect(xx + (i % 2 ? 2 : -5), by - yy, 4, 2); }
            }
          }
          if (big) { ctx.fillStyle = '#5a3a24'; for (let i = -3; i <= 3; i++) ctx.fillRect(cx + i * 9 - 3, target.ty + 2 + (i & 1), 6, 2); }
        });
        await wait(grow); Engine.shake = big ? 7 : 4; return { strong: big };
      }
      if (s.elem === 'sol' && id !== 'estrelas') {
        Audio.sfx('light');
        const dur = 0.7, imp = 0.26;
        this.addFx(dur, (ctx, t) => {
          if (t < imp) { const yy = (target.ty - 10) * (t / imp); ctx.fillStyle = Math.floor(t * 40) % 2 ? '#ffffff' : '#fff6a0'; ctx.fillRect(cx - 1, 0, 2, yy); return; }
          const w2 = (6 + 24 * clamp01((t - imp) / 0.08)) * (1 - clamp01((t - dur + 0.2) / 0.2));
          ctx.globalAlpha = 0.5; ctx.fillStyle = C[2]; ctx.fillRect(Math.round(cx - w2 / 2), 0, Math.round(w2), target.ty + 4);
          ctx.globalAlpha = 0.85; ctx.fillStyle = C[1]; ctx.fillRect(Math.round(cx - w2 * 0.3), 0, Math.round(w2 * 0.6), target.ty + 4);
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(cx - w2 * 0.14), 0, Math.max(1, Math.round(w2 * 0.28)), target.ty + 4);
          ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(cx, target.ty + 2, w2 * 1.3, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }, f => { if (f.t > imp && Engine.frame % 2) Gfx.Particles.add({ x: cx + (Math.random() - 0.5) * 30, y: target.ty, vy: -1.5 - Math.random(), life: 22, color: Math.random() < 0.5 ? '#ffffff' : '#ffe870', size: 2 }); });
        await wait(imp); Engine.flash = 0.6; Engine.flashColor = '#fff6c0'; Engine.shake = 8; return { strong: true };
      }
      // Chuva de Estrelas: cada golpe é uma estrela caindo do céu
      Audio.sfx('star');
      const sx = cx - 90 + k * 26, sy = -14, dur = 0.3;
      this.addFx(dur, (ctx, t) => {
        const q = t / dur;
        for (let i = 3; i >= 0; i--) { const qq = Math.max(0, q - i * 0.07); ctx.globalAlpha = 1 - i * 0.25; drawStar(ctx, sx + (cx - sx) * qq, sy + (cy - sy) * qq, 7 - i, t * 10, i ? '#ffe870' : '#ffffff'); }
        ctx.globalAlpha = 1;
      });
      await wait(dur);
      this.ringFx(cx, cy, '#ffe870', 0.3, 28); Engine.shake = 6; Engine.flash = 0.2; Engine.flashColor = '#fff6c0';
      return { strong: k === 2 };
    },
    // ---------- Ataque em Dupla com o Pipoca ----------
    bestElem(t) {
      let best = null, bm = 0;
      for (const el of ['fogo', 'agua', 'planta', 'sol']) { const m = t.shieldElem ? (Data.elemMult(el, t.shieldElem) > 1 ? Math.max(1.01, this.multVs(el, t)) : 0) : this.multVs(el, t); if (m > bm) { bm = m; best = el; } }
      return { elem: best, mult: Math.max(1, bm) };
    },
    pipPos() {
      const ps = window.Creatures && Creatures.defs.pipoca ? Creatures.battle('pipoca', 0) : { width: 32, height: 32 };
      return { x: Math.round(BASE_X + 42 + ps.width / 2 + this.pip.x), y: Math.round(BASE_Y - 2 - ps.height / 2 + this.pip.y) };
    },
    async duplaAttack(target) {
      const P = Game.p, h = this.hero, st = this.st;
      h.stars = 0;
      this.msg = ''; this.tag = null;
      if (Game.settings.voice) Voice.say('Ataque em Dupla com o Pipoca!');
      Audio.sfx('magic');
      Tween.to(this, { cine: 1 }, 0.3);
      this.banner = { t: 0, text: 'ATAQUE EM DUPLA!' };
      Tween.to(this.pip, { x: -8, y: -40 }, 0.35, 'outBack');
      h.pose = 'win';
      await wait(0.4);
      const pp = this.pipPos(); this.sparkle(pp.x, pp.y, RAINBOW);
      Audio.sfx('star');
      await wait(0.35);
      this.banner = null;
      // Pipoca sopra um arco-íris enquanto a heroína corre e salta
      Audio.sfx('fire');
      this.projectile(pp.x, pp.y, target.x, target.ty - 24, 0.45, RAINBOW, 6, 34);
      await this.dashTo(target, 'espada');
      Tween.to(h, { y: h.y - 18 }, 0.12, 'outQuad'); await wait(0.12);
      h.pose = 'strike'; Tween.to(h, { y: h.y + 18 }, 0.08, 'inQuad');
      const cx = target.x, cy = target.ty - 24;
      this.addFx(0.4, (ctx, t) => {
        const k = t / 0.4, hd = clamp01(k * 2.5), a = 1 - clamp01((k - 0.6) / 0.4);
        ctx.globalAlpha = a; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { ctx.strokeStyle = RAINBOW[i]; ctx.lineWidth = 3; const o = (i - 2.5) * 2; ctx.beginPath(); ctx.moveTo(cx - 30 + o, cy - 30); ctx.lineTo(cx - 30 + o + 60 * hd, cy - 30 + 60 * hd); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + 30 + o, cy - 30); ctx.lineTo(cx + 30 + o - 60 * clamp01(hd * 1.2 - 0.2), cy - 30 + 60 * clamp01(hd * 1.2 - 0.2)); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      await wait(0.1);
      // impacto
      const be = this.bestElem(target);
      Engine.flash = 0.9; Engine.flashColor = '#ffffff'; Engine.shake = 13;
      Audio.sfx('crit'); Audio.sfx('light');
      for (let i = 0; i < 3; i++) this.ringFx(cx, cy, RAINBOW[i * 2], 0.4 + i * 0.1, 30 + i * 14);
      Gfx.Particles.burst(cx, cy, 40, { colors: RAINBOW, speed: 3.2, life: 40, drag: 0.93, size: 2 });
      const atk = st.atk * (h.buffT > 0 ? 1.3 : 1) * (h.courage ? 1.25 : 1);
      const mag = Math.max(1, (Data.WEAPON_TYPES[st.wtype] || {}).magic || 1);
      let dmg = Math.max(1, Math.round((atk * 3.2 * mag - target.def / 2) * be.mult * (0.95 + Math.random() * 0.1)));
      if (this.isWeak(target)) dmg = Math.round(dmg * 1.5);
      if (target.shieldElem) this.breakShield(target);
      if (target.decoy) dmg = target.hp;
      if (be.elem) this.fx(be.elem, target);
      if (be.mult > 1 && !target.decoy) this.pop(target.x, target.ty - 6, 'Super eficaz!', '#ff8a5a', 2.5);
      this.damageEnemy(target, dmg, true, be.mult);
      this.num(target.x, target.ty - 70, 'Dupla!', '#ffd84a');
      // respingo do arco-íris nos outros
      for (const o of this.alive()) if (o !== target && !o.hidden) { const m2 = this.bestElem(o).mult; this.damageEnemy(o, o.decoy ? o.hp : Math.max(1, Math.round(dmg * 0.4)), false, m2); }
      await this.hitStop(12);
      await wait(0.35);
      h.pose = 'idle'; Tween.to(h, { x: 0, y: 0, s: 1 }, 0.25, 'outQuad'); Tween.to(this.pip, { x: 0, y: 0 }, 0.3); Tween.to(this, { cine: 0 }, 0.3);
      await wait(0.3);
      for (const o of this.alive()) if (o.hp <= 0 && !o.dead) await this.defeatEnemy(o);
      if (this.onHit) await this.onHit(target);
      if (target.decoy && target.dead) { await this.say('Era de mentira! Mas a dupla é forte!'); }
      else if (!target.dead) { this.setTag('Que dupla incrível!', '#ffd84a'); await wait(0.3); }
    },
    damageEnemy(e, dmg, crit, mult) {
      e.hp = Math.max(0, e.hp - dmg); e.flash = 6;
      e.rec = crit ? 1.4 : 1; Tween.to(e, { rec: 0 }, 0.35, 'outQuad');
      Engine.shake = Math.max(Engine.shake, crit ? 6 : 3);
      this.num(e.x, e.ty - 36, dmg, crit ? '#ffd84a' : mult > 1 ? '#ff8a5a' : '#ffffff');
      if (mult > 1) { Engine.flash = Math.max(Engine.flash, 0.25); Engine.flashColor = '#ffffff'; }
    },
    async defeatEnemy(e) {
      e.dead = true;
      if (e.decoy) { Audio.sfx('back'); this.poof(e, ['#d0c8e8', '#ffffff']); this.puffFx(e); Tween.to(e, { alpha: 0 }, 0.3); await wait(0.3); e.removed = true; this.layout(); this.alive().forEach(o => Tween.to(o, { x: o.tx }, 0.3)); return; }
      e.hidden = false; e.hideK = 0; e.shieldElem = null; e.atkAnim = null;
      // libertação curta (menos de 1,2 s, qualquer toque pula): incha, PUF, fica colorido, pulinho feliz e sai saltitando
      let skipped = false, skipRes = null;
      this.freeSkip = () => { skipped = true; if (skipRes) skipRes(); };
      const sw = s => skipped ? Promise.resolve() : new Promise(r => { skipRes = r; Tween.wait(s, r); });
      Tween.to(e, { sq: 1 }, 0.12, 'outQuad');
      await sw(0.12);
      Audio.sfx('liberta');
      this.puffFx(e);
      this.poof(e, ['#b0a0d8', '#8a7ab8', '#e0d8f0']);
      this.num(e.x, e.ty - 54, 'PUF!', '#ffffff');
      Engine.flash = Math.max(Engine.flash, 0.2); Engine.flashColor = '#ffffff';
      e.freed = true; e.sq = -0.4; Tween.to(e, { sq: 0 }, 0.2, 'outBack');
      const P = Game.p;
      P.album[e.type] = (P.album[e.type] || 0) + 1;
      if (e.golden) { P.albumGold = P.albumGold || {}; P.albumGold[e.type] = 1; }
      this.poof(e, ['#ff8ac8', '#8ae8ff', '#ffe04a', '#9aff8a']);
      e.hop = 1;
      if (!e.boss) this.setTag(e.golden ? `${e.name} Dourado está livre!` : `${e.name} está livre!`, e.golden ? '#ffd84a' : '#9aff8a');
      e.jy = 0; Tween.to(e, { jy: -16 }, 0.1, 'outQuad', () => Tween.to(e, { jy: 0 }, 0.1, 'inQuad'));
      await sw(0.22);
      await new Promise(r => { skipRes = r; if (skipped) return r(); Tween.to(e, { x: W + 60 }, 0.55, 'inQuad', r); });
      e.removed = true; this.freeSkip = null;
    },
    // ---------- Pipoca ----------
    async pipocaPhase() {
      const P = Game.p; if (!P.flags.pipoca) return;
      this.pipT++; if (this.pipT % 3 !== 0) return;
      const st = this.st;
      if (P.hp < st.maxhp * 0.5) {
        this.setTag('Pipoca: pipoca quentinha!', '#f08a3a'); Audio.sfx('heal');
        Tween.to(this.pip, { y: -10 }, 0.12, 'outQuad', () => Tween.to(this.pip, { y: 0 }, 0.15, 'inQuad'));
        const v = Math.round(st.maxhp * 0.15); P.hp = Math.min(st.maxhp, P.hp + v); this.num(this.heroPos().x, this.heroPos().y - 40, v, '#5ad04a', '+');
        this.sparkle(this.heroPos().x + 40, this.heroPos().y - 30, ['#fff4c0', '#ffe080']);
        await wait(0.5);
      } else {
        const e = this.alive().find(x => x.shiny && !x.hidden) || this.alive().find(x => !x.hidden); if (!e) return;
        this.setTag('Pipoca: Atchim!', '#f08a3a'); Audio.sfx('sneeze');
        const fire = !!P.abilities.fogo;
        Tween.to(this.pip, { y: -10, x: 6 }, 0.1, 'outQuad', () => Tween.to(this.pip, { y: 0, x: 0 }, 0.18, 'inQuad'));
        const pp = this.pipPos();
        await this.projectile(pp.x + 6, pp.y - 4, e.x, e.ty - 22, 0.28, fire ? ELEM_COL.fogo : ELEM_COL.pipoca, 4, 26);
        const dmg = Math.max(1, Math.round(this.st.atk * (fire ? 0.9 : 0.5) * Data.elemMult(fire ? 'fogo' : null, e.elem)));
        this.fx(fire ? 'fogo' : 'pipoca', e); this.damageEnemy(e, e.decoy ? e.hp : dmg, false, 1);
        if (!e.boss && Math.random() < 0.3) { e.distracted = true; this.num(e.x, e.ty - 60, 'Distraído!', '#ffffff'); }
        await wait(0.4);
        if (e.hp <= 0 && !e.dead) await this.defeatEnemy(e);
      }
    },
    // ---------- Turno dos inimigos ----------
    // no máximo 2 inimigos agem entre os turnos da criança; chefes e quem está carregando têm prioridade, os outros revezam
    async enemyPhase() {
      const live = this.alive();
      for (const e of live) {
        if (e.tired > 0) e.tired--;
        if (e.shieldT > 0) { e.shieldT--; if (!e.shieldT && e.shieldElem) { e.shieldElem = null; Audio.sfx('back'); this.num(e.x, e.ty - 70, 'Escudo sumiu!', '#ffffff'); } }
      }
      this.rot = (this.rot || 0) + 1;
      const urgent = e => e.boss || e.charging || e.hidden || e.bomb >= 2;
      const others = live.filter(e => !urgent(e));
      const rotd = others.length ? others.slice(this.rot % others.length).concat(others.slice(0, this.rot % others.length)) : [];
      const pick = live.filter(urgent).concat(rotd);
      const cap = Math.max(2, live.filter(e => e.boss).length);
      const acting = new Set(pick.slice(0, cap));
      this.atkCount = 0;
      for (const e of live) {
        if (!acting.has(e)) continue;
        if (this.over) return;
        if (e.dead || e.removed) continue;
        e.turns++;
        if (e.distracted) { e.distracted = false; this.setTag(`${e.name} olha a pipoca...`); this.num(e.x, e.ty - 60, '?', '#ffffff'); await wait(0.5); continue; }
        if (e.stunned > 0) { e.stunned--; this.setTag(`${e.name} está tonto!`); this.num(e.x, e.ty - 60, 'Tonto!', '#ffd84a'); await wait(0.55); continue; }
        if (window.Bosses && Bosses[e.ai[0]]) { await Bosses[e.ai[0]](this, e); if (Game.p.hp <= 0) { await this.heroDown(); if (this.over) return; } continue; }
        await this.enemyAI(e);
        if (Game.p.hp <= 0) { await this.heroDown(); if (this.over) return; }
      }
    },
    // comportamentos novos: esconder-se e escudo de elemento (retorna true se usou o turno)
    async enemyTrick(e) {
      if (e.charging || e.shell) return false;
      if (e.beh === 'hide') {
        if (e.hidden) {
          e.hidden = false; Tween.to(e, { hideK: 0 }, 0.15, 'outQuad'); Audio.sfx('bump');
          Gfx.Particles.burst(e.x, e.ty, 14, { colors: ['#c8b898', '#e8dcc8'], speed: 2, life: 22, angle: -Math.PI / 2, spread: 2, g: 0.12, size: 2 });
          await this.say(`${e.name} pulou do esconderijo!`);
          await this.enemyHit(e, 1.3, 'SURPRESA', 'salto');
          if (!e.dead && Game.p.hp > 0) { e.tired = 1; await this.say('Ficou cansado! Agora é a hora!'); }
          return true;
        }
        if (e.turns % 3 === 2 && Math.random() < 0.75) {
          e.hidden = true; Tween.to(e, { hideK: 1 }, 0.3, 'inQuad'); Audio.sfx('push');
          Gfx.Particles.burst(e.x, e.ty, 12, { colors: ['#c8b898', '#e8dcc8'], speed: 1.6, life: 22, angle: -Math.PI / 2, spread: 2, g: 0.1, size: 2 });
          await this.say(`${e.name} se escondeu! Defenda e espere.`);
          return true;
        }
      }
      if (e.beh === 'shield' && !e.shieldUsed && e.turns >= 2 && counterOf(e.elem) && Math.random() < 0.6) {
        e.shieldUsed = true; e.shieldElem = e.elem; e.shieldT = 2; Audio.sfx('magic');
        this.ringFx(e.x, e.ty - 26, ELEM_COL[e.elem][1], 0.4, 36);
        await this.say(`${e.name} fez um escudo de ${ELEM_NAME[e.elem]}!`);
        await this.say(`Use ${ELEM_NAME[counterOf(e.elem)]} para quebrar!`);
        return true;
      }
      return false;
    },
    async enemyAI(e) {
      const ai = e.ai[0], P = Game.p;
      if (await this.enemyTrick(e)) return;
      if (ai === 'shell') {
        if (e.turns % 2 === 0 && !e.shell) { e.shell = true; Audio.sfx('block'); await this.say(`${e.name} se fechou no casco!`); return; }
        if (e.shell) { e.shell = false; await this.say(`${e.name} abriu o casco.`); }
      }
      if (ai === 'charge') {
        if (!e.charging && Math.random() < 0.45) { e.charging = true; Audio.sfx('magic'); await this.say(`${e.name} está preparando um golpe forte! Defenda!`); return; }
        if (e.charging) { e.charging = false; await this.enemyHit(e, 2.3, 'GOLPE FORTE'); return; }
      }
      if (ai === 'healer') {
        const hurt = this.alive().find(o => o !== e && o.hp < o.maxhp * 0.6) || (e.hp < e.maxhp * 0.5 ? e : null);
        if (hurt && Math.random() < 0.6) { const v = Math.round(hurt.maxhp * 0.3); hurt.hp = Math.min(hurt.maxhp, hurt.hp + v); Audio.sfx('heal'); this.num(hurt.x, hurt.ty - 40, v, '#5ad04a', '+'); this.sparkle(hurt.x, hurt.ty - 20, ['#9aff8a', '#ffffff']); await this.say(`${e.name} curou com bolhas!`); return; }
      }
      if (ai === 'sleep' && Math.random() < 0.3 && !this.hero.sleep) {
        await this.say(`${e.name} soltou pó de sono!`);
        if (Math.random() < (this.hero.defending ? 0.3 : 0.7)) { this.hero.sleep = 2; Audio.sfx('miss'); await this.say('Você ficou com sono...'); } else await this.say('Você resistiu!');
        return;
      }
      if (ai === 'steal_star' && this.hero.stars > 0 && Math.random() < 0.4) { this.hero.stars--; Audio.sfx('back'); await this.say(`${e.name} roubou uma estrela!`); return; }
      if (ai === 'buff') { e.buff *= 1.15; }
      if (ai === 'bomb') { e.bomb++; if (e.bomb >= 3) { await this.say(`${e.name} vai explodir!`); await this.enemyHit(e, 3, 'BUM'); e.hp = 0; await this.defeatEnemy(e); return; } }
      const twice = ai === 'double' && Math.random() < 0.3;
      await this.enemyHit(e, 1);
      if (twice && Game.p.hp > 0 && this.atkCount < 2) await this.enemyHit(e, 0.8, 'DE NOVO');
      if (ai === 'poison' && Math.random() < 0.35 && !this.hero.poison) { this.hero.poison = 3; await this.say('Você foi envenenad{o|a}!'); }
    },
    async enemyHit(e, power = 1, label, style) {
      const P = Game.p, h = this.hero, st = this.st;
      this.atkCount++;
      this.msg = '';
      this.setTag(label ? `${e.name}: ${label[0] + label.slice(1).toLowerCase()}!` : `${e.name} atacou!`, '#ff9a8a');
      // investida, salto, projétil ou raio do céu; aviso de 0,7 s com "!" e o impacto no fim do bloqueio
      const pre = this.auto ? 0.45 : 0.7;
      this.enemyAttackAnim(e, style || this.styleFor(e, label), pre);
      let block = 'none';
      if (!this.auto) block = await this.blockPrompt(pre, e);
      else await wait(pre);
      const anim = e.atkAnim;
      if (Math.random() > 0.9 && !this.missedEnemy) { this.missedEnemy = true; this.endEnemyAnim(e); Audio.sfx('miss'); this.num(this.heroPos().x, this.heroPos().y - 50, 'Errou!', '#ffffff'); await wait(0.4); return; }
      this.missedEnemy = false;
      const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
      let dmg = (e.atk * e.buff * 1.0 * power - st.def / 2 * (h.courage ? 1.25 : 1));
      dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2) * diff.taken));
      if (h.defending) dmg = Math.round(dmg * (0.5 - st.block));
      if (block === 'perfect') dmg = 0; else if (block === 'good') dmg = Math.round(dmg * 0.5);
      if (block === 'perfect') { Audio.sfx('block'); Audio.sfx('perfect'); this.pop(this.heroPos().x + 30, this.heroPos().y - 100, 'Perfeito!', '#8ad8ff', 3); }
      else if (block === 'good') { Audio.sfx('block'); this.pop(this.heroPos().x + 30, this.heroPos().y - 100, 'Bloqueou!', '#8ad8ff', 2); }
      else sfxNew('hurt', 'hit');
      dmg = Math.max(block === 'perfect' ? 0 : 1, dmg);
      P.hp = Math.max(0, P.hp - dmg);
      if (P.hp <= 0 && diff.saveFatal && !h.savedFatal) { P.hp = 1; h.savedFatal = true; }
      const hp = this.heroPos();
      if (anim && (anim.style === 'projetil' || anim.style === 'raio')) Gfx.Particles.burst(hp.x + 4, hp.y - 50, 16, { colors: anim.col, speed: 2.2, life: 24, drag: 0.92, size: 2 });
      if (anim && anim.style === 'raio') { Engine.flash = Math.max(Engine.flash, 0.5); Engine.flashColor = '#fff6a0'; }
      if (dmg > 0) {
        h.flash = 6; h.pose = 'hurt'; Engine.shake = power > 1.5 ? 8 : 4; this.num(hp.x, hp.y - 50, dmg, '#ff6a6a');
        h.kx = -10; Tween.to(h, { kx: 0 }, 0.3, 'outQuad');
        if (power > 1.5) await this.hitStop(6);
      } else if (h.defending || block !== 'none') this.ringFx(hp.x, hp.y - 40, '#8ad8ff', 0.3, 30);
      if (this.st.perks.thorns && dmg > 0) { const r = Math.max(1, Math.round(dmg * 0.25)); e.hp = Math.max(1, e.hp - r); this.num(e.x, e.ty - 36, r, '#ffffff'); }
      this.endEnemyAnim(e);
      await wait(0.45); h.pose = 'idle';
    },
    styleFor(e, label) {
      if (label && SKY_LABEL.includes(label)) return 'raio';
      if (label && PROJ_LABEL.includes(label)) return 'projetil';
      return STYLE_OF[e.type] || 'investida';
    },
    enemyAttackAnim(e, style, dur) {
      const hp = this.heroPos();
      const a = { style, p: 0, dx: (hp.x + 46 - e.x) * 0.85, dy: (hp.y - 8 - e.ty) * 0.85, col: ELEM_COL[e.elem] || ELEM_COL.nevoa, pts: null, x0: e.x - 10, y0: e.ty - 28, x1: hp.x + 4, y1: hp.y - 50 };
      if (style === 'raio') { a.pts = []; for (let y = 0; y < hp.y - 50; y += 12) a.pts.push(hp.x + (y ? (Math.random() - 0.5) * 18 : 0), y); a.pts.push(hp.x, hp.y - 50); }
      e.atkAnim = a; Tween.to(a, { p: 1 }, dur, 'linear');
      return a;
    },
    endEnemyAnim(e) {
      const a = e.atkAnim; if (!a) return;
      if (a.style === 'investida' || a.style === 'salto') Tween.to(a, { p: 0 }, 0.28, 'outQuad', () => { if (e.atkAnim === a) e.atkAnim = null; });
      else e.atkAnim = null;
    },
    atkOffset(a, out) {
      const p = a.p; out.x = 0; out.y = 0; out.j = 0;
      if (a.style === 'investida') { const k = p < 0.3 ? -(p / 0.3) * 0.15 : -0.15 + 1.15 * ((p - 0.3) / 0.7) ** 2; out.x = a.dx * k; out.y = a.dy * k; }
      else if (a.style === 'salto') { out.j = Math.sin(Math.PI * p) * 46; out.x = a.dx * p; out.y = a.dy * p - out.j; }
      else { out.x = -Math.sin(Math.min(1, p * 2) * Math.PI) * 5; }
      return out;
    },
    async heroDown() {
      const P = Game.p, h = this.hero;
      if (h.feather || P.bag.pena > 0) {
        if (!h.feather) { P.bag.pena--; if (P.bag.pena <= 0) delete P.bag.pena; }
        h.feather = false; P.hp = Math.round(this.st.maxhp * 0.5); Audio.sfx('heal');
        await this.say('A Pena de Fênix brilhou! Você levantou!'); return;
      }
      Audio.sfx('faint');
      await this.say('Você caiu...');
      if (this.boss) { const t = this.enemies.find(e => e.boss).type; P.losses[t] = (P.losses[t] || 0) + 1; }
      await this.finish('lose');
    },
    // ---------- Vitória ----------
    async victory() {
      const P = Game.p;
      Audio.stopMusic(); Audio.play('victory');
      setTimeout(() => { if (Audio.current() === 'victory') Audio.stopMusic(); }, 3200);
      const all = this.enemies.filter(e => !e.decoy);
      const xp = all.reduce((a, e) => a + e.xp, 0), coins = all.reduce((a, e) => a + e.coins, 0);
      P.coins += coins;
      const lvl0 = P.level, xp0 = P.xp;
      const ups = Game.gainXP(xp);
      // tesouros
      const drops = [];
      for (const e of all) {
        const luck = this.st.perks.lucky ? 0.1 : 0;
        if (e.boss) continue;
        const r = Math.random();
        if (r < 0.12 + luck) drops.push(Data.rollEquip(this.opts.region || 1, luck));
        else if (r < 0.35 + luck) drops.push(Data.rollConsumable(this.opts.region || 1));
        if (Math.random() < 0.08) drops.push('cristal');
      }
      this.ui = 'none'; this.msg = '';
      if (Game.settings.voice) Voice.say('Vitória!');
      await this.victoryScreen({ xp: P.xp - xp0 + (P.level > lvl0 ? this.xpSpan(lvl0, P.level) : 0), coins, drops, lvl0, xp0, lvl1: P.level, xp1: P.xp });
      await this.finish('win', async () => {
        if (ups.length) await WorldAPI.levelUps(ups);
        for (const d of drops) await WorldAPI.give(d);
      });
    },
    xpSpan(a, b) { let n = 0; for (let l = a; l < b; l++) n += Data.xpToNext(l); return n; },
    // tela de vitória: XP enchendo a barra, moedas pulando, itens girando
    victoryScreen(d) {
      return new Promise(res => {
        const n = Math.min(10, Math.max(1, Math.ceil(d.coins / 4)));
        const src = this.enemies.filter(e => !e.decoy);
        const coinsFly = [];
        for (let i = 0; i < n; i++) { const e = src[i % Math.max(1, src.length)]; coinsFly.push({ t0: 0.55 + i * 0.08, x0: e ? Math.min(W - 20, e.tx || e.x) : W * 0.7, y0: e ? e.ty - 20 : 90, got: false }); }
        const minT = 1.9 + d.drops.length * 0.35;
        this.vic = Object.assign(d, { t: 0, coinsFly, coinShown: 0, lvlShown: d.lvl0, minT, autoT: minT + (this.auto ? 0.9 : 5), res, done: false });
        this.hero.pose = 'win';
        Audio.sfx('win');
      });
    },
    updateVictory() {
      const v = this.vic; if (!v || v.done) return;
      v.t += 1 / 60;
      const h = this.hero;
      h.y = v.t < 1.4 ? -Math.abs(Math.sin(v.t * 9)) * 7 : 0;
      // moedas
      for (const c of v.coinsFly) if (!c.got && v.t > c.t0 + 0.45) { c.got = true; v.coinShown = Math.min(v.coins, v.coinShown + Math.ceil(v.coins / v.coinsFly.length)); Audio.sfx('item'); }
      if (v.t > 0.55 + v.coinsFly.length * 0.08 + 0.5) v.coinShown = v.coins;
      // níveis
      const lf = this.vicLevelFloat(v);
      if (Math.floor(lf) > v.lvlShown) { v.lvlShown = Math.floor(lf); Audio.sfx('levelup'); Engine.flash = 0.3; Engine.flashColor = '#fff6c0'; }
      // itens
      v.drops.forEach((dd, i) => { const ta = 1.5 + i * 0.35; if (v.t >= ta && v.t - 1 / 60 < ta) { Audio.sfx('chest'); this.sparkle(W / 2 - (v.drops.length - 1) * 22 + i * 44, 140, ['#ffe870', '#ffffff']); } });
      const tap = Input.pressed('a') || Input.anyTap();
      if ((v.t > v.minT && tap) || v.t > v.autoT) { v.done = true; h.y = 0; h.pose = 'idle'; v.res(); }
    },
    vicLevelFloat(v) {
      const a = v.lvl0 + v.xp0 / Data.xpToNext(v.lvl0), b = v.lvl1 + v.xp1 / Data.xpToNext(v.lvl1);
      const f = clamp01((v.t - 0.5) / 1.1), e = 1 - (1 - f) * (1 - f);
      return a + (b - a) * e;
    },
    drawVictory(ctx) {
      const v = this.vic; if (!v) return;
      const t = v.t;
      ctx.fillStyle = `rgba(20,16,40,${Math.min(0.35, t * 0.8)})`; ctx.fillRect(0, 0, W, H);
      // raios de luz girando atrás do título
      const by = Math.round(-30 + 52 * Ease.outBack(clamp01(t / 0.45)));
      ctx.globalAlpha = 0.25 * clamp01(t / 0.4); ctx.fillStyle = '#fff6a0';
      for (let i = 0; i < 8; i++) { const a = t * 0.8 + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(W / 2, by + 10); ctx.lineTo(W / 2 + Math.cos(a) * 140, by + 10 + Math.sin(a) * 140); ctx.lineTo(W / 2 + Math.cos(a + 0.22) * 140, by + 10 + Math.sin(a + 0.22) * 140); ctx.fill(); }
      ctx.globalAlpha = 1;
      const sc = 3 + (t < 0.6 ? Math.sin(t * 20) * 0.0 : 0);
      Font.drawCentered(ctx, 'VITÓRIA!', W / 2, by, Math.floor(t * 6) % 2 ? '#ffe04a' : '#ffffff', '#5a2a10', sc);
      if (t < 0.25) return;
      const k = clamp01((t - 0.25) / 0.25);
      const px = 86, py = Math.round(64 + (1 - k) * 30), pw = W - 172, ph = 96;
      ctx.globalAlpha = k;
      Gfx.panel(ctx, px, py, pw, ph, '#f0c040');
      // XP
      const lf = this.vicLevelFloat(v), lv = Math.floor(lf), frac = lf - lv;
      ctx.drawImage(UI.icon('estrela'), px + 8, py + 7);
      Font.draw(ctx, 'Nv ' + lv, px + 26, py + 8, UI.TEXT, UI.TEXT_SH);
      const bx = px + 62, bw = pw - 116;
      ctx.fillStyle = '#241a30'; ctx.fillRect(bx, py + 9, bw, 8);
      ctx.fillStyle = '#5ac8ff'; ctx.fillRect(bx + 1, py + 10, Math.round((bw - 2) * frac), 6);
      ctx.fillStyle = '#c8f0ff'; ctx.fillRect(bx + 1, py + 10, Math.round((bw - 2) * frac), 2);
      Font.draw(ctx, '+' + v.xp + ' XP', bx + bw + 6, py + 8, '#3a7ac8');
      if (lv > v.lvl0) Font.drawCentered(ctx, 'SUBIU DE NÍVEL!', px + pw / 2, py + 20, Math.floor(t * 8) % 2 ? '#ff8a3a' : '#e85a5a', '#fffaf0');
      // moedas
      ctx.drawImage(UI.icon('moeda'), px + 8, py + 34);
      Font.draw(ctx, '+' + v.coinShown + ' moedas', px + 26, py + 35, UI.TEXT, UI.TEXT_SH);
      // itens que caíram, girando
      if (v.drops.length) {
        v.drops.forEach((dd, i) => {
          const ta = 1.5 + i * 0.35; if (t < ta) return;
          const ix = Math.round(px + pw / 2 - (v.drops.length - 1) * 22 + i * 44), iy = py + 70;
          const pop = Math.min(1, (t - ta) / 0.2), sx = Math.cos((t - ta) * 5) * (0.6 + 0.4 * pop) * 2, ic = UI.itemIcon(dd);
          ctx.save(); ctx.translate(ix, iy - (1 - pop) * 10); ctx.scale(Math.abs(sx) < 0.15 ? 0.15 : sx, 2 * pop); ctx.drawImage(ic, -ic.width / 2, -ic.height / 2); ctx.restore();
          const nm = typeof dd === 'string' ? ((Data.ITEMS[dd] || {}).name || dd) : (dd.name || '');
          if (v.drops.length <= 2) Font.drawCentered(ctx, nm.length > 16 ? nm.slice(0, 15) + '.' : nm, ix, iy + 15, '#6a6080');
        });
      } else if (t > 1.4) Font.drawCentered(ctx, 'Muito bem!', px + pw / 2, py + 62, '#6a6080');
      ctx.globalAlpha = 1;
      // moedas voando
      const cx1 = px + 15, cy1 = py + 41;
      for (const c of v.coinsFly) {
        if (t < c.t0 || c.got) continue;
        const q = clamp01((t - c.t0) / 0.45), x = c.x0 + (cx1 - c.x0) * q, y = c.y0 + (cy1 - c.y0) * q - Math.sin(q * Math.PI) * 40;
        const w2 = Math.max(1, Math.round(Math.abs(Math.cos(t * 12 + c.t0 * 9)) * 5));
        ctx.fillStyle = '#7a4a10'; ctx.fillRect(Math.round(x - w2 / 2) - 1, Math.round(y - 3), w2 + 2, 7);
        ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(x - w2 / 2), Math.round(y - 2), w2, 5);
        ctx.fillStyle = '#fff6c0'; ctx.fillRect(Math.round(x - w2 / 2), Math.round(y - 2), 1, 2);
      }
      if (t > v.minT && Math.floor(t * 3) % 2) Font.drawCentered(ctx, 'Toque para continuar', W / 2, py + ph + 6, '#ffffff', '#241a30');
    },
    async finish(result, after) {
      if (this.over) return; this.over = true;
      Game.p.auto = this.auto;
      await wait(0.3);
      // fade
      this.fadeOut = 0; Tween.to(this, { fadeOut: 1 }, 0.35);
      await wait(0.36);
      Engine.pop();
      if (after) await after();
      Gfx.Particles.clear();
      this.resolve(result);
    },
    // ---------- Prompts de timing ----------
    // anel: devolve { go, result }. go = hora de começar a animação (fecha no impacto); result = 'perfect' | 'good' | 'none'
    ringPrompt(target, o = {}) {
      const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
      const win = (diff.window + (this.st.perks.crit ? 0.08 : 0)) * (o.small ? 1.3 : 1);
      const r = { t: 0, dur: o.dur || 0.75, win, target, done: false, small: !!o.small, lead: Math.min(o.lead || 0, (o.dur || 0.75) - 0.1), started: false };
      r.result = new Promise(res => { r.res = res; });
      r.go = new Promise(res => { r.goRes = res; });
      this.ring = r;
      return r;
    },
    blockPrompt(dur, e) {
      return new Promise(res => {
        const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
        this.block = { t: 0, dur, win: diff.window, res, done: false, pressedAt: null, e: e || null, beep: 0 };
        sfxNew('alerta', 'cursor');
      });
    },
    // toque antes da janela: só avisa, não gasta a chance
    tooEarly(x, y) {
      if (this.t - this.cedoT < 0.35) return;
      this.cedoT = this.t; sfxNew('cedo', 'cursor');
      this.pop(x, y, 'Cedo!', '#d8d0f0', 2);
    },
    // ---------- Efeitos ----------
    num(x, y, v, color, prefix = '') { this.nums.push({ x, y, text: prefix + v, color, t: 0, vy: -2.6, oy: 0, big: typeof v === 'number' }); },
    poof(e, colors) { Gfx.Particles.burst(e.x, e.ty - 20, 26, { colors, speed: 2, life: 35, drag: 0.93, size: 2 }); },
    sparkle(x, y, colors) { for (let i = 0; i < 14; i++) Gfx.Particles.add({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, vy: -0.6 - Math.random(), life: 30 + Math.random() * 20, color: colors[i % colors.length], size: 1 + (i % 2) }); },
    fx(elem, e) {
      const x = e.x, y = e.ty - 20;
      if (elem === 'fogo') { for (let i = 0; i < 18; i++) Gfx.Particles.add({ x: x + (Math.random() - 0.5) * 20, y: y + 10, vx: (Math.random() - 0.5) * 0.6, vy: -1 - Math.random() * 1.5, life: 30, colors: ['#ffe060', '#ff9a2a', '#e84a1a', '#5a4a50'], size: 2 }); }
      else if (elem === 'agua') { for (let i = 0; i < 18; i++) Gfx.Particles.add({ x: x + (Math.random() - 0.5) * 10, y: y - 20, vx: (Math.random() - 0.5) * 2.5, vy: -1 - Math.random() * 2, g: 0.18, life: 35, color: i % 2 ? '#4aa8ff' : '#b0f0ff', size: 2 }); }
      else if (elem === 'planta') { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; Gfx.Particles.add({ x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 18, vx: -Math.cos(a) * 1.3, vy: -Math.sin(a) * 1, life: 22, color: i % 2 ? '#5ad04a' : '#9aff8a', size: 2 }); } }
      else if (elem === 'sol') { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; Gfx.Particles.add({ x, y, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, life: 26, color: i % 2 ? '#ffd84a' : '#ffffff', size: 2, drag: 0.94 }); } Engine.flash = 0.4; Engine.flashColor = '#fff6c0'; }
      else if (elem === 'pipoca') { for (let i = 0; i < 10; i++) Gfx.Particles.add({ x: x - 60, y: y + 40, vx: 2 + Math.random() * 2, vy: -2.5 - Math.random() * 2, g: 0.15, life: 40, color: i % 2 ? '#fff4c0' : '#ffe080', size: 2 }); }
    },
    // lista de efeitos desenhados por código (criados uma vez por golpe, nunca por quadro)
    addFx(dur, draw, tick) { const f = { t: 0, dur, draw, tick }; this.fxl.push(f); return f; },
    projectile(x0, y0, x1, y1, dur, cols, r = 4, arc = 16) {
      const pos = (q, o) => { o.x = x0 + (x1 - x0) * q; o.y = y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * arc; return o; };
      const P = { x: 0, y: 0 };
      this.addFx(dur, (ctx, t) => {
        const q = clamp01(t / dur);
        for (let i = 3; i >= 1; i--) { pos(Math.max(0, q - i * 0.06), P); ctx.globalAlpha = 0.5 - i * 0.12; ctx.fillStyle = cols[Math.min(cols.length - 1, i % cols.length)]; ctx.beginPath(); ctx.arc(P.x, P.y, r * (1 - i * 0.18), 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1; pos(q, P);
        ctx.fillStyle = cols[cols.length > 3 ? Math.floor(t * 20) % cols.length : 1]; ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(P.x - r * 0.25, P.y - r * 0.25, r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(P.x - r * 0.4), Math.round(P.y - r * 0.4), 1, 1);
      }, f => { pos(clamp01(f.t / dur), P); Gfx.Particles.add({ x: P.x + (Math.random() - 0.5) * r, y: P.y + (Math.random() - 0.5) * r, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6, life: 16, color: cols[(Math.random() * cols.length) | 0], size: 2 }); });
      return wait(dur);
    },
    ringFx(x, y, col, dur = 0.3, maxR = 26) {
      this.addFx(dur, (ctx, t) => { const k = t / dur; ctx.globalAlpha = 1 - k; ctx.strokeStyle = col; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, 4 + k * maxR, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; });
    },
    flameFx(x, y, dur) {
      this.addFx(dur, (ctx, t) => {
        const k = t / dur, hh = 34 * Math.sin(k * Math.PI);
        for (let i = 0; i < 3; i++) { ctx.fillStyle = ELEM_COL.fogo[2 - i]; const w2 = 10 - i * 3; ctx.beginPath(); ctx.moveTo(x - w2, y); ctx.quadraticCurveTo(x - w2 * 0.6, y - hh * 0.6, x + Math.sin(t * 20 + i) * 3, y - hh * (1 - i * 0.2)); ctx.quadraticCurveTo(x + w2 * 0.6, y - hh * 0.6, x + w2, y); ctx.fill(); }
      });
    },
    puffFx(e) {
      const cx = e.x, cy = e.ty - 22;
      this.addFx(0.45, (ctx, t) => {
        const k = t / 0.45; ctx.globalAlpha = 1 - k * k;
        for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 6 + k * 26, r = 4 + k * 8 - (i % 3); ctx.fillStyle = i % 3 ? '#f4f0ff' : '#d8d0f0'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, Math.max(1, r), 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      });
    },
    healFx() {
      const hp = this.heroPos();
      this.addFx(0.6, (ctx, t) => { const k = t / 0.6; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#9aff8a'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy = hp.y - ((k * 70 + i * 22) % 70); ctx.beginPath(); ctx.ellipse(hp.x, yy, 22, 6, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1; });
    },
    auraFx(cols) {
      const hp = this.heroPos();
      this.addFx(0.6, (ctx, t) => { const k = t / 0.6; for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 6; ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(Math.round(hp.x + Math.cos(a) * (26 - k * 10)), Math.round(hp.y - 40 + Math.sin(a) * 30 - k * 20), 2, 2); } });
    },
    // ---------- Update / Input ----------
    // efeitos que andam com o tempo (rodam 2x no AUTO)
    tickFx() {
      if (this.hitstop > 0) { this.hitstop--; return; } // hitstop: congela partículas, efeitos e números por alguns quadros
      Gfx.Particles.update();
      for (let i = this.nums.length - 1; i >= 0; i--) {
        const n = this.nums[i]; n.t++;
        if (n.pop) { if (n.t > n.life) this.nums.splice(i, 1); continue; }
        if (n.t < 30) { n.oy += n.vy; n.vy += 0.22; if (n.oy > 0) { n.oy = 0; n.vy *= -0.4; } }
        if (n.t > 60) this.nums.splice(i, 1);
      }
      for (let i = this.fxl.length - 1; i >= 0; i--) { const f = this.fxl[i]; f.t += 1 / 60; if (f.tick && f.t < f.dur) f.tick(f); if (f.t >= f.dur) this.fxl.splice(i, 1); }
      this.enemies.forEach(e => { if (e.flash > 0) e.flash--; });
      if (this.hero.flash > 0) this.hero.flash--;
      if (this.banner) this.banner.t += 1 / 60;
      if (this.tag) this.tag.t += 1 / 60;
    },
    update() {
      this.t += 1 / 60;
      if (this.tapLock > 0) this.tapLock -= 1 / 60;
      this.tickFx();
      // AUTO 2x: tudo (tweens, esperas e efeitos) anda duas vezes por quadro
      if (this.auto && !this.vic && !this.over) for (let k = 1; k < AUTO_SPEED; k++) { this.tickFx(); Tween.update(1 / 60); this.t += 1 / 60; }
      // fraqueza visível: ícone e som de "agora é a hora"
      for (const e of this.enemies) {
        const w = this.isWeak(e);
        if (w && !e.weakOn) { e.weakOn = true; Audio.sfx('perfect'); this.num(e.x, e.ty - 90, 'AGORA!', '#ffd84a'); this.sparkle(e.x, e.ty - 40, ['#ffe04a', '#ffffff', '#ff8a3a']); }
        else if (!w) e.weakOn = false;
      }
      if (this.freeSkip && (Input.pressed('a') || Input.anyTap())) this.freeSkip();
      for (const e of this.enemies) if (e.cryT > 0) e.cryT -= 1 / 60;
      if (this.vic) { this.updateVictory(); return; }
      if (this.msgShown < this.msg.length) this.msgShown += 2;
      // AUTO sempre disponível
      if (!this.over && Input.takeTap(BTN.auto)) { this.auto = !this.auto; Game.p.auto = this.auto; Game.save(); Audio.sfx('ok'); if (this.auto && this.ui === 'menu') this.pick({ kind: 'auto' }); }
      const tapped = () => Input.pressed('a') || Input.anyTap();
      // anel de ataque: toque cedo é ignorado (só aviso); perto do centro = Perfeito; um pouco fora = Quase
      if (this.ring && !this.ring.done) {
        const r = this.ring; r.t += 1 / 60;
        if (!r.started && r.t >= r.dur - r.lead) { r.started = true; r.goRes(); }
        if (this.tapLock <= 0 && tapped()) {
          const off = r.t - r.dur;
          if (off < -r.win) this.tooEarly(r.target.x, r.target.ty - 66);
          else {
            r.done = true; this.ring = null;
            const v = Math.abs(off) <= r.win / 2 ? 'perfect' : 'good';
            if (v === 'good') { sfxNew('quase', 'cursor'); this.pop(r.target.x, r.target.ty - 66, 'Quase!', '#ffb050', 2); }
            if (!r.started) { r.started = true; r.goRes(); }
            r.res(v); return;
          }
        }
        if (r.t > r.dur + r.win / 2) { r.done = true; this.ring = null; this.ringLate = { t: 0, until: r.win / 2, target: r.target }; if (!r.started) { r.started = true; r.goRes(); } r.res('none'); }
        return;
      }
      if (this.ringLate) { // tocou logo depois da janela: só o aviso
        const L = this.ringLate; L.t += 1 / 60;
        if (L.t > L.until) this.ringLate = null;
        else if (tapped()) { this.ringLate = null; sfxNew('quase', 'cursor'); this.pop(L.target.x, L.target.ty - 66, 'Quase!', '#ffb050', 2); return; }
      }
      // bloqueio: só vale o toque dentro da janela; antes dela, aviso de "Cedo!" sem gastar a chance
      if (this.block && !this.block.done) {
        const b = this.block; b.t += 1 / 60;
        if (b.pressedAt === null && this.tapLock <= 0 && tapped()) {
          if (b.t >= b.dur - b.win) b.pressedAt = b.t;
          else { const hp = this.heroPos(); this.tooEarly(hp.x + 30, hp.y - 100); }
        }
        if (b.t >= b.dur) {
          b.done = true; this.block = null;
          const pa = b.pressedAt;
          if (pa !== null) b.res(pa >= b.dur - b.win * 0.3 ? 'perfect' : 'good');
          else b.res('none');
        }
        return;
      }
      // pular fala: só depois que terminou de aparecer; 150 ms de espera antes do próximo toque valer
      if (this.sayW && this.msgShown >= this.msg.length && this.tapLock <= 0 && tapped()) { this.tapLock = 0.15; this.sayW.end(); return; }
      if (this.tapLock > 0 && this.ui !== 'none') return;
      if (this.ui === 'menu') this.updateMenu();
      else if (this.ui === 'skills') this.updateSkills();
      else if (this.ui === 'bag') this.updateBag();
      else if (this.ui === 'target') this.updateTarget();
    },
    menuButtons() {
      if (this.opts.specialButtons) return this.opts.specialButtons(this);
      return ['lutar', 'golpes', 'mochila', 'defender'];
    },
    updateMenu() {
      const P = Game.p;
      this.menuSel = this.menuSel || 0;
      const keys = this.menuButtons();
      const map = { left: -1, right: 1, up: -2, down: 2 };
      for (const d in map) if (Input.pressed(d)) { this.menuSel = (this.menuSel + map[d] + 4) % 4; Audio.sfx('cursor'); }
      let chosen = null;
      keys.forEach((k, i) => { const b = this.btnRect(k, i); if (Input.takeTap(b)) chosen = k; });
      if (Input.pressed('a')) chosen = keys[this.menuSel];
      if (this.canDupla() && (Input.takeTap(this.duplaRect()) || Input.pressed('menu'))) chosen = 'dupla';
      if (Input.takeTap(BTN.fugir)) { if (this.boss) { Audio.sfx('miss'); this.msg = 'Não dá para fugir dessa luta!'; this.msgShown = 0; return; } chosen = 'fugir'; }
      if (!chosen) return;
      Audio.sfx('ok');
      if (chosen === 'dupla') { Audio.sfx('star'); this.pick({ kind: 'dupla' }); }
      else if (chosen === 'lutar') this.pick({ kind: 'attack' });
      else if (chosen === 'golpes') { if (!P.skillSlots.length) { Audio.sfx('miss'); this.msg = 'Golpes chegam quando você sobe de nível!'; this.msgShown = 0; return; } this.ui = 'skills'; this.subSel = 0; }
      else if (chosen === 'mochila') { if (!Object.keys(P.bag).length) { this.msg = 'A mochila está vazia.'; return; } this.ui = 'bag'; this.subSel = 0; }
      else if (chosen === 'defender') this.pick({ kind: 'defend' });
      else if (chosen === 'fugir') this.pick({ kind: 'flee' });
      else if (chosen === 'conversar') this.pick({ kind: 'talk' });
      else if (chosen === 'abracar') this.pick({ kind: 'hug' });
    },
    duplaRect() { return { x: 6, y: H - 48, w: W - 214, h: 42 }; },
    btnRect(k, i) {
      const order = ['lutar', 'golpes', 'mochila', 'defender'];
      const base = BTN[order[i]];
      return Object.assign({}, base, BTN[k] || {}, { x: base.x, y: base.y, w: base.w, h: base.h, label: (BTN[k] || {}).label || k, icon: (BTN[k] || {}).icon || k, h1: (BTN[k] || {}).h1 != null ? BTN[k].h1 : (k === 'conversar' ? 200 : 330) });
    },
    skillRects() {
      const P = Game.p;
      return P.skillSlots.map((id, i) => ({ id, x: W - 196 + (i % 2) * 96, y: H - 70 + Math.floor(i / 2) * 34, w: 92, h: 30, h1: Data.SKILLS[id].elem ? Data.ELEMS[Data.SKILLS[id].elem].h : 280, s1: 60, l1: 50 }));
    },
    updateSkills() {
      const rects = this.skillRects();
      const map = { left: -1, right: 1, up: -2, down: 2 };
      for (const d in map) if (Input.pressed(d)) { this.subSel = (this.subSel + map[d] + rects.length) % rects.length; Audio.sfx('cursor'); }
      if (Input.pressed('b') || Input.takeTap(BTN.voltar)) { this.ui = 'menu'; Audio.sfx('back'); return; }
      let ch = null; rects.forEach((r, i) => { if (Input.takeTap(r)) ch = i; });
      if (Input.pressed('a')) ch = this.subSel;
      if (ch === null) return;
      const id = rects[ch].id, s = Data.SKILLS[id];
      if (s.cost > this.hero.stars) { Audio.sfx('miss'); this.msg = 'Estrelas insuficientes! Defenda para ganhar mais.'; return; }
      Audio.sfx('ok'); this.pick({ kind: 'skill', id });
    },
    bagRects() {
      const P = Game.p; const ids = Object.keys(P.bag).filter(k => Data.ITEMS[k] && Data.ITEMS[k].kind === 'use');
      return ids.slice(0, 6).map((id, i) => ({ id, x: W - 196 + (i % 2) * 96, y: H - 104 + Math.floor(i / 2) * 34, w: 92, h: 30, h1: 40, s1: 60, l1: 55 }));
    },
    updateBag() {
      const rects = this.bagRects();
      if (!rects.length) { this.ui = 'menu'; return; }
      const map = { left: -1, right: 1, up: -2, down: 2 };
      for (const d in map) if (Input.pressed(d)) { this.subSel = (this.subSel + map[d] + rects.length) % rects.length; Audio.sfx('cursor'); }
      if (Input.pressed('b') || Input.takeTap(BTN.voltar)) { this.ui = 'menu'; Audio.sfx('back'); return; }
      let ch = null; rects.forEach((r, i) => { if (Input.takeTap(r)) ch = i; });
      if (Input.pressed('a')) ch = this.subSel;
      if (ch === null) return;
      Audio.sfx('ok'); this.pick({ kind: 'item', id: rects[ch].id });
    },
    updateTarget() {
      const list = this.alive();
      if (Input.pressed('left')) { this.targetSel = (this.targetSel + list.length - 1) % list.length; Audio.sfx('cursor'); }
      if (Input.pressed('right')) { this.targetSel = (this.targetSel + 1) % list.length; Audio.sfx('cursor'); }
      for (const e of list) if (Input.takeTap({ x: e.x - 30, y: e.ty - 70, w: 60, h: 80 })) { this.pickTarget(e); return; }
      if (Input.pressed('a')) this.pickTarget(list[this.targetSel]);
    },
    // ---------- Desenho ----------
    render(ctx) {
      ctx.drawImage(background(this.biome), 0, 0);
      bgAnim(ctx, this.biome, this.t);
      const P = Game.p, h = this.hero, st = this.st;
      const frame = Math.floor(this.t * 2) % 2;
      if (this.cine > 0) { ctx.fillStyle = `rgba(16,10,40,${0.45 * this.cine})`; ctx.fillRect(0, 0, W, H); }
      // inimigos
      const O = this._o || (this._o = { x: 0, y: 0, j: 0 });
      for (const e of this.enemies) {
        if (e.removed) continue;
        const a = e.atkAnim;
        let spr = this.sprite(e, e.lunge > 0.5 || (a && a.p > 0.25) ? 2 : frame);
        const bob = (e.freed ? -Math.abs(Math.sin(this.t * 10)) * 6 : 0) + (e.jy || 0);
        let ox = -e.lunge * 18 + e.rec * 10, oy = e.lunge * 6 - e.rec * 3, jump = 0;
        // animação de espera própria da espécie (quique, flutua, treme, balanca)
        if (!e.boss && !e.dead && !e.freed && !e.hidden && !e.hideK && !e.charging && !a && !e.decoy) {
          const idl = (Data.ENEMIES[e.type] || {}).idle, ph = this.t + e.i * 0.7;
          if (idl === 'quique') { oy -= Math.round(Math.abs(Math.sin(ph * 4.2)) * 5); jump = Math.round(Math.abs(Math.sin(ph * 4.2)) * 5); }
          else if (idl === 'flutua') { oy -= 5 + Math.round(Math.sin(ph * 2.4) * 3); jump = 8; }
          else if (idl === 'treme') ox += Math.sin(ph * 38) > 0 ? 1 : -1;
          else if (idl === 'balanca') ox += Math.round(Math.sin(ph * 2.6) * 2);
        }
        if (a) { this.atkOffset(a, O); ox += O.x; oy += O.y; jump = O.j; }
        if (this.hitstop > 0 && e.flash > 0) ox += this.hitstop % 2 ? 2 : -2;
        if (e.charging && !e.dead && Engine.frame % 4 < 2) ox += 1;
        const sx = 1 + e.sq * 0.35, sy = 1 + e.sq * 0.2;
        const dw = Math.round(spr.width * sx), dh = Math.round(spr.height * sy);
        const x = Math.round(e.x - dw / 2 + ox), y0 = Math.round(e.ty - dh + 4 + bob + oy);
        const shw = Math.round(spr.width * 0.7 * (1 - Math.min(0.5, jump / 90)));
        ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(Math.round(e.x + ox - shw / 2), Math.round(e.ty + oy + jump), shw, 3);
        let y = y0;
        if (e.hideK > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 20, 0, dw + 40, e.ty + 3); ctx.clip(); y += Math.round(e.hideK * dh * 0.82); }
        ctx.globalAlpha = e.alpha;
        if (e.flash > 0 && e.flash % 2 === 0) spr = Gfx.silhouette(spr);
        ctx.drawImage(spr, x, y, dw, dh);
        ctx.globalAlpha = 1;
        if (e.hideK > 0) {
          ctx.restore();
          ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(e.x, e.ty + 2, 18 * e.hideK + 2, 5 * e.hideK + 1, 0, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#a07a50'; ctx.fillRect(Math.round(e.x - 10 * e.hideK), e.ty - 2, Math.round(20 * e.hideK), 1);
          if (e.hidden) Font.drawCentered(ctx, '?', e.x, e.ty - 22 + Math.round(Math.sin(this.t * 5) * 2), '#ffffff', '#241a30', 2);
        }
        if (e.shieldElem && !e.dead) {
          const C = ELEM_COL[e.shieldElem] || ELEM_COL.nevoa, cy = y0 + dh / 2, rx = dw / 2 + 8, ry = dh / 2 + 6;
          ctx.globalAlpha = 0.18 + Math.sin(this.t * 4) * 0.05; ctx.fillStyle = C[1]; ctx.beginPath(); ctx.ellipse(e.x + ox, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.9; ctx.strokeStyle = C[1]; ctx.lineWidth = 2; ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(e.x + ox, cy, rx - 4, ry - 4, 0, this.t * 2, this.t * 2 + 0.9); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.drawImage(UI.icon(e.shieldElem), Math.round(e.x + ox + rx - 10), Math.round(cy - ry - 2));
        }
        if (e.golden && !e.dead) { for (let i = 0; i < 4; i++) { const an = this.t * 2.4 + i * 1.6; ctx.fillStyle = i % 2 ? '#ffffff' : '#fff6a0'; const sx = Math.round(e.x + Math.cos(an) * (dw / 2 + 4)), sy = Math.round(e.ty - dh / 2 + Math.sin(an * 1.3) * (dh / 2)); ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); } }
        if (e.cryT > 0 && e.cryTxt && !e.dead) { const tw = Font.width(e.cryTxt) + 8, bx = Math.max(2, Math.min(W - tw - 2, Math.round(e.x - tw / 2))), by = y0 - 18 - Math.round((1 - Math.min(1, e.cryT * 4)) * 0 ); ctx.globalAlpha = Math.min(1, e.cryT * 4); UI.rr(ctx, bx, by, tw, 13, 3, '#241a30'); UI.rr(ctx, bx + 1, by + 1, tw - 2, 11, 2, '#ffffff'); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(e.x) - 2, by + 12, 4, 2); Font.draw(ctx, e.cryTxt, bx + 4, by + 3, '#241a30'); ctx.globalAlpha = 1; }
        if (e.shiny && !e.dead) { for (let i = 0; i < 3; i++) { const an = this.t * 3 + i * 2.1; ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(e.x + Math.cos(an) * 18), Math.round(e.ty - 20 + Math.sin(an) * 14), 2, 2); } }
        if (e.shell && !e.dead) Font.draw(ctx, '▲', x + dw - 6, y0 - 4, '#8ad8ff', '#241a30');
        if (e.charging && !e.dead) { const k = Math.sin(this.t * 12) > 0; Font.draw(ctx, '!!', x + dw / 2 - 4, y0 - 14, k ? '#ff5a5a' : '#ffd84a', '#241a30'); }
        if (e.stunned && !e.dead) Font.draw(ctx, '★ ★', x + dw / 2 - 10, y0 - 10 + Math.round(Math.sin(this.t * 6) * 2), '#ffd84a', '#241a30');
        if (this.isWeak(e)) this.drawWeak(ctx, e, x + dw / 2, y0, dw, dh);
        if (this.ui === 'target' && this.alive()[this.targetSel] === e) Font.draw(ctx, '▼', e.x - 3, y0 - 14 + Math.round(Math.sin(this.t * 8) * 2), '#ff5a5a', '#241a30');
      }
      // anel de timing (o do combo é menor e rosa)
      if (this.ring) {
        const r = this.ring, k = Math.max(0, 1 - r.t / r.dur);
        const cx = r.target.x, cy = r.target.ty - 22, r0 = r.small ? 7 : 10, rad = r0 + k * (r.small ? 26 : 40);
        ctx.strokeStyle = r.small ? '#ff8ad8' : '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, Math.PI * 2); ctx.stroke();
        const inWin = Math.abs(r.t - r.dur) <= r.win / 2;
        if (inWin) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r0 + 2, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
      }
      // heroína (pode correr até o inimigo e fica menor com a distância)
      const hp = this.heroPos();
      const pose = HERO_POSES.includes(h.pose) ? h.pose : 'idle';
      let hs = Hero.battleSprite(P.look, P.equip, pose, P.gender);
      if (h.flash > 0 && h.flash % 2 === 0) hs = Gfx.silhouette(hs, '#ff8a8a');
      const breath = frame && h.pose === 'idle' ? 1 : 0;
      const hsc = h.s || 1, hx = hp.x + (h.kx || 0);
      const gy = BASE_Y + (this.vic ? 0 : (h.y || 0));
      ctx.fillStyle = 'rgba(30,20,60,0.28)'; ctx.fillRect(Math.round(hx - 16 * hsc), gy - 1, Math.round(28 * hsc), 2); ctx.fillRect(Math.round(hx - 13 * hsc), gy + 1, Math.round(22 * hsc), 1);
      ctx.drawImage(hs, Math.round(hx - 30 * hsc), Math.round(hp.y - hs.height * hsc + 2 + breath), Math.round(hs.width * hsc), Math.round(hs.height * hsc));
      if (h.defending) { ctx.globalAlpha = 0.5 + Math.sin(this.t * 8) * 0.2; ctx.strokeStyle = '#8ad8ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(hp.x, hp.y - 38, 32, 42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      if (st.aura) for (let i = 0; i < 4; i++) { const a = this.t * 2 + i * 1.6; ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(hp.x + Math.cos(a) * 26), Math.round(hp.y - 30 + Math.sin(a * 1.3) * 26), 1, 1); }
      if (h.sleep) Font.draw(ctx, 'Zz', hp.x + 16, hp.y - 84 - Math.round(this.t * 6) % 6, '#ffffff', '#241a30');
      // Pipoca (fica no lugar dele; voa na Dupla)
      if (P.flags.pipoca && window.Creatures && Creatures.defs.pipoca) {
        const ps = Creatures.battle('pipoca', frame);
        ctx.drawImage(ps, Math.round(BASE_X + 42 + this.pip.x), Math.round(BASE_Y - ps.height - 2 + this.pip.y + Math.sin(this.t * 3) * 2));
      }
      // projéteis e raios dos inimigos
      for (const e of this.enemies) { const a = e.atkAnim; if (a && !e.removed && (a.style === 'projetil' || a.style === 'raio')) this.drawEnemyShot(ctx, a); }
      Gfx.Particles.draw(ctx);
      for (const f of this.fxl) f.draw(ctx, Math.min(f.t, f.dur), f);
      // números
      for (const n of this.nums) {
        if (n.pop) continue; // os grandes vão por cima da interface (drawPrompts)
        const a = n.t > 45 ? (60 - n.t) / 15 : 1; ctx.globalAlpha = a; Font.drawCentered(ctx, '' + n.text, n.x, n.y + n.oy, n.color, '#241a30', n.big && n.text.length < 5 ? 2 : 1); ctx.globalAlpha = 1;
      }
      if (this.cine > 0) { const bh = Math.round(18 * this.cine); ctx.fillStyle = '#100a18'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); }
      if (this.banner) {
        const b = this.banner, k = clamp01(b.t / 0.22), bx = Math.round(W / 2 + (1 - Ease.outQuad(k)) * W);
        ctx.fillStyle = 'rgba(20,12,40,0.75)'; ctx.fillRect(0, 74, W, 30);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = RAINBOW[i]; ctx.fillRect(0, 74 + i, W, 1); ctx.fillRect(0, 103 - i, W, 1); }
        Font.drawCentered(ctx, b.text, bx, 80, RAINBOW[Math.floor(b.t * 12) % 6], '#241a30', 2);
      }
      if (this.cine < 0.5 && !this.vic) {
        this.drawEnemyInfo(ctx);
        this.drawHeroInfo(ctx);
        this.drawUI(ctx);
      }
      if (!this.vic) this.drawPrompts(ctx);
      if (this.vic) this.drawVictory(ctx);
      if (this.fadeOut) { ctx.fillStyle = `rgba(20,16,24,${this.fadeOut})`; ctx.fillRect(0, 0, W, H); }
      UI.drawToasts(ctx);
    },
    // avisos que ficam por cima de tudo: texto do anel, bloqueio e textos grandes
    drawPrompts(ctx) {
      const hp = this.heroPos();
      if (this.ring) {
        const r = this.ring, inWin = Math.abs(r.t - r.dur) <= r.win / 2, cx = r.target.x, cy = r.target.ty - 22;
        Font.drawCentered(ctx, r.small ? 'De novo!' : (inWin ? 'AGORA!' : 'Toque no círculo!'), Math.max(60, Math.min(W - 60, cx)), cy - 52, inWin ? '#ffd84a' : r.small ? '#ffd0f0' : '#fff', '#241a30', inWin ? 2 : 1);
      }
      if (this.block) {
        const b = this.block, inWin = b.t >= b.dur - b.win;
        const pz = inWin ? 1 + Math.sin(this.t * 30) * 0.1 : 1;
        ctx.drawImage(UI.icon('defender'), Math.round(hp.x - 14 * pz), Math.round(hp.y - 98), Math.round(28 * pz), Math.round(28 * pz));
        Font.drawCentered(ctx, inWin ? 'DEFENDA!' : 'Prepare...', Math.max(50, hp.x), hp.y - 116, inWin ? '#ffd84a' : '#ffffff', '#241a30', inWin ? 2 : 1);
        if (b.e && !b.e.dead) { // "!" crescendo em cima de quem vai atacar
          const k = clamp01(b.t / Math.max(0.01, b.dur - b.win)), sz = 2 + Math.round(k), O = this._o2 || (this._o2 = { x: 0, y: 0, j: 0 });
          if (b.e.atkAnim) this.atkOffset(b.e.atkAnim, O); else { O.x = 0; O.y = 0; }
          Font.drawCentered(ctx, '!', b.e.x + O.x, Math.max(26, b.e.ty + O.y - 46 - 11 * sz), Math.floor(this.t * 12) % 2 ? '#ff5a5a' : '#ffd84a', '#241a30', sz);
        }
      }
      for (const n of this.nums) {
        if (!n.pop) continue; // texto grande com efeito elástico
        const sc = n.pop * elastic(n.t / 26), a = n.t > n.life - 14 ? (n.life - n.t) / 14 : 1;
        if (sc <= 0.05) continue;
        ctx.globalAlpha = Math.max(0, a); ctx.save(); ctx.translate(Math.round(n.x), Math.round(n.y)); ctx.scale(sc, sc);
        Font.drawCentered(ctx, n.text, 0, -6, n.color, '#241a30', 1); ctx.restore(); ctx.globalAlpha = 1;
      }
    },
    drawEnemyShot(ctx, a) {
      if (a.style === 'raio') {
        if (a.p < 0.65) { if (Math.floor(this.t * 20) % 2) { ctx.fillStyle = 'rgba(255,246,160,0.6)'; ctx.fillRect(a.pts[0] - 8, 0, 16, 3); } return; }
        ctx.lineCap = 'round';
        for (const [col, w2] of [['#fff6a0', 5], ['#ffffff', 2]]) { ctx.strokeStyle = col; ctx.lineWidth = w2; ctx.beginPath(); for (let i = 0; i < a.pts.length; i += 2) ctx.lineTo(a.pts[i], a.pts[i + 1]); ctx.stroke(); }
        return;
      }
      const q = clamp01((a.p - 0.3) / 0.7); if (q <= 0) { ctx.fillStyle = a.col[1]; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 30); ctx.beginPath(); ctx.arc(a.x0, a.y0, 2 + a.p * 10, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; return; }
      for (let i = 3; i >= 0; i--) {
        const qq = Math.max(0, q - i * 0.07), x = a.x0 + (a.x1 - a.x0) * qq, y = a.y0 + (a.y1 - a.y0) * qq - Math.sin(qq * Math.PI) * 18;
        ctx.globalAlpha = 1 - i * 0.22; ctx.fillStyle = i ? a.col[2] : a.col[1]; ctx.beginPath(); ctx.arc(x, y, 5 - i, 0, Math.PI * 2); ctx.fill();
        if (!i) { ctx.fillStyle = a.col[0]; ctx.beginPath(); ctx.arc(x - 1, y - 1, 2, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
    // ícone chamativo de "agora é a hora": estrela pulsando com "!" e mira girando
    drawWeak(ctx, e, cx, top, dw, dh) {
      const pulse = 1 + Math.sin(this.t * 10) * 0.15, yy = top - 16 + Math.round(Math.sin(this.t * 6) * 2);
      drawStar(ctx, cx, yy, 10 * pulse, this.t * 2, '#ff8a3a');
      drawStar(ctx, cx, yy, 7.5 * pulse, this.t * 2, '#ffe04a');
      Font.drawCentered(ctx, '!', cx, yy - 4, '#e83a3a', null);
      const cy = top + dh / 2, r = Math.max(dw, dh) / 2 + 4, a0 = this.t * 3;
      ctx.strokeStyle = Math.floor(this.t * 8) % 2 ? '#ffe04a' : '#ff8a3a'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; ctx.beginPath(); ctx.arc(cx, cy, r, a, a + 0.6); ctx.stroke(); }
    },
    drawEnemyInfo(ctx) {
      const list = this.enemies.filter(e => !e.removed && !e.dead);
      list.slice(0, 3).forEach((e, i) => {
        const x = 64 + i * 0, y = 4 + i * 26, w = 140;
        Gfx.panel(ctx, x, y, w, 24, e.boss ? '#e85a5a' : '#7a7090');
        const name = e.decoy || e.type === 'cogumelinho' ? 'Cogumelinho' : e.name;
        Font.draw(ctx, name, x + 6, y + 3, UI.TEXT, UI.TEXT_SH);
        Font.draw(ctx, 'Nv' + e.lvl, x + w - 30, y + 3, '#6a6080');
        if (e.elem) ctx.drawImage(UI.icon(e.elem), x + w - 46, y + 2);
        const k = e.hp / e.maxhp;
        ctx.fillStyle = '#241a30'; ctx.fillRect(x + 6, y + 15, w - 12, 5);
        ctx.fillStyle = k > 0.5 ? '#5ad04a' : k > 0.25 ? '#f0c040' : '#e85a5a'; ctx.fillRect(x + 7, y + 16, Math.round((w - 14) * k), 3);
      });
    },
    drawHeroInfo(ctx) {
      const P = Game.p, st = this.st, h = this.hero;
      const x = W - 196, y = this.ui === 'bag' ? H - 138 : H - 104, w = 190;
      Gfx.panel(ctx, x, y, w, 32, '#5ac85a');
      Font.draw(ctx, P.name, x + 6, y + 3, UI.TEXT, UI.TEXT_SH);
      Font.draw(ctx, 'Nv' + P.level, x + 6 + Font.width(P.name) + 6, y + 3, '#6a6080');
      for (let i = 0; i < 5; i++) ctx.drawImage(UI.icon('estrela', i < h.stars ? '' : 'off'), x + w - 76 + i * 14, y + 2);
      const k = Math.max(0, P.hp / st.maxhp);
      ctx.fillStyle = '#241a30'; ctx.fillRect(x + 6, y + 17, w - 60, 6);
      ctx.fillStyle = k > 0.5 ? '#5ad04a' : k > 0.25 ? '#f0c040' : '#e85a5a'; ctx.fillRect(x + 7, y + 18, Math.round((w - 62) * k), 4);
      Font.draw(ctx, `${P.hp}/${st.maxhp}`, x + w - 50, y + 15, UI.TEXT);
    },
    // botão especial grande e brilhante do Ataque em Dupla
    drawDupla(ctx) {
      const r = this.duplaRect(), t = this.t, hue = (t * 120) % 360;
      const pulse = Math.round(Math.sin(t * 6) * 1.5);
      ctx.fillStyle = RAINBOW[Math.floor(t * 10) % 6]; ctx.fillRect(r.x - 2 - pulse, r.y - 2 - pulse, r.w + 4 + pulse * 2, r.h + 5 + pulse * 2);
      Gfx.button(ctx, Object.assign({}, r, { h1: hue, s1: 85, l1: 55 }));
      for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(r.x + r.w / 2 + Math.cos(a) * (r.w / 2 - 4)), Math.round(r.y + r.h / 2 + Math.sin(a) * (r.h / 2 - 3)), 2, 2); }
      ctx.drawImage(UI.icon('pipoca'), r.x + 6, r.y + 6, 28, 28);
      Font.draw(ctx, 'ATAQUE', r.x + 40, r.y + 8, '#ffffff', '#241a30');
      Font.draw(ctx, 'EM DUPLA!', r.x + 40, r.y + 21, '#fff6a0', '#241a30');
      if (!Input.usingTouch) Font.draw(ctx, 'C', r.x + r.w - 10, r.y + 3, '#ffffff', '#241a30');
    },
    drawUI(ctx) {
      const P = Game.p;
      // AUTO
      const ab = Object.assign({}, BTN.auto, { h1: this.auto ? 130 : 220, s1: this.auto ? 60 : 10 });
      Gfx.button(ctx, ab, this.auto);
      Font.drawCentered(ctx, this.auto ? 'AUTO ✓' : 'AUTO', ab.x + ab.w / 2, ab.y + 6 + (this.auto ? 2 : 0), '#fff', 'rgba(20,16,24,0.6)');
      // faixa com o nome do golpe (canto de cima, à direita)
      if (this.tag && this.tag.t < 1.6 && this.ui === 'none') {
        const g = this.tag, tw = Math.min(W - 214, Font.width(g.text) + 20), k = Ease.outBack(clamp01(g.t / 0.18)), a = g.t > 1.3 ? (1.6 - g.t) / 0.3 : 1;
        const tx = Math.round(W - 6 - tw + (1 - k) * (tw + 10)), ty = 6;
        ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = 'rgba(20,12,40,0.82)'; ctx.fillRect(tx, ty, tw, 18);
        ctx.fillStyle = g.col; ctx.fillRect(tx, ty, 3, 18); ctx.fillRect(tx, ty + 17, tw, 1);
        Font.draw(ctx, g.text.length > 30 ? g.text.slice(0, 29) + '.' : g.text, tx + 10, ty + 4, '#ffffff', '#241a30');
        ctx.globalAlpha = 1;
      }
      // mensagem
      if (this.msg && this.ui !== 'skills' && this.ui !== 'bag') {
        const mw = this.ui === 'menu' ? W - 210 : W - 12;
        const lines = Font.wrap(this.msg.slice(0, this.msgShown), mw - 20);
        Gfx.panel(ctx, 6, H - 46, mw, 40, '#5a9ae8');
        lines.slice(0, 2).forEach((l, i) => Font.draw(ctx, l, 14, H - 39 + i * 13, UI.TEXT, UI.TEXT_SH));
      }
      if (this.ui === 'menu') {
        const keys = this.menuButtons();
        keys.forEach((k, i) => {
          const b = this.btnRect(k, i);
          const locked = k === 'golpes' && !P.skillSlots.length;
          Gfx.button(ctx, locked ? Object.assign({}, b, { disabled: true, s1: 5 }) : b);
          ctx.drawImage(UI.icon(b.icon), b.x + 8, b.y + 8);
          if (locked) drawLock(ctx, b.x + b.w - 16, b.y + 9);
          Font.draw(ctx, b.label, b.x + 26, b.y + 9, '#fff', 'rgba(20,16,24,0.6)');
          // seta de eficácia para Lutar
          if (k === 'lutar') { const t = this.alive()[0]; const m = t ? this.multVs(this.st.elem, t) : 1; if (m > 1) Font.draw(ctx, '▲', b.x + b.w - 12, b.y + 3, '#9aff8a', '#241a30'); else if (m < 1) Font.draw(ctx, '▼', b.x + b.w - 12, b.y + 3, '#b0a8c0', '#241a30'); }
          if (this.menuSel === i && !Input.usingTouch) { ctx.strokeStyle = '#fff'; ctx.strokeRect(b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 4); }
          // fraqueza aberta: o Lutar brilha
          if (k === 'lutar' && this.alive().some(e => this.isWeak(e))) { ctx.strokeStyle = Math.floor(this.t * 8) % 2 ? '#ffe04a' : '#ff8a3a'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 2, b.y - 2, b.w + 4, b.h + 5); ctx.lineWidth = 1; drawStar(ctx, b.x + b.w - 8, b.y + 2, 6, this.t * 3, '#ffe04a'); }
        });
        // Fugir fica embaixo do AUTO; contra chefe aparece cinza
        Gfx.button(ctx, this.boss ? Object.assign({}, BTN.fugir, { disabled: true, s1: 0 }) : BTN.fugir); ctx.drawImage(UI.icon('fugir'), BTN.fugir.x + 4, BTN.fugir.y + 4); Font.draw(ctx, 'Fugir', BTN.fugir.x + 22, BTN.fugir.y + 6, this.boss ? '#b0a8c0' : '#fff', 'rgba(20,16,24,0.6)');
        const dupla = this.canDupla();
        if (!this.msg && !dupla) { Gfx.panel(ctx, 6, H - 46, W - 210, 40, '#5a9ae8'); Font.draw(ctx, 'O que vai fazer?', 14, H - 39, UI.TEXT, UI.TEXT_SH); }
        if (dupla) this.drawDupla(ctx);
      }
      if (this.ui === 'skills') {
        const t = this.alive()[0];
        Gfx.panel(ctx, 6, H - 46, W - 210, 40, '#d07aff');
        const sel = this.skillRects()[this.subSel];
        if (sel) { const s = Data.SKILLS[sel.id]; Font.draw(ctx, s.name + ': ' + s.desc, 14, H - 39, UI.TEXT, UI.TEXT_SH); Font.draw(ctx, this.msg && this.msg.startsWith('Estrelas') ? this.msg : `Custa ${s.cost} estrela${s.cost > 1 ? 's' : ''}.`, 14, H - 26, '#6a6080'); }
        this.skillRects().forEach((r, i) => {
          const s = Data.SKILLS[r.id]; const can = s.cost <= this.hero.stars;
          Gfx.button(ctx, Object.assign({}, r, { disabled: !can }));
          ctx.drawImage(UI.icon(s.elem || (s.heal ? 'coracao' : s.buff ? 'lutar' : 'golpes')), r.x + 5, r.y + 8);
          Font.draw(ctx, s.name, r.x + 21, r.y + 5, '#fff', 'rgba(20,16,24,0.6)');
          for (let k = 0; k < s.cost; k++) { ctx.fillStyle = '#241a30'; ctx.fillRect(r.x + 21 + k * 7, r.y + 18, 6, 6); ctx.fillStyle = '#ffd84a'; ctx.fillRect(r.x + 22 + k * 7, r.y + 19, 4, 4); }
          if (s.power && t) { const m = this.multVs(s.elem, t); const pulse = Math.sin(this.t * 8) > 0; if (m > 1) Font.draw(ctx, '▲', r.x + r.w - 12, r.y + 3 - (pulse ? 1 : 0), '#9aff8a', '#241a30'); else if (m < 1) Font.draw(ctx, '▼', r.x + r.w - 12, r.y + 3, '#b0a8c0', '#241a30'); }
          if (this.subSel === i && !Input.usingTouch) { ctx.strokeStyle = '#fff'; ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 4); }
        });
        Gfx.button(ctx, BTN.voltar); Font.drawCentered(ctx, 'Voltar', BTN.voltar.x + BTN.voltar.w / 2, BTN.voltar.y + 4, '#fff', 'rgba(20,16,24,0.6)');
      }
      if (this.ui === 'bag') {
        Gfx.panel(ctx, 6, H - 46, W - 210, 40, '#f0c040');
        const rects = this.bagRects(); const sel = rects[this.subSel];
        if (sel) { const it = Data.ITEMS[sel.id]; Font.draw(ctx, it.name, 14, H - 39, UI.TEXT, UI.TEXT_SH); Font.draw(ctx, it.desc, 14, H - 26, '#6a6080'); }
        rects.forEach((r, i) => {
          const it = Data.ITEMS[r.id];
          Gfx.button(ctx, r); ctx.drawImage(UI.icon(it.icon), r.x + 5, r.y + 8);
          Font.draw(ctx, it.name.length > 10 ? it.name.slice(0, 10) + '.' : it.name, r.x + 21, r.y + 5, '#fff', 'rgba(20,16,24,0.6)');
          Font.draw(ctx, 'x' + P.bag[r.id], r.x + 21, r.y + 17, '#fff6c0', 'rgba(20,16,24,0.6)');
          if (this.subSel === i && !Input.usingTouch) { ctx.strokeStyle = '#fff'; ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 4); }
        });
        const vb = Object.assign({}, BTN.voltar, { y: H - 128 - 0, x: 6 });
        Gfx.button(ctx, BTN.voltar); Font.drawCentered(ctx, 'Voltar', BTN.voltar.x + BTN.voltar.w / 2, BTN.voltar.y + 4, '#fff', 'rgba(20,16,24,0.6)');
      }
    },
  };

  // cadeado pequeno (Golpes ainda trancado)
  function drawLock(ctx, x, y) {
    ctx.fillStyle = '#241a30'; ctx.fillRect(x + 1, y - 1, 8, 6); ctx.fillRect(x - 1, y + 4, 12, 10);
    ctx.fillStyle = '#d8d0e8'; ctx.fillRect(x + 2, y, 6, 2); ctx.fillRect(x + 2, y, 2, 5); ctx.fillRect(x + 6, y, 2, 5);
    ctx.fillStyle = '#f0c040'; ctx.fillRect(x, y + 5, 10, 8); ctx.fillStyle = '#ffe890'; ctx.fillRect(x, y + 5, 10, 2);
    ctx.fillStyle = '#7a4a10'; ctx.fillRect(x + 4, y + 8, 2, 3);
  }
  function placeholder(type) {
    const k = 'ph' + type; if (mistCache[k]) return mistCache[k];
    const c = Gfx.renderFigure([{ t: 'e', x: 20, y: 20, rx: 16, ry: 14, ramp: R(hash(type.length, 3) * 360, 60, 55) }, { t: 'e', x: 14, y: 17, rx: 2, ry: 3, solid: '#241a30', z: 2 }, { t: 'e', x: 26, y: 17, rx: 2, ry: 3, solid: '#241a30', z: 2 }], 40, 36, { outline: '#241a30' });
    mistCache[k] = c; return c;
  }

  Battle.placeholderSmall = type => { const k = 'phs' + type; if (mistCache[k]) return mistCache[k]; const c = Gfx.renderFigure([{ t: 'e', x: 8, y: 9, rx: 7, ry: 6, ramp: R(hash(type.length, 3) * 360, 60, 55) }], 16, 16, { outline: '#241a30' }); mistCache[k] = c; return c; };
  window.Battle = Battle;
})();
