// Utilidades gráficas: rampas de cor, sprites em grade, rasterizador de volumes
// com sombreamento por normal + Bayer e contorno automático, partículas.
(function () {
  const toward = (h, t, a) => { const d = ((t - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(a, Math.abs(d)); };
  // rampa de 5 tons: [brilho, luz, base, sombra, contorno]
  function ramp(h, s, l) {
    return [
      [toward(h, 55, 16), s - 12, Math.min(96, l + 26)],
      [toward(h, 55, 9), s - 5, l + 13],
      [h, s, l],
      [toward(h, 250, 15), s + 8, l - 15],
      [toward(h, 250, 28), s + 4, Math.max(6, l - 33)],
    ].map(([H, S, L]) => `hsl(${((H % 360) + 360) % 360},${Math.max(0, Math.min(100, S))}%,${Math.max(0, Math.min(100, L))}%)`);
  }
  // converte hsl string -> [r,g,b]
  const _cv = document.createElement('canvas').getContext('2d');
  function rgb(c) { _cv.fillStyle = c; const s = _cv.fillStyle; if (s[0] === '#') return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16)]; const m = s.match(/\d+/g); return [+m[0], +m[1], +m[2]]; }

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return c; }

  // ---- Sprites em grade de caracteres ----
  // map: char -> cor (string) ou null
  function gridSprite(rows, map, flip = false) {
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    const c = makeCanvas(w, h), x = c.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = map[r[i]]; if (!col) continue; x.fillStyle = col; x.fillRect(flip ? w - 1 - i : i, y, 1, 1); } });
    return c;
  }
  function drawGrid(ctx, rows, map, ox, oy, flip = false) {
    const w = Math.max(...rows.map(r => r.length));
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = map[r[i]]; if (!col) continue; ctx.fillStyle = col; ctx.fillRect(ox + (flip ? w - 1 - i : i), oy + y, 1, 1); } });
  }

  // ---- Rasterizador de volumes ----
  // Uma "figura" é uma lista de formas; cada forma tem tipo, geometria, rampa e z.
  // Pinta por pixel a forma de maior z, calcula a normal (esfera/elipsoide) e quantiza a luz.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
  const L = (() => { const v = [-0.55, -0.7, 0.45]; const n = Math.hypot(...v); return v.map(a => a / n); })();

  function insideShape(s, px, py) {
    // retorna {nx,ny,nz} se dentro, senão null
    if (s.ymax != null && py > s.ymax) return null;
    if (s.ymin != null && py < s.ymin) return null;
    switch (s.t) {
      case 'l': { // segmento com espessura (cilindro): x1,y1,x2,y2,w
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len2 = dx * dx + dy * dy || 1;
        let t = ((px - s.x1) * dx + (py - s.y1) * dy) / len2; t = Math.max(0, Math.min(1, t));
        const qx = s.x1 + dx * t - px, qy = s.y1 + dy * t - py, r = s.w / 2;
        if (qx * qx + qy * qy > r * r) return null;
        const len = Math.sqrt(len2), nxp = -dy / len, nyp = dx / len;
        const side = Math.max(-1, Math.min(1, ((px - s.x1) * nxp + (py - s.y1) * nyp) / r));
        return { nx: nxp * side, ny: nyp * side, nz: Math.sqrt(Math.max(0.05, 1 - side * side)) };
      }
      case 'e': { // elipse/elipsoide: x,y centro, rx, ry, rot opcional
        let dx = px - s.x, dy = py - s.y;
        if (s.rot) { const c = Math.cos(-s.rot), si = Math.sin(-s.rot); const tx = dx * c - dy * si; dy = dx * si + dy * c; dx = tx; }
        const u = dx / s.rx, v = dy / s.ry, d = u * u + v * v;
        if (d > 1) return null;
        const nz = Math.sqrt(1 - d) * (s.flat ? 0.4 : 1);
        let nx = u, ny = v;
        if (s.rot) { const c = Math.cos(s.rot), si = Math.sin(s.rot); const tx = nx * c - ny * si; ny = nx * si + ny * c; nx = tx; }
        return { nx, ny, nz };
      }
      case 'r': { // retângulo arredondado (cilindro vertical): x,y,w,h,r
        if (px < s.x || px >= s.x + s.w || py < s.y || py >= s.y + s.h) return null;
        const r = s.r || 0;
        const cx = Math.min(Math.max(px, s.x + r), s.x + s.w - r), cy = Math.min(Math.max(py, s.y + r), s.y + s.h - r);
        if (r && Math.hypot(px - cx, py - cy) > r) return null;
        const u = ((px - s.x) / s.w) * 2 - 1;
        const v = s.round ? ((py - s.y) / s.h) * 2 - 1 : 0;
        const nz = Math.sqrt(Math.max(0, 1 - u * u * 0.8 - v * v * 0.5));
        return { nx: u * 0.9, ny: v * 0.5 - 0.15, nz };
      }
      case 'p': { // polígono: pts [[x,y]...]
        const pts = s.pts; let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
          if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
        }
        if (!inside) return null;
        // normal aproximada pelo centróide
        if (!s._c) { let cx = 0, cy = 0, rr = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length; pts.forEach(p => { rr = Math.max(rr, Math.hypot(p[0] - cx, p[1] - cy)); }); s._c = [cx, cy, rr]; }
        const [cx, cy, rr] = s._c; const u = (px - cx) / rr, v = (py - cy) / rr;
        return { nx: u * 0.7, ny: v * 0.7, nz: Math.sqrt(Math.max(0.1, 1 - (u * u + v * v) * 0.5)) };
      }
    }
    return null;
  }

  // shapes: [{t, ..., ramp:[5 cores], z, glow?, solid? (cor única), noOutline?}]
  // opts: {w,h, outline: cor, light:boost}
  function renderFigure(shapes, w, h, opts = {}) {
    const c = makeCanvas(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h); const D = img.data;
    const owner = new Int16Array(w * h).fill(-1);
    const rampsRGB = shapes.map(s => (s.ramp || [s.solid, s.solid, s.solid, s.solid, s.solid]).map(rgb));
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      let best = -1, bz = -1e9, bn = null;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i]; const z = s.z || 0;
        if (z < bz) continue;
        const n = insideShape(s, px + 0.5, py + 0.5);
        if (n && z >= bz) { best = i; bz = z; bn = n; }
      }
      if (best < 0) continue;
      owner[py * w + px] = best;
      const s = shapes[best]; const R = rampsRGB[best];
      let col;
      if (s.solid) col = R[2];
      else {
        let li = bn.nx * L[0] + bn.ny * L[1] + bn.nz * L[2];
        li = li * 0.75 + 0.25 + (s.light || 0) + (opts.light || 0);
        li += BAYER[(py & 3) * 4 + (px & 3)] * 0.12;
        const idx = li > 0.86 ? 0 : li > 0.62 ? 1 : li > 0.32 ? 2 : 3;
        col = R[idx];
      }
      const o = (py * w + px) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
    }
    // contorno interno entre formas de rampas diferentes (linhas de divisão) e externo
    const outline = opts.outline ? rgb(opts.outline) : null;
    const out = new Uint8ClampedArray(D);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px, me = owner[i];
      if (me < 0) {
        if (!outline) continue;
        // pixel vazio vizinho de forma -> contorno externo
        let n = -1;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
          const q = owner[qy * w + qx]; if (q >= 0 && !shapes[q].noOutline) { n = q; break; }
        }
        if (n >= 0) { const col = shapes[n].outline ? rgb(shapes[n].outline) : (opts.colorOutline ? rampsRGB[n][4] : outline); const o = i * 4; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255; }
      } else if (opts.innerLines) {
        // linha interna quando a forma vizinha de cima/esquerda tem z menor (borda da forma da frente)
        const s = shapes[me];
        if (s.noInner) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
          const q = owner[qy * w + qx];
          if (q >= 0 && q !== me && (shapes[q].z || 0) < (s.z || 0) && shapes[q].ramp !== s.ramp) {
            const col = rampsRGB[me][4]; const o = i * 4; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; break;
          }
        }
      }
    }
    img.data.set(out); x.putImageData(img, 0, 0);
    return c;
  }

  // silhueta branca de um canvas (flash de dano)
  function silhouette(src, color = '#fff') {
    const c = makeCanvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function flipCanvas(src) { const c = makeCanvas(src.width, src.height), x = c.getContext('2d'); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; }

  // ---- Partículas ----
  const Particles = {
    list: [],
    add(p) { if (this.list.length > 220) this.list.shift(); this.list.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 30, t: 0, size: 1, color: '#fff', fade: true }, p)); },
    burst(x, y, n, opts) {
      for (let i = 0; i < n; i++) {
        const a = (opts.angle != null ? opts.angle : Math.random() * Math.PI * 2) + (Math.random() - 0.5) * (opts.spread != null ? opts.spread : Math.PI * 2);
        const sp = (opts.speed || 1.5) * (0.4 + Math.random() * 0.8);
        const colors = opts.colors || [opts.color || '#fff'];
        this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opts.g || 0, life: (opts.life || 30) * (0.6 + Math.random() * 0.6), size: opts.size || 1, color: colors[(Math.random() * colors.length) | 0], colors: opts.cycle ? colors : null, drag: opts.drag || 0.98 });
      }
    },
    update() {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i]; p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag || 1; p.vy *= p.drag || 1;
        if (p.t >= p.life) this.list.splice(i, 1);
      }
    },
    draw(ctx, ox = 0, oy = 0) {
      for (const p of this.list) {
        const k = p.t / p.life;
        let col = p.color; if (p.colors) col = p.colors[Math.min(p.colors.length - 1, Math.floor(k * p.colors.length))];
        ctx.fillStyle = col;
        const s = p.fade && k > 0.7 ? Math.max(1, Math.round(p.size * (1 - (k - 0.7) / 0.3))) : p.size;
        ctx.fillRect(Math.round(p.x - ox - s / 2), Math.round(p.y - oy - s / 2), s, s);
      }
    },
    clear() { this.list.length = 0; },
  };

  // Desenha um painel estilo DS
  function panel(ctx, x, y, w, h, accent = '#5a9ae8', bg = '#fffaf0') {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#141018'; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4); ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = accent; ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = bg; ctx.fillRect(x + 4, y + 3, w - 8, h - 6); ctx.fillRect(x + 3, y + 4, w - 6, h - 8);
    ctx.fillStyle = 'rgba(176,168,192,0.6)'; ctx.fillRect(x + 4, y + 3, w - 8, 1); ctx.fillRect(x + 3, y + 4, 1, h - 8);
  }
  // botão grande para toque
  function button(ctx, b, pressed = false) {
    const off = pressed ? 2 : 0;
    const r = ramp(b.h1, b.s1 || 70, b.l1 || 55);
    ctx.fillStyle = '#141018';
    ctx.fillRect(b.x + 2, b.y + off, b.w - 4, b.h); ctx.fillRect(b.x, b.y + 2 + off, b.w, b.h - 4); ctx.fillRect(b.x + 1, b.y + 1 + off, b.w - 2, b.h - 2);
    if (!pressed) { ctx.fillStyle = r[4]; ctx.fillRect(b.x + 2, b.y + b.h, b.w - 4, 2); ctx.fillRect(b.x + 1, b.y + b.h - 1, b.w - 2, 2); }
    ctx.fillStyle = r[2]; ctx.fillRect(b.x + 2, b.y + 1 + off, b.w - 4, b.h - 2); ctx.fillRect(b.x + 1, b.y + 2 + off, b.w - 2, b.h - 4);
    ctx.fillStyle = r[1]; ctx.fillRect(b.x + 2, b.y + 2 + off, b.w - 4, Math.floor(b.h / 2) - 2);
    ctx.fillStyle = r[0]; ctx.fillRect(b.x + 3, b.y + 2 + off, b.w - 6, 1);
    ctx.fillStyle = r[3]; ctx.fillRect(b.x + 2, b.y + b.h - 3 + off, b.w - 4, 1);
    if (b.disabled) { ctx.fillStyle = 'rgba(40,30,60,0.55)'; ctx.fillRect(b.x + 1, b.y + 1 + off, b.w - 2, b.h - 2); }
  }

  window.Gfx = { ramp, rgb, makeCanvas, gridSprite, drawGrid, renderFigure, silhouette, flipCanvas, Particles, panel, button, toward };
})();
