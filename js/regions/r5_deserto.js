// Região 5: Deserto Dourado + Oásis Corcova + masmorra Pirâmide do Sol.
(function () {
  // ---------- Bioma da masmorra (arenito com tochas) ----------
  if (window.Tiles && Tiles.BIOMES && !Tiles.BIOMES.masmorra_deserto) {
    Tiles.BIOMES.masmorra_deserto = Object.assign({}, Tiles.BIOMES.caverna, {
      g: ['#6a4a34', '#80583c', '#966a48', '#ac7e56'], p: ['#7a5a3a', '#9a7448', '#b88c58', '#d8aa6a'],
      cliff: ['#4a3022', '#6a4630', '#8a6040', '#2a1a12'], acc: ['#ffd84a', '#3ac0c0', '#e85a5a', '#ffffff'],
      water: Tiles.BIOMES.deserto.water, amb: 'sand',
    });
  }

  // ---------- Inimigos da região (faixa 22-27) ----------
  if (window.Data && Data.ENEMIES) Object.assign(Data.ENEMIES, {
    escorpiao_brasa: { name: 'Escorpião Brasa', elem: 'fogo', lvl: 22, hp: 1.0, atk: 1.1, def: 1.0, agi: 8, ai: ['poison'], region: 5 },
    lagarto_miragem: { name: 'Lagarto Miragem', elem: 'agua', lvl: 23, hp: 0.9, atk: 1.0, def: 0.9, agi: 13, ai: ['evasive'], region: 5 },
    cacto_bomba: { name: 'Cacto-Bomba', elem: 'planta', lvl: 23, hp: 1.1, atk: 1.0, def: 1.1, agi: 3, ai: ['bomb'], region: 5 },
    besourinho_areia: { name: 'Besourinho de Areia', elem: 'fogo', lvl: 22, hp: 1.0, atk: 0.95, def: 1.3, agi: 6, ai: ['shell'], region: 5 },
    escaravelho_rei: { name: 'Escaravelho Rei', elem: 'fogo', lvl: 26, hp: 2.2, atk: 1.05, def: 1.2, agi: 6, ai: ['boss_escaravelho'], boss: true, region: 5 },
    besouro_rolador: { name: 'Besouro Rolador', elem: 'fogo', lvl: 27, hp: 3.4, atk: 1.05, def: 1.1, agi: 5, ai: ['boss_rolador'], boss: true, region: 5 },
  });
  if (window.Data && Data.ITEMS) Object.assign(Data.ITEMS, {
    agua_fonte: { name: 'Água da Fonte Escondida', kind: 'key', icon: 'agua', desc: 'Fresquinha, para a flor da Sami.' },
  });

  // ---------- Chefes ----------
  if (window.Bosses) {
    const wait = s => new Promise(r => Tween.wait(s, r));
    const summon = (sc, type, lvl, n) => {
      for (let i = 0; i < n; i++) { const d = sc.makeEnemy(type, lvl, sc.enemies.length); d.x = Engine.W + 40; sc.enemies.push(d); }
      sc.layout(); sc.enemies.forEach(o => { if (!o.removed && !o.dead) Tween.to(o, { x: o.tx }, 0.4, 'outQuad'); });
    };
    // Escaravelho Rei: ergue o disco de sol (aviso) e brilha forte. Chama besourinhos uma vez.
    Bosses.boss_escaravelho = async (sc, e) => {
      if (e.charging) { e.charging = false; await sc.enemyHit(e, 2.1, 'BRILHO DOURADO'); return; }
      const helpers = sc.alive().filter(o => o !== e && o.type === 'besourinho_areia');
      if (!helpers.length && !e.called && e.hp <= e.maxhp * 0.6) {
        e.called = true; await sc.say('Escaravelho Rei: "Súditos! Protejam a coroa!"');
        summon(sc, 'besourinho_areia', Math.max(1, e.lvl - 3), 2); await wait(0.45); return;
      }
      if (e.turns % 3 === 0) { e.charging = true; Audio.sfx('magic'); await sc.say('O Escaravelho ergueu o disco de sol! Defenda!'); return; }
      await sc.enemyHit(e, 1);
    };
    // Besouro Rolador: rola uma bola de areia gigante. Se você Defender, o escudo DEVOLVE a bola.
    // Na metade da vida ele se enterra (casco) até a próxima bola: só a bola devolvida o desenterra.
    Bosses.boss_rolador = async (sc, e) => {
      if (e.charging) {
        e.charging = false;
        await sc.say('A bola de areia gigante veio rolando!');
        if (sc.hero.defending) {
          Tween.to(e, { lunge: 1 }, 0.2, 'inQuad'); await wait(0.22);
          Audio.sfx('block'); Engine.shake = 10; Tween.to(e, { lunge: 0 }, 0.3);
          sc.num(sc.heroPos().x, sc.heroPos().y - 60, 'TOING!', '#ffd84a');
          await wait(0.25);
          e.shell = false;
          const dmg = Math.max(1, Math.round(e.maxhp * 0.15));
          sc.damageEnemy(e, dmg, true, 1);
          Gfx.Particles.burst(e.x, e.ty - 20, 30, { colors: ['#f0c47a', '#fbe6a8', '#d89a58'], speed: 2.4, life: 40, size: 2 });
          await wait(0.4);
          if (e.hp <= 0) { await sc.defeatEnemy(e); return; }
          e.stunned = 1;
          await sc.say('O escudo devolveu a bola! Ele ficou tonto!');
        } else {
          await sc.enemyHit(e, 2.4, 'BOLA DE AREIA');
          await sc.say('Na próxima bola, Defenda! O escudo devolve!');
        }
        return;
      }
      if (!e.dug && e.hp <= e.maxhp * 0.5) {
        e.dug = true; e.shell = true; Audio.sfx('block'); Engine.shake = 5;
        await sc.say('O Besouro se enterrou na areia! Golpes quase não pegam.');
        await sc.say('Só a bola devolvida tira ele de lá!');
        e.turns = 2; return;
      }
      if (e.turns % 3 === 0 || (e.shell && e.turns % 2 === 0)) {
        e.charging = true; Audio.sfx('magic');
        await sc.say('O Besouro junta areia... uma bola GIGANTE! Defenda!'); return;
      }
      await sc.enemyHit(e, 1);
    };
  }

  // ---------- Personagens ----------
  const sami = { name: 'Sami', sprite: 'sami' };
  const corc = { name: 'Camelo Corcovão', sprite: 'camelo' };
  const vovo = { name: 'Vovô Tâmara', look: { skin: 3, hairColor: 6, cloth: 2, hair: 'curtinho' } };
  const tito = { name: 'Tito', look: { skin: 2, hairColor: 0, cloth: 4, hair: 'curtinho' } };
  const lagN = { name: 'Lagartinho', sprite: 'lagarto_miragem' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };

  const sand = (x, y, n = 20) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 8, n, { colors: ['#f0c47a', '#fbe6a8', '#d89a58', '#ffffff'], speed: 2, life: 36, size: 2 });
  const crystalsLit = w => { const c = w.ents.filter(e => e.kind === 'crystal'); return c.length > 0 && c.every(e => e.lit); };
  const setMirrors = (G, orients) => { G.world.ents.filter(e => e.kind === 'mirror').forEach(m => { const o = orients[m.x + ',' + m.y]; if (o) m.orient = o; }); G.world.computeBeam(); };
  const openTiles = (G, list) => { for (const [x, y, ch] of list) G.world.map[y][x] = ch; G.world.redrawTile(0, 0); };

  // pirâmide escondida pela tempestade (deserto:2,0)
  const PYR = [];
  for (let r = 0; r < 4; r++) for (let x = 11 - r; x <= 12 + r; x++) PYR.push([x, 1 + r, (r === 3 && (x === 11 || x === 12)) ? ',' : '#']);
  // flor da Sami (deserto:1,0)
  const BLOOM = [[16, 8], [18, 8], [16, 9], [17, 9], [18, 9], [15, 9], [19, 9], [15, 8], [14, 7], [20, 7], [8, 5], [15, 5], [9, 1], [14, 1]];
  const bloomNow = G => { for (const [x, y] of BLOOM) if (G.world.map[y][x] !== ',') G.world.map[y][x] = 'f'; G.world.redrawTile(0, 0); };

  registerRegion({
    id: 'deserto', num: 5, name: 'Deserto Dourado', biome: 'deserto', music: 'deserto',
    objective: P => {
      if (P.flags.pedra5 && !P.flags['solved:deserto:3,0']) return 'Gire os espelhos do Portão do Sol, a leste.';
      if (P.flags.pedra5) return 'Siga a leste para o Vulcão Brasa.';
      if (P.flags.chave_grande_pir) return 'Desça ao fundo da pirâmide e liberte o Besouro Rolador.';
      if (P.flags.tempestade) return 'Entre na Pirâmide do Sol, no Mar de Areia.';
      return 'Chegue ao Oásis Corcova e siga para o leste.';
    },
  }, {
    // ---------------- Portal das Dunas (entrada) ----------------
    'deserto:0,0': {
      name: 'Portal das Dunas', seed: 131,
      map: [
        '########################',
        '#.....*....#C#....""...#',
        '#.Z...M....#o#...."""..#',
        '#..........:::.........#',
        '#..Y....:::::::....Y...#',
        '::::::::::::::::::::::::',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        '#....Y.......::::......#',
        '#..:::...$.......#k#...#',
        '#.:::::..........#C#...#',
        '#..:::...Y.......###...#',
        '########################',
      ],
      exits: { w: 'costa:3,0' },
      at: {
        '2,2': { dir: 'right' }, '6,2': { orient: '\\' },
        '12,1': { loot: () => Data.makeEquip('botas', 'ouro', { rarity: 3, elem: 'sol', perk: 'star', name: 'Sandálias do Vento Quente' }) },
        '18,10': { loot: 'equip+' },
        '9,9': { item: 'cristal' },
      },
      enemies: [{ type: 'escorpiao_brasa', x: 15, y: 9, lvl: 22 }, { type: 'besourinho_areia', x: 20, y: 3, lvl: 22 }, { type: 'lagarto_miragem', x: 4, y: 10, lvl: 22 }, { type: 'feneco', x: 6, y: 5, lvl: 22 }],
      puzzle: (G, w) => crystalsLit(w),
      onEnter: async G => { if (G.flag('solved:deserto:0,0')) { setMirrors(G, { '6,2': '/' }); openTiles(G, [[12, 2, ':']]); } },
      onSolve: async G => {
        G.shake(4); G.setTile(12, 2, ':'); sand(12, 2, 26);
        await G.pipoca('O cristal acendeu e a pedra rolou! Tem um baú!');
      },
      triggers: [
        { x: 0, y: 4, w: 3, h: 5, once: 'r5_intro', run: async G => {
          await G.pipoca('Uuuf! Que calorão! A areia brilha igual ouro!');
          await G.pipoca('Olha aquele raio de luz batendo num espelho velho...');
          await G.pipoca('Ele aponta pro lado errado. Um dia a gente conserta!');
        } },
        { x: 3, y: 1, w: 3, h: 3, once: 'r5_espelho', if: P => !P.abilities.refletir, run: async G => {
          await G.pipoca('O espelho tá torto. O cristal lá em cima tá apagado.');
          await G.pipoca('Precisamos de algo que brilhe como o sol pra girar ele.');
        } },
      ],
      hint: 'O raio bate no espelho. Gire o espelho para mirar no cristal!',
    },

    // ---------------- Oásis Corcova (vila) ----------------
    'deserto:1,0': {
      name: 'Oásis Corcova', music: 'vila', safe: true, seed: 133,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..HHHH.........YY.....T',
        'T..HHHH..~~~~~~........T',
        'T....D...~~~~~~........T',
        'T....,...~~~~~~...S....T',
        ':....,....~~~~.........:',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        'T.......F.......:f:....T',
        'T...............:::....T',
        'T..Y.......,,......Y...T',
        'T..........,,..........T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      roofs: [30],
      at: { '18,4': { text: 'Oásis Corcova. Sul: Dunas Cantantes. Leste: Mar de Areia.' } },
      warps: [{ x: 5, y: 3, to: 'casa_oasis:0,0', tx: 11, ty: 11, dir: 'up' }],
      onEnter: async G => { if (G.flag('flor_brotou')) bloomNow(G); },
      hint: 'A menina perto da florzinha parece preocupada.',
      npcs: [
        { id: 'sami', ...sami, x: 19, y: 8, talk: async G => talkSami(G) },
        { id: 'tamara', ...vovo, x: 7, y: 4, talk: async G => {
          const S = t => G.say(vovo.name, t, vovo);
          if (G.flag('pedra5')) { await S('O dourado voltou ao deserto! Até as dunas sorriem.'); return; }
          await S('A leste, a areia dança e esconde a pirâmide.');
          await S('Quando a tempestade passar, ela aparece. Espere com calma.');
        } },
        { id: 'tito', ...tito, x: 12, y: 9, wander: true, talk: async G => {
          const S = t => G.say(tito.name, t, tito);
          if (G.flag('pedra5')) { await S('Você chutou a bola do besouro de volta? Irado!'); return; }
          await S('Escorpião envenena! Leve chá de ervas, viu?');
          await S('Meu avô diz: bola de areia, escudo na cara!');
        } },
      ],
    },
    'casa_oasis:0,0': {
      name: 'Tenda do Corcovão', biome: 'casa', music: 'vila', safe: true,
      map: [
        '########################',
        '########################',
        '######............######',
        '######............######',
        '######....,,,,....######',
        '######....,,,,....######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######.....,......######',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'deserto:1,0', tx: 5, ty: 4, dir: 'down' }],
      deco: [{ type: 'rug', x: 11, y: 7, solid: false }, { type: 'pot', x: 7, y: 3 }, { type: 'pot', x: 8, y: 3 }, { type: 'shelf', x: 15, y: 3 }, { type: 'barrel', x: 16, y: 10 }],
      npcs: [{ id: 'corcovao', ...corc, x: 12, y: 4, fixedDir: 'down', talk: async G => {
        const S = t => G.say(corc.name, t, corc);
        if (G.flag('pedra5') && !G.flag('corc_pedra')) {
          G.set('corc_pedra');
          await S('As cores voltaram? Aaai, que lindo... vejo amanhã.');
          await S('Toma, de presente. Tô com preguiça de vender isso.');
          await G.give('pocao', 2); return;
        }
        if (!G.flag('corc_oi')) {
          G.set('corc_oi');
          await S('Aaaai... bem-vind{o|a}... que preguiiiça...');
          await S('Pode olhar tudo. Só não me faz levantar.');
          await G.pipoca('Ele vende deitado! Que camelo mais folgado!');
        } else await S('Aaai... de novo você? Escolhe rapidinho, tá?');
        await G.shop(['pao', 'pocao', 'antidoto', 'pena']);
      } }],
    },

    // ---------------- Dunas Cantantes (puzzle + coração) ----------------
    'deserto:1,1': {
      name: 'Dunas Cantantes', seed: 135,
      map: [
        'YYYYYYYYYYY,,YYYYYYYYYYY',
        'Y....::::..,,..::::....Y',
        'Y...::::::.,,.::::::...Y',
        'Y...:::::..,,..:::::u..Y',
        'Y...u......,,..S.......Y',
        'Y..........,,...........',
        'Y...Y......,,,,,,,,,,,,,',
        'Y.:::::::::::::::::::::.',
        'Y.##o##.........""""...Y',
        'Y.#...#.....u...""""...Y',
        'Y.#.$.#..Y.........o...Y',
        'Y.#####.........Y......Y',
        'YYYYYYYYYYYYYYYYYYYYYYYY',
      ],
      at: {
        '20,3': { id: 'leste', petal: '#ff9a2a' }, '12,9': { id: 'meio', petal: '#ffd84a' }, '4,4': { id: 'oeste', petal: '#e85a5a' },
        '15,4': { text: 'Siga o sol: ele nasce na direita e dorme na esquerda.' },
        '4,10': { item: 'coracao' },
      },
      enemies: [{ type: 'cacto_bomba', x: 8, y: 2, lvl: 23 }, { type: 'lagarto_miragem', x: 17, y: 9, lvl: 23 }, { type: 'escorpiao_brasa', x: 20, y: 11, lvl: 23 }, { type: 'tatu_bola', x: 2, y: 4, lvl: 23 }],
      puzzle: (G, w) => {
        const want = ['leste', 'meio', 'oeste'], o = w.pressOrder;
        for (let i = 0; i < o.length; i++) if (o[i] !== want[i]) return 'reset';
        return o.length === 3;
      },
      onEnter: async G => { if (G.flag('solved:deserto:1,1')) openTiles(G, [[4, 8, ':']]); },
      onSolve: async G => {
        G.shake(4); G.setTile(4, 8, ':'); sand(4, 8, 28);
        await G.pipoca('As dunas cantaram! A pedra do cofrinho rolou!');
      },
      hint: 'Pise nas flores na ordem do sol: direita, meio, esquerda. Errou? Recomeça sozinho!',
    },

    // ---------------- Cânion do Escorpião (Fonte Escondida + escolha) ----------------
    'deserto:2,1': {
      name: 'Cânion do Escorpião', seed: 137,
      map: [
        '########################',
        '#..C#.......###~~~~###.#',
        '#...#..Y....#~~~~~~~#..#',
        '##B##.......#.......#..#',
        '#...........###xx###...#',
        ':......................#',
        ',,,,,,,,,,,,,,,,,,,,,..#',
        ':......................#',
        '#....###.........Y.....#',
        '#..Y.#$#....:::::......#',
        '#.........:::::::..Y...#',
        '#..Y..............:::..#',
        '########################',
      ],
      at: {
        '3,1': { loot: () => Data.makeEquip('braceletes', 'ouro', { rarity: 3, elem: 'fogo', perk: 'crit', name: 'Braceletes de Duna' }) },
        '6,9': { item: 'cristal' },
      },
      enemies: [{ type: 'escorpiao_brasa', x: 10, y: 2, lvl: 24 }, { type: 'cacto_bomba', x: 19, y: 9, lvl: 24 }, { type: 'besourinho_areia', x: 5, y: 11, lvl: 23 }, { type: 'lagarto_miragem', x: 14, y: 10, lvl: 24 }],
      npcs: [{ id: 'lagartinho', ...lagN, x: 9, y: 8, if: P => !P.flags.lagarto_feito, talk: async G => talkLagarto(G) }],
      triggers: [
        { x: 13, y: 3, w: 7, h: 1, run: async G => {
          if (G.flag('quest_sami') && !G.flag('sami_done') && !(G.p.keys.agua_fonte > 0)) { G.sfx('water'); await G.give('agua_fonte'); await G.pipoca('Água fresquinha! Corre pra flor da Sami!'); return; }
          if (!G.flag('fonte_vista')) { G.set('fonte_vista'); await G.pipoca('Uma fonte escondida no meio do deserto! Que tesouro!'); }
        } },
        { x: 8, y: 5, w: 3, h: 3, if: P => P.keys.agua_fonte > 0 && !P.flags.lagarto_feito, run: async G => talkLagarto(G) },
      ],
      hint: 'Espinhos roxos guardam a fonte. Sua espada corta! E a pedra azul? Empurre!',
    },

    // ---------------- Mar de Areia (tempestade + pirâmide) ----------------
    'deserto:2,0': {
      name: 'Mar de Areia', seed: 139,
      map: [
        'YYYYYYYYYYYYYYYYYYYYYYYY',
        'Y.$.......::........""YY',
        'Y........::::......."".Y',
        'Y..Y....::::::.........Y',
        'Y......::::::::....Y...Y',
        ':...........,,..........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        'Y....Y............Y....Y',
        'Y..:::........:::......Y',
        'Y.:::::...Y..:::::..o..Y',
        'Y..:::.......:::.......Y',
        'YYYYYYYYYYYYYYYYYYYYYYYY',
      ],
      at: { '2,1': { item: 'cristal' } },
      warps: [{ x: 11, y: 4, to: 'piramide:0,0', tx: 11, ty: 11, dir: 'up' }, { x: 12, y: 4, to: 'piramide:0,0', tx: 12, ty: 11, dir: 'up' }],
      enemies: [{ type: 'besourinho_areia', x: 4, y: 10, lvl: 24 }, { type: 'escorpiao_brasa', x: 16, y: 10, lvl: 24 }, { type: 'cacto_bomba', x: 19, y: 2, lvl: 25 }, { type: 'tatu_bola', x: 10, y: 4, lvl: 24 }],
      onEnter: async G => { if (G.flag('tempestade')) openTiles(G, PYR); },
      triggers: [{ x: 0, y: 0, w: 2, h: 13, once: 'tempestade', run: async G => storm(G) }],
      hint: 'A pirâmide apareceu! A porta fica no meio da base.',
    },

    // ---------------- Portão do Sol (saída, puzzle de espelhos) ----------------
    'deserto:3,0': {
      name: 'Portão do Sol', seed: 141,
      map: [
        'YYYYYYYYYYYYYYYYYYYY####',
        'Y.......S...........####',
        'Y..Z........M......*####',
        'Y...................####',
        'Y.....Y.......Y.....####',
        ':....................#::',
        ',,,,,,,,,,,,,,,,,,,,,#,,',
        ':....................#::',
        'Y.......Y...........####',
        'Y..M........M......$####',
        'Y....:::......Y.....####',
        'Y..Y..::::..........####',
        'YYYYYYYYYYYYYYYYYYYY####',
      ],
      exits: { e: 'vulcao:0,0' },
      at: {
        '3,2': { dir: 'down' }, '3,9': { orient: '/' }, '12,9': { orient: '\\' }, '12,2': { orient: '\\' },
        '8,1': { text: 'Portão do Sol. Leve a luz até o cristal e ele abre.' },
        '19,9': { item: 'cristal' },
      },
      enemies: [{ type: 'lagarto_miragem', x: 7, y: 4, lvl: 25 }, { type: 'escorpiao_brasa', x: 16, y: 10, lvl: 25 }, { type: 'cacto_bomba', x: 8, y: 11, lvl: 25 }, { type: 'tatu_bola', x: 3, y: 5, lvl: 25 }],
      puzzle: (G, w) => crystalsLit(w),
      onEnter: async G => {
        if (G.flag('solved:deserto:3,0')) { setMirrors(G, { '3,9': '\\', '12,9': '/', '12,2': '/' }); openTiles(G, [[21, 5, ':'], [21, 6, ','], [21, 7, ':']]); return; }
        if (!G.p.abilities.refletir && !G.flag('portao_visto')) { G.set('portao_visto'); await G.pipoca('Um portão de pedra! Três espelhos e um cristal...'); await G.pipoca('Sem algo que brilhe como o sol, não dá pra girar.'); }
      },
      onSolve: async G => {
        G.sfx('door'); G.flash('#fff6c0');
        for (const [x, y, ch] of [[21, 5, ':'], [21, 6, ','], [21, 7, ':']]) { G.setTile(x, y, ch); sand(x, y, 14); G.shake(4); await G.wait(0.18); }
        await G.pipoca('O Portão do Sol abriu! Lá longe sai fumaça...');
        await G.pipoca('É um vulcão! Bora, sem medo!');
      },
      hint: 'Gire os três espelhos: a luz desce, vira, sobe e chega no cristal.',
    },
  });

  // ================= Masmorra: Pirâmide do Sol =================
  const BLOCK_HOME = [[5, 4], [11, 7]];
  const torchUnder = (w, lv) => w.ents.find(t => t.kind === 'torch' && t.x === lv.x && t.y === lv.y - 1);
  registerRegion({
    id: 'piramide', num: 5, name: 'Pirâmide do Sol', biome: 'masmorra_deserto', music: 'caverna',
    objective: P => P.flags.pedra5 ? 'Gire os espelhos do Portão do Sol, a leste.' : P.flags.chave_grande_pir ? 'Desça à Câmara do Besouro Rolador.' : P.flags.chave_pir ? 'Abra a porta trancada ao norte.' : 'Ache a chave pequena da pirâmide.',
  }, {
    'piramide:0,0': {
      name: 'Átrio da Pirâmide', seed: 151,
      map: [
        '###########,,###########',
        '#R........,,,,........R#',
        '#..........,,..........#',
        '#..###.....,,.....S....#',
        '#..#C#.....,,..........#',
        '#..#I#.....,,...........',
        '#..........,,,,,,,,,,,,,',
        '#..........,,...........',
        '#..........,,..........#',
        '#R.........,,.........R#',
        '#..........,,..........#',
        '#..........,,..........#',
        '###########,,###########',
      ],
      at: {
        '1,1': { lit: true }, '22,1': { lit: true }, '1,9': { lit: true }, '22,9': { lit: true },
        '4,4': { loot: () => Data.makeEquip('elmo', 'ouro', { rarity: 3, elem: 'fogo', perk: 'xp', name: 'Coroa de Brasa Antiga' }) },
        '18,3': { text: 'Pirâmide do Sol. Leste: areias. Norte: porta trancada.' },
      },
      warps: [{ x: 11, y: 12, to: 'deserto:2,0', tx: 11, ty: 5, dir: 'down' }, { x: 12, y: 12, to: 'deserto:2,0', tx: 12, ty: 5, dir: 'down' }],
      enemies: [{ type: 'besourinho_areia', x: 6, y: 8, lvl: 24 }, { type: 'escorpiao_brasa', x: 17, y: 2, lvl: 24 }, { type: 'feneco', x: 21, y: 5, lvl: 24 }],
      onEnter: async G => {
        if (G.flag('pir_intro')) return; G.set('pir_intro');
        await G.pipoca('Que fresquinho aqui dentro! E as tochas já estão acesas.');
        await G.pipoca('Ei, gelo no deserto?! Isso é feitiço da Chuvisca!');
      },
      hint: 'O gelo mágico só derrete com fogo. A chave deve estar a leste.',
    },
    'piramide:1,0': {
      name: 'Sala das Areias', seed: 153,
      map: [
        '########################',
        '#..........#####.......#',
        '#..._......#.C.#.......#',
        '#..........#...#...._..#',
        '#....b.....##o##.......#',
        '.......................#',
        '.......................#',
        '...........b...........#',
        '#......................#',
        '#.....R.........R......#',
        '#.L....................#',
        '#......................#',
        '########################',
      ],
      at: {
        '13,2': { loot: G => { G.set('chave_pir'); return 'chave'; } },
        '6,9': { lit: true }, '16,9': { lit: true },
      },
      enemies: [{ type: 'lagarto_miragem', x: 18, y: 10, lvl: 24 }, { type: 'cacto_bomba', x: 9, y: 11, lvl: 24 }, { type: 'feneco', x: 18, y: 4, lvl: 24 }],
      puzzle: (G, w) => {
        const lv = w.ents.find(e => e.kind === 'lever');
        if (lv && lv.on) {
          lv.on = false;
          const bl = w.ents.filter(e => e.kind === 'block');
          bl.forEach((b, i) => { const [x, y] = BLOCK_HOME[i]; if (w.player.x === x && w.player.y === y) return; b.x = x; b.y = y; b.px = x * 16; b.py = y * 16; sand(x, y, 10); });
          w.checkPlates(); return false;
        }
        return w.ents.filter(e => e.kind === 'plate').every(p => p.pressed);
      },
      onEnter: async G => { if (G.flag('solved:piramide:1,0')) openTiles(G, [[13, 4, '.']]); },
      onSolve: async G => {
        G.shake(4); G.setTile(13, 4, '.'); sand(13, 4, 24);
        await G.pipoca('A pedra do cofre afundou na areia! Pega o baú!');
      },
      hint: 'Uma pedrinha em cada placa amarela. Travou? Puxe a alavanca para recomeçar.',
    },
    'piramide:0,-1': {
      name: 'Corredor dos Besourinhos', seed: 155,
      map: [
        '###########,,###########',
        '###########K############',
        '#R.........,,.........R#',
        '#..........,,..........#',
        '#..##......,,......##..#',
        '#..##......,,......##..#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..##......,,......##..#',
        '#..##......,,......##..#',
        '#.$........,,..........#',
        '#R.........,,.........R#',
        '###########,,###########',
      ],
      at: { '22,2': { lit: true }, '1,11': { lit: true }, '22,11': { lit: true }, '1,2': { lit: true }, '2,10': { item: 'cristal' } },
      enemies: [{ type: 'escorpiao_brasa', x: 16, y: 6, lvl: 25 }, { type: 'besourinho_areia', x: 6, y: 3, lvl: 25 }, { type: 'lagarto_miragem', x: 17, y: 10, lvl: 25 }, { type: 'tatu_bola', x: 8, y: 8, lvl: 25 }],
      npcs: [{ id: 'lag_amigo', ...lagN, name: 'Lagartinho Amigo', x: 6, y: 7, if: P => P.flags.lagarto_amigo && !P.flags.lagarto_presente, talk: async G => {
        const S = t => G.say('Lagartinho Amigo', t, lagN);
        await S('Psiu! Sou eu, do golinho de água! Vim retribuir.');
        await G.give('cristal', 3);
        await S('Dica: o besouro lá embaixo rola bola. Defenda e ela volta!');
        G.set('lagarto_presente'); await G.walkNpc('lag_amigo', 'llll', 0.08); G.removeNpc('lag_amigo');
      } }],
      hint: 'Porta trancada ao norte. Use a chave pequena.',
    },
    'piramide:0,-2': {
      name: 'Sala dos Hieróglifos', seed: 157,
      map: [
        '###########,,###########',
        '#..R...R...,,...R...R..#',
        '#..L...L...,,...L...L..#',
        '#..........,,..........#',
        '#..........,,....S.....#',
        '#..........,,.........#.',
        '#..........,,,,,,,,,,,#,',
        '#..........,,.........#.',
        '#..........,,..........#',
        '###k##.....,,..........#',
        '#.C.#......,,..........#',
        '#...#......,,..........#',
        '###########,,###########',
      ],
      at: {
        '3,1': { lit: true }, '16,1': { lit: true },
        '17,4': { text: 'Acorde só as alavancas que têm fogo aceso em cima.' },
        '2,10': { loot: 'equip+' },
      },
      enemies: [{ type: 'cacto_bomba', x: 5, y: 7, lvl: 25 }, { type: 'escorpiao_brasa', x: 18, y: 9, lvl: 25 }, { type: 'feneco', x: 13, y: 4, lvl: 25 }],
      puzzle: (G, w) => {
        const L = w.ents.filter(e => e.kind === 'lever');
        return L.every(lv => { const t = torchUnder(w, lv); return !!lv.on === !!(t && t.lit); });
      },
      onEnter: async G => {
        if (!G.flag('solved:piramide:0,-2')) return;
        G.world.ents.filter(e => e.kind === 'lever').forEach(lv => { const t = torchUnder(G.world, lv); lv.on = !!(t && t.lit); });
        openTiles(G, [[22, 5, '.'], [22, 6, ','], [22, 7, '.']]);
      },
      onSolve: async G => {
        G.sfx('door');
        for (const y of [5, 6, 7]) { G.setTile(22, y, y === 6 ? ',' : '.'); sand(22, y, 12); G.shake(4); await G.wait(0.15); }
        await G.pipoca('A parede do leste abriu! Ouvi um zumbido real...');
      },
      hint: 'Olhe as tochas: só a alavanca embaixo de fogo aceso fica ligada. Errou? É só puxar de novo.',
    },
    'piramide:1,-2': {
      name: 'Ninho do Escaravelho Rei', seed: 159,
      map: [
        '########################',
        '#R....................R#',
        '#......................#',
        '#......................#',
        '#......................#',
        '.......................#',
        '....................C..#',
        '.......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#R....................R#',
        '########################',
      ],
      at: { '1,1': { lit: true }, '22,1': { lit: true }, '1,11': { lit: true }, '22,11': { lit: true }, '20,6': { big: true, loot: G => { G.set('chave_grande_pir'); return 'chave_grande'; } } },
      npcs: [{ id: 'escaravelho', name: 'Escaravelho Rei', sprite: 'escaravelho_rei', x: 17, y: 6, if: P => !P.flags.escaravelho_livre }],
      triggers: [{ x: 11, y: 2, w: 2, h: 9, if: P => !P.flags.escaravelho_livre, run: async G => {
        const sp = { sprite: 'escaravelho_rei' };
        await G.say('Escaravelho Rei', 'Alto! Esta chave dourada é da MINHA coroa!', sp);
        await G.pipoca('Quando ele erguer o disco de sol, Defenda!');
        const r = await G.battle([{ type: 'besourinho_areia', lvl: 24 }, { type: 'escaravelho_rei' }, { type: 'besourinho_areia', lvl: 24 }], { music: 'boss' });
        if (r !== 'win') return;
        G.set('escaravelho_livre'); G.removeNpc('escaravelho');
        await G.say('Escaravelho Rei', 'Ufa... a coroa ficou leve. Era a névoa que pesava.', sp);
        await G.say('Escaravelho Rei', 'Um rei de verdade divide o tesouro. Pegue a chave!', sp);
      } }],
      hint: 'O baú grande guarda a Chave Grande.',
    },
    'piramide:0,-3': {
      name: 'Câmara da Fonte', seed: 161,
      map: [
        '###########,,###########',
        '###########K############',
        '#R.........,,.........R#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#.......F..,,..S.......#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#R.........,,.........R#',
        '###########,,###########',
      ],
      at: { '11,1': { big: true }, '1,2': { lit: true }, '22,2': { lit: true }, '1,11': { lit: true }, '22,11': { lit: true }, '15,5': { text: 'Câmara do Rolador acima. Toque a fonte antes.' } },
      hint: 'A fonte cura e salva. A porta grande pede a Chave Grande.',
    },
    'piramide:0,-4': {
      name: 'Câmara do Besouro Rolador', seed: 163,
      map: [
        '########################',
        '#R....................R#',
        '#......................#',
        '#..::::::::::::::::::..#',
        '#..::::::::::::::::::..#',
        '#..::::::::::::::::::..#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#..........,,..........#',
        '#R.........,,.........R#',
        '###########,,###########',
      ],
      at: { '1,1': { lit: true }, '22,1': { lit: true }, '1,11': { lit: true }, '22,11': { lit: true } },
      npcs: [{ id: 'rolador_npc', name: 'Besouro Rolador', sprite: 'besouro_rolador', x: 11, y: 4, if: P => !P.flags.pedra5 }],
      triggers: [{ x: 9, y: 7, w: 6, h: 2, if: P => !P.flags.pedra5, run: async G => {
        const sp = { sprite: 'besouro_rolador' };
        if (!G.flag('rolador_visto')) {
          G.set('rolador_visto');
          await G.say('Besouro Rolador', 'Rolo, rolo, rolo! Vou rolar você pra fora!', sp);
          await G.say('Besouro Rolador', 'A Chuvisca disse: sem sol, a areia é toda minha!', sp);
          await G.pipoca('Quando ele juntar areia, Defenda! A bola volta nele!');
        } else await G.say('Besouro Rolador', 'Voltou? Fiz uma bola ainda MAIOR!', sp);
        const r = await G.battle([{ type: 'besouro_rolador' }], { music: 'boss' });
        if (r === 'win') await winRolador(G);
      } }],
    },
  });

  // ================= Roteiros =================
  async function talkSami(G) {
    const S = t => G.say(sami.name, t, sami);
    if (G.p.keys.agua_fonte > 0) {
      await S('Água da fonte! Vamos regar juntos, devagarinho...');
      delete G.p.keys.agua_fonte; G.set('sami_done'); G.set('flor_brotou'); G.kind(1);
      G.sfx('water'); await G.wait(0.4);
      Gfx.Particles.burst(17 * 16 + 8, 8 * 16, 20, { colors: ['#4ac8d8', '#b0f8f0', '#ffffff'], speed: 1, g: 0.08, life: 30, size: 2 });
      await G.wait(0.5); G.sfx('puzzle'); G.flash('#fff6c0');
      for (const [x, y] of BLOOM) { if (G.world.map[y][x] !== ',') G.world.map[y][x] = 'f'; Gfx.Particles.burst(x * 16 + 8, y * 16 + 8, 8, { colors: ['#e85a5a', '#ffd84a', '#ff8ac8', '#4a8a5a'], speed: 1.4, life: 30, size: 2 }); G.sfx('star'); await G.wait(0.08); }
      G.world.redrawTile(0, 0); G.shake(3);
      await G.pipoca('UAU! O oásis inteiro floriu! Que cheirinho bom!');
      await S('Brotaram flores novas! Obrigada! Isto é pra você.');
      await G.give(Data.makeEquip('elmo', 'ouro', { rarity: 3, elem: 'planta', perk: 'regen', name: 'Tiara da Última Flor' }));
      await G.give('cristal', 3);
      return;
    }
    if (G.flag('chuvisca_sami') && G.flag('sami_done')) {
      await S('A Rainha chorou uma nuvenzinha. Acho que ela vai voltar.');
      await S('Quando a chuva voltar, eu danço com a flor!'); return;
    }
    if (G.flag('sami_done')) { await S('A flor tá feliz! Mas eu ainda sinto falta da chuva...'); return; }
    if (!G.flag('sami_oi')) {
      G.set('sami_oi');
      await S('Oi. Sou a Sami. Esta é a última flor do deserto.');
      await S('Antes chovia aqui. Eu sinto tanta falta da chuva...');
      await G.pipoca('Falta... da chuva? Ninguém nunca disse isso!');
    }
    if (!G.flag('quest_sami')) {
      await S('A flor tá com sede. A Fonte Escondida fica no cânion.');
      const c = await G.choice('Buscar água para a flor?', [{ label: 'Eu busco!', icon: 'agua', hue: 190 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
      if (c === 0) { G.set('quest_sami'); G.kind(1); await S('Obrigada! O cânion fica ao sul, depois a leste.'); }
      else await S('Tudo bem. Eu e a flor esperamos aqui.');
      return;
    }
    await S('A Fonte Escondida fica atrás dos espinhos, no cânion.');
  }

  async function talkLagarto(G) {
    const S = t => G.say(lagN.name, t, lagN);
    if (G.flag('lagarto_feito')) return;
    if (!(G.p.keys.agua_fonte > 0)) {
      await S('Que sede... A fonte tá atrás daqueles espinhos.');
      await G.pipoca('Coitadinho. A névoa saiu dele, mas a sede ficou.'); return;
    }
    await S('Ei! Isso é água? Só um golinho, por favor?');
    await G.pipoca('Mas é a água da flor da Sami...');
    const c = await G.choice('Dar um gole ao Lagartinho?', [{ label: 'Dar um gole', icon: 'coracao', hue: 130 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
    G.set('lagarto_feito');
    if (c === 0) {
      G.kind(2); G.set('lagarto_amigo'); G.sfx('heal');
      await S('Glub glub! Que delícia! Vou te ajudar, prometo!');
      await G.pipoca('E sobrou bastante pra flor. Dividir não falta, né?');
    } else {
      await S('Tá bom... eu volto pra fonte sozinho.');
      await G.pipoca('Ele vai ficar bem. A fonte é logo ali.');
    }
    await G.walkNpc('lagartinho', 'uuu', 0.1); G.removeNpc('lagartinho');
  }

  // Momento uau: tempestade de areia que esconde e revela a pirâmide
  async function storm(G) {
    G.sfx('magic');
    await G.pipoca('Ei... o vento tá ficando forte!');
    for (let i = 0; i < 16; i++) {
      G.shake(5); Engine.flash = 0.75; Engine.flashColor = '#e8b878';
      for (let k = 0; k < 14; k++) Gfx.Particles.add({ x: -10, y: Math.random() * 208, vx: 4 + Math.random() * 4, vy: (Math.random() - 0.5) * 1.2, life: 70, size: 1 + (k % 2), color: ['#f0c47a', '#fbe6a8', '#d89a58'][k % 3] });
      if (i % 3 === 0) G.sfx('step');
      await G.wait(0.16);
    }
    await G.pipoca('Tempestade de areia! Fecha os olhos!');
    Engine.flash = 1; Engine.flashColor = '#f0c47a';
    G.sfx('door');
    // a areia baixa e a pirâmide surge de baixo para cima
    for (let r = 3; r >= 0; r--) {
      for (const [x, y, ch] of PYR) if (y === 1 + r) G.world.map[y][x] = ch;
      G.world.redrawTile(0, 0); G.shake(6);
      for (let x = 11 - r; x <= 12 + r; x++) sand(x, 1 + r, 6);
      await G.wait(0.35);
    }
    G.flash('#fff6c0'); G.sfx('puzzle');
    await G.pipoca('UAU! A areia voou e revelou uma pirâmide gigante!');
    await G.pipoca('O Vovô tinha razão. A porta fica no meio, lá embaixo!');
    G.save();
  }

  async function winRolador(G) {
    const sp = { sprite: 'besouro_rolador' };
    G.removeNpc('rolador_npc');
    await G.say('Besouro Rolador', 'Rolei... rolei... e fiquei tonto. A névoa saiu!', sp);
    await G.say('Besouro Rolador', 'Desculpa. Eu só queria rolar bolinhas, não pessoas.', sp);
    G.set('pedra5'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'O deserto ganhou de volta o dourado.');
    await G.give(Data.makeEquip('escudo', 'ouro', { name: 'Escudo do Sol', ability: 'refletir', unique: true, rarity: 3, elem: 'sol' }));
    await G.ability('refletir', 'Agora você gira espelhos!', 'Fique de frente para um espelho e aperte A.');
    const P = G.p;
    if (!P.skills.includes('raio_sol')) {
      Game.learnSkill('raio_sol');
      G.sfx('levelup');
      await UI.gotItem('Novo golpe: Raio de Sol!', UI.icon('sol'), '#ffd84a', Data.SKILLS.raio_sol.desc + ' Forte contra névoa!');
    }
    await G.pipoca('Um escudo que brilha igual o sol! E um golpe de luz!');
    await G.pipoca('Lembra do espelho torto na entrada? Agora dá pra girar!');
    await G.say('Besouro Rolador', 'Vou rolar vocês até o oásis. Segurem firme!', sp);
    G.heal(); G.save();
    G.shake(6); G.sfx('step');
    await G.warp('deserto:1,0', 12, 7, 'right');
    await G.wait(0.5);
    await chuviscaSami(G);
  }

  // Gancho: a Chuvisca encontra alguém que sente falta da chuva
  async function chuviscaSami(G) {
    G.sfx('magic'); G.flash('#b0a0d8');
    const w = G.world;
    const c = { kind: 'npc', id: 'chuv_tmp', sprite: 'chuvisca', name: chuv.name, x: 14, y: 8, px: 14 * 16, py: 8 * 16, dir: 'right', anim: 0, solid: true };
    w.ents.push(c);
    await G.say(chuv.name, 'Cinco pedras?! Hunf! Aqui ninguém sente falta de chuva!', chuv);
    await G.say(sami.name, 'Eu sinto! Sinto muita falta da chuva, Rainha.', sami);
    await G.say(chuv.name, 'Você... sente falta? De mim?', chuv);
    await G.say(sami.name, 'A chuva faz as flores dançarem. Volta um dia, tá?', sami);
    await G.say(chuv.name, 'Eu... eu tenho que ir!', chuv);
    G.sfx('water'); G.flash('#d8d0f0');
    G.removeNpc('chuv_tmp');
    // uma nuvenzinha fica e chora sobre a flor
    for (let i = 0; i < 26; i++) {
      Gfx.Particles.add({ x: 17 * 16 + 2 + Math.random() * 12, y: 6 * 16, vy: 1.2 + Math.random(), life: 22, size: 1, color: i % 2 ? '#8ac8f0' : '#ffffff' });
      if (i % 2 === 0) Gfx.Particles.add({ x: 17 * 16 + Math.random() * 16, y: 5 * 16 + 10, vx: (Math.random() - 0.5) * 0.3, life: 18, size: 3, color: '#d8d0f0' });
      await G.wait(0.08);
    }
    G.set('chuvisca_sami');
    await G.pipoca('Olha! Uma nuvenzinha chorou em cima da flor...');
    await G.pipoca('Acho que a Rainha ficou com saudade também.');
    await G.pipoca('Agora o Portão do Sol, a leste. Espelhos e escudo!');
    G.save();
  }
})();
