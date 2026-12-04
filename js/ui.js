// Interface: caixas de diálogo, escolhas, avisos, ícones, botões de toque e menus.
(function () {
  const W = Engine.W, H = Engine.H;
  const TEXT = '#2b2340', TEXT_SH = '#b4a8d0';

  // ---------- Ícones (12x12) desenhados por código ----------
  const iconCache = {};
  function icon(name, extra) {
    const key = name + (extra || '');
    if (iconCache[key]) return iconCache[key];
    const R = Gfx.ramp; let S = [];
    const e = (x, y, rx, ry, ramp, z = 1, o = {}) => S.push(Object.assign({ t: 'e', x, y, rx, ry, ramp, z }, o));
    const p = (pts, ramp, z = 1, o = {}) => S.push(Object.assign({ t: 'p', pts, ramp, z }, o));
    const r = (x, y, w, h, ramp, z = 1, o = {}) => S.push(Object.assign({ t: 'r', x, y, w, h, ramp, z }, o));
    let w = 14, h = 14;
    switch (name) {
      case 'fogo': p([[7, 1], [11, 7], [11, 10], [7, 13], [3, 10], [3, 7]], R(15, 90, 55)); e(7, 9, 2, 3, R(45, 95, 65), 2); break;
      case 'agua': p([[7, 1], [11, 8], [7, 13], [3, 8]], R(210, 80, 55)); e(7, 9, 4, 4, R(210, 80, 55)); e(6, 8, 1, 2, null, 2, { solid: '#d0f0ff' }); break;
      case 'planta': e(7, 7, 6, 3, R(115, 60, 45), 1, { rot: -0.7 }); r(6, 9, 1, 4, R(30, 40, 35), 0); break;
      case 'sol': e(7, 7, 4, 4, R(48, 95, 60), 2); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; e(7 + Math.cos(a) * 5.5, 7 + Math.sin(a) * 5.5, 1.3, 1.3, R(38, 95, 55)); } break;
      case 'nevoa': e(5, 8, 4, 3, R(260, 25, 70)); e(9, 7, 4, 4, R(260, 25, 75)); break;
      case 'lutar': case 'espada': p([[11, 1], [13, 3], [5, 11], [3, 9]], R(220, 15, 75), 2); r(1, 10, 4, 3, R(30, 50, 40), 3); p([[2, 7], [7, 12], [6, 13], [1, 8]], R(45, 80, 55), 3); break;
      case 'golpes': for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, b = a + Math.PI / 5; S.push({ t: 'p', pts: [[7 + Math.cos(a) * 6.5, 7.5 + Math.sin(a) * 6.5], [7 + Math.cos(b) * 2.8, 7.5 + Math.sin(b) * 2.8], [7 + Math.cos(b + Math.PI / 5) * 6.5, 7.5 + Math.sin(b + Math.PI / 5) * 6.5], [7, 7.5]], ramp: R(48, 95, 60), z: 1 }); } e(7, 7.5, 3, 3, R(48, 95, 60), 2); break;
      case 'mochila': r(2, 4, 10, 9, R(25, 55, 45), 1, { r: 2 }); r(3, 3, 8, 4, R(25, 55, 38), 2, { r: 2 }); r(6, 6, 2, 2, null, 3, { solid: '#ffd84a' }); r(4, 1, 6, 3, R(25, 40, 30), 0, { r: 1 }); break;
      case 'defender': case 'escudo': p([[2, 2], [12, 2], [12, 7], [7, 13], [2, 7]], R(215, 55, 55)); p([[4, 4], [10, 4], [10, 7], [7, 11], [4, 7]], R(45, 85, 60), 2); break;
      case 'fugir': p([[2, 7], [7, 2], [7, 5], [12, 5], [12, 9], [7, 9], [7, 12]], R(120, 10, 85)); break;
      case 'coracao': e(4.5, 5, 3.3, 3.3, R(350, 80, 58)); e(9.5, 5, 3.3, 3.3, R(350, 80, 58)); p([[1.5, 6], [12.5, 6], [7, 12.5]], R(350, 80, 58)); break;
      case 'estrela': for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, b = a + Math.PI / 5; p([[7 + Math.cos(a) * 6.5, 7.5 + Math.sin(a) * 6.5], [7 + Math.cos(b) * 2.8, 7.5 + Math.sin(b) * 2.8], [7 + Math.cos(b + Math.PI / 5) * 6.5, 7.5 + Math.sin(b + Math.PI / 5) * 6.5], [7, 7.5]], extra === 'off' ? R(250, 15, 40) : R(48, 95, 60)); } e(7, 7.5, 3, 3, extra === 'off' ? R(250, 15, 40) : R(48, 95, 60), 2); break;
      case 'cristal': p([[7, 1], [11, 6], [7, 13], [3, 6]], R(190, 80, 62)); p([[7, 1], [9, 6], [7, 13], [5, 6]], R(190, 70, 75), 2); break;
      case 'moeda': e(7, 7, 5, 5, R(45, 90, 55)); e(7, 7, 2, 3, R(45, 90, 70), 2, { flat: true }); break;
      case 'maca': e(7, 8, 5, 5, R(355, 80, 52)); r(7, 1, 1, 3, R(30, 40, 30), 2); e(9.5, 3, 2.5, 1.2, R(115, 60, 45), 2, { rot: -0.5 }); break;
      case 'pao': e(7, 8, 6, 4, R(35, 70, 55)); e(7, 6, 4, 2, R(40, 80, 70), 2, { flat: true }); break;
      case 'pocao': r(5, 1, 4, 3, R(30, 40, 50), 2); e(7, 9, 5, 4.5, R(280, 60, 60)); e(5, 8, 1, 2, null, 3, { solid: '#ffffff' }); break;
      case 'pena': p([[11, 1], [12, 3], [4, 13], [2, 12]], R(15, 90, 55)); p([[11, 1], [8, 9], [3, 12]], R(45, 95, 60), 2); break;
      case 'cha': r(3, 4, 7, 8, R(115, 40, 55), 1, { r: 2 }); e(11, 8, 2, 2, R(115, 40, 55)); break;
      case 'chave': e(4, 4, 3, 3, R(45, 85, 55)); r(5, 5, 7, 2, R(45, 85, 55), 1); r(10, 7, 2, 3, R(45, 85, 55)); break;
      case 'chave_g': e(4, 4, 3.5, 3.5, R(0, 70, 55)); r(5, 5, 8, 2, R(0, 70, 55)); r(9, 7, 2, 4, R(0, 70, 55)); r(12, 7, 1, 3, R(0, 70, 55)); break;
      case 'elmo': p([[2, 9], [3, 4], [7, 2], [11, 4], [12, 9]], R(220, 15, 72)); r(2, 8, 10, 3, R(220, 15, 60), 2); break;
      case 'peitoral': p([[2, 2], [12, 2], [11, 12], [3, 12]], R(220, 15, 72)); e(7, 6, 2, 2, R(45, 85, 60), 2); break;
      case 'braceletes': r(2, 3, 4, 9, R(220, 15, 72), 1, { r: 1 }); r(8, 3, 4, 9, R(220, 15, 72), 1, { r: 1 }); break;
      case 'botas': r(3, 1, 4, 9, R(25, 45, 40)); r(3, 8, 8, 4, R(25, 45, 40), 1, { r: 1 }); break;
      case 'arma': return icon('espada');
      case 'machado': r(6, 2, 2, 11, R(30, 45, 40)); p([[7, 2], [13, 1], [13, 8], [7, 6]], R(220, 15, 72), 2); break;
      case 'martelo': r(6, 5, 2, 8, R(30, 45, 40)); r(2, 1, 10, 5, R(220, 15, 72), 2, { r: 1 }); break;
      case 'lanca': p([[12, 0], [13, 3], [3, 13], [1, 12]], R(30, 45, 40)); p([[13, 0], [13, 5], [10, 3], [9, 1]], R(220, 15, 72), 2); break;
      case 'varinha': p([[9, 4], [10, 5], [3, 13], [2, 12]], R(30, 45, 40)); e(10, 4, 3, 3, R(320, 80, 65), 2); break;
      case 'voz': p([[1, 5], [4, 5], [8, 2], [8, 12], [4, 9], [1, 9]], R(220, 10, 85)); break;
      case 'menu': for (let i = 0; i < 3; i++) r(2, 2 + i * 4, 10, 2, R(220, 10, 90), 1); break;
      case 'album': r(2, 1, 10, 12, R(200, 50, 50), 1, { r: 1 }); e(7, 6, 3, 3, R(48, 90, 60), 2); break;
      case 'salvar': r(2, 2, 10, 10, R(215, 55, 50), 1, { r: 1 }); r(4, 2, 6, 4, R(220, 10, 90), 2); break;
      case 'engrenagem': e(7, 7, 5, 5, R(220, 10, 65)); e(7, 7, 2, 2, null, 2, { solid: '#2b2340' }); break;
      case 'pipoca': e(7, 8, 5, 4, R(25, 85, 58)); e(5, 6, 1.5, 2, null, 2, { solid: '#2b2340' }); e(9, 6, 1.5, 2, null, 2, { solid: '#2b2340' }); break;
      case 'conversar': e(7, 6, 6, 4.5, R(200, 20, 90)); p([[4, 9], [7, 9], [3, 13]], R(200, 20, 90)); break;
      case 'abracar': e(4.5, 5, 3.3, 3.3, R(330, 80, 70)); e(9.5, 5, 3.3, 3.3, R(330, 80, 70)); p([[1.5, 6], [12.5, 6], [7, 12.5]], R(330, 80, 70)); break;
      case 'mapa': p([[1, 3], [5, 1], [9, 3], [13, 1], [13, 11], [9, 13], [5, 11], [1, 13]], R(45, 55, 70)); r(5, 1, 1, 11, R(45, 40, 55), 2); r(9, 3, 1, 10, R(45, 40, 55), 2); e(10.5, 6, 1.6, 1.6, R(0, 80, 55), 3); break;
      case 'medalha': p([[3, 0], [6, 0], [8, 5], [5, 5]], R(215, 70, 55)); p([[8, 0], [11, 0], [9, 5], [6, 5]], R(355, 70, 55)); e(7, 9, 4.5, 4.5, R(45, 90, 56), 2); e(7, 9, 2, 2, R(45, 90, 72), 3, { flat: true }); break;
      default: e(7, 7, 5, 5, R(0, 0, 70));
    }
    const c = Gfx.renderFigure(S, w, h, { outline: '#241a30', innerLines: false });
    iconCache[key] = c; return c;
  }
  function itemIcon(it) {
    if (!it) return icon('?');
    if (typeof it === 'string') return icon(Data.ITEMS[it] ? Data.ITEMS[it].icon : it);
    if (it.kind === 'equip') {
      if (it.slot === 'arma') return equipIcon(it.type, it.mat, it.elem);
      return equipIcon(it.slot, it.mat, it.elem);
    }
    return icon('?');
  }
  // ícone de equipamento com a cor do material
  function equipIcon(kind, mat, elem) {
    const key = 'eq' + kind + mat + elem;
    if (iconCache[key]) return iconCache[key];
    const src = icon(kind);
    const c = Gfx.makeCanvas(14, 14), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    // tinge as partes metálicas com a cor do material
    const m = Hero.MATERIALS[mat]; if (m) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.55; x.fillStyle = m.ramp[2]; x.fillRect(0, 0, 14, 14); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    if (elem) { x.fillStyle = '#241a30'; x.fillRect(9, 9, 5, 5); x.fillStyle = Data.ELEMS[elem].color; x.fillRect(10, 10, 3, 3); }
    iconCache[key] = c; return c;
  }

  // ---------- Texto com gênero e nome ----------
  function fmt(t) {
    const P = window.Game && Game.p;
    if (!P) return t;
    return t.replace(/\{name\}/g, P.name || 'Herói').replace(/\{([^}|]*)\|([^}]*)\}/g, (m, a, b) => P.gender === 'menino' ? a : b);
  }

  // ---------- Cores e formas reutilizáveis (tudo em cache) ----------
  const rampCache = {};
  function ramp(h, s, l) { const k = h + ',' + s + ',' + l; return rampCache[k] || (rampCache[k] = Gfx.ramp(h, s, l)); }
  const shadeCache = {};
  // amt > 0 clareia, < 0 escurece
  function shade(col, amt) {
    const k = col + amt; if (shadeCache[k]) return shadeCache[k];
    const c = Gfx.rgb(col).map(v => Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt)));
    return (shadeCache[k] = `rgb(${c[0]},${c[1]},${c[2]})`);
  }
  // retângulo com cantos arredondados em pixels (r = 1..3)
  function rr(ctx, x, y, w, h, r, col) {
    if (col) ctx.fillStyle = col;
    if (w <= 0 || h <= 0) return;
    if (r >= 3) { ctx.fillRect(x + 3, y, w - 6, h); ctx.fillRect(x + 1, y + 1, w - 2, h - 2); ctx.fillRect(x, y + 3, w, h - 6); }
    else if (r === 2) { ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x + 1, y + 1, w - 2, h - 2); ctx.fillRect(x, y + 2, w, h - 4); }
    else if (r === 1) { ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2); }
    else ctx.fillRect(x, y, w, h);
  }
  const ease = {
    out: k => 1 - (1 - k) * (1 - k),
    back: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  };
  const clamp01 = k => k < 0 ? 0 : k > 1 ? 1 : k;

  // Painel com moldura caprichada: sombra, borda colorida com brilho, filete interno.
  function panel(ctx, x, y, w, h, accent = '#5a9ae8', bg = '#fffaf0', o = {}) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(20,16,24,0.3)'; rr(ctx, x + 1, y + 3, w, h, 3); }
    rr(ctx, x, y, w, h, 3, '#141018');
    rr(ctx, x + 1, y + 1, w - 2, h - 2, 2, accent);
    ctx.fillStyle = shade(accent, 0.45); ctx.fillRect(x + 3, y + 1, w - 6, 1);
    ctx.fillStyle = shade(accent, -0.3); ctx.fillRect(x + 3, y + h - 2, w - 6, 1);
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 2, shade(accent, -0.4));
    rr(ctx, x + 4, y + 4, w - 8, h - 8, 1, bg);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + 5, y + 4, w - 10, 1);
    if (h > 26) { ctx.fillStyle = 'rgba(90,70,140,0.06)'; ctx.fillRect(x + 4, y + h - 4 - Math.floor((h - 8) * 0.3), w - 8, Math.floor((h - 8) * 0.3)); }
    if (o.studs && w > 40 && h > 24) {
      const st = shade(accent, 0.65);
      for (const [sx, sy] of [[x + 1, y + 1], [x + w - 4, y + 1], [x + 1, y + h - 4], [x + w - 4, y + h - 4]]) {
        ctx.fillStyle = '#141018'; ctx.fillRect(sx, sy + 1, 3, 1); ctx.fillRect(sx + 1, sy, 1, 3);
        ctx.fillStyle = st; ctx.fillRect(sx + 1, sy + 1, 1, 1);
      }
    }
  }

  // ---------- Botões com resposta ao toque (afunda + brilho) ----------
  // Registra onde cada toque aceito caiu, para os botões desenharem o "afundar".
  const presses = [];
  const PRESS_F = 14;
  if (window.Input && !Input._uiWrapped) {
    const orig = Input.takeTap;
    Input.takeTap = function (rect) {
      const ok = orig.call(this, rect);
      if (ok) { presses.push({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, f: Engine.frame }); if (presses.length > 8) presses.shift(); }
      return ok;
    };
    Input._uiWrapped = true;
  }
  function pressK(b) {
    for (let i = presses.length - 1; i >= 0; i--) {
      const p = presses[i], age = Engine.frame - p.f;
      if (age > PRESS_F) continue;
      if (p.x >= b.x - 3 && p.x <= b.x + b.w + 3 && p.y >= b.y - 3 && p.y <= b.y + b.h + 3) return 1 - age / PRESS_F;
    }
    return 0;
  }
  // b: {x,y,w,h,h1,s1,l1,sel,disabled}
  function button(ctx, b, pressed = false) {
    const k = b.disabled ? 0 : pressK(b);
    const down = pressed || k > 0.25 ? 2 : 0;
    const r = ramp(b.h1 != null ? b.h1 : 215, b.s1 || 70, b.l1 || 55);
    const x = Math.round(b.x), y = Math.round(b.y), w = b.w, h = b.h;
    if (!down) { rr(ctx, x, y + 2, w, h, 3, '#141018'); rr(ctx, x + 1, y + h - 2, w - 2, 3, 1, r[4]); }
    rr(ctx, x, y + down, w, h, 3, '#141018');
    rr(ctx, x + 1, y + 1 + down, w - 2, h - 2, 2, r[2]);
    ctx.fillStyle = r[1]; ctx.fillRect(x + 2, y + 2 + down, w - 4, Math.floor(h / 2) - 2);
    ctx.fillStyle = r[0]; ctx.fillRect(x + 3, y + 2 + down, w - 6, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x + 4, y + 3 + down, 3, 1); ctx.fillRect(x + 3, y + 4 + down, 1, 1);
    ctx.fillStyle = r[3]; ctx.fillRect(x + 2, y + h - 3 + down, w - 4, 1);
    if (k > 0) {
      ctx.globalAlpha = 0.55 * k; rr(ctx, x + 1, y + 1 + down, w - 2, h - 2, 2, '#ffffff'); ctx.globalAlpha = 1;
      const g = Math.round((1 - k) * 5);
      ctx.strokeStyle = `rgba(255,246,190,${(k * 0.9).toFixed(2)})`; ctx.lineWidth = 1;
      ctx.strokeRect(x - g + 0.5, y - g + down + 0.5, w + g * 2 - 1, h + g * 2 - 1);
    }
    if (b.sel) {
      const a = 0.55 + Math.sin(Engine.frame / 6) * 0.35;
      ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5 + down, w + 3, h + 4);
    }
    if (b.disabled) { ctx.fillStyle = 'rgba(40,30,60,0.55)'; rr(ctx, x + 1, y + 1 + down, w - 2, h - 2, 2); }
    return down;
  }
  // botão com ícone (opcionalmente ampliado) e rótulo centralizado
  function iconButton(ctx, b, ic, label, o = {}) {
    const d = button(ctx, b, o.pressed);
    const sc = o.scale || 1, iw = ic ? ic.width * sc : 0;
    const lw = label ? Font.width(label) : 0;
    const total = iw + (ic && label ? 4 : 0) + lw;
    let lx = Math.round(b.x + (b.w - total) / 2);
    if (ic) { ctx.drawImage(ic, lx, Math.round(b.y + (b.h - ic.height * sc) / 2 + d - 1), iw, ic.height * sc); lx += iw + 4; }
    if (label) Font.draw(ctx, label, lx, Math.round(b.y + (b.h - 11) / 2 + d), '#fff', 'rgba(20,16,24,0.65)');
    return d;
  }

  // ---------- Retratos com fundo da cor do personagem ----------
  const portraitBgCache = {};
  function portraitBg(col, size) {
    const k = col + size; if (portraitBgCache[k]) return portraitBgCache[k];
    const c = Gfx.makeCanvas(size, size), x = c.getContext('2d');
    x.fillStyle = shade(col, 0.55); x.fillRect(0, 0, size, size);
    for (let r = size; r > 0; r -= 6) { x.fillStyle = (r / 6) % 2 ? shade(col, 0.62) : shade(col, 0.5); x.beginPath(); x.arc(size / 2, size * 0.62, r * 0.75, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 0, size, 2);
    x.fillStyle = shade(col, 0.15); x.fillRect(0, size - 6, size, 6);
    x.fillStyle = shade(col, 0.3); x.fillRect(0, size - 6, size, 1);
    return (portraitBgCache[k] = c);
  }

  // ---------- Diálogo ----------
  // opts: {portrait: canvas, color: acento, voice: bool, pitch}
  const HOP = 7; // quantos caracteres "pulam" ao surgir
  function dialog(speaker, text, opts = {}) {
    return new Promise(resolve => {
      text = fmt(text);
      const col = opts.color || '#5a9ae8';
      const box = { x: 6, y: H - 63, w: W - 12, h: 58 };
      const lines = Font.wrap(text, box.w - (opts.portrait ? 66 : 26));
      const full = lines.join('\n');
      let shown = 0, done = false, wait = 0, t = 0;
      if (opts.voice !== false && Game.settings.voice) Voice.say(text, opts.pitch || 1.1);
      const name = speaker ? fmt(speaker) : null;
      const scene = {
        overlay: true, quiet: true,
        update() {
          t++;
          if (!done) { shown += 1.2; if (Engine.frame % 3 === 0) Audio.sfx('talk'); if (shown >= full.length) { shown = full.length; done = true; } }
          wait++;
          const adv = Input.pressed('a') || Input.pressed('b') || Input.anyTap();
          if (wait > 5 && adv) {
            if (!done) { shown = full.length; done = true; }
            else { Engine.pop(); Audio.sfx('cursor'); resolve(); }
          }
        },
        render(ctx) {
          const k = ease.back(clamp01(t / 9));
          const oy = Math.round((1 - k) * 26);
          const bx = box.x, by = box.y + oy;
          if (t < 9) ctx.globalAlpha = clamp01(t / 5);
          panel(ctx, bx, by, box.w, box.h, col, '#fffaf0', { studs: true });
          let tx = bx + 13;
          if (opts.portrait) {
            const p = opts.portrait, px = bx + 7, py = by + 7;
            rr(ctx, px, py, 46, 44, 2, '#141018');
            ctx.drawImage(portraitBg(col, 42), px + 2, py + 1);
            const s = Math.max(1, Math.floor(40 / Math.max(p.width, p.height)));
            const bob = !done && Math.floor(t / 5) % 2 ? -1 : 0;
            ctx.save(); ctx.beginPath(); ctx.rect(px + 2, py + 1, 42, 42); ctx.clip();
            ctx.drawImage(p, Math.round(px + 23 - p.width * s / 2), Math.round(py + 38 - p.height * s) + bob, p.width * s, p.height * s);
            ctx.restore();
            ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(px + 3, py + 2, 8, 1);
            tx = bx + 61;
          }
          if (name) {
            // plaquinha com fitas
            const nw = Font.width(name) + 16, nx = tx - 6, ny = by - 11;
            const dk = shade(col, -0.35);
            ctx.fillStyle = '#141018'; ctx.fillRect(nx - 6, ny + 5, 8, 10); ctx.fillRect(nx + nw - 2, ny + 5, 8, 10);
            ctx.fillStyle = dk; ctx.fillRect(nx - 5, ny + 6, 6, 8); ctx.fillRect(nx + nw - 1, ny + 6, 6, 8);
            ctx.fillStyle = '#141018'; ctx.fillRect(nx - 5, ny + 10, 2, 2); ctx.fillRect(nx + nw + 3, ny + 10, 2, 2);
            rr(ctx, nx, ny, nw, 18, 2, '#141018');
            rr(ctx, nx + 1, ny + 1, nw - 2, 16, 1, col);
            ctx.fillStyle = shade(col, 0.4); ctx.fillRect(nx + 2, ny + 2, nw - 4, 1);
            ctx.fillStyle = dk; ctx.fillRect(nx + 2, ny + 15, nw - 4, 1);
            ctx.fillStyle = shade(col, 0.7); ctx.fillRect(nx + 3, ny + 8, 1, 1); ctx.fillRect(nx + nw - 4, ny + 8, 1, 1);
            Font.draw(ctx, name, nx + 8, ny + 4, '#ffffff', 'rgba(20,16,24,0.7)');
          }
          // texto com pulinho
          const sh = Math.floor(shown);
          let count = 0, y = by + 12;
          for (const line of lines) {
            const vis = Math.max(0, Math.min(line.length, sh - count));
            const settled = done ? vis : Math.max(0, Math.min(vis, sh - HOP - count));
            let cx = tx + (settled ? Font.draw(ctx, line.slice(0, settled), tx, y, TEXT, TEXT_SH) : 0);
            for (let i = settled; i < vis; i++) {
              const age = clamp01((shown - (count + i)) / HOP);
              const dy = -Math.round(Math.sin(age * Math.PI) * 3);
              cx += Font.draw(ctx, line[i], cx, y + dy, TEXT, TEXT_SH);
            }
            count += line.length + 1; y += 13;
          }
          if (done) {
            const ay = by + box.h - 15 + Math.round(Math.abs(Math.sin(t / 8)) * -3);
            ctx.fillStyle = shade(col, 0.5); ctx.beginPath(); ctx.arc(bx + box.w - 13, ay + 5, 6, 0, Math.PI * 2); ctx.fill();
            Font.draw(ctx, '▼', bx + box.w - 16, ay, '#e85a5a');
          }
          ctx.globalAlpha = 1;
        },
      };
      Engine.push(scene);
    });
  }

  // ---------- Escolha com botões grandes ----------
  // options: [{label, icon, hue}]
  function choice(prompt, options, opts = {}) {
    return new Promise(resolve => {
      prompt = fmt(prompt);
      if (prompt && Game.settings.voice) Voice.say(prompt + '. ' + options.map(o => fmt(o.label)).join(', ou, '));
      const n = options.length, bw = Math.min(170, Math.floor((W - 24 - (n - 1) * 8) / n)), bh = 44;
      const total = n * bw + (n - 1) * 8, x0 = (W - total) / 2, y0 = H - bh - 14;
      const btns = options.map((o, i) => ({ x: Math.round(x0 + i * (bw + 8)), y: y0, w: bw, h: bh, h1: o.hue != null ? o.hue : [215, 130, 25, 330][i % 4], o }));
      let sel = 0, t = 0, picked = -1, pt = 0;
      const scene = {
        overlay: true, quiet: true,
        update() {
          t++;
          if (picked >= 0) { if (++pt > 7) { Engine.pop(); resolve(picked); } return; }
          if (Input.pressed('left')) { sel = (sel + n - 1) % n; Audio.sfx('cursor'); }
          if (Input.pressed('right')) { sel = (sel + 1) % n; Audio.sfx('cursor'); }
          if (t > 8) {
            for (let i = 0; i < n; i++) if (Input.takeTap(btns[i])) { pick(i); return; }
            if (Input.pressed('a')) pick(sel);
          }
        },
        render(ctx) {
          if (prompt) {
            const lines = Font.wrap(prompt, W - 40);
            const ph = lines.length * 13 + 14, k = ease.back(clamp01(t / 10));
            const py = y0 - ph - 8 - Math.round((1 - k) * 14);
            ctx.globalAlpha = clamp01(t / 6);
            panel(ctx, 10, py, W - 20, ph, '#f0c040', '#fffaf0', { studs: true });
            lines.forEach((l, i) => Font.drawCentered(ctx, l, W / 2, py + 7 + i * 13, TEXT, TEXT_SH));
            ctx.globalAlpha = 1;
          }
          btns.forEach((b, i) => {
            const k = ease.back(clamp01((t - i * 3) / 10));
            if (k <= 0) return;
            const bb = picked === i ? b : { x: b.x, y: b.y + Math.round((1 - k) * 30), w: b.w, h: b.h, h1: b.h1 };
            bb.sel = i === sel && !Input.usingTouch;
            const d = button(ctx, bb, picked === i);
            const ic = b.o.icon ? (typeof b.o.icon === 'string' ? icon(b.o.icon) : b.o.icon) : null;
            const label = fmt(b.o.label);
            const lines = Font.width(label) > b.w - (ic ? 34 : 10) ? Font.wrap(label, b.w - (ic ? 34 : 10)) : [label];
            const lw = Math.max(...lines.map(l => Font.width(l))) + (ic ? 22 : 0);
            let lx = bb.x + (b.w - lw) / 2;
            if (ic) {
              const bob = i === sel && !Input.usingTouch ? Math.round(Math.sin(t / 7)) : 0;
              ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(Math.round(lx) + 7, bb.y + 22 + d, 10, 0, Math.PI * 2); ctx.fill();
              ctx.drawImage(ic, Math.round(lx), bb.y + 15 + d + bob); lx += 22;
            }
            lines.forEach((l, j) => Font.draw(ctx, l, lx, bb.y + (lines.length > 1 ? 10 : 17) + j * 12 + d, '#fff', 'rgba(20,16,24,0.6)'));
          });
        },
      };
      function pick(i) { Audio.sfx('ok'); Voice.stop(); picked = i; sel = i; presses.push({ x: btns[i].x + btns[i].w / 2, y: btns[i].y + btns[i].h / 2, f: Engine.frame }); }
      Engine.push(scene);
    });
  }

  // ---------- Efeitos de recompensa (raios e brilho em cache) ----------
  const raysCache = {};
  function raysCanvas(col, n = 12, R = 90) {
    const k = col + n + R; if (raysCache[k]) return raysCache[k];
    const c = Gfx.makeCanvas(R * 2, R * 2), x = c.getContext('2d');
    x.translate(R, R);
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, da = Math.PI / n * 0.55;
      x.fillStyle = col; x.globalAlpha = i % 2 ? 0.28 : 0.45;
      x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - da) * R, Math.sin(a - da) * R); x.lineTo(Math.cos(a + da) * R, Math.sin(a + da) * R); x.closePath(); x.fill();
    }
    // apaga as pontas suavemente
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out';
    const g = x.createRadialGradient(0, 0, R * 0.35, 0, 0, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2);
    return (raysCache[k] = c);
  }
  const glowCache = {};
  function glowCanvas(col, R = 40) {
    const k = col + R; if (glowCache[k]) return glowCache[k];
    const c = Gfx.makeCanvas(R * 2, R * 2), x = c.getContext('2d');
    const g = x.createRadialGradient(R, R, 0, R, R, R);
    const [r, gg, b] = Gfx.rgb(col);
    g.addColorStop(0, `rgba(${r},${gg},${b},0.85)`); g.addColorStop(0.4, `rgba(${r},${gg},${b},0.35)`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2);
    return (glowCache[k] = c);
  }
  function drawRays(ctx, cx, cy, col, rot, R = 90, n = 12) {
    const c = raysCanvas(col, n, R);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(c, -R, -R); ctx.restore();
  }
  // partículas simples pré-alocadas (sem criar objetos por quadro)
  function makeSparks(n) { const a = []; for (let i = 0; i < n; i++) a.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#fff', s: 1 }); return a; }
  function burst(arr, x, y, cols, speed = 2, g = 0.05, n = arr.length) {
    for (let i = 0; i < n && i < arr.length; i++) {
      const p = arr[i], a = Math.random() * Math.PI * 2, sp = speed * (0.4 + Math.random() * 0.8);
      p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - speed * 0.5; p.max = p.life = 30 + Math.random() * 30; p.col = cols[i % cols.length]; p.s = Math.random() < 0.3 ? 2 : 1; p.g = g;
    }
  }
  function stepSparks(ctx, arr) {
    for (const p of arr) {
      if (p.life <= 0) continue;
      p.life--; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.97;
      ctx.globalAlpha = clamp01(p.life / 15); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }
  function twinkle(ctx, x, y, s, col) { ctx.fillStyle = col; ctx.fillRect(x - s, y, s * 2 + 1, 1); ctx.fillRect(x, y - s, 1, s * 2 + 1); if (s > 1) { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 1, 1); } }

  const RAR_GLOW = [null, '#e8e4f0', '#5ac8ff', '#d07aff', '#ffc83a'];
  const STAT_KEYS = [['atk', 'Força', 'lutar'], ['def', 'Defesa', 'defender'], ['agi', 'Agilidade', 'fugir'], ['hp', 'Vida', 'coracao']];

  // ---------- Popup "Você ganhou!" ----------
  // Detecta sozinho: equipamento recém-ganho (compara com o equipado) e "Nível N!" (tela de nível).
  function gotItem(text, ic, color = '#ffd84a', sub) {
    text = fmt(text);
    const lv = /^Nível (\d+)!$/.exec(text);
    if (lv) return levelUp(+lv[1]);
    const P = window.Game && Game.p;
    if (P && P.inv && P.inv.length) {
      const last = P.inv[P.inv.length - 1];
      if (last && last.kind === 'equip' && fmt(last.name + '!') === text && itemIcon(last) === ic) return gotEquip(last);
    }
    const special = /Pedra do Sol|Troféu|Sol voltou|Coração Inteiro/.test(text);
    return reward({ text, ic, color, sub: sub ? fmt(sub) : null, rarity: special ? 4 : 0 });
  }
  // popup de equipamento com raridade e comparação (pode ser chamado direto pelo mundo)
  function gotEquip(item) {
    const P = Game.p, cur = P.equip[item.slot] !== item ? P.equip[item.slot] : null;
    const rar = Data.RARITY[item.rarity];
    return reward({ text: item.name + '!', ic: itemIcon(item), color: rar.color, sub: rar.name, perk: item.perk ? '+ ' + Data.PERKS[item.perk].name : null, rarity: item.rarity, stars: item.rarity, item, cur, slot: item.slot });
  }
  function reward(o) {
    return new Promise(resolve => {
      if (Game.settings.voice) Voice.say(o.text);
      Audio.sfx('chest');
      if (o.rarity >= 4) setTimeout(() => Audio.sfx('levelup'), 250);
      const glow = o.rarity ? RAR_GLOW[o.rarity] : o.color;
      const gold = o.rarity >= 4;
      const sparks = makeSparks(gold ? 36 : 20);
      let t = 0, starShown = 0;
      // comparação
      const cmp = [];
      if (o.item) {
        for (const [k, label, ic] of STAT_KEYS) {
          const a = o.item[k] || 0, b = o.cur ? (o.cur[k] || 0) : (o.slot === 'arma' && k === 'atk' ? 2 : 0);
          if (a || b) cmp.push({ label, ic, a, d: a - b });
        }
      }
      const bw = Math.min(W - 16, Math.max(o.item ? 300 : 230, Font.width(o.text) + 48, o.sub && !o.stars ? Font.width(o.sub) + 30 : 0));
      const bh = 23 + (o.sub || o.stars ? 14 : 0) + (o.perk ? 13 : 0) + (o.item ? 18 + Math.ceil(cmp.length / 2) * 15 : 0) + 4;
      const scene = {
        overlay: true, quiet: true,
        update() {
          t++;
          if (t === 10) burst(sparks, W / 2, 50, gold ? ['#fff6a0', '#ffd84a', '#ffffff', '#ffb02a'] : [glow, '#ffffff', '#fff6a0'], gold ? 3 : 2.2);
          if (o.stars && starShown < o.stars && t >= 16 + starShown * 7) { starShown++; Audio.sfx('star'); }
          if (t > 30 && (Input.pressed('a') || Input.pressed('b') || Input.anyTap())) { Engine.pop(); resolve(); }
        },
        render(ctx) {
          const fade = clamp01(t / 10);
          ctx.fillStyle = `rgba(14,10,24,${(0.55 * fade).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
          const cx = W / 2, cy = 50;
          const pk = ease.back(clamp01(t / 14));
          // brilho e raios
          ctx.globalAlpha = fade;
          const g = glowCanvas(glow, 44); ctx.drawImage(g, cx - 44, cy - 44);
          drawRays(ctx, cx, cy, gold ? '#ffe070' : glow, t * 0.012, 86, 12);
          if (gold) { drawRays(ctx, cx, cy, '#fff6c0', -t * 0.02, 64, 8); ctx.drawImage(glowCanvas('#ffffff', 26), cx - 26, cy - 26); }
          ctx.globalAlpha = 1;
          // ícone grande pulando
          if (o.ic) {
            const s = 3 * pk, bob = Math.round(Math.sin(t / 12) * 2);
            const iw = o.ic.width * s, ih = o.ic.height * s;
            ctx.drawImage(o.ic, Math.round(cx - iw / 2), Math.round(cy - ih / 2 + bob), Math.round(iw), Math.round(ih));
          }
          stepSparks(ctx, sparks);
          if (gold || o.rarity >= 3) for (let i = 0; i < 6; i++) {
            const a = t * 0.03 + i * Math.PI / 3, rr2 = 34 + Math.sin(t / 10 + i) * 6;
            const tw = (Math.floor(t / 4) + i) % 6;
            if (tw < 4) twinkle(ctx, Math.round(cx + Math.cos(a) * rr2), Math.round(cy + Math.sin(a) * rr2 * 0.8), tw < 2 ? 2 : 1, gold ? '#ffe070' : glow);
          }
          // painel do texto
          const by = 92 + Math.round((1 - pk) * 30), bx = Math.round((W - bw) / 2);
          const frameCol = gold ? (Math.floor(t / 6) % 2 ? '#ffd84a' : '#ffb02a') : (o.rarity ? glow : o.color);
          panel(ctx, bx, by, bw, bh, frameCol, gold ? '#fff8e0' : '#fffaf0', { studs: true });
          if (gold) { // brilho dourado correndo pela moldura
            const sx = bx + ((t * 3) % (bw + 40)) - 20;
            ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(Math.max(bx + 3, sx), by + 1, 10, 2); ctx.fillRect(Math.max(bx + 3, bx + bw - (sx - bx) - 10), by + bh - 3, 10, 2);
          }
          let yy = by + 9;
          Font.drawCentered(ctx, o.text, cx, yy, gold ? '#9a5a10' : TEXT, gold ? '#ffe9a0' : TEXT_SH); yy += 14;
          if (o.stars) {
            const sw = o.stars * 12;
            for (let i = 0; i < o.stars; i++) {
              if (i >= starShown) continue;
              const age = (t - 16 - i * 7), sk = age < 6 ? 1 + (6 - age) / 6 : 1;
              const sc = icon('estrela'), sz = Math.round(12 * sk);
              ctx.drawImage(sc, Math.round(cx - sw / 2 + i * 12 + 6 - sz / 2), Math.round(yy + 5 - sz / 2), sz, sz);
            }
            if (o.sub) Font.draw(ctx, o.sub, Math.round(cx + sw / 2 + 6), yy, RAR_GLOW[o.rarity] === '#e8e4f0' ? '#8a8098' : shade(glow, -0.35));
            yy += 14;
          } else if (o.sub) { Font.drawCentered(ctx, o.sub, cx, yy, '#6a6080'); yy += 14; }
          if (o.perk) { Font.drawCentered(ctx, o.perk, cx, yy - 1, '#a04ad0'); yy += 13; }
          if (o.item) {
            ctx.fillStyle = 'rgba(90,70,140,0.12)'; ctx.fillRect(bx + 8, yy, bw - 16, 1); yy += 4;
            const curName = o.cur ? short(o.cur.name, 26) : (o.slot === 'arma' ? 'Espada de Madeira' : 'nada');
            Font.drawCentered(ctx, 'Usando agora: ' + curName, cx, yy, '#8a8098'); yy += 14;
            cmp.forEach((c, i) => {
              const colX = bx + 14 + (i % 2) * Math.floor((bw - 28) / 2), rowY = yy + Math.floor(i / 2) * 15;
              ctx.drawImage(icon(c.ic), colX, rowY - 1);
              Font.draw(ctx, c.label, colX + 17, rowY, TEXT);
              const vx = colX + 76;
              Font.draw(ctx, '' + c.a, vx, rowY, TEXT, TEXT_SH);
              const dcol = c.d > 0 ? '#2a9a2a' : c.d < 0 ? '#d83a3a' : '#8a8098';
              const dt = c.d > 0 ? '▲+' + c.d : c.d < 0 ? '▼' + c.d : '=';
              const pulse = c.d !== 0 && t > 24 && t < 40 && Math.floor(t / 3) % 2 ? -1 : 0;
              Font.draw(ctx, dt, vx + Font.width('' + c.a) + 5, rowY + pulse, dcol, '#ffffff');
            });
          }
          if (t > 40 && Math.floor(t / 25) % 2 === 0) Font.drawCentered(ctx, 'toque para continuar', cx, Math.min(H - 12, by + bh + 4), '#ffffff', '#241a30');
        },
      };
      Engine.push(scene);
    });
  }

  // ---------- Tela de subir de nível ----------
  function levelUp(level) {
    return new Promise(resolve => {
      const P = Game.p, st = Game.stats();
      const b1 = Data.baseStats(Math.max(1, level - 1)), b2 = Data.baseStats(level);
      const am = st.aura ? 1.1 : 1;
      const rows = [
        { ic: 'coracao', label: 'Vida', k: 'maxhp', d: b2.maxhp - b1.maxhp, col: '#e85a5a' },
        { ic: 'lutar', label: 'Força', k: 'atk', d: Math.round((b2.atk - b1.atk) * am), col: '#ff8a3a' },
        { ic: 'defender', label: 'Defesa', k: 'def', d: Math.round((b2.def - b1.def) * am), col: '#4aa8ff' },
        { ic: 'fugir', label: 'Agilidade', k: 'agi', d: b2.agi - b1.agi, col: '#5ac85a' },
      ].map(r => Object.assign(r, { to: st[r.k], from: st[r.k] - r.d }));
      const R0 = 22, RS = 14, RD = 18;
      const endT = R0 + RS * (rows.length - 1) + RD;
      const sparks = makeSparks(40);
      let t = 0;
      if (Game.settings.voice) Voice.say('Nível ' + level + '! Você ficou mais forte!');
      const spr = Hero.mapSprite(P.look, P.equip, 'down', 0);
      const scene = {
        overlay: true, quiet: true,
        update() {
          t++;
          if (t === 6) burst(sparks, 74, 70, ['#ffd84a', '#ffffff', '#5ac8ff', '#ff8ad0', '#7ae87a'], 3, 0.08);
          rows.forEach((r, i) => { if (t === R0 + i * RS + RD) Audio.sfx('star'); });
          const adv = Input.pressed('a') || Input.pressed('b') || Input.anyTap();
          if (adv && t > 12) {
            if (t < endT) t = endT;
            else if (t > endT + 10) { Engine.pop(); resolve(); }
          }
        },
        render(ctx) {
          const fade = clamp01(t / 10);
          ctx.fillStyle = `rgba(14,10,24,${(0.62 * fade).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
          // herói com raios
          const hx = 74, hy = 104, pk = ease.back(clamp01(t / 14));
          ctx.globalAlpha = fade;
          ctx.drawImage(glowCanvas('#ffd84a', 50), hx - 50, hy - 60);
          drawRays(ctx, hx, hy - 12, '#ffe070', t * 0.01, 80, 14);
          ctx.globalAlpha = 1;
          const hop = t > 8 && t < 30 ? -Math.round(Math.abs(Math.sin((t - 8) / 22 * Math.PI)) * 10) : Math.round(Math.sin(t / 15));
          ctx.fillStyle = 'rgba(20,16,24,0.35)'; ctx.beginPath(); ctx.ellipse(hx, hy + 44, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(spr, hx - 32, hy - 52 + hop, 64, 96);
          stepSparks(ctx, sparks);
          // título
          const title = 'Nível ' + level + '!';
          const ty = 10 + Math.round((1 - pk) * -30);
          const tw = Font.width(title) * 2, tx = Math.round(236 - tw / 2);
          for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 3]]) Font.draw(ctx, title, tx + dx, ty + dy, '#5a2a1a', null, 2);
          Font.draw(ctx, title, tx, ty, Math.floor(t / 8) % 2 ? '#ffd84a' : '#fff06a', null, 2);
          Font.drawCentered(ctx, 'Você ficou mais forte!', 236, ty + 26, '#fff6c0', '#241a30');
          // painel dos atributos
          const px = 140, py = 62, pw = 192, ph = 4 + rows.length * 26 + 6;
          panel(ctx, px, py + Math.round((1 - pk) * 40), pw, ph, '#ffd84a', '#fffaf0', { studs: true });
          rows.forEach((r, i) => {
            const ry = py + Math.round((1 - pk) * 40) + 8 + i * 26;
            const k = clamp01((t - R0 - i * RS) / RD), e = ease.out(k);
            const val = Math.round(r.from + r.d * e);
            if (k > 0 && k < 1) { ctx.fillStyle = 'rgba(255,216,74,0.25)'; ctx.fillRect(px + 6, ry - 2, pw - 12, 22); }
            ctx.drawImage(icon(r.ic), px + 10, ry + 2);
            Font.draw(ctx, r.label, px + 28, ry + 4, TEXT, TEXT_SH);
            Font.draw(ctx, '' + r.from, px + 92, ry + 4, '#8a8098');
            Font.draw(ctx, '▶', px + 112, ry + 4, k > 0 ? r.col : '#c8c0d8');
            const big = k >= 1 && t - (R0 + i * RS + RD) < 8 ? 2 : 1;
            const vy = ry + 4 - (big > 1 ? 5 : 0) - (k > 0 && k < 1 ? Math.round(Math.sin(t) * 1) : 0);
            if (big > 1) Font.draw(ctx, '' + val, px + 124, vy, r.col, '#241a30', 2);
            else Font.draw(ctx, '' + val, px + 124, vy, k > 0 ? TEXT : '#8a8098', TEXT_SH);
            if (k >= 1 && r.d > 0) {
              const age = t - (R0 + i * RS + RD), up = Math.min(4, age);
              Font.draw(ctx, '+' + r.d, px + 158, ry + 4 - up + 4, '#2a9a2a', '#d8ffd0');
            }
          });
          // barra de XP zerada se enchendo um pouco (efeito)
          if (t > endT + 10 && Math.floor(t / 25) % 2 === 0) Font.drawCentered(ctx, 'toque para continuar', 236, py + ph + 10, '#ffffff', '#241a30');
        },
      };
      Engine.push(scene);
    });
  }

  // ---------- Medalhas ----------
  const medalCache = {};
  function medalIcon(m, earned = true) {
    const key = m.id + earned; if (medalCache[key]) return medalCache[key];
    const c = Gfx.makeCanvas(22, 28), x = c.getContext('2d');
    const T = Data.MEDAL_TIERS[m.tier], r = ramp(T.h, T.s, T.l);
    // fita
    const rib = ['#4a7ae8', '#e85a5a', '#5ac85a', '#d07aff'][m.tier - 1];
    x.fillStyle = '#141018'; x.beginPath(); x.moveTo(4, 0); x.lineTo(10, 0); x.lineTo(13, 12); x.lineTo(7, 12); x.fill(); x.beginPath(); x.moveTo(12, 0); x.lineTo(18, 0); x.lineTo(15, 12); x.lineTo(9, 12); x.fill();
    x.fillStyle = rib; x.beginPath(); x.moveTo(5, 1); x.lineTo(9, 1); x.lineTo(12, 11); x.lineTo(8, 11); x.fill();
    x.fillStyle = shade(rib, -0.25); x.beginPath(); x.moveTo(13, 1); x.lineTo(17, 1); x.lineTo(14, 11); x.lineTo(10, 11); x.fill();
    // disco
    x.fillStyle = '#141018'; x.beginPath(); x.arc(11, 18, 9.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = r[3]; x.beginPath(); x.arc(11, 18, 8.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = r[2]; x.beginPath(); x.arc(11, 17.5, 7.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = r[1]; x.beginPath(); x.arc(10.5, 17, 6, 0, Math.PI * 2); x.fill();
    if (m.tier === 4) { x.fillStyle = r[0]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.fillRect(Math.round(11 + Math.cos(a) * 8) - 0.5, Math.round(18 + Math.sin(a) * 8) - 0.5, 1, 1); } }
    const ic = icon(m.icon);
    x.drawImage(ic, 4, 11);
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(6, 12, 2, 1); x.fillRect(5, 13, 1, 2);
    let out = c;
    if (!earned) { out = Gfx.silhouette(c, '#6a6080'); const y = out.getContext('2d'); y.globalAlpha = 0.5; y.drawImage(Gfx.silhouette(c, '#9a90a8'), 0, -1); }
    return (medalCache[key] = out);
  }
  function checkMedals(silent) {
    const P = window.Game && Game.p;
    if (!P || !P.flags || !window.Data || !Data.MEDALS) return [];
    if (!P.medals) P.medals = {};
    const got = [];
    for (const m of Data.MEDALS) {
      if (P.medals[m.id]) continue;
      let v = 0; try { v = m.prog(P); } catch (e) { v = 0; }
      if (v >= m.goal) { P.medals[m.id] = Date.now(); got.push(m); if (!silent) queue.push({ kind: 'medal', m, t: 0 }); if (Data.medalPrize) Data.medalPrize(P, m); }
    }
    return got;
  }
  function medalProgress(m) { const P = Game.p; let v = 0; try { v = m.prog(P); } catch (e) {} return Math.min(m.goal, v); }

  // ---------- Avisos rápidos (não bloqueiam) ----------
  let toastFrame = -1, lastMedalCheck = 0;
  // fila única: um aviso por vez (toast ou medalha), abaixo do HUD; segura durante batalha e menus
  const queue = []; let cur = null;
  function toast(text, ic, color) {
    queue.push({ kind: 'toast', text: fmt(text), ic, t: 0, color: color || '#5ac85a' });
    while (queue.length > 12) { const i = queue.findIndex(q => q.kind === 'toast'); if (i < 0) break; queue.splice(i, 1); }
  }
  function drawToasts(ctx) {
    const adv = Engine.frame !== toastFrame; toastFrame = Engine.frame;
    const top = Engine.top(), held = !!(top && (top.quiet || top.isBattle));
    if (adv) {
      if (Engine.frame - lastMedalCheck > 120) { lastMedalCheck = Engine.frame; checkMedals(); }
      if (!held) {
        if (!cur && queue.length) { cur = queue.shift(); cur.t = 0; if (cur.kind === 'medal') Audio.sfx('item'); }
        else if (cur && ++cur.t > (cur.kind === 'medal' ? 200 : 150)) cur = null;
      }
    }
    if (!cur || held) return;
    if (cur.kind === 'medal') { drawMedalBanner(ctx, { m: cur.m, t: cur.t }); return; }
    const to = cur, y = 30;
    {
      const tw = Font.width(to.text), w = tw + (to.ic ? 34 : 18), h = 22;
      const kin = ease.back(clamp01(to.t / 12)), kout = to.t > 132 ? ease.out(clamp01((to.t - 132) / 18)) : 0;
      const x = Math.round(W - 6 - w + (1 - kin) * (w + 12) + kout * (w + 12));
      ctx.fillStyle = 'rgba(20,16,24,0.3)'; rr(ctx, x + 1, y + 2, w, h, 3);
      rr(ctx, x, y, w, h, 3, '#141018');
      rr(ctx, x + 1, y + 1, w - 2, h - 2, 2, '#fffaf0');
      ctx.fillStyle = 'rgba(90,70,140,0.08)'; ctx.fillRect(x + 2, y + 12, w - 4, 8);
      if (to.ic) {
        ctx.fillStyle = to.color; ctx.beginPath(); ctx.arc(x + 12, y + 11, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = shade(to.color, 0.45); ctx.beginPath(); ctx.arc(x + 12, y + 10, 7, Math.PI, Math.PI * 2); ctx.fill();
        const bob = to.t < 20 ? -Math.round(Math.sin(to.t / 20 * Math.PI) * 3) : 0;
        ctx.drawImage(to.ic, x + 5, y + 4 + bob);
      } else { ctx.fillStyle = to.color; ctx.fillRect(x + 3, y + 3, 3, h - 6); }
      Font.draw(ctx, to.text, x + (to.ic ? 26 : 11), y + 6, TEXT, TEXT_SH);
      // barrinha de tempo
      const k = 1 - clamp01(to.t / 140);
      ctx.fillStyle = to.color; ctx.fillRect(x + 4, y + h - 3, Math.round((w - 8) * k), 1);
    }
  }
  function drawMedalBanner(ctx, ms) {
    const m = ms.m, t = ms.t;
    const kin = ease.back(clamp01(t / 16)), kout = t > 180 ? ease.out(clamp01((t - 180) / 20)) : 0;
    const w = Math.max(170, Font.width(m.name) + 70), h = 36;
    const x = Math.round((W - w) / 2), y = Math.round(-h - 6 + (kin - kout) * (h + 32));
    const T = Data.MEDAL_TIERS[m.tier], col = ramp(T.h, T.s, T.l)[2];
    ctx.drawImage(glowCanvas('#ffd84a', 30), x - 14, y - 12);
    panel(ctx, x, y, w, h, col, '#fffaf0', { studs: true });
    const sx = x + ((t * 4) % (w + 60)) - 30;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < 28; k++) ctx.fillRect(sx + k * 0.4, y + 4 + k, 4, 1);
    ctx.restore();
    const mi = medalIcon(m, true), sw = Math.sin(t / 8) * 0.15;
    ctx.save(); ctx.translate(x + 18, y + 4); ctx.rotate(sw); ctx.drawImage(mi, -11, 0); ctx.restore();
    if (Math.floor(t / 5) % 3 === 0) twinkle(ctx, x + 26, y + 10, 2, '#fff6a0');
    Font.draw(ctx, 'Medalha nova!', x + 36, y + 7, '#c8902a', '#fff2c8');
    Font.draw(ctx, m.name, x + 36, y + 19, TEXT, TEXT_SH);
  }

  // ---------- Controles de toque na tela ----------
  const TC = { aBtn: { x: W - 40, y: H - 46, r: 21 }, bBtn: { x: W - 84, y: H - 24, r: 15 }, menuBtn: { x: W - 22, y: 2, w: 20, h: 16 } };
  // contexto do botão A: o que ele faz agora (falar, abrir, atacar, pegar)
  function touchContext() {
    const Wd = window.World;
    if (!Wd || Engine.top() !== Wd || !Wd.player || !Wd.ents || !Wd.entAt) return 'atacar';
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[Wd.player.dir];
    if (!d) return 'atacar';
    const e = Wd.entAt(Wd.player.x + d[0], Wd.player.y + d[1], o => !o.dead && o.kind !== 'plate' && o.kind !== 'sunflower' && o.kind !== 'hidden');
    if (!e) return 'atacar';
    switch (e.kind) {
      case 'npc': case 'sign': case 'fountain': return 'falar';
      case 'chest': return e.open ? 'atacar' : 'abrir';
      case 'lockdoor': return 'abrir';
      case 'pickup': case 'drop': case 'lever': case 'mirror': return 'pegar';
      default: return 'atacar';
    }
  }
  // ícones do A desenhados por código: contorno escuro + preenchimento claro
  function drawAIcon(ctx, kind, cx, cy) {
    const shape = (fill, lw, stroke) => {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke;
      const P = new Path2D();
      if (kind === 'falar') { P.roundRect(cx - 8, cy - 8, 16, 11, 3); P.moveTo(cx - 4, cy + 3); P.lineTo(cx - 6, cy + 8); P.lineTo(cx + 1, cy + 3); }
      else if (kind === 'abrir') { P.moveTo(cx - 8, cy + 7); P.lineTo(cx - 8, cy - 1); P.arc(cx, cy - 1, 8, Math.PI, 0); P.lineTo(cx + 8, cy + 7); P.closePath(); }
      else if (kind === 'pegar') { P.roundRect(cx - 6, cy - 1, 12, 9, 3); for (let i = 0; i < 4; i++) { P.moveTo(cx - 4.5 + i * 3, cy - 1); P.lineTo(cx - 4.5 + i * 3, cy - 7); } P.moveTo(cx - 6, cy + 3); P.lineTo(cx - 9, cy - 1); }
      else { P.moveTo(cx - 6, cy + 6); P.lineTo(cx + 7, cy - 7); P.moveTo(cx - 6, cy + 1); P.lineTo(cx - 1, cy + 6); P.moveTo(cx - 7, cy + 8); P.lineTo(cx - 5, cy + 6); }
      if (fill && kind !== 'atacar' && kind !== 'pegar') { ctx.fillStyle = fill; ctx.fill(P); }
      ctx.stroke(P);
    };
    shape('#ffffff', 4, '#241a30'); shape('#ffffff', 2, '#ffffff');
    if (kind === 'falar') { ctx.fillStyle = '#c03a3a'; for (let i = -1; i <= 1; i++) ctx.fillRect(cx + i * 4 - 1, cy - 4, 2, 2); }
    if (kind === 'abrir') { ctx.fillStyle = '#f0c040'; ctx.fillRect(cx - 2, cy + 1, 4, 4); ctx.strokeStyle = '#241a30'; ctx.lineWidth = 1; ctx.strokeRect(cx - 2, cy + 1, 4, 4); }
  }
  function drawTouch(ctx, opts = {}) {
    if (!Input.usingTouch) return;
    const pad = Input.pad, TAU = Math.PI * 2;
    ctx.save(); ctx.globalAlpha = 0.6;
    const cx = pad.active ? pad.cx : 52, cy = pad.active ? pad.cy : H - 52;
    // direcional: base escura com contorno claro, setas claras com borda escura
    ctx.fillStyle = '#141018'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 26, cy + dy * 26); ctx.lineTo(cx + dx * 16 + dy * 6, cy + dy * 16 + dx * 6); ctx.lineTo(cx + dx * 16 - dy * 6, cy + dy * 16 - dx * 6); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#241a30'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (pad.active) { const d = Math.min(18, Math.hypot(pad.dx, pad.dy)), a = Math.atan2(pad.dy, pad.dx); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#241a30'; ctx.stroke(); }
    const aDown = Input.held('a'), bDown = Input.held('b');
    const ctxA = touchContext(), pul = ctxA !== 'atacar' ? Math.sin(Engine.frame / 8) * 1.2 : 0;
    const disc = (b, col, down, extra) => {
      const r = b.r - (down ? 1 : 0) + (extra || 0), y = b.y + (down ? 2 : 0);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#241a30'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    };
    disc(TC.aBtn, '#d83a3a', aDown, pul); disc(TC.bBtn, '#3a78d8', bDown);
    ctx.globalAlpha = 0.9;
    drawAIcon(ctx, ctxA, TC.aBtn.x, TC.aBtn.y + (aDown ? 2 : 0));
    ctx.globalAlpha = 0.95;
    Font.drawCentered(ctx, 'B', TC.bBtn.x, TC.bBtn.y - 5 + (bDown ? 2 : 0), '#fff', '#241a30');
    Font.draw(ctx, 'A', TC.aBtn.x + TC.aBtn.r - 6, TC.aBtn.y - TC.aBtn.r - 3, '#fff', '#241a30');
    ctx.restore();
  }
  function worldTouchRole(p) {
    if (p.x >= W - 36 && p.y <= 26) return 'menu';
    if (Math.hypot(p.x - TC.aBtn.x, p.y - TC.aBtn.y) < TC.aBtn.r + 8) return 'a';
    if (Math.hypot(p.x - TC.bBtn.x, p.y - TC.bBtn.y) < TC.bBtn.r + 6) return 'b';
    if (p.x < W * 0.5 && p.y > 20) return 'pad';
    return 'a';
  }
  function short(t, n) { return t.length > n ? t.slice(0, n - 1) + '.' : t; }

  window.UI = {
    icon, itemIcon, equipIcon, dialog, choice, gotItem, gotEquip, levelUp, toast, drawToasts, drawTouch, touchContext, worldTouchRole, fmt, TEXT, TEXT_SH, TC,
    panel, button, iconButton, rr, shade, ramp, ease, clamp01, pressK, portraitBg, raysCanvas, glowCanvas, drawRays, makeSparks, burst, stepSparks, twinkle,
    checkMedals, medalIcon, medalProgress, short,
  };
})();
