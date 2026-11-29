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
      fugir: { x: 4, y: H - 26, w: 60, h: 22, h1: 220, s1: 10, l1: 55, label: 'Fugir', icon: 'fugir' },
      auto: { x: 4, y: 3, w: 58, h: 22, h1: 140, s1: 50, l1: 45, label: 'AUTO' },
      conversar: { h1: 200, label: 'Conversar', icon: 'conversar' },
      abracar: { h1: 330, label: 'Abraçar', icon: 'abracar' },
      voltar: { x: W - 66, y: H - 100, w: 60, h: 18, h1: 220, s1: 10, l1: 55, label: 'Voltar' },
    };
  })();
  const ENEMY_SLOTS = { 1: [[0.72, 0]], 2: [[0.63, 0], [0.82, 0]], 3: [[0.6, 2], [0.73, -4], [0.86, 2]] };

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
    init(list, opts, resolve) {
      this.opts = opts; this.resolve = resolve;
      this.biome = opts.biome || 'vale';
      this.enemies = list.map((e, i) => this.makeEnemy(e.type, e.lvl, i));
      this.layout();
      const P = Game.p, st = Game.stats();
      this.st = st;
      this.hero = { stars: 1 + (st.perks.star ? 1 : 0), defending: false, sleep: 0, poison: 0, buff: 0, buffT: 0, x: -80, pose: 'idle', hurtT: 0, flash: 0, savedFatal: false };
      this.turn = 0; this.ui = 'none'; this.msg = ''; this.msgShown = 0; this.nums = []; this.auto = !!Game.p.auto; this.ring = null; this.block = null;
      this.t = 0; this.pipT = 0; this.over = false;
      this.boss = this.enemies.some(e => e.boss);
      Audio.play(this.boss ? (opts.music || 'boss') : 'battle');
      this.run();
    },
    touchRole() { return 'tap'; },
    makeEnemy(type, lvl, i) {
      const s = Data.enemyStats(type, lvl);
      return Object.assign(s, { hp: s.maxhp, i, x: W + 60, y: 0, flash: 0, shell: false, charging: false, stunned: 0, buff: 1, poisoned: 0, dead: false, alpha: 1, shiny: false, decoy: false, hop: 0, lunge: 0, turns: 0, bomb: 0, freed: false });
    },
    layout() {
      const live = this.enemies.filter(e => !e.removed);
      const slots = ENEMY_SLOTS[Math.min(3, live.length)] || ENEMY_SLOTS[1];
      live.forEach((e, k) => { e.tx = Math.round(W * slots[k][0]); e.ty = 100 + slots[k][1]; });
    },
    sprite(e, frame) {
      if (!window.Creatures || !Creatures.defs[e.type]) return placeholder(e.type);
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
      const names = this.enemies.filter(e => !e.decoy).map(e => e.name);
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
        if (this.hero.poison > 0) { this.hero.poison--; const d = Math.max(1, Math.round(this.st.maxhp * 0.05)); P.hp = Math.max(1, P.hp - d); this.num(this.heroPos().x, this.heroPos().y - 30, d, '#b07aff'); await this.say('O veneno doeu um pouco.'); }
        if (this.st.perks.regen && P.hp < this.st.maxhp) { P.hp = Math.min(this.st.maxhp, P.hp + 3); this.num(this.heroPos().x, this.heroPos().y - 30, 3, '#5ad04a', '+'); }
        if (this.hero.buffT > 0) this.hero.buffT--;
      }
    },
    alive() { return this.enemies.filter(e => !e.dead && !e.removed); },
    checkWin() { return this.alive().filter(e => !e.decoy).length === 0; },
    heroPos() { return { x: Math.round(W * 0.21) + this.hero.x, y: 156 }; },
    async say(text, voice) {
      text = UI.fmt(text); this.msg = text; this.msgShown = 0;
      if (voice && Game.settings.voice) Voice.say(text);
      await wait(Math.min(1.6, 0.5 + text.length * 0.025));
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
      return new Promise(res => { this.ui = 'menu'; this.msg = ''; this.pick = a => { this.ui = 'none'; res(a); }; });
    },
    autoPick() {
      const P = Game.p, h = this.hero, st = this.st;
      const btns = this.menuButtons();
      if (btns.includes('conversar')) return { kind: (this.talkCount || 0) >= 2 ? 'hug' : 'talk' };
      const targets = this.alive();
      const real = targets.filter(e => !e.decoy);
      let target = real.find(e => e.shiny) || real.slice().sort((a, b) => a.hp - b.hp)[0] || targets[0];
      // cura
      const hpk = P.hp / st.maxhp;
      if (hpk < 0.35) {
        if (P.skills.includes('cura') && h.stars >= 2) return { kind: 'skill', id: 'cura' };
        const food = ['pao', 'maca'].find(i => P.bag[i] > 0); if (food) return { kind: 'item', id: food };
      }
      if ((h.sleep || h.poison) && P.bag.antidoto > 0 && hpk < 0.6) return { kind: 'item', id: 'antidoto' };
      // inimigo carregando: defender
      if (targets.some(e => e.charging && !e.stunned)) return { kind: 'defend' };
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
      return { kind: 'attack', target };
    },
    estimate(skillId, target) {
      const st = this.st; const atk = st.atk * (this.hero.buffT > 0 ? 1.3 : 1);
      if (!skillId) { const W2 = Data.WEAPON_TYPES[st.wtype] || { atk: 1, acc: 1 }; return (atk - target.def / 2) * Data.elemMult(st.elem, target.elem) * (W2.acc || 1); }
      const s = Data.SKILLS[skillId]; const mag = (Data.WEAPON_TYPES[st.wtype] || { magic: 1 }).magic || 1;
      return (atk * s.power / 10 * mag - target.def / 2) * Data.elemMult(s.elem, target.elem) * (s.hits || 1);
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
    async doAction(act) {
      const P = Game.p, h = this.hero, st = this.st;
      const targets = this.alive();
      let target = act.target || targets[0];
      if (act.kind === 'attack') {
        if (!this.auto && targets.length > 1 && !act.target) target = await this.chooseTarget();
        await this.heroAttack(target, null);
      } else if (act.kind === 'skill') {
        const s = Data.SKILLS[act.id];
        h.stars -= s.cost;
        if (s.heal) { await this.say(`Você usou ${s.name}!`); Audio.sfx('heal'); const v = Math.round(st.maxhp * s.heal); P.hp = Math.min(st.maxhp, P.hp + v); this.num(this.heroPos().x, this.heroPos().y - 40, v, '#5ad04a', '+'); this.sparkle(this.heroPos().x, this.heroPos().y - 30, ['#9aff8a', '#ffffff']); await wait(0.5); return; }
        if (s.buff) { await this.say('Coragem! Sua força aumentou!'); Audio.sfx('magic'); h.buffT = 3; this.sparkle(this.heroPos().x, this.heroPos().y - 30, ['#ff8a5a', '#ffe060']); await wait(0.5); return; }
        if (!this.auto && targets.length > 1 && !act.target) target = await this.chooseTarget();
        await this.heroAttack(target, act.id);
      } else if (act.kind === 'item') {
        const it = Data.ITEMS[act.id]; P.bag[act.id]--; if (P.bag[act.id] <= 0) delete P.bag[act.id];
        await this.say(`Você usou ${it.name}!`);
        if (it.heal) { const v = Math.min(st.maxhp - P.hp, it.heal); P.hp += v; Audio.sfx('heal'); this.num(this.heroPos().x, this.heroPos().y - 40, it.heal, '#5ad04a', '+'); }
        if (it.stars) { h.stars = Math.min(5, h.stars + it.stars); Audio.sfx('star'); }
        if (it.cure) { h.sleep = 0; h.poison = 0; }
        if (it.revive) { h.feather = true; await this.say('A pena vai te proteger!'); }
        await wait(0.4);
      } else if (act.kind === 'defend') {
        h.defending = true; h.stars = Math.min(5, h.stars + 1); Audio.sfx('block');
        await this.say('Você se defendeu e ganhou uma estrela!');
      } else if (act.kind === 'flee') {
        if (this.boss) { await this.say('Não dá para fugir dessa luta!'); return; }
        const ok = st.agi >= Math.max(...targets.map(e => e.agi)) || Math.random() < 0.7;
        if (ok) { Audio.sfx('back'); await this.say('Você fugiu!'); await this.finish('flee'); }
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
    async heroAttack(target, skillId) {
      const P = Game.p, h = this.hero, st = this.st;
      const s = skillId ? Data.SKILLS[skillId] : null;
      const wt = Data.WEAPON_TYPES[st.wtype] || { name: 'Espada', atk: 1, acc: 1, magic: 1 };
      await this.say(s ? `Você usou ${s.name}!` : `Você atacou com ${st.wtype === 'madeira' ? 'a espada de madeira' : (P.equip.arma ? P.equip.arma.name : 'a espada')}!`);
      // timing: anel que encolhe
      let timing = 'none';
      if (!this.auto) timing = await this.ringPrompt(target);
      h.pose = 'attack'; Tween.to(h, { x: 14 }, 0.12);
      await wait(0.14);
      const hits = s && s.hits ? s.hits : 1;
      for (let k = 0; k < hits; k++) {
        if (target.dead) break;
        // acerto
        const acc = s ? 0.95 : wt.acc;
        if (target.ai.includes('evasive') && !s && Math.random() < 0.3) { Audio.sfx('miss'); this.num(target.x, target.ty - 40, 'Errou!', '#ffffff'); await wait(0.4); continue; }
        if (Math.random() > acc && timing !== 'perfect' && !this.missedLast) { this.missedLast = true; Audio.sfx('miss'); this.num(target.x, target.ty - 40, 'Errou!', '#ffffff'); await wait(0.4); continue; }
        this.missedLast = false;
        const elem = s ? s.elem : st.elem;
        const power = s ? s.power * (wt.magic || 1) : 10;
        let atk = st.atk * (h.buffT > 0 ? 1.3 : 1) * (h.courage ? 1.25 : 1);
        let mult = Data.elemMult(elem, target.elem);
        if (target.type === 'chuvisca' && elem === 'sol') mult = 1.5;
        const tmul = timing === 'perfect' ? 1.5 : 1;
        let dmg = Math.max(1, Math.round((atk * power / 10 - target.def / 2) * mult * tmul * (0.9 + Math.random() * 0.2)));
        if (target.shell) dmg = Math.max(1, Math.round(dmg / 3));
        if (target.stunned) dmg *= 2;
        if (target.decoy) dmg = target.hp;
        this.fx(elem, target);
        Audio.sfx(timing === 'perfect' ? 'crit' : (elem && s ? { fogo: 'fire', agua: 'water', planta: 'leaf', sol: 'light' }[elem] : 'hit'));
        if (timing === 'perfect') { Audio.sfx('perfect'); this.num(target.x, target.ty - 58, 'Perfeito!', '#ffd84a'); h.stars = Math.min(5, h.stars + 1); }
        this.damageEnemy(target, dmg, timing === 'perfect', mult);
        if (st.wtype === 'martelo' && Math.random() < 0.15 && !target.boss) { target.stunned = 1; this.num(target.x, target.ty - 70, 'Tonto!', '#ffffff'); }
        await wait(0.35);
      }
      Tween.to(h, { x: 0 }, 0.2); h.pose = 'idle';
      if (target.hp <= 0 && !target.dead) await this.defeatEnemy(target);
      // reações de chefe ao dano
      if (this.onHit) await this.onHit(target);
      if (target.decoy && target.dead) { await this.say('Era de mentira! Ele soltou esporos em você!'); const d = Math.max(1, Math.round(this.st.maxhp * 0.08)); Game.p.hp = Math.max(1, Game.p.hp - d); this.num(this.heroPos().x, this.heroPos().y - 50, d, '#ff6a6a'); Audio.sfx('hit'); }
      const mult = Data.elemMult(s ? s.elem : st.elem, target.elem);
      if (mult > 1 && !target.decoy) await this.say('Foi super eficaz!');
      else if (mult < 1) await this.say('Não foi muito eficaz...');
      if (target.shell) await this.say('O casco protegeu!');
    },
    damageEnemy(e, dmg, crit, mult) {
      e.hp = Math.max(0, e.hp - dmg); e.flash = 6;
      Engine.shake = crit ? 6 : 3;
      this.num(e.x, e.ty - 36, dmg, crit ? '#ffd84a' : mult > 1 ? '#ff8a5a' : '#ffffff');
      if (mult > 1) { Engine.flash = 0.25; Engine.flashColor = '#ffffff'; }
    },
    async defeatEnemy(e) {
      e.dead = true;
      if (e.decoy) { Audio.sfx('back'); this.poof(e, ['#d0c8e8', '#ffffff']); Tween.to(e, { alpha: 0 }, 0.3); await wait(0.3); e.removed = true; this.layout(); this.alive().forEach(o => Tween.to(o, { x: o.tx }, 0.3)); return; }
      // a névoa sai: o bichinho fica livre
      Audio.sfx('magic');
      this.poof(e, ['#b0a0d8', '#8a7ab8', '#e0d8f0']);
      e.freed = true;
      await wait(0.35);
      this.poof(e, ['#ff8ac8', '#8ae8ff', '#ffe04a', '#9aff8a']);
      e.hop = 1;
      Game.p.album[e.type] = (Game.p.album[e.type] || 0) + 1;
      if (!e.boss) await this.say(`${e.name} ficou livre da névoa!`);
      Tween.to(e, { x: W + 60 }, 0.8, 'inQuad', () => { e.removed = true; });
    },
    // ---------- Pipoca ----------
    async pipocaPhase() {
      const P = Game.p; if (!P.flags.pipoca) return;
      this.pipT++; if (this.pipT % 3 !== 0) return;
      const st = this.st;
      if (P.hp < st.maxhp * 0.5) {
        await this.say('Pipoca jogou pipoca quentinha em você!'); Audio.sfx('heal');
        const v = Math.round(st.maxhp * 0.15); P.hp = Math.min(st.maxhp, P.hp + v); this.num(this.heroPos().x, this.heroPos().y - 40, v, '#5ad04a', '+');
        this.sparkle(this.heroPos().x + 40, this.heroPos().y - 30, ['#fff4c0', '#ffe080']);
      } else {
        const e = this.alive().find(x => x.shiny) || this.alive()[0]; if (!e) return;
        await this.say('Pipoca espirrou! Atchim!'); Audio.sfx('sneeze');
        const fire = !!P.abilities.fogo;
        const dmg = Math.max(1, Math.round(this.st.atk * (fire ? 0.9 : 0.5) * Data.elemMult(fire ? 'fogo' : null, e.elem)));
        this.fx(fire ? 'fogo' : 'pipoca', e); this.damageEnemy(e, e.decoy ? e.hp : dmg, false, 1);
        if (!e.boss && Math.random() < 0.3) { e.distracted = true; this.num(e.x, e.ty - 60, 'Distraído!', '#ffffff'); }
        await wait(0.4);
        if (e.hp <= 0 && !e.dead) await this.defeatEnemy(e);
      }
    },
    // ---------- Turno dos inimigos ----------
    async enemyPhase() {
      for (const e of this.alive()) {
        if (this.over) return;
        if (e.dead) continue;
        e.turns++;
        if (e.distracted) { e.distracted = false; await this.say(`${e.name} está olhando a pipoca...`); continue; }
        if (e.stunned > 0) { e.stunned--; await this.say(`${e.name} está tonto!`); continue; }
        if (window.Bosses && Bosses[e.ai[0]]) { await Bosses[e.ai[0]](this, e); if (Game.p.hp <= 0) { await this.heroDown(); if (this.over) return; } continue; }
        await this.enemyAI(e);
        if (Game.p.hp <= 0) { await this.heroDown(); if (this.over) return; }
      }
    },
    async enemyAI(e) {
      const ai = e.ai[0], P = Game.p;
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
      if (twice && Game.p.hp > 0) { await this.say('Atacou de novo!'); await this.enemyHit(e, 0.8); }
      if (ai === 'poison' && Math.random() < 0.35 && !this.hero.poison) { this.hero.poison = 3; await this.say('Você foi envenenad{o|a}!'); }
    },
    async enemyHit(e, power = 1, label) {
      const P = Game.p, h = this.hero, st = this.st;
      if (!label) await this.say(`${e.name} atacou!`);
      // investida
      Tween.to(e, { lunge: 1 }, 0.18, 'inQuad');
      let block = 'none';
      if (!this.auto) block = await this.blockPrompt(0.38);
      else await wait(0.38);
      if (Math.random() > 0.9 && !this.missedEnemy) { this.missedEnemy = true; Tween.to(e, { lunge: 0 }, 0.2); Audio.sfx('miss'); this.num(this.heroPos().x, this.heroPos().y - 50, 'Errou!', '#ffffff'); await wait(0.4); return; }
      this.missedEnemy = false;
      const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
      let dmg = (e.atk * e.buff * 1.0 * power - st.def / 2 * (h.courage ? 1.25 : 1));
      dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2) * diff.taken));
      if (h.defending) dmg = Math.round(dmg * (0.5 - st.block));
      if (block === 'perfect') dmg = 0; else if (block === 'good') dmg = Math.round(dmg * 0.5);
      if (block !== 'none') { Audio.sfx('block'); this.num(this.heroPos().x, this.heroPos().y - 66, block === 'perfect' ? 'Bloqueio perfeito!' : 'Bloqueou!', '#8ad8ff'); }
      else Audio.sfx('hit');
      dmg = Math.max(block === 'perfect' ? 0 : 1, dmg);
      P.hp = Math.max(0, P.hp - dmg);
      if (P.hp <= 0 && diff.saveFatal && !h.savedFatal) { P.hp = 1; h.savedFatal = true; }
      if (dmg > 0) { h.flash = 6; h.pose = 'hurt'; Engine.shake = power > 1.5 ? 8 : 4; this.num(this.heroPos().x, this.heroPos().y - 50, dmg, '#ff6a6a'); }
      if (this.st.perks.thorns && dmg > 0) { const r = Math.max(1, Math.round(dmg * 0.25)); e.hp = Math.max(1, e.hp - r); this.num(e.x, e.ty - 36, r, '#ffffff'); }
      Tween.to(e, { lunge: 0 }, 0.25);
      await wait(0.45); h.pose = 'idle';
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
      await this.say(`Vitória! +${xp} XP e ${coins} moedas!`, true);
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
      this.ui = 'none';
      await this.finish('win', async () => {
        if (ups.length) await WorldAPI.levelUps(ups);
        for (const d of drops) await WorldAPI.give(d);
      });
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
    ringPrompt(target) {
      return new Promise(res => {
        const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
        const win = diff.window + (this.st.perks.crit ? 0.08 : 0) + (Game.p.equip.escudo && 0);
        this.ring = { t: 0, dur: 0.75, win, target, res, done: false };
      });
    },
    blockPrompt(dur) {
      return new Promise(res => {
        const diff = Data.DIFF[Game.settings.diff] || Data.DIFF.normal;
        this.block = { t: 0, dur, win: diff.window, res, done: false, pressedAt: null };
      });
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
      // arco de corte
      this.slash = { x, y, t: 0 };
    },
    // ---------- Update / Input ----------
    update() {
      this.t += 1 / 60;
      Gfx.Particles.update();
      for (let i = this.nums.length - 1; i >= 0; i--) { const n = this.nums[i]; n.t++; if (n.t < 30) { n.oy += n.vy; n.vy += 0.22; if (n.oy > 0) { n.oy = 0; n.vy *= -0.4; } } if (n.t > 60) this.nums.splice(i, 1); }
      if (this.slash) { this.slash.t++; if (this.slash.t > 10) this.slash = null; }
      this.enemies.forEach(e => { if (e.flash > 0) e.flash--; });
      if (this.hero.flash > 0) this.hero.flash--;
      if (this.msgShown < this.msg.length) this.msgShown += 2;
      // AUTO sempre disponível
      if (!this.over && Input.takeTap(BTN.auto)) { this.auto = !this.auto; Game.p.auto = this.auto; Game.save(); Audio.sfx('ok'); if (this.auto && this.ui === 'menu') this.pick({ kind: 'auto' }); }
      // anel de ataque
      if (this.ring && !this.ring.done) {
        const r = this.ring; r.t += 1 / 60;
        const hit = Input.pressed('a') || Input.anyTap();
        if (hit) { r.done = true; const off = Math.abs(r.t - r.dur); this.ring = null; r.res(off <= r.win / 2 ? 'perfect' : 'none'); return; }
        if (r.t > r.dur + r.win) { r.done = true; this.ring = null; r.res('none'); }
        return;
      }
      if (this.block && !this.block.done) {
        const b = this.block; b.t += 1 / 60;
        const hit = Input.pressed('a') || Input.anyTap();
        if (hit && b.pressedAt === null) b.pressedAt = b.t;
        if (b.t >= b.dur) {
          b.done = true; this.block = null;
          const pa = b.pressedAt;
          if (pa !== null && pa >= b.dur - b.win) { b.res(pa >= b.dur - b.win * 0.3 ? 'perfect' : 'good'); }
          else b.res('none');
        }
        return;
      }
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
      if (!this.boss && Input.takeTap(BTN.fugir)) chosen = 'fugir';
      if (!chosen) return;
      Audio.sfx('ok');
      if (chosen === 'lutar') this.pick({ kind: 'attack' });
      else if (chosen === 'golpes') { if (!P.skillSlots.length) { this.msg = 'Você ainda não aprendeu golpes. Suba de nível!'; return; } this.ui = 'skills'; this.subSel = 0; }
      else if (chosen === 'mochila') { if (!Object.keys(P.bag).length) { this.msg = 'A mochila está vazia.'; return; } this.ui = 'bag'; this.subSel = 0; }
      else if (chosen === 'defender') this.pick({ kind: 'defend' });
      else if (chosen === 'fugir') this.pick({ kind: 'flee' });
      else if (chosen === 'conversar') this.pick({ kind: 'talk' });
      else if (chosen === 'abracar') this.pick({ kind: 'hug' });
    },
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
      // inimigos
      for (const e of this.enemies) {
        if (e.removed) continue;
        let spr = this.sprite(e, e.lunge > 0.5 ? 2 : frame);
        const bob = e.freed ? -Math.abs(Math.sin(this.t * 10)) * 6 : 0;
        const x = Math.round(e.x - spr.width / 2 - e.lunge * 18), y = Math.round(e.ty - spr.height + 4 + bob + e.lunge * 6);
        ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(Math.round(e.x - spr.width * 0.35), e.ty, Math.round(spr.width * 0.7), 3);
        ctx.globalAlpha = e.alpha;
        if (e.flash > 0 && e.flash % 2 === 0) spr = Gfx.silhouette(spr);
        ctx.drawImage(spr, x, y);
        ctx.globalAlpha = 1;
        if (e.shiny && !e.dead) { for (let i = 0; i < 3; i++) { const a = this.t * 3 + i * 2.1; ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 18), Math.round(e.ty - 20 + Math.sin(a) * 14), 2, 2); } }
        if (e.shell && !e.dead) Font.draw(ctx, '▲', x + spr.width - 6, y - 4, '#8ad8ff', '#241a30');
        if (e.charging && !e.dead) { const k = Math.sin(this.t * 12) > 0; Font.draw(ctx, '!!', x + spr.width / 2 - 4, y - 14, k ? '#ff5a5a' : '#ffd84a', '#241a30'); }
        if (e.stunned && !e.dead) Font.draw(ctx, '★ ★', x + spr.width / 2 - 10, y - 10 + Math.round(Math.sin(this.t * 6) * 2), '#ffd84a', '#241a30');
        if (this.ui === 'target' && this.alive()[this.targetSel] === e) Font.draw(ctx, '▼', e.x - 3, y - 14 + Math.round(Math.sin(this.t * 8) * 2), '#ff5a5a', '#241a30');
      }
      // anel de timing
      if (this.ring) {
        const r = this.ring, k = Math.max(0, 1 - r.t / r.dur);
        const cx = r.target.x, cy = r.target.ty - 22, rad = 10 + k * 40;
        ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.stroke();
        Font.drawCentered(ctx, 'Toque agora!', cx, cy + 34, '#fff', '#241a30');
      }
      // heroína
      const hp = this.heroPos();
      let hs = Hero.battleSprite(P.look, P.equip, h.pose === 'attack' ? 'attack' : h.pose === 'hurt' ? 'hurt' : 'idle', P.gender);
      if (h.flash > 0 && h.flash % 2 === 0) hs = Gfx.silhouette(hs, '#ff8a8a');
      const breath = frame && h.pose === 'idle' ? 1 : 0;
      ctx.fillStyle = 'rgba(30,20,60,0.28)'; ctx.fillRect(hp.x - 16, hp.y - 1, 28, 2); ctx.fillRect(hp.x - 13, hp.y + 1, 22, 1);
      ctx.drawImage(hs, hp.x - 30, hp.y - hs.height + 2 + breath);
      if (h.defending) { ctx.globalAlpha = 0.5 + Math.sin(this.t * 8) * 0.2; ctx.strokeStyle = '#8ad8ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(hp.x, hp.y - 38, 32, 42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      if (st.aura) for (let i = 0; i < 4; i++) { const a = this.t * 2 + i * 1.6; ctx.fillStyle = '#fff6a0'; ctx.fillRect(Math.round(hp.x + Math.cos(a) * 26), Math.round(hp.y - 30 + Math.sin(a * 1.3) * 26), 1, 1); }
      if (h.sleep) Font.draw(ctx, 'Zz', hp.x + 16, hp.y - 84 - Math.round(this.t * 6) % 6, '#ffffff', '#241a30');
      // Pipoca
      if (P.flags.pipoca && window.Creatures && Creatures.defs.pipoca) {
        const ps = Creatures.battle('pipoca', frame);
        ctx.drawImage(ps, hp.x + 42, hp.y - ps.height - 2 + Math.round(Math.sin(this.t * 3) * 2));
      }
      // bloqueio
      if (this.block) {
        const b = this.block, inWin = b.t >= b.dur - b.win;
        ctx.drawImage(UI.icon('defender'), hp.x - 14, hp.y - 98, 28, 28);
        Font.drawCentered(ctx, inWin ? 'AGORA!' : 'Prepare...', hp.x, hp.y - 112, inWin ? '#ffd84a' : '#ffffff', '#241a30');
      }
      Gfx.Particles.draw(ctx);
      if (this.slash) { const s = this.slash; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.globalAlpha = 1 - s.t / 10; ctx.beginPath(); ctx.moveTo(s.x - 18 + s.t, s.y - 18); ctx.lineTo(s.x + 18 - s.t, s.y + 14); ctx.stroke(); ctx.globalAlpha = 1; }
      // números
      for (const n of this.nums) { const a = n.t > 45 ? (60 - n.t) / 15 : 1; ctx.globalAlpha = a; Font.drawCentered(ctx, '' + n.text, n.x, n.y + n.oy, n.color, '#241a30', n.big && n.text.length < 5 ? 2 : 1); ctx.globalAlpha = 1; }
      this.drawEnemyInfo(ctx);
      this.drawHeroInfo(ctx);
      this.drawUI(ctx);
      if (this.fadeOut) { ctx.fillStyle = `rgba(20,16,24,${this.fadeOut})`; ctx.fillRect(0, 0, W, H); }
      UI.drawToasts(ctx);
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
    drawUI(ctx) {
      const P = Game.p;
      // AUTO
      const ab = Object.assign({}, BTN.auto, { h1: this.auto ? 130 : 220, s1: this.auto ? 60 : 10 });
      Gfx.button(ctx, ab, this.auto);
      Font.drawCentered(ctx, this.auto ? 'AUTO ✓' : 'AUTO', ab.x + ab.w / 2, ab.y + 6 + (this.auto ? 2 : 0), '#fff', 'rgba(20,16,24,0.6)');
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
          Gfx.button(ctx, b);
          ctx.drawImage(UI.icon(b.icon), b.x + 8, b.y + 8);
          Font.draw(ctx, b.label, b.x + 26, b.y + 9, '#fff', 'rgba(20,16,24,0.6)');
          // seta de eficácia para Lutar
          if (k === 'lutar') { const t = this.alive()[0]; const m = t ? Data.elemMult(this.st.elem, t.elem) : 1; if (m > 1) Font.draw(ctx, '▲', b.x + b.w - 12, b.y + 3, '#9aff8a', '#241a30'); else if (m < 1) Font.draw(ctx, '▼', b.x + b.w - 12, b.y + 3, '#b0a8c0', '#241a30'); }
          if (this.menuSel === i && !Input.usingTouch) { ctx.strokeStyle = '#fff'; ctx.strokeRect(b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 4); }
        });
        if (!this.boss) { Gfx.button(ctx, BTN.fugir); ctx.drawImage(UI.icon('fugir'), BTN.fugir.x + 4, BTN.fugir.y + 4); Font.draw(ctx, 'Fugir', BTN.fugir.x + 22, BTN.fugir.y + 6, '#fff', 'rgba(20,16,24,0.6)'); }
        if (!this.msg) { Gfx.panel(ctx, 6, H - 46, W - 210, 40, '#5a9ae8'); Font.draw(ctx, 'O que vai fazer?', 14, H - 39, UI.TEXT, UI.TEXT_SH); }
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
          if (s.power && t) { const m = Data.elemMult(s.elem, t.elem); const pulse = Math.sin(this.t * 8) > 0; if (m > 1) Font.draw(ctx, '▲', r.x + r.w - 12, r.y + 3 - (pulse ? 1 : 0), '#9aff8a', '#241a30'); else if (m < 1) Font.draw(ctx, '▼', r.x + r.w - 12, r.y + 3, '#b0a8c0', '#241a30'); }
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

  function placeholder(type) {
    const k = 'ph' + type; if (mistCache[k]) return mistCache[k];
    const c = Gfx.renderFigure([{ t: 'e', x: 20, y: 20, rx: 16, ry: 14, ramp: R(hash(type.length, 3) * 360, 60, 55) }, { t: 'e', x: 14, y: 17, rx: 2, ry: 3, solid: '#241a30', z: 2 }, { t: 'e', x: 26, y: 17, rx: 2, ry: 3, solid: '#241a30', z: 2 }], 40, 36, { outline: '#241a30' });
    mistCache[k] = c; return c;
  }

  Battle.placeholderSmall = type => { const k = 'phs' + type; if (mistCache[k]) return mistCache[k]; const c = Gfx.renderFigure([{ t: 'e', x: 8, y: 9, rx: 7, ry: 6, ramp: R(hash(type.length, 3) * 360, 60, 55) }], 16, 16, { outline: '#241a30' }); mistCache[k] = c; return c; };
  window.Battle = Battle;
})();
