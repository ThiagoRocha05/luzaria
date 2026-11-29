// Título, seleção de save, criação de personagem no Espelho, teclado de nome e início.
(function () {
  const W = Engine.W, H = Engine.H;
  const SLOTS_N = 4;

  // ---------- Título ----------
  const Title = {
    create() {
      return {
        t: 0, touchRole() { return 'tap'; },
        enter() { Audio.play('title'); },
        update() {
          this.t++;
          Gfx.Particles.update();
          if (this.t > 30 && (Input.pressed('a') || Input.anyTap())) { Audio.unlock(); Audio.sfx('ok'); Audio.play('title'); Engine.replace(SaveSelect.create()); }
        },
        render(ctx) {
          drawSky(ctx, this.t);
          // logo
          const bob = Math.round(Math.sin(this.t / 30) * 2);
          drawLogo(ctx, W / 2, 44 + bob, this.t);
          Font.drawCentered(ctx, 'e as Pedras do Sol', W / 2, 92 + bob, '#fff6c0', '#7a3a1a');
          // heróis
          const looks = [{ skin: 1, hairColor: 3, cloth: 4, hair: 'trancas' }, { skin: 2, hairColor: 1, cloth: 0, hair: 'espetado' }];
          const eq = { arma: { type: 'espada', mat: 'prata' }, escudo: { mat: 'bronze' } };
          looks.forEach((l, i) => { const s = Hero.mapSprite(l, eq, 'down', Math.floor(this.t / 10) % 4); ctx.drawImage(s, W / 2 - 40 + i * 64, 120, 32, 48); });
          if (window.Creatures && Creatures.defs.pipoca) { const p = Creatures.map('pipoca', Math.floor(this.t / 8) % 2); ctx.drawImage(p, W / 2 - 8, 132 + Math.round(Math.sin(this.t / 10) * 3), p.width * 2, p.height * 2); }
          if (Math.floor(this.t / 30) % 2 === 0) Font.drawCentered(ctx, Input.usingTouch ? 'Toque para começar' : 'Toque ou aperte Enter', W / 2, 186, '#ffffff', '#241a30');
          Font.draw(ctx, 'v1.0', W - 26, H - 12, 'rgba(255,255,255,0.6)');
        },
      };
    },
  };
  function drawSky(ctx, t) {
    const top = [74, 122, 224], bot = [255, 214, 160];
    for (let i = 0; i < 12; i++) { const k = i / 11; ctx.fillStyle = `rgb(${top.map((v, j) => Math.round(v + (bot[j] - v) * k)).join(',')})`; ctx.fillRect(0, i * 14, W, 15); }
    // sol
    ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(W - 70, 60, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,160,0.35)'; ctx.beginPath(); ctx.arc(W - 70, 60, 30 + Math.sin(t / 20) * 2, 0, Math.PI * 2); ctx.fill();
    // nuvens
    for (let i = 0; i < 6; i++) { const x = ((i * 90 + t * (0.2 + i * 0.05)) % (W + 80)) - 60, y = 20 + (i * 37) % 70; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x, y, 40, 6); ctx.fillRect(x + 8, y - 4, 22, 5); ctx.fillStyle = 'rgba(200,210,240,0.8)'; ctx.fillRect(x + 2, y + 6, 36, 2); }
    // colinas
    const hill = (y0, amp, col, sp) => { ctx.fillStyle = col; for (let x = 0; x < W; x += 2) { const y = y0 + Math.sin((x + t * sp) / 40) * amp + Math.sin((x + t * sp) / 17) * amp * 0.3; ctx.fillRect(x, Math.round(y), 2, H); } };
    hill(140, 8, '#78a8c8', 0.1); hill(158, 6, '#4a9a3c', 0.3); hill(176, 4, '#2f6b3a', 0.6);
  }
  const logoCache = {};
  function drawLogo(ctx, cx, y, t) {
    const text = 'LUZARIA'; const s = 4;
    const w = Font.width(text) * s;
    if (!logoCache.c) {
      const c = Gfx.makeCanvas(w + 8, 11 * s + 8), x = c.getContext('2d');
      // contorno
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) Font.draw(x, text, 4 + dx, 4 + dy, '#5a2a1a', null, s);
      Font.draw(x, text, 4, 6, '#c8602a', null, s);
      Font.draw(x, text, 4, 4, '#ffd84a', null, s);
      // brilho superior
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 4 + 2 * s, c.width, s * 2);
      logoCache.c = c;
    }
    ctx.drawImage(logoCache.c, Math.round(cx - logoCache.c.width / 2), y);
    const sx = (t * 2) % (w + 160) - 80;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, y + 4, w + 8, 44); ctx.clip(); ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let k = 0; k < 44; k++) ctx.fillRect(Math.round(cx - w / 2 + sx + k * 0.5), y + 4 + k, 3, 1);
    ctx.restore();
  }

  // ---------- Seleção de save ----------
  let alertMsg = '';
  const SaveSelect = {
    create() {
      return {
        t: 0, confirm: -1, touchRole() { return 'tap'; },
        rect(i) { return { x: 20 + (i % 2) * 176, y: 34 + Math.floor(i / 2) * 76, w: 168, h: 70 }; },
        update() {
          this.t++;
          for (let i = 0; i < SLOTS_N; i++) {
            const r = this.rect(i), d = Save.load(i);
            const er = { x: r.x + r.w - 32, y: r.y + 2, w: 30, h: 24 };
            if (d && Input.takeTap(er)) { this.confirm = i; Audio.sfx('cursor'); continue; }
            if (Input.takeTap(r)) {
              Audio.sfx('ok');
              if (this.confirm === i) { this.confirm = -1; continue; }
              Game.slot = i;
              if (d) { Game.p = d; startWorld(); }
              else Engine.replace(Creator.create());
              return;
            }
          }
          if (this.confirm >= 0) {
            if (Input.takeTap({ x: W / 2 - 110, y: H - 30, w: 100, h: 22 })) { Save.erase(this.confirm); this.confirm = -1; Audio.sfx('back'); }
            if (Input.takeTap({ x: W / 2 + 10, y: H - 30, w: 100, h: 22 })) { this.confirm = -1; }
          }
          if (Input.takeTap({ x: W / 2 - 60, y: H - 26, w: 120, h: 20 }) && this.confirm < 0) {
            const code = window.prompt('Cole aqui o código da aventura:');
            const d = Save.importCode(code);
            let slot = -1; for (let i = 0; i < SLOTS_N; i++) if (!Save.load(i)) { slot = i; break; }
            if (d && slot >= 0) { Save.write(slot, d); Audio.sfx('levelup'); } else if (code) { Audio.sfx('miss'); alertMsg = d ? 'Sem espaço livre. Apague uma aventura.' : 'Código inválido.'; }
          }
          if (Input.pressed('b')) Engine.replace(Title.create());
        },
        render(ctx) {
          drawSky(ctx, this.t);
          ctx.fillStyle = 'rgba(20,16,24,0.25)'; ctx.fillRect(0, 0, W, H);
          Font.drawCentered(ctx, 'Escolha sua aventura', W / 2, 12, '#fff', '#241a30', 1);
          for (let i = 0; i < SLOTS_N; i++) {
            const r = this.rect(i), d = Save.load(i);
            Gfx.panel(ctx, r.x, r.y, r.w, r.h, d ? '#5ac85a' : '#b0a8c0', this.confirm === i ? '#ffe0e0' : '#fffaf0');
            if (d) {
              ctx.drawImage(Hero.mapSprite(d.look, d.equip, 'down', 0), r.x + 8, r.y + 10, 32, 48);
              Font.draw(ctx, d.name, r.x + 48, r.y + 10, UI.TEXT, UI.TEXT_SH);
              Font.draw(ctx, `Nível ${d.level}`, r.x + 48, r.y + 24, '#6a6080');
              const pedras = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'].filter(f => d.flags[f]).length;
              Font.draw(ctx, `Pedras: ${pedras}/8`, r.x + 48, r.y + 37, '#c8902a');
              const reg = SCREENS[d.screen] && REGIONS[SCREENS[d.screen].region];
              Font.draw(ctx, reg ? reg.name : '', r.x + 48, r.y + 50, '#8a8098');
              Gfx.button(ctx, { x: r.x + r.w - 26, y: r.y + 4, w: 22, h: 16, h1: 355 }); Font.drawCentered(ctx, 'X', r.x + r.w - 15, r.y + 6, '#fff');
            } else {
              Font.drawCentered(ctx, '+ Nova aventura', r.x + r.w / 2, r.y + 30, '#6a6080');
            }
          }
          if (this.confirm < 0) { Gfx.button(ctx, { x: W / 2 - 60, y: H - 26, w: 120, h: 20, h1: 300, s1: 40 }); Font.drawCentered(ctx, 'Colar código', W / 2, H - 22, '#fff', 'rgba(20,16,24,0.6)'); if (alertMsg) Font.drawCentered(ctx, alertMsg, W / 2, H - 40, '#ffe0e0', '#241a30'); }
          if (this.confirm >= 0) {
            Gfx.panel(ctx, 30, H - 58, W - 60, 52, '#e85a5a');
            Font.drawCentered(ctx, 'Apagar essa aventura para sempre?', W / 2, H - 50, UI.TEXT);
            Gfx.button(ctx, { x: W / 2 - 110, y: H - 30, w: 100, h: 20, h1: 355 }); Font.drawCentered(ctx, 'Apagar', W / 2 - 60, H - 26, '#fff');
            Gfx.button(ctx, { x: W / 2 + 10, y: H - 30, w: 100, h: 20, h1: 215 }); Font.drawCentered(ctx, 'Não', W / 2 + 60, H - 26, '#fff');
          }
        },
      };
    },
  };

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
      const RX = 150, RY = 12, RH = 27;
      let spoke = false;
      return {
        t: 0, dir: 0, touchRole() { return 'tap'; },
        enter() { Audio.play('espelho'); },
        update() {
          this.t++;
          if (!spoke && this.t > 20) { spoke = true; if (Game.settings.voice) Voice.say('Olá! Quem é você, pequeno herói? Mostre-se para mim!', 0.8); }
          rows.forEach((r, i) => {
            const y = RY + i * RH;
            if (r.kind === 'toggle') {
              ['menina', 'menino'].forEach((g, k) => { if (Input.takeTap({ x: RX + 50 + k * 88, y, w: 84, h: 22 })) { if (gender !== g) { gender = g; look.hair = g === 'menina' ? 'longo' : 'espetado'; } Audio.sfx('ok'); } });
            } else if (r.kind === 'swatch') {
              for (let k = 0; k < r.n; k++) if (Input.takeTap({ x: RX + 50 + k * 22, y, w: 20, h: 22 })) { look[r.id] = k; Audio.sfx('cursor'); }
            } else if (r.kind === 'cycle') {
              const L = Hero.HAIRSTYLES; const idx = L.indexOf(look.hair);
              if (Input.takeTap({ x: RX + 50, y, w: 24, h: 22 })) { look.hair = L[(idx + L.length - 1) % L.length]; Audio.sfx('cursor'); }
              if (Input.takeTap({ x: RX + 202, y, w: 24, h: 22 })) { look.hair = L[(idx + 1) % L.length]; Audio.sfx('cursor'); }
            }
          });
          // girar a prévia
          if (Input.takeTap({ x: 20, y: 20, w: 116, h: 160 })) { this.dir = (this.dir + 1) % 4; Audio.sfx('cursor'); }
          if (Input.takeTap({ x: W - 90, y: H - 32, w: 84, h: 26 }) || Input.pressed('a')) {
            Audio.sfx('ok'); Voice.stop();
            Engine.replace(NameEntry.create(look, gender));
          }
        },
        render(ctx) {
          // sótão
          ctx.fillStyle = '#3a2a3a'; ctx.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 24) { ctx.fillStyle = '#4a3448'; ctx.fillRect(x, 0, 22, H); ctx.fillStyle = '#3e2c40'; ctx.fillRect(x + 22, 0, 2, H); }
          ctx.fillStyle = '#2a1e2c'; ctx.fillRect(0, H - 30, W, 30);
          // chuva na janelinha
          ctx.fillStyle = '#1a2440'; ctx.fillRect(W - 60, 0, 0, 0);
          // espelho
          const mx = 78, my = 100;
          ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.ellipse(mx, my, 62, 84, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#c8902a'; ctx.beginPath(); ctx.ellipse(mx, my, 59, 81, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(mx - 1, my - 1, 56, 78, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8a5a1a'; ctx.beginPath(); ctx.ellipse(mx, my, 52, 74, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#9ac8e8'; ctx.beginPath(); ctx.ellipse(mx, my, 50, 72, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#c0e4f8'; ctx.beginPath(); ctx.ellipse(mx, my + 20, 50, 40, 0, 0, Math.PI * 2); ctx.fill();
          // reflexos
          ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my, 50, 72, 0, 0, Math.PI * 2); ctx.clip();
          const sh = (this.t * 1.5) % 220 - 60; ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.moveTo(mx - 60 + sh, my - 80); ctx.lineTo(mx - 48 + sh, my - 80); ctx.lineTo(mx - 108 + sh, my + 80); ctx.lineTo(mx - 120 + sh, my + 80); ctx.fill();
          const dirs = ['down', 'side', 'up', 'side'];
          let spr = Hero.mapSprite(look, {}, dirs[this.dir], Math.floor(this.t / 12) % 4 === 1 && false ? 1 : 0);
          if (this.dir === 3) spr = Gfx.flipCanvas(spr);
          ctx.fillStyle = 'rgba(30,20,60,0.25)'; ctx.fillRect(mx - 18, my + 46, 36, 6);
          ctx.drawImage(spr, mx - 24, my - 24, 48, 72);
          ctx.restore();
          // gema e brilhos da moldura
          ctx.fillStyle = '#e86a8a'; ctx.fillRect(mx - 3, my - 86, 6, 6); ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 2, my - 85, 2, 2);
          Font.drawCentered(ctx, 'toque para girar', mx, my + 86, '#c8b0c8');
          // opções
          rows.forEach((r, i) => {
            const y = RY + i * RH;
            Font.draw(ctx, r.label, RX, y + 6, '#fff6c0', '#241a30');
            if (r.kind === 'toggle') ['menina', 'menino'].forEach((g, k) => { Gfx.button(ctx, { x: RX + 50 + k * 88, y, w: 84, h: 22, h1: g === 'menina' ? 330 : 210 }, gender === g); Font.drawCentered(ctx, g === 'menina' ? 'Menina' : 'Menino', RX + 92 + k * 88, y + 6 + (gender === g ? 2 : 0), '#fff', 'rgba(20,16,24,0.6)'); });
            else if (r.kind === 'swatch') for (let k = 0; k < r.n; k++) {
              const x = RX + 50 + k * 22, on = look[r.id] === k;
              ctx.fillStyle = on ? '#ffffff' : '#141018'; ctx.fillRect(x, y + (on ? 0 : 2), 20, on ? 22 : 18);
              ctx.fillStyle = r.color(k); ctx.fillRect(x + 2, y + (on ? 2 : 4), 16, on ? 18 : 14);
              ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 2, y + (on ? 2 : 4), 16, 3);
            }
            else if (r.kind === 'cycle') {
              Gfx.button(ctx, { x: RX + 50, y, w: 24, h: 22, h1: 260 }); Font.drawCentered(ctx, '◀', RX + 62, y + 6, '#fff');
              Gfx.panel(ctx, RX + 78, y, 120, 22, '#b0a8c0'); Font.drawCentered(ctx, Hero.HAIR_NAMES[look.hair], RX + 138, y + 6, UI.TEXT);
              Gfx.button(ctx, { x: RX + 202, y, w: 24, h: 22, h1: 260 }); Font.drawCentered(ctx, '▶', RX + 214, y + 6, '#fff');
            }
          });
          Gfx.button(ctx, { x: W - 90, y: H - 32, w: 84, h: 24, h1: 130 }); Font.drawCentered(ctx, 'Pronto!', W - 48, H - 25, '#fff', 'rgba(20,16,24,0.6)');
          Font.draw(ctx, 'Espelho: "Quem é você?"', 150, H - 25, '#e8d8f0', '#241a30');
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
        t: 0, lower: false, touchRole() { return 'tap'; },
        update() {
          this.t++;
          KEYS.forEach((row, j) => row.split('').forEach((ch, i) => {
            if (Input.takeTap({ x: kx0 + i * (kw + 3), y: ky0 + j * (kh + 4), w: kw, h: kh }) && name.length < 10) {
              name += name.length === 0 ? ch : ch.toLowerCase(); Audio.sfx('cursor'); if (Game.settings.voice) Voice.say(ch.toLowerCase());
            }
          }));
          const by = ky0 + 3 * (kh + 4) + 4;
          if (Input.takeTap({ x: kx0, y: by, w: 100, h: 26 }) && name.length) { name = name.slice(0, -1); Audio.sfx('back'); }
          if (Input.takeTap({ x: kx0 + 106, y: by, w: 110, h: 26 })) { const L = NAMES[gender]; name = L[(Math.random() * L.length) | 0]; Audio.sfx('ok'); }
          if ((Input.takeTap({ x: kx0 + 222, y: by, w: 125, h: 26 }) || Input.pressed('a')) && name.length) {
            Audio.sfx('ok'); if (Game.settings.voice) Voice.say(name + '! Que nome lindo!');
            Game.p = Game.newPlayer(look, gender, name); Game.save();
            startWorld(true);
          }
        },
        render(ctx) {
          ctx.fillStyle = '#3a2a3a'; ctx.fillRect(0, 0, W, H);
          for (let x = 0; x < W; x += 24) { ctx.fillStyle = '#4a3448'; ctx.fillRect(x, 0, 22, H); }
          ctx.drawImage(Hero.mapSprite(look, {}, 'down', 0), 20, 14, 32, 48);
          Font.draw(ctx, 'Como você se chama?', 64, 14, '#fff6c0', '#241a30');
          Gfx.panel(ctx, 64, 30, 230, 28, '#f0c040');
          Font.draw(ctx, name + (Math.floor(this.t / 20) % 2 ? '_' : ''), 74, 36, UI.TEXT, UI.TEXT_SH, 1);
          KEYS.forEach((row, j) => row.split('').forEach((ch, i) => {
            const r = { x: kx0 + i * (kw + 3), y: ky0 + j * (kh + 4), w: kw, h: kh, h1: 220, s1: 40, l1: 55 };
            Gfx.button(ctx, r); Font.drawCentered(ctx, ch, r.x + kw / 2, r.y + 8, '#fff', 'rgba(20,16,24,0.6)');
          }));
          const by = ky0 + 3 * (kh + 4) + 4;
          Gfx.button(ctx, { x: kx0, y: by, w: 100, h: 26, h1: 355 }); Font.drawCentered(ctx, 'Apagar', kx0 + 50, by + 8, '#fff');
          Gfx.button(ctx, { x: kx0 + 106, y: by, w: 110, h: 26, h1: 280 }); Font.drawCentered(ctx, 'Sortear nome', kx0 + 161, by + 8, '#fff');
          Gfx.button(ctx, { x: kx0 + 222, y: by, w: 125, h: 26, h1: 130, disabled: !name.length }); Font.drawCentered(ctx, 'Pronto!', kx0 + 284, by + 8, '#fff');
        },
      };
    },
  };

  function startWorld(isNew) {
    Audio.musicOn = Game.settings.music; Audio.sfxOn = Game.settings.sfx; Voice.enabled = Game.settings.voice;
    // garante campos novos em saves antigos
    const P = Game.p; P.flags = P.flags || {}; P.album = P.album || {}; P.losses = P.losses || {};
    Engine.replace(World);
    World.lastName = null;
    World.load(P.screen, P.x, P.y, P.dir);
  }

  // ---------- Boot ----------
  Voice.init();
  Engine.touchRole = p => { const top = Engine.top(); return top && top.touchRole ? top.touchRole(p) : 'tap'; };
  Engine.drawTouchControls = null;
  window.Title = Title; window.SaveSelect = SaveSelect; window.Creator = Creator; window.NameEntry = NameEntry;
  Engine.start();
  Engine.push(Title.create());
})();
