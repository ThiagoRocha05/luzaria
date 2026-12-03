// Região 7: Picos Gelados + Vila Floquinho + masmorra Caverna de Gelo e Cristal.
(function () {
  const ieti = { name: 'Iéti Fofão', sprite: 'ieti' };
  const patinho = { name: 'Pinguim Patinho', sprite: 'pinguim' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };
  const frio = { name: 'Friozão', sprite: 'friozao' };
  const lince = { name: 'Lince-Neve', sprite: 'lince_neve' };
  const morc = { name: 'Morceguinho', sprite: 'morcego_neve' };
  const avela = { name: 'Dona Avelã', look: { skin: 1, hairColor: 2, cloth: 1, hair: 'coque' } };
  const floco = { name: 'Floco', look: { skin: 3, hairColor: 0, cloth: 3, hair: 'curtinho' } };
  const gorro = { name: 'Vovô Gorro', look: { skin: 0, hairColor: 6, cloth: 5, hair: 'curtinho' } };
  const snow = (x, y, n = 24) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 12, n, { colors: ['#ffffff', '#d8e6f8', '#b0f0ff'], speed: 1.8, g: 0.04, life: 45, size: 2 });
  const embers = (x, y, n = 20) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors: ['#ffe060', '#ff9a2a', '#e84a1a', '#ffffff'], speed: 2, g: -0.04, life: 40, size: 2 });
  const sync = G => { G.world.scr = Object.assign({}, G.world.scr, { map: G.world.map.map(r => r.join('')) }); };
  const open = (G, list, ch = ',') => { for (const [x, y] of list) G.world.map[y][x] = ch; sync(G); G.world.redrawTile(0, 0); };
  const litAll = w => w.ents.filter(e => e.kind === 'torch').every(t => t.lit);
  const setLit = w => w.ents.forEach(e => { if (e.kind === 'torch') e.lit = true; });
  const MUS = window.SONGS && SONGS.picos ? 'picos' : 'vale';

  // ---------- Inimigos, subchefe e chefe ----------
  if (Data.ENEMIES) Object.assign(Data.ENEMIES, {
    pinguim_patinador: { name: 'Pinguim Patinador', elem: 'agua', lvl: 32, hp: 0.9, atk: 1.0, def: 0.9, agi: 18, ai: ['double'], region: 7 },
    golem_gelo: { name: 'Golem de Gelo', elem: 'agua', lvl: 34, hp: 1.4, atk: 1.2, def: 1.3, agi: 3, ai: ['charge'], region: 7 },
    morcego_neve: { name: 'Morcego de Neve', elem: 'agua', lvl: 33, hp: 0.9, atk: 1.0, def: 0.9, agi: 14, ai: ['evasive'], region: 7 },
    raposa_gelo: { name: 'Raposa do Gelo', elem: 'agua', lvl: 33, hp: 1.0, atk: 1.0, def: 1.0, agi: 13, ai: ['steal_star'], region: 7 },
    lince_neve: { name: 'Lince-Neve', elem: 'agua', lvl: 37, hp: 2.4, atk: 1.05, def: 1.1, agi: 12, ai: ['boss_lince'], region: 7 },
    friozao: { name: 'Friozão', elem: null, lvl: 37, hp: 3.4, atk: 1.05, def: 1.15, agi: 5, ai: ['boss_friozao'], boss: true, region: 7 },
  });

  // Lince-Neve: agacha (aviso) e dá o bote no turno seguinte. Defender faz ele escorregar e ficar tonto.
  if (window.Bosses) Bosses.boss_lince = async (sc, e) => {
    if (e.charging) {
      e.charging = false;
      await sc.say('O Lince-Neve deu um bote!');
      if (sc.hero.defending) {
        Audio.sfx('block'); Engine.shake = 6; e.stunned = 1;
        await sc.say('Ele escorregou no gelo e ficou tonto!');
      } else await sc.enemyHit(e, 2.1, 'BOTE');
      return;
    }
    if (e.turns % 3 === 2) { e.charging = true; Audio.sfx('magic'); await sc.say('O Lince agachou, rabinho balançando! Defenda!'); return; }
    await sc.enemyHit(e, 1);
    if (Game.p.hp > 0 && Math.random() < 0.35) { await sc.say('Patada dupla!'); await sc.enemyHit(e, 0.7); }
  };

  // Friozão: a cada 3 turnos se reconstrói (+25% de vida), a não ser que tenha levado fogo
  // desde o turno anterior dele. Ele avisa um turno antes juntando neve.
  if (window.Bosses) Bosses.boss_friozao = async (sc, e) => {
    if (!sc._frioPatch) {
      sc._frioPatch = true;
      const fx0 = sc.fx;
      sc.fx = function (elem, t) { if (t === e && elem === 'fogo') { e.burnTurn = e.turns; e.burnFresh = true; } return fx0.apply(this, arguments); };
      const hit0 = sc.onHit;
      sc.onHit = async t => {
        if (hit0) await hit0(t);
        if (t !== e || !e.burnFresh || e.dead) return;
        e.burnFresh = false;
        const v = Math.max(1, Math.round(e.maxhp * 0.04));
        sc.damageEnemy(e, v, false, 1.5); sc.num(e.x, e.ty - 70, 'Derreteu!', '#ff9a2a');
        await sc.say(e.gathering ? 'Chiii! O fogo derreteu a neve que ele juntou!' : 'Chiii! O fogo derreteu um pedaço dele!');
        if (e.hp <= 0 && !e.dead) await sc.defeatEnemy(e);
      };
    }
    e.burnFresh = false;
    const ph = e.turns % 3;
    if (ph === 0) {
      e.gathering = false;
      if (e.burnTurn === e.turns - 1) {
        Audio.sfx('miss');
        await sc.say('Friozão tentou se reconstruir... mas a neve derreteu!');
        await sc.say('"Ei! Cadê minha neve?!" Ele ficou confuso.');
        e.stunned = 1;
        return;
      }
      const v = Math.round(e.maxhp * 0.25);
      e.hp = Math.min(e.maxhp, e.hp + v); Audio.sfx('heal');
      sc.num(e.x, e.ty - 40, v, '#b0f0ff', '+'); sc.sparkle(e.x, e.ty - 30, ['#ffffff', '#b0f0ff']);
      await sc.say('Friozão rolou neve nova e se reconstruiu!');
      if (!e.taught) { e.taught = true; await sc.say('Da próxima vez, use fogo quando ele juntar neve!'); }
      return;
    }
    if (ph === 2) {
      e.gathering = true; Audio.sfx('magic');
      await sc.say('Friozão está juntando neve para se reconstruir! Use fogo!');
      await sc.enemyHit(e, 0.8, 'BOLA');
      return;
    }
    if (!e.half && e.hp < e.maxhp * 0.5) { e.half = true; await sc.say('Friozão: "Brrr! Meu nariz de cenoura está suando!"'); }
    if (Math.random() < 0.4) { await sc.say('Friozão jogou uma chuva de bolinhas!'); await sc.enemyHit(e, 1.3, 'NEVASCA'); return; }
    await sc.enemyHit(e, 1);
  };

  // ================= Telas externas =================
  registerRegion({
    id: 'picos', num: 7, name: 'Picos Gelados', biome: 'picos', music: MUS,
    objective: P => {
      if (P.flags.pedra7) return 'Atravesse o Rio Congelado com as Botas de Gelo, rumo ao leste.';
      if (P.flags.geleira_entrou) return 'Ache o Friozão no fundo da Caverna de Gelo.';
      if (P.flags.avalanche) return 'Entre na Caverna de Gelo no Cume do Friozão.';
      return 'Atravesse a Vila Floquinho e siga para o leste.';
    },
  }, {
    'picos:0,0': {
      name: 'Trilha Nevada', seed: 701,
      exits: { w: 'vulcao:4,0' },
      map: [
        '########################',
        '#T....~~~~~~~...#####.T#',
        '#....~~~www~~~..##C##..#',
        '#...~~~wwCww~~...#I#...#',
        '#....~~~www~~~.........#',
        '......~~~w~~~...........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        '#..T......o.....%...T..#',
        '#.....%................#',
        '#..........T.......$...#',
        '#T.....o...............#',
        '########################',
      ],
      at: {
        '9,3': { loot: () => Data.makeEquip('escudo', 'cristal', { rarity: 3, elem: 'agua', perk: 'regen', name: 'Escudo Floco-de-Neve' }) },
        '18,2': { loot: () => Data.makeEquip('elmo', 'ouro', { rarity: 2, elem: 'fogo', name: 'Gorro de Brasa' }) },
        '19,10': { item: 'cristal' },
      },
      enemies: [{ type: 'pinguim_patinador', x: 13, y: 9 }, { type: 'raposa_gelo', x: 5, y: 10 }, { type: 'morcego_neve', x: 20, y: 4 }],
      onEnter: async G => {
        if (G.flag('picos_entrou')) return;
        G.set('picos_entrou');
        await G.pipoca('Brrr! Minhas escamas viraram picolé!');
        await G.pipoca('Olha aquele baú no meio do lago congelado!');
        await G.pipoca('O gelo é fininho. Afundaria com a gente. Por enquanto!');
      },
      hint: 'Aquele bloco de gelo esconde um baú. Meu fogo derrete!',
    },

    'picos:1,0': {
      name: 'Vila Floquinho', music: 'vila', safe: true, seed: 711,
      map: [
        '##########,,,###########',
        '#T........,,,......T...#',
        '#.HHHH....,,,...HHHH...#',
        '#.HHHH....,,,...HHHH...#',
        '#.HHHH....,,,...HHHH...#',
        '..........,,,...........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '......S.....F...........',
        '#..........oiiiiiio....#',
        '#T.........iiiiiiii....#',
        '#..........iiiiiiii..T.#',
        '#..........iiiiiiio....#',
        '########################',
      ],
      roofs: [200, 330],
      at: { '6,7': { text: 'Vila Floquinho. Norte: Encosta do Iéti. Leste: Lago Congelado.' } },
      deco: [{ type: 'stall', x: 4, y: 9 }, { type: 'barrel', x: 8, y: 9 }, { type: 'pot', x: 21, y: 7 }],
      hint: 'O Pinguim Patinho está no meio do lago. Deslize até ele!',
      npcs: [
        { id: 'avela', ...avela, x: 4, y: 10, fixed: true, talk: async G => {
          if (G.flag('pedra7')) await G.say(avela.name, 'Viu o céu? Azul de verdade, não cinza!', avela);
          else await G.say(avela.name, 'Chocolate quente e cachecol! Quer comprar?', avela);
          await G.shop(['maca', 'pao', 'pocao', 'antidoto', 'pena']);
        } },
        { id: 'floco', ...floco, x: 8, y: 5, wander: true, talk: async G => {
          if (G.flag('pedra7')) { await G.say(floco.name, 'O Friozão voltou a ser nosso boneco de neve!', floco); return; }
          await G.say(floco.name, 'A gente fez um boneco de neve gigante.', floco);
          await G.say(floco.name, 'Aí a névoa veio e ele ficou bravo. E enorme!', floco);
          await G.say(floco.name, 'Cuidado no desfiladeiro. A neve lá ronca!', floco);
        } },
        { id: 'gorro', ...gorro, x: 20, y: 5, talk: async G => {
          if (G.flag('pedra7')) { await G.say(gorro.name, 'As cores voltaram! Meu gorro é vermelho, olha!', gorro); return; }
          if (G.flag('ieti_corajoso')) { await G.say(gorro.name, 'O Iéti brincando na neve? Agora já vi tudo!', gorro); return; }
          await G.say(gorro.name, 'Lá no norte mora o Iéti Fofão.', gorro);
          await G.say(gorro.name, 'Um Iéti com medo de neve! Pode uma coisa dessas?', gorro);
        } },
        { id: 'patinho', ...patinho, x: 15, y: 10, talk: async G => patinhoTalk(G) },
      ],
    },

    'picos:1,-1': {
      name: 'Encosta do Iéti', seed: 721,
      map: [
        '########################',
        '#T...######.....###C#.T#',
        '#....#....#.....###k#..#',
        '#....#....#............#',
        '#....#.R..#....T.......#',
        '#....##..##............#',
        '#......................#',
        '#..T.........o.....%...#',
        '#.......%..............#',
        '#....o.........T.......#',
        '#..T......,,,......o...#',
        '#.........,,,..........#',
        '##########,,,###########',
      ],
      at: { '19,1': { loot: () => Data.makeEquip('arma', 'cristal', { type: 'machado', rarity: 3, elem: 'fogo', perk: 'crit', name: 'Machado Lareira' }) } },
      enemies: [{ type: 'golem_gelo', x: 14, y: 8 }, { type: 'morcego_neve', x: 18, y: 4 }, { type: 'raposa_gelo', x: 4, y: 7 }, { type: 'ourico_neve', x: 2, y: 4, lvl: 33 }],
      npcs: [
        { id: 'ieti', ...ieti, x: 8, y: 2, if: P => !P.flags.ieti_corajoso, talk: async G => ietiTalk(G) },
        { id: 'ieti_feliz', ...ieti, x: 12, y: 7, if: P => P.flags.ieti_corajoso, talk: async G => {
          snow(12, 7, 16);
          await G.say(ieti.name, 'Olha meu boneco de neve! Ele se chama Fofinho.', ieti);
          await G.say(ieti.name, 'Coragem é um abraço por dentro, sabia?', ieti);
        } },
      ],
      puzzle: (G, w) => litAll(w),
      onSolve: async G => {
        embers(7, 4, 24);
        await G.say(ieti.name, 'Uuuh! Meu foguinho voltou! Que quentinho!', ieti);
        if (G.flag('quest_ieti')) await G.say(ieti.name, 'Agora... preciso de um cachecol. O Patinho tricota!', ieti);
      },
      onEnter: async G => { if (G.flag('solved:picos:1,-1')) setLit(G.world); },
      hint: 'Aquela parede está rachada. Um dia a gente quebra!',
    },

    'picos:2,0': {
      name: 'Lago Congelado', seed: 731,
      map: [
        '########################',
        '#T..........~~~~~~~...T#',
        '#.........L.~~~C~~~....#',
        '#..b...._...~~~.~~~....#',
        '#...........~~~~~~~....#',
        '........................',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        '#....T....,,,......%...#',
        '#..%......,,,..b.......#',
        '#.........,,,.......o..#',
        '#..o......,,,.._....T..#',
        '##########,,,###########',
      ],
      at: { '15,2': { loot: () => Data.makeEquip('braceletes', 'cristal', { rarity: 3, elem: 'agua', name: 'Braceletes Aurora' }) } },
      enemies: [{ type: 'pinguim_patinador', x: 6, y: 9, lvl: 33 }, { type: 'golem_gelo', x: 20, y: 3 }, { type: 'raposa_gelo', x: 4, y: 10, lvl: 34 }, { type: 'ourico_neve', x: 5, y: 5, lvl: 34 }],
      npcs: [
        { id: 'morc_preso', ...morc, x: 21, y: 9, if: P => !P.flags.morcego_visto, talk: async G => morcegoPreso(G) },
      ],
      puzzle: (G, w) => {
        const lv = w.ents.find(e => e.kind === 'lever');
        if (lv && lv.on !== !!w._lv) { // alavanca: devolve as pedrinhas ao lugar
          w._lv = lv.on;
          w.ents.filter(e => e.kind === 'block' && e.hx !== undefined).forEach(b => { b.x = b.hx; b.y = b.hy; b.px = b.hx * 16; b.py = b.hy * 16; });
          Audio.sfx('push'); w.checkPlates();
          return false;
        }
        return w.ents.filter(e => e.kind === 'plate').every(p => p.pressed);
      },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(3);
        open(G, [[15, 4]], '='); snow(15, 4, 24);
        await G.pipoca('As placas fizeram uma ponte de gelo! O baú!');
      },
      onEnter: async G => {
        G.world.ents.filter(e => e.kind === 'block').forEach(b => { b.hx = b.x; b.hy = b.y; });
        if (G.flag('solved:picos:2,0')) open(G, [[15, 4]], '=');
      },
      hint: 'Pedrinhas nas placas amarelas! Errou? Puxe a alavanca.',
    },

    'picos:2,1': {
      name: 'Gruta do Eco', seed: 741,
      map: [
        '##########,,,###########',
        '#T........,,,.....#$#..#',
        '#..~~~~~..,,,.....#I#..#',
        '#..~~C~~..,,,..........#',
        '#..~~ww...,,,..........#',
        '##.#####################',
        '##iiiiiiiiiiiiiiiiiiii##',
        '###########.############',
        '###########C############',
        '########################',
        '########################',
        '########################',
        '########################',
      ],
      at: {
        '19,1': { item: 'coracao' },
        '5,3': { loot: () => Data.makeEquip('peitoral', 'cristal', { rarity: 3, perk: 'star', name: 'Casaco Estrela-Polar' }) },
        '11,8': { loot: () => Data.makeEquip('arma', 'cristal', { type: 'lanca', rarity: 3, elem: 'planta', perk: 'xp', name: 'Lança Pinheiro' }) },
      },
      enemies: [{ type: 'morcego_neve', x: 15, y: 3, lvl: 34 }, { type: 'raposa_gelo', x: 21, y: 4 }, { type: 'foquinha', x: 10, y: 2, lvl: 33 }],
      onEnter: async G => {
        if (G.flag('eco_visto')) return;
        G.set('eco_visto');
        await G.pipoca('Eco! Eco! ...Ninguém responde. Que gruta tímida.');
      },
      hint: 'No gelo liso não dá pra parar no meio. Com botas especiais, talvez!',
    },

    'picos:3,0': {
      name: 'Desfiladeiro da Avalanche', seed: 751,
      map: [
        '########################',
        '####.......####C####..##',
        '###.........###o###....#',
        '##..T..................#',
        '#.......o..............#',
        '........................',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        '#.....%........o.......#',
        '##...........T.......###',
        '###..o.....#####....####',
        '#####....########..#####',
        '########################',
      ],
      at: { '15,1': { loot: () => Data.makeEquip('botas', 'ouro', { rarity: 3, perk: 'lucky', name: 'Botas Pé-de-Coelho' }) } },
      enemies: [{ type: 'golem_gelo', x: 19, y: 3, lvl: 35 }, { type: 'pinguim_patinador', x: 4, y: 9, lvl: 34 }, { type: 'morcego_neve', x: 6, y: 3, lvl: 34 }, { type: 'ourico_neve', x: 15, y: 6, lvl: 34 }],
      triggers: [{ x: 11, y: 5, w: 1, h: 3, if: P => !P.flags.avalanche, run: async G => { await avalanche(G); } }],
      onEnter: async G => { if (G.flag('avalanche')) open(G, [[15, 2]], '.'); },
      hint: 'A neve lá em cima parece pesada... Pisa de leve!',
    },

    'picos:4,0': {
      name: 'Cume do Friozão', seed: 761,
      map: [
        '########################',
        '########################',
        '###########D#######~####',
        '#T.......R,,,R.....~...#',
        '#.........,,,..S...~.T.#',
        '...................w....',
        ',,,,,,,,,,,,,,,,,,,w,,,,',
        '...................w....',
        '#.....o............~...#',
        '#..%...............~.o.#',
        '#T.......T.........~...#',
        '#..................~..T#',
        '###################~####',
      ],
      exits: { e: 'grutas:0,0' },
      at: { '9,3': { lit: true }, '13,3': { lit: true }, '15,4': { text: 'Rio Congelado. Gelo fino! Só com botas especiais.' } },
      warps: [{ x: 11, y: 2, to: 'geleira:0,0', tx: 11, ty: 11, dir: 'up' }],
      enemies: [{ type: 'raposa_gelo', x: 5, y: 9, lvl: 35 }, { type: 'golem_gelo', x: 14, y: 9, lvl: 35 }, { type: 'morcego_neve', x: 7, y: 4, lvl: 35 }, { type: 'ourico_neve', x: 2, y: 6, lvl: 35 }],
      npcs: [
        { id: 'chuv_canta', ...chuv, x: 17, y: 10, if: P => P.flags.avalanche && !P.flags.chuv_canta },
        { id: 'embreve_grutas', name: 'Toupeira Mineira', sprite: 'toupeira', x: 22, y: 6, if: () => !(window.SCREENS && SCREENS['grutas:0,0']), talk: async G => {
          await G.say('Toupeira Mineira', 'Em breve: Grutas de Cristal! Ainda estou cavando o túnel.', { sprite: 'toupeira' });
        } },
      ],
      onEnter: async G => {
        if (!G.flag('avalanche') || G.flag('chuv_canta') || G.flag('pedra7')) return;
        G.set('chuv_canta');
        await G.say(chuv.name, 'Plic, ploc... chuvinha, ninguém dança comigo...', chuv);
        await G.say(chuv.name, 'Plic, ploc... nem o sol, nem a neve...', chuv);
        await G.pipoca('É a Chuvisca... cantando sozinha. Que música triste.');
        G.sfx('water'); snow(17, 10, 30); G.removeNpc('chuv_canta');
        await G.pipoca('Ela fugiu. Acho que não queria ser vista chorando.');
      },
      hint: 'A caverna fica ao norte. O rio de gelo fino espera as botas certas.',
    },
  });

  // ================= Masmorra: Caverna de Gelo e Cristal =================
  const frioNpc = { id: 'friozao', ...frio, x: 11, y: 5, fixed: true, talk: async G => {
    if (!G.flag('pedra7')) { await lutaFriozao(G); return; }
    await G.say(frio.name, 'Hohoho! Quer voltar lá pra fora? Eu empurro!', frio);
    const c = await G.choice('Escorregar até o Cume?', [{ label: 'Escorregar!', icon: 'estrela', hue: 200 }, { label: 'Fico aqui', icon: 'fugir', hue: 215 }]);
    if (c === 0) { G.sfx('magic'); snow(11, 6, 30); await G.warp('picos:4,0', 11, 3, 'down'); }
  } };

  registerRegion({ id: 'picos', num: 7, name: 'Picos Gelados', biome: 'caverna', music: 'caverna' }, {
    'geleira:0,0': {
      name: 'Saguão Gelado', seed: 771,
      map: [
        '###########K############',
        '#T.......#.,.#........T#',
        '#........#.,.#.........#',
        '#..ii....#.,.#....ii...#',
        '#..ii......,......ii...#',
        '...........,...........#',
        ',,,,,,,,,,,,...........#',
        '...........,...........#',
        '#...o......,........o..#',
        '#.......ii.,...ii......#',
        '#.......ii.,...ii......#',
        '#..........,...........#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'picos:4,0', tx: 11, ty: 3, dir: 'down' }],
      enemies: [{ type: 'golem_gelo', x: 6, y: 10, lvl: 35 }, { type: 'morcego_neve', x: 17, y: 2, lvl: 35 }, { type: 'pinguim_patinador', x: 19, y: 10, lvl: 35 }, { type: 'foquinha', x: 6, y: 5, lvl: 35 }],
      onEnter: async G => {
        if (G.flag('geleira_entrou')) return;
        G.set('geleira_entrou');
        await G.pipoca('Uau! Tudo brilha! Parece dentro de um picolé.');
        await G.pipoca('A porta do norte está trancada. A chave deve estar a oeste.');
      },
      hint: 'A oeste tem uma pista de gelo. A chave está lá!',
    },
    'geleira:-1,0': {
      name: 'Pista de Gelo', seed: 772,
      map: [
        '########################',
        '#####C##################',
        '##iiiiiiiiiiiiiiiiii####',
        '##iiiiiiiioiiiiiiiii####',
        '##iiiiiiiiiiiiiiioii####',
        '##iiiiiiiiiiiiiiiiii.S..',
        '##iiiiiioiiiiiiiiiii,,,,',
        '##iiiiiiiiiioiiiiiii....',
        '##iiiiiiiiiiiiiiiiio####',
        '##iioiiiiiiiiiiiiiii####',
        '##iiiiiiiiioiiiiiiii####',
        '##iiiiiiiiiiiiiiiiii####',
        '########################',
      ],
      at: { '5,1': { loot: 'chave' }, '21,5': { text: 'Gelo liso: você só para quando bate. Errou? Volte aqui e tente de novo.' } },
      enemies: [],
      onEnter: async G => {
        if (G.flag('pista_vista')) return;
        G.set('pista_vista');
        await G.pipoca('Uma pista de patinação! O baú está lá no alto.');
        await G.pipoca('Bata nas pedras para parar no lugar certo!');
      },
      hint: 'Para parar embaixo do baú, você precisa subir pela coluna dele.',
    },
    'geleira:0,-1': {
      name: 'Corredor de Cristal', seed: 773,
      map: [
        '########################',
        '#T..........#C#......T.#',
        '#...ii......#I#........#',
        '#...ii.................#',
        '#......o..........ii...#',
        '#.......................',
        '#..........,,,,,,,,,,,,,',
        '#..........,............',
        '#....ii....,.......o...#',
        '#....ii....,...........#',
        '#T.........,........T..#',
        '#..........,...........#',
        '###########,############',
      ],
      at: { '13,1': { loot: () => Data.makeEquip('elmo', 'cristal', { rarity: 3, elem: 'fogo', perk: 'star', name: 'Elmo Lareira' }) } },
      enemies: [{ type: 'raposa_gelo', x: 5, y: 4, lvl: 35 }, { type: 'golem_gelo', x: 17, y: 9, lvl: 36 }, { type: 'foquinha', x: 15, y: 5, lvl: 35 }],
      npcs: [
        { id: 'morc_amigo', ...morc, x: 8, y: 6, if: P => P.flags.morcego_amigo && !P.flags.morc_presente, talk: async G => {
          await G.say(morc.name, 'Ii-ii! Lembra de mim? A asinha sarou!', morc);
          await G.say(morc.name, 'Achei isso no teto da caverna. É seu!', morc);
          G.set('morc_presente'); await G.give('pocao', 2);
          await G.say(morc.name, 'Dica: o Friozão odeia calor. Fogo nele!', morc);
          G.removeNpc('morc_amigo');
        } },
      ],
      hint: 'Um baú atrás do gelo! E a sala do leste tem tochas.',
    },
    'geleira:1,-1': {
      name: 'Sala das Tochas', seed: 774,
      map: [
        '##########,,,###########',
        '#T........###.........T#',
        '#......................#',
        '#..R................R..#',
        '#......ii......ii......#',
        '.......ii......ii......#',
        ',,,,,,,,,,,,...........#',
        '.......ii.....S........#',
        '#......ii.......ii.....#',
        '#......................#',
        '#..R................R..#',
        '#T....................T#',
        '########################',
      ],
      at: { '14,7': { text: 'Acenda as 4 tochas bem rápido, antes que o vento frio apague!' } },
      enemies: [{ type: 'morcego_neve', x: 12, y: 9, lvl: 36 }, { type: 'pinguim_patinador', x: 18, y: 5, lvl: 35 }, { type: 'foquinha', x: 2, y: 5, lvl: 35 }],
      puzzle: (G, w) => litAll(w),
      onUpdate: (G, w) => {
        if (G.flag('solved:geleira:1,-1')) return;
        const n = w.ents.filter(e => e.kind === 'torch' && e.lit).length;
        if (!n) { w._tt = null; return; }
        if (w._tt == null) w._tt = 15;
        w._tt -= 1 / 60;
        if (Math.random() < 0.15) Gfx.Particles.burst(Math.random() * 384, 40 + Math.random() * 180, 1, { colors: ['#ffffff', '#b0f0ff'], speed: 2, life: 30, size: 1 });
        if (w._tt <= 0) {
          w._tt = null;
          w.ents.forEach(e => { if (e.kind === 'torch') e.lit = false; });
          w.run(async G2 => { G2.sfx('miss'); await G2.pipoca('Fuuu! O vento apagou tudo. Mais rápido dessa vez!'); });
        }
      },
      onSolve: async G => {
        G.shake(4); G.flash('#ffe060');
        open(G, [[10, 1], [11, 1], [12, 1]]); embers(11, 1, 30);
        await G.pipoca('Todas acesas! O calor derreteu a parede do norte!');
      },
      onEnter: async G => { if (G.flag('solved:geleira:1,-1')) { setLit(G.world); open(G, [[10, 1], [11, 1], [12, 1]]); } },
      hint: 'O vento apaga as tochas. Acenda as quatro sem parar!',
    },
    'geleira:1,-2': {
      name: 'Covil do Lince', seed: 775,
      map: [
        '########################',
        '#T..ii....#C#....ii..T.#',
        '#...ii....#o#....ii....#',
        '#......................#',
        '#......................#',
        '.......................#',
        ',,,,,,,,,,,,...........#',
        '...........,...........#',
        '#..ii......,.......ii..#',
        '#..ii......,.......ii..#',
        '#.........,,,..........#',
        '#T........,,,........T.#',
        '##########,,,###########',
      ],
      at: { '11,1': { big: true, loot: 'chave_grande' } },
      npcs: [{ id: 'sub_lince', ...lince, x: 11, y: 3, if: P => !P.flags.g_sub }],
      triggers: [{
        x: 1, y: 5, w: 22, h: 3, if: P => !P.flags.g_sub, run: async G => {
          await G.say(lince.name, 'Rrrr! Este baú é meu! Ninguém chega perto!', lince);
          await G.pipoca('Quando ele agachar, Defenda! Ele escorrega!');
          const r = await G.battle([{ type: 'lince_neve' }, { type: 'golem_gelo', lvl: 34 }], { music: 'boss' });
          if (r !== 'win') return;
          G.set('g_sub'); G.removeNpc('sub_lince');
          await G.say(lince.name, 'Prrr... minhas patas esquentaram. Desculpa, viu?', lince);
          await G.say(lince.name, 'Eu só queria um lugar quentinho pra dormir.', lince);
          G.sfx('puzzle'); G.shake(4); open(G, [[11, 2]]); snow(11, 2, 24);
          await G.pipoca('O baú grande! Deve ser a Chave Grande!');
        },
      }],
      onEnter: async G => { if (G.flag('g_sub')) open(G, [[11, 2]]); },
      hint: 'O baú grande está ao norte. A porta do chefe fica a oeste.',
    },
    'geleira:0,-2': {
      name: 'Ninho Gelado', seed: 776,
      map: [
        '###########K############',
        '#T........,,,........T.#',
        '#.........,,,..........#',
        '#...ii....,,,.....ii...#',
        '#...ii....,,,.....ii...#',
        '#.........,,,...........',
        '#.....F...,,,,,,,,,,,,,,',
        '#.........,,,...........',
        '#...S..................#',
        '#................ii....#',
        '#..ii............ii....#',
        '#T.....................#',
        '########################',
      ],
      at: { '11,0': { big: true }, '4,8': { text: 'Aqui dorme o Friozão. Quando ele junta neve, fogo nele!' } },
      onEnter: async G => {
        if (G.flag('ninho_g')) return;
        G.set('ninho_g');
        await G.pipoca('Uma fonte! Vamos descansar antes da porta grande.');
        await G.pipoca('Se o Friozão juntar neve, use um golpe de fogo!');
      },
      hint: 'Toque na fonte para curar e salvar. A porta grande é ao norte.',
    },
    'geleira:0,-3': {
      name: 'Trono de Gelo', seed: 777,
      map: [
        '########################',
        '#......####,####.......#',
        '#.....###..o..###......#',
        '#..ii..............ii..#',
        '#..ii..............ii..#',
        '#......................#',
        '#......................#',
        '#..ii..............ii..#',
        '#..ii..............ii..#',
        '#.........,,,..........#',
        '#.........,,,..........#',
        '#..........,...........#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 1, to: 'picos:4,0', tx: 11, ty: 3, dir: 'down' }],
      npcs: [frioNpc, { id: 'chuvisca_g', ...chuv, x: 16, y: 3, if: P => P.flags.g_chuv && !P.flags.g_chuv_done }],
      triggers: [{ x: 6, y: 9, w: 12, h: 1, if: P => !P.flags.pedra7, run: async G => { await lutaFriozao(G); } }],
      onEnter: async G => { if (G.flag('pedra7')) open(G, [[11, 2]]); },
      hint: 'Fogo quando ele juntar neve! Assim ele não se reconstrói.',
    },
  });

  async function lutaFriozao(G) {
    if (!G.flag('frio_visto')) {
      G.set('frio_visto');
      G.shake(5); snow(11, 5, 30); G.sfx('bump');
      await G.say(frio.name, 'HOHOHO! Quem trouxe CALOR pra minha casa?!', frio);
      await G.pipoca('Um boneco de neve gigante! Foi o Floco que fez!');
      await G.say(frio.name, 'Ninguém brinca mais comigo. Então vou congelar tudo!', frio);
      await G.pipoca('Ele se reconstrói com neve. Fogo na hora certa!');
    } else await G.say(frio.name, 'Voltou? Eu tenho neve de sobra! Hohoho!', frio);
    const r = await G.battle([{ type: 'friozao' }], { music: 'boss' });
    if (r === 'win') await winFriozao(G);
  }

  async function winFriozao(G) {
    G.world.busy = true;
    snow(11, 5, 30); await G.wait(0.4);
    await G.say(frio.name, 'Brrr... ufa. A névoa saiu. Que leveza!', frio);
    await G.say(frio.name, 'A Chuvisca disse que neve só atrapalha.', frio);
    await G.say(frio.name, 'Que as crianças tinham esquecido de mim.', frio);
    await G.pipoca('O Floco fala de você o tempo todo!');
    await G.say(frio.name, 'Fala? Hohoho! Então meu nariz de cenoura sorri!', frio);
    // Momento uau 2: aurora boreal
    G.sfx('magic'); G.flash('#9affc8');
    const cols = ['#5affb0', '#7ac8ff', '#d07aff', '#ff8ac8', '#ffffff'];
    for (let k = 0; k < 6; k++) {
      for (let x = 0; x < 24; x += 2) Gfx.Particles.burst(x * 16 + 8, 18 + Math.sin(x / 3 + k) * 10, 3, { colors: [cols[(x / 2 + k) % 5]], speed: 0.6, g: 0.005, life: 90, size: 2 });
      await G.wait(0.25);
    }
    await G.pipoca('Olha o teto! Uma aurora boreal! Que cores!');
    await G.say(frio.name, 'A Chuvisca deixou essa pedra fria comigo. Tome.', frio);
    G.set('pedra7'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'Os picos brilham azuis, rosas e dourados.');
    await G.say(frio.name, 'E estas botas. Com elas o gelo vira seu amigo.', frio);
    await G.give(Data.makeEquip('botas', 'cristal', { name: 'Botas de Gelo', ability: 'patinar', unique: true, rarity: 3, elem: 'agua' }));
    await G.ability('patinar', 'Agora você patina!', 'Ande no gelo sem escorregar e atravesse gelo fino.');
    // gancho: a Chuvisca aparece, mais triste que brava
    G.set('g_chuv'); G.world.buildEntities(); open(G, [[11, 2]]);
    G.sfx('water'); snow(16, 3, 24); await G.wait(0.5);
    await G.say(chuv.name, 'Até o boneco de neve tem amigos...', chuv);
    await G.pipoca('Você também pode ter, Chuvisca!');
    await G.say(chuv.name, 'Mentira! Nas Grutas de Cristal, ninguém vai rir de mim!', chuv);
    G.sfx('back'); snow(16, 3, 30); G.set('g_chuv_done'); G.removeNpc('chuvisca_g');
    await G.pipoca('Ela estava chorando, né? Gotinhas caíram no chão.');
    await G.pipoca('Lembra do gelo fino no lago da entrada? Agora dá!');
    await G.pipoca('E a pedra do norte rolou. É um atalho pro Cume!');
    G.heal(); G.save();
    G.world.busy = false;
  }

  // ---------- Roteiros externos ----------
  async function patinhoTalk(G) {
    if (G.flag('pedra7')) { await G.say(patinho.name, 'Pinf-pinf! Botas de gelo? Vamos apostar corrida!', patinho); return; }
    if (G.flag('quest_ieti') && G.flag('solved:picos:1,-1') && !G.flag('ieti_cachecol')) {
      await G.say(patinho.name, 'Pinf-pinf! Um cachecol pro Iéti? Já tricotei um!', patinho);
      G.set('ieti_cachecol'); G.sfx('item');
      await UI.gotItem('Cachecol Listrado!', UI.icon('coracao'), '#e86a8a', 'Leve para o Iéti Fofão.');
      return;
    }
    if (!G.flag('patinho_oi')) {
      G.set('patinho_oi');
      await G.say(patinho.name, 'Pinf-pinf! Deslizar é viver!', patinho);
      await G.say(patinho.name, 'No gelo liso você só para quando bate em algo.', patinho);
      await G.say(patinho.name, 'Chegou aqui? Então já é {patinador|patinadora}! Toma!', patinho);
      await G.give('cristal', 2);
      return;
    }
    await G.say(patinho.name, 'Pinf-pinf! Deslizar é viver! Repete comigo!', patinho);
  }

  async function ietiTalk(G) {
    if (!G.flag('quest_ieti')) {
      await G.say(ieti.name, 'Ai! Não chega com neve perto de mim!', ieti);
      await G.say(ieti.name, 'Eu sou o Iéti Fofão. E... tenho medo de neve.', ieti);
      const c = await G.choice('Ajudar o Iéti a ter coragem?', [{ label: 'Eu ajudo!', icon: 'coracao', hue: 200 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
      if (c !== 0) { await G.say(ieti.name, 'Tudo bem. Fico aqui tremendo. Brrr.', ieti); return; }
      G.set('quest_ieti'); G.kind(1);
      await G.say(ieti.name, 'Passo um: meu foguinho apagou. Acende pra mim?', ieti);
      return;
    }
    if (!G.flag('solved:picos:1,-1')) { await G.say(ieti.name, 'A tocha ali do lado, ó. Fogo, por favor!', ieti); return; }
    if (!G.flag('ieti_cachecol')) { await G.say(ieti.name, 'Passo dois: um cachecol. O Pinguim Patinho tricota!', ieti); return; }
    await G.say(ieti.name, 'Um cachecol listrado! Agora o passo três...', ieti);
    await G.say(ieti.name, 'Segura minha mão? Vamos pisar na neve juntos.', ieti);
    const c = await G.choice('Segurar a mão do Iéti?', [{ label: 'Segurar a mão', icon: 'coracao', hue: 330 }, { label: 'Daqui a pouco', icon: 'fugir', hue: 215 }]);
    if (c !== 0) { await G.say(ieti.name, 'Tá. Vou respirar fundo mais um pouquinho.', ieti); return; }
    await G.walkNpc('ieti', 'ddddd', 0.35);
    snow(8, 7, 30); G.sfx('star');
    await G.say(ieti.name, 'Tô na neve! Ela faz... cócegas! Hihihi!', ieti);
    await G.pipoca('Você conseguiu, Fofão! Que coragem!');
    G.set('ieti_corajoso'); G.kind(1);
    await G.say(ieti.name, 'Vem cá. Um Abraço de Iéti pra você!', ieti);
    G.sfx('heal'); G.heal(); G.flash('#ffffff');
    await UI.gotItem('Abraço de Iéti!', UI.icon('coracao'), '#e86a8a', 'Quentinho! Sua vida encheu.');
    await G.give(Data.makeEquip('braceletes', 'cristal', { rarity: 3, perk: 'regen', name: 'Luvas-Abraço do Iéti' }));
    G.removeNpc('ieti'); G.world.buildEntities(); G.world.ents.forEach(e => { if (e.kind === 'torch') e.lit = true; });
  }

  async function morcegoPreso(G) {
    await G.say(morc.name, 'Ii-ii! Minha asinha congelou no gelo!', morc);
    const c = await G.choice('O que fazer?', [{ label: 'Derreter com cuidado', icon: 'coracao', hue: 20 }, { label: 'Deixar pra lá', icon: 'fugir', hue: 215 }]);
    G.set('morcego_visto');
    if (c === 0) {
      G.kind(2); G.set('morcego_amigo');
      G.sfx('fire'); embers(21, 9, 14); await G.wait(0.3);
      await G.pipoca('Bem fraquinho... fuuu... pronto!');
      await G.say(morc.name, 'Voei! Obrigado! Vou te esperar na caverna!', morc);
    } else {
      await G.say(morc.name, 'Ii... tá bom. Vou bater a asa até soltar.', morc);
    }
    G.sfx('back'); snow(21, 9, 16); G.removeNpc('morc_preso');
  }

  // Momento uau: avalanche! O Pipoca derrete o gelo e salva a heroína.
  async function avalanche(G) {
    const w = G.world, pl = w.player;
    G.set('avalanche');
    G.shake(3); G.sfx('bump'); await G.wait(0.4);
    await G.pipoca('Ouviu isso? A montanha está roncando...');
    G.shake(10); G.sfx('crit'); G.flash('#ffffff');
    for (let x = 2; x < 22; x += 2) snow(x, 0, 14);
    const ring = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = pl.x + dx, y = pl.y + dy, ch = w.tileAt(x, y);
      if (ch === null || Tiles.SOLID.has(ch) || w.entAt(x, y)) continue;
      const ice = { kind: 'ice', solid: true, x, y, px: x * 16, py: (y - 7) * 16, avalanche: true };
      w.ents.push(ice); ring.push(ice);
      Tween.to(ice, { py: y * 16 }, 0.35, 'inQuad', () => { G.sfx('push'); snow(x, y, 8); });
      G.shake(6); await G.wait(0.12);
    }
    await G.wait(0.4);
    await G.hero('Socorro! Fiquei pres{o|a} no gelo!');
    await G.pipoca('Segura firme, {name}! Eu tenho FOGO!');
    G.sfx('fire'); G.flash('#ff9a2a'); G.shake(8);
    for (const ice of ring) { embers(ice.x, ice.y, 16); w.ents.splice(w.ents.indexOf(ice), 1); await G.wait(0.08); }
    G.sfx('puzzle');
    await G.hero('Pipoca! Você me salvou!');
    await G.pipoca('Hehe. Dragão de verdade protege {seu amigo|sua amiga}!');
    open(G, [[15, 2]], '.'); snow(15, 2, 24);
    await G.pipoca('E olha: a avalanche derrubou a pedra daquele baú!');
  }
})();
