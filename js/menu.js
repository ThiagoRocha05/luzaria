// Menu de pausa (herói, equipamento, mochila, golpes, álbum, opções), loja e oficina.
(function () {
  const W = Engine.W, H = Engine.H;
  const T = () => UI.TEXT, TS2 = () => UI.TEXT_SH;
  const TABS = [
    { id: 'heroi', label: 'Herói', icon: 'coracao' }, { id: 'mapa', label: 'Mapa', icon: 'album' }, { id: 'equipar', label: 'Equipar', icon: 'espada' },
    { id: 'mochila', label: 'Mochila', icon: 'mochila' }, { id: 'golpes', label: 'Golpes', icon: 'golpes' },
    { id: 'album', label: 'Álbum', icon: 'album' }, { id: 'opcoes', label: 'Opções', icon: 'engrenagem' },
  ];
  const SLOTS = ['arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo'];
  const ABIL = { pular: 'Pular', cortar: 'Cortar', empurrar: 'Empurrar', refletir: 'Refletir', fogo: 'Fogo do Pipoca' };

  function arrow(ctx, x, y, a, b) {
    const sa = Data.equipScore(a), sb = Data.equipScore(b);
    if (sa > sb + 0.5) Font.draw(ctx, '▲', x, y, '#3ab03a', '#ffffff');
    else if (sa < sb - 0.5) Font.draw(ctx, '▼', x, y, '#e85a5a', '#ffffff');
    else Font.draw(ctx, '=', x, y, '#8a8098');
  }
  function stars(ctx, n, x, y) { for (let i = 0; i < n; i++) Font.draw(ctx, '★', x + i * 7, y, Data.RARITY[n].color, '#241a30'); }

  function create() {
    const m = {
      overlay: true, tab: 0, slot: 0, page: 0, t: 0, sel: -1,
      touchRole() { return 'tap'; },
      update() {
        this.t++;
        if (Input.pressed('b') || Input.pressed('menu') || Input.takeTap({ x: W - 30, y: 2, w: 28, h: 20 })) { Audio.sfx('back'); Engine.pop(); return; }
        TABS.forEach((tb, i) => { if (Input.takeTap({ x: 4, y: 24 + i * 27, w: 74, h: 25 })) { this.tab = i; this.page = 0; this.sel = -1; Audio.sfx('cursor'); } });
        if (Input.pressed('up')) { this.tab = (this.tab + TABS.length - 1) % TABS.length; this.page = 0; Audio.sfx('cursor'); }
        if (Input.pressed('down')) { this.tab = (this.tab + 1) % TABS.length; this.page = 0; Audio.sfx('cursor'); }
        const id = TABS[this.tab].id;
        if (this['u_' + id]) this['u_' + id]();
      },
      render(ctx) {
        ctx.fillStyle = 'rgba(20,16,24,0.6)'; ctx.fillRect(0, 0, W, H);
        Gfx.panel(ctx, 0, 0, W, H, '#7a6ac8', '#f4f0fa');
        Font.draw(ctx, 'Menu', 10, 8, T(), TS2());
        Font.draw(ctx, formatTime(Game.p.playTime), 60, 8, '#8a8098');
        Gfx.button(ctx, { x: W - 30, y: 4, w: 24, h: 16, h1: 355 }); Font.drawCentered(ctx, 'X', W - 18, 6, '#fff');
        TABS.forEach((tb, i) => {
          Gfx.button(ctx, { x: 4, y: 24 + i * 27, w: 74, h: 24, h1: i === this.tab ? 48 : 255, s1: i === this.tab ? 85 : 25, l1: i === this.tab ? 58 : 55 }, i === this.tab);
          ctx.drawImage(UI.icon(tb.icon), 9, 29 + i * 27 + (i === this.tab ? 2 : 0));
          Font.draw(ctx, tb.label, 26, 30 + i * 27 + (i === this.tab ? 2 : 0), '#fff', 'rgba(20,16,24,0.6)');
        });
        const id = TABS[this.tab].id;
        this['r_' + id](ctx, 86, 24, W - 92, H - 30);
      },
      // ---- Herói ----
      r_heroi(ctx, x, y, w, h) {
        const P = Game.p, st = Game.stats();
        const spr = Game.heroSprite('down', Math.floor(this.t / 20) % 2 ? 0 : 0);
        ctx.fillStyle = '#e4ddf0'; ctx.fillRect(x, y, 90, h);
        ctx.drawImage(spr, x + 21, y + 14, 48, 72);
        Font.drawCentered(ctx, P.name, x + 45, y + 92, T(), TS2());
        Font.drawCentered(ctx, `Nível ${P.level}`, x + 45, y + 106, '#6a6080');
        const need = Data.xpToNext(P.level); const k = P.xp / need;
        ctx.fillStyle = '#241a30'; ctx.fillRect(x + 10, y + 120, 70, 6); ctx.fillStyle = '#5ac8ff'; ctx.fillRect(x + 11, y + 121, Math.round(68 * k), 4);
        Font.drawCentered(ctx, `faltam ${need - P.xp} XP`, x + 45, y + 128, '#8a8098');
        if (st.aura) Font.drawCentered(ctx, '★ Aura de Ouro ★', x + 45, y + 146, '#c8902a');
        const sx = x + 100; let yy = y + 6;
        const row = (ic, label, val) => { ctx.drawImage(UI.icon(ic), sx, yy); Font.draw(ctx, label, sx + 18, yy + 2, T(), TS2()); Font.draw(ctx, '' + val, sx + 110, yy + 2, T(), TS2()); yy += 17; };
        row('coracao', 'Vida', `${P.hp}/${st.maxhp}`); row('lutar', 'Força', st.atk); row('defender', 'Defesa', st.def); row('fugir', 'Agilidade', st.agi);
        row('cristal', 'Cristais', P.crystals); row('moeda', 'Moedas', P.coins);
        yy += 2; Font.draw(ctx, 'Habilidades:', sx, yy, T(), TS2()); yy += 12;
        const ab = Object.keys(P.abilities).map(a => ABIL[a] || a);
        Font.draw(ctx, ab.length ? ab.join(', ') : 'nenhuma ainda', sx, yy, '#6a6080');
        yy += 14; const pedras = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'].filter(f => P.flags[f]).length;
        Font.draw(ctx, `Pedras do Sol: ${pedras}/8`, sx, yy, '#c8902a');
        const reg = World.scr && REGIONS[World.scr.region];
        const obj = reg && reg.objective ? reg.objective(P) : null;
        if (obj) { yy += 18; Font.draw(ctx, 'Objetivo:', sx, yy, T(), TS2()); Font.wrap(obj, w - 104).slice(0, 2).forEach((l, i) => Font.draw(ctx, l, sx, yy + 13 + i * 12, '#3a7a3a')); }
      },
      // ---- Mapa do continente ----
      r_mapa(ctx, x, y, w, h) {
        const P = Game.p; const vis = P.visited || {};
        const NODES = [['vale', 'Vale', 0.08, 0.72, '#78c24a'], ['floresta', 'Floresta', 0.2, 0.42, '#2e6040'], ['pantano', 'Pântano', 0.33, 0.7, '#5a7a44'], ['costa', 'Costa', 0.48, 0.82, '#4ac0e8'], ['deserto', 'Deserto', 0.6, 0.55, '#f0c47a'], ['vulcao', 'Vulcão', 0.72, 0.3, '#e84a1a'], ['picos', 'Picos', 0.84, 0.55, '#d8e6f8'], ['grutas', 'Grutas', 0.9, 0.82, '#8ae8ff'], ['ceu', 'Castelo', 0.8, 0.1, '#ffd84a']];
        ctx.fillStyle = '#4a9ae0'; ctx.fillRect(x, y, w, h);
        for (let i = 0; i < 40; i++) { ctx.fillStyle = '#6ab0f0'; ctx.fillRect(x + ((i * 53) % w), y + ((i * 37) % h), 6, 1); }
        // continente
        ctx.fillStyle = '#c8b078'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.58, w * 0.49, h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9ac860'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.56, w * 0.46, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([2, 2]); ctx.beginPath();
        NODES.forEach(([, , nx, ny], i) => { const px = x + nx * w, py = y + ny * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.setLineDash([]);
        const cur = World.scr && World.scr.region;
        NODES.forEach(([id, name, nx, ny, col], i) => {
          const px = Math.round(x + nx * w), py = Math.round(y + ny * h), on = vis[id];
          ctx.fillStyle = '#241a30'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = on ? col : '#6a6080'; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
          if (P.flags['pedra' + (i + 1)]) { ctx.drawImage(UI.icon('sol'), px - 7, py - 7); }
          Font.drawCentered(ctx, on ? name : '???', px, py + 10, '#fff', '#241a30');
          if (cur === id && Math.floor(this.t / 15) % 2) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
        });
        Font.draw(ctx, 'Luzaria', x + 4, y + 3, '#fff', '#241a30');
      },
      // ---- Equipar ----
      u_equipar() {
        const P = Game.p;
        SLOTS.forEach((s, i) => { if (Input.takeTap({ x: 86, y: 26 + i * 27, w: 110, h: 25 })) { this.slot = i; this.page = 0; Audio.sfx('cursor'); } });
        const list = this.slotList();
        const per = 5;
        if (Input.takeTap({ x: W - 30, y: 26, w: 24, h: 18 }) && this.page > 0) this.page--;
        if (Input.takeTap({ x: W - 30, y: H - 26, w: 24, h: 18 }) && (this.page + 1) * per < list.length) this.page++;
        list.slice(this.page * per, this.page * per + per).forEach((it, i) => {
          if (Input.takeTap({ x: 202, y: 26 + i * 34, w: W - 236, h: 32 })) {
            const cur = P.equip[SLOTS[this.slot]];
            if (cur === it) { if (!it.unique || true) { P.equip[SLOTS[this.slot]] = null; Audio.sfx('back'); } }
            else { WorldAPI.equip(it); }
          }
        });
        // vender (troca por moedas) com segurar? simples: botão vender no item selecionado — omitido para crianças
      },
      slotList() {
        const P = Game.p, s = SLOTS[this.slot];
        return P.inv.filter(it => it.slot === s).sort((a, b) => Data.equipScore(b) - Data.equipScore(a));
      },
      r_equipar(ctx, x, y, w, h) {
        const P = Game.p;
        SLOTS.forEach((s, i) => {
          const it = P.equip[s], sel = i === this.slot;
          Gfx.panel(ctx, x, y + 2 + i * 27, 110, 25, sel ? '#f0c040' : '#b0a8c0', sel ? '#fff6d8' : '#ffffff');
          ctx.drawImage(it ? UI.itemIcon(it) : UI.icon(s === 'arma' ? 'espada' : s), x + 5, y + 7 + i * 27);
          Font.draw(ctx, Hero.SLOT_NAMES[s], x + 22, y + 5 + i * 27, '#8a8098');
          Font.draw(ctx, it ? short(it.name, 14) : (s === 'arma' ? 'Madeira' : '---'), x + 22, y + 14 + i * 27, T());
        });
        const list = this.slotList(), per = 5, cur = P.equip[SLOTS[this.slot]];
        const lx = x + 116;
        if (!list.length) Font.draw(ctx, 'Nada para esse lugar ainda.', lx, y + 10, '#8a8098');
        list.slice(this.page * per, this.page * per + per).forEach((it, i) => {
          const yy = y + 2 + i * 34, on = cur === it;
          Gfx.panel(ctx, lx, yy, w - 150, 32, on ? '#5ac85a' : Data.RARITY[it.rarity].color, on ? '#e8ffe0' : '#ffffff');
          ctx.drawImage(UI.itemIcon(it), lx + 6, yy + 9);
          Font.draw(ctx, short(it.name, 19), lx + 24, yy + 4, T());
          stars(ctx, it.rarity, lx + 24, yy + 17);
          const sts = [it.atk ? `F${it.atk}` : '', it.def ? `D${it.def}` : '', it.agi ? `A${it.agi}` : ''].filter(Boolean).join(' ');
          Font.draw(ctx, sts, lx + 64, yy + 17, '#6a6080');
          const rx = lx + w - 150;
          if (on) Font.draw(ctx, '✓', rx - 12, yy + 17, '#3ab03a'); else arrow(ctx, rx - 12, yy + 17, it, cur);
          if (it.perk) Font.draw(ctx, '+', lx + 24 + it.rarity * 7 + 1, yy + 17, '#d07aff');
        });
        if (this.page > 0) { Gfx.button(ctx, { x: W - 30, y: 26, w: 24, h: 18, h1: 255 }); Font.drawCentered(ctx, '▲', W - 18, 30, '#fff'); }
        if ((this.page + 1) * per < list.length) { Gfx.button(ctx, { x: W - 30, y: H - 26, w: 24, h: 18, h1: 255 }); Font.drawCentered(ctx, '▼', W - 18, H - 22, '#fff'); }
        // prévia
        const spr = Game.heroSprite('down', 0); ctx.drawImage(spr, W - 38, H - 70, 32, 48);
        const sel = list[this.page * per] && null;
      },
      // ---- Mochila ----
      u_mochila() {
        const P = Game.p; const ids = Object.keys(P.bag);
        ids.forEach((id, i) => {
          if (Input.takeTap({ x: 86 + (i % 2) * 146, y: 26 + Math.floor(i / 2) * 34, w: 142, h: 32 })) {
            const it = Data.ITEMS[id]; if (!it || it.kind !== 'use') return;
            if (it.heal && P.hp < Game.stats().maxhp) { P.hp = Math.min(Game.stats().maxhp, P.hp + it.heal); P.bag[id]--; if (P.bag[id] <= 0) delete P.bag[id]; Audio.sfx('heal'); UI.toast(`+${it.heal} vida`, UI.icon('coracao')); }
            else Audio.sfx('miss');
          }
        });
      },
      r_mochila(ctx, x, y, w, h) {
        const P = Game.p; const ids = Object.keys(P.bag);
        if (!ids.length) Font.draw(ctx, 'A mochila está vazia.', x + 4, y + 8, '#8a8098');
        ids.forEach((id, i) => {
          const it = Data.ITEMS[id]; const bx = x + (i % 2) * 146, by = y + 2 + Math.floor(i / 2) * 34;
          Gfx.panel(ctx, bx, by, 142, 32, '#f0c040', '#fffaf0');
          ctx.drawImage(UI.icon(it.icon), bx + 6, by + 9);
          Font.draw(ctx, `${it.name} x${P.bag[id]}`, bx + 24, by + 5, T());
          Font.draw(ctx, short(it.desc, 22), bx + 24, by + 17, '#8a8098');
        });
        const ky = y + h - 40; let kx = x;
        Font.draw(ctx, 'Chaves:', kx, ky, T(), TS2());
        Font.draw(ctx, `pequenas ${P.keys.chave || 0}   grande ${P.keys.chave_grande || 0}`, kx, ky + 13, '#6a6080');
        Font.draw(ctx, 'Toque numa comida para comer.', x, y + h - 12, '#8a8098');
      },
      // ---- Golpes ----
      u_golpes() {
        const P = Game.p;
        P.skills.forEach((id, i) => {
          if (Input.takeTap({ x: 86 + (i % 2) * 146, y: 40 + Math.floor(i / 2) * 34, w: 142, h: 32 })) {
            const k = P.skillSlots.indexOf(id);
            if (k >= 0) { P.skillSlots.splice(k, 1); Audio.sfx('back'); }
            else if (P.skillSlots.length < 4) { P.skillSlots.push(id); Audio.sfx('ok'); }
            else Audio.sfx('miss');
          }
        });
      },
      r_golpes(ctx, x, y, w, h) {
        const P = Game.p;
        Font.draw(ctx, 'Escolha até 4 golpes para levar:', x + 2, y + 2, T(), TS2());
        if (!P.skills.length) Font.draw(ctx, 'Suba de nível para aprender golpes!', x + 2, y + 24, '#8a8098');
        P.skills.forEach((id, i) => {
          const s = Data.SKILLS[id], on = P.skillSlots.includes(id);
          const bx = x + (i % 2) * 146, by = y + 16 + Math.floor(i / 2) * 34;
          Gfx.panel(ctx, bx, by, 142, 32, on ? '#5ac85a' : '#b0a8c0', on ? '#e8ffe0' : '#ffffff');
          ctx.drawImage(UI.icon(s.elem || (s.heal ? 'coracao' : 'golpes')), bx + 6, by + 9);
          Font.draw(ctx, s.name + (on ? ' ✓' : ''), bx + 24, by + 5, T());
          Font.draw(ctx, short(s.desc, 22), bx + 24, by + 17, '#8a8098');
        });
      },
      // ---- Álbum ----
      r_album(ctx, x, y, w, h) {
        const P = Game.p; const ids = Object.keys(Data.ENEMIES).filter(id => id !== 'cogumelinho');
        const got = ids.filter(i => P.album[i]).length;
        Font.draw(ctx, `Bichinhos libertados: ${got}/${ids.length}`, x + 2, y + 2, T(), TS2());
        ids.forEach((id, i) => {
          const bx = x + (i % 7) * 40, by = y + 16 + Math.floor(i / 7) * 42;
          ctx.fillStyle = P.album[id] ? '#ffffff' : '#d8d0e4'; ctx.fillRect(bx, by, 37, 39);
          if (window.Creatures && Creatures.defs[id]) {
            let c = Creatures.map(id, 0);
            if (!P.album[id]) c = Gfx.silhouette(c, '#8a8098');
            ctx.drawImage(c, Math.round(bx + 18 - c.width / 2), by + 22 - c.height);
          }
          Font.drawCentered(ctx, P.album[id] ? 'x' + P.album[id] : '?', bx + 18, by + 26, '#6a6080');
        });
      },
      // ---- Opções ----
      u_opcoes() {
        const s = Audio.normSettings(Game.settings);
        const r = this.optRects();
        let changed = false;
        r.vols.forEach((v, i) => {
          const d = Input.takeTap(v.minus) ? -1 : Input.takeTap(v.plus) ? 1 : 0;
          if (!d) return;
          const old = s[v.key], nv = Math.max(0, Math.min(10, old + d));
          changed = true;
          if (nv === old) { Audio.sfx('bump'); return; }
          s[v.key] = nv; Audio.setVolume(v.ch, nv);
          if (v.ch === 'music') {
            const was = Audio.musicOn; s.music = nv > 0; Audio.musicOn = s.music;
            if (!s.music) Audio.stopMusic(); else if (!was) { Audio.stopMusic(); Audio.play(World.scr && World.scr.music); }
          } else if (v.ch === 'sfx') { s.sfx = nv > 0; Audio.sfxOn = s.sfx; Audio.sfx('ok'); }
          else { Audio.sfx('cursor'); if (nv > 0) Voice.say('Volume ' + nv, null, 'fala'); }
        });
        const b = r.btns;
        if (Input.takeTap(b[0])) {
          const order = ['off', 'falas', 'tudo'];
          const m = order[(order.indexOf(Voice.mode) + 1) % 3];
          Voice.mode = m; changed = true; Audio.sfx('cursor');
          if (m !== 'off') Voice.say(m === 'tudo' ? 'Narração: tudo' : 'Narração: só falas', null, 'fala');
        }
        if (Input.takeTap(b[1])) { const order = ['facil', 'normal', 'desafio']; s.diff = order[(order.indexOf(s.diff) + 1) % 3]; changed = true; Audio.sfx('cursor'); }
        if (Input.takeTap(b[2])) { Game.save(); UI.toast('Jogo salvo!', UI.icon('salvar')); }
        if (Input.takeTap(b[3])) { Game.save(); Engine.replace(Title.create()); }
        if (Input.takeTap(b[4])) { Game.save(); Save.copy(Save.exportCode(Game.p)).then(ok => UI.toast(ok ? 'Código copiado!' : 'Código pronto para copiar', UI.icon('salvar'))); }
        if (changed) Save.writeSettings(s);
      },
      optRects() {
        if (this._opt) return this._opt;
        const vols = [['music', 'volMusic', 'Música', 'estrela'], ['sfx', 'volSfx', 'Efeitos', 'estrela'], ['voice', 'volVoice', 'Voz', 'voz']].map(([ch, key, label, icon], i) => {
          const y = 26 + i * 27;
          return { ch, key, label, icon, y, minus: { x: 156, y, w: 34, h: 24, h1: 355 }, plus: { x: 300, y, w: 34, h: 24, h1: 130 } };
        });
        const btns = [0, 1, 2, 3, 4].map(i => ({ x: 92 + (i % 2) * 146, y: 110 + Math.floor(i / 2) * 32, w: 140, h: 26, h1: [280, 40, 215, 355, 300][i] }));
        return (this._opt = { vols, btns });
      },
      r_opcoes(ctx) {
        const s = Audio.normSettings(Game.settings); const r = this.optRects();
        r.vols.forEach(v => {
          const val = s[v.key];
          ctx.drawImage(UI.icon(v.icon), 92, v.y + 5);
          Font.draw(ctx, v.label, 110, v.y + 7, T(), TS2());
          Gfx.button(ctx, v.minus); Gfx.button(ctx, v.plus);
          const mx = v.minus.x + 17, px = v.plus.x + 17, cy = v.y + 11;
          ctx.fillStyle = 'rgba(20,16,24,0.6)'; ctx.fillRect(mx - 6, cy - 1, 13, 4); ctx.fillRect(px - 6, cy - 1, 13, 4); ctx.fillRect(px - 1, cy - 6, 4, 13);
          ctx.fillStyle = '#fff'; ctx.fillRect(mx - 7, cy - 2, 13, 4); ctx.fillRect(px - 7, cy - 2, 13, 4); ctx.fillRect(px - 2, cy - 7, 4, 13);
          for (let k = 0; k < 10; k++) {
            const x = 195 + k * 10, hh = 8 + k;
            ctx.fillStyle = '#241a30'; ctx.fillRect(x, v.y + 21 - hh, 8, hh + 1);
            ctx.fillStyle = k < val ? (v.ch === 'music' ? '#5ac8ff' : v.ch === 'sfx' ? '#ffb040' : '#5ac85a') : '#d8d0e4';
            ctx.fillRect(x + 1, v.y + 22 - hh, 6, hh - 1);
          }
          Font.drawCentered(ctx, val ? '' + val : 'mudo', 356, v.y + 7, val ? T() : '#e85a5a');
        });
        const vm = { off: 'desligada', falas: 'só falas', tudo: 'tudo' }[Voice.mode];
        const labels = [`Narração: ${vm}`, `Dificuldade: ${Data.DIFF[s.diff].name}`, 'Salvar agora', 'Voltar ao início', 'Copiar código'];
        const icons = ['voz', 'defender', 'salvar', 'fugir', 'album'];
        r.btns.forEach((b, i) => { Gfx.button(ctx, b); ctx.drawImage(UI.icon(icons[i]), b.x + 6, b.y + 6); Font.draw(ctx, labels[i], b.x + 24, b.y + 7, '#fff', 'rgba(20,16,24,0.6)'); });
        Font.draw(ctx, 'O jogo salva sozinho.', 240, 176, '#8a8098'); Font.draw(ctx, 'O código leva a aventura', 240, 188, '#8a8098'); Font.draw(ctx, 'para outro aparelho.', 240, 200, '#8a8098');
      },
    };
    return m;
  }
  function short(t, n) { return t.length > n ? t.slice(0, n - 1) + '.' : t; }
  function formatTime(s) { const m = Math.floor(s / 60), h = Math.floor(m / 60); return `${h}h${String(m % 60).padStart(2, '0')}`; }

  // ---------- Loja ----------
  function shop(items) {
    return new Promise(resolve => {
      const sc = {
        overlay: true, t: 0, touchRole() { return 'tap'; },
        update() {
          this.t++;
          if (Input.pressed('b') || Input.takeTap({ x: W - 70, y: H - 30, w: 62, h: 22 })) { Engine.pop(); resolve(); return; }
          items.forEach((id, i) => {
            if (Input.takeTap({ x: 20 + (i % 2) * 176, y: 40 + Math.floor(i / 2) * 38, w: 170, h: 34 })) {
              const it = Data.ITEMS[id]; const P = Game.p;
              if (P.coins >= it.price) { P.coins -= it.price; P.bag[id] = (P.bag[id] || 0) + 1; Audio.sfx('item'); UI.toast(`Comprou ${it.name}!`, UI.icon(it.icon)); }
              else { Audio.sfx('miss'); UI.toast('Moedas insuficientes.'); }
            }
          });
        },
        render(ctx) {
          ctx.fillStyle = 'rgba(20,16,24,0.5)'; ctx.fillRect(0, 0, W, H);
          Gfx.panel(ctx, 10, 10, W - 20, H - 20, '#f0c040', '#fffaf0');
          Font.draw(ctx, 'Lojinha', 22, 18, T(), TS2());
          ctx.drawImage(UI.icon('moeda'), W - 90, 16); Font.draw(ctx, '' + Game.p.coins, W - 72, 18, T());
          items.forEach((id, i) => {
            const it = Data.ITEMS[id]; const bx = 20 + (i % 2) * 176, by = 40 + Math.floor(i / 2) * 38;
            Gfx.button(ctx, { x: bx, y: by, w: 170, h: 34, h1: Game.p.coins >= it.price ? 130 : 0, s1: Game.p.coins >= it.price ? 45 : 0, l1: 50 });
            ctx.drawImage(UI.icon(it.icon), bx + 6, by + 10);
            Font.draw(ctx, it.name, bx + 24, by + 5, '#fff', 'rgba(20,16,24,0.6)');
            Font.draw(ctx, `${it.price} moedas  (tem ${Game.p.bag[id] || 0})`, bx + 24, by + 18, '#fff6c0', 'rgba(20,16,24,0.6)');
          });
          Gfx.button(ctx, { x: W - 70, y: H - 30, w: 62, h: 18, h1: 220, s1: 10 }); Font.drawCentered(ctx, 'Sair', W - 39, H - 27, '#fff');
          UI.drawToasts(ctx);
        },
      };
      Engine.push(sc);
    });
  }

  // ---------- Oficina da Vovó: melhora o material das peças equipadas ----------
  function forge() {
    return new Promise(resolve => {
      const maxTier = Game.p.flags.pedra4 ? 5 : Game.p.flags.pedra2 ? 4 : 3;
      const cost = it => { const t = Data.MAT_TIER[it.mat]; return { c: t * 2, m: t * 15 }; };
      const sc = {
        overlay: true, touchRole() { return 'tap'; },
        update() {
          if (Input.pressed('b') || Input.takeTap({ x: W - 70, y: H - 30, w: 62, h: 22 })) { Engine.pop(); resolve(); return; }
          SLOTS.forEach((s, i) => {
            const it = Game.p.equip[s]; if (!it) return;
            if (Input.takeTap({ x: 20 + (i % 2) * 176, y: 44 + Math.floor(i / 2) * 44, w: 170, h: 40 })) {
              const P = Game.p, t = Data.MAT_TIER[it.mat];
              if (t >= maxTier) { Audio.sfx('miss'); UI.toast('A Vovó ainda não sabe melhorar isso.'); return; }
              const k = cost(it);
              if (P.crystals < k.c || P.coins < k.m) { Audio.sfx('miss'); UI.toast('Faltam cristais ou moedas.'); return; }
              P.crystals -= k.c; P.coins -= k.m;
              const nm = Data.MAT_ORDER[t];
              const better = Data.makeEquip(it.slot, nm, { rarity: it.rarity, elem: it.elem, perk: it.perk, type: it.type, ability: it.ability, unique: it.unique });
              if (it.unique) better.name = it.name.replace(/de \w+$/, '') ;
              if (it.unique) better.name = it.name;
              Object.assign(it, better, { uid: it.uid });
              Audio.sfx('levelup'); UI.toast(`${it.name} ficou de ${Hero.MATERIALS[nm].name}!`, UI.itemIcon(it));
            }
          });
        },
        render(ctx) {
          ctx.fillStyle = 'rgba(20,16,24,0.5)'; ctx.fillRect(0, 0, W, H);
          Gfx.panel(ctx, 10, 10, W - 20, H - 20, '#c8902a', '#fffaf0');
          Font.draw(ctx, 'Oficina da Vovó: melhore suas peças', 22, 18, T(), TS2());
          ctx.drawImage(UI.icon('cristal'), 22, 28); Font.draw(ctx, '' + Game.p.crystals, 40, 30, T());
          ctx.drawImage(UI.icon('moeda'), 70, 28); Font.draw(ctx, '' + Game.p.coins, 88, 30, T());
          SLOTS.forEach((s, i) => {
            const it = Game.p.equip[s]; const bx = 20 + (i % 2) * 176, by = 44 + Math.floor(i / 2) * 44;
            if (!it) { Gfx.panel(ctx, bx, by, 170, 40, '#b0a8c0', '#eeeaf4'); Font.draw(ctx, Hero.SLOT_NAMES[s] + ': vazio', bx + 10, by + 14, '#8a8098'); return; }
            const t = Data.MAT_TIER[it.mat], k = cost(it), can = t < maxTier;
            Gfx.button(ctx, { x: bx, y: by, w: 170, h: 40, h1: can ? 45 : 0, s1: can ? 70 : 0, l1: 50 });
            ctx.drawImage(UI.itemIcon(it), bx + 6, by + 13);
            Font.draw(ctx, short(it.name, 20), bx + 24, by + 5, '#fff', 'rgba(20,16,24,0.6)');
            Font.draw(ctx, can ? `▶ ${Hero.MATERIALS[Data.MAT_ORDER[t]].name}: ${k.c} crist. ${k.m} moedas` : 'Máximo por enquanto', bx + 24, by + 22, '#fff6c0', 'rgba(20,16,24,0.6)');
          });
          Gfx.button(ctx, { x: W - 70, y: H - 30, w: 62, h: 18, h1: 220, s1: 10 }); Font.drawCentered(ctx, 'Sair', W - 39, H - 27, '#fff');
          UI.drawToasts(ctx);
        },
      };
      Engine.push(sc);
    });
  }

  window.Menu = { create, shop, forge };
})();
