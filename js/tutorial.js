// Tutorial sem leitura (B1): mão animada mostrando o gesto, no máximo 2 vezes por dica, some quando a criança acerta.
// Estado salvo em Game.p.tut = { walk|a|lutar|ring|defender|menu: { n: vezes mostradas, done: 0|1 } }.
//
// WRAPS (nenhum arquivo alheio foi editado; cada método original é guardado e chamado):
//  0. Engine.push        -> na 1ª cena de batalha, embrulha os métodos do protótipo da batalha (1 a 5 abaixo;
//                           o protótipo não é exportado por battle.js, só Battle.start).
//  1. Battle.start       -> conta a sessão de batalha (uma dica de batalha por luta).
//  2. Scene.pick         -> depois: ação 'attack' conclui "lutar"; 'defend' conclui "defender".
//  3. Scene.ringPrompt   -> depois: resultado 'perfect' ou 'good' conclui "ring".
//  4. Scene.drawHeroInfo  -> depois: repinta a barra de vida com a paleta acessível.
//  5. Scene.drawEnemyInfo -> depois: repinta as barras dos inimigos com a paleta acessível.
//  6. World.interact     -> antes: se o contexto é falar/abrir/pegar, conclui "a".
//  7. World.drawHUD      -> depois: barra de vida acessível com número (HP) e contorno.
//  8. Menu.create        -> depois: abrir o menu conclui "menu".
// O desenho da mão entra por Engine.drawTouchControls (definido em main.js: Tutorial.draw).
(function () {
  const W = Engine.W, H = Engine.H, TAU = Math.PI * 2;

  // ---------- paleta de vida acessível (azul-verde / âmbar / vermelho-laranja, mais número e listras no baixo) ----------
  const HP = { hi: '#1fb8a0', mid: '#f0b020', lo: '#f0603a', track: '#241a30' };
  const hpColor = k => k > 0.5 ? HP.hi : k > 0.25 ? HP.mid : HP.lo;
  function hpFill(ctx, x, y, w, h, k) {
    const fw = Math.round(w * Math.max(0, Math.min(1, k)));
    if (fw <= 0) return;
    ctx.fillStyle = hpColor(k); ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, fw, Math.max(1, h >> 2));
    if (k <= 0.25) { ctx.fillStyle = 'rgba(36,26,48,0.55)'; for (let i = 0; i < fw; i += 4) ctx.fillRect(x + i, y, 2, h); } // listras: não depende só da cor
  }
  const OUT = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
  function outlined(ctx, text, x, y, color, out) {
    out = out || '#241a30';
    for (const [dx, dy] of OUT) Font.draw(ctx, text, x + dx, y + dy, out);
    Font.draw(ctx, text, x, y, color);
  }
  UI.outlined = outlined; UI.hpColor = hpColor;

  // ---------- estado ----------
  function rec(k) { const P = window.Game && Game.p; if (!P) return null; P.tut = P.tut || {}; return P.tut[k] || (P.tut[k] = { n: 0, done: 0 }); }
  const isDone = k => { const r = rec(k); return !r || !!r.done; };
  const isBattle = t => !!t && typeof t.ringPrompt === 'function';
  let cur = null, bsess = 0;
  const lock = {};
  function done(k) { const r = rec(k); if (r) r.done = 1; if (cur && cur.key === k) cur = null; }

  // ---------- wraps ----------
  function wrap(obj, name, fn) { if (!obj || typeof obj[name] !== 'function') return; const o = obj[name]; obj[name] = function () { return fn.call(this, o, arguments); }; }
  wrap(Battle, 'start', function (o, a) { bsess++; return o.apply(this, a); });
  function wrapScene(proto) {
  wrap(proto, 'pick', function (o, a) {
    const act = a[0]; if (act && act.kind === 'attack') done('lutar'); else if (act && act.kind === 'defend') done('defender');
    return o.apply(this, a);
  });
  wrap(proto, 'ringPrompt', function (o, a) {
    const r = o.apply(this, a);
    r.result.then(res => { if (res === 'perfect' || res === 'good') done('ring'); });
    return r;
  });
  wrap(proto, 'drawHeroInfo', function (o, a) {
    o.apply(this, a);
    const ctx = a[0], P = Game.p, st = this.st, x = W - 196, y = this.ui === 'bag' ? H - 138 : H - 104, w = 190;
    ctx.fillStyle = HP.track; ctx.fillRect(x + 6, y + 17, w - 60, 6);
    hpFill(ctx, x + 7, y + 18, w - 62, 4, P.hp / st.maxhp);
  });
  wrap(proto, 'drawEnemyInfo', function (o, a) {
    o.apply(this, a);
    const ctx = a[0];
    this.enemies.filter(e => !e.removed && !e.dead).slice(0, 3).forEach((e, i) => {
      const x = 64, y = 4 + i * 26, w = 140;
      ctx.fillStyle = HP.track; ctx.fillRect(x + 6, y + 15, w - 12, 5);
      hpFill(ctx, x + 7, y + 16, w - 14, 3, e.hp / e.maxhp);
    });
  });
  }
  wrap(Engine, 'push', function (o, a) {
    const pr = a[0] && Object.getPrototypeOf(a[0]);
    if (pr && typeof pr.ringPrompt === 'function' && !pr._tutWrapped) { pr._tutWrapped = true; wrapScene(pr); }
    return o.apply(this, a);
  });
  wrap(World, 'interact', function (o, a) {
    const c = UI.touchContext(); if (c === 'falar' || c === 'abrir' || c === 'pegar') done('a');
    return o.apply(this, a);
  });
  wrap(World, 'drawHUD', function (o, a) {
    o.apply(this, a);
    const ctx = a[0], P = Game.p, st = Game.stats(), k = Math.max(0, P.hp / st.maxhp);
    ctx.fillStyle = HP.track; ctx.fillRect(19, 3, 72, 11);
    ctx.fillStyle = '#4a2030'; ctx.fillRect(20, 4, 70, 9);
    hpFill(ctx, 20, 4, 70, 9, k);
    outlined(ctx, `${P.hp}/${st.maxhp}`, Math.round(55 - Font.width(`${P.hp}/${st.maxhp}`) / 2), 3, '#ffffff');
  });
  wrap(Menu, 'create', function (o, a) { done('menu'); return o.apply(this, a); });

  // ---------- mão (ponta do dedo em 0,0) ----------
  const HAND = [
    '....oo......', '...owwo.....', '...owwo.....', '...owwo.....', '...owwooo...', '...owwowwoo.', '.ooowwowwowo',
    'owwowwwwwwwo', 'owwwwwwwwwwo', '.owwwwwwwwwo', '..owwwwwwwwo', '..owwwwwwwo.', '...owwwwwwo.', '...oooooooo.',
  ];
  let handC = null;
  function handCanvas() {
    if (handC) return handC;
    handC = Gfx.makeCanvas(12, 14); const x = handC.getContext('2d');
    HAND.forEach((row, j) => row.split('').forEach((ch, i) => { if (ch === '.') return; x.fillStyle = ch === 'o' ? '#241a30' : '#ffffff'; x.fillRect(i, j, 1, 1); }));
    x.fillStyle = '#e8d8f0'; for (let j = 8; j < 13; j++) x.fillRect(9, j, 1, 1);
    return handC;
  }
  function drawHand(ctx, fx, fy, a) {
    const c = handCanvas();
    ctx.globalAlpha = 0.35 * a; ctx.fillStyle = '#000'; ctx.fillRect(Math.round(fx - 8), Math.round(fy + 26), 18, 2);
    ctx.globalAlpha = a; ctx.drawImage(c, Math.round(fx - 4.5 * 2), Math.round(fy), 24, 28); ctx.globalAlpha = 1;
  }
  function glow(ctx, x, y, r, a, col) { ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(UI.glowCanvas(col || '#fff2a0', 56), Math.round(x - r), Math.round(y - r), r * 2, r * 2); ctx.globalAlpha = 1; }
  function pulseRing(ctx, x, y, r, t, col) {
    const k = (t % 50) / 50;
    ctx.strokeStyle = '#241a30'; ctx.lineWidth = 3; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x, y, r + k * 9, 0, TAU); ctx.stroke();
    ctx.strokeStyle = col || '#ffe870'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r + k * 9, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  function pulseRect(ctx, r, t) {
    const k = (Math.sin(t / 8) + 1) / 2;
    ctx.strokeStyle = '#241a30'; ctx.lineWidth = 4; ctx.strokeRect(r.x - 2 - k, r.y - 2 - k, r.w + 4 + 2 * k, r.h + 4 + 2 * k);
    ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 2; ctx.strokeRect(r.x - 2 - k, r.y - 2 - k, r.w + 4 + 2 * k, r.h + 4 + 2 * k);
  }
  const tapDy = (t, per) => { const p = (t % per) / per; return (p < 0.5 ? p * 2 : (1 - p) * 2) * 6; };

  // ---------- dicas ----------
  const DELAY = { walk: 75, a: 20, menu: 90, lutar: 25, defender: 20, ring: 0 };
  const BATTLE_KEYS = { lutar: 1, defender: 1, ring: 1 };
  const MAXN = 2, MAXT = 600;

  function candidate() {
    const top = Engine.top(); if (!top || !Game.p) return null;
    if (isBattle(top) && top.enemies && !top.over) {
      if (top.ring && !top.ring.done) return 'ring';
      if (top.ui === 'menu' && !top.vic) {
        if (!isDone('lutar')) return 'lutar';
        const st = top.st;
        if (!isDone('defender') && st && (Game.p.hp / st.maxhp < 0.7 || (top.turn || 0) >= 2)) return 'defender';
      }
      return null;
    }
    if (top === World && !World.busy && !World.fade && !World.spiral) {
      const ctxA = UI.touchContext(), touch = Input.usingTouch;
      if (!touch) return null; // gestos do mundo só para toque
      if ((ctxA === 'falar' || ctxA === 'abrir') && !isDone('walk')) return 'a';
      if (!isDone('walk') && ctxA === 'atacar') return 'walk';
      if (isDone('walk') && (ctxA === 'falar' || ctxA === 'abrir')) return 'a';
      if (isDone('lutar') && !isDone('menu')) return 'menu';
    }
    return null;
  }

  let lastFrame = -1, lastTile = null, steps = 0;
  function tick() {
    if (!Game.p) { cur = null; return; }
    const top = Engine.top();
    // passos andados (qualquer entrada) concluem "walk"
    if (top === World && World.player) {
      const t = World.player.x + ',' + World.player.y + ',' + (World.scr && World.scr.id);
      if (lastTile && t !== lastTile) { const a = lastTile.split(','), b = t.split(','); if (a[2] === b[2] && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1 && ++steps >= 3) done('walk'); }
      lastTile = t;
    } else lastTile = null;
    const c = candidate();
    for (const k in lock) { if (BATTLE_KEYS[k] ? lock[k] !== bsess : c !== k) delete lock[k]; }
    if (cur && cur.key !== c) { lock[cur.key] = BATTLE_KEYS[cur.key] ? bsess : true; cur = null; }
    if (!cur && c && !lock[c]) { const r = rec(c); if (r && !r.done && r.n < MAXN) cur = { key: c, t: 0, shown: false }; }
    if (!cur) return;
    cur.t++;
    if (!cur.shown && cur.t >= DELAY[cur.key]) { cur.shown = true; rec(cur.key).n++; }
    if (cur.shown && cur.t > DELAY[cur.key] + MAXT) { lock[cur.key] = BATTLE_KEYS[cur.key] ? bsess : true; cur = null; }
  }

  function draw(ctx) {
    if (Engine.frame !== lastFrame) { lastFrame = Engine.frame; tick(); }
    if (!cur || !cur.shown) return;
    const t = cur.t - DELAY[cur.key], k = cur.key;
    const fade = Math.min(1, t / 12);
    if (k === 'walk') {
      const bx = 52, by = H - 52, p = (t % 100) / 100;
      pulseRing(ctx, bx, by, 32, t, '#ffe870');
      const e = p < 0.2 ? 0 : p < 0.75 ? UI.ease.out((p - 0.2) / 0.55) : 1, fx = bx - 16 + e * 32;
      const pa = p < 0.1 ? p / 0.1 : p > 0.85 ? (1 - p) / 0.15 : 1;
      for (let i = 0; i < 5; i++) { const dx = bx - 16 + (i / 4) * 32; ctx.fillStyle = '#241a30'; ctx.fillRect(dx - 2, by - 1, 5, 5); ctx.fillStyle = '#ffe870'; ctx.fillRect(dx - 1, by, 3, 3); }
      glow(ctx, fx, by + 2, 16, 0.7 * pa);
      drawHand(ctx, fx, by + 2, pa * fade);
    } else if (k === 'a') {
      const a = UI.TC.aBtn; pulseRing(ctx, a.x, a.y, a.r + 2, t, '#ffe870');
      glow(ctx, a.x, a.y, 30, 0.35 + 0.2 * Math.sin(t / 6));
      drawHand(ctx, a.x + 3, a.y + 4 + tapDy(t, 60), fade);
    } else if (k === 'menu') {
      const r = { x: W - 24, y: 1, w: 22, h: 15 };
      pulseRect(ctx, r, t); drawHand(ctx, r.x + 11, r.y + 12 + tapDy(t, 60), fade);
    } else if (k === 'lutar' || k === 'defender') {
      const r = Engine.top().btnRect(k, k === 'lutar' ? 0 : 3);
      pulseRect(ctx, r, t); drawHand(ctx, r.x + r.w * 0.8, r.y + r.h * 0.6 + tapDy(t, 60), fade);
    } else if (k === 'ring' && Engine.top().ring) {
      const r = Engine.top().ring, cx = r.target.x, cy = r.target.ty - 22, r0 = r.small ? 7 : 10;
      const close = Math.max(0, 1 - r.t / r.dur), inWin = Math.abs(r.t - r.dur) <= r.win / 2;
      // alvo fixo onde o anel vai fechar + brilho que cresce até o momento certo
      ctx.strokeStyle = '#241a30'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r0 + 3, 0, TAU); ctx.stroke();
      ctx.strokeStyle = inWin ? '#ffffff' : '#ffe870'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r0 + 3, 0, TAU); ctx.stroke();
      glow(ctx, cx, cy, 22 + (inWin ? 12 : 0), inWin ? 0.95 : (1 - close) * (1 - close) * 0.6, inWin ? '#ffffff' : '#fff2a0');
      drawHand(ctx, cx + 5, cy + 3 + (inWin ? 4 : 0), 1);
    }
  }

  window.Tutorial = { draw, done, outlined, hpColor };
})();
