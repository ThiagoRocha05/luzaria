// Região 10 (pós-jogo): Torre dos Desafios. Aparece no Vale depois de zerar (flag 'zerou').
// 20 andares fixos (níveis 40 a 50): batalha e puzzle alternados, revanches de chefes,
// Fonte a cada 5 andares, elevador no térreo e a Sombra de Névoa no topo.
(function () {
  const TOPO = 20;
  const sid = n => n === 0 ? 'torre:0,0' : `torre:0,-${n}`;
  const lvlAndar = n => 40 + Math.round((n - 1) * 10 / 19);
  const PALETAS = ['grutas', 'caverna', 'ceu', 'torre_aurora'];
  const biomeAndar = n => PALETAS[Math.floor((n - 1) / 5)];
  const musicAndar = n => n <= 10 ? 'caverna' : 'ceu';
  const maxAndar = P => P.flags.torre_max || 0;
  const CHECKPOINTS = [5, 10, 15];
  // revanche: nível original +20, mas dentro da faixa do andar (andar a andar+1)
  const lvlChefe = (type, n, orig) => Math.max(lvlAndar(n), Math.min(lvlAndar(n) + 1, orig + 20));

  // ---------- Extensões do motor (só em tempo de execução, sem editar outros arquivos) ----------
  if (window.Tiles && Tiles.BIOMES && !Tiles.BIOMES.torre_aurora) {
    Tiles.BIOMES.torre_aurora = Object.assign({}, Tiles.BIOMES.ceu, {
      g: ['#c8945a', '#dcb078', '#ecca96', '#fbe6be'],
      cliff: ['#a8703a', '#c48e50', '#e2b26e', '#6a4220'],
      acc: ['#ffe04a', '#ff9ac8', '#ffffff', '#9ae8ff'],
      sky: ['#e8904a', '#ffe0a0'], amb: 'sparkle',
    });
  }
  // escadas '^' (subir) e '^' com at {down:true} (descer) desenhadas por cima do chão
  function drawStairs(ctx, screen, B) {
    const at = screen.at || {};
    for (let ty = 0; ty < screen.map.length; ty++) for (let tx = 0; tx < screen.map[ty].length; tx++) {
      if (screen.map[ty][tx] !== '^') continue;
      const x = tx * 16, y = ty * 16, down = !!(at[tx + ',' + ty] || {}).down;
      const c = B.cliff, p = B.p;
      ctx.fillStyle = c[3]; ctx.fillRect(x, y, 16, 16);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = down ? p[Math.max(0, 2 - i)] : p[i]; ctx.fillRect(x + 1, y + i * 4, 14, 3);
        ctx.fillStyle = c[3]; ctx.fillRect(x + 1, y + i * 4 + 3, 14, 1);
      }
      ctx.fillStyle = '#ffd84a';
      if (down) { ctx.fillRect(x + 7, y + 5, 2, 5); ctx.fillRect(x + 5, y + 9, 6, 1); ctx.fillRect(x + 6, y + 10, 4, 1); }
      else { ctx.fillRect(x + 7, y + 6, 2, 5); ctx.fillRect(x + 5, y + 6, 6, 1); ctx.fillRect(x + 6, y + 5, 4, 1); }
    }
  }
  if (window.Tiles && Tiles.bake && !Tiles._torreStairs) {
    Tiles._torreStairs = true;
    const bake0 = Tiles.bake;
    Tiles.bake = function (screen) {
      const b = bake0.apply(this, arguments);
      try { if (screen && screen.region === 'torre') drawStairs(b.base.getContext('2d'), screen, b.B); } catch (err) { console.error(err); }
      return b;
    };
  }
  // Sombra de Névoa: usa o desenho do Nimbo Guarda (a batalha aplica a névoa por cima)
  if (window.Creatures && Creatures.defs && Creatures.defs.nimbo_guarda && !Creatures.defs.sombra_nevoa) {
    Creatures.defs.sombra_nevoa = Object.assign({}, Creatures.defs.nimbo_guarda, { name: 'Sombra de Névoa' });
  }
  if (window.Data && Data.ENEMIES) Object.assign(Data.ENEMIES, {
    sombra_nevoa: { name: 'Sombra de Névoa', elem: 'nevoa', lvl: 52, hp: 3.4, atk: 1.05, def: 1.1, agi: 9, ai: ['boss_sombra'], boss: true, region: 10 },
  });
  // Sombra: imita os chefes. Avisa a investida (Defenda!) e vira fumaça (golpes fracos).
  if (window.Bosses) Bosses.boss_sombra = async (sc, e) => {
    if (e.charging) {
      e.charging = false;
      await sc.say('A Sombra correu igual ao Javali!');
      if (sc.hero.defending) {
        Audio.sfx('block'); Engine.shake = 8;
        sc.num(sc.heroPos().x, sc.heroPos().y - 60, 'BONK!', '#8ad8ff');
        e.stunned = 1;
        await sc.say('Bateu no escudo! A Sombra ficou tonta!');
      } else await sc.enemyHit(e, 2.1, 'INVESTIDA');
      return;
    }
    if (e.shell) { e.shell = false; await sc.say('A Sombra ficou sólida de novo. Ataque!'); }
    if (!e.half && e.hp <= e.maxhp * 0.5) {
      e.half = true; Audio.sfx('magic');
      await sc.say('A Sombra está ficando clarinha!');
      await sc.say('Luz do sol vence névoa. Use golpes de Sol!');
    }
    const ph = e.turns % 4;
    if (ph === 0) { e.charging = true; Audio.sfx('magic'); await sc.say('A Sombra imitou o Javali: "Vou correr!" Defenda!'); return; }
    if (ph === 2) { e.shell = true; Audio.sfx('block'); await sc.say('A Sombra virou fumaça! Golpes quase não pegam.'); await sc.enemyHit(e, 0.8, 'NÉVOA'); return; }
    await sc.enemyHit(e, 1);
  };

  // ---------- Personagens ----------
  const pipocaCheer = ['Mais um andar! A gente é imparável!', 'Uhul! A torre treme de medo da gente!', 'Isso! Pipoca aprova esse golpe!'];
  const coruja = { name: 'Coruja Ascensorista', sprite: 'cientista_coruja' };
  const sabia = { name: 'Sabiá Placar', sprite: 'sabia' };
  const porteira = { name: 'Nuvenzinha Porteira', sprite: 'nuvenzinha' };
  const sol = (slot, opts) => Data.makeEquip(slot, 'sol', Object.assign({ rarity: 4 }, opts));

  function alcancou(G, n) { if (maxAndar(G.p) < n) G.set('torre_max', n); }

  async function chegou(G, n) {
    alcancou(G, n);
    if (G.flag('torre_cp' + n)) return;
    G.set('torre_cp' + n);
    if (n === 1) { await G.pipoca('Andar 1! Faltam só dezenove. Só!'); return; }
    if (CHECKPOINTS.includes(n)) {
      G.sfx('star');
      await G.say(null, `Andar ${n}! Fonte e elevador liberados.`, { color: '#5ac8ff' });
      return;
    }
    if (n === 11) { await G.pipoca('Olha, nuvens dentro da torre! Que chique!'); return; }
    if (n === 16) { await G.pipoca('Tudo dourado aqui! Estamos perto do topo!'); return; }
    if (n === TOPO) await G.pipoca('O topo! Sinto uma névoa bem forte ali.');
  }

  // ---------- Mapas ----------
  const BAIXO = ['##########,,,###########', '##########.^.###########', '########################'];
  const TPL = {
    A: [
      '########################',
      '##########.^.###########',
      '##########...###########',
      '###o......,,,......o####',
      '##........,,,.........##',
      '##..T.....,,,......T..##',
      '##........,,,.........##',
      '##..T.....,,,......T..##',
      '##........,,,.........##',
      '###o......,,,......o####',
      ...BAIXO,
    ],
    B: [
      '########################',
      '##########.^.###########',
      '##########...###########',
      '##o..~~~..,,,..~~~...o##',
      '##...~~~..,,,..~~~....##',
      '##........,,,.........##',
      '##..T.....,,,......T..##',
      '##........,,,.........##',
      '##...~~~..,,,..~~~....##',
      '##o..~~~..,,,..~~~...o##',
      ...BAIXO,
    ],
    CP: [
      '########################',
      '##########.^.###########',
      '#########.....##########',
      '##o..................o##',
      '##....................##',
      '##..T..............T..##',
      '##....................##',
      '##...F..........S.....##',
      '##....................##',
      '##o..................o##',
      ...BAIXO,
    ],
  };
  const TOPO_PUZZLE = ['########################', '###########^############', '########################'];

  function stairs(n) {
    return [
      { x: 11, y: 1, to: n < TOPO ? sid(n + 1) : sid(0), tx: 11, ty: n < TOPO ? 10 : 3, dir: n < TOPO ? 'up' : 'down' },
      { x: 11, y: 11, to: sid(n - 1), tx: 11, ty: 2, dir: 'down' },
    ];
  }

  // ---------- Andares de batalha ----------
  async function luta(G, n, cfg) {
    for (const l of cfg.lines) await G.say(cfg.who, l, { sprite: cfg.sprite });
    const r = await G.battle(cfg.foes, cfg.boss ? { music: cfg.music || 'boss' } : {});
    if (r === 'win') {
      G.set('torre_b' + n); G.removeNpc('torre_guarda' + n);
      if (cfg.boss) { G.flash('#fff6c0'); await G.say(null, 'A cópia de névoa virou fumacinha!', { color: '#c8a0ff' }); }
      if (cfg.win) await cfg.win(G);
      else await G.pipoca(pipocaCheer[n % pipocaCheer.length]);
      if (CHECKPOINTS.includes(n)) G.heal();
      G.save();
    } else if (r === 'flee') await G.walkHero('d');
  }

  function battleFloor(n, cfg) {
    const cp = CHECKPOINTS.includes(n) || n === TOPO;
    const gy = cp ? 2 : 4;
    const scr = {
      name: `Andar ${n}: ${cfg.name}`, biome: biomeAndar(n), music: musicAndar(n), seed: 100 + n * 7,
      map: TPL[cp ? 'CP' : cfg.tpl || 'A'], safe: cp,
      at: Object.assign({ '11,11': { down: true } }, cp ? { '16,7': { text: n === TOPO ? 'Topo da Torre. A Sombra de Névoa espera.' : `Andar ${n}. Fonte: vida cheia e jogo salvo.` } } : {}),
      warps: stairs(n),
      npcs: [{ id: 'torre_guarda' + n, name: cfg.who, sprite: cfg.sprite, x: 11, y: gy, mark: '!', fixed: true, if: P => !P.flags['torre_b' + n], talk: G => luta(G, n, cfg) }],
      triggers: [cp ? { x: 3, y: 3, w: 18, h: 1, if: P => !P.flags['torre_b' + n], run: G => luta(G, n, cfg) }
        : { x: 2, y: 7, w: 20, h: 1, if: P => !P.flags['torre_b' + n], run: G => luta(G, n, cfg) }],
      onEnter: G => chegou(G, n),
      hint: cfg.hint || 'Vença a luta para liberar a escada!',
    };
    if (cfg.extraNpcs) scr.npcs.push(...cfg.extraNpcs);
    return scr;
  }
  const boss = (n, type, orig, who, lines, win, extra) => Object.assign({ foes: [{ type, lvl: lvlChefe(type, n, orig) }], boss: true, who, sprite: type, lines, win }, extra || {});
  const grupo = (n, list, who, sprite, lines, extra) => Object.assign({ foes: list.map((t, i) => ({ type: t, lvl: lvlAndar(n) - (list.length > 2 ? 3 - i : 0) })), who, sprite, lines }, extra || {});

  // ---------- Andares de puzzle ----------
  const todos = (w, kind, prop) => { const l = w.ents.filter(e => e.kind === kind); return l.length > 0 && l.every(e => e[prop]); };
  function abrePortao(G) { G.world.map[2][11] = ','; G.world.redrawTile(11, 2); }
  function puzzleFloor(n, cfg) {
    return {
      name: `Andar ${n}: ${cfg.name}`, biome: biomeAndar(n), music: musicAndar(n), seed: 100 + n * 7,
      map: [...TOPO_PUZZLE, ...cfg.rows, ...BAIXO],
      at: Object.assign({ '11,11': { down: true } }, cfg.at || {}),
      warps: stairs(n),
      puzzle: (G, w) => cfg.check(w),
      onEnter: async G => {
        if (G.flag('solved:' + sid(n))) abrePortao(G);
        await chegou(G, n);
        if (cfg.intro && !G.flag('torre_pi' + n)) { G.set('torre_pi' + n); await G.pipoca(cfg.intro); }
      },
      onSolve: async G => {
        G.shake(5); G.sfx('door'); abrePortao(G);
        Gfx.Particles.burst(11 * 16 + 8, 2 * 16 + 8, 30, { colors: ['#ffd84a', '#ffffff', '#8ae8ff', '#ff9ac8'], speed: 2, life: 40, size: 2 });
        G.heal(); G.flash('#fff6c0');
        await G.say(null, 'O portão abriu! A torre curou sua vida.', { color: '#5ac8ff' });
        await G.give('cristal', 2);
      },
      hint: cfg.hint,
    };
  }

  const P2 = {
    name: 'Salão dos Blocos', intro: 'Dois blocos, duas placas. E paredes rachadas!',
    rows: [
      '##......_....._.......##',
      '##....................##',
      '##...b..........kkk...##',
      '##..............kbk...##',
      '##..............kkk...##',
      '##....................##',
      '##gggggggggggggggggggg##',
    ],
    at: { '8,3': { blockOnly: true }, '14,3': { blockOnly: true }, },
    check: w => todos(w, 'plate', 'pressed'),
    hint: 'Quebre as paredes rachadas e empurre os blocos nas placas.',
  };
  const P4 = {
    name: 'Sala dos Espelhos', intro: 'Espelhos! Leve o raio de sol até o cristal.',
    rows: [
      '##..........h.........##',
      '##......*...h...M.....##',
      '##..........h.........##',
      '##...........hhhkhhhhh##',
      '##....................##',
      '#Z..............M.....##',
      '##....................##',
    ],
    at: { '1,8': { dir: 'right' }, '16,8': { orient: '\\' }, '16,4': { orient: '/' } },
    check: w => todos(w, 'crystal', 'lit'),
    hint: 'A parede rachada bloqueia o raio. Quebre e gire os espelhos!',
  };
  const P7 = {
    name: 'Câmara das Tochas', intro: 'Quatro tochas apagadas. Hora do fogo!',
    rows: [
      '##hhhhh..........~~~~~##',
      '##h.R.h..........~.R.~##',
      '##hhhhh..........~~w~~##',
      '##....................##',
      '##.IIIII..............##',
      '##.I.R.I..............##',
      '##.IIIII.........R....##',
    ],
    check: w => todos(w, 'torch', 'lit'),
    hint: 'Pule a cerca, derreta o gelo e patine até a ilha.',
  };
  const P9 = {
    name: 'Ponte de Blocos', intro: 'Buracos! Um bloco no buraco vira chão.',
    rows: [
      '##...._........._....C##',
      '##....................##',
      '##gggggggggggggggggggg##',
      '##....................##',
      '##....b.........b.....##',
      '##.....b.........bk...##',
      '##...................S##',
    ],
    at: { '6,3': { blockOnly: true }, '16,3': { blockOnly: true }, '21,3': { loot: 'pocao' }, '21,9': { text: 'Errou? Desça e suba a escada para recomeçar.' } },
    check: w => todos(w, 'plate', 'pressed'),
    hint: 'Primeiro tape o buraco com um bloco. Depois passe o outro.',
  };
  const P12 = {
    name: 'Mirante do Raio', intro: 'Tem um bloco no caminho do raio!',
    rows: [
      '##....................##',
      '#Z.......b.........M..##',
      '##....................##',
      '##.................k..##',
      '##......._............##',
      '##....................##',
      '##...*.............M..##',
    ],
    at: { '1,4': { dir: 'right' }, '19,4': { orient: '/' }, '19,9': { orient: '\\' }, '9,7': { blockOnly: true } },
    check: w => todos(w, 'crystal', 'lit') && todos(w, 'plate', 'pressed'),
    hint: 'Empurre o bloco para a placa. Ele sai do raio!',
  };
  const P14 = {
    name: 'Jardim Gelado', intro: 'Tochas no gelo e blocos nas placas. Ufa!',
    rows: [
      '##IRI.IRI.........IRI.##',
      '##.I...I...........I..##',
      '##....................##',
      '##....................##',
      '##....._......._......##',
      '##....b.........bk....##',
      '##...................S##',
    ],
    at: { '7,7': { blockOnly: true }, '15,7': { blockOnly: true }, '21,9': { text: 'Errou? Desça e suba a escada para recomeçar.' } },
    check: w => todos(w, 'torch', 'lit') && todos(w, 'plate', 'pressed'),
    hint: 'Derreta o gelo das tochas. Depois os blocos nas placas.',
  };
  const P17 = {
    name: 'Fosso de Luz', intro: 'Dois raios, dois cristais. Um espelho no fosso!',
    rows: [
      '#Z............M.......##',
      '##....*...............##',
      '##....................##',
      '##............k.......##',
      '##..ggggg.............##',
      '##..g...g.....*.......##',
      '##..g.M.g.............Z#',
    ],
    at: { '1,3': { dir: 'right' }, '22,9': { dir: 'left' }, '14,3': { orient: '/' }, '6,9': { orient: '/' } },
    check: w => todos(w, 'crystal', 'lit'),
    hint: 'Pule para dentro do fosso e gire o espelho de lá.',
  };
  const P19 = {
    name: 'Grande Desafio', intro: 'Tudo junto: raio, tochas e placas!',
    rows: [
      '#Z...............M...C##',
      '##....................##',
      '##......_..._....k....##',
      '##....................##',
      '##...........b...*.hhh##',
      '##I.....b.........h...##',
      '##RI..............h..R##',
    ],
    at: { '1,3': { dir: 'right' }, '17,3': { orient: '/' }, '8,5': { blockOnly: true }, '12,5': { blockOnly: true }, '21,3': { loot: 'pena' } },
    check: w => todos(w, 'crystal', 'lit') && todos(w, 'torch', 'lit') && todos(w, 'plate', 'pressed'),
    hint: 'Raio no cristal, duas tochas e dois blocos nas placas.',
  };

  // ---------- Recompensas ----------
  const premio = (item, fala) => async G => { await G.give(typeof item === 'function' ? item() : item); if (fala) await G.pipoca(fala); };
  async function cristais(G, q) { await G.give('cristal', q); }

  // ---------- Topo: Sombra de Névoa ----------
  async function venceuSombra(G) {
    G.shake(6); G.flash('#ffffff'); G.sfx('levelup');
    await G.say('Nuvenzinha', 'Ufa! Eu era só uma névoa perdida. Obrigada!', { sprite: 'nuvenzinha' });
    G.set('torre_completa'); G.set('torre_vitorias', (G.p.flags.torre_vitorias || 0) + 1);
    await UI.gotItem('Troféu da Torre!', UI.icon('sol'), '#ffd84a', 'Título: Lenda da Torre');
    await G.give(sol('arma', { type: 'martelo', elem: 'sol', name: 'Martelo da Aurora' }));
    await G.give(sol('peitoral', { perk: 'regen', name: 'Peitoral Prisma' }));
    await G.pipoca('Somos Lendas da Torre! Vou contar pra todo mundo!');
    G.heal(); G.world.buildEntities(); G.save();
  }
  const sombraAmiga = {
    id: 'sombra_amiga', name: 'Nuvem Treinadora', sprite: 'nuvenzinha', x: 7, y: 4, if: P => P.flags.torre_completa,
    talk: async G => {
      await G.say('Nuvem Treinadora', 'Quer treinar contra a Sombra de novo?', { sprite: 'nuvenzinha' });
      const c = await G.choice('', [{ label: 'Treinar!', icon: 'lutar', hue: 25 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
      if (c !== 0) return;
      const r = await G.battle([{ type: 'sombra_nevoa', lvl: 52 }], { music: 'chuvisca' });
      if (r === 'win') {
        G.set('torre_vitorias', (G.p.flags.torre_vitorias || 0) + 1);
        await G.say('Nuvem Treinadora', 'Que luta linda! Leve esses cristais.', { sprite: 'nuvenzinha' });
        await cristais(G, 3); G.save();
      }
    },
  };

  // ---------- Telas ----------
  const screens = {
    'torre:0,0': {
      name: 'Torre dos Desafios: Térreo', biome: 'ceu', music: 'vila', safe: true, seed: 97,
      map: [
        '########################',
        '###########^############',
        '##########.,.###########',
        '##o.......,,,.......o.##',
        '##........,,,.........##',
        '##..T.....,,,......T..##',
        '##........,,,.........##',
        '##...F....,,,....S....##',
        '##........,,,.........##',
        '##..T.....,,,......T..##',
        '##........,,,.........##',
        '##########,,,###########',
        '########################',
      ],
      at: { '17,7': { text: 'Torre dos Desafios. 20 andares. Fonte a cada 5.' } },
      warps: [{ x: 11, y: 1, to: sid(1), tx: 11, ty: 10, dir: 'up' }, { x: 11, y: 11, to: 'vale:1,0', tx: 14, ty: 6, dir: 'down' }],
      npcs: [
        { id: 'torre_coruja', ...coruja, x: 8, y: 4, talk: async G => {
          const m = maxAndar(G.p); const cps = CHECKPOINTS.filter(c => m >= c);
          if (!cps.length) { await G.say(coruja.name, 'Chegue ao andar 5 e eu te levo lá!', coruja); return; }
          await G.say(coruja.name, 'Elevador da Coruja! Segure as penas!', coruja);
          const opts = cps.map((c, i) => ({ label: 'Andar ' + c, icon: 'estrela', hue: [130, 45, 280][i] })).concat([{ label: 'Ficar', icon: 'fugir', hue: 215 }]);
          const c = await G.choice('Para qual andar?', opts);
          if (c < cps.length) { G.sfx('door'); await G.warp(sid(cps[c]), 11, 10, 'up'); }
        } },
        { id: 'torre_sabia', ...sabia, x: 15, y: 4, talk: async G => {
          const P = G.p, m = maxAndar(P);
          if (P.flags.torre_completa) {
            await G.say(sabia.name, 'Piu! Lenda da Torre! Você chegou ao andar 20!', sabia);
            await G.say(sabia.name, `Vitórias contra a Sombra: ${P.flags.torre_vitorias || 1}.`, sabia);
            return;
          }
          if (!m) { await G.say(sabia.name, 'Piu! Ainda sem recorde. Suba a escada!', sabia); return; }
          await G.say(sabia.name, `Piu piu! Seu recorde: andar ${m} de 20.`, sabia);
          await G.say(sabia.name, m >= 15 ? 'Quase no topo! Que asas fortes!' : 'Cada andar te deixa mais forte!', sabia);
        } },
      ],
      onEnter: async G => {
        if (G.flag('torre_intro')) return;
        G.set('torre_intro');
        await G.pipoca('Uau, que torre! A névoa que sobrou se escondeu aqui!');
        await G.pipoca('Ela faz cópias dos chefes. Cópias de névoa!');
        await G.say(sabia.name, 'Piu! Vinte andares. Prêmios lendários lá em cima!', sabia);
      },
      hint: 'A escada fica ao norte. A Coruja leva aos andares de Fonte.',
    },

    // Bloco 1 (grutas)
    [sid(1)]: battleFloor(1, grupo(1, ['lobo_folha', 'sapo_bolha'], 'Lobo-Folha', 'lobo_folha', ['Auuu! A névoa da torre me chamou!', 'Ninguém passa do primeiro andar!'], { name: 'Portão da Névoa' })),
    [sid(2)]: puzzleFloor(2, P2),
    [sid(3)]: battleFloor(3, boss(3, 'javali', 6, 'Eco do Javali', ['Grrr! Treinei muito! Agora corro mais rápido!'], async G => { await cristais(G, 5); }, { name: 'Arena do Javali', tpl: 'B', hint: 'Quando ele disser "Vou correr", Defenda!' })),
    [sid(4)]: puzzleFloor(4, P4),
    [sid(5)]: battleFloor(5, boss(5, 'cogumelao', 12, 'Eco do Cogumelão', ['Hihi! Meus esporos estão mais fortes que nunca!'],
      async G => {
        await G.give(sol('arma', { type: 'espada', elem: 'sol', name: 'Espada do Alvorecer' }));
        await G.give(sol('botas', { perk: 'star', name: 'Botas do Vento Dourado' }));
        await G.pipoca('Equipamento lendário! Brilha mais que eu!');
      }, { name: 'Jardim do Cogumelão', hint: 'Só o cogumelo de chapéu brilhante é o verdadeiro!' })),

    // Bloco 2 (caverna)
    [sid(6)]: battleFloor(6, grupo(6, ['salamandra', 'agua_viva', 'cobrinha_cipo'], 'Salamandra', 'salamandra', ['Tsss! Somos três e estamos animados!'], { name: 'Corredor Quente', tpl: 'B' })),
    [sid(7)]: puzzleFloor(7, P7),
    [sid(8)]: battleFloor(8, boss(8, 'rei_pinca', 22, 'Eco do Rei Pinça', ['Clac-clac! O Rei Pinça quer revanche!'],
      premio(() => sol('escudo', { perk: 'thorns', name: 'Escudo das Marés Douradas' }), 'Um escudo que devolve os golpes! Toma essa!'),
      { name: 'Trono de Conchas', hint: 'Ataque quando ele erguer as garras!' })),
    [sid(9)]: puzzleFloor(9, P9),
    [sid(10)]: battleFloor(10, boss(10, 'besouro_rolador', 27, 'Eco do Besouro', ['Rolei areia o ano inteiro. Prepare o escudo!'],
      async G => {
        await G.give(sol('arma', { type: 'lanca', elem: 'sol', name: 'Lança Raio de Sol' }));
        await G.give(sol('elmo', { perk: 'lucky', name: 'Elmo do Farol' }));
        await G.pipoca('Metade da torre! A gente está voando!');
      }, { name: 'Duna Suspensa', hint: 'Defenda a bola de areia para devolver!' })),

    // Bloco 3 (céu)
    [sid(11)]: battleFloor(11, grupo(11, ['golem_gelo', 'vagalume_azul', 'pinguim_patinador'], 'Golem de Gelo', 'golem_gelo', ['Brrr! Esta nuvem é nossa!', 'O pinguim patina rapidinho. Hehe!'], { name: 'Varanda das Nuvens', hint: 'Quando o Golem preparar um golpe forte, Defenda!' })),
    [sid(12)]: puzzleFloor(12, P12),
    [sid(13)]: battleFloor(13, boss(13, 'jacare_bocejo', 17, 'Eco do Jacaré', ['Aaahh... acordei só para essa revanche. Vamos!'],
      premio(() => sol('arma', { type: 'varinha', elem: 'sol', name: 'Varinha Estelar' }), 'Uma varinha! Golpes mágicos ficam enormes!'),
      { name: 'Lago Sonolento', tpl: 'B', hint: 'Quando ele bocejar, Defenda em silêncio!' })),
    [sid(14)]: puzzleFloor(14, P14),
    [sid(15)]: battleFloor(15, boss(15, 'dragao_fumaca', 32, 'Eco do Fumacinha', ['Cof! Meu fogo está quentinho de novo!'],
      async G => {
        await G.give(sol('arma', { type: 'machado', elem: 'sol', name: 'Machado Solar' }));
        await G.give(sol('braceletes', { perk: 'crit', name: 'Braceletes do Meio-Dia' }));
        await G.pipoca('Só faltam cinco andares! Estou tremendo de emoção!');
      }, { name: 'Ninho de Fumaça', hint: 'Quando ele encher o peito, Defenda ou use água!' })),

    // Bloco 4 (aurora dourada)
    [sid(16)]: battleFloor(16, boss(16, 'friozao', 37, 'Eco do Friozão', ['Brrr! Fiz um boneco de neve gigante: eu!'],
      async G => { await G.give('coracao'); await G.pipoca('Um coração inteiro! Mais vida para o topo!'); },
      { name: 'Salão de Neve Dourada', hint: 'Use fogo quando ele juntar neve!' })),
    [sid(17)]: puzzleFloor(17, P17),
    [sid(18)]: battleFloor(18, boss(18, 'golem_cristal', 43, 'Eco do Golem', ['Mudo de cor mais rápido agora. Preste atenção!'],
      async G => { await cristais(G, 5); await G.pipoca('Penúltimo desafio vencido! Respira, {name}!'); },
      { name: 'Galeria de Prismas', tpl: 'B', hint: 'Veja a cor do Golem e use o elemento que vence!' })),
    [sid(19)]: puzzleFloor(19, P19),
    [sid(20)]: battleFloor(20, {
      name: 'Topo da Torre', who: 'Sombra de Névoa', sprite: 'sombra_nevoa', boss: true, music: 'chuvisca',
      foes: [{ type: 'sombra_nevoa', lvl: 52 }],
      lines: ['Eu sou a última névoa do mundo.', 'Copiei todos os chefes. Sou todos eles!', 'Vamos ver se você brilha de verdade!'],
      win: venceuSombra, hint: 'Defenda quando ela imitar o Javali. Golpes de Sol!',
      extraNpcs: [sombraAmiga],
    }),
  };

  registerRegion({
    id: 'torre', num: 10, name: 'Torre dos Desafios', biome: 'grutas', music: 'caverna',
    objective: P => P.flags.torre_completa ? 'Você é Lenda da Torre! Treine com a Nuvem no topo.' : `Suba a Torre dos Desafios. Recorde: andar ${maxAndar(P)} de 20.`,
  }, screens);

  // ---------- Entrada no Vale (sem editar r1_vale.js) ----------
  const vale = window.SCREENS && SCREENS['vale:1,0'];
  if (vale) {
    vale.npcs = vale.npcs || [];
    if (!vale.npcs.some(n => n.id === 'torre_porteira')) vale.npcs.push({
      id: 'torre_porteira', ...porteira, x: 14, y: 5, mark: '!', if: P => P.flags.zerou,
      talk: async G => {
        await G.say(porteira.name, 'Uma torre caiu das nuvens! Quer subir?', porteira);
        if (!G.flag('torre_intro')) await G.say(porteira.name, 'Lá dentro tem desafios e prêmios lendários!', porteira);
        const c = await G.choice('', [{ label: 'Entrar na torre', icon: 'estrela', hue: 45 }, { label: 'Depois', icon: 'fugir', hue: 215 }]);
        if (c === 0) { G.sfx('door'); await G.warp('torre:0,0', 11, 10, 'up'); }
      },
    });
    vale.triggers = vale.triggers || [];
    if (!vale.triggers.some(t => t._torre)) vale.triggers.push({
      _torre: true, x: 0, y: 5, w: 24, h: 3, once: 'torre_aviso', if: P => P.flags.zerou,
      run: async G => {
        await G.pipoca('Olha! Uma nuvem porteira! Tem uma torre nova!');
        await G.pipoca('Vamos falar com ela? Eu quero mais aventura!');
      },
    });
  }
})();
