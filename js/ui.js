// Interface: caixas de diálogo, escolhas, avisos, ícones, botões de toque e menus.
(function () {
  const W = Engine.W, H = Engine.H;
  const TEXT = '#2b2340', TEXT_SH = '#c8c0d8';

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

  // ---------- Diálogo ----------
  // opts: {portrait: canvas, color: acento, voice: bool, pitch}
  function dialog(speaker, text, opts = {}) {
    return new Promise(resolve => {
      text = fmt(text);
      const box = { x: 4, y: H - 62, w: W - 8, h: 58 };
      const lines = Font.wrap(text, box.w - (opts.portrait ? 60 : 24));
      const full = lines.join('\n');
      let shown = 0, done = false, wait = 0, arrowT = 0;
      if (opts.voice !== false && Game.settings.voice) Voice.say(text, opts.pitch || 1.1);
      const scene = {
        overlay: true,
        update() {
          arrowT += 1 / 60;
          if (!done) { shown += 1.2; if (Engine.frame % 3 === 0) Audio.sfx('talk'); if (shown >= full.length) { shown = full.length; done = true; } }
          wait++;
          const adv = Input.pressed('a') || Input.pressed('b') || Input.anyTap();
          // botão de repetir voz
          if (wait > 5 && adv) {
            if (!done) { shown = full.length; done = true; }
            else { Engine.pop(); Audio.sfx('cursor'); resolve(); }
          }
        },
        render(ctx) {
          Gfx.panel(ctx, box.x, box.y, box.w, box.h, opts.color || '#5a9ae8');
          let tx = box.x + 12;
          if (opts.portrait) {
            const p = opts.portrait;
            ctx.fillStyle = '#e8e4f0'; ctx.fillRect(box.x + 8, box.y + 8, 42, 42);
            ctx.fillStyle = '#b0a8c0'; ctx.fillRect(box.x + 8, box.y + 49, 42, 1);
            const s = Math.max(1, Math.floor(40 / Math.max(p.width, p.height)));
            ctx.drawImage(p, Math.round(box.x + 29 - p.width * s / 2), Math.round(box.y + 29 - p.height * s / 2), p.width * s, p.height * s);
            tx = box.x + 58;
          }
          if (speaker) {
            const sw = Font.width(fmt(speaker)) + 10;
            Gfx.panel(ctx, tx - 4, box.y - 9, sw + 8, 18, opts.color || '#5a9ae8', '#fff2c8');
            Font.draw(ctx, fmt(speaker), tx + 1, box.y - 5, TEXT, TEXT_SH);
          }
          let count = 0, y = box.y + 12;
          for (const line of lines) {
            const vis = line.slice(0, Math.max(0, Math.floor(shown) - count));
            Font.draw(ctx, vis, tx, y, TEXT, TEXT_SH);
            count += line.length + 1; y += 13;
          }
          if (done && Math.floor(arrowT * 3) % 2 === 0) Font.draw(ctx, '▼', box.x + box.w - 16, box.y + box.h - 14, '#e85a5a');
        },
      };
      Engine.push(scene);
    });
  }

  // ---------- Escolha com botões grandes ----------
  // options: [{label, icon, color(h)}]
  function choice(prompt, options, opts = {}) {
    return new Promise(resolve => {
      prompt = fmt(prompt);
      if (prompt && Game.settings.voice) Voice.say(prompt + '. ' + options.map(o => fmt(o.label)).join(', ou, '));
      const n = options.length, bw = Math.min(170, Math.floor((W - 24 - (n - 1) * 8) / n)), bh = 44;
      const total = n * bw + (n - 1) * 8, x0 = (W - total) / 2, y0 = H - bh - 14;
      const btns = options.map((o, i) => ({ x: Math.round(x0 + i * (bw + 8)), y: y0, w: bw, h: bh, h1: o.hue != null ? o.hue : [215, 130, 25, 330][i % 4], o }));
      let sel = 0, t = 0;
      const scene = {
        overlay: true,
        update() {
          t++;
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
            const ph = lines.length * 13 + 14;
            Gfx.panel(ctx, 10, y0 - ph - 8, W - 20, ph, '#f0c040');
            lines.forEach((l, i) => Font.drawCentered(ctx, l, W / 2, y0 - ph + i * 13, TEXT, TEXT_SH));
          }
          btns.forEach((b, i) => {
            Gfx.button(ctx, b, false);
            const ic = b.o.icon ? (typeof b.o.icon === 'string' ? icon(b.o.icon) : b.o.icon) : null;
            const label = fmt(b.o.label);
            const lw = Font.width(label) + (ic ? 18 : 0);
            let lx = b.x + (b.w - lw) / 2;
            if (ic) { ctx.drawImage(ic, Math.round(lx), b.y + 15); lx += 18; }
            const lines = Font.width(label) > b.w - (ic ? 26 : 10) ? Font.wrap(label, b.w - (ic ? 26 : 10)) : [label];
            lines.forEach((l, k) => Font.draw(ctx, l, lx, b.y + (lines.length > 1 ? 10 : 17) + k * 12, '#fff', 'rgba(20,16,24,0.6)'));
            if (i === sel && !Input.usingTouch) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(b.x - 2.5, b.y - 2.5, b.w + 5, b.h + 6); }
          });
        },
      };
      function pick(i) { Audio.sfx('ok'); Engine.pop(); Voice.stop(); resolve(i); }
      Engine.push(scene);
    });
  }

  // ---------- Popup "Você ganhou!" ----------
  function gotItem(text, ic, color = '#ffd84a', sub) {
    return new Promise(resolve => {
      text = fmt(text);
      if (Game.settings.voice) Voice.say(text);
      Audio.sfx('chest');
      let t = 0;
      const scene = {
        overlay: true,
        update() { t++; if (t > 30 && (Input.pressed('a') || Input.pressed('b') || Input.anyTap())) { Engine.pop(); resolve(); } },
        render(ctx) {
          ctx.fillStyle = 'rgba(20,16,24,0.45)'; ctx.fillRect(0, 0, W, H);
          const bw = Math.max(200, Font.width(text) + 40), bh = sub ? 92 : 80, bx = (W - bw) / 2, by = 50;
          const s = Math.min(1, t / 10);
          Gfx.panel(ctx, bx, by + (1 - s) * 30, bw, bh, color);
          // brilho girando atrás do ícone
          const cx = W / 2, cy = by + 30 + (1 - s) * 30;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.03);
          ctx.fillStyle = 'rgba(255,216,74,0.35)';
          for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-1, 8, 3, 12); }
          ctx.restore();
          if (ic) ctx.drawImage(ic, Math.round(cx - ic.width), Math.round(cy - ic.height), ic.width * 2, ic.height * 2);
          Font.drawCentered(ctx, text, W / 2, by + 52 + (1 - s) * 30, TEXT, TEXT_SH);
          if (sub) Font.drawCentered(ctx, fmt(sub), W / 2, by + 66 + (1 - s) * 30, '#6a6080');
          if (t % 40 < 20) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#fff'; ctx.fillRect(cx - 24 + i * 22 + (t % 7), cy - 14 + ((i * 13 + t) % 20), 1, 1); }
        },
      };
      Engine.push(scene);
    });
  }

  // ---------- Avisos rápidos (não bloqueiam) ----------
  const toasts = [];
  function toast(text, ic) { toasts.push({ text: fmt(text), ic, t: 0 }); }
  function drawToasts(ctx) {
    let y = 14;
    for (let i = toasts.length - 1; i >= 0; i--) { const to = toasts[i]; to.t++; if (to.t > 150) toasts.splice(i, 1); }
    toasts.forEach(to => {
      const w = Font.width(to.text) + (to.ic ? 26 : 14);
      const a = to.t < 10 ? to.t / 10 : to.t > 130 ? (150 - to.t) / 20 : 1;
      ctx.globalAlpha = a;
      Gfx.panel(ctx, W - w - 6, y, w, 20, '#5ac85a');
      if (to.ic) ctx.drawImage(to.ic, W - w + 1, y + 3);
      Font.draw(ctx, to.text, W - w + (to.ic ? 19 : 1), y + 4, TEXT, TEXT_SH);
      ctx.globalAlpha = 1; y += 22;
    });
  }

  // ---------- Controles de toque na tela ----------
  const TC = { aBtn: { x: W - 40, y: H - 46, r: 21 }, bBtn: { x: W - 84, y: H - 24, r: 15 }, menuBtn: { x: W - 22, y: 2, w: 20, h: 16 } };
  function drawTouch(ctx, opts = {}) {
    if (!Input.usingTouch) return;
    const pad = Input.pad;
    ctx.globalAlpha = 0.35;
    const cx = pad.active ? pad.cx : 52, cy = pad.active ? pad.cy : H - 52;
    ctx.fillStyle = '#141018'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e4f0';
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { ctx.beginPath(); ctx.moveTo(cx + dx * 26, cy + dy * 26); ctx.lineTo(cx + dx * 16 + dy * 6, cy + dy * 16 + dx * 6); ctx.lineTo(cx + dx * 16 - dy * 6, cy + dy * 16 - dx * 6); ctx.fill(); }
    if (pad.active) { const d = Math.min(18, Math.hypot(pad.dx, pad.dy)), a = Math.atan2(pad.dy, pad.dx); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e85a5a'; ctx.beginPath(); ctx.arc(TC.aBtn.x, TC.aBtn.y, TC.aBtn.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a9ae8'; ctx.beginPath(); ctx.arc(TC.bBtn.x, TC.bBtn.y, TC.bBtn.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.9;
    Font.drawCentered(ctx, 'A', TC.aBtn.x, TC.aBtn.y - 5, '#fff'); Font.drawCentered(ctx, 'B', TC.bBtn.x, TC.bBtn.y - 5, '#fff');
    ctx.globalAlpha = 1;
  }
  function worldTouchRole(p) {
    if (p.x >= TC.menuBtn.x - 4 && p.y <= TC.menuBtn.y + TC.menuBtn.h + 4) return 'menu';
    if (Math.hypot(p.x - TC.aBtn.x, p.y - TC.aBtn.y) < TC.aBtn.r + 8) return 'a';
    if (Math.hypot(p.x - TC.bBtn.x, p.y - TC.bBtn.y) < TC.bBtn.r + 6) return 'b';
    if (p.x < W * 0.45 && p.y > H * 0.3) return 'pad';
    return 'a';
  }

  window.UI = { icon, itemIcon, equipIcon, dialog, choice, gotItem, toast, drawToasts, drawTouch, worldTouchRole, fmt, TEXT, TEXT_SH, TC };
})();
