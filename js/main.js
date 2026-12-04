// Título, seleção de save, criação de personagem no Espelho, teclado de nome e início.
(function () {
  const W = Engine.W, H = Engine.H;
  const SLOTS_N = 4;
  const PEDRAS = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'];
  const clamp01 = k => k < 0 ? 0 : k > 1 ? 1 : k;
  const eBack = k => UI.ease.back(clamp01(k)), eOut = k => UI.ease.out(clamp01(k));

  // ---------- Cenário com parallax (camadas desenhadas uma vez e guardadas) ----------
  const LW = 768;
  const L = {};
  const TAU = Math.PI * 2;
  const wave = (x, parts) => parts.reduce((s, [k, a, ph]) => s + Math.sin(x / LW * TAU * k + ph) * a, 0);
  function buildLayers() {
    if (L.sky) return;
    // céu
    L.sky = Gfx.makeCanvas(W, H); let x = L.sky.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a5ed0'); g.addColorStop(0.45, '#7aa0f0'); g.addColorStop(0.8, '#ffd6a0'); g.addColorStop(1, '#ffb88a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 3) * 0.2) + ')'; x.fillRect((i * 97) % W, (i * 41) % 60, 1, 1); }
    // montanhas distantes
    L.far = Gfx.makeCanvas(LW, 100); x = L.far.getContext('2d');
    for (let px = 0; px < LW; px++) {
      const h = 50 + wave(px, [[3, 18, 0], [7, 10, 1.3], [13, 5, 0.4]]);
      x.fillStyle = '#93acd8'; x.fillRect(px, 100 - h, 1, h);
      if (h > 66) { x.fillStyle = '#eef4ff'; x.fillRect(px, 100 - h, 1, Math.min(6, h - 66)); }
      x.fillStyle = '#a8bce0'; x.fillRect(px, 100 - h, 1, 1);
    }
    // colinas do meio com árvores
    L.mid = Gfx.makeCanvas(LW, 90); x = L.mid.getContext('2d');
    const midH = px => 52 + wave(px, [[2, 10, 0.7], [5, 6, 2.1], [11, 2, 0.3]]);
    for (let px = 0; px < LW; px++) { const h = midH(px); x.fillStyle = '#5aa04a'; x.fillRect(px, 90 - h, 1, h); x.fillStyle = '#7ac05a'; x.fillRect(px, 90 - h, 1, 2); }
    for (let i = 0; i < 26; i++) {
      const tx = (i * 29.5 + (i % 3) * 7) % LW, ty = 90 - midH(tx);
      x.fillStyle = '#4a3020'; x.fillRect(tx - 1, ty - 6, 2, 7);
      x.fillStyle = '#2f7a3a'; x.beginPath(); x.arc(tx, ty - 9, 5 + (i % 3), 0, TAU); x.fill();
      x.fillStyle = '#4a9a48'; x.beginPath(); x.arc(tx - 1, ty - 11, 3 + (i % 2), 0, TAU); x.fill();
    }
    // colinas da frente com flores
    L.near = Gfx.makeCanvas(LW, 70); x = L.near.getContext('2d');
    const nearH = px => 44 + wave(px, [[3, 6, 1.1], [8, 3, 0.2]]);
    for (let px = 0; px < LW; px++) { const h = nearH(px); x.fillStyle = '#3a8a3a'; x.fillRect(px, 70 - h, 1, h); x.fillStyle = '#5aaa48'; x.fillRect(px, 70 - h, 1, 2); x.fillStyle = '#2f7032'; x.fillRect(px, 70 - h + 8 + ((px >> 3) % 3), 1, 1); }
    for (let i = 0; i < 40; i++) {
      const fx = (i * 19.2) % LW, fy = 70 - nearH(fx) + 4 + (i * 7) % 18;
      x.fillStyle = ['#ff8ad0', '#fff06a', '#ffffff', '#ff6a6a'][i % 4]; x.fillRect(fx, fy, 2, 2); x.fillStyle = '#ffd84a'; x.fillRect(fx, fy, 1, 1);
    }
    // nuvens
    L.clouds = [0, 1, 2].map(v => {
      const c = Gfx.makeCanvas(64, 26), y = c.getContext('2d');
      const blobs = [[14, 16, 9], [28, 12, 12], [44, 15, 10], [54, 18, 6], [22, 19, 8]].slice(0, 3 + v);
      y.fillStyle = '#d8e0f8'; blobs.forEach(([bx, by, r]) => { y.beginPath(); y.arc(bx, by + 2, r, 0, TAU); y.fill(); });
      y.fillStyle = '#ffffff'; blobs.forEach(([bx, by, r]) => { y.beginPath(); y.arc(bx, by, r, 0, TAU); y.fill(); });
      return c;
    });
  }
  function tile(ctx, c, off, y) { const x = -Math.floor(((off % c.width) + c.width) % c.width); ctx.drawImage(c, x, y); ctx.drawImage(c, x + c.width, y); }
  const motes = [];
  for (let i = 0; i < 22; i++) motes.push({ x: (i * 53) % W, y: 60 + (i * 37) % 150, s: 0.15 + (i % 5) * 0.06, ph: i * 1.7 });
  function drawSky(ctx, t, speed = 1) {
    buildLayers();
    ctx.drawImage(L.sky, 0, 0);
    // sol com raios girando
    const sx = W - 74, sy = 56;
    ctx.drawImage(UI.glowCanvas('#fff2a0', 56), sx - 56, sy - 56);
    UI.drawRays(ctx, sx, sy, '#fff6c0', t * 0.004, 74, 16);
    ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(sx, sy, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx - 4, sy - 4, 9, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const c = L.clouds[i % 3], cx = ((i * 110 + t * (0.12 + i * 0.04) * speed) % (W + 90)) - 70, cy = 14 + (i * 29) % 64;
      ctx.globalAlpha = 0.85 - (i % 2) * 0.2; ctx.drawImage(c, Math.round(cx), cy); ctx.globalAlpha = 1;
    }
    tile(ctx, L.far, t * 0.1 * speed, H - 150);
    tile(ctx, L.mid, t * 0.3 * speed, H - 108);
    tile(ctx, L.near, t * 0.7 * speed, H - 70);
    // vagalumes / brilhos subindo
    for (const m of motes) {
      const my = ((m.y - t * m.s) % 170 + 170) % 170 + 40, mx = (m.x + Math.sin(t / 30 + m.ph) * 6) | 0;
      const a = 0.5 + Math.sin(t / 10 + m.ph) * 0.5;
      ctx.globalAlpha = a; ctx.fillStyle = '#fff6a0'; ctx.fillRect(mx, my | 0, 1, 1);
      if (a > 0.9) { ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 1, my | 0, 3, 1); ctx.fillRect(mx, (my | 0) - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Título ----------
  const Title = {
    create() {
      return {
        t: 0, touchRole() { return 'tap'; }, leaving: 0,
        enter() { Audio.play('title'); },
        update() {
          this.t++;
          Gfx.Particles.update();
          if (this.leaving) { if (++this.leaving > 14) Engine.replace(SaveSelect.create()); return; }
          if (this.t > 30 && (Input.pressed('a') || Input.anyTap())) { Audio.unlock(); Audio.sfx('ok'); Audio.play('title'); this.leaving = 1; Gfx.Particles.burst(W / 2, 186, 24, { colors: ['#fff6a0', '#ffd84a', '#ffffff'], speed: 2, life: 30 }); }
        },
        render(ctx) {
          const t = this.t;
          drawSky(ctx, t, 1);
          // heróis caminhando pela paisagem
          const looks = [{ skin: 1, hairColor: 3, cloth: 4, hair: 'trancas' }, { skin: 2, hairColor: 1, cloth: 0, hair: 'espetado' }];
          const eq = { arma: { type: 'espada', mat: 'prata' }, escudo: { mat: 'bronze' } };
          const gy = H - 62;
          ctx.fillStyle = 'rgba(20,40,20,0.3)';
          looks.forEach((l, i) => {
            const fr = Math.floor(t / 8 + i * 2) % 4, hx = W / 2 - 54 + i * 42, bob = fr % 2 ? -1 : 0;
            ctx.fillStyle = 'rgba(20,40,20,0.3)'; ctx.beginPath(); ctx.ellipse(hx + 16, gy + 47, 11, 3, 0, 0, TAU); ctx.fill();
            ctx.drawImage(Hero.mapSprite(l, eq, 'side', fr), hx, gy + bob, 32, 48);
          });
          if (window.Creatures && Creatures.defs.pipoca) {
            const p = Creatures.map('pipoca', Math.floor(t / 8) % 2), hop = Math.abs(Math.sin(t / 9)) * 9;
            ctx.fillStyle = 'rgba(20,40,20,0.3)'; ctx.beginPath(); ctx.ellipse(W / 2 + 46 + p.width, gy + 47, 9 - hop / 3, 2, 0, 0, TAU); ctx.fill();
            ctx.drawImage(p, W / 2 + 46, Math.round(gy + 47 - p.height * 2 - hop), p.width * 2, p.height * 2);
          }
          // logo com brilho
          const bob = Math.round(Math.sin(t / 30) * 2), lk = eBack(t / 24);
          const ly = Math.round(20 + bob - (1 - lk) * 70);
          const gl = UI.glowCanvas('#ffd84a', 60);
          ctx.globalAlpha = 0.45 + Math.sin(t / 20) * 0.15; ctx.drawImage(gl, W / 2 - 120, ly - 40, 240, 130); ctx.globalAlpha = 1;
          drawLogo(ctx, W / 2, ly, t);
          for (let i = 0; i < 5; i++) { const ph = (Math.floor(t / 6) + i * 5) % 26; if (ph < 4) UI.twinkle(ctx, W / 2 - 80 + ((i * 47) % 160), ly + 4 + ((i * 19) % 40), ph < 2 ? 2 : 1, '#fff6c0'); }
          Font.drawCentered(ctx, 'e as Pedras do Sol', W / 2, ly + 52, '#fff6c0', '#7a3a1a');
          // convite pulsante
          if (t > 30) {
            const msg = Input.usingTouch ? 'Toque para começar' : 'Toque ou aperte Enter';
            const pw = Font.width(msg) + 26, pul = Math.sin(t / 12);
            const px = Math.round(W / 2 - pw / 2), py = H - 26 + Math.round(pul);
            ctx.globalAlpha = this.leaving ? 1 : 0.75 + pul * 0.25;
            UI.rr(ctx, px, py, pw, 18, 3, '#141018'); UI.rr(ctx, px + 1, py + 1, pw - 2, 16, 2, this.leaving && this.leaving % 4 < 2 ? '#ffffff' : '#f0c040');
            ctx.fillStyle = '#fff6c0'; ctx.fillRect(px + 4, py + 2, pw - 8, 1);
            Font.drawCentered(ctx, msg, W / 2, py + 4, '#5a2a1a');
            ctx.globalAlpha = 1;
          }
          Gfx.Particles.draw(ctx);
          Font.draw(ctx, 'v1.1', W - 26, H - 12, 'rgba(255,255,255,0.6)');
          if (this.leaving) { ctx.globalAlpha = clamp01(this.leaving / 14); ctx.fillStyle = '#fff8e0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        },
      };
    },
  };
  const logoCache = {};
  function drawLogo(ctx, cx, y, t) {
    const text = 'LUZARIA'; const s = 4;
    const w = Font.width(text) * s;
    if (!logoCache.c) {
      const c = Gfx.makeCanvas(w + 8, 11 * s + 8), x = c.getContext('2d');
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2], [0, 4], [2, 4], [-2, 4]]) Font.draw(x, text, 4 + dx, 4 + dy, '#5a2a1a', null, s);
      Font.draw(x, text, 4, 6, '#c8602a', null, s);
      Font.draw(x, text, 4, 4, '#ffd84a', null, s);
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 4 + 2 * s, c.width, s * 2);
      x.fillStyle = 'rgba(255,140,40,0.35)'; x.fillRect(0, 4 + 6 * s, c.width, s * 2);
      logoCache.c = c;
    }
    ctx.drawImage(logoCache.c, Math.round(cx - logoCache.c.width / 2), y);
    const sx = (t * 2) % (w + 160) - 80;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, y + 4, w + 8, 44); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let k = 0; k < 44; k++) ctx.fillRect(Math.round(cx - w / 2 + sx + k * 0.5), y + 4 + k, 3, 1);
    ctx.restore();
  }

  // ---------- Seleção de save ----------
  let alertMsg = '';
  const SaveSelect = {
    create() {
      const cache = [];
      for (let i = 0; i < SLOTS_N; i++) cache.push(Save.load(i));
      return {
        t: 0, confirm: -1, picked: -1, pt: 0, touchRole() { return 'tap'; },
        rect(i) { return { x: 20 + (i % 2) * 176, y: 32 + Math.floor(i / 2) * 76, w: 168, h: 70 }; },
        eraseRect(r) { return { x: r.x + r.w - 32, y: r.y + 4, w: 28, h: 24, h1: 355 }; },
        back: { x: 6, y: 4, w: 32, h: 24, h1: 255 },
        code: { x: W / 2 - 64, y: H - 30, w: 128, h: 24, h1: 300, s1: 40 },
        update() {
          this.t++;
          if (this.picked >= 0) { if (++this.pt > 12) this.go(this.picked); return; }
          for (let i = 0; i < SLOTS_N; i++) {
            const r = this.rect(i), d = cache[i];
            if (d && this.confirm < 0 && Input.takeTap(this.eraseRect(r))) { this.confirm = i; Audio.sfx('cursor'); continue; }
            if (this.confirm < 0 && Input.takeTap(r)) { Audio.sfx('ok'); this.picked = i; this.pt = 0; return; }
          }
          if (this.confirm >= 0) {
            if (Input.takeTap({ x: W / 2 - 110, y: H - 32, w: 100, h: 26 })) { Save.erase(this.confirm); cache[this.confirm] = null; this.confirm = -1; Audio.sfx('back'); }
            else if (Input.takeTap({ x: W / 2 + 10, y: H - 32, w: 100, h: 26 }) || Input.pressed('b')) { this.confirm = -1; Audio.sfx('cursor'); }
            Input.anyTap();
            return;
          }
          if (Input.takeTap(this.code)) {
            const code = window.prompt('Cole aqui o código da aventura:');
            const d = Save.importCode(code);
            let slot = -1; for (let i = 0; i < SLOTS_N; i++) if (!Save.load(i)) { slot = i; break; }
            if (d && slot >= 0) { Save.write(slot, d); cache[slot] = d; Audio.sfx('levelup'); alertMsg = ''; } else if (code) { Audio.sfx('miss'); alertMsg = d ? 'Sem espaço livre. Apague uma aventura.' : 'Código inválido.'; }
          }
          if (Input.pressed('b') || Input.takeTap(this.back)) { Audio.sfx('back'); Engine.replace(Title.create()); }
        },
        go(i) {
          const d = cache[i];
          Game.slot = i;
          if (d) { Game.p = d; startWorld(); }
          else Engine.replace(Creator.create());
        },
        render(ctx) {
          const t = this.t;
          drawSky(ctx, t + 400, 0.4);
          ctx.fillStyle = 'rgba(20,16,40,0.3)'; ctx.fillRect(0, 0, W, H);
          const tk = eBack(t / 12);
          Font.drawCentered(ctx, 'Escolha sua aventura', W / 2, Math.round(10 - (1 - tk) * 20), '#fff', '#241a30');
          UI.iconButton(ctx, this.back, null, '◀');
          for (let i = 0; i < SLOTS_N; i++) {
            const r0 = this.rect(i), d = cache[i];
            const k = eBack((t - 4 - i * 4) / 14); if (k <= 0) continue;
            const pick = this.picked === i, pk = pick ? Math.sin(Math.min(1, this.pt / 6) * Math.PI) : 0;
            const r = { x: r0.x, y: Math.round(r0.y + (1 - k) * 60 - pk * 3), w: r0.w, h: r0.h };
            const hl = pick && this.pt % 4 < 2;
            UI.panel(ctx, r.x, r.y, r.w, r.h, hl ? '#ffffff' : d ? '#5ac85a' : '#b0a8c0', this.confirm === i ? '#ffe0e0' : '#fffaf0', { studs: !!d });
            if (d) {
              UI.rr(ctx, r.x + 6, r.y + 6, 40, 58, 2, '#141018');
              const bgc = Hero.CLOTHS[d.look.cloth] ? UI.ramp(Hero.CLOTHS[d.look.cloth].h, 50, 60)[2] : '#7a6ac8';
              ctx.drawImage(UI.portraitBg(bgc, 38), r.x + 7, r.y + 7, 38, 56);
              const fr = pick ? Math.floor(this.pt / 3) % 4 : Math.floor((t + i * 20) / 30) % 8 === 0 ? 1 : 0;
              ctx.drawImage(Hero.mapSprite(d.look, d.equip, 'down', fr), r.x + 10, r.y + 12, 32, 48);
              Font.draw(ctx, d.name, r.x + 52, r.y + 7, UI.TEXT, UI.TEXT_SH);
              UI.rr(ctx, r.x + 52, r.y + 20, 48, 12, 2, '#5a9ae8'); Font.draw(ctx, `Nível ${d.level}`, r.x + 55, r.y + 21, '#fff');
              Font.draw(ctx, formatTime(d.playTime || 0), r.x + 106, r.y + 21, '#8a8098');
              PEDRAS.forEach((f, j) => {
                const px = r.x + 52 + j * 13, py = r.y + 35;
                if (d.flags[f]) ctx.drawImage(UI.icon('sol'), px, py, 12, 12);
                else { ctx.fillStyle = '#d8d0e4'; ctx.beginPath(); ctx.arc(px + 6, py + 6, 4, 0, TAU); ctx.fill(); }
              });
              const reg = SCREENS[d.screen] && REGIONS[SCREENS[d.screen].region];
              Font.draw(ctx, reg ? reg.name : '', r.x + 52, r.y + 52, '#8a8098');
              if (this.confirm < 0) { const er = this.eraseRect(r); UI.iconButton(ctx, er, null, 'X'); }
            } else {
              const pul = Math.sin(t / 14 + i) * 0.5 + 0.5;
              ctx.strokeStyle = `rgba(160,150,184,${(0.5 + pul * 0.5).toFixed(2)})`; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -t / 4;
              ctx.strokeRect(r.x + 8.5, r.y + 8.5, r.w - 17, r.h - 17); ctx.setLineDash([]);
              const cx = r.x + r.w / 2;
              UI.rr(ctx, cx - 10, r.y + 16, 20, 20, 3, '#5ac85a'); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 6, r.y + 25, 12, 3); ctx.fillRect(cx - 1.5, r.y + 20, 3, 12);
              Font.drawCentered(ctx, 'Nova aventura', cx, r.y + 42, '#6a6080');
            }
          }
          if (this.confirm < 0) {
            UI.iconButton(ctx, this.code, UI.icon('album'), 'Colar código');
            if (alertMsg) Font.drawCentered(ctx, alertMsg, W / 2, H - 44, '#ffe0e0', '#241a30');
          } else {
            ctx.fillStyle = 'rgba(20,16,24,0.4)'; ctx.fillRect(0, 0, W, H);
            UI.panel(ctx, 30, H - 66, W - 60, 62, '#e85a5a', '#fffaf0', { studs: true });
            Font.drawCentered(ctx, 'Apagar essa aventura para sempre?', W / 2, H - 56, UI.TEXT);
            UI.iconButton(ctx, { x: W / 2 - 110, y: H - 34, w: 100, h: 24, h1: 355 }, null, 'Apagar');
            UI.iconButton(ctx, { x: W / 2 + 10, y: H - 34, w: 100, h: 24, h1: 215 }, null, 'Não');
          }
        },
      };
    },
  };
  function formatTime(s) { const m = Math.floor(s / 60), h = Math.floor(m / 60); return `${h}h${String(m % 60).padStart(2, '0')}`; }

  // ---------- Espelho Falante: criação ----------
  const Creator = {
    create() {
      const look = { skin: 0, hairColor: 0, cloth: 4, hair: 'longo', eyes: 0 };
      let gender = 'menina';
      const rows = [
        { id: 'gender', label: 'Sou', kind: 'toggle' },
        { id: 'skin', label: 'Pele', kind: 'swatch', n: 4, color: i => Hero.SKINS[i][1] },
        { id: 'hair', label: 'Cabelo', kind: 'cycle' },
        { id: 'hairColor', label: 'Cor', kind: 'swatch', n: 8, color: i => Gfx.ramp(Hero.HAIRS[i].h, Hero.HAIRS[i].s, Hero.HAIRS[i].l)[2] },
        { id: 'eyes', label: 'Olhos', kind: 'swatch', n: 4, color: i => Hero.EYES[i] },
        { id: 'cloth', label: 'Roupa', kind: 'swatch', n: 8, color: i => Gfx.ramp(Hero.CLOTHS[i].h, Hero.CLOTHS[i].s, Hero.CLOTHS[i].l)[2] },
      ];
      rows.forEach(r => { if (r.kind === 'swatch') { r.cols = []; for (let k = 0; k < r.n; k++) r.cols.push(r.color(k)); r.selX = look[r.id] * 22; } });
      const RX = 150, RY = 12, RH = 27;
      const mx = 78, my = 100;
      const sparks = UI.makeSparks(26);
      const dust = []; for (let i = 0; i < 16; i++) dust.push({ x: (i * 61) % W, y: (i * 43) % H, s: 0.1 + (i % 4) * 0.05, ph: i });
      let spoke = false;
      return {
        t: 0, dir: 0, fx: 0, sq: 0, turn: 0, genderX: 0, hairT: 99, hairDir: 1, touchRole() { return 'tap'; }, done: 0,
        enter() { Audio.play('espelho'); },
        changed() { this.fx = 1; this.sq = 1; UI.burst(sparks, mx, my + 10, ['#ffffff', '#fff6a0', '#bfe8ff', '#ffc0e8'], 1.8, 0.02); },
        update() {
          this.t++;
          if (this.fx > 0) this.fx = Math.max(0, this.fx - 0.06);
          if (this.sq > 0) this.sq = Math.max(0, this.sq - 0.08);
          this.hairT++;
          if (this.done) { if (++this.done > 16) { Voice.stop(); Engine.replace(NameEntry.create(look, gender)); } return; }
          if (this.turn > 0) { this.turn++; if (this.turn === 7) this.dir = (this.dir + 1) % 4; if (this.turn > 13) this.turn = 0; }
          this.genderX += ((gender === 'menina' ? 0 : 88) - this.genderX) * 0.3;
          rows.forEach(r => { if (r.kind === 'swatch') r.selX += (look[r.id] * 22 - r.selX) * 0.35; });
          if (!spoke && this.t > 20) { spoke = true; if (Game.settings.voice) Voice.say('Olá! Quem é você, pequeno herói? Mostre-se para mim!', 0.8); }
          rows.forEach((r, i) => {
            const y = RY + i * RH;
            if (r.kind === 'toggle') {
              ['menina', 'menino'].forEach((g, k) => { if (Input.takeTap({ x: RX + 50 + k * 88, y, w: 84, h: 24 })) { if (gender !== g) { gender = g; look.hair = g === 'menina' ? 'longo' : 'espetado'; this.changed(); } Audio.sfx('ok'); } });
            } else if (r.kind === 'swatch') {
              for (let k = 0; k < r.n; k++) if (Input.takeTap({ x: RX + 50 + k * 22, y, w: 21, h: 24 })) { if (look[r.id] !== k) this.changed(); look[r.id] = k; Audio.sfx('cursor'); }
            } else if (r.kind === 'cycle') {
              const HS = Hero.HAIRSTYLES; const idx = HS.indexOf(look.hair);
              if (Input.takeTap({ x: RX + 50, y, w: 26, h: 24 })) { look.hair = HS[(idx + HS.length - 1) % HS.length]; this.hairT = 0; this.hairDir = -1; this.changed(); Audio.sfx('cursor'); }
              if (Input.takeTap({ x: RX + 200, y, w: 26, h: 24 })) { look.hair = HS[(idx + 1) % HS.length]; this.hairT = 0; this.hairDir = 1; this.changed(); Audio.sfx('cursor'); }
            }
          });
          if (Input.takeTap({ x: 20, y: 20, w: 116, h: 160 }) && !this.turn) { this.turn = 1; Audio.sfx('cursor'); }
          if (Input.takeTap({ x: W - 92, y: H - 32, w: 86, h: 26 }) || Input.pressed('a')) {
            Audio.sfx('ok'); this.done = 1; this.changed();
          }
        },
        render(ctx) {
          const t = this.t;
          // sótão
          ctx.fillStyle = '#3a2a3a'; ctx.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 24) { ctx.fillStyle = '#4a3448'; ctx.fillRect(x, 0, 22, H); ctx.fillStyle = '#3e2c40'; ctx.fillRect(x + 22, 0, 2, H); ctx.fillStyle = '#56405a'; ctx.fillRect(x, 0, 1, H); }
          // feixe de luz da janelinha
          ctx.fillStyle = 'rgba(255,240,200,0.06)'; ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(190, 0); ctx.lineTo(120, H); ctx.lineTo(40, H); ctx.fill();
          ctx.fillStyle = '#2a1e2c'; ctx.fillRect(0, H - 30, W, 30); ctx.fillStyle = '#4a3448'; ctx.fillRect(0, H - 30, W, 1);
          for (const d of dust) { const y = ((d.y - t * d.s) % H + H) % H, x = d.x + Math.sin(t / 40 + d.ph) * 8; ctx.fillStyle = `rgba(255,240,200,${(0.25 + Math.sin(t / 15 + d.ph) * 0.2).toFixed(2)})`; ctx.fillRect(x | 0, y | 0, 1, 1); }
          // brilho mágico atrás do espelho
          ctx.globalAlpha = 0.35 + this.fx * 0.5 + Math.sin(t / 25) * 0.08; ctx.drawImage(UI.glowCanvas('#bfa8ff', 60), mx - 90, my - 110, 180, 220); ctx.globalAlpha = 1;
          // moldura
          ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.ellipse(mx, my, 62, 84, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#c8902a'; ctx.beginPath(); ctx.ellipse(mx, my, 59, 81, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(mx - 1, my - 1, 56, 78, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#8a5a1a'; ctx.beginPath(); ctx.ellipse(mx, my, 52, 74, 0, 0, TAU); ctx.fill();
          for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.01; ctx.fillStyle = (i + (t >> 4)) % 3 ? '#fff2a0' : '#ffffff'; ctx.fillRect(Math.round(mx + Math.cos(a) * 57.5), Math.round(my + Math.sin(a) * 79.5), 2, 2); }
          ctx.fillStyle = '#9ac8e8'; ctx.beginPath(); ctx.ellipse(mx, my, 50, 72, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#c0e4f8'; ctx.beginPath(); ctx.ellipse(mx, my + 20, 50, 40, 0, 0, TAU); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my, 50, 72, 0, 0, TAU); ctx.clip();
          const sh = (t * 1.5) % 220 - 60; ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.moveTo(mx - 60 + sh, my - 80); ctx.lineTo(mx - 48 + sh, my - 80); ctx.lineTo(mx - 108 + sh, my + 80); ctx.lineTo(mx - 120 + sh, my + 80); ctx.fill();
          const dirs = ['down', 'side', 'up', 'side'];
          const fr = this.done ? Math.floor(this.done / 3) % 4 : 0;
          let spr = Hero.mapSprite(look, {}, dirs[this.dir], fr);
          const flip = this.dir === 3;
          // giro (estica a largura), pulinho ao trocar
          const tk = this.turn ? Math.abs(Math.cos(this.turn / 13 * Math.PI)) : 1;
          const sq = Math.sin(this.sq * Math.PI) * this.sq;
          const sw = 48 * tk * (1 + sq * 0.12), shh = 72 * (1 - sq * 0.1);
          const hop = this.done ? -Math.abs(Math.sin(this.done / 16 * Math.PI)) * 10 : Math.round(Math.sin(t / 20));
          ctx.fillStyle = 'rgba(30,20,60,0.25)'; ctx.beginPath(); ctx.ellipse(mx, my + 49, 18, 4, 0, 0, TAU); ctx.fill();
          ctx.save(); ctx.translate(mx, my + 48 + hop); if (flip) ctx.scale(-1, 1);
          ctx.drawImage(spr, Math.round(-sw / 2), Math.round(-shh), Math.max(1, Math.round(sw)), Math.round(shh)); ctx.restore();
          if (this.fx > 0) { ctx.fillStyle = `rgba(255,255,255,${(this.fx * 0.5).toFixed(2)})`; ctx.fillRect(mx - 50, my - 72, 100, 144); }
          ctx.restore();
          UI.stepSparks(ctx, sparks);
          // gema
          const gem = t % 60 < 30 ? '#e86a8a' : '#ff8aa8';
          ctx.fillStyle = gem; ctx.fillRect(mx - 3, my - 86, 6, 6); ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 2, my - 85, 2, 2);
          if (t % 90 < 8) UI.twinkle(ctx, mx + 2, my - 84, 2, '#ffffff');
          Font.drawCentered(ctx, 'toque para girar', mx, my + 86, '#c8b0c8');
          // opções (entram uma a uma)
          rows.forEach((r, i) => {
            const k = eBack((t - i * 3) / 12); if (k <= 0) return;
            const y = RY + i * RH, ox = Math.round((1 - k) * 60);
            ctx.save(); ctx.translate(ox, 0);
            Font.draw(ctx, r.label, RX, y + 7, '#fff6c0', '#241a30');
            if (r.kind === 'toggle') {
              UI.rr(ctx, RX + 48, y - 2, 178, 28, 3, 'rgba(20,16,24,0.45)');
              const gx = RX + 50 + Math.round(this.genderX);
              ctx.fillStyle = '#ffffff'; UI.rr(ctx, gx - 2, y - 2, 88, 28, 3);
              ['menina', 'menino'].forEach((g, kk) => {
                const on = gender === g;
                UI.button(ctx, { x: RX + 50 + kk * 88, y, w: 84, h: 24, h1: g === 'menina' ? 330 : 210, s1: on ? 70 : 25, l1: on ? 58 : 45 }, false);
                Font.drawCentered(ctx, g === 'menina' ? 'Menina' : 'Menino', RX + 92 + kk * 88, y + 7 + (UI.pressK({ x: RX + 50 + kk * 88, y, w: 84, h: 24 }) > 0.25 ? 2 : 0), on ? '#fff' : '#d8d0e4', 'rgba(20,16,24,0.6)');
              });
            } else if (r.kind === 'swatch') {
              const sel = look[r.id];
              for (let kk = 0; kk < r.n; kk++) {
                const x = RX + 50 + kk * 22, on = sel === kk;
                ctx.fillStyle = '#141018'; UI.rr(ctx, x, y + 3, 20, 18, 2);
                ctx.fillStyle = r.cols[kk]; UI.rr(ctx, x + 2, y + 5, 16, 14, 1);
                ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 3, y + 5, 14, 3);
                if (on) { ctx.fillStyle = r.cols[kk]; UI.rr(ctx, x + 2, y + 2, 16, 17, 1); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + 3, y + 3, 14, 3); }
              }
              // moldura que desliza até a cor escolhida
              const fx = Math.round(RX + 50 + r.selX), pul = Math.round(Math.sin(t / 8));
              ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(fx - 1, y - 1 + pul * 0, 22, 25); ctx.lineWidth = 1;
              ctx.fillStyle = '#ffd84a'; ctx.fillRect(fx + 9, y - 3 + pul, 4, 2);
            } else if (r.kind === 'cycle') {
              UI.iconButton(ctx, { x: RX + 50, y, w: 26, h: 24, h1: 260 }, null, '◀');
              UI.panel(ctx, RX + 80, y, 116, 24, '#b0a8c0', '#fffaf0', { shadow: false });
              ctx.save(); ctx.beginPath(); ctx.rect(RX + 84, y, 108, 24); ctx.clip();
              const hk = eOut(this.hairT / 8), hx = Math.round((1 - hk) * 40 * this.hairDir);
              Font.drawCentered(ctx, Hero.HAIR_NAMES[look.hair], RX + 138 + hx, y + 7, UI.TEXT);
              ctx.restore();
              UI.iconButton(ctx, { x: RX + 200, y, w: 26, h: 24, h1: 260 }, null, '▶');
            }
            ctx.restore();
          });
          const pul = 1 + Math.sin(t / 10) * 0.5;
          UI.iconButton(ctx, { x: W - 92, y: H - 32 - Math.round(pul), w: 86, h: 26, h1: 130 }, UI.icon('estrela'), 'Pronto!');
          Font.draw(ctx, 'Espelho: "Quem é você?"', 150, H - 25, '#e8d8f0', '#241a30');
          if (this.done) { ctx.globalAlpha = clamp01(this.done / 16); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        },
      };
    },
  };

  // ---------- Teclado de nome ----------
  const NAMES = { menina: ['Luna', 'Aurora', 'Mel', 'Estrela', 'Lis', 'Jade', 'Íris', 'Bela'], menino: ['Leo', 'Davi', 'Raio', 'Theo', 'Gael', 'Noah', 'Caio', 'Tom'] };
  const NameEntry = {
    create(look, gender) {
      let name = '';
      const KEYS = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZÇÃÉÍ'];
      const kw = 32, kh = 26, kx0 = (W - 10 * (kw + 3)) / 2, ky0 = 70;
      return {
        t: 0, typedT: 99, touchRole() { return 'tap'; },
        type(n) { name = n; this.typedT = 0; },
        update() {
          this.t++; this.typedT++;
          KEYS.forEach((row, j) => row.split('').forEach((ch, i) => {
            if (Input.takeTap({ x: kx0 + i * (kw + 3), y: ky0 + j * (kh + 4), w: kw, h: kh }) && name.length < 10) {
              this.type(name + (name.length === 0 ? ch : ch.toLowerCase())); Audio.sfx('cursor'); if (Game.settings.voice) Voice.say(ch.toLowerCase());
            }
          }));
          const by = ky0 + 3 * (kh + 4) + 4;
          if (Input.takeTap({ x: kx0, y: by, w: 100, h: 26 }) && name.length) { name = name.slice(0, -1); Audio.sfx('back'); }
          if (Input.takeTap({ x: kx0 + 106, y: by, w: 110, h: 26 })) { const NL = NAMES[gender]; this.type(NL[(Math.random() * NL.length) | 0]); Audio.sfx('ok'); }
          if ((Input.takeTap({ x: kx0 + 222, y: by, w: 125, h: 26 }) || Input.pressed('a')) && name.length) {
            Audio.sfx('ok'); if (Game.settings.voice) Voice.say(name + '! Que nome lindo!');
            Game.p = Game.newPlayer(look, gender, name); Game.save();
            startWorld(true);
          }
        },
        render(ctx) {
          const t = this.t;
          ctx.fillStyle = '#3a2a3a'; ctx.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 24) { ctx.fillStyle = '#4a3448'; ctx.fillRect(x, 0, 22, H); ctx.fillStyle = '#56405a'; ctx.fillRect(x, 0, 1, H); }
          const hop = this.typedT < 10 ? -Math.round(Math.sin(this.typedT / 10 * Math.PI) * 5) : 0;
          ctx.fillStyle = 'rgba(20,16,24,0.35)'; ctx.beginPath(); ctx.ellipse(36, 62, 11, 3, 0, 0, TAU); ctx.fill();
          ctx.drawImage(Hero.mapSprite(look, {}, 'down', 0), 20, 14 + hop, 32, 48);
          Font.draw(ctx, 'Como você se chama?', 64, 14, '#fff6c0', '#241a30');
          UI.panel(ctx, 64, 30, 230, 30, '#f0c040', '#fffaf0', { studs: true });
          // letras: a última dá um pulinho
          let cx = 76;
          for (let i = 0; i < name.length; i++) {
            const last = i === name.length - 1 && this.typedT < 8;
            const dy = last ? -Math.round(Math.sin(this.typedT / 8 * Math.PI) * 4) : 0;
            cx += Font.draw(ctx, name[i], cx, 38 + dy, UI.TEXT, UI.TEXT_SH);
          }
          if (Math.floor(t / 20) % 2) { ctx.fillStyle = UI.TEXT; ctx.fillRect(cx, 48, 6, 2); }
          KEYS.forEach((row, j) => row.split('').forEach((ch, i) => {
            const k = eBack((t - (i + j * 3) * 0.8) / 10); if (k <= 0) return;
            const r = { x: kx0 + i * (kw + 3), y: Math.round(ky0 + j * (kh + 4) + (1 - k) * 20), w: kw, h: kh, h1: 220, s1: 40, l1: 55 };
            const d = UI.button(ctx, r); Font.drawCentered(ctx, ch, r.x + kw / 2, r.y + 8 + d, '#fff', 'rgba(20,16,24,0.6)');
          }));
          const by = ky0 + 3 * (kh + 4) + 4;
          UI.iconButton(ctx, { x: kx0, y: by, w: 100, h: 26, h1: 355 }, UI.icon('fugir'), 'Apagar');
          UI.iconButton(ctx, { x: kx0 + 106, y: by, w: 110, h: 26, h1: 280 }, UI.icon('estrela'), 'Sortear nome');
          UI.iconButton(ctx, { x: kx0 + 222, y: by - (name.length ? Math.round(Math.abs(Math.sin(t / 10)) * 2) : 0), w: 125, h: 26, h1: 130, disabled: !name.length }, UI.icon('coracao'), 'Pronto!');
        },
      };
    },
  };

  function startWorld(isNew) {
    Audio.musicOn = Game.settings.music; Audio.sfxOn = Game.settings.sfx; Voice.enabled = Game.settings.voice;
    // garante campos novos em saves antigos
    const P = Game.p; Save.fix(P); // religa equipamento ao inventário e completa campos de saves antigos
    Engine.replace(World);
    World.lastName = null;
    World.load(P.screen, P.x, P.y, P.dir);
  }

  // ---------- Salvar depois de vencer chefe ----------
  // embrulha Battle.start sem mexer na batalha: vitória contra chefe grava na hora e de novo após o roteiro do prêmio
  if (window.Battle && !Battle._saveWrap) {
    const start0 = Battle.start.bind(Battle);
    Battle._saveWrap = true;
    Battle.start = (list, opts) => start0(list, opts).then(r => {
      const boss = r === 'win' && (list || []).some(e => { const d = Data.ENEMIES[e && e.type]; return d && d.boss; });
      if (boss && Game.p) { Game.save(); setTimeout(() => { if (Game.p && Engine.scenes.includes(World)) Game.save(); }, 4000); }
      return r;
    });
  }

  // ---------- Boot ----------
  Voice.init();
  Engine.touchRole = p => { const top = Engine.top(); return top && top.touchRole ? top.touchRole(p) : 'tap'; };
  Engine.drawTouchControls = window.Tutorial ? Tutorial.draw : null;
  window.Title = Title; window.SaveSelect = SaveSelect; window.Creator = Creator; window.NameEntry = NameEntry;
  Engine.start();
  Engine.push(Title.create());
})();
