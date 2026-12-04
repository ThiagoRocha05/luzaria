// Mundo: estado do jogo, registro de telas, cena de exploração, entidades e API de roteiro.
(function () {
  const TS = Tiles.TS, COLS = Tiles.COLS, ROWS = Tiles.ROWS, W = Engine.W, H = Engine.H;
  const OY = 8; // faixa do HUD
  const SCREENS = {};
  const REGIONS = {};
  const DIRS = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
  const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const NPC_PITCH = { vovo: 0.9, galinha: 1.5, pipoca: 1.6, sapo_gugu: 0.8, esquilo: 1.6, espelho: 0.7, raposa: 1.4, chuvisca: 1.2 };

  // ---------- Estado global ----------
  const Game = {
    slot: 0, p: null, settings: Object.assign({ voice: true, music: true, sfx: true, diff: 'normal' }, Save.settings()),
    newPlayer(look, gender, name) {
      return {
        v: 1, name, gender, look, level: 1, xp: 0, hp: 30, coins: 10, crystals: 0, hearts: 0, kindness: 0,
        equip: { arma: null, elmo: null, peitoral: null, braceletes: null, botas: null, escudo: null },
        inv: [], bag: { maca: 2 }, keys: {}, skills: [], skillSlots: [], abilities: {}, flags: {}, album: {},
        screen: 'casa_vovo:0,0', x: 11, y: 7, dir: 'down', respawn: { screen: 'casa_vovo:0,0', x: 11, y: 7 }, playTime: 0, losses: {},
      };
    },
    stats() {
      const P = this.p, b = Data.baseStats(P.level);
      const s = { maxhp: b.maxhp + P.hearts * 5, atk: b.atk, def: b.def, agi: b.agi, elem: null, perks: {}, wtype: 'madeira', block: 0 };
      for (const k in P.equip) {
        const it = P.equip[k]; if (!it) continue;
        s.atk += it.atk || 0; s.def += Math.round((it.def || 0) * 0.7); s.agi += it.agi || 0; s.maxhp += it.hp || 0; s.block += it.block || 0;
        if (it.perk) s.perks[it.perk] = true;
        if (k === 'arma') { s.elem = it.elem; s.wtype = it.type; }
      }
      if (!P.equip.arma) s.atk += 2;
      // aura: todas as peças em ouro ou melhor
      const slots = ['arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo'];
      s.aura = slots.every(k => P.equip[k] && Data.MAT_TIER[P.equip[k].mat] >= 4);
      if (s.aura) { s.atk = Math.round(s.atk * 1.1); s.def = Math.round(s.def * 1.1); }
      return s;
    },
    save() { if (!this.p) return; this.p.savedAt = Date.now(); return Save.write(this.slot, this.p); },
    // salva só quando há uma aventura em andamento (evita ressuscitar um save apagado na tela de escolha)
    saveIfPlaying() { if (this.p && Engine.scenes.includes(World)) this.save(); },
    gainXP(n) {
      const P = this.p, st = this.stats(); if (st.perks.xp) n = Math.round(n * 1.2);
      P.xp += n; const ups = [];
      while (P.xp >= Data.xpToNext(P.level) && P.level < 50) {
        P.xp -= Data.xpToNext(P.level); P.level++;
        const learned = [];
        for (const id in Data.SKILLS) if (Data.SKILLS[id].lvl === P.level && !P.skills.includes(id)) { this.learnSkill(id); learned.push(id); }
        ups.push({ level: P.level, learned });
      }
      if (ups.length) P.hp = this.stats().maxhp;
      return ups;
    },
    // aprende golpe; se as 4 vagas estiverem cheias, troca o de menor custo/poder
    learnSkill(id) {
      const P = this.p; if (!P.skills.includes(id)) P.skills.push(id);
      if (P.skillSlots.includes(id)) return null;
      if (P.skillSlots.length < 4) { P.skillSlots.push(id); return null; }
      const score = k => { const s = Data.SKILLS[k]; return (s.power || 18) * (s.hits || 1) + s.cost * 4; };
      const worst = P.skillSlots.slice().sort((a, b) => score(a) - score(b))[0];
      if (score(worst) >= score(id)) return null;
      P.skillSlots[P.skillSlots.indexOf(worst)] = id; return worst;
    },
    look() { return this.p.look; },
    heroSprite(dir, frame) { return Hero.mapSprite(this.p.look, this.p.equip, dir, frame); },
  };

  // ---------- Registro de regiões/telas ----------
  function region(def, screens) {
    REGIONS[def.id] = Object.assign(REGIONS[def.id] || {}, def);
    for (const id in screens) {
      const s = screens[id];
      s.id = id; s.region = def.id;
      s.biome = s.biome || def.biome; s.music = s.music || def.music;
      s.regionNum = def.num;
      if (s.map.length !== ROWS || s.map.some(r => r.length !== COLS)) console.warn('Mapa com tamanho errado:', id, s.map.map(r => r.length));
      SCREENS[id] = s;
    }
  }
  function neighborId(id, dx, dy) {
    const [area, c] = id.split(':'); const [x, y] = c.split(',').map(Number);
    return `${area}:${x + dx},${y + dy}`;
  }

  // ---------- Vovó na vila do Vale (fala nova depois da 1ª Pedra) ----------
  const VOVO_LINES = ['Que orgulho! Minha Oficina agora mora em toda Fonte.', 'Junte cristais. Eu melhoro suas peças em qualquer Fonte!',
    'Volte sempre, meu bem. A Vovó está torcendo!', 'Cada Pedra traz mais cor. Estou vendo daqui!', 'Lembre de comer. Herói com fome não luta!',
    'Seu avô também era corajoso assim.', 'Quase lá! O sol já está voltando.', 'Ai, que saudade! Me conta tudo depois.'];
  let vovoIcon = null;
  function vovoVillage(id) {
    const P = Game.p; if (id !== 'vale:0,0' || !P.flags.pedra1 || P.flags.final_feliz) return;
    const n = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'].filter(f => P.flags[f]).length;
    const key = 'vovo_vila_' + n; if (P.flags[key]) return; P.flags[key] = true;
    if (!vovoIcon && window.Creatures && Creatures.defs.vovo) {
      const src = (Creatures.portrait && Creatures.portrait('vovo')) || Creatures.map('vovo', 0);
      if (src) { vovoIcon = Gfx.makeCanvas(16, 16); const x = vovoIcon.getContext('2d'), k = Math.min(16 / src.width, 16 / src.height); x.imageSmoothingEnabled = false; x.drawImage(src, Math.round(8 - src.width * k / 2), Math.round(16 - src.height * k), Math.round(src.width * k), Math.round(src.height * k)); }
    }
    setTimeout(() => { UI.toast('Vovó: ' + VOVO_LINES[(n - 1) % VOVO_LINES.length], vovoIcon || UI.icon('coracao'), '#e8a0c8'); if (Game.settings.voice) Voice.say(VOVO_LINES[(n - 1) % VOVO_LINES.length], 0.9, 'fala'); }, 900);
  }

  // ---------- Cena do mundo ----------
  const bakeCache = {};
  function colorLoss() { const P = Game.p; if (!P || P.flags.final_feliz) return 0; const n = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'].filter(f => P.flags[f]).length; return Math.max(0, 0.26 - n * 0.033); }
  function desat(c, k) { if (k <= 0.01) return; const x = c.getContext('2d'); x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = k; x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height); x.restore(); }
  function getBaked(scr) { const k = colorLoss(); const key = scr.id + ':' + k.toFixed(3); if (!bakeCache[key]) { const plan = planScreen(scr); const b = Tiles.bake(Object.assign({}, scr, { map: plan.bakeMap, _busy: plan.objs.concat(plan.hidden ? [plan.hidden] : []) })); desat(b.base, k); desat(b.over, k); bakeCache[key] = b; } return bakeCache[key]; }

  // ---------- Objetos interativos (arbustos, potes, brilhos escondidos) ----------
  // Plano estático por tela, só a partir do mapa: quais '%' viram arbusto/pote vivo, quais 'o' viram pote
  // e onde fica o brilho escondido. Nada que possa abrir caminho novo vira quebrável (checagem de conectividade).
  const N = COLS * ROWS;
  const ENT_SOLID = new Set(['C', 'S', 'F', 'B', 'b', 'I', 'L', 'K', 'R', 'M', 'Z', '*']);
  const REMOVABLE = new Set(['%', 'o', 'x', 'k', 'I', 'b', 'B', 'K']);
  const lab = new Int16Array(N), stk = new Int16Array(N), occ = new Uint8Array(N);
  function strHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // rotula componentes de chão andável; walk(i) diz se o tile i é andável. Devolve o tamanho de cada componente.
  function label(walk) {
    lab.fill(-1); const sizes = [];
    for (let i = 0; i < N; i++) {
      if (lab[i] >= 0 || !walk(i)) continue;
      const id = sizes.length; let sp = 0, n = 0; stk[sp++] = i; lab[i] = id;
      while (sp) {
        const c = stk[--sp]; n++; const cx = c % COLS, cy = (c / COLS) | 0;
        if (cx > 0 && lab[c - 1] < 0 && walk(c - 1)) { lab[c - 1] = id; stk[sp++] = c - 1; }
        if (cx < COLS - 1 && lab[c + 1] < 0 && walk(c + 1)) { lab[c + 1] = id; stk[sp++] = c + 1; }
        if (cy > 0 && lab[c - COLS] < 0 && walk(c - COLS)) { lab[c - COLS] = id; stk[sp++] = c - COLS; }
        if (cy < ROWS - 1 && lab[c + COLS] < 0 && walk(c + COLS)) { lab[c + COLS] = id; stk[sp++] = c + COLS; }
      }
      sizes.push(n);
    }
    return sizes;
  }
  // tirar o objeto de (x,y) não liga dois pedaços que estavam separados?
  function sameSide(x, y) {
    let first = -2;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const l = lab[ny * COLS + nx]; if (l < 0) continue;
      if (first === -2) first = l; else if (l !== first) return false;
    }
    return true;
  }
  const plans = {};
  function planScreen(scr) {
    if (plans[scr.id]) return plans[scr.id];
    const map = scr.map, sd = strHash(scr.id);
    const indoor = /^(casa|caverna|grutas|masmorra)/.test(scr.biome);
    const hasZ = map.some(r => r.indexOf('Z') >= 0);
    occ.fill(0);
    (scr.npcs || []).forEach(n => { if (n.x >= 0 && n.y >= 0 && n.x < COLS && n.y < ROWS) occ[n.y * COLS + n.x] = 1; });
    (scr.deco || []).forEach(d => { if (d.solid !== false && d.x >= 0 && d.y >= 0 && d.x < COLS && d.y < ROWS) occ[d.y * COLS + d.x] = 1; });
    const chAt = i => map[(i / COLS) | 0][i % COLS];
    const sizes = label(i => { const ch = chAt(i); return !occ[i] && !Tiles.SOLID.has(ch) && !ENT_SOLID.has(ch); });
    const isolated = (x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = map[y + dy]; const ch = r && r[x + dx]; if (ch && REMOVABLE.has(ch)) return false; } return true; };
    const objs = [], rows = map.map(r => r.split(''));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const ch = map[y][x]; if (ch !== '%' && ch !== 'o') continue;
      const hv = hash(x, y, sd % 9973), safe = !hasZ && isolated(x, y) && sameSide(x, y);
      if (ch === '%') { objs.push({ x, y, kind: indoor && safe && hv < 0.5 ? 'pot' : 'bush', cut: !hasZ }); rows[y][x] = '.'; }
      else if (safe && !scr.puzzle && hv < (indoor || scr.safe ? 0.5 : 0.26)) { objs.push({ x, y, kind: 'pot', cut: true }); rows[y][x] = '.'; }
    }
    // brilho escondido: só em parte das telas de aventura, num chão do maior pedaço andável
    let hidden = null;
    if (!scr.safe && scr.biome !== 'casa' && sd % 100 < 45 && sizes.length) {
      let big = 0; for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[big]) big = i;
      const busy = new Set(); (scr.warps || []).forEach(w => busy.add(w.x + ',' + w.y)); (scr.enemies || []).forEach(e => busy.add(e.x + ',' + e.y));
      (scr.triggers || []).forEach(t => { for (let yy = t.y; yy < t.y + (t.h || 1); yy++) for (let xx = t.x; xx < t.x + (t.w || 1); xx++) busy.add(xx + ',' + yy); });
      const cand = [];
      for (let y = 2; y < ROWS - 2; y++) for (let x = 2; x < COLS - 2; x++) { const ch = map[y][x]; if ((ch === '.' || ch === ':' || ch === ',') && lab[y * COLS + x] === big && !busy.has(x + ',' + y)) cand.push([x, y]); }
      if (cand.length) { const c = cand[(sd >>> 7) % cand.length]; hidden = { x: c[0], y: c[1] }; }
    }
    return (plans[scr.id] = { bakeMap: rows.map(r => r.join('')), objs, hidden });
  }

  // bicho fraco: 8 ou mais níveis abaixo da criança (nunca chefe)
  function isWeak(e) { const d = Data.ENEMIES[e.type]; return !!Game.p && Game.p.level >= e.lvl + 8 && !(d && d.boss); }

  const World = {
    scr: null, baked: null, ents: [], player: null, busy: false, idle: 0, trail: [], ambient: [],
    transition: null, spiral: null, hintShown: {}, modTiles: null,
    touchRole: p => UI.worldTouchRole(p),
    enter() {},
    resume() { Audio.play(this.scr.music); },
    // carrega uma tela
    load(id, x, y, dir) {
      const scr = SCREENS[id];
      if (!scr) { console.error('Tela inexistente', id); return; }
      this.scr = scr; this.baked = getBaked(scr);
      this.map = planScreen(scr).bakeMap.map(r => r.split(''));
      const P = Game.p; P.screen = id; P.x = x; P.y = y; if (dir) P.dir = dir;
      P.visited = P.visited || {}; P.visited[scr.region] = true;
      this.player = { x, y, px: x * TS, py: y * TS, dir: P.dir, moving: false, frame: 0, anim: 0, jump: 0, swing: 0, inv: 0, slide: null };
      this.trail = []; for (let i = 0; i < 4; i++) this.trail.push({ x, y, dir: P.dir });
      // espinhos já cortados continuam cortados
      let cut = false; for (const k in P.flags) if (k.startsWith('cut:' + id + ':')) { const [cx, cy] = k.split(':').pop().split(',').map(Number); if (this.map[cy] && this.map[cy][cx] === 'x') { this.map[cy][cx] = '.'; cut = true; } }
      if (cut) { const b = Tiles.bake(Object.assign({}, scr, { map: this.map.map(r => r.join('')) })); desat(b.base, colorLoss()); desat(b.over, colorLoss()); this.baked = b; }
      this.buildEntities();
      this.setupFx();
      Audio.play(scr.music);
      if (scr.respawn !== false && scr.safe) P.respawn = { screen: id, x, y };
      this.entry = { screen: id, x, y };
      Game.save();
      if (scr.onEnter) this.run(scr.onEnter);
      vovoVillage(id);
      this.idle = 0;
      if (scr.name && scr.name !== this.lastName) { this.banner = { text: UI.fmt(scr.name), t: 0 }; this.lastName = scr.name; }
    },
    buildEntities() {
      const scr = this.scr, P = Game.p; const ents = [];
      const at = scr.at || {};
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const ch = this.map[y][x], key = x + ',' + y, extra = at[key] || {};
        const mk = (o) => { ents.push(Object.assign({ x, y, px: x * TS, py: y * TS }, o, extra)); this.map[y][x] = o.floor || '.'; };
        switch (ch) {
          case 'C': { const flag = extra.flag || `chest:${scr.id}:${key}`; mk({ kind: 'chest', solid: true, open: !!P.flags[flag], flag, big: !!extra.big }); break; }
          case 'S': mk({ kind: 'sign', solid: true, text: extra.text || '...' }); break;
          case 'F': mk({ kind: 'fountain', solid: true }); break;
          case 'B': mk({ kind: 'block', heavy: true, solid: true }); break;
          case 'b': mk({ kind: 'block', heavy: false, solid: true }); break;
          case 'I': mk({ kind: 'ice', solid: true }); break;
          case '_': mk({ kind: 'plate', solid: false, pressed: false }); break;
          case 'L': mk({ kind: 'lever', solid: true, on: false }); break;
          case 'K': { const flag = extra.flag || `door:${scr.id}:${key}`; if (!P.flags[flag]) mk({ kind: 'lockdoor', solid: true, flag, big: !!extra.big }); else this.map[y][x] = ','; break; }
          case 'R': mk({ kind: 'torch', solid: true, lit: !!extra.lit }); break;
          case 'u': mk({ kind: 'sunflower', solid: false, pressed: false }); break;
          case 'M': mk({ kind: 'mirror', solid: true, orient: extra.orient || '/' }); break;
          case 'Z': mk({ kind: 'emitter', solid: true, dir: extra.dir || 'right' }); break;
          case '*': mk({ kind: 'crystal', solid: true, lit: false }); break;
          case '$': { const flag = extra.flag || `pick:${scr.id}:${key}`; if (!P.flags[flag]) mk({ kind: 'pickup', solid: false, item: extra.item || 'cristal', flag }); else this.map[y][x] = '.'; break; }
        }
      }
      (scr.npcs || []).forEach(n => { if (n.if && !n.if(P)) return; ents.push(Object.assign({ kind: 'npc', solid: true, px: n.x * TS, py: n.y * TS, dir: n.dir || 'down', anim: Math.random() * 10 }, n)); });
      const lvlBoost = 0;
      (scr.enemies || []).forEach((e, i) => {
        if (e.if && !e.if(P)) return;
        const def = Data.ENEMIES[e.type]; const lvl = (e.lvl || def.lvl) + lvlBoost;
        ents.push({ kind: 'enemy', type: e.type, lvl, group: e.group, x: e.x, y: e.y, px: e.x * TS, py: e.y * TS, dir: 'down', solid: true, t: Math.random(), cool: 1 + Math.random(), hidden: this.map[e.y][e.x] === '"', stun: 0, anim: Math.random() * 10, home: { x: e.x, y: e.y }, bh: def.boss ? 'chefe' : (def.behavior || 'patrulheiro'), idle: def.idle, golden: !def.boss && !Data.isBossLike(e.type) && Math.random() < 1 / 40, sleeping: !def.boss && def.behavior === 'dorminhoco', amb: !def.boss && def.behavior === 'emboscada' ? 'hide' : null, disg: /deserto|vulcao|picos|grutas|caverna|torre|masmorra/.test(scr.biome || '') || (strHash(e.type) & 1) ? 'pedra' : 'planta', pd: null });
      });
      (scr.deco || []).forEach(d => ents.push(Object.assign({ kind: 'deco', solid: d.solid !== false, px: d.x * TS, py: d.y * TS, breakable: d.type === 'pot' && d.solid !== false }, d)));
      // arbustos e potes vivos (renascem a cada visita) e o brilho escondido (fica achado para sempre)
      const plan = planScreen(scr);
      for (const o of plan.objs) ents.push({ kind: o.kind, x: o.x, y: o.y, px: o.x * TS, py: o.y * TS, solid: true, cut: o.cut, shake: 0 });
      if (plan.hidden) { const flag = 'hid:' + scr.id; if (!P.flags[flag]) ents.push({ kind: 'hidden', x: plan.hidden.x, y: plan.hidden.y, px: plan.hidden.x * TS, py: plan.hidden.y * TS, solid: false, flag, ph: Math.random() * 6 }); }
      this.ents = ents; this.pressOrder = [];
      this.computeBeam();
    },
    // raios de sol refletidos por espelhos até cristais
    computeBeam() {
      this.beams = [];
      const crystals = this.ents.filter(e => e.kind === 'crystal');
      const before = crystals.map(c => c.lit);
      crystals.forEach(c => { c.lit = false; });
      const D = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
      for (const em of this.ents.filter(e => e.kind === 'emitter')) {
        let x = em.x, y = em.y, d = em.dir, seg = [[x, y]], steps = 0;
        while (steps++ < 80) {
          x += D[d][0]; y += D[d][1];
          const ch = this.tileAt(x, y);
          if (ch === null) { seg.push([x, y]); break; }
          const e = this.entAt(x, y, o => !o.dead && o.solid && o.kind !== 'enemy' && o.kind !== 'npc');
          if (e && e.kind === 'mirror') {
            seg.push([x, y]);
            const o = e.orient;
            d = o === '/' ? { right: 'up', up: 'right', left: 'down', down: 'left' }[d] : { right: 'down', down: 'right', left: 'up', up: 'left' }[d];
            continue;
          }
          if (e && e.kind === 'crystal') { e.lit = true; seg.push([x, y]); break; }
          if (e || (Tiles.SOLID.has(ch) && ch !== '~' && ch !== 'g' && ch !== 'h' && ch !== 'w')) { seg.push([x - D[d][0] * 0.5, y - D[d][1] * 0.5]); break; }
        }
        this.beams.push(seg);
      }
      if (crystals.some((c, i) => c.lit && !before[i])) { Audio.sfx('star'); this.checkPuzzle && this.scr && this.checkPuzzle(); }
    },
    drawBeams(ctx, ox, Y) {
      if (!this.beams || !this.beams.length) return;
      const t = Engine.t;
      for (const seg of this.beams) {
        for (const [w, c] of [[5, 'rgba(255,216,74,0.25)'], [3, 'rgba(255,230,120,0.6)'], [1, '#fffbe0']]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          seg.forEach(([x, y], i) => { const px = x * TS + 8 + ox, py = y * TS + 8 + Y; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
          ctx.stroke();
        }
        const [lx, ly] = seg[seg.length - 1];
        if (Math.floor(t * 10) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(lx * TS + 7 + ox, ly * TS + 7 + Y, 2, 2); }
      }
    },
    tileAt(x, y) { if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null; return this.map[y][x]; },
    entAt(x, y, filter) { return this.ents.find(e => e.x === x && e.y === y && (!filter || filter(e))); },
    blocked(x, y, forEnemy) {
      const ch = this.tileAt(x, y);
      if (ch === null) return !forEnemy ? false : true;
      if (ch === 'w' && !forEnemy && Game.p.abilities.patinar) { /* gelo fino com patins */ }
      else if (Tiles.SOLID.has(ch)) return true;
      if (forEnemy && (ch === 'D' || ch === '^')) return true;
      if (this.entAt(x, y, e => e.solid && !e.dead)) return true;
      return false;
    },
    run(fn) {
      this.busy = true; this.scripts = (this.scripts || 0) + 1;
      return Promise.resolve().then(() => fn(API, this)).catch(e => console.error(e)).finally(() => { this.scripts--; if (this.scripts <= 0) { this.scripts = 0; this.busy = false; } });
    },
    update() {
      if (!this.scr) return;
      const P = Game.p; P.playTime += 1 / 60;
      Gfx.Particles.update();
      this.updateAmbient();
      this.updateFx();
      this.trackPad();
      if (this.banner) { this.banner.t++; if (this.banner.t > 150) this.banner = null; }
      if (this.transition) { this.transition.t += 1 / 24; if (this.transition.t >= 1) this.transition = null; return; }
      if (this.spiral) { this.spiral.t++; if (this.spiral.t >= 50) { const s = this.spiral; this.spiral = null; s.done(); } return; }
      const pl = this.player;
      if (pl.inv > 0) pl.inv--;
      this.updateEnemies();
      this.ents.forEach(e => { if (e.kind === 'npc') { e.anim += 1 / 60; if (e.wander && !this.busy) this.wanderNpc(e); } });
      this.updateDrops();
      if (this.busy) return;
      if (Input.pressed('menu')) { Audio.sfx('ok'); Engine.push(Menu.create()); return; }
      this.updatePlayer();
      // dica do Pipoca
      this.idle += 1 / 60;
      if (this.idle > 45 && P.flags.pipoca && this.scr.hint && !this.hintShown[this.scr.id]) {
        this.hintShown[this.scr.id] = true; this.idle = 0;
        this.run(async G => { await G.pipoca(this.scr.hint); });
      }
      if (this.scr.onUpdate) this.scr.onUpdate(API, this);
    },
    updatePlayer() {
      const pl = this.player, P = Game.p;
      if (pl.swing > 0) pl.swing--;
      // correr: segurar B (teclado ou botão), arrastar o direcional até a borda ou toque duplo nele.
      // O passo continua de tile em tile (4 px por quadro divide 16), então nada é atravessado.
      const pad = Input.pad;
      pl.run = Input.held('b') || this.runLatch || (pad.active && pad.dx * pad.dx + pad.dy * pad.dy > 24 * 24);
      if (pl.moving) {
        const running = pl.run && !pl.jump && !pl.slide;
        const sp = pl.jump > 0 ? 2 : (pl.slide ? 3 : running ? 4 : 2);
        const tx = pl.x * TS, ty = pl.y * TS;
        pl.px += Math.sign(tx - pl.px) * Math.min(sp, Math.abs(tx - pl.px));
        pl.py += Math.sign(ty - pl.py) * Math.min(sp, Math.abs(ty - pl.py));
        pl.anim += 1; pl.idleT = 0;
        if (pl.anim % (running ? 5 : 8) === 0) { pl.frame = (pl.frame + 1) % 4; if (pl.frame % 2 === 1 && !pl.jump) Audio.sfx('step'); }
        if (running && pl.anim % 4 === 0) this.dust(pl);
        if (pl.jump > 0) pl.jump++;
        if (pl.px === tx && pl.py === ty) { pl.moving = false; pl.jump = 0; this.arrive(); }
        return;
      }
      pl.idleT = (pl.idleT || 0) + 1;
      if (pl.slide) { // gelo: continua deslizando
        if (!this.tryMove(pl.slide.dx, pl.slide.dy, true)) pl.slide = null;
        return;
      }
      const dirs = DIRS;
      let moved = false; if (!this.anyDir()) pl.bumpT = 0;
      for (const [d, dx, dy] of dirs) {
        if (Input.held(d)) {
          this.idle = 0;
          if (pl.dir !== d) { pl.dir = d; P.dir = d; }
          moved = this.tryMove(dx, dy);
          if (!moved) { pl.bumpT = (pl.bumpT || 0) + 1; if (pl.bumpT === 1) Audio.sfx('bump'); if (pl.bumpT > 20) pl.bumpT = 0; }
          break;
        }
      }
      if (!moved) pl.frame = 0;
      if (Input.pressed('a')) { this.idle = 0; this.interact(); }
      // segurar B por 1,5 s parado (sem direção) reinicia os blocos da tela (puzzle travado)
      if (Input.held('b') && !moved && !this.anyDir() && this.ents.some(e => e.kind === 'block')) { this.holdB = (this.holdB || 0) + 1; if (this.holdB === 90) { this.holdB = 0; this.resetBlocks(); } } else this.holdB = 0;
      if (this.idle > 25 && !this.hintShown['b' + this.scr.id] && P.flags.pipoca && this.ents.some(e => e.kind === 'block') && this.scr.puzzle && !P.flags['solved:' + this.scr.id]) {
        this.hintShown['b' + this.scr.id] = true; this.run(async G => { await G.pipoca('Pedra travou? Segure o botão B para recomeçar!'); });
      }
    },
    anyDir() { return Input.held('up') || Input.held('down') || Input.held('left') || Input.held('right'); },
    // toque duplo no direcional liga a corrida até soltar
    trackPad() {
      const pad = Input.pad, now = Engine.t;
      if (pad.active && !this._padWas) { if (now - (this._padUpAt || -9) < 0.3 && (this._padUpAt || 0) - (this._padDownAt || -9) < 0.3) this.runLatch = true; this._padDownAt = now; }
      if (!pad.active && this._padWas) { this._padUpAt = now; this.runLatch = false; }
      this._padWas = pad.active;
    },
    dust(pl) {
      const B = this.baked.B, c = B.p[3], d = DV[pl.dir];
      for (let i = 0; i < 2; i++) Gfx.Particles.add({ x: pl.px + 8 - d[0] * 4 + (Math.random() - 0.5) * 6, y: pl.py + OY + 14 - d[1] * 2, vx: -d[0] * 0.4 + (Math.random() - 0.5) * 0.4, vy: -0.25 - Math.random() * 0.3, life: 14 + Math.random() * 8, color: i ? '#f4ecdc' : c, size: 2, drag: 0.9 });
    },
    resetBlocks() {
      const scr = this.scr, map = scr.map;
      const fresh = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const ch = map[y][x]; if (ch === 'b' || ch === 'B') fresh.push({ x, y, heavy: ch === 'B' }); }
      this.ents = this.ents.filter(e => e.kind !== 'block');
      const at = scr.at || {};
      fresh.forEach(f => { this.ents.push(Object.assign({ kind: 'block', solid: true, x: f.x, y: f.y, px: f.x * TS, py: f.y * TS, heavy: f.heavy }, at[f.x + ',' + f.y] || {})); });
      Audio.sfx('puzzle'); Engine.flash = 0.3; this.checkPlates(); this.computeBeam();
    },
    tryMove(dx, dy, sliding) {
      const pl = this.player, P = Game.p;
      const nx = pl.x + dx, ny = pl.y + dy;
      // saída pela borda
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
        const dd = { '-1,0': [-1, 0], '1,0': [1, 0], '0,-1': [0, -1], '0,1': [0, 1] }[dx + ',' + dy];
        const ex = this.scr.exits && this.scr.exits[dx < 0 ? 'w' : dx > 0 ? 'e' : dy < 0 ? 'n' : 's'];
        const nid = ex || neighborId(this.scr.id, dd[0], dd[1]);
        if (SCREENS[nid]) { this.changeScreen(nid, dx, dy); return true; }
        return false;
      }
      const ch = this.tileAt(nx, ny);
      // pular cerca ou buraco
      if ((ch === 'h' || ch === 'g') && P.abilities.pular) {
        const lx = nx + dx, ly = ny + dy;
        const land = this.tileAt(lx, ly);
        if (land !== null && !this.blocked(lx, ly) && land !== 'g' && land !== 'h') {
          pl.x = lx; pl.y = ly; pl.moving = true; pl.jump = 1; Audio.sfx('ok');
          return true;
        }
      }
      if ((ch === 'h' || ch === 'g') && !P.abilities.pular && !this.hintShown['pular' + this.scr.id]) {
        this.hintShown['pular' + this.scr.id] = true;
        if (P.flags.pipoca) this.run(async G => { await G.pipoca(ch === 'h' ? 'Essa cerca é alta. Um dia a gente pula!' : 'Que buraco! Precisamos de pernas de mola.'); });
      }
      const ent = this.entAt(nx, ny, e => e.solid && !e.dead);
      if (ent && ent.kind === 'block') { if (this.push(ent, dx, dy)) { pl.x = nx; pl.y = ny; pl.moving = true; return true; } return false; }
      if (ent && ent.kind === 'enemy') { this.encounter(ent, false); return false; }
      if (this.blocked(nx, ny)) return false;
      pl.x = nx; pl.y = ny; pl.moving = true;
      if (sliding) pl.slide = { dx, dy };
      return true;
    },
    arrive() {
      const pl = this.player, P = Game.p;
      P.x = pl.x; P.y = pl.y;
      this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir }); this.trail.length = 6;
      const ch = this.tileAt(pl.x, pl.y);
      if (ch === 'i' && !P.abilities.patinar) { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pl.dir]; pl.slide = { dx: d[0], dy: d[1] }; }
      else pl.slide = null;
      // gatilhos
      const warp = (this.scr.warps || []).find(w => w.x === pl.x && w.y === pl.y);
      if (warp) { Audio.sfx('door'); this.fadeTo(warp.to, warp.tx, warp.ty, warp.dir); return; }
      const pk = this.entAt(pl.x, pl.y, e => e.kind === 'pickup');
      if (pk) { this.ents.splice(this.ents.indexOf(pk), 1); P.flags[pk.flag] = true; this.run(async G => { await G.give(pk.item); }); }
      const sf = this.entAt(pl.x, pl.y, e => e.kind === 'sunflower');
      if (sf && !sf.pressed) { sf.pressed = true; this.pressOrder.push(sf.id); Audio.sfx('star'); this.checkPuzzle(); }
      this.checkPlates();
      this.stepSurprises(pl);
      for (const t of (this.scr.triggers || [])) {
        if (pl.x >= t.x && pl.x < t.x + (t.w || 1) && pl.y >= t.y && pl.y < t.y + (t.h || 1)) {
          if (t.once && P.flags[t.once]) continue;
          if (t.if && !t.if(P)) continue;
          if (t.once) P.flags[t.once] = true;
          this.run(t.run); break;
        }
      }
      // inimigos visíveis na grama
      this.ents.forEach(e => { if (e.kind === 'enemy' && e.hidden && Math.abs(e.x - pl.x) + Math.abs(e.y - pl.y) <= 3) { e.hidden = false; e.pop = 30; Audio.sfx('cursor'); } });
    },
    push(b, dx, dy) {
      const P = Game.p;
      if (b.heavy && !P.abilities.empurrar) {
        if (!this.hintShown['push' + this.scr.id]) { this.hintShown['push' + this.scr.id] = true; if (P.flags.pipoca) this.run(async G => { await G.pipoca('Essa pedra é pesada demais! Precisamos de força.'); }); }
        return false;
      }
      const nx = b.x + dx, ny = b.y + dy;
      const ch = this.tileAt(nx, ny);
      if (ch === null || this.blocked(nx, ny) || ch === 'D' || ch === '^') {
        if (ch === 'g') { // empurra no buraco: vira chão
          b.x = nx; b.y = ny; b.dead = true; this.map[ny][nx] = '.'; this.ents.splice(this.ents.indexOf(b), 1); Audio.sfx('push'); Audio.sfx('puzzle'); return true;
        }
        return false;
      }
      b.x = nx; b.y = ny; Audio.sfx('push');
      Tween.to(b, { px: nx * TS, py: ny * TS }, 0.14, 'linear', () => { this.checkPlates(); this.computeBeam(); });
      return true;
    },
    checkPlates() {
      const pl = this.player;
      let changed = false;
      this.ents.filter(e => e.kind === 'plate').forEach(p => {
        const on = this.ents.some(e => e.kind === 'block' && e.x === p.x && e.y === p.y) || (pl.x === p.x && pl.y === p.y && !p.blockOnly);
        if (on !== p.pressed) { p.pressed = on; changed = true; if (on) Audio.sfx('cursor'); }
      });
      if (changed) this.checkPuzzle();
    },
    checkPuzzle() {
      const scr = this.scr, P = Game.p;
      if (!scr.puzzle) return;
      const flag = 'solved:' + scr.id;
      if (P.flags[flag] && !scr.puzzleRepeat) return;
      const r = scr.puzzle(API, this);
      if (r === true) { P.flags[flag] = true; Audio.sfx('puzzle'); if (scr.onSolve) this.run(scr.onSolve); }
      else if (r === 'reset') { this.ents.forEach(e => { if (e.kind === 'sunflower') e.pressed = false; }); this.pressOrder = []; Audio.sfx('miss'); if (P.flags.pipoca && !this.busy) this.run(async G => { await G.pipoca('Ops, ordem errada! Vamos começar de novo.'); }); }
    },
    interact() {
      const pl = this.player, P = Game.p;
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pl.dir];
      const fx = pl.x + d[0], fy = pl.y + d[1];
      const e = this.entAt(fx, fy, e => !e.dead && e.kind !== 'plate' && e.kind !== 'sunflower' && e.kind !== 'pickup' && e.kind !== 'drop' && e.kind !== 'hidden');
      if (e) {
        if (e.kind === 'bush') { this.swing(); this.hitBush(e); return; }
        if (e.kind === 'pot' || (e.kind === 'deco' && e.breakable)) { this.swing(); this.breakPot(e); return; }
        if (e.kind === 'npc') {
          const back = { up: 'down', down: 'up', left: 'right', right: 'left' };
          const old = e.dir; if (!e.fixed) e.dir = back[pl.dir];
          this.run(async G => { if (e.talk) await e.talk(G, e); else if (e.lines) for (const l of e.lines) await G.say(e.name, l, e); e.dir = e.fixedDir || old; });
          return;
        }
        if (e.kind === 'sign') { this.run(async G => { await G.say(null, e.text, { color: '#a87a48' }); }); return; }
        if (e.kind === 'chest' && !e.open) { this.openChest(e); return; }
        if (e.kind === 'fountain') { this.run(async G => { await G.fountain(); }); return; }
        if (e.kind === 'mirror') {
          if (P.abilities.refletir) { e.orient = e.orient === '/' ? '\\' : '/'; Audio.sfx('block'); this.computeBeam(); }
          else if (P.flags.pipoca) this.run(async G => { await G.pipoca('Um espelho antigo! Precisa de algo que reflete o sol.'); });
          return;
        }
        if (e.kind === 'lever') { e.on = !e.on; Audio.sfx('door'); this.checkPuzzle(); return; }
        if (e.kind === 'lockdoor') { this.run(async G => { await G.unlock(e); }); return; }
        if (e.kind === 'torch' && !e.lit) {
          if (P.abilities.fogo) { e.lit = true; Audio.sfx('fire'); Gfx.Particles.burst(e.px + 8, e.py + OY + 2, 10, { colors: ['#ffe060', '#ff9a2a', '#e84a1a'], speed: 1, g: -0.05, life: 25 }); this.checkPuzzle(); }
          else if (P.flags.pipoca) this.run(async G => { await G.pipoca('Uma tocha apagada. Se eu soubesse cuspir fogo...'); });
          return;
        }
        if (e.kind === 'ice') {
          if (P.abilities.fogo) { this.run(async G => { Audio.sfx('fire'); Gfx.Particles.burst(e.px + 8, e.py + OY + 8, 20, { colors: ['#ffffff', '#b0f0ff', '#ff9a2a'], speed: 1.5, life: 30 }); await G.wait(0.4); this.ents.splice(this.ents.indexOf(e), 1); this.computeBeam(); }); }
          else if (P.flags.pipoca) this.run(async G => { await G.pipoca('Gelo duro! Fogo derreteria isso.'); });
          return;
        }
      }
      const ch = this.tileAt(fx, fy);
      if (ch === 'k') {
        this.swing();
        if (P.abilities.quebrar) { this.map[fy][fx] = '.'; Audio.sfx('crit'); Engine.shake = 5; Gfx.Particles.burst(fx * TS + 8, fy * TS + OY + 8, 22, { colors: ['#8ae8ff', '#c8a0ff', '#ffffff', '#5a5078'], speed: 2, g: 0.1, life: 35, size: 2 }); this.redrawTile(fx, fy); this.computeBeam(); }
        else if (P.flags.pipoca && !this.hintShown['k' + this.scr.id]) { this.hintShown['k' + this.scr.id] = true; this.run(async G => { await G.pipoca('Essa parede está rachada! Algo bem forte quebraria.'); }); }
        return;
      }
      if (ch === 'x') {
        if (P.abilities.cortar) { this.swing(); this.map[fy][fx] = '.'; P.flags['cut:' + this.scr.id + ':' + fx + ',' + fy] = true; Audio.sfx('leaf'); Gfx.Particles.burst(fx * TS + 8, fy * TS + OY + 8, 16, { colors: ['#9a4aaa', '#c87ad0', '#6a2a7a'], speed: 1.6, g: 0.08, life: 30 }); this.redrawTile(fx, fy); }
        else { this.swing(); if (P.flags.pipoca && !this.hintShown['cut' + this.scr.id]) { this.hintShown['cut' + this.scr.id] = true; this.run(async G => { await G.pipoca('Espinhos roxos! A espada de madeira não corta isso.'); }); } }
        return;
      }
      this.swing();
    },
    // ---- Arbustos, potes, grama e brilhos ----
    // pode tirar este objeto sem abrir caminho novo? (checa com o estado atual da tela)
    canRemove(t) {
      occ.fill(0);
      for (const e of this.ents) if (e.solid && !e.dead && e.kind !== 'enemy' && e.x >= 0 && e.y >= 0 && e.x < COLS && e.y < ROWS) occ[e.y * COLS + e.x] = 1;
      occ[t.y * COLS + t.x] = 1; // o próprio objeto ainda bloqueia
      const m = this.map;
      label(i => { const ch = m[(i / COLS) | 0][i % COLS]; return !occ[i] && !Tiles.SOLID.has(ch); });
      return sameSide(t.x, t.y);
    },
    removeEnt(e) { const i = this.ents.indexOf(e); if (i >= 0) this.ents.splice(i, 1); e.dead = true; },
    hitBush(e) {
      const P = Game.p, cx = e.px + 8, cy = e.py + OY + 8, B = this.baked.B;
      if (P.abilities.cortar && e.cut && this.canRemove(e)) {
        this.removeEnt(e); Audio.sfx('leaf');
        Gfx.Particles.burst(cx, cy, 14, { colors: [B.g[1], B.g[2], B.g[3]], speed: 1.5, g: 0.06, life: 30, size: 2 });
        this.dropLoot(e.x, e.y, 'bush');
        return;
      }
      e.shake = 16; Audio.sfx('leaf');
      Gfx.Particles.burst(cx, cy - 4, 3, { colors: [B.g[2], B.g[3]], speed: 0.8, g: 0.04, life: 30 });
      if (!P.abilities.cortar && P.flags.pipoca && !this.hintShown.bushcut) { this.hintShown.bushcut = true; this.run(async G => { await G.pipoca('Arbusto fofinho! Com uma espada afiada, dá para cortar.'); }); }
    },
    breakPot(e) {
      const cx = e.px + 8, cy = e.py + OY + 8;
      if (!this.canRemove(e)) { e.shake = 10; Audio.sfx('bump'); return; }
      this.removeEnt(e); Audio.sfx('hit'); Audio.sfx('block'); Engine.shake = Math.max(Engine.shake, 2);
      Gfx.Particles.burst(cx, cy, 12, { colors: ['#a8603e', '#c8845a', '#5a3418', '#f0c090'], speed: 1.8, g: 0.14, life: 28, size: 2 });
      this.dropLoot(e.x, e.y, 'pot');
    },
    // sorteia a recompensa pequena; cristal é raro e no máximo 1 por visita
    dropLoot(x, y, src) {
      const r = Math.random();
      const pCoin = src === 'pot' ? 0.5 : 0.42, pApple = src === 'pot' ? 0.14 : 0.12, pCrys = src === 'pot' ? 0.06 : 0.04;
      if (r < pCrys && !this.crysDropped) { this.crysDropped = true; this.spawnDrop(x, y, x, y, 'cristal', 1); }
      else if (r < pCrys + pApple) this.spawnDrop(x, y, x, y, 'maca', 1);
      else if (r < pCrys + pApple + pCoin) this.spawnDrop(x, y, x, y, 'moedas', src === 'pot' ? 1 + ((Math.random() * 3) | 0) : 1);
    },
    spawnDrop(fx, fy, tx, ty, item, qty, flag) {
      this.ents.push({ kind: 'drop', x: tx, y: ty, px: fx * TS, py: fy * TS, sx: fx * TS, sy: fy * TS, solid: false, item, qty, flag, z: 0, vz: -2.8, t: 0 });
      if (item === 'cristal') Audio.sfx('star');
    },
    updateDrops() {
      const pl = this.player; if (!pl) return;
      for (let i = this.ents.length - 1; i >= 0; i--) {
        const d = this.ents[i]; if (d.kind !== 'drop') continue;
        d.t++;
        if (d.vz !== 0 || d.z < 0) { d.z += d.vz; d.vz += 0.25; if (d.z >= 0) { d.z = 0; d.vz = d.vz > 1 ? -d.vz * 0.4 : 0; if (d.vz) Audio.sfx('cursor'); } }
        const k = Math.min(1, d.t / 22); d.px = d.sx + (d.x * TS - d.sx) * k; d.py = d.sy + (d.y * TS - d.sy) * k;
        if (d.t > 14 && !this.busy && Math.abs(d.px - pl.px) < 11 && Math.abs(d.py - pl.py) < 11) { this.ents.splice(i, 1); this.collect(d); }
      }
    },
    collect(d) {
      const P = Game.p;
      if (d.item === 'moedas') { P.coins += d.qty; UI.toast('+' + d.qty, UI.icon('moeda')); Audio.sfx('star'); }
      else if (d.item === 'maca') { P.bag.maca = (P.bag.maca || 0) + 1; UI.toast('Maçã!', UI.icon('maca')); Audio.sfx('item'); }
      else if (d.item === 'cristal') { P.crystals += d.qty; UI.toast(d.qty > 1 ? '+' + d.qty + ' Cristais!' : 'Um Cristal!', UI.icon('cristal')); Audio.sfx('item'); }
      if (d.flag) P.flags[d.flag] = true;
      Gfx.Particles.burst(d.px + 8, d.py + OY + 6, 8, { colors: ['#fff6a0', '#ffffff', '#ffd84a'], speed: 1.1, g: -0.02, life: 20 });
    },
    // surpresas ao pisar: grama alta pode esconder moeda, flores soltam pétalas, brilho revela tesouro
    stepSurprises(pl) {
      const ch = this.tileAt(pl.x, pl.y), i = pl.y * COLS + pl.x, B = this.baked.B;
      if (ch === '"') {
        Gfx.Particles.burst(pl.px + 8, pl.py + OY + 10, 3, { colors: [B.g[2], B.g[3]], speed: 0.9, g: 0.05, life: 18 });
        if (!this.grassSeen[i]) {
          this.grassSeen[i] = 1;
          if (Math.random() < 0.07) { // a moeda pula para um lado livre
            const d = DV[pl.dir], opts = [[d[1], d[0]], [-d[1], -d[0]], [-d[0], -d[1]]];
            let tx = pl.x, ty = pl.y; for (const [ox, oy] of opts) { const nx = pl.x + ox, ny = pl.y + oy; if (this.tileAt(nx, ny) !== null && !this.blocked(nx, ny)) { tx = nx; ty = ny; break; } }
            this.spawnDrop(pl.x, pl.y, tx, ty, 'moedas', 1); Audio.sfx('cursor');
          }
        }
      } else if (ch === 'f') {
        Gfx.Particles.burst(pl.px + 8, pl.py + OY + 8, 4, { colors: [B.acc[0], B.acc[1], '#ffffff'], speed: 0.9, g: -0.01, life: 34 });
      }
      const h = this.entAt(pl.x, pl.y, e => e.kind === 'hidden');
      if (h) {
        this.removeEnt(h); Audio.sfx('chest');
        Gfx.Particles.burst(h.px + 8, h.py + OY + 8, 16, { colors: ['#fff6a0', '#ffd84a', '#ffffff'], speed: 1.6, g: 0.02, life: 30 });
        if (hash(pl.x, pl.y, strHash(this.scr.id) % 977) < 0.5) this.spawnDrop(h.x, h.y, h.x, h.y, 'cristal', 1, h.flag);
        else this.spawnDrop(h.x, h.y, h.x, h.y, 'moedas', 4 + ((hash(pl.y, pl.x, 7) * 4) | 0), h.flag);
      }
    },
    swing() {
      const pl = this.player; if (pl.swing > 0) return;
      pl.swing = 14; Audio.sfx('cursor');
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pl.dir];
      for (let r = 1; r <= 1; r++) {
        const en = this.entAt(pl.x + d[0] * r, pl.y + d[1] * r, e => e.kind === 'enemy' && !e.dead && !e.hidden && !e.leaving);
        if (en && isWeak(en)) { this.freeWeak(en); return; }
        if (en) { this.encounter(en, true); return; }
      }
    },
    redrawTile(tx, ty) {
      // reassa a tela com o tile modificado
      const mod = Object.assign({}, this.scr, { map: this.map.map(r => r.join('')).map((r, y) => r) });
      // chão sob entidades vira '.'
      this.baked = Tiles.bake(mod); desat(this.baked.base, colorLoss()); desat(this.baked.over, colorLoss());
    },
    openChest(e) {
      const P = Game.p;
      e.open = true; P.flags[e.flag] = true;
      this.run(async G => {
        Audio.sfx('chest');
        Gfx.Particles.burst(e.px + 8, e.py + OY + 4, 14, { colors: ['#ffd84a', '#ffffff', '#ffe8a0'], speed: 1.3, g: 0.03, life: 35 });
        await G.wait(0.3);
        let loot = e.loot;
        if (typeof loot === 'function') loot = loot(G);
        if (!loot) loot = Math.random() < 0.6 ? Data.rollEquip(this.scr.regionNum || 1) : Data.rollConsumable(this.scr.regionNum || 1);
        if (loot === 'equip') loot = Data.rollEquip(this.scr.regionNum || 1, Game.stats().perks.lucky ? 0.1 : 0);
        if (loot === 'equip+') loot = Data.rollEquip(this.scr.regionNum || 1, 0.25);
        await G.give(loot);
      });
    },
    // ---- Inimigos ----
    // tile livre para um bicho parar (sem saídas, bordas, puzzles); fly: passa por água e arbustos baixos
    enemyOk(e, x, y, fly) {
      const ch = this.tileAt(x, y); if (ch === null) return false;
      if (x <= 0 || y <= 0 || x >= COLS - 1 || y >= ROWS - 1) return false;
      if ((this.scr.warps || []).some(w => w.x === x && w.y === y)) return false;
      if ((this.scr.triggers || []).some(t => x >= t.x && x < t.x + (t.w || 1) && y >= t.y && y < t.y + (t.h || 1))) return false;
      const pl = this.player; if (pl && pl.x === x && pl.y === y) return false;
      if (this.ents.some(o => o !== e && !o.dead && o.x === x && o.y === y && !(fly && (o.kind === 'bush')))) return false;
      if (fly) { if (ch === '~' || ch === '%') return true; return !Tiles.SOLID.has(ch) && ch !== 'D' && ch !== '^'; }
      return !this.blocked(x, y, true) && ch !== '~';
    },
    // começa um passo (ou pulo de 2 casas, com arco visual)
    enemyGo(e, nx, ny, jump) {
      e.dir = nx > e.x ? 'right' : nx < e.x ? 'left' : ny > e.y ? 'down' : 'up';
      e.x = nx; e.y = ny; e.moving = true; e.jumping = !!jump; e.jdist = jump ? Math.abs(nx * TS - e.px) + Math.abs(ny * TS - e.py) : 0;
    },
    updateEnemies() {
      const pl = this.player, P = Game.p;
      for (const e of this.ents) {
        if (e.kind !== 'enemy' || e.dead) continue;
        e.anim += 1 / 60;
        if (e.leaving) { // libertado pela espadada: sai pulando e some
          e.leaving--; const k = e.leaving % 12;
          e.px += e.leaveDx * 1.2; e.py = e.leaveY - Math.round(Math.sin(k / 12 * Math.PI) * 6) - (36 - e.leaving) * 0.3;
          if (e.leaving <= 0) { e.dead = true; const i = this.ents.indexOf(e); if (i >= 0) this.ents.splice(i, 1); }
          continue;
        }
        if (e.pop) e.pop--;
        if (e.moving) {
          const tx = e.x * TS, ty = e.y * TS;
          const sp = e.jumping ? 1.6 : e.flee ? 1.5 : 1;
          e.px += Math.sign(tx - e.px) * Math.min(sp, Math.abs(tx - e.px)); e.py += Math.sign(ty - e.py) * Math.min(sp, Math.abs(ty - e.py));
          if (e.jumping) { const rem = Math.abs(tx - e.px) + Math.abs(ty - e.py); e.lift = Math.sin(Math.max(0, Math.min(1, 1 - rem / (e.jdist || 32))) * Math.PI) * 9; }
          if (e.px === tx && e.py === ty) { e.moving = false; e.jumping = false; e.lift = 0; }
          continue;
        }
        if (this.busy) continue;
        const bh = e.bh, puz = !!this.scr.puzzle;
        const dist = Math.abs(e.x - pl.x) + Math.abs(e.y - pl.y);
        // cavador: afunda, fica de montinho, reaparece perto
        if (e.dg) {
          e.dg.t -= 1 / 60;
          if (e.dg.ph === 'sink' && e.dg.t <= 0) { e.dg = { ph: 'under', t: 0.9 + Math.random() * 0.8 }; e.solid = false; }
          else if (e.dg.ph === 'under' && e.dg.t <= 0) {
            const c = [];
            for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = Math.abs(dx) + Math.abs(dy); if (d < 2 || d > 4) continue; const nx = e.x + dx, ny = e.y + dy; if (Math.abs(nx - e.home.x) > 5 || Math.abs(ny - e.home.y) > 4) continue; if (Math.abs(nx - pl.x) + Math.abs(ny - pl.y) < 2) continue; if (this.enemyOk(e, nx, ny, false)) c.push([nx, ny]); }
            if (c.length) { const o = c[(Math.random() * c.length) | 0]; e.x = o[0]; e.y = o[1]; e.px = e.x * TS; e.py = e.y * TS; }
            e.dg = { ph: 'rise', t: 0.35 }; e.solid = true; e.cool = 0.9;
            Gfx.Particles.burst(e.px + 8, e.py + OY + 12, 8, { colors: ['#8a6a44', '#b08a5a'], speed: 0.9, g: 0.08, life: 18 });
          }
          else if (e.dg.ph === 'rise' && e.dg.t <= 0) e.dg = null;
          continue;
        }
        if (e.hidden || bh === 'chefe') { if (bh === 'chefe' && !e.hidden && !e.stun && dist === 1 && !pl.moving && pl.inv <= 0) { this.encounter(e, false); return; } continue; }
        if (e.stun > 0) { e.stun -= 1 / 60; continue; }
        // emboscada: disfarçado até a criança chegar a 2 casas; aí aparece com '!' e pula
        if (e.amb === 'hide') {
          if (isWeak(e)) { if (dist < 5) { e.amb = null; e.pop = 30; } continue; }
          if (dist <= 2 && pl.inv <= 0) { e.amb = 'pop'; e.ambT = 22; e.pop = 28; Audio.sfx('encounter'); }
          continue;
        }
        if (e.amb === 'pop') {
          if (--e.ambT > 0) continue;
          e.amb = null; e.cool = 0.3;
          const c = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [pl.x + d[0], pl.y + d[1]]).filter(t => this.enemyOk(e, t[0], t[1], false) && Math.abs(t[0] - e.x) + Math.abs(t[1] - e.y) <= 3).sort((p, q) => (Math.abs(p[0] - e.x) + Math.abs(p[1] - e.y)) - (Math.abs(q[0] - e.x) + Math.abs(q[1] - e.y)));
          if (c.length) this.enemyGo(e, c[0][0], c[0][1], true);
          continue;
        }
        // dorminhoco: parado com Zzz até a criança chegar a 3 casas
        if (e.sleeping) {
          if (dist <= 3 && pl.inv <= 0) { e.sleeping = false; e.pop = 28; e.cool = 0.5; Audio.sfx('cursor'); }
          else continue;
        } else if (bh === 'dorminhoco' && dist > 8 && !isWeak(e)) { e.sleeping = true; continue; }
        e.cool -= 1 / 60;
        // contato
        if (dist === 1 && !pl.moving && pl.inv <= 0 && (!e.flee || e.cornered) && !e.leaving) {
          if (e.cool < 0.6) { this.encounter(e, false); return; }
        }
        if (e.cool > 0) continue;
        const weak = isWeak(e), fly = bh === 'voador' && !puz;
        const fleeing = dist < (bh === 'timido' ? 6 : 5) && (weak || bh === 'timido');
        e.flee = fleeing; e.cornered = false;
        const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const jumpy = bh === 'saltitante';
        // tenta andar (ou pular 2 casas) na direção dx,dy
        const tryMove = (dx, dy) => {
          if (jumpy && !puz) { const mx = e.x + dx, my = e.y + dy, nx = e.x + dx * 2, ny = e.y + dy * 2; if (this.tileAt(mx, my) !== null && !(mx === pl.x && my === pl.y) && !this.entAt(mx, my, o => o.kind === 'enemy' && o !== e && !o.dead) && this.enemyOk(e, nx, ny, false)) { this.enemyGo(e, nx, ny, true); return true; } }
          const nx = e.x + dx, ny = e.y + dy;
          if (nx === pl.x && ny === pl.y) return false;
          if (this.enemyOk(e, nx, ny, fly)) { this.enemyGo(e, nx, ny, false); return true; }
          return false;
        };
        if (fleeing) {
          const sx = Math.sign(e.x - pl.x), sy = Math.sign(e.y - pl.y);
          const horiz = Math.abs(pl.x - e.x) > Math.abs(pl.y - e.y);
          const order = [horiz ? [sx, 0] : [0, sy], horiz ? [0, sy || (Math.random() < 0.5 ? 1 : -1)] : [sx || (Math.random() < 0.5 ? 1 : -1), 0], horiz ? [0, -(sy || 1)] : [-(sx || 1), 0]].filter(d => d[0] || d[1]);
          let moved = false;
          for (const d of order) if (tryMove(d[0], d[1])) { moved = true; break; }
          e.cool = 0.35 + (jumpy ? 0.25 : 0);
          if (!moved) { e.cool = 0.25; if (bh === 'timido' && !weak && dist <= 2) e.cornered = true; }
          if (bh === 'cavador' && !puz && !e.dg && dist < 3) { e.dg = { ph: 'sink', t: 0.4 }; }
          continue;
        }
        if (bh === 'cavador' && !puz && !e.dg && Math.random() < (dist < 7 ? 0.35 : 0.12)) { e.dg = { ph: 'sink', t: 0.4 }; e.cool = 0.4; continue; }
        if (bh === 'patrulheiro') {
          if (!e.pd) { const h = this.enemyOk(e, e.x + 1, e.y, false) || this.enemyOk(e, e.x - 1, e.y, false); e.pd = h ? [1, 0] : [0, 1]; }
          const far = Math.abs(e.x + e.pd[0] - e.home.x) > 3 || Math.abs(e.y + e.pd[1] - e.home.y) > 3;
          if (far || !tryMove(e.pd[0], e.pd[1])) { e.pd = [-e.pd[0], -e.pd[1]]; if (!far && !tryMove(e.pd[0], e.pd[1])) e.cool = 0.5; }
          if (e.cool <= 0) e.cool = 0.5 + Math.random() * 0.2;
          continue;
        }
        if (bh === 'timido') { // longe da criança vagueia devagar
          if (Math.random() < 0.5) { const d = D4[(Math.random() * 4) | 0]; if (Math.abs(e.x + d[0] - e.home.x) <= 3 && Math.abs(e.y + d[1] - e.home.y) <= 3) tryMove(d[0], d[1]); }
          e.cool = 1.0 + Math.random() * 1.2; continue;
        }
        // saltitante, voador, cavador, dorminhoco acordado, emboscada revelada: perseguem de perto e vagam de longe
        let dx = 0, dy = 0;
        if (dist < 5 && pl.inv <= 0) {
          const sx = Math.sign(pl.x - e.x), sy = Math.sign(pl.y - e.y);
          if (Math.abs(pl.x - e.x) > Math.abs(pl.y - e.y)) dx = sx; else dy = sy;
          e.cool = (jumpy ? 0.9 : 0.55) + Math.random() * 0.3;
          if (dist === 2 && jumpy) { dx = Math.sign(pl.x - e.x); dy = dx ? 0 : Math.sign(pl.y - e.y); }
        } else {
          if (Math.random() < 0.6) { const d = D4[(Math.random() * 4) | 0]; dx = d[0]; dy = d[1]; }
          if (Math.abs(e.x + dx - e.home.x) > 4 || Math.abs(e.y + dy - e.home.y) > 3) { dx = 0; dy = 0; }
          e.cool = (jumpy ? 1.2 : 0.8) + Math.random() * 1.2;
        }
        if (dx || dy) {
          if (e.x + dx === pl.x && e.y + dy === pl.y) { this.encounter(e, false); return; }
          tryMove(dx, dy);
        }
      }
    },
    // espadada num bicho 8+ níveis abaixo: PUF de cores ali mesmo, ele sai pulando, +XP pequeno (k mínimo 0,2)
    freeWeak(e) {
      if (this.busy || this.spiral) return;
      const P = Game.p, pl = this.player;
      e.solid = false; e.flee = false; e.moving = false; e.px = e.x * TS; e.py = e.y * TS;
      e.leaving = 36; e.leaveY = e.py; e.leaveDx = Math.sign(e.x - pl.x) || (Math.random() < 0.5 ? -1 : 1);
      const xp = Data.enemyXP(e.lvl, false, P.level, (Data.ENEMIES[e.type] || {}).region);
      Gfx.Particles.burst(e.px + 8, e.py + OY + 8, 18, { colors: ['#ff8ac8', '#8ae8ff', '#ffe04a', '#9aff8a', '#ffffff'], speed: 1.7, life: 32 });
      Audio.sfx('star'); UI.toast('Libertou! +' + xp + ' XP', UI.icon('estrela'));
      const ups = Game.gainXP(xp); if (ups.length) this.run(async G => { await G.levelUps(ups); });
      P.album[e.type] = (P.album[e.type] || 0) + 1;
      if (e.golden) { P.albumGold = P.albumGold || {}; P.albumGold[e.type] = 1; }
    },
    encounter(e, first) {
      if (this.busy || this.spiral || e.leaving) return;
      this.busy = true;
      Audio.sfx('encounter');
      Audio.stopMusic();
      Engine.flash = 0.8; Engine.flashColor = '#ffffff';
      this.spiral = { t: 0, done: () => {
        const list = [e.type].concat(e.group || []);
        Battle.start(list.map((t, i) => ({ type: t, lvl: e.lvl, golden: i === 0 && !!e.golden })), { first, region: this.scr.regionNum, biome: this.scr.biome }).then(res => {
          this.busy = false;
          this.afterBattle(e, res);
        });
      } };
    },
    afterBattle(e, res) {
      const P = Game.p, pl = this.player;
      Audio.play(this.scr.music);
      if (res === 'win') { e.dead = true; this.ents.splice(this.ents.indexOf(e), 1); pl.inv = 60; }
      else if (res === 'flee') { e.stun = 2.5; pl.inv = 150; }
      else if (res === 'lose') { this.respawn(); }
    },
    respawn(near) {
      const P = Game.p; P.hp = Game.stats().maxhp;
      const r = near && near.screen && SCREENS[near.screen] && !SCREENS[near.screen].safe ? near : P.respawn;
      this.load(r.screen, r.x, r.y, 'down');
      this.run(async G => { await G.say(null, 'Ufa! Você descansou e está pronto para tentar de novo.'.replace('pronto', Game.p.gender === 'menino' ? 'pronto' : 'pronta')); });
    },
    wanderNpc(e) {
      e.wt = (e.wt || 0) - 1 / 60; if (e.wt > 0 || e.moving) { if (e.moving) { const tx = e.x * TS, ty = e.y * TS; e.px += Math.sign(tx - e.px) * 0.5; e.py += Math.sign(ty - e.py) * 0.5; if (Math.abs(e.px - tx) < 0.5 && Math.abs(e.py - ty) < 0.5) { e.px = tx; e.py = ty; e.moving = false; } } return; }
      e.wt = 1.5 + Math.random() * 2;
      const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0];
      const nx = e.x + d[0], ny = e.y + d[1];
      if (Math.abs(nx - e.ox0) > 2 || Math.abs(ny - e.oy0) > 2) return;
      if (e.ox0 == null) { e.ox0 = e.x; e.oy0 = e.y; }
      const pl = this.player;
      if (!this.blocked(nx, ny, true) && !(nx === pl.x && ny === pl.y)) { e.x = nx; e.y = ny; e.moving = true; e.dir = d[0] > 0 ? 'right' : d[0] < 0 ? 'left' : d[1] > 0 ? 'down' : 'up'; }
    },
    // ---- Troca de tela ----
    changeScreen(nid, dx, dy) {
      const pl = this.player;
      const old = { baked: this.baked, scr: this.scr, ents: this.ents };
      let nx = pl.x + dx, ny = pl.y + dy;
      if (dx) nx = dx > 0 ? 0 : COLS - 1; if (dy) ny = dy > 0 ? 0 : ROWS - 1;
      this.load(nid, nx, ny, pl.dir);
      // garante que não nasce dentro de algo sólido
      if (this.blocked(nx, ny)) { for (let k = 1; k < 6; k++) { for (const s of [1, -1]) { const tx = dx ? nx : nx + k * s, ty = dy ? ny : ny + k * s; if (this.tileAt(tx, ty) !== null && !this.blocked(tx, ty)) { this.player.x = tx; this.player.y = ty; this.player.px = tx * TS; this.player.py = ty * TS; k = 99; break; } } } }
      this.transition = { old, dx, dy, t: 0 };
    },
    // porta: íris que fecha na heroína, troca a tela e abre de novo nela (por tempo, igual em 60 ou 120 Hz)
    fadeTo(id, x, y, dir) {
      this.busy = true;
      const f = this.fade = { t: 0, k: 0, id, x, y, dir, start: performance.now(), loaded: false };
      const DUR = 440;
      const step = () => {
        if (this.fade !== f) return;
        f.k = Math.min(1, (performance.now() - f.start) / DUR); f.t = Math.round(f.k * 24);
        if (f.k >= 0.5 && !f.loaded) { f.loaded = true; this.load(id, x, y, dir); }
        if (f.k >= 1) { this.fade = null; this.busy = (this.scripts || 0) > 0; return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    drawIris(ctx) {
      const k = this.fade.k, pl = this.player;
      const cx = Math.round(pl.px + 8), cy = Math.round(pl.py + OY + 4), R = 420;
      const r = k < 0.42 ? R * Math.pow(1 - k / 0.42, 1.6) : k > 0.58 ? R * Math.pow((k - 0.58) / 0.42, 1.6) : 0;
      ctx.fillStyle = '#141018'; ctx.beginPath(); ctx.rect(0, 0, W, H);
      if (r > 0.5) ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fill();
      if (r > 0.5 && r < 60) { ctx.strokeStyle = 'rgba(255,230,140,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r + 1, 0, Math.PI * 2); ctx.stroke(); }
    },
    // ---- Ambiente ----
    updateAmbient() {
      const B = Tiles.BIOMES[this.scr.biome]; if (!B || !B.amb) return;
      const heavy = (B.amb === 'snow' && this.scr.biome === 'picos') || (B.amb === 'ember' && /vulcao/.test(this.scr.biome));
      if (this.ambient.length < (heavy ? 60 : 26) && Math.random() < (heavy ? 0.5 : 0.2)) {
        const a = { x: Math.random() * W, y: Math.random() * H, t: 0, life: 240 + Math.random() * 200, kind: B.amb, ph: Math.random() * 6 };
        if (a.kind === 'snow') a.y = -4; if (a.kind === 'petal') a.x = -4;
        this.ambient.push(a);
      }
      for (let i = this.ambient.length - 1; i >= 0; i--) {
        const a = this.ambient[i]; a.t++;
        if (a.kind === 'snow') { a.y += a.ph > 4.5 ? 0.7 : 0.4; a.x += Math.sin(a.t / 30 + a.ph) * 0.3 - (heavy ? 0.15 : 0); }
        else if (a.kind === 'petal') { a.x += 0.5; a.y += Math.sin(a.t / 20 + a.ph) * 0.4 + 0.1; }
        else if (a.kind === 'sand') { a.x += 1.2; a.y += Math.sin(a.t / 10) * 0.2; }
        else if (a.kind === 'ember') { a.y -= 0.5; a.x += Math.sin(a.t / 15 + a.ph) * 0.3; if (a.t === 1) a.y = H + 2; }
        else if (a.kind === 'bubble') { a.y -= 0.2; a.x += Math.sin(a.t / 25 + a.ph) * 0.2; }
        else { a.x += Math.sin(a.t / 40 + a.ph) * 0.25; a.y += Math.cos(a.t / 50 + a.ph) * 0.2; }
        if (a.t > a.life || a.y > H + 5 || a.x > W + 5) this.ambient.splice(i, 1);
      }
    },
    drawAmbient(ctx) {
      for (const a of this.ambient) {
        const k = a.t / a.life, alpha = k < 0.1 ? k * 10 : k > 0.85 ? (1 - k) / 0.15 : 1;
        ctx.globalAlpha = Math.max(0, alpha);
        const x = Math.round(a.x), y = Math.round(a.y);
        switch (a.kind) {
          case 'snow': ctx.fillStyle = '#fff'; if (a.ph > 5.2) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } else ctx.fillRect(x, y, a.ph > 3 ? 2 : 1, a.ph > 3 ? 2 : 1); break;
          case 'petal': ctx.fillStyle = a.ph > 3 ? '#ffb0c8' : '#fff4a0'; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + (Math.sin(a.t / 10) > 0 ? 1 : 0), y + 1, 1, 1); break;
          case 'firefly': { const on = Math.sin(a.t / 15 + a.ph) > 0; ctx.fillStyle = '#e6f27a'; ctx.fillRect(x, y, 1, 1); if (on) { ctx.globalAlpha *= 0.5; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } break; }
          case 'sand': ctx.fillStyle = '#ffe8b0'; ctx.fillRect(x, y, 2, 1); break;
          case 'bubble': ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); break;
          case 'ember': { ctx.fillStyle = a.ph > 3 ? '#ff9a2a' : '#ffe060'; ctx.fillRect(x, y, 1, a.ph > 4 ? 2 : 1); break; }
          case 'sparkle': { const s = Math.sin(a.t / 12 + a.ph) > 0.6; ctx.fillStyle = '#fff6c0'; ctx.fillRect(x, y, 1, 1); if (s) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } break; }
        }
      }
      ctx.globalAlpha = 1;
    },
    // ---- Cenário vivo: borboletas, fumaça, folhas, nuvens, clima e luz ----
    // Tudo em pools pré-alocados (nada é criado por quadro); limites fixos por tipo.
    setupFx() {
      const scr = this.scr, b = this.baked, sd = strHash(scr.id), biome = scr.biome;
      if (!this.grassSeen) {
        this.grassSeen = new Uint8Array(N);
        const mk = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f()); return a; };
        this.flies = mk(5, () => ({ on: false, x: 0, y: 0, hx: 0, hy: 0, ph: 0, t: 0, flee: false, vx: 0, vy: 0, ft: 0, wait: 0, col: 0 }));
        this.smoke = mk(18, () => ({ on: false, x: 0, y: 0, t: 0, life: 1 }));
        this.leaves = mk(8, () => ({ on: false, x: 0, y: 0, gy: 0, t: 0, ph: 0, land: 0, c: 0 }));
        this.clouds = mk(2, () => ({ x: 0, y: 0, s: 1 }));
        this.rain = mk(40, () => ({ x: 0, y: 0, ty: 0, s: 3 }));
        this.splash = mk(12, () => ({ on: false, x: 0, y: 0, t: 0 }));
      }
      this.grassSeen.fill(0); this.crysDropped = false;
      const indoor = /^(casa|caverna|grutas|masmorra)/.test(biome);
      const outdoor = !indoor && !scr.dark;
      this.flowerTiles = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (this.map[y][x] === 'f') this.flowerTiles.push(y * COLS + x);
      const flyB = { vale: 1, floresta: 1, costa: 1, ceu: 1, pantano: 1 }[biome];
      const nFly = outdoor && flyB ? Math.min(5, (this.flowerTiles.length ? 1 + (this.flowerTiles.length / 3 | 0) : (biome === 'vale' || biome === 'floresta' ? 2 : 0))) : 0;
      this.flies.forEach((f, i) => { f.on = i < nFly; f.col = i % 4; f.ph = Math.random() * 6; f.wait = 0; f.flee = false; if (f.on) this.rehomeFly(f); });
      this.smoke.forEach(p => { p.on = false; }); this.leaves.forEach(p => { p.on = false; }); this.splash.forEach(p => { p.on = false; });
      this.chimneys = b.chimneys || [];
      this.leafTrees = outdoor || biome === 'casa' ? (b.trees || []) : [];
      this.nClouds = outdoor && { vale: 1, costa: 1, deserto: 1, picos: 1, ceu: 1, floresta: 1 }[biome] ? 2 : 0;
      this.clouds.forEach((c, i) => { c.x = Math.random() * W - 60 + i * 180; c.y = 20 + Math.random() * (H - 80); c.s = 0.1 + Math.random() * 0.08; });
      this.weather = scr.dark ? null : biome === 'pantano' && sd % 5 < 3 ? 'rain' : biome === 'deserto' ? 'heat' : null;
      this.rain.forEach(r => { r.x = Math.random() * (W + 60); r.y = Math.random() * H; r.ty = 20 + Math.random() * (H - 20); r.s = 3 + Math.random() * 1.5; });
      this.mood = moodFor(scr, sd);
    },
    rehomeFly(f) {
      let tx, ty;
      if (this.flowerTiles.length) { const i = this.flowerTiles[(Math.random() * this.flowerTiles.length) | 0]; tx = i % COLS; ty = (i / COLS) | 0; }
      else { tx = 2 + ((Math.random() * (COLS - 4)) | 0); ty = 2 + ((Math.random() * (ROWS - 4)) | 0); }
      f.hx = tx * TS + 8; f.hy = ty * TS + 2; f.x = f.hx; f.y = f.hy; f.t = 0; f.flee = false;
    },
    updateFx() {
      if (!this.flies || !this.player) return;
      const pl = this.player, cx = pl.px + 8, cy = pl.py + 6, fr = Engine.frame;
      for (const f of this.flies) {
        if (!f.on) continue;
        if (f.wait > 0) { if (--f.wait === 0) this.rehomeFly(f); continue; }
        f.t++;
        if (!f.flee) {
          f.x = f.hx + Math.sin(f.t * 0.021 + f.ph) * 12 + Math.sin(f.t * 0.053) * 4; f.y = f.hy + Math.sin(f.t * 0.034 + f.ph * 2) * 7;
          const dx = f.x - cx, dy = f.y - cy;
          if (dx * dx + dy * dy < 28 * 28 && f.t > 30) { f.flee = true; f.ft = 0; f.vx = (dx >= 0 ? 1 : -1) * (0.9 + Math.random() * 0.6); f.vy = -0.7 - Math.random() * 0.5; }
        } else { f.x += f.vx; f.y += f.vy + Math.sin(f.ft * 0.4) * 0.6; f.vy -= 0.01; if (++f.ft > 90) f.wait = 240 + ((Math.random() * 300) | 0); }
      }
      if (this.chimneys.length && fr % 26 === 0) for (const c of this.chimneys) {
        const p = this.smoke.find(q => !q.on); if (!p) break;
        p.on = true; p.x = c.x + (Math.random() - 0.5) * 2; p.y = c.y; p.t = 0; p.life = 100 + Math.random() * 40;
      }
      for (const p of this.smoke) if (p.on) { p.t++; p.y -= 0.22; p.x += 0.1 + Math.sin(p.t * 0.05) * 0.12; if (p.t > p.life) p.on = false; }
      if (this.leafTrees.length && Math.random() < 0.014) {
        const l = this.leaves.find(q => !q.on);
        if (l) { const t = this.leafTrees[(Math.random() * this.leafTrees.length) | 0]; l.on = true; l.x = t.x + (Math.random() - 0.5) * 18; l.y = t.y + (Math.random() - 0.5) * 8; l.gy = t.y + 22 + Math.random() * 10; l.t = 0; l.ph = Math.random() * 6; l.land = 0; l.c = Math.random() < 0.2 ? 2 : Math.random() < 0.5 ? 1 : 0; }
      }
      for (const l of this.leaves) if (l.on) { l.t++; if (!l.land) { l.y += 0.32; l.x += Math.sin(l.t * 0.06 + l.ph) * 0.45; if (l.y >= l.gy) l.land = 1; } else if (++l.land > 90) l.on = false; }
      for (let i = 0; i < this.nClouds; i++) { const c = this.clouds[i]; c.x += c.s; if (c.x > W + 20) { c.x = -140; c.y = 20 + Math.random() * (H - 80); } }
      if (this.weather === 'rain') for (const r of this.rain) {
        r.y += r.s; r.x -= r.s * 0.25;
        if (r.y >= r.ty) { const sp = this.splash.find(q => !q.on); if (sp) { sp.on = true; sp.x = r.x; sp.y = r.y; sp.t = 0; } r.y = -6 - Math.random() * 20; r.x = Math.random() * (W + 60); r.ty = 24 + Math.random() * (H - 24); }
      }
      for (const sp of this.splash) if (sp.on && ++sp.t > 8) sp.on = false;
    },
    // camada de chão/meio: brilhos, borboletas
    drawFxWorld(ctx, ox, Y) {
      const t = Engine.t, gl = this.baked.glints;
      if (gl) for (const g of gl) { const v = Math.sin(t * 2.5 + g.ph); if (v < 0.55) continue; ctx.fillStyle = g.c; ctx.fillRect(g.x + ox, g.y + Y, 1, 1); if (v > 0.93) { ctx.globalAlpha = 0.6; ctx.fillRect(g.x + ox - 1, g.y + Y, 3, 1); ctx.fillRect(g.x + ox, g.y + Y - 1, 1, 3); ctx.globalAlpha = 1; } }
      const COLS4 = FLY_COLORS;
      for (const f of this.flies) {
        if (!f.on || f.wait > 0) continue;
        const x = Math.round(f.x) + ox, y = Math.round(f.y) + Y, up = ((Engine.frame >> 2) + (f.ph * 3 | 0)) % 2;
        ctx.globalAlpha = f.t < 30 ? f.t / 30 : 1;
        const c = COLS4[f.col];
        ctx.fillStyle = 'rgba(30,20,60,0.18)'; ctx.fillRect(x - 1, y + 14, 3, 1);
        ctx.fillStyle = c[0]; if (up) { ctx.fillRect(x - 2, y - 2, 2, 2); ctx.fillRect(x + 1, y - 2, 2, 2); } else { ctx.fillRect(x - 2, y, 2, 1); ctx.fillRect(x + 1, y, 2, 1); }
        ctx.fillStyle = c[1]; if (up) { ctx.fillRect(x - 2, y - 2, 1, 1); ctx.fillRect(x + 2, y - 2, 1, 1); }
        ctx.fillStyle = '#241a30'; ctx.fillRect(x, y - 1, 1, 2);
      }
      ctx.globalAlpha = 1;
    },
    // por cima das copas: fumaça, folhas caindo e sombras de nuvem
    drawFxTop(ctx, ox, Y) {
      ctx.fillStyle = '#ece8f4';
      for (const p of this.smoke) {
        if (!p.on) continue;
        const k = p.t / p.life, r = 1 + Math.round(p.t / 28), x = Math.round(p.x) + ox, y = Math.round(p.y) + Y;
        ctx.globalAlpha = 0.75 * (1 - k) * Math.min(1, p.t / 10);
        ctx.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); ctx.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1);
      }
      ctx.globalAlpha = 1;
      const B = this.baked.B;
      for (const l of this.leaves) {
        if (!l.on) continue;
        const x = Math.round(l.x) + ox, y = Math.round(l.y) + Y;
        ctx.globalAlpha = l.land > 60 ? (90 - l.land) / 30 : 1;
        ctx.fillStyle = l.c === 2 ? '#e8a040' : B.g[l.c ? 3 : 2];
        if (!l.land && ((l.t >> 3) + (l.ph | 0)) % 2) ctx.fillRect(x, y, 1, 2); else { ctx.fillRect(x, y, 2, 1); ctx.fillStyle = B.g[0]; ctx.fillRect(x + 1, y + 1, 1, 1); }
      }
      ctx.globalAlpha = 1;
      if (this.nClouds) { const cs = cloudShadow(); ctx.globalAlpha = 0.1; for (let i = 0; i < this.nClouds; i++) { const c = this.clouds[i]; ctx.drawImage(cs, Math.round(c.x) + ox, Math.round(c.y) + Y); } ctx.globalAlpha = 1; }
    },
    // tela inteira: chuva fina e luz do momento (amanhecer, crepúsculo...)
    drawWeather(ctx) {
      if (this.weather === 'rain') {
        ctx.fillStyle = 'rgba(210,230,255,0.5)';
        for (const r of this.rain) { const x = Math.round(r.x), y = Math.round(r.y); ctx.fillRect(x, y, 1, 3); ctx.fillRect(x - 1, y + 3, 1, 2); }
        ctx.fillStyle = 'rgba(230,240,255,0.7)';
        for (const sp of this.splash) if (sp.on) { const x = Math.round(sp.x), y = Math.round(sp.y), d = 1 + (sp.t >> 2); ctx.fillRect(x - d, y, 1, 1); ctx.fillRect(x + d, y, 1, 1); if (sp.t < 3) ctx.fillRect(x, y - 1, 1, 1); }
      }
      const m = this.mood;
      if (m && !this.scr.dark) {
        const k = 0.5 + 0.5 * Math.sin(Engine.t * Math.PI * 2 / m.per + m.ph);
        ctx.globalAlpha = m.a0 + (m.a1 - m.a0) * k; ctx.drawImage(moodCanvas(m), 0, OY); ctx.globalAlpha = 1;
      }
    },
    // ---- Desenho ----
    render(ctx) {
      ctx.fillStyle = '#141018'; ctx.fillRect(0, 0, W, H);
      if (!this.scr) return;
      if (this.transition) {
        const tr = this.transition, k = Ease.inOut(Math.min(1, tr.t));
        const ox = -tr.dx * k * W, oy = -tr.dy * k * (ROWS * TS);
        this.drawScreen(ctx, tr.old.baked, tr.old.scr, tr.old.ents, ox, oy, false);
        this.drawScreen(ctx, this.baked, this.scr, this.ents, ox + tr.dx * W, oy + tr.dy * ROWS * TS, true);
      } else this.drawScreen(ctx, this.baked, this.scr, this.ents, 0, 0, true);
      this.drawAmbient(ctx);
      Gfx.Particles.draw(ctx);
      this.drawWeather(ctx);
      this.drawHUD(ctx);
      if (this.banner) {
        const b = this.banner, a = b.t < 15 ? b.t / 15 : b.t > 120 ? (150 - b.t) / 30 : 1;
        ctx.globalAlpha = a; const w = Font.width(b.text) + 24;
        Gfx.panel(ctx, (W - w) / 2, 22, w, 20, '#f0c040', '#fff2c8'); Font.drawCentered(ctx, b.text, W / 2, 26, UI.TEXT, UI.TEXT_SH); ctx.globalAlpha = 1;
      }
      if (this.fade) this.drawIris(ctx);
      if (this.spiral) this.drawSpiral(ctx, this.spiral.t);
      if (Engine.top() === this) UI.drawTouch(ctx);
      UI.drawToasts(ctx);
    },
    drawScreen(ctx, baked, scr, ents, ox, oy, live) {
      ox = Math.round(ox); oy = Math.round(oy);
      const Y = OY + oy;
      ctx.drawImage(baked.base, ox, Y);
      const isCurFx = ents === this.ents && !this.transition;
      if (isCurFx && this.weather === 'heat') { // calor ondulando: faixas de 4 px deslocadas numa onda que sobe
        const t = Engine.t;
        for (let yy = 0; yy < ROWS * TS; yy += 4) { const a = Math.sin(yy * 0.025 + t * 0.9); if (a < 0.35) continue; const off = Math.round(Math.sin(yy * 0.35 + t * 5) * (a > 0.75 ? 1.4 : 0.8)); if (off) ctx.drawImage(baked.base, 0, yy, COLS * TS, 4, ox + off, Y + yy, COLS * TS, 4); }
      }
      Tiles.drawLive(ctx, baked, scr, Engine.t, ox, Y);
      // objetos de chão
      const isCur = ents === this.ents;
      const list = ents.filter(e => !e.dead).slice();
      if (isCur) list.push({ kind: 'player', py: this.player.py, px: this.player.px });
      if (isCur && Game.p.flags.pipoca) { const pp = this.pipocaPos(); const same = Math.abs(pp.px - this.player.px) < 10 && Math.abs(pp.py - this.player.py) < 10; list.push({ kind: 'pipoca', py: pp.py - 0.5, px: pp.px + (same ? -11 : 0) }); }
      list.sort((a, b) => (a.kind === 'plate' || a.kind === 'sunflower' || a.kind === 'hidden' ? -1000 : a.py) - (b.kind === 'plate' || b.kind === 'sunflower' || b.kind === 'hidden' ? -1000 : b.py));
      for (const e of list) this.drawEnt(ctx, e, ox, Y);
      // grama alta sobre os pés de quem está nela
      const inGrass = list.filter(e => (e.kind === 'player' || e.kind === 'enemy' || e.kind === 'pipoca') && scr.map[Math.round(e.py / TS)] && scr.map[Math.round(e.py / TS)][Math.round(e.px / TS)] === '"');
      if (inGrass.length) for (const e of inGrass) { const tx = Math.round(e.px / TS), ty = Math.round(e.py / TS); ctx.save(); ctx.beginPath(); ctx.rect(tx * TS + ox, ty * TS + Y + 9, TS, 7); ctx.clip(); Tiles.drawLive(ctx, { live: [{ k: 'grass', tx, ty }], base: baked.base, B: baked.B }, scr, Engine.t, ox, Y); ctx.restore(); }
      if (isCur && this.flies) this.drawFxWorld(ctx, ox, Y);
      if (isCur) this.drawBeams(ctx, ox, Y);
      ctx.drawImage(baked.over, ox, Y - 40);
      if (isCur && this.flies) this.drawFxTop(ctx, ox, Y);
      if (scr.dark && isCur) this.drawDark(ctx, ox, Y);
    },
    // Luzaria perde as cores: quanto menos Pedras do Sol, mais desbotado o mundo
    drawColorLoss(ctx) {
      const P = Game.p; if (P.flags.final_feliz) return;
      const n = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'].filter(f => P.flags[f]).length;
      const k = Math.max(0, 0.38 - n * 0.048);
      if (k <= 0.01) return;
      ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = k; ctx.fillStyle = '#808080'; ctx.fillRect(0, 8, W, H - 8); ctx.restore();
    },
    drawDark(ctx, ox, Y) {
      const c = this.darkCanvas || (this.darkCanvas = Gfx.makeCanvas(W, H)); const x = c.getContext('2d');
      const lc = this.lightCanvas || (this.lightCanvas = Gfx.makeCanvas(W, H)); const lx = lc.getContext('2d');
      lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, W, H); lx.globalCompositeOperation = 'lighten';
      const lights = [{ x: this.player.px + 8, y: this.player.py + 4, r: Game.p.abilities.luz ? 84 : 44 }];
      this.ents.forEach(e => { if (e.kind === 'torch' && e.lit) lights.push({ x: e.px + 8, y: e.py + 4, r: 48 }); if (e.kind === 'fountain') lights.push({ x: e.px + 8, y: e.py + 8, r: 26 }); });
      for (const l of lights) for (const [rr, a] of [[l.r, 0.45], [l.r * 0.72, 0.75], [l.r * 0.45, 1]]) { lx.fillStyle = `rgba(255,255,255,${a})`; lx.beginPath(); lx.arc(Math.round(l.x + ox), Math.round(l.y + Y), Math.round(rr), 0, Math.PI * 2); lx.fill(); }
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(10,8,28,0.72)'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'destination-out'; x.drawImage(lc, 0, 0);
      ctx.drawImage(c, 0, 0);
    },
    pipocaPos() {
      const t = this.trail[2] || { x: this.player.x, y: this.player.y };
      if (!this._pp) this._pp = { px: t.x * TS, py: t.y * TS };
      const pp = this._pp; pp.px += (t.x * TS - pp.px) * 0.12; pp.py += (t.y * TS - pp.py) * 0.12;
      if (Math.abs(pp.px - this.player.px) > 80 || Math.abs(pp.py - this.player.py) > 80) { pp.px = t.x * TS; pp.py = t.y * TS; }
      return pp;
    },
    drawEnt(ctx, e, ox, Y) {
      const x = Math.round(e.px) + ox, y = Math.round(e.py) + Y;
      const shadow = (w = 12) => { ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 8 - w / 2, y + 13, w, 3); ctx.fillRect(x + 9 - w / 2, y + 12, w - 2, 5); };
      switch (e.kind) {
        case 'player': {
          const pl = this.player;
          const dir = pl.dir === 'left' || pl.dir === 'right' ? 'side' : pl.dir;
          let spr = Game.heroSprite(dir, pl.moving ? pl.frame : 0);
          if (pl.dir === 'left') spr = flipC(spr);
          const jy = pl.jump > 0 ? -Math.round(Math.sin(Math.min(1, pl.jump / 16) * Math.PI) * 10) : 0;
          if (pl.inv > 0 && Math.floor(pl.inv / 4) % 2 === 0) { shadow(); break; }
          shadow();
          const idle = !pl.moving && !pl.jump && pl.swing <= 0 ? (pl.idleT || 0) : 0;
          if (idle > 40 && (dir === 'down' || dir === 'side') && (idle + 30) % 200 < 7) { spr = blinkOf(Game.heroSprite(dir, 0), dir); if (pl.dir === 'left') spr = flipC(spr); }
          if (idle > 20 && ((idle / 48) | 0) % 2 === 1) { // respirar: só o tronco desce 1 px
            ctx.drawImage(spr, 0, 18, 16, 6, x, y + 8 + jy, 16, 6);
            ctx.drawImage(spr, 0, 0, 16, 18, x, y - 9 + jy, 16, 18);
          } else ctx.drawImage(spr, x, y - 10 + jy);
          if (Game.stats().aura && Engine.frame % 20 < 10) { ctx.fillStyle = '#fff6a0'; ctx.fillRect(x + ((Engine.frame * 7) % 16), y - 8 + ((Engine.frame * 3) % 20), 1, 1); }
          if (pl.swing > 0) this.drawSwing(ctx, x, y - 10, pl.dir, pl.swing);
          break;
        }
        case 'pipoca': {
          const t = this.trail[2]; const flip = t && (t.dir === 'left');
          let spr = window.Creatures ? Creatures.map('pipoca', Math.floor(Engine.t * 6) % 2) : null;
          const fy = Math.round(Math.sin(Engine.t * 3) * 2);
          ctx.fillStyle = 'rgba(30,20,60,0.22)'; ctx.fillRect(x + 4, y + 13, 8, 2);
          if (spr) ctx.drawImage(flip ? flipC(spr) : spr, x + 8 - spr.width / 2, y - 8 + fy);
          break;
        }
        case 'npc': {
          shadow(10);
          let spr = null;
          if (e.type === 'chick') { drawDeco(ctx, x, y, 'chick', Engine.t); break; }
          if (e.look) { const d = e.dir === 'left' || e.dir === 'right' ? 'side' : e.dir; spr = Hero.mapSprite(e.look, e.equip || {}, d, e.moving ? Math.floor(Engine.t * 8) % 4 : 0); if (e.dir === 'left') spr = flipC(spr); }
          else if (window.Creatures && Creatures.defs[e.sprite]) { spr = Creatures.map(e.sprite, Math.floor(e.anim * 2) % 2); if (e.dir === 'left' || e.flip) spr = flipC(spr); }
          if (spr) ctx.drawImage(spr, Math.round(x + 8 - spr.width / 2), y + 16 - spr.height + (e.look ? 0 : 0));
          if (e.mark && !(this.busy)) { const by = y - 18 + Math.round(Math.sin(Engine.t * 4) * 2); Font.draw(ctx, e.mark, x + 6, by, '#ffd84a', '#241a30'); }
          break;
        }
        case 'enemy': {
          if (e.hidden) { if (Math.random() < 0.02) Gfx.Particles.burst(x + 8 - ox, y + 6 - Y + OY, 2, { color: '#78c24a', speed: 0.6, g: 0.05, life: 15 }); break; }
          const fl = e.bh === 'voador' ? 1 : 0;
          if (e.amb === 'hide') { shadow(12); drawDisguise(ctx, x, y, e.disg, Engine.t); break; }
          if (e.dg && e.dg.ph !== 'rise' && !(e.dg.ph === 'sink' && e.dg.t > 0.2)) { drawMound(ctx, x, y, e.dg.ph === 'under' ? 1 : 0.5, Engine.t); break; }
          shadow(fl ? 8 : 12);
          const fr = Math.floor(e.anim * 4) % 2;
          let spr = window.Creatures && Creatures.defs[e.type] ? Creatures.map(e.type, fr) : Battle.placeholderSmall(e.type);
          if (e.golden && window.Creatures && Creatures.golden) { const g = Creatures.golden(e.type, fr, 'map'); if (g) spr = g; }
          else if (spr) spr = Battle.mistify(spr, 'm' + e.type + fr);
          if (spr) {
            if (e.dir === 'left') spr = flipC(spr);
            let oy = e.moving && !e.jumping ? -1 : 0, ox2 = 0;
            if (e.jumping) oy -= Math.round(e.lift || 0);
            else if (fl) oy -= 5 + Math.round(Math.sin(e.anim * 5) * 1.5);
            else if (e.sleeping) oy += 1;
            else if (e.idle === 'quique' && !e.moving) oy -= Math.abs(Math.sin(e.anim * 4)) > 0.85 ? 1 : 0;
            else if (e.idle === 'flutua') oy -= 2 + Math.round(Math.sin(e.anim * 3));
            else if (e.idle === 'treme' && !e.moving) ox2 = Math.sin(e.anim * 30) > 0 ? 1 : 0;
            let dw = spr.width, dh = spr.height;
            if (e.dg && e.dg.ph === 'rise') { const k = 1 - e.dg.t / 0.35; dh = Math.max(2, Math.round(spr.height * k)); }
            if (e.dg && e.dg.ph === 'sink') { dh = Math.max(2, Math.round(spr.height * Math.min(1, e.dg.t / 0.2))); }
            ctx.drawImage(spr, Math.round(x + 8 - dw / 2) + ox2, y + 16 - dh + oy, dw, dh);
            if (e.dg && (e.dg.ph === 'rise' || e.dg.ph === 'sink')) drawMound(ctx, x, y, 0.6, Engine.t);
          }
          if (e.golden && Math.random() < 0.06) Gfx.Particles.burst(x + 8 - ox, y + 6 - Y + OY, 1, { colors: ['#fff6a0', '#ffffff'], speed: 0.4, g: -0.02, life: 20 });
          if (e.sleeping) { const k = Math.floor(Engine.t * 1.5) % 3; Font.draw(ctx, 'Z'.repeat(k + 1), x + 9, y - 8 - k * 2, '#ffffff', '#241a30'); }
          if (e.pop > 0) Font.draw(ctx, '!', x + 6, y - 14, '#e85a5a', '#241a30');
          if (e.flee) Font.draw(ctx, '…', x + 4, y - 12, '#ffffff', '#241a30');
          if (e.stun > 0) Font.draw(ctx, '★', x + 4, y - 14, '#ffd84a', '#241a30');
          break;
        }
        case 'chest': drawChest(ctx, x, y, e.open, e.big); break;
        case 'sign': drawSign(ctx, x, y); break;
        case 'fountain': drawFountain(ctx, x, y, Engine.t); break;
        case 'block': drawBlock(ctx, x, y, e.heavy, this.baked.B); break;
        case 'ice': drawIce(ctx, x, y); break;
        case 'plate': drawPlate(ctx, x, y, e.pressed); break;
        case 'lever': drawLever(ctx, x, y, e.on); break;
        case 'lockdoor': drawLockDoor(ctx, x, y, e.big); break;
        case 'torch': drawTorch(ctx, x, y, e.lit, Engine.t); break;
        case 'sunflower': drawSunflower(ctx, x, y, e.pressed, e.petal); break;
        case 'deco': { const sx = e.shake > 0 ? (e.shake--, Math.round(Math.sin(e.shake * 1.6) * 1.5)) : 0; drawDeco(ctx, x + sx, y, e.type, Engine.t); break; }
        case 'bush': case 'pot': {
          const sx = e.shake > 0 ? (e.shake--, Math.round(Math.sin(e.shake * 1.4) * (e.kind === 'bush' ? 1.6 : 1))) : 0;
          ctx.drawImage(Tiles.objSprite(e.kind, this.baked.B, this.scr.biome), x + sx, y);
          break;
        }
        case 'drop': {
          const ic = UI.icon(e.item === 'moedas' ? 'moeda' : e.item), z = Math.round(e.z);
          const sw = z < -4 ? 8 : 10; ctx.fillStyle = 'rgba(30,20,60,0.28)'; ctx.fillRect(x + 8 - sw / 2, y + 12, sw, 2);
          ctx.drawImage(ic, x + 8 - (ic.width >> 1), y + 12 - ic.height + z);
          if (!z && Engine.frame % 40 < 5) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 11, y + 1, 1, 1); }
          break;
        }
        case 'hidden': { // brilho no chão: um pontinho sempre, uma estrela que pisca de vez em quando
          const k = (Engine.t * 0.8 + e.ph) % 1.6, cx = x + 8, cy = y + 9;
          ctx.fillStyle = '#fff6c0'; ctx.fillRect(cx, cy, 1, 1);
          if (k < 0.5) { const r = k < 0.12 || k > 0.38 ? 1 : 2; ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - r, cy, r * 2 + 1, 1); ctx.fillRect(cx, cy - r, 1, r * 2 + 1); if (r > 1) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(cx - 1, cy - 1, 1, 1); ctx.fillRect(cx + 1, cy + 1, 1, 1); } }
          break;
        }
        case 'mirror': drawMirror(ctx, x, y, e.orient); break;
        case 'emitter': drawEmitter(ctx, x, y, e.dir, Engine.t); break;
        case 'crystal': drawCrystal(ctx, x, y, e.lit, Engine.t); break;
        case 'pickup': { const ic = UI.itemIcon(e.item === 'cristal' ? 'cristal' : e.item === 'coracao' ? 'coracao' : e.item); const b = Math.round(Math.sin(Engine.t * 3) * 2); ctx.fillStyle = 'rgba(30,20,60,0.25)'; ctx.fillRect(x + 4, y + 13, 8, 2); ctx.drawImage(ic, x + 1, y - 2 + b); if (Engine.frame % 30 < 6) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 10, y - 1 + b, 1, 1); } break; }
      }
    },
    drawSwing(ctx, x, y, dir, t) {
      const k = 1 - t / 14; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      const cx = x + 8, cy = y + 14;
      const base = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[dir];
      ctx.globalAlpha = 1 - k * 0.6;
      for (let r = 12; r <= 16; r += 2) { ctx.beginPath(); ctx.arc(cx, cy, r, base - 1.2 + k * 0.8, base + 0.2 + k * 1.2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
    drawSpiral(ctx, t) {
      if (!this._spiralOrder) {
        const cols = W / 16, rows = Math.ceil(H / 16); const order = []; let l = 0, r = cols - 1, tp = 0, b = rows - 1;
        while (l <= r && tp <= b) { for (let x = l; x <= r; x++) order.push([x, tp]); tp++; for (let y = tp; y <= b; y++) order.push([r, y]); r--; for (let x = r; x >= l; x--) order.push([x, b]); b--; for (let y = b; y >= tp; y--) order.push([l, y]); l++; }
        this._spiralOrder = order;
      }
      const n = Math.min(this._spiralOrder.length, Math.floor(t * 8));
      ctx.fillStyle = '#141018';
      for (let i = 0; i < n; i++) { const [x, y] = this._spiralOrder[i]; ctx.fillRect(x * 16, y * 16, 16, 16); }
    },
    drawHUD(ctx) {
      const P = Game.p, st = Game.stats();
      ctx.fillStyle = 'rgba(20,16,24,0.75)'; ctx.fillRect(0, 0, W, OY + 10);
      ctx.drawImage(UI.icon('coracao'), 3, 2);
      const bw = 70, k = Math.max(0, P.hp / st.maxhp);
      ctx.fillStyle = '#241a30'; ctx.fillRect(19, 5, bw + 2, 8);
      ctx.fillStyle = '#4a2030'; ctx.fillRect(20, 6, bw, 6);
      ctx.fillStyle = k > 0.5 ? '#5ad04a' : k > 0.25 ? '#f0c040' : '#e85a5a'; ctx.fillRect(20, 6, Math.round(bw * k), 6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(20, 6, Math.round(bw * k), 2);
      Font.draw(ctx, `Nv ${P.level}`, 96, 4, '#fff', '#241a30');
      ctx.drawImage(UI.icon('cristal'), 132, 2); Font.draw(ctx, '' + P.crystals, 148, 4, '#fff', '#241a30');
      ctx.drawImage(UI.icon('moeda'), 172, 2); Font.draw(ctx, '' + P.coins, 188, 4, '#fff', '#241a30');
      Gfx.button(ctx, { x: W - 24, y: 1, w: 22, h: 15, h1: 260, s1: 25, l1: 40 });
      ctx.drawImage(UI.icon('menu'), W - 20, 1);
    },
  };

  // ---------- Cenário vivo: dados e caches ----------
  const FLY_COLORS = [['#ffd84a', '#ffffff'], ['#ff8ac8', '#ffe0f0'], ['#8ae8ff', '#ffffff'], ['#ffffff', '#ffd84a']];
  // luz por região: gradiente suave do topo para baixo, com alfa baixo que oscila devagar (per em segundos)
  const MOODS = {
    dawn: { top: '#ffb070', bot: '#ff90b0', a0: 0.02, a1: 0.14, per: 180 },
    dusk: { top: '#ffa040', bot: '#e0508a', a0: 0.09, a1: 0.14, per: 90 },
    forest: { top: '#d0ff90', bot: '#1a5a3a', a0: 0.04, a1: 0.09, per: 60 },
    swamp: { top: '#5a7aa0', bot: '#1a3040', a0: 0.08, a1: 0.13, per: 70 },
    heat: { top: '#fff0b0', bot: '#ffa050', a0: 0.04, a1: 0.1, per: 50 },
    lava: { top: '#3a0a20', bot: '#ff5a20', a0: 0.05, a1: 0.11, per: 5 },
    cold: { top: '#ffffff', bot: '#7a90e0', a0: 0.05, a1: 0.09, per: 60 },
    sky: { top: '#ffc0e8', bot: '#90b8ff', a0: 0.04, a1: 0.1, per: 80 },
  };
  function moodFor(scr, sd) {
    const b = scr.biome, d = n => sd % n === 0;
    let k = null;
    if (b === 'vale') k = d(5) ? 'dusk' : 'dawn';
    else if (b === 'floresta') k = 'forest';
    else if (b === 'pantano') k = 'swamp';
    else if (b === 'costa') k = d(3) ? 'dusk' : null;
    else if (b === 'deserto') k = d(4) ? 'dusk' : 'heat';
    else if (b === 'vulcao' || b === 'masmorra_vulcao') k = 'lava';
    else if (b === 'picos') k = d(5) ? 'dusk' : 'cold';
    else if (b === 'ceu' || b === 'castelo_nuvem' || b === 'torre_aurora') k = d(4) ? 'dusk' : 'sky';
    if (!k) return null;
    return Object.assign({ key: k, ph: (sd % 628) / 100 }, MOODS[k]);
  }
  const moodCache = {};
  function moodCanvas(m) {
    if (moodCache[m.key]) return moodCache[m.key];
    const c = Gfx.makeCanvas(W, ROWS * TS), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, W * 0.25, ROWS * TS);
    g.addColorStop(0, m.top); g.addColorStop(1, m.bot); x.fillStyle = g; x.fillRect(0, 0, W, ROWS * TS);
    return (moodCache[m.key] = c);
  }
  let cloudCanvas = null;
  function cloudShadow() {
    if (cloudCanvas) return cloudCanvas;
    const c = Gfx.makeCanvas(132, 60), x = c.getContext('2d'); x.fillStyle = '#141030';
    for (const [cx, cy, rx, ry] of [[66, 32, 48, 18], [40, 28, 26, 16], [92, 26, 28, 17], [66, 18, 24, 14], [20, 36, 16, 10], [114, 36, 15, 10]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
    return (cloudCanvas = c);
  }
  // heroína parada: piscar (olhos fechados) — derivado do sprite e guardado em cache
  const blinkCache = new WeakMap();
  function blinkOf(spr, dir) {
    let b = blinkCache.get(spr); if (b) return b;
    b = Gfx.makeCanvas(16, 24); const x = b.getContext('2d'); x.drawImage(spr, 0, 0);
    const img = x.getImageData(0, 0, 16, 24), d = img.data, at = (i, j) => (j * 16 + i) * 4;
    const eyes = dir === 'down' ? [5, 6, 9, 10] : [9, 10], sk = dir === 'down' ? at(5, 9) : at(6, 8);
    const ec = at(dir === 'down' ? 6 : 10, 8), EC = [d[ec], d[ec + 1], d[ec + 2]];
    for (const i of eyes) for (const j of [7, 8]) {
      const o = at(i, j); const isEye = (d[o] === EC[0] && d[o + 1] === EC[1] && d[o + 2] === EC[2]) || (d[o] === 255 && d[o + 1] === 255 && d[o + 2] === 255);
      if (!isEye) continue;
      if (j === 7) { d[o] = d[sk]; d[o + 1] = d[sk + 1]; d[o + 2] = d[sk + 2]; } else { d[o] = 0x24; d[o + 1] = 0x1a; d[o + 2] = 0x30; }
    }
    x.putImageData(img, 0, 0); blinkCache.set(spr, b); return b;
  }

  const flipCache = new WeakMap();
  function flipC(c) { let f = flipCache.get(c); if (!f) { f = Gfx.flipCanvas(c); flipCache.set(c, f); } return f; }

  // ---------- Desenho de objetos ----------
  function drawDisguise(ctx, x, y, kind, t) {
    if (kind === 'pedra') {
      ctx.fillStyle = '#4a4458'; ctx.fillRect(x + 2, y + 8, 12, 8); ctx.fillRect(x + 4, y + 6, 8, 2);
      ctx.fillStyle = '#8a849a'; ctx.fillRect(x + 3, y + 8, 10, 6); ctx.fillRect(x + 5, y + 6, 6, 2);
      ctx.fillStyle = '#b4aec4'; ctx.fillRect(x + 5, y + 7, 4, 1); ctx.fillRect(x + 4, y + 9, 2, 2);
    } else {
      const w = Math.round(Math.sin(t * 3)) ;
      ctx.fillStyle = '#2a6a32'; ctx.fillRect(x + 2, y + 9, 12, 7); ctx.fillRect(x + 4 + w, y + 6, 8, 3);
      ctx.fillStyle = '#4aa84a'; ctx.fillRect(x + 3, y + 9, 10, 6); ctx.fillRect(x + 5 + w, y + 7, 6, 2);
      ctx.fillStyle = '#8ae06a'; ctx.fillRect(x + 5, y + 10, 3, 1); ctx.fillRect(x + 9 + w, y + 7, 2, 1);
    }
  }
  function drawMound(ctx, x, y, k, t) {
    ctx.fillStyle = '#5a4128'; ctx.fillRect(x + 3, y + 12, 10, 4); ctx.fillRect(x + 5, y + 10, 6, 2);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(x + 4, y + 12, 8, 3); ctx.fillRect(x + 6, y + 10, 4, 2);
    ctx.fillStyle = '#b08a5a'; ctx.fillRect(x + 6, y + 10, 2, 1);
    if (k >= 1 && Math.floor(t * 6) % 2) { ctx.fillStyle = '#8a6a44'; ctx.fillRect(x + 2, y + 9, 1, 1); ctx.fillRect(x + 13, y + 8, 1, 1); }
  }
  function drawChest(ctx, x, y, open, big) {
    const R = big ? Gfx.ramp(350, 60, 45) : Gfx.ramp(28, 60, 40), G = Gfx.ramp(45, 85, 55);
    ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 1, y + 12, 14, 4);
    ctx.fillStyle = '#241a30'; ctx.fillRect(x + 1, y + 3, 14, 12);
    ctx.fillStyle = R[2]; ctx.fillRect(x + 2, y + 8, 12, 6);
    ctx.fillStyle = R[3]; ctx.fillRect(x + 2, y + 13, 12, 1);
    if (!open) { ctx.fillStyle = R[1]; ctx.fillRect(x + 2, y + 4, 12, 4); ctx.fillStyle = R[0]; ctx.fillRect(x + 3, y + 4, 10, 1); ctx.fillStyle = G[2]; ctx.fillRect(x + 7, y + 6, 2, 4); ctx.fillStyle = G[0]; ctx.fillRect(x + 7, y + 6, 1, 1); ctx.fillStyle = G[3]; ctx.fillRect(x + 2, y + 8, 12, 1); }
    else { ctx.fillStyle = '#141018'; ctx.fillRect(x + 2, y + 4, 12, 4); ctx.fillStyle = R[3]; ctx.fillRect(x + 1, y + 1, 14, 3); ctx.fillStyle = R[1]; ctx.fillRect(x + 2, y + 1, 12, 2); }
  }
  function drawSign(ctx, x, y) {
    ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 4, y + 13, 8, 3);
    ctx.fillStyle = '#3a2010'; ctx.fillRect(x + 7, y + 8, 2, 7); ctx.fillRect(x + 1, y + 1, 14, 9);
    ctx.fillStyle = '#b0783c'; ctx.fillRect(x + 2, y + 2, 12, 7); ctx.fillStyle = '#d09a58'; ctx.fillRect(x + 2, y + 2, 12, 1);
    ctx.fillStyle = '#6a4020'; ctx.fillRect(x + 4, y + 4, 8, 1); ctx.fillRect(x + 4, y + 6, 6, 1);
  }
  function drawFountain(ctx, x, y, t) {
    ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x, y + 12, 16, 4);
    ctx.fillStyle = '#4a4060'; ctx.fillRect(x, y + 6, 16, 9); ctx.fillStyle = '#b0a8c0'; ctx.fillRect(x + 1, y + 7, 14, 7); ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x + 1, y + 7, 14, 1);
    ctx.fillStyle = '#4a9ae0'; ctx.fillRect(x + 2, y + 8, 12, 3); ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x + 3 + Math.floor(t * 4) % 8, y + 8, 3, 1);
    ctx.fillStyle = '#7a7090'; ctx.fillRect(x + 7, y + 1, 2, 7);
    for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; ctx.fillStyle = i % 2 ? '#ffffff' : '#9ad8ff'; ctx.fillRect(x + 8 + Math.round(Math.sin(i * 2) * k * 5), y + 1 - Math.round(Math.sin(k * Math.PI) * 5) + Math.round(k * 6), 1, 1); }
    if (Math.floor(t * 3) % 2) { ctx.fillStyle = '#fff6a0'; ctx.fillRect(x + 3, y + 2, 1, 1); ctx.fillRect(x + 13, y + 4, 1, 1); }
  }
  function drawBlock(ctx, x, y, heavy, B) {
    if (heavy) { // pedra grande rachada azul
      ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 1, y + 12, 15, 4);
      ctx.fillStyle = '#1e2a4a'; ctx.fillRect(x + 1, y + 1, 14, 14); ctx.fillRect(x, y + 3, 16, 10);
      ctx.fillStyle = '#4a6aa0'; ctx.fillRect(x + 2, y + 2, 12, 12); ctx.fillStyle = '#6a8ac8'; ctx.fillRect(x + 2, y + 2, 8, 5); ctx.fillStyle = '#9ab8e8'; ctx.fillRect(x + 3, y + 2, 4, 1);
      ctx.fillStyle = '#2a3a6a'; ctx.fillRect(x + 7, y + 5, 1, 4); ctx.fillRect(x + 8, y + 8, 1, 3); ctx.fillRect(x + 9, y + 10, 2, 1);
    } else {
      ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 1, y + 12, 15, 4);
      const c = B.cliff; ctx.fillStyle = c[3]; ctx.fillRect(x, y, 16, 16); ctx.fillStyle = c[1]; ctx.fillRect(x + 1, y + 1, 14, 14); ctx.fillStyle = c[2]; ctx.fillRect(x + 1, y + 1, 14, 4); ctx.fillStyle = c[0]; ctx.fillRect(x + 1, y + 12, 14, 3);
      ctx.fillStyle = c[3]; ctx.fillRect(x + 4, y + 7, 8, 1); ctx.fillRect(x + 7, y + 5, 1, 6);
    }
  }
  function drawIce(ctx, x, y) { ctx.fillStyle = '#4a8ac8'; ctx.fillRect(x, y, 16, 16); ctx.fillStyle = '#8ad0f0'; ctx.fillRect(x + 1, y + 1, 14, 14); ctx.fillStyle = '#d0f4ff'; ctx.fillRect(x + 2, y + 2, 6, 2); ctx.fillRect(x + 2, y + 2, 2, 6); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 3, 2, 1); }
  function drawPlate(ctx, x, y, on) { ctx.fillStyle = '#3a3450'; ctx.fillRect(x + 2, y + 2, 12, 12); ctx.fillStyle = on ? '#5ad04a' : '#e8b040'; ctx.fillRect(x + 3, y + (on ? 4 : 3), 10, on ? 9 : 9); ctx.fillStyle = on ? '#9aff8a' : '#ffe080'; ctx.fillRect(x + 3, y + (on ? 4 : 3), 10, 1); }
  function drawLever(ctx, x, y, on) { ctx.fillStyle = '#4a4060'; ctx.fillRect(x + 3, y + 10, 10, 5); ctx.fillStyle = '#7a7090'; ctx.fillRect(x + 4, y + 10, 8, 2); ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y + 11); ctx.lineTo(x + (on ? 13 : 3), y + 3); ctx.stroke(); ctx.fillStyle = on ? '#5ad04a' : '#e85a5a'; ctx.fillRect(x + (on ? 11 : 1), y + 1, 4, 4); }
  function drawLockDoor(ctx, x, y, big) { ctx.fillStyle = '#241a30'; ctx.fillRect(x, y, 16, 16); ctx.fillStyle = big ? '#a83a3a' : '#7a4a28'; ctx.fillRect(x + 1, y + 1, 14, 15); ctx.fillStyle = big ? '#c85a4a' : '#9a6234'; ctx.fillRect(x + 1, y + 1, 14, 2); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 6, y + 6, 4, 5); ctx.fillStyle = '#241a30'; ctx.fillRect(x + 7, y + 7, 2, 2); ctx.fillRect(x + 7, y + 9, 2, 1); }
  function drawTorch(ctx, x, y, lit, t) {
    ctx.fillStyle = '#241a30'; ctx.fillRect(x + 5, y + 6, 6, 10); ctx.fillStyle = '#7a7090'; ctx.fillRect(x + 6, y + 7, 4, 8); ctx.fillStyle = '#4a4060'; ctx.fillRect(x + 4, y + 4, 8, 3);
    if (lit) { const f = Math.floor(t * 10) % 3; ctx.fillStyle = '#e84a1a'; ctx.fillRect(x + 5, y - 3 + f % 2, 6, 7); ctx.fillStyle = '#ff9a2a'; ctx.fillRect(x + 6, y - 1, 4, 5); ctx.fillStyle = '#ffe060'; ctx.fillRect(x + 7, y + 1 - f % 2, 2, 3); }
  }
  function drawSunflower(ctx, x, y, on, petal) {
    const pc = petal || '#ffd84a';
    ctx.fillStyle = '#2f6b3a'; ctx.fillRect(x + 7, y + 7, 2, 9); ctx.fillStyle = '#4a9a3c'; ctx.fillRect(x + 9, y + 10, 3, 2);
    const by = on ? 2 : 0;
    ctx.fillStyle = '#241a30'; ctx.fillRect(x + 2, y + by, 12, 10); ctx.fillStyle = pc; ctx.fillRect(x + 3, y + 1 + by, 10, 8); ctx.fillRect(x + 2, y + 3 + by, 12, 4);
    ctx.fillStyle = on ? '#5ad04a' : '#7a4a20'; ctx.fillRect(x + 6, y + 3 + by, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y + 2 + by, 1, 1);
  }


  function drawMirror(ctx, x, y, o) {
    ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 2, y + 12, 12, 4);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 6, y + 10, 4, 5); ctx.fillStyle = '#c8902a'; ctx.fillRect(x + 1, y + 1, 14, 11);
    ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x + 2, y + 2, 12, 9);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath();
    if (o === '/') { ctx.moveTo(x + 3, y + 10); ctx.lineTo(x + 13, y + 3); } else { ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 13, y + 10); }
    ctx.stroke();
  }
  function drawEmitter(ctx, x, y, dir, t) {
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x + 2, y + 6, 12, 9); ctx.fillStyle = '#c8902a'; ctx.fillRect(x + 3, y + 7, 10, 7);
    const r = 4 + (Math.floor(t * 4) % 2); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(x + 8, y + 6, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 7, y + 5, 2, 2);
  }
  function drawCrystal(ctx, x, y, lit, t) {
    ctx.fillStyle = 'rgba(30,20,60,0.3)'; ctx.fillRect(x + 3, y + 13, 10, 3);
    const c = lit ? ['#fff6a0', '#ffd84a', '#c8902a'] : ['#b0c8e8', '#6a7ab0', '#3a4470'];
    ctx.fillStyle = '#241a30'; ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.lineTo(x + 14, y + 6); ctx.lineTo(x + 8, y + 15); ctx.lineTo(x + 2, y + 6); ctx.fill();
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.moveTo(x + 8, y - 2); ctx.lineTo(x + 12, y + 6); ctx.lineTo(x + 8, y + 13); ctx.lineTo(x + 4, y + 6); ctx.fill();
    ctx.fillStyle = c[0]; ctx.fillRect(x + 6, y + 2, 2, 5); ctx.fillStyle = c[2]; ctx.fillRect(x + 9, y + 7, 2, 4);
    if (lit && Math.floor(t * 6) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 12, y - 2, 1, 1); ctx.fillRect(x + 2, y + 2, 1, 1); }
  }
  function drawDeco(ctx, x, y, type, t) {
    const f = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    switch (type) {
      case 'bed': f('rgba(30,20,60,0.3)', 0, 26, 18, 4); f('#3a2010', 0, -2, 18, 30); f('#9a6234', 1, -1, 16, 28); f('#ffffff', 2, 0, 14, 7); f('#e8e4f0', 2, 6, 14, 1); f('#e85a5a', 2, 8, 14, 18); f('#ff8a8a', 2, 8, 14, 3); f('#c83a4a', 2, 24, 14, 2); break;
      case 'table': f('rgba(30,20,60,0.3)', 0, 13, 20, 4); f('#3a2010', -2, 2, 20, 12); f('#b0783c', -1, 3, 18, 7); f('#d09a58', -1, 3, 18, 2); f('#7a4a28', -1, 10, 3, 4); f('#7a4a28', 14, 10, 3, 4); f('#ffffff', 3, 1, 5, 3); f('#e85a5a', 10, 0, 4, 4); break;
      case 'shelf': f('#3a2010', 0, -8, 16, 24); f('#9a6234', 1, -7, 14, 22); for (let i = 0; i < 3; i++) { f('#5a3418', 1, -1 + i * 7, 14, 1); ['#e85a5a', '#5a9ae8', '#5ac85a', '#f0c040'].forEach((c, k) => f(c, 2 + k * 3, -6 + i * 7, 2, 5)); } break;
      case 'pot': f('rgba(30,20,60,0.3)', 2, 13, 12, 3); f('#5a3418', 3, 4, 10, 11); f('#a8603e', 4, 5, 8, 9); f('#c8845a', 4, 5, 3, 6); f('#5a3418', 4, 2, 8, 2); break;
      case 'barrel': f('rgba(30,20,60,0.3)', 1, 13, 14, 3); f('#3a2010', 2, 1, 12, 14); f('#9a6234', 3, 2, 10, 12); f('#5a3418', 3, 4, 10, 1); f('#5a3418', 3, 11, 10, 1); f('#c08a52', 4, 2, 3, 12); break;
      case 'egg': { const w = Math.sin(t * 6) > 0.7 ? 1 : 0; f('rgba(30,20,60,0.3)', 3, 13, 10, 3); f('#241a30', 3 + w, 2, 10, 13); f('#fff2d0', 4 + w, 3, 8, 11); f('#f08a3a', 5 + w, 6, 3, 2); f('#f08a3a', 9 + w, 9, 2, 2); f('#ffffff', 5 + w, 4, 2, 2); break; }
      case 'anvil': f('rgba(30,20,60,0.3)', 0, 13, 16, 3); f('#241a30', 1, 4, 14, 10); f('#7a7090', 2, 5, 12, 3); f('#b0a8c0', 2, 5, 12, 1); f('#4a4060', 5, 8, 6, 5); f('#ff9a2a', 12, 1 + Math.round(Math.sin(t * 9)), 2, 2); break;
      case 'rug': f('#a84a4a', -8, 2, 32, 14); f('#e8b040', -6, 4, 28, 10); f('#a84a4a', -4, 6, 24, 6); break;
      case 'window': f('#3a2010', 2, -12, 12, 10); f('#4a6aa0', 3, -11, 10, 8); f('#9ac8e8', 3, -11, 4, 3); f('#3a2010', 7, -11, 1, 8); break;
      case 'stall': f('rgba(30,20,60,0.3)', -8, 13, 32, 4); f('#3a2010', -8, 4, 32, 11); f('#b0783c', -7, 5, 30, 9); f('#e85a5a', -6, 5, 5, 4); f('#f0c040', 0, 5, 5, 4); f('#5ac85a', 6, 5, 5, 4); for (let i = 0; i < 8; i++) f(i % 2 ? '#ffffff' : '#e85a5a', -8 + i * 4, -10, 4, 6); f('#5a3418', -8, -4, 2, 9); f('#5a3418', 22, -4, 2, 9); break;
      case 'chick': { const h = Math.abs(Math.sin(t * 5)) * 2 | 0; f('rgba(30,20,60,0.25)', 5, 12, 6, 2); f('#241a30', 4, 5 - h, 8, 8); f('#ffe04a', 5, 6 - h, 6, 6); f('#fff4a0', 5, 6 - h, 3, 2); f('#241a30', 9, 7 - h, 1, 1); f('#ff9a2a', 11, 8 - h, 2, 1); break; }
    }
  }

  // ---------- API de roteiro (usada nas regiões) ----------
  const portraitOf = (sp) => { if (!sp) return null; if (sp === 'heroi') return Game.heroSprite('down', 0); if (window.Creatures && Creatures.defs[sp]) return (Creatures.portrait && Creatures.portrait(sp)) || Creatures.map(sp, 0); return null; };
  const API = {
    get p() { return Game.p; },
    world: World,
    flag: k => !!Game.p.flags[k],
    set: (k, v = true) => { Game.p.flags[k] = v; },
    kind: n => { Game.p.kindness += n; },
    // fala: G.say('Vovó', 'texto', npc|{sprite})
    say(who, text, o = {}) {
      const sprite = o.sprite || (o.kind === 'npc' ? o.sprite : null);
      const portrait = o.portrait || portraitOf(sprite || o.p) || (o.look ? Hero.mapSprite(o.look, {}, 'down', 0) : null);
      return UI.dialog(who, text, { portrait, color: o.color, pitch: NPC_PITCH[sprite || o.p] || o.pitch });
    },
    pipoca(text) { return UI.dialog('Pipoca', text, { portrait: portraitOf('pipoca'), color: '#f08a3a', pitch: 1.6 }); },
    hero(text) { return UI.dialog(Game.p.name, text, { portrait: portraitOf('heroi'), color: '#5ac85a' }); },
    choice: (prompt, opts) => UI.choice(prompt, opts),
    wait: s => new Promise(r => Tween.wait(s, r)),
    async give(item, qty = 1) {
      const P = Game.p;
      if (item === 'cristal') { P.crystals += qty; return UI.gotItem(qty > 1 ? `${qty} Cristais!` : 'Um Cristal!', UI.icon('cristal'), '#5ac8ff', 'Use na oficina da Vovó.'); }
      if (item === 'coracao') { P.hearts++; P.hp = Game.stats().maxhp; return UI.gotItem('Coração Inteiro!', UI.icon('coracao'), '#e85a5a', 'Sua vida máxima aumentou.'); }
      if (item === 'moedas') { P.coins += qty; return UI.gotItem(`${qty} moedas!`, UI.icon('moeda')); }
      if (typeof item === 'string') {
        const d = Data.ITEMS[item];
        if (d.kind === 'key') { P.keys[item] = (P.keys[item] || 0) + qty; return UI.gotItem(d.name + '!', UI.icon(d.icon), '#f0c040'); }
        P.bag[item] = (P.bag[item] || 0) + qty;
        return UI.gotItem(qty > 1 ? `${qty}x ${d.name}!` : d.name + '!', UI.icon(d.icon), '#5ac85a', d.desc);
      }
      if (item && item.kind === 'equip') {
        P.inv.push(item);
        if (item.ability) P.abilities[item.ability] = true;
        const cur = P.equip[item.slot];
        const better = Data.equipScore(item) > Data.equipScore(cur);
        const rar = Data.RARITY[item.rarity];
        await UI.gotItem(item.name + '!', UI.itemIcon(item), rar.color, '★'.repeat(item.rarity) + ' ' + rar.name);
        if (!cur || item.unique || better) {
          const i = await UI.choice(better || !cur ? 'Esse é melhor! Quer usar agora?' : 'Quer usar agora?', [{ label: 'Usar!', icon: UI.itemIcon(item), hue: 130 }, { label: 'Guardar', icon: 'mochila', hue: 215 }]);
          if (i === 0) API.equip(item);
        }
      }
    },
    equip(item) {
      const P = Game.p; P.equip[item.slot] = item; Hero.clearCache && 0;
      const st = Game.stats(); if (P.hp > st.maxhp) P.hp = st.maxhp;
      Audio.sfx('item');
    },
    learn(ability, text) { Game.p.abilities[ability] = true; },
    heal() { Game.p.hp = Game.stats().maxhp; },
    async fountain() {
      const P = Game.p;
      const cure = async () => {
        Audio.sfx('heal'); API.heal(); P.respawn = { screen: World.scr.id, x: World.player.x, y: World.player.y };
        Gfx.Particles.burst(World.player.px + 8, World.player.py + OY, 20, { colors: ['#9ad8ff', '#ffffff', '#fff6a0'], speed: 1.2, g: -0.03, life: 40 });
        Game.save();
      };
      // depois do Javali, toda Fonte tem a Oficina da Vovó (até o material Aurora)
      if (!P.flags.pedra1) { await cure(); await UI.dialog(null, 'A fonte brilhou! Vida cheia e jogo salvo.', { color: '#5ac8ff' }); return; }
      const c = await UI.choice('A fonte brilhou! O que vamos fazer?', [{ label: 'Curar', icon: 'coracao', hue: 200 }, { label: 'Oficina', icon: 'engrenagem', hue: 40 }]);
      await cure();
      if (c === 1) await Menu.forge();
      else await UI.dialog(null, 'Vida cheia e jogo salvo.', { color: '#5ac8ff' });
    },
    async unlock(door) {
      const P = Game.p; const k = door.big ? 'chave_grande' : 'chave';
      if (P.keys[k] > 0) { P.keys[k]--; P.flags[door.flag] = true; World.ents.splice(World.ents.indexOf(door), 1); World.map[door.y][door.x] = ','; Audio.sfx('door'); Audio.sfx('puzzle'); await UI.dialog(null, door.big ? 'A Chave Grande abriu a porta!' : 'A chave abriu a porta!'); }
      else await UI.dialog(null, door.big ? 'Uma porta enorme. Precisa da Chave Grande.' : 'Trancada. Precisa de uma chave pequena.');
    },
    battle(list, opts = {}) {
      return new Promise(res => {
        World.busy = true; Audio.sfx('encounter'); Audio.stopMusic();
        Engine.flash = 0.8;
        World.spiral = { t: 0, done: () => { Battle.start(list.map(e => typeof e === 'string' ? { type: e } : e), Object.assign({ region: World.scr.regionNum, biome: World.scr.biome }, opts)).then(r => { Audio.play(World.scr.music); if (r === 'lose') { World.busy = false; setTimeout(() => World.respawn(World.entry), 50); } res(r); }); } };
      });
    },
    async levelUps(ups) {
      for (const u of ups) {
        Audio.sfx('levelup');
        await UI.gotItem(`Nível ${u.level}!`, UI.icon('estrela'), '#ffd84a', 'Você ficou mais forte!');
        for (const s of u.learned) await UI.gotItem('Novo golpe: ' + Data.SKILLS[s].name + '!', UI.icon(Data.SKILLS[s].elem || 'golpes'), '#d07aff', Data.SKILLS[s].desc);
      }
    },
    warp(id, x, y, dir) { return new Promise(r => { World.fadeTo(id, x, y, dir); setTimeout(r, 450); }); },
    npc: id => World.ents.find(e => e.id === id),
    async walkNpc(id, path, speed = 0.18) { // path: 'llrruudd'
      const n = API.npc(id); if (!n) return;
      for (const c of path) {
        const d = { l: [-1, 0, 'left'], r: [1, 0, 'right'], u: [0, -1, 'up'], d: [0, 1, 'down'] }[c];
        n.dir = d[2]; n.x += d[0]; n.y += d[1]; n.moving = true;
        await new Promise(r => Tween.to(n, { px: n.x * TS, py: n.y * TS }, speed, 'linear', r)); n.moving = false;
      }
    },
    async walkHero(path) {
      const pl = World.player;
      for (const c of path) {
        const d = { l: [-1, 0, 'left'], r: [1, 0, 'right'], u: [0, -1, 'up'], d: [0, 1, 'down'] }[c];
        pl.dir = d[2]; pl.x += d[0]; pl.y += d[1]; pl.moving = true; pl.frame = 1;
        await new Promise(r => Tween.to(pl, { px: pl.x * TS, py: pl.y * TS }, 0.2, 'linear', r)); pl.moving = false;
      }
      Game.p.x = pl.x; Game.p.y = pl.y;
    },
    face(dir) { World.player.dir = dir; },
    removeNpc(id) { const n = API.npc(id); if (n) World.ents.splice(World.ents.indexOf(n), 1); },
    shake(n = 6) { Engine.shake = n; },
    flash(c = '#fff') { Engine.flash = 1; Engine.flashColor = c; },
    setTile(x, y, ch) { World.map[y][x] = ch; World.redrawTile(x, y); },
    sfx: n => Audio.sfx(n),
    music: n => Audio.play(n),
    save: () => Game.save(),
    async ability(name, title, text) {
      Game.p.abilities[name] = true;
      Audio.sfx('levelup');
      await UI.gotItem(title, UI.icon('estrela'), '#ffd84a', text);
    },
    async shop(items) { return Menu.shop(items); },
    async forge() { return Menu.forge(); },
  };

  // grava quando o app vai para o segundo plano ou a página fecha
  window.addEventListener('pagehide', () => Game.saveIfPlaying());
  document.addEventListener('visibilitychange', () => { if (document.hidden) Game.saveIfPlaying(); });

  window.Game = Game; window.World = World; window.WorldAPI = API; window.SCREENS = SCREENS; window.REGIONS = REGIONS;
  window.registerRegion = region;
})();
