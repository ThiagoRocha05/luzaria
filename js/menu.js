// Menu de pausa (herói, mapa, equipamento, mochila, golpes, álbum, medalhas, opções), loja e oficina.
(function () {
  const W = Engine.W, H = Engine.H;
  const T = () => UI.TEXT, TS2 = () => UI.TEXT_SH;
  const TABS = [
    { id: 'heroi', label: 'Herói', icon: 'coracao', hue: 350 }, { id: 'mapa', label: 'Mapa', icon: 'mapa', hue: 130 },
    { id: 'equipar', label: 'Equipar', icon: 'espada', hue: 25 }, { id: 'mochila', label: 'Mochila', icon: 'mochila', hue: 40 },
    { id: 'golpes', label: 'Golpes', icon: 'golpes', hue: 280 }, { id: 'album', label: 'Álbum', icon: 'album', hue: 195 },
    { id: 'medalhas', label: 'Medalhas', icon: 'medalha', hue: 48 }, { id: 'opcoes', label: 'Opções', icon: 'engrenagem', hue: 230 },
  ];
  const SLOTS = ['arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo'];
  const ABIL = { pular: 'Pular', cortar: 'Cortar', empurrar: 'Empurrar', refletir: 'Refletir', fogo: 'Fogo do Pipoca' };
  const PEDRAS = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'];
  // área de conteúdo
  const CX = 10, CY = 46, CW = 364, CH = 160;
  const TAB_Y = 4, TAB_H = 32, TAB_W = 32, CLOSE = { x: W - 40, y: 4, w: 36, h: 32 };

  function stars(ctx, n, x, y) { for (let i = 0; i < n; i++) Font.draw(ctx, '★', x + i * 7, y, Data.RARITY[n].color, '#241a30'); }
  function short(t, n) { return t.length > n ? t.slice(0, n - 1) + '.' : t; }
  function formatTime(s) { const m = Math.floor(s / 60), h = Math.floor(m / 60); return `${h}h${String(m % 60).padStart(2, '0')}`; }
  const silCache = {};
  function silhouetteOf(id, c) { return silCache[id] || (silCache[id] = Gfx.silhouette(c, '#8a8098')); }
  // números de comparação: valor e seta colorida
  function delta(ctx, x, y, d) {
    if (d > 0) return Font.draw(ctx, '▲' + d, x, y, '#2a9a2a', '#ffffff');
    if (d < 0) return Font.draw(ctx, '▼' + (-d), x, y, '#d83a3a', '#ffffff');
    return Font.draw(ctx, '=', x, y, '#8a8098');
  }

  function create() {
    UI.checkMedals();
    const m = {
      overlay: true, tab: 0, slot: 0, page: 0, t: 0, tabT: 0, selItem: null, medalSel: -1, apage: 0,
      tabX: null,
      touchRole() { return 'tap'; },
      tabRects() {
        // a aba escolhida se alarga e mostra o nome; as outras são só ícones
        const out = []; let x = 4;
        TABS.forEach((tb, i) => { const w = i === this.tab ? TAB_W + 8 + Font.width(tb.label) : TAB_W; out.push({ x, w }); x += w + 3; });
        return out;
      },
      setTab(i) { if (i === this.tab) return; this.tab = i; this.page = 0; this.selItem = null; this.albumSel = null; this.tabT = 0; Audio.sfx('cursor'); },
      update() {
        this.t++; this.tabT++;
        const tgt = this.tabRects();
        if (!this.tabX) this.tabX = tgt.map(r => ({ x: r.x, w: r.w }));
        this.tabX.forEach((r, i) => { r.x += (tgt[i].x - r.x) * 0.35; r.w += (tgt[i].w - r.w) * 0.35; });
        if (Input.pressed('b') || Input.pressed('menu') || Input.takeTap(CLOSE)) { Audio.sfx('back'); Engine.pop(); return; }
        for (let i = 0; i < TABS.length; i++) { const r = this.tabX[i]; if (Input.takeTap({ x: r.x, y: TAB_Y, w: r.w, h: TAB_H })) { this.setTab(i); break; } }
        if (Input.pressed('left')) this.setTab((this.tab + TABS.length - 1) % TABS.length);
        if (Input.pressed('right')) this.setTab((this.tab + 1) % TABS.length);
        const id = TABS[this.tab].id;
        if (this['u_' + id]) this['u_' + id]();
      },
      render(ctx) {
        const k = UI.ease.back(UI.clamp01(this.t / 12)), fade = UI.clamp01(this.t / 8);
        ctx.fillStyle = `rgba(20,16,24,${(0.6 * fade).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
        const oy = Math.round((1 - k) * -24);
        ctx.save(); ctx.translate(0, oy);
        if (this.t < 8) ctx.globalAlpha = fade;
        // fundo e abas
        UI.rr(ctx, 0, 0, W, H, 3, '#2a2040');
        ctx.fillStyle = '#3a2e58'; for (let y = 0; y < 40; y += 4) ctx.fillRect(0, y, W, 2);
        const tb = TABS[this.tab];
        UI.panel(ctx, 4, 40, W - 8, H - 44, UI.ramp(tb.hue, 60, 60)[2], '#f6f2fc', { studs: true, shadow: false });
        (this.tabX || this.tabRects()).forEach((r, i) => {
          const on = i === this.tab, tk = UI.ease.back(UI.clamp01((this.t - i * 1.5) / 10));
          const b = { x: Math.round(r.x), y: TAB_Y + Math.round((1 - tk) * -30) + (on ? 0 : 3), w: Math.round(r.w), h: TAB_H - (on ? 0 : 3), h1: TABS[i].hue, s1: on ? 80 : 35, l1: on ? 58 : 45 };
          UI.button(ctx, b);
          const bob = on ? Math.round(Math.sin(this.t / 10)) : 0;
          ctx.drawImage(UI.icon(TABS[i].icon), b.x + 2, b.y + 2 + bob, 28, 28);
          if (on && r.w > TAB_W + 10) {
            ctx.save(); ctx.beginPath(); ctx.rect(b.x + 30, b.y, b.w - 32, b.h); ctx.clip();
            Font.draw(ctx, TABS[i].label, b.x + 32, b.y + 11, '#fff', 'rgba(20,16,24,0.6)');
            ctx.restore();
          }
        });
        UI.button(ctx, Object.assign({ h1: 355 }, CLOSE));
        ctx.fillStyle = 'rgba(20,16,24,0.6)'; ctx.fillRect(CLOSE.x + 12, CLOSE.y + 15, 14, 4);
        ctx.save(); ctx.translate(CLOSE.x + 18, CLOSE.y + 15 + (UI.pressK(CLOSE) > 0.25 ? 2 : 0)); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#fff'; ctx.fillRect(-7, -2, 14, 4); ctx.fillRect(-2, -7, 4, 14); ctx.restore();
        // conteúdo desliza ao trocar de aba
        const ck = UI.ease.out(UI.clamp01(this.tabT / 8));
        ctx.save(); ctx.translate(Math.round((1 - ck) * 16), 0);
        if (ck < 1) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.3 + ck * 0.7);
        this['r_' + tb.id](ctx, CX, CY, CW, CH);
        ctx.restore();
        ctx.restore();
        ctx.globalAlpha = 1;
      },
      // ---- Herói ----
      r_heroi(ctx, x, y, w, h) {
        const P = Game.p, st = Game.stats();
        UI.rr(ctx, x, y, 104, h, 2, '#141018');
        ctx.drawImage(UI.portraitBg('#7a6ac8', 102), x + 1, y + 1, 102, 102);
        UI.rr(ctx, x + 1, y + 103, 102, h - 104, 1, '#e8e2f4');
        const spr = Game.heroSprite('down', 0);
        const bob = Math.round(Math.sin(this.t / 18));
        ctx.fillStyle = 'rgba(20,16,24,0.25)'; ctx.beginPath(); ctx.ellipse(x + 52, y + 98, 22, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(spr, x + 20, y + 4 + bob, 64, 96);
        if (st.aura) for (let i = 0; i < 4; i++) { const a = this.t * 0.04 + i * Math.PI / 2; UI.twinkle(ctx, Math.round(x + 52 + Math.cos(a) * 34), Math.round(y + 54 + Math.sin(a) * 40), (this.t >> 3) % 2 + 1, '#ffd84a'); }
        Font.drawCentered(ctx, P.name, x + 52, y + 107, T(), TS2());
        Font.drawCentered(ctx, `Nível ${P.level}`, x + 52, y + 120, '#6a6080');
        const need = Data.xpToNext(P.level), kx = P.xp / need;
        UI.rr(ctx, x + 10, y + 134, 84, 8, 1, '#241a30');
        ctx.fillStyle = '#5ac8ff'; ctx.fillRect(x + 11, y + 135, Math.round(82 * kx), 6);
        ctx.fillStyle = '#b8ecff'; ctx.fillRect(x + 11, y + 135, Math.round(82 * kx), 2);
        Font.drawCentered(ctx, `faltam ${need - P.xp} XP`, x + 52, y + 145, '#8a8098');
        // atributos
        const sx = x + 112;
        const chip = (cx, cy, ic, label, val, col) => {
          UI.rr(ctx, cx, cy, 122, 20, 2, '#ffffff'); ctx.fillStyle = col; ctx.fillRect(cx, cy + 2, 3, 16);
          ctx.drawImage(UI.icon(ic), cx + 6, cy + 3); Font.draw(ctx, label, cx + 24, cy + 5, T());
          Font.draw(ctx, '' + val, cx + 118 - Font.width('' + val), cy + 5, T(), TS2());
        };
        chip(sx, y, 'coracao', 'Vida', `${P.hp}/${st.maxhp}`, '#e85a5a');
        chip(sx, y + 23, 'lutar', 'Força', st.atk, '#ff8a3a');
        chip(sx, y + 46, 'defender', 'Defesa', st.def, '#4aa8ff');
        chip(sx, y + 69, 'fugir', 'Agilidade', st.agi, '#5ac85a');
        chip(sx + 128, y, 'cristal', 'Cristais', P.crystals, '#5ac8ff');
        chip(sx + 128, y + 23, 'moeda', 'Moedas', P.coins, '#f0c040');
        const medals = Object.keys(P.medals || {}).length;
        chip(sx + 128, y + 46, 'medalha', 'Medalhas', `${medals}/${Data.MEDALS.length}`, '#c8902a');
        chip(sx + 128, y + 69, 'engrenagem', 'Tempo', formatTime(P.playTime || 0), '#8a8098');
        // pedras
        let yy = y + 96;
        Font.draw(ctx, 'Pedras do Sol', sx, yy, '#c8902a');
        PEDRAS.forEach((f, i) => {
          const px = sx + 82 + i * 18, on = P.flags[f];
          if (on) { ctx.drawImage(UI.icon('sol'), px, yy - 2); if ((this.t >> 3) % 8 === i) UI.twinkle(ctx, px + 10, yy, 1, '#fff'); }
          else { ctx.globalAlpha *= 0.35; ctx.drawImage(UI.icon('sol'), px, yy - 2); ctx.globalAlpha /= 0.35; }
        });
        yy += 16;
        const ab = Object.keys(P.abilities).map(a => ABIL[a] || a);
        Font.draw(ctx, 'Habilidades:', sx, yy, T(), TS2());
        Font.draw(ctx, short(ab.length ? ab.join(', ') : 'nenhuma ainda', 34), sx + 72, yy, '#6a6080');
        const reg = World.scr && REGIONS[World.scr.region];
        const obj = reg && reg.objective ? reg.objective(P) : null;
        if (obj) {
          yy += 15; UI.rr(ctx, sx, yy, w - 112, 34, 2, '#e8ffe0'); ctx.drawImage(UI.icon('estrela'), sx + 4, yy + 3);
          Font.wrap(obj, w - 140).slice(0, 2).forEach((l, i) => Font.draw(ctx, l, sx + 22, yy + 4 + i * 13, '#2a6a2a'));
        }
      },
      // ---- Mapa do continente ----
      r_mapa(ctx, x, y, w, h) {
        const P = Game.p; const vis = P.visited || {};
        const NODES = [['vale', 'Vale', 0.08, 0.72, '#78c24a'], ['floresta', 'Floresta', 0.2, 0.42, '#2e6040'], ['pantano', 'Pântano', 0.33, 0.7, '#5a7a44'], ['costa', 'Costa', 0.48, 0.82, '#4ac0e8'], ['deserto', 'Deserto', 0.6, 0.55, '#f0c47a'], ['vulcao', 'Vulcão', 0.72, 0.3, '#e84a1a'], ['picos', 'Picos', 0.84, 0.55, '#d8e6f8'], ['grutas', 'Grutas', 0.9, 0.82, '#8ae8ff'], ['ceu', 'Castelo', 0.8, 0.1, '#ffd84a']];
        UI.rr(ctx, x, y, w, h, 2, '#4a9ae0');
        for (let i = 0; i < 40; i++) { ctx.fillStyle = '#6ab0f0'; ctx.fillRect(x + ((i * 53 + (this.t >> 2)) % (w - 6)), y + ((i * 37) % h), 6, 1); }
        ctx.fillStyle = '#c8b078'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.58, w * 0.49, h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9ac860'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.56, w * 0.46, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([2, 2]); ctx.lineDashOffset = -this.t / 6; ctx.beginPath();
        NODES.forEach(([, , nx, ny], i) => { const px = x + nx * w, py = y + ny * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.setLineDash([]);
        const cur = World.scr && World.scr.region;
        NODES.forEach(([id, name, nx, ny, col], i) => {
          const px = Math.round(x + nx * w), py = Math.round(y + ny * h), on = vis[id];
          ctx.fillStyle = '#241a30'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = on ? col : '#6a6080'; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
          if (P.flags['pedra' + (i + 1)]) ctx.drawImage(UI.icon('sol'), px - 7, py - 7);
          Font.drawCentered(ctx, on ? name : '???', px, py + 10, '#fff', '#241a30');
          if (cur === id) { const r = 11 + Math.abs(Math.sin(this.t / 10)) * 3; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
        });
        Font.draw(ctx, 'Luzaria', x + 6, y + 4, '#fff', '#241a30');
      },
      // ---- Equipar ----
      slotList() {
        const P = Game.p, s = SLOTS[this.slot];
        return P.inv.filter(it => it.slot === s).sort((a, b) => Data.equipScore(b) - Data.equipScore(a));
      },
      eqRects() {
        return {
          slots: SLOTS.map((s, i) => ({ x: CX, y: CY + i * 27, w: 104, h: 25 })),
          items: [0, 1, 2, 3].map(i => ({ x: CX + 108, y: CY + i * 34, w: 150, h: 32 })),
          prev: { x: CX + 108, y: CY + 138, w: 40, h: 24, h1: 255 }, next: { x: CX + 218, y: CY + 138, w: 40, h: 24, h1: 255 },
          go: { x: CX + 266, y: CY + 136, w: 98, h: 24 },
          sell: { x: CX + 268, y: CY + 74, w: 94, h: 21, h1: 45, s1: 75 },
        };
      },
      // peça guardada (não equipada) que pode virar moedas
      sellable(it) { const P = Game.p; return !!it && P.equip[it.slot] !== it && Data.sellPrice(it) > 0; },
      sellItem(it) {
        const P = Game.p, price = Data.sellPrice(it), i = P.inv.indexOf(it);
        if (i < 0 || !price) return;
        P.inv.splice(i, 1); P.coins += price; this.selItem = null; this.sellAsk = false; this._cmp = null;
        const list = this.slotList(); if (this.page > 0 && this.page * 4 >= list.length) this.page--;
        Audio.sfx('star'); UI.toast(`Vendeu! +${price} moedas`, UI.icon('moeda'), '#f0c040');
        UI.checkMedals();
      },
      toggleEquip(it) {
        const P = Game.p, s = SLOTS[this.slot];
        if (P.equip[s] === it) { P.equip[s] = null; Audio.sfx('back'); }
        else WorldAPI.equip(it);
        this.selT = 0;
        this._cmp = null;
      },
      u_equipar() {
        const r = this.eqRects(), list = this.slotList(), per = 4;
        r.slots.forEach((b, i) => { if (Input.takeTap(b)) { this.slot = i; this.page = 0; this.selItem = null; this.sellAsk = false; Audio.sfx('cursor'); } });
        if (Input.pressed('up')) { this.slot = (this.slot + 5) % 6; this.page = 0; this.selItem = null; this.sellAsk = false; Audio.sfx('cursor'); }
        if (Input.pressed('down')) { this.slot = (this.slot + 1) % 6; this.page = 0; this.selItem = null; this.sellAsk = false; Audio.sfx('cursor'); }
        if (Input.takeTap(r.prev) && this.page > 0) { this.page--; Audio.sfx('cursor'); }
        if (Input.takeTap(r.next) && (this.page + 1) * per < list.length) { this.page++; Audio.sfx('cursor'); }
        list.slice(this.page * per, this.page * per + per).forEach((it, i) => {
          if (Input.takeTap(r.items[i])) {
            if (this.selItem === it) this.toggleEquip(it);
            else { this.selItem = it; this.selT = 0; this.sellAsk = false; Audio.sfx('cursor'); }
          }
        });
        if (this.sellable(this.selItem) && Input.takeTap(r.sell)) {
          if (this.sellAsk) this.sellItem(this.selItem); else { this.sellAsk = true; Audio.sfx('cursor'); }
          return;
        }
        if (this.selItem && Input.takeTap(r.go)) this.toggleEquip(this.selItem);
        if (this.selItem && Input.pressed('a')) this.toggleEquip(this.selItem);
        this.selT = (this.selT || 0) + 1;
      },
      // atributos se a peça escolhida fosse usada (guardado até mudar)
      cmpStats() {
        const P = Game.p, s = SLOTS[this.slot], it = this.selItem;
        const key = (it ? it.uid : '-') + s + (P.equip[s] ? P.equip[s].uid : '-');
        if (this._cmp && this._cmp.key === key) return this._cmp;
        const now = Game.stats();
        let next = now;
        if (it && P.equip[s] !== it) { const old = P.equip[s]; P.equip[s] = it; next = Game.stats(); P.equip[s] = old; }
        else if (it && P.equip[s] === it) { P.equip[s] = null; next = Game.stats(); P.equip[s] = it; }
        const equip = Object.assign({}, P.equip); if (it) equip[s] = P.equip[s] === it ? null : it;
        return (this._cmp = { key, now, next, equip });
      },
      r_equipar(ctx, x, y, w, h) {
        const P = Game.p, r = this.eqRects();
        SLOTS.forEach((s, i) => {
          const it = P.equip[s], sel = i === this.slot, b = r.slots[i];
          UI.panel(ctx, b.x + (sel ? 3 : 0), b.y, b.w, b.h, sel ? '#f0c040' : '#b0a8c0', sel ? '#fff6d8' : '#ffffff', { shadow: false });
          ctx.drawImage(it ? UI.itemIcon(it) : UI.icon(s === 'arma' ? 'espada' : s), b.x + 6 + (sel ? 3 : 0), b.y + 5);
          Font.draw(ctx, it ? short(it.name, 13) : (s === 'arma' ? 'Madeira' : Hero.SLOT_NAMES[s]), b.x + 23 + (sel ? 3 : 0), b.y + 7, it ? T() : '#a8a0b8');
          if (sel) Font.draw(ctx, '▶', b.x - 6 + Math.round(Math.sin(this.t / 6)), b.y + 7, '#f0c040', '#241a30');
        });
        const list = this.slotList(), per = 4, cur = P.equip[SLOTS[this.slot]];
        if (!list.length) { Font.draw(ctx, 'Nada para esse', r.items[0].x + 4, r.items[0].y + 8, '#8a8098'); Font.draw(ctx, 'lugar ainda.', r.items[0].x + 4, r.items[0].y + 20, '#8a8098'); }
        list.slice(this.page * per, this.page * per + per).forEach((it, i) => {
          const b = r.items[i], on = cur === it, sl = this.selItem === it;
          const pop = sl && this.selT < 8 ? -Math.round(Math.sin(this.selT / 8 * Math.PI) * 2) : 0;
          UI.panel(ctx, b.x, b.y + pop, b.w, b.h, sl ? '#f0c040' : on ? '#5ac85a' : Data.RARITY[it.rarity].color, sl ? '#fff6d8' : on ? '#e8ffe0' : '#ffffff', { shadow: false });
          if (it.rarity >= 4) { const sx = b.x + ((this.t * 2 + i * 30) % (b.w + 30)) - 15; ctx.fillStyle = 'rgba(255,216,74,0.35)'; ctx.fillRect(Math.max(b.x + 4, sx), b.y + 4 + pop, 6, b.h - 8); }
          ctx.drawImage(UI.itemIcon(it), b.x + 6, b.y + 9 + pop);
          Font.draw(ctx, short(it.name, 20), b.x + 24, b.y + 5 + pop, T());
          stars(ctx, it.rarity, b.x + 24, b.y + 17 + pop);
          if (it.perk) Font.draw(ctx, '+', b.x + 24 + it.rarity * 7 + 1, b.y + 17 + pop, '#d07aff');
          const sts = [it.atk ? `F${it.atk}` : '', it.def ? `D${it.def}` : '', it.agi ? `A${it.agi}` : ''].filter(Boolean).join(' ');
          Font.draw(ctx, sts, b.x + 64, b.y + 17 + pop, '#6a6080');
          const sa = Data.equipScore(it), sb = Data.equipScore(cur);
          if (on) Font.draw(ctx, '✓', b.x + b.w - 14, b.y + 17 + pop, '#3ab03a');
          else if (sa > sb + 0.5) Font.draw(ctx, '▲', b.x + b.w - 14, b.y + 17 + pop - (Math.floor(this.t / 15) % 2), '#3ab03a', '#ffffff');
          else if (sa < sb - 0.5) Font.draw(ctx, '▼', b.x + b.w - 14, b.y + 17 + pop, '#e85a5a', '#ffffff');
          else Font.draw(ctx, '=', b.x + b.w - 14, b.y + 17 + pop, '#8a8098');
        });
        const pages = Math.max(1, Math.ceil(list.length / per));
        if (pages > 1) {
          UI.iconButton(ctx, Object.assign({ disabled: this.page === 0 }, r.prev), null, '◀');
          UI.iconButton(ctx, Object.assign({ disabled: this.page >= pages - 1 }, r.next), null, '▶');
          Font.drawCentered(ctx, `${this.page + 1}/${pages}`, r.prev.x + 75, r.prev.y + 7, '#6a6080');
        }
        // prévia grande do herói com a peça escolhida
        const px = CX + 266, py = CY, pw = 98;
        UI.rr(ctx, px, py, pw, 132, 2, '#141018');
        ctx.drawImage(UI.portraitBg(this.selItem ? '#f0c040' : '#7a6ac8', 96), px + 1, py + 1, 96, 96);
        UI.rr(ctx, px + 1, py + 97, 96, 34, 1, '#fffaf0');
        const c = this.cmpStats();
        const spr = Hero.mapSprite(P.look, c.equip, 'down', 0);
        const bob = Math.round(Math.sin(this.t / 16)), hop = this.selItem && this.selT < 12 ? -Math.round(Math.sin(this.selT / 12 * Math.PI) * 6) : 0;
        ctx.save(); ctx.beginPath(); ctx.rect(px + 1, py + 1, 96, 96); ctx.clip();
        ctx.fillStyle = 'rgba(20,16,24,0.25)'; ctx.beginPath(); ctx.ellipse(px + 49, py + 92, 22, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(spr, px + 17, py + 1 + bob + hop, 64, 96);
        ctx.restore();
        if (this.sellable(this.selItem)) {
          const sb = Object.assign({}, r.sell, this.sellAsk ? { h1: 355, s1: 70 } : {});
          UI.iconButton(ctx, sb, UI.icon('moeda'), this.sellAsk ? `Certeza? +${Data.sellPrice(this.selItem)}` : `Vender +${Data.sellPrice(this.selItem)}`);
        }
        if (this.selItem) { if (!this.sellable(this.selItem)) Font.draw(ctx, cur === this.selItem ? 'Usando' : 'Prévia', px + 5, py + 84, '#fff', '#241a30'); if (this.selT < 20) for (let i = 0; i < 5; i++) UI.twinkle(ctx, px + 20 + i * 15, py + 20 + ((i * 23 + this.selT * 2) % 60), 1 + (i % 2), '#fff6a0'); }
        const cells = [['lutar', 'atk'], ['defender', 'def'], ['fugir', 'agi'], ['coracao', 'maxhp']];
        cells.forEach(([ic, k], i) => {
          const cx2 = px + 4 + (i % 2) * 47, cy2 = py + 100 + Math.floor(i / 2) * 15;
          ctx.drawImage(UI.icon(ic), cx2, cy2 - 1);
          const v = c.next[k], d = c.next[k] - c.now[k];
          const vx = cx2 + 15 + Font.draw(ctx, '' + v, cx2 + 15, cy2, d > 0 ? '#2a9a2a' : d < 0 ? '#d83a3a' : T());
          if (d) delta(ctx, vx, cy2 + (this.selT < 16 && (this.selT >> 2) % 2 ? -1 : 0), d);
        });
        if (this.selItem) {
          const on = cur === this.selItem;
          UI.iconButton(ctx, Object.assign({ h1: on ? 355 : 130, s1: 65 }, r.go), on ? UI.icon('mochila') : UI.itemIcon(this.selItem), on ? 'Tirar' : 'Equipar!');
        } else Font.drawCentered(ctx, 'Toque numa peça', px + 49, r.go.y + 7, '#8a8098');
      },
      // ---- Mochila ----
      bagRect(i) { return { x: CX + (i % 3) * 122, y: CY + Math.floor(i / 3) * 35, w: 119, h: 32 }; },
      u_mochila() {
        const P = Game.p; const ids = Object.keys(P.bag);
        ids.forEach((id, i) => {
          if (Input.takeTap(this.bagRect(i))) {
            const it = Data.ITEMS[id]; if (!it || it.kind !== 'use') return;
            if (it.heal && P.hp < Game.stats().maxhp) { P.hp = Math.min(Game.stats().maxhp, P.hp + it.heal); P.bag[id]--; if (P.bag[id] <= 0) delete P.bag[id]; Audio.sfx('heal'); UI.toast(`+${it.heal} vida`, UI.icon('coracao'), '#e85a5a'); }
            else Audio.sfx('miss');
          }
        });
      },
      r_mochila(ctx, x, y, w, h) {
        const P = Game.p; const ids = Object.keys(P.bag);
        if (!ids.length) Font.draw(ctx, 'A mochila está vazia.', x + 4, y + 8, '#8a8098');
        ids.forEach((id, i) => {
          const it = Data.ITEMS[id], b = Object.assign({ h1: it.heal ? 130 : 40, s1: 45, l1: 62 }, this.bagRect(i));
          const d = UI.button(ctx, b);
          ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(b.x + 13, b.y + 16 + d, 9, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(UI.icon(it.icon), b.x + 6, b.y + 9 + d);
          Font.draw(ctx, short(it.name, 13), b.x + 25, b.y + 5 + d, '#fff', 'rgba(20,16,24,0.6)');
          Font.draw(ctx, 'x' + P.bag[id], b.x + b.w - 6 - Font.width('x' + P.bag[id]), b.y + 18 + d, '#fff6c0', 'rgba(20,16,24,0.6)');
          Font.draw(ctx, it.heal && !it.cure ? `+${it.heal} vida` : it.stars ? `+${it.stars} estrelas` : it.revive ? 'Salva 1 vez' : it.cure ? 'Cura sono' : short(it.desc, 12), b.x + 25, b.y + 18 + d, '#f0f8e8', 'rgba(20,16,24,0.5)');
        });
        const ky = y + h - 26;
        UI.rr(ctx, x, ky, w, 26, 2, '#ece6f6');
        ctx.drawImage(UI.icon('chave'), x + 6, ky + 6); Font.draw(ctx, 'x' + (P.keys.chave || 0), x + 22, ky + 8, T());
        ctx.drawImage(UI.icon('chave_g'), x + 52, ky + 6); Font.draw(ctx, 'x' + (P.keys.chave_grande || 0), x + 68, ky + 8, T());
        Font.draw(ctx, 'Toque numa comida para comer.', x + 110, ky + 8, '#8a8098');
      },
      // ---- Golpes ----
      skRect(i) { return { x: CX + (i % 3) * 122, y: CY + 16 + Math.floor(i / 3) * 35, w: 119, h: 32 }; },
      u_golpes() {
        const P = Game.p;
        P.skills.forEach((id, i) => {
          if (Input.takeTap(this.skRect(i))) {
            const k = P.skillSlots.indexOf(id);
            if (k >= 0) { P.skillSlots.splice(k, 1); Audio.sfx('back'); }
            else if (P.skillSlots.length < 4) { P.skillSlots.push(id); Audio.sfx('ok'); }
            else { Audio.sfx('miss'); UI.toast('Só cabem 4 golpes!', UI.icon('golpes'), '#d07aff'); }
          }
        });
      },
      r_golpes(ctx, x, y, w, h) {
        const P = Game.p;
        Font.draw(ctx, 'Escolha até 4 golpes para levar:', x + 2, y + 1, T(), TS2());
        for (let i = 0; i < 4; i++) { const on = i < P.skillSlots.length; ctx.drawImage(UI.icon('estrela', on ? '' : 'off'), x + w - 64 + i * 16, y - 1); }
        if (!P.skills.length) Font.draw(ctx, 'Suba de nível para aprender golpes!', x + 2, y + 24, '#8a8098');
        P.skills.forEach((id, i) => {
          const s = Data.SKILLS[id], on = P.skillSlots.includes(id), b = this.skRect(i);
          const hue = s.elem ? { fogo: 15, agua: 210, planta: 115, sol: 45, nevoa: 260 }[s.elem] : s.heal ? 340 : 280;
          const d = UI.button(ctx, Object.assign({ h1: hue, s1: on ? 70 : 15, l1: on ? 55 : 62 }, b));
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(b.x + 13, b.y + 16 + d, 9, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(UI.icon(s.elem || (s.heal ? 'coracao' : 'golpes')), b.x + 6, b.y + 9 + d);
          Font.draw(ctx, short(s.name, 15), b.x + 25, b.y + 5 + d, '#fff', 'rgba(20,16,24,0.6)');
          Font.draw(ctx, 'Usa ' + s.cost + ' ★' + (s.hits ? '  x' + s.hits : ''), b.x + 25, b.y + 18 + d, '#f8f0ff', 'rgba(20,16,24,0.5)');
          if (on) { UI.rr(ctx, b.x + b.w - 14, b.y - 3 + d, 14, 13, 2, '#141018'); UI.rr(ctx, b.x + b.w - 13, b.y - 2 + d, 12, 11, 1, '#5ac85a'); Font.draw(ctx, '✓', b.x + b.w - 11, b.y - 2 + d, '#fff'); }
        });
      },
      // ---- Álbum ----
      albumIds() { return Object.keys(Data.ENEMIES).filter(id => id !== 'cogumelinho'); },
      albumRect(i) { return { x: CX + (i % 9) * 40 + 2, y: CY + 24 + Math.floor(i / 9) * 34, w: 37, h: 32 }; },
      regionOf(id) {
        const n = (Data.ENEMIES[id] || {}).region; if (!n) return 'Várias terras';
        const l = Object.values(REGIONS).filter(r => r.num === n);
        const r = l.find(q => !/^masmorra|^grutas|^torre/.test(q.biome || '')) || l[0];
        return r ? r.name : 'Várias terras';
      },
      u_album() {
        if (this.albumSel) { if (Input.anyTap()) { this.albumSel = null; Audio.sfx('back'); } return; }
        const P = Game.p, idsAll = this.albumIds();
        idsAll.slice(this.apage * 36, this.apage * 36 + 36).forEach((id, i) => { if (P.album[id] && Input.takeTap(this.albumRect(i))) { this.albumSel = id; this.albumT = 0; Audio.sfx('ok'); } });
        const pages = Math.ceil(this.albumIds().length / 36);
        if (Input.takeTap({ x: CX + CW - 66, y: CY - 2, w: 30, h: 24 }) && this.apage > 0) { this.apage--; Audio.sfx('cursor'); }
        if (Input.takeTap({ x: CX + CW - 32, y: CY - 2, w: 30, h: 24 }) && this.apage < pages - 1) { this.apage++; Audio.sfx('cursor'); }
      },
      r_album(ctx, x, y, w, h) {
        const P = Game.p, ids = this.albumIds();
        if (this.albumSel) { this.drawFicha(ctx, x, y, w, h, this.albumSel); return; }
        const got = ids.filter(i => P.album[i]).length, pages = Math.ceil(ids.length / 36);
        Font.draw(ctx, `Bichinhos libertados: ${got}/${ids.length}`, x + 2, y + 3, T(), TS2());
        UI.rr(ctx, x + 170, y + 5, 100, 7, 1, '#241a30'); ctx.fillStyle = '#5ac85a'; ctx.fillRect(x + 171, y + 6, Math.round(98 * got / ids.length), 5);
        if (pages > 1) {
          UI.iconButton(ctx, { x: x + w - 66, y: y - 2, w: 30, h: 22, h1: 195, disabled: this.apage === 0 }, null, '◀');
          UI.iconButton(ctx, { x: x + w - 32, y: y - 2, w: 30, h: 22, h1: 195, disabled: this.apage >= pages - 1 }, null, '▶');
        }
        ids.slice(this.apage * 36, this.apage * 36 + 36).forEach((id, i) => {
          const bx = x + (i % 9) * 40 + 2, by = y + 24 + Math.floor(i / 9) * 34, on = P.album[id];
          UI.rr(ctx, bx, by, 37, 32, 2, on ? '#ffffff' : '#ddd6e8');
          if (on && Data.ENEMIES[id].boss) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(bx + 1, by + 1, 35, 2); }
          if (window.Creatures && Creatures.defs[id]) {
            let c = Creatures.map(id, on && (this.t >> 4) % 2 ? 1 : 0);
            if (!on) c = silhouetteOf(id, c);
            const s = c.width > 34 || c.height > 26 ? 0.5 : 1;
            ctx.drawImage(c, Math.round(bx + 18 - c.width * s / 2), Math.round(by + 22 - c.height * s), Math.round(c.width * s), Math.round(c.height * s));
          }
          Font.drawCentered(ctx, on ? 'x' + on : '?', bx + 18, by + 21, on ? '#6a6080' : '#a8a0b8');
          if (on && !Data.isBossLike(id) && P.albumGold && P.albumGold[id]) Font.draw(ctx, '★', bx + 26, by + 1, '#e8a800', '#fff6c0');
        });
      },
      // ficha do bichinho: retrato grande, nome, elemento, onde vive e a história
      drawFicha(ctx, x, y, w, h, id) {
        const P = Game.p, d = Data.ENEMIES[id], gold = !Data.isBossLike(id) && !!(P.albumGold && P.albumGold[id]);
        this.albumT = (this.albumT || 0) + 1;
        UI.rr(ctx, x, y, w, h - 4, 4, '#241a30'); UI.rr(ctx, x + 1, y + 1, w - 2, h - 6, 3, '#fffaf0');
        UI.rr(ctx, x + 6, y + 8, 112, 112, 3, gold ? '#fff0b0' : '#e8e0f4');
        let c = (window.Creatures && (Creatures.portrait(id) || Creatures.battle(id, 0))) || null;
        if (gold && Creatures.golden && (this.albumT >> 6) % 2) c = Creatures.golden(id, 0, 'portrait') || c;
        if (c) {
          const sc = Math.min(104 / c.width, 104 / c.height), dw = Math.round(c.width * sc), dh = Math.round(c.height * sc), bob = Math.round(Math.sin(this.albumT / 14) * 2);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(c, x + 62 - dw / 2, y + 116 - dh + bob, dw, dh);
        }
        if (gold) { for (let i = 0; i < 4; i++) { const a = this.albumT / 20 + i * 1.6; UI.twinkle(ctx, Math.round(x + 62 + Math.cos(a) * 48), Math.round(y + 64 + Math.sin(a * 1.3) * 46), 2, '#e8a800'); } }
        const tx = x + 128;
        Font.draw(ctx, d.name, tx, y + 10, T(), TS2(), 2);
        const el = d.elem && Data.ELEMS[d.elem];
        if (d.elem) { ctx.drawImage(UI.icon(d.elem), tx, y + 32); Font.draw(ctx, el.name, tx + 20, y + 36, el.color === '#ffd84a' ? '#a87a00' : '#5a4a80'); }
        Font.draw(ctx, d.boss ? 'Chefe' : 'Bichinho', tx + 80, y + 36, '#8a8098');
        Font.draw(ctx, 'Onde vive: ' + this.regionOf(id), tx, y + 54, '#6a6080');
        Font.wrap(d.lore || '', w - 140).slice(0, 5).forEach((l, i) => Font.draw(ctx, l, tx, y + 72 + i * 13, '#3a2a50'));
        if (gold) { Font.draw(ctx, '★', tx, y + h - 34, '#e8a800', '#fff6c0', 2); Font.draw(ctx, 'Você já viu o Dourado!', tx + 20, y + h - 30, '#a87a00'); }
        else if (!Data.isBossLike(id)) Font.draw(ctx, 'Existe um Dourado raro...', tx, y + h - 30, '#a8a0b8');
        Font.draw(ctx, 'Toque para voltar', x + 8, y + h - 16, '#8a8098');
      },
      // ---- Medalhas ----
      medRect(i) { return { x: CX + 2 + (i % 8) * 45, y: CY + 18 + Math.floor(i / 8) * 44, w: 42, h: 42 }; },
      u_medalhas() {
        Data.MEDALS.forEach((md, i) => { if (Input.takeTap(this.medRect(i))) { this.medalSel = i; this.medT = 0; Audio.sfx('cursor'); } });
        this.medT = (this.medT || 0) + 1;
      },
      r_medalhas(ctx, x, y, w, h) {
        const P = Game.p, got = P.medals || {};
        const n = Data.MEDALS.filter(md => got[md.id]).length;
        Font.draw(ctx, `Medalhas: ${n}/${Data.MEDALS.length}`, x + 2, y + 3, T(), TS2());
        UI.rr(ctx, x + 110, y + 5, 120, 7, 1, '#241a30'); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 111, y + 6, Math.round(118 * n / Data.MEDALS.length), 5);
        if (this.medalSel < 0) { let last = 0, best = 0; Data.MEDALS.forEach((md, i) => { if (got[md.id] && got[md.id] > best) { best = got[md.id]; last = i; } }); this.medalSel = last; }
        Data.MEDALS.forEach((md, i) => {
          const b = this.medRect(i), on = !!got[md.id], sel = i === this.medalSel;
          UI.rr(ctx, b.x, b.y, b.w, b.h, 2, sel ? '#f0c040' : '#d8d0e4');
          UI.rr(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 1, on ? '#fffaf0' : '#ece6f4');
          const mi = UI.medalIcon(md, on);
          const sw = on ? Math.sin(this.t / 14 + i) * 0.12 : 0;
          ctx.save(); ctx.translate(b.x + 21, b.y + 5); ctx.rotate(sw); ctx.drawImage(mi, -11, 0); ctx.restore();
          if (on && ((this.t >> 3) + i * 3) % 14 === 0) UI.twinkle(ctx, b.x + 28, b.y + 22, 2, '#fff6a0');
          if (!on) {
            const k = UI.medalProgress(md) / md.goal;
            UI.rr(ctx, b.x + 5, b.y + b.h - 7, b.w - 10, 4, 1, '#241a30'); ctx.fillStyle = '#b090e0'; ctx.fillRect(b.x + 6, b.y + b.h - 6, Math.round((b.w - 12) * k), 2);
          }
        });
        // detalhe da medalha escolhida
        const md = Data.MEDALS[this.medalSel] || Data.MEDALS[0], on = !!got[md.id];
        const dy = CY + 108, pop = (this.medT || 99) < 8 ? -Math.round(Math.sin(this.medT / 8 * Math.PI) * 3) : 0;
        const tier = Data.MEDAL_TIERS[md.tier];
        UI.panel(ctx, x, dy, w, 52, on ? UI.ramp(tier.h, tier.s, tier.l)[2] : '#b0a8c0', '#fffaf0', { shadow: false });
        const mi = UI.medalIcon(md, on);
        if (on) ctx.drawImage(UI.glowCanvas('#ffd84a', 24), x + 2, dy + 2);
        ctx.drawImage(mi, x + 15, dy + 10 + pop, 22, 28);
        Font.draw(ctx, md.name, x + 46, dy + 9, on ? T() : '#6a6080', TS2());
        Font.draw(ctx, tier.name, x + 52 + Font.width(md.name), dy + 9, on ? UI.shade(UI.ramp(tier.h, tier.s, tier.l)[2], -0.3) : '#a8a0b8');
        Font.draw(ctx, md.desc, x + 46, dy + 22, '#6a6080');
        if (on) Font.draw(ctx, '✓ Conquistada!', x + 46, dy + 35, '#2a9a2a');
        else {
          const v = UI.medalProgress(md);
          UI.rr(ctx, x + 46, dy + 36, 160, 8, 1, '#241a30'); ctx.fillStyle = '#b090e0'; ctx.fillRect(x + 47, dy + 37, Math.round(158 * v / md.goal), 6);
          Font.draw(ctx, `${v}/${md.goal}`, x + 212, dy + 35, '#6a6080');
        }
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
        if (Input.takeTap(b[2])) { Game.save(); Audio.sfx('ok'); UI.toast('Jogo salvo!', UI.icon('salvar'), '#4a9ae8'); }
        if (Input.takeTap(b[3])) { Game.save(); Engine.replace(Title.create()); }
        if (Input.takeTap(b[4])) { Game.save(); Save.copy(Save.exportCode(Game.p)).then(ok => UI.toast(ok ? 'Código copiado!' : 'Código pronto para copiar', UI.icon('salvar'), '#d07aff')); }
        if (changed) Save.writeSettings(s);
      },
      optRects() {
        if (this._opt) return this._opt;
        const vols = [['music', 'volMusic', 'Música', 'estrela'], ['sfx', 'volSfx', 'Efeitos', 'estrela'], ['voice', 'volVoice', 'Voz', 'voz']].map(([ch, key, label, icon], i) => {
          const y = CY + 2 + i * 28;
          return { ch, key, label, icon, y, minus: { x: CX + 76, y, w: 34, h: 24, h1: 355 }, plus: { x: CX + 226, y, w: 34, h: 24, h1: 130 } };
        });
        const btns = [0, 1, 2, 3, 4].map(i => ({ x: CX + (i % 3) * 122, y: CY + 90 + Math.floor(i / 3) * 34, w: 119, h: 28, h1: [280, 40, 215, 355, 300][i] }));
        return (this._opt = { vols, btns });
      },
      r_opcoes(ctx, x, y) {
        const s = Audio.normSettings(Game.settings); const r = this.optRects();
        r.vols.forEach(v => {
          const val = s[v.key];
          UI.rr(ctx, x, v.y - 1, CW, 26, 2, '#ece6f6');
          ctx.drawImage(UI.icon(v.icon), x + 6, v.y + 5);
          Font.draw(ctx, v.label, x + 24, v.y + 7, T(), TS2());
          UI.button(ctx, v.minus); UI.button(ctx, v.plus);
          const dm = UI.pressK(v.minus) > 0.25 ? 2 : 0, dp = UI.pressK(v.plus) > 0.25 ? 2 : 0;
          const mx = v.minus.x + 17, px = v.plus.x + 17, cy = v.y + 11;
          ctx.fillStyle = 'rgba(20,16,24,0.6)'; ctx.fillRect(mx - 6, cy - 1 + dm, 13, 4); ctx.fillRect(px - 6, cy - 1 + dp, 13, 4); ctx.fillRect(px - 1, cy - 6 + dp, 4, 13);
          ctx.fillStyle = '#fff'; ctx.fillRect(mx - 7, cy - 2 + dm, 13, 4); ctx.fillRect(px - 7, cy - 2 + dp, 13, 4); ctx.fillRect(px - 2, cy - 7 + dp, 4, 13);
          for (let k = 0; k < 10; k++) {
            const bx = v.minus.x + 40 + k * 10, hh = 8 + k;
            ctx.fillStyle = '#241a30'; ctx.fillRect(bx, v.y + 21 - hh, 8, hh + 1);
            ctx.fillStyle = k < val ? (v.ch === 'music' ? '#5ac8ff' : v.ch === 'sfx' ? '#ffb040' : '#5ac85a') : '#d8d0e4';
            ctx.fillRect(bx + 1, v.y + 22 - hh, 6, hh - 1);
            if (k < val) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx + 1, v.y + 22 - hh, 6, 1); }
          }
          Font.drawCentered(ctx, val ? '' + val : 'mudo', v.plus.x + 60, v.y + 7, val ? T() : '#e85a5a');
        });
        const vm = { off: 'não', falas: 'falas', tudo: 'tudo' }[Voice.mode];
        const labels = [`Narrar: ${vm}`, `Nível: ${Data.DIFF[s.diff].name}`, 'Salvar agora', 'Voltar ao início', 'Copiar código'];
        const icons = ['voz', 'defender', 'salvar', 'fugir', 'album'];
        r.btns.forEach((b, i) => { const d = UI.button(ctx, b); ctx.drawImage(UI.icon(icons[i]), b.x + 6, b.y + 7 + d); Font.draw(ctx, short(labels[i], 16), b.x + 23, b.y + 8 + d, '#fff', 'rgba(20,16,24,0.6)'); });
        const tx = CX + 2 * 122 + 4, ty = CY + 124;
        Font.draw(ctx, 'O jogo salva sozinho.', tx, ty, '#8a8098'); Font.draw(ctx, 'Use o código para', tx, ty + 11, '#8a8098'); Font.draw(ctx, 'jogar em outro lugar.', tx, ty + 22, '#8a8098');
      },
    };
    return m;
  }

  // ---------- Loja ----------
  function shop(items) {
    return new Promise(resolve => {
      const exit = { x: W - 84, y: H - 40, w: 70, h: 26, h1: 220, s1: 15 };
      const rect = i => ({ x: 20 + (i % 2) * 176, y: 40 + Math.floor(i / 2) * 38, w: 170, h: 34 });
      const sc = {
        overlay: true, t: 0, touchRole() { return 'tap'; },
        update() {
          this.t++;
          if (Input.pressed('b') || Input.takeTap(exit)) { Audio.sfx('back'); Engine.pop(); resolve(); return; }
          items.forEach((id, i) => {
            if (Input.takeTap(rect(i))) {
              const it = Data.ITEMS[id]; const P = Game.p;
              if (P.coins >= it.price) { P.coins -= it.price; P.bag[id] = (P.bag[id] || 0) + 1; Audio.sfx('item'); UI.toast(`Comprou ${it.name}!`, UI.icon(it.icon)); }
              else { Audio.sfx('miss'); UI.toast('Moedas insuficientes.', UI.icon('moeda'), '#e85a5a'); }
            }
          });
        },
        render(ctx) {
          const k = UI.ease.back(UI.clamp01(this.t / 12));
          ctx.fillStyle = 'rgba(20,16,24,0.5)'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.translate(0, Math.round((1 - k) * 30));
          UI.panel(ctx, 10, 10, W - 20, H - 20, '#f0c040', '#fffaf0', { studs: true });
          Font.draw(ctx, 'Lojinha', 22, 19, T(), TS2());
          UI.rr(ctx, W - 100, 16, 80, 18, 2, '#f8eccc'); ctx.drawImage(UI.icon('moeda'), W - 96, 18); Font.draw(ctx, '' + Game.p.coins, W - 78, 20, T());
          items.forEach((id, i) => {
            const it = Data.ITEMS[id], b = rect(i), can = Game.p.coins >= it.price;
            const d = UI.button(ctx, Object.assign({ h1: can ? 130 : 0, s1: can ? 45 : 0, l1: 50 }, b));
            ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(b.x + 13, b.y + 17 + d, 9, 0, Math.PI * 2); ctx.fill();
            ctx.drawImage(UI.icon(it.icon), b.x + 6, b.y + 10 + d);
            Font.draw(ctx, it.name, b.x + 26, b.y + 5 + d, '#fff', 'rgba(20,16,24,0.6)');
            Font.draw(ctx, `${it.price} moedas  (tem ${Game.p.bag[id] || 0})`, b.x + 26, b.y + 18 + d, '#fff6c0', 'rgba(20,16,24,0.6)');
          });
          UI.iconButton(ctx, exit, UI.icon('fugir'), 'Sair');
          ctx.restore();
          UI.drawToasts(ctx);
        },
      };
      Engine.push(sc);
    });
  }

  // ---------- Oficina da Vovó: melhora o material das peças equipadas ----------
  function forge() {
    return new Promise(resolve => {
      // ouro após a 3ª Pedra, cristal após a 6ª, Aurora após a 8ª
      const F = Game.p.flags, maxTier = F.pedra8 ? 6 : F.pedra6 ? 5 : F.pedra3 ? 4 : 3;
      const cost = it => { const t = Data.MAT_TIER[it.mat]; return { c: t * 2, m: t * 15 }; };
      const exit = { x: W - 84, y: H - 40, w: 70, h: 26, h1: 220, s1: 15 };
      const rect = i => ({ x: 20 + (i % 2) * 176, y: 44 + Math.floor(i / 2) * 44, w: 170, h: 40 });
      const sc = {
        overlay: true, t: 0, touchRole() { return 'tap'; },
        update() {
          this.t++;
          if (Input.pressed('b') || Input.takeTap(exit)) { Audio.sfx('back'); Engine.pop(); resolve(); return; }
          SLOTS.forEach((s, i) => {
            const it = Game.p.equip[s]; if (!it) return;
            if (Input.takeTap(rect(i))) {
              const P = Game.p, t = Data.MAT_TIER[it.mat];
              if (t >= maxTier) { Audio.sfx('miss'); UI.toast(t >= 6 ? 'Já é Aurora, o melhor de todos!' : 'Traga mais Pedras do Sol primeiro.', UI.icon('engrenagem'), '#c8902a'); return; }
              const k = cost(it);
              if (P.crystals < k.c || P.coins < k.m) { Audio.sfx('miss'); UI.toast('Faltam cristais ou moedas.', UI.icon('cristal'), '#e85a5a'); return; }
              P.crystals -= k.c; P.coins -= k.m;
              const nm = Data.MAT_ORDER[t];
              const better = Data.makeEquip(it.slot, nm, { rarity: it.rarity, elem: it.elem, perk: it.perk, type: it.type, ability: it.ability, unique: it.unique, raw: true });
              if (it.unique) better.name = it.name;
              Object.assign(it, better, { uid: it.uid });
              const b = rect(i); Gfx.Particles.burst(b.x + 14, b.y + 20, 16, { colors: ['#fff6a0', '#ffd84a', '#ffffff', '#ff9a3a'], speed: 1.6, life: 26 });
              Audio.sfx('levelup'); UI.toast(`${it.name} ficou de ${Hero.MATERIALS[nm].name}!`, UI.itemIcon(it), '#c8902a');
            }
          });
          Gfx.Particles.update();
        },
        render(ctx) {
          const k = UI.ease.back(UI.clamp01(this.t / 12));
          ctx.fillStyle = 'rgba(20,16,24,0.5)'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.translate(0, Math.round((1 - k) * 30));
          UI.panel(ctx, 10, 10, W - 20, H - 20, '#c8902a', '#fffaf0', { studs: true });
          Font.draw(ctx, 'Oficina da Vovó: melhore suas peças', 22, 18, T(), TS2());
          ctx.drawImage(UI.icon('cristal'), 22, 28); Font.draw(ctx, '' + Game.p.crystals, 40, 30, T());
          ctx.drawImage(UI.icon('moeda'), 70, 28); Font.draw(ctx, '' + Game.p.coins, 88, 30, T());
          SLOTS.forEach((s, i) => {
            const it = Game.p.equip[s], b = rect(i);
            if (!it) { UI.panel(ctx, b.x, b.y, b.w, b.h, '#b0a8c0', '#eeeaf4', { shadow: false }); Font.draw(ctx, Hero.SLOT_NAMES[s] + ': vazio', b.x + 10, b.y + 14, '#8a8098'); return; }
            const t = Data.MAT_TIER[it.mat], c = cost(it), can = t < maxTier;
            const d = UI.button(ctx, Object.assign({ h1: can ? 45 : 0, s1: can ? 70 : 0, l1: 50 }, b));
            ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(b.x + 13, b.y + 20 + d, 9, 0, Math.PI * 2); ctx.fill();
            ctx.drawImage(UI.itemIcon(it), b.x + 6, b.y + 13 + d);
            Font.draw(ctx, short(it.name, 20), b.x + 26, b.y + 5 + d, '#fff', 'rgba(20,16,24,0.6)');
            Font.draw(ctx, can ? `▶ ${Hero.MATERIALS[Data.MAT_ORDER[t]].name}: ${c.c} crist. ${c.m} moedas` : t >= 6 ? 'Já é o melhor!' : 'Máximo por enquanto', b.x + 26, b.y + 22 + d, '#fff6c0', 'rgba(20,16,24,0.6)');
          });
          UI.iconButton(ctx, exit, UI.icon('fugir'), 'Sair');
          ctx.restore();
          Gfx.Particles.draw(ctx);
          UI.drawToasts(ctx);
        },
      };
      Engine.push(sc);
    });
  }

  window.Menu = { create, shop, forge };
})();
