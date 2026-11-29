// Região 6: Vulcão Brasa + Vila Brasinha + masmorra Cratera Fumegante.
(function () {
  const couraca = { name: 'Mestra Couraça', sprite: 'ferreira_lava' };
  const fuma = { name: 'Dragão Fumacinha', sprite: 'dragao_fumaca' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };
  const tartaFilho = { name: 'Tartaruguinha', sprite: 'tartaruga_lava' };
  const tartaMae = { name: 'Mamãe Tartaruga', sprite: 'tartaruga_lava' };
  const brasinha = { name: 'Brasinha', sprite: 'pedrinha_brasa' };
  const carvao = { name: 'Seu Carvão', look: { skin: 2, hairColor: 0, cloth: 2, hair: 'curtinho' } };
  const faisca = { name: 'Faísca', look: { skin: 1, hairColor: 4, cloth: 5, hair: 'trancas' } };
  const pavio = { name: 'Vovô Pavio', look: { skin: 3, hairColor: 6, cloth: 0, hair: 'coque' } };
  const BRASAS = ['brasa_a', 'brasa_b', 'brasa_c'];
  const brasasAchadas = P => BRASAS.filter(b => P.flags[b]).length;
  const embers = (x, y, n = 24) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors: ['#ffe060', '#ff9a2a', '#e84a1a', '#ffffff'], speed: 2, g: -0.04, life: 45, size: 2 });
  const steam = (x, y, n = 20) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors: ['#ffffff', '#d0c8d8', '#a8a0b8'], speed: 1.4, g: -0.05, life: 50, size: 2 });
  // tiles animados (lava) leem scr.map para as bordas: troca a tela atual por uma cópia com o mapa novo
  const sync = G => { G.world.scr = Object.assign({}, G.world.scr, { map: G.world.map.map(r => r.join('')) }); };
  const open = (G, list, ch = ',') => { for (const [x, y] of list) G.world.map[y][x] = ch; sync(G); G.world.redrawTile(0, 0); };
  const litAll = w => w.ents.filter(e => e.kind === 'torch').every(t => t.lit);
  const setLit = w => w.ents.forEach(e => { if (e.kind === 'torch') e.lit = true; });

  // ---------- Música própria do vulcão (só se ainda não existir) ----------
  if (window.SONGS && !SONGS.vulcao) SONGS.vulcao = {
    bpm: 120,
    tracks: [
      { type: 'square', vol: 0.1, n: [
        'A4 - C5 - E5 - D5 C5', 'B4 - - - G4 - B4 -', 'C5 - E5 - A5 - G5 E5', 'F5 - - - E5 - . .',
        'A4 - C5 - E5 - G5 -', 'F5 - E5 - D5 - C5 -', 'B4 - D5 - G5 - F5 D5', 'E5 - - - . . . .',
        'F5 - A5 - C6 - A5 -', 'G5 - E5 - C5 - E5 -', 'D5 - F5 - A5 - F5 D5', 'E5 - - - G#4 - B4 -',
        'A4 - C5 - E5 - A5 -', 'G5 - E5 - C5 - D5 -', 'B4 - G#4 - E4 - G#4 -', 'A4 - - - . . . .'].join(' ') },
      { type: 'triangle', vol: 0.22, n: [
        'A2 . A2 A3 A2 . E2 .', 'G2 . G2 G3 G2 . D2 .', 'A2 . A2 A3 A2 . E2 .', 'F2 . F2 F3 E2 . E2 .',
        'A2 . A2 A3 A2 . E2 .', 'D2 . D2 D3 D2 . A1 .', 'G2 . G2 G3 G2 . D2 .', 'C2 . C2 C3 E2 . E2 .',
        'F2 . F2 F3 F2 . C2 .', 'C2 . C2 C3 C2 . G1 .', 'D2 . D2 D3 D2 . A1 .', 'E2 . E2 E3 E2 . B1 .',
        'A2 . A2 A3 A2 . E2 .', 'C2 . C2 C3 D2 . D2 .', 'E2 . E2 E3 E2 . B1 .', 'A2 . A2 A3 A2 . . .'].join(' ') },
    ],
    drums: 'k.s.k.s.'.repeat(16),
  };
  const MUS = window.SONGS && SONGS.vulcao ? 'vulcao' : 'deserto';

  // ---------- Inimigos e chefe ----------
  if (Data.ENEMIES) Object.assign(Data.ENEMIES, {
    salamandra: { name: 'Salamandra', elem: 'fogo', lvl: 27, hp: 1.0, atk: 1.1, def: 0.9, agi: 11, ai: ['double'], region: 6 },
    pedrinha_brasa: { name: 'Pedrinha-Brasa', elem: 'fogo', lvl: 28, hp: 1.1, atk: 1.0, def: 1.3, agi: 4, ai: ['shell'], region: 6 },
    morcego_fogo: { name: 'Morcego de Fogo', elem: 'fogo', lvl: 29, hp: 0.9, atk: 1.0, def: 0.9, agi: 13, ai: ['evasive'], region: 6 },
    tartaruga_lava: { name: 'Tartaruga de Vapor', elem: 'agua', lvl: 30, hp: 1.3, atk: 1.15, def: 1.2, agi: 3, ai: ['charge'], region: 6 },
    dragao_fumaca: { name: 'Dragão Fumacinha', elem: 'fogo', lvl: 32, hp: 3.4, atk: 1.05, def: 1.1, agi: 7, ai: ['boss_dragao'], boss: true, region: 6 },
  });

  // Dragão Fumacinha: enche o peito de fumaça (aviso) e sopra fogo no turno seguinte.
  // Defender reduz o sopro. Golpe de água enquanto ele carrega apaga o fogo e cancela o sopro.
  if (window.Bosses) Bosses.boss_dragao = async (sc, e) => {
    if (!sc._fumPatch) {
      sc._fumPatch = true;
      const fx0 = sc.fx;
      sc.fx = function (elem, t) { if (t === e && elem === 'agua' && e.charging) e.doused = true; return fx0.apply(this, arguments); };
      const hit0 = sc.onHit;
      sc.onHit = async t => {
        if (hit0) await hit0(t);
        if (t !== e) return;
        if (e.doused && e.charging && !e.dead) {
          e.doused = false; e.charging = false; e.stunned = 1;
          Audio.sfx('water'); sc.poof(e, ['#ffffff', '#d0c8d8', '#9ad8ff']);
          await sc.say('Psssh! A água apagou o fogo! O sopro falhou!');
          await sc.say('Fumacinha ficou tonto! Ataque agora!');
        }
        e.doused = false;
      };
    }
    if (e.charging) {
      e.charging = false;
      Audio.sfx('fire'); Engine.flash = 0.5; Engine.flashColor = '#ff9a2a';
      await sc.say('Fumacinha soltou um sopro de fogo!');
      await sc.enemyHit(e, 2.2, 'SOPRO');
      if (sc.hero.defending && Game.p.hp > 0) await sc.say('O escudo segurou o sopro!');
      return;
    }
    if (!e.coughed && e.hp < e.maxhp * 0.5) { e.coughed = true; await sc.say('Cof, cof! A névoa está saindo dele!'); }
    if (e.turns % 3 === 1) { e.charging = true; Audio.sfx('magic'); await sc.say('Fumacinha encheu o peito! Defenda ou use água!'); return; }
    if (e.turns % 3 === 2 && Math.random() < 0.5) { await sc.say('Fumacinha girou a cauda!'); await sc.enemyHit(e, 1.25, 'CAUDA'); return; }
    await sc.enemyHit(e, 1);
  };

  // Brasinha fujona da forja (missão da Mestra Couraça)
  const brasa = (id, x, y) => ({
    id, x, y, ...brasinha, kind: 'npc',
    if: P => P.flags.quest_brasas && !P.flags[id],
    talk: async G => {
      G.sfx('star'); G.set(id); embers(x, y, 14); G.removeNpc(id);
      const k = brasasAchadas(G.p);
      await G.say('Brasinha', 'Tic-tic! Achou eu! Volto pra forja agora.', brasinha);
      await G.say(null, k < 3 ? `Brasinhas encontradas: ${k} de 3.` : 'Achou as 3 brasinhas! Volte à Mestra Couraça.', { color: '#ff9a2a' });
    },
  });

  registerRegion({
    id: 'vulcao', num: 6, name: 'Vulcão Brasa', biome: 'vulcao', music: MUS,
    objective: P => {
      if (P.flags.pedra6) return P.flags['solved:vulcao:4,0'] ? 'Siga pelo Portão do Leste rumo aos Picos Gelados.' : 'Acenda as 4 tochas do Portão do Leste, da esquerda para a direita.';
      if (P.flags.cratera_entrou) return 'Ache o Dragão Fumacinha no fundo da Cratera Fumegante.';
      if (P.flags['solved:vulcao:3,0']) return 'Entre na caverna da Boca do Vulcão.';
      return 'Atravesse a Vila Brasinha e ache um jeito de cruzar o Rio de Lava.';
    },
  }, {
    // ---------------- Entrada ----------------
    'vulcao:0,0': {
      name: 'Pé do Vulcão', seed: 601,
      // volta para o oeste: a tela do Deserto que aponta para cá (descoberta em tempo de jogo)
      exits: { get w() { const S = window.SCREENS; if (!S) return undefined; for (const k in S) if (S[k].exits && S[k].exits.e === 'vulcao:0,0') return k; return undefined; } },
      map: [
        '########################',
        '#T...~~.......#####..T.#',
        '#....~~...:...##C##....#',
        '#...~~~..:::..##o##.%..#',
        '#...~~.........R.R.....#',
        '.....~~.......,,,,......',
        ',,,,,==,,,,,,,,..,,,,,,,',
        '.....~~.................',
        '#....~~.......o.....:..#',
        '#...~~~~..%.......::...#',
        '#..~~~~~~.......T......#',
        '#.~~~~~~~~......$...T..#',
        '########################',
      ],
      at: {
        '16,2': { loot: () => Data.makeEquip('braceletes', 'cristal', { rarity: 3, elem: 'fogo', perk: 'thorns', name: 'Braceletes Labareda' }) },
        '16,11': { item: 'cristal' },
      },
      enemies: [{ type: 'salamandra', x: 10, y: 3 }, { type: 'pedrinha_brasa', x: 19, y: 9 }, { type: 'salamandra', x: 12, y: 10, lvl: 28 }],
      npcs: [brasa('brasa_a', 21, 3)],
      puzzle: (G, w) => litAll(w),
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(4); open(G, [[16, 3]]); embers(16, 3, 30);
        await G.pipoca('As tochas abriram a pedra! Tem um baú ali!');
      },
      onEnter: async G => {
        if (G.flag('solved:vulcao:0,0')) { setLit(G.world); open(G, [[16, 3]]); }
        if (G.flag('vulcao_entrou')) return;
        G.set('vulcao_entrou');
        await G.pipoca('Ufa, que calor! Minhas escamas estão suando!');
        await G.pipoca('Cuidado com o laranja brilhante. É lava, não suco!');
        await G.pipoca('Esse cheirinho de fumaça... eu conheço de algum lugar.');
      },
      hint: 'Duas tochas apagadas guardam aquela pedra. Se eu tivesse fogo...',
    },

    // ---------------- Vila Brasinha ----------------
    'vulcao:1,0': {
      name: 'Vila Brasinha', music: 'vila', safe: true, seed: 611,
      map: [
        '########,,,,############',
        '#T......,,,,......T....#',
        '#.HHHH..,,,,...HHHHH...#',
        '#.HHHH..,,,,...HHHHH...#',
        '#.HHHH..,,,,...HHHHH...#',
        '........,,,,.....D......',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........S.....F.........',
        '#..~~~.........%.......#',
        '#..~~~.............f...#',
        '#...~.......T..........#',
        '#.......f..........T...#',
        '########################',
      ],
      roofs: [8, 30],
      at: { '8,7': { text: 'Vila Brasinha. Norte: Fumarolas. Leste: Rio de Lava. Forja: casa grande.' } },
      warps: [{ x: 17, y: 5, to: 'forja_couraca:0,0', tx: 11, ty: 11, dir: 'up' }],
      deco: [{ type: 'stall', x: 8, y: 10 }, { type: 'barrel', x: 15, y: 10 }, { type: 'pot', x: 21, y: 9 }],
      hint: 'A forja fica na casa grande. A ferreira sabe de tudo!',
      npcs: [
        { id: 'carvao', ...carvao, x: 8, y: 11, fixed: true, talk: async G => {
          if (G.flag('pedra6')) await G.say(carvao.name, 'O céu ficou laranja de novo! Que lindo!', carvao);
          else await G.say(carvao.name, 'Pão quentinho, assado na lava! Quer?', carvao);
          await G.shop(['maca', 'pao', 'pocao', 'antidoto', 'pena']);
        } },
        { id: 'faisca', ...faisca, x: 12, y: 8, wander: true, talk: async G => {
          if (G.flag('pedra6')) { await G.say(faisca.name, 'Eu vi! Um dragão grandão voou no céu!', faisca); await G.say(faisca.name, 'E as cores voltaram todas de uma vez!', faisca); return; }
          await G.say(faisca.name, 'Um dragãozinho! De verdade! Posso fazer carinho?', faisca);
          await G.pipoca('Pode! Atrás da orelha, por favor.');
          await G.say(faisca.name, 'Dizem que tem um dragão grande tossindo na montanha.', faisca);
        } },
        { id: 'pavio', ...pavio, x: 20, y: 7, talk: async G => {
          if (G.flag('solved:vulcao:3,0')) { await G.say(pavio.name, 'Sentiu o tremor? A comporta funcionou, hehe!', pavio); return; }
          await G.say(pavio.name, 'O Rio de Lava fecha o caminho do leste.', pavio);
          await G.say(pavio.name, 'Mas tem uma comporta antiga lá. Uma alavanca!', pavio);
          await G.say(pavio.name, 'Puxe e segure o chapéu. O vulcão vai tremer!', pavio);
        } },
      ],
    },
    'forja_couraca:0,0': {
      name: 'Forja da Mestra Couraça', biome: 'casa', music: 'vila', safe: true,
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
      warps: [{ x: 11, y: 12, to: 'vulcao:1,0', tx: 17, ty: 6, dir: 'down' }],
      deco: [{ type: 'anvil', x: 12, y: 3 }, { type: 'barrel', x: 7, y: 3 }, { type: 'barrel', x: 16, y: 3 }, { type: 'pot', x: 7, y: 10 }, { type: 'shelf', x: 15, y: 9 }],
      npcs: [
        { id: 'couraca', ...couraca, x: 10, y: 4, talk: async G => {
          const P = G.p;
          if (!P.flags.couraca_oi) {
            G.set('couraca_oi');
            await G.say(couraca.name, 'Tchan-tchan-TCHAN! Bem-vind{o|a} à minha forja!', couraca);
            await G.say(couraca.name, 'Eu sou a Mestra Couraça. Tatu, ferreira e artista!', couraca);
          }
          if (P.flags.quest_brasas_done) await G.say(couraca.name, 'Tchan-tchan! Minhas brasinhas cantam de alegria!', couraca);
          else if (!P.flags.quest_brasas) {
            await G.say(couraca.name, 'Mas que tristeza... minhas 3 brasinhas fugiram!', couraca);
            await G.say(couraca.name, 'Ficaram com medo do escuro e saíram rolando.', couraca);
            const c = await G.choice('Procurar as brasinhas da forja?', [{ label: 'Eu procuro!', icon: 'coracao', hue: 20 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_brasas'); G.kind(1); await G.say(couraca.name, 'Obrigada! Elas brilham. Procure pelo vulcão todo!', couraca); }
            else await G.say(couraca.name, 'Tudo bem. A bigorna espera, tchan.', couraca);
          } else if (brasasAchadas(P) < 3) {
            await G.say(couraca.name, `Já voltaram ${brasasAchadas(P)} de 3. Faltam as outras!`, couraca);
            await G.say(couraca.name, 'Uma gosta de fumaça, outra de lagos quentes.', couraca);
          } else {
            await G.say(couraca.name, 'Todas em casa! TCHAN-TCHAN-TCHAAAN!', couraca);
            G.set('quest_brasas_done'); G.kind(1); embers(10, 3, 30);
            await G.say(couraca.name, 'Fiz isto com o calor delas. É seu!', couraca);
            await G.give(Data.makeEquip('arma', 'ouro', { type: 'martelo', name: 'Martelo Tchan-Tchan', rarity: 3, perk: 'crit', elem: 'fogo' }));
          }
          const c = await G.choice('', [{ label: 'Melhorar armadura', icon: 'cristal', hue: 45 }, { label: 'Tchau, Mestra!', icon: 'coracao', hue: 330 }]);
          if (c === 0) await G.forge();
        } },
      ],
    },

    // ---------------- Fumarolas (norte da vila, opcional) ----------------
    'vulcao:1,-1': {
      name: 'Fumarolas', seed: 621,
      map: [
        '########################',
        '#T....#####.....~~~~~..#',
        '#.....##C##....~~~~~~..#',
        '#.....##I##.....~~~~...#',
        '#..:::.....:.....~~....#',
        '#.::::...........o.....#',
        '#..::...o....%.......T.#',
        '#........::........::..#',
        '#T......:::.........:..#',
        '#.......,,,,.......$...#',
        '#..%....,,,,.......%...#',
        '#.......,,,,...........#',
        '########,,,,############',
      ],
      at: {
        '8,2': { loot: () => Data.makeEquip('escudo', 'cristal', { rarity: 3, elem: 'agua', name: 'Escudo Gota Fria' }) },
        '19,9': { item: 'cristal' },
      },
      enemies: [{ type: 'morcego_fogo', x: 4, y: 5 }, { type: 'morcego_fogo', x: 15, y: 7 }, { type: 'tartaruga_lava', x: 12, y: 4, lvl: 29 }],
      npcs: [brasa('brasa_b', 21, 5)],
      hint: 'Gelo no vulcão? Que esquisito! Fogo derreteria isso rapidinho.',
    },

    // ---------------- Trilha das Cinzas (puzzle + escolha) ----------------
    'vulcao:2,0': {
      name: 'Trilha das Cinzas', seed: 631,
      map: [
        '########################',
        '#T..........%..###....T#',
        '#..........b...#C#.....#',
        '#...b.._.......#o#..%..#',
        '#..........._..........#',
        '........................',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        '#......:::.....~~~.....#',
        '#T....:::::...~~~~~....#',
        '#......:::..$..~~~..%..#',
        '#..%.............o..T..#',
        '########################',
      ],
      at: {
        '16,2': { loot: () => Data.makeEquip('elmo', 'ouro', { rarity: 2, elem: 'fogo' }) },
        '12,10': { item: 'cristal' },
      },
      enemies: [{ type: 'salamandra', x: 8, y: 9, lvl: 28 }, { type: 'morcego_fogo', x: 19, y: 4 }, { type: 'pedrinha_brasa', x: 4, y: 10, lvl: 29 }],
      npcs: [
        { id: 'tartaruguinha', ...tartaFilho, x: 20, y: 9, flip: true, if: P => !P.flags.tartaruga_amiga, talk: async G => {
          await G.say(tartaFilho.name, 'Socorro! Virei de barriga pra cima. Não consigo desvirar!', tartaFilho);
          const c = await G.choice('O que você faz?', [{ label: 'Desvirar a tartaruguinha', icon: 'coracao', hue: 130 }, { label: 'Seguir viagem', icon: 'fugir', hue: 215 }]);
          if (c === 0) {
            G.kind(2); G.set('tartaruga_amiga'); G.sfx('heal'); G.shake(2);
            await G.say(tartaFilho.name, 'Upa! Obrigado! Vou correndo contar pra minha mãe!', tartaFilho);
            await G.say(tartaFilho.name, 'Ela mora no Lago de Magma, depois da comporta.', tartaFilho);
            await G.walkNpc('tartaruguinha', 'lll', 0.3);
            G.removeNpc('tartaruguinha');
          } else await G.say(tartaFilho.name, 'Tá bom... fico aqui olhando as nuvens de fumaça.', tartaFilho);
        } },
      ],
      puzzle: (G, w) => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed),
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(3); open(G, [[16, 3]]); embers(16, 3, 24);
        await G.pipoca('Placas apertadas! A pedra do baú rolou!');
      },
      onEnter: async G => { if (G.flag('solved:vulcao:2,0')) open(G, [[16, 3]]); },
      hint: 'Empurre as pedrinhas até as placas amarelas!',
    },

    // ---------------- Rio de Lava (momento uau) ----------------
    'vulcao:3,0': {
      name: 'Rio de Lava', seed: 641,
      map: [
        '##########~~~###########',
        '#T........~~~.......%.T#',
        '#.........~~~..........#',
        '#...::....~~~......T...#',
        '#..::::...~~~..........#',
        '..........~~~...........',
        ',,,,,,,,,,~~~,,,,,,,,,,,',
        '..........~~~...........',
        '#.....L...~~~....o.....#',
        '#..S......~~~......::..#',
        '#.........~~~.....::::.#',
        '#T..%.....~~~.......:..#',
        '####,,,,################',
      ],
      at: { '3,9': { text: 'Comporta Antiga. Puxe a alavanca para desviar a lava.' } },
      enemies: [{ type: 'salamandra', x: 5, y: 10, lvl: 29 }, { type: 'tartaruga_lava', x: 18, y: 3 }, { type: 'morcego_fogo', x: 19, y: 9, lvl: 30 }],
      puzzle: (G, w) => w.ents.some(e => e.kind === 'lever' && e.on),
      onSolve: async G => { await rioDeLava(G); },
      onEnter: async G => {
        if (!G.flag('solved:vulcao:3,0')) return;
        const lv = G.world.ents.find(e => e.kind === 'lever'); if (lv) lv.on = true;
        for (const [x, y, ch] of RIO_FINAL) G.world.map[y][x] = ch;
        sync(G); G.world.redrawTile(0, 0);
      },
      hint: 'O Vovô Pavio falou da alavanca da comporta. Ali!',
    },

    // ---------------- Lago de Magma (sul do rio) ----------------
    'vulcao:3,1': {
      name: 'Lago de Magma', seed: 651,
      map: [
        '####,,,,################',
        '#T..,,,,.....~~~~~~~~~~#',
        '#...,,,,....~~~~~~~~~~~#',
        '#....,,.....~~~~~...~~~#',
        '#.....,,....~~~~~.C.~~~#',
        '#......,,...~~~~~...~~~#',
        '#.......,,..~~~~~~~~~~~#',
        '#T.......,...~~~~~~~~~~#',
        '#...:.....,.....~~~~~~.#',
        '###B###....,......%....#',
        '#.....#.....::.....T...#',
        '#.$...#....::::......%.#',
        '########################',
      ],
      at: {
        '18,4': { loot: () => Data.makeEquip('botas', 'cristal', { rarity: 3, perk: 'regen', name: 'Botas Casco-Quente' }) },
        '2,11': { item: 'coracao' },
      },
      enemies: [{ type: 'tartaruga_lava', x: 4, y: 4, lvl: 30 }, { type: 'pedrinha_brasa', x: 15, y: 10, lvl: 30 }],
      npcs: [
        brasa('brasa_c', 20, 10),
        { id: 'mae_tarta', ...tartaMae, x: 11, y: 5, talk: async G => {
          if (G.flag('ponte_tartaruga')) { await G.say(tartaMae.name, 'Meu casco é sua ponte quando quiser, querid{o|a}.', tartaMae); return; }
          if (!G.flag('tartaruga_amiga')) {
            await G.say(tartaMae.name, 'Meu filhote saiu cedo e não voltou...', tartaMae);
            await G.say(tartaMae.name, 'Ele gosta da Trilha das Cinzas. Viu ele por lá?', tartaMae);
            return;
          }
          await G.say(tartaMae.name, 'Foi você que desvirou meu filhote? Que coração bom!', tartaMae);
          await G.say(tartaMae.name, 'Vou te levar até a ilha do tesouro. Olha só!', tartaMae);
          G.set('ponte_tartaruga'); G.kind(1);
          for (let x = 12; x <= 16; x++) { G.world.map[4][x] = '='; sync(G); G.world.redrawTile(x, 4); G.sfx('push'); steam(x, 4, 8); await G.wait(0.18); }
          await G.pipoca('Uma ponte de cascos! Gentileza sempre volta!');
        } },
        { id: 'filhote_tarta', ...tartaFilho, x: 10, y: 6, if: P => P.flags.tartaruga_amiga, talk: async G => {
          await G.say(tartaFilho.name, 'Mamãe, foi {ele|ela}! {O herói|A heroína} que me desvirou!', tartaFilho);
        } },
      ],
      onEnter: async G => { if (G.flag('ponte_tartaruga')) open(G, [[12, 4], [13, 4], [14, 4], [15, 4], [16, 4]], '='); },
      hint: 'Aquela pedra azul se empurra com os Braceletes de Concha!',
    },

    // ---------------- Boca do Vulcão (masmorra + Portão do Leste) ----------------
    'vulcao:4,0': {
      name: 'Boca do Vulcão', seed: 661,
      map: [
        '########################',
        '########################',
        '##########D#############',
        '#T.......,,,.........T##',
        '#........,,,..R.R.R.R.##',
        '.........,,,..........o.',
        ',,,,,,,,,,,,,,,,,,,,,,o,',
        '......................o.',
        '#.....~~~.........S...##',
        '#....~~~~~.....o......##',
        '#...~~~~~~~.......%..T##',
        '#T...~~~~~.....T......##',
        '########################',
      ],
      exits: { e: 'picos:0,0' },
      at: { '18,8': { text: 'Portão do Leste: acenda as 4 tochas da esquerda para a direita.' } },
      warps: [{ x: 10, y: 2, to: 'cratera:0,0', tx: 11, ty: 11, dir: 'up' }],
      enemies: [{ type: 'salamandra', x: 4, y: 4, lvl: 30 }, { type: 'morcego_fogo', x: 15, y: 10, lvl: 30 }, { type: 'tartaruga_lava', x: 19, y: 10, lvl: 31 }],
      npcs: [
        { id: 'embreve_picos', name: 'Cabrita Montanhesa', look: { skin: 0, hairColor: 6, cloth: 4, hair: 'trancas' }, x: 23, y: 6, if: () => !(window.SCREENS && SCREENS['picos:0,0']), talk: async G => {
          await G.say('Cabrita Montanhesa', 'Brrr! Em breve: Picos Gelados! A trilha ainda está congelada.', { look: { skin: 0, hairColor: 6, cloth: 4, hair: 'trancas' } });
        } },
      ],
      puzzle: (G, w) => {
        const ts = w.ents.filter(e => e.kind === 'torch').sort((a, b) => a.x - b.x);
        const k = ts.filter(t => t.lit).length;
        if (!ts.slice(0, k).every(t => t.lit)) {
          ts.forEach(t => { t.lit = false; });
          w.run(async G2 => { G2.sfx('miss'); steam(17, 4, 16); await G2.pipoca('Ops! Apagaram todas. A placa diz a ordem!'); });
          return false;
        }
        return k === ts.length;
      },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(6); G.flash('#ffe060');
        for (const y of [5, 6, 7]) { open(G, [[22, y]]); embers(22, y, 12); G.sfx('push'); await G.wait(0.25); }
        await G.pipoca('O portão abriu! Os Picos Gelados ficam lá adiante!');
        await G.pipoca('Lá tem gelo. E agora eu tenho fogo!');
      },
      onEnter: async G => {
        if (G.flag('solved:vulcao:4,0')) { setLit(G.world); open(G, [[22, 5], [22, 6], [22, 7]]); }
        if (G.flag('boca_vista')) return;
        G.set('boca_vista');
        await G.pipoca('Olha! Fumaça saindo daquela caverna.');
        await G.pipoca('E alguém lá dentro tossindo bem alto. Cof, cof!');
      },
      hint: 'A caverna fica ao norte. As tochas do portão precisam de fogo.',
    },
  });

  // ================= Masmorra: Cratera Fumegante =================
  const fumaNpc = { id: 'fumacinha', ...fuma, x: 11, y: 5, fixed: true, talk: async G => {
    if (!G.flag('pedra6')) { await lutaDragao(G); return; }
    await G.say(fuma.name, 'Priminho! E {amigo|amiga} do priminho! Querem carona lá fora?', fuma);
    const c = await G.choice('Voar nas costas do Fumacinha?', [{ label: 'Voar!', icon: 'estrela', hue: 20 }, { label: 'Fico aqui', icon: 'fugir', hue: 215 }]);
    if (c === 0) { G.sfx('magic'); G.flash('#ffe060'); await G.warp('vulcao:4,0', 10, 3, 'down'); }
  } };

  registerRegion({ id: 'vulcao', num: 6, name: 'Vulcão Brasa', biome: 'masmorra_vulcao', music: 'caverna' }, {
    'cratera:0,0': {
      name: 'Cratera Fumegante', seed: 671,
      map: [
        '###########K############',
        '#T.......#.,.#........T#',
        '#........#.,.#.........#',
        '#..~~....#.,.#....~~...#',
        '#..~~......,......~~...#',
        '...........,............',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '...........,............',
        '#...o......,........o..#',
        '#.......~~.,...~~......#',
        '#.......~~.,...~~......#',
        '#..........,...........#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'vulcao:4,0', tx: 10, ty: 3, dir: 'down' }],
      enemies: [{ type: 'salamandra', x: 6, y: 10, lvl: 30 }, { type: 'pedrinha_brasa', x: 19, y: 10, lvl: 30 }, { type: 'morcego_fogo', x: 17, y: 2, lvl: 30 }],
      onEnter: async G => {
        if (G.flag('cratera_entrou')) return;
        G.set('cratera_entrou');
        await G.pipoca('Que quente aqui dentro! E essa tosse vem lá do fundo.');
        await G.pipoca('A porta do norte está trancada. Vamos achar uma chave!');
      },
      hint: 'Leste ou oeste? A chave da porta norte está em algum lugar!',
    },
    'cratera:1,0': {
      name: 'Sala das Pedras Quentes', seed: 672,
      map: [
        '########################',
        '#...........#C#........#',
        '#...........#o#........#',
        '#...b..............b...#',
        '#.......~~~~~~~~.......#',
        '........~.._...~.......#',
        ',,,,....~......~.......#',
        '........~......~.......#',
        '#.......~~~.~~~~.......#',
        '#......................#',
        '#..........b...........#',
        '#..._..............._..#',
        '########################',
      ],
      at: { '13,1': { loot: 'chave' } },
      enemies: [{ type: 'morcego_fogo', x: 21, y: 7, lvl: 30 }, { type: 'salamandra', x: 6, y: 9, lvl: 30 }],
      puzzle: (G, w) => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed),
      onSolve: async G => { G.sfx('puzzle'); G.shake(4); open(G, [[13, 2]]); embers(13, 2, 24); await G.pipoca('As três placas! A pedra do baú sumiu!'); },
      onEnter: async G => { if (G.flag('solved:cratera:1,0')) open(G, [[13, 2]]); },
      hint: 'Empurre cada pedra até ela parar. Elas param nas placas!',
    },
    'cratera:-1,0': {
      name: 'Cofre Escuro', seed: 673, dark: true,
      map: [
        '########################',
        '#T..#####..........~~..#',
        '#...#.C.#..........~~..#',
        '#...##o##...$......~~..#',
        '#...R...R..............#',
        '#.......................',
        '#.......,,,,,,,,,,,,,,,,',
        '#.......,...............',
        '#..~~...,.....o........#',
        '#..~~...,..........C...#',
        '#.......,..............#',
        '#T.....................#',
        '########################',
      ],
      at: {
        '6,2': { loot: () => Data.makeEquip('arma', 'cristal', { type: 'lanca', rarity: 3, elem: 'agua', perk: 'star', name: 'Lança Gêiser' }) },
        '19,9': { loot: () => 'pocao' },
        '12,3': { item: 'cristal' },
      },
      enemies: [{ type: 'morcego_fogo', x: 15, y: 3, lvl: 31 }, { type: 'pedrinha_brasa', x: 5, y: 10, lvl: 31 }],
      puzzle: (G, w) => litAll(w),
      onSolve: async G => { G.sfx('puzzle'); G.shake(4); open(G, [[6, 3]]); embers(6, 3, 24); await G.pipoca('Luz! O cofre abriu! Fogo é muito útil!'); },
      onEnter: async G => { if (G.flag('solved:cratera:-1,0')) { setLit(G.world); open(G, [[6, 3]]); } },
      hint: 'Tochas apagadas na frente do cofre. Precisamos de fogo!',
    },
    'cratera:0,-1': {
      name: 'Corredor de Lava', seed: 674,
      map: [
        '########################',
        '#~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~...~~~~~~~~~~~~#',
        '#~~~......$...~~~~~~~~~#',
        '#~~....o.......~~~~~~~~#',
        '#~~............~~~~~~~..',
        '#~~.....,,,,,,,=======,,',
        '#~~.....,......~~~~~~~..',
        '#~~~....,....o..~~~~~~~#',
        '#~~~~...,.......~~~~~~~#',
        '#~~~~~..,......~~~~~~~~#',
        '#~~~~~~.,,,,..~~~~~~~~~#',
        '###########,############',
      ],
      at: { '10,3': { item: 'cristal' } },
      enemies: [{ type: 'salamandra', x: 5, y: 8, lvl: 31 }, { type: 'tartaruga_lava', x: 10, y: 4, lvl: 31 }],
      hint: 'A ponte leva para o leste. Cuidado para não olhar pra baixo!',
    },
    'cratera:1,-1': {
      name: 'Sala das Alavancas', seed: 675,
      map: [
        '###########,############',
        '#T..~~.....o.....~~..T.#',
        '#...~~...........~~....#',
        '#.....L..L....L..L.....#',
        '#......................#',
        '.......................#',
        ',,,,,,,,,,,,...........#',
        '...........,...........#',
        '#...........S..........#',
        '#..~~...........~~.....#',
        '#..~~....o......~~..o..#',
        '#T.....................#',
        '########################',
      ],
      at: { '12,8': { text: 'Verde, vermelha, verde, verde. Da esquerda para a direita.' } },
      enemies: [{ type: 'pedrinha_brasa', x: 20, y: 8, lvl: 31 }, { type: 'morcego_fogo', x: 6, y: 9, lvl: 31 }],
      puzzle: (G, w) => {
        const want = [true, false, true, true];
        const lv = w.ents.filter(e => e.kind === 'lever').sort((a, b) => a.x - b.x);
        return lv.every((l, i) => l.on === want[i]);
      },
      onSolve: async G => { G.sfx('puzzle'); G.shake(4); open(G, [[11, 1]]); embers(11, 1, 24); await G.pipoca('Certinho! A pedra do norte rolou!'); },
      onEnter: async G => {
        if (!G.flag('solved:cratera:1,-1')) return;
        const want = [true, false, true, true];
        G.world.ents.filter(e => e.kind === 'lever').sort((a, b) => a.x - b.x).forEach((l, i) => { l.on = want[i]; });
        open(G, [[11, 1]]);
      },
      hint: 'A placa diz as cores das alavancas. Verde é para cima!',
    },
    'cratera:1,-2': {
      name: 'Arena das Brasas', seed: 676,
      map: [
        '########################',
        '#T.~~~~...#C#...~~~~.T.#',
        '#..~~~~...#o#...~~~~...#',
        '#......................#',
        '#......................#',
        '.......................#',
        ',,,,,,.................#',
        '.......................#',
        '#..~~~............~~~..#',
        '#..~~~............~~~..#',
        '#.........,,,..........#',
        '#T........,,,........T.#',
        '###########,############',
      ],
      at: { '11,1': { big: true, loot: 'chave_grande' } },
      npcs: [
        { id: 'sub_tarta', name: 'Guarda Casco-de-Vapor', sprite: 'tartaruga_lava', x: 11, y: 5, if: P => !P.flags.v_sub },
        { id: 'sub_sala', name: 'Salamandra', sprite: 'salamandra', x: 9, y: 5, if: P => !P.flags.v_sub },
      ],
      triggers: [{
        x: 1, y: 7, w: 22, h: 1, if: P => !P.flags.v_sub, run: async G => {
          await G.say('Guarda Casco-de-Vapor', 'Fsssh! Ninguém passa! A névoa mandou guardar a chave!', { sprite: 'tartaruga_lava' });
          await G.pipoca('Ele solta vapor quando avisa. Defenda nessa hora!');
          const r = await G.battle([{ type: 'tartaruga_lava', lvl: 34 }, { type: 'salamandra', lvl: 32 }], { music: 'boss' });
          if (r !== 'win') return;
          G.set('v_sub'); G.removeNpc('sub_tarta'); G.removeNpc('sub_sala');
          await G.say('Guarda Casco-de-Vapor', 'Ufa... que alívio. A chave grande é sua.', { sprite: 'tartaruga_lava' });
          G.sfx('puzzle'); G.shake(4); open(G, [[11, 2]]); embers(11, 2, 24);
          await G.pipoca('O baú grande! Deve ser a Chave Grande!');
        },
      }],
      onEnter: async G => { if (G.flag('v_sub')) open(G, [[11, 2]]); },
      hint: 'O baú grande está no norte. A porta do chefe fica a oeste.',
    },
    'cratera:0,-2': {
      name: 'Ninho de Descanso', seed: 677,
      map: [
        '###########K############',
        '#T........,,,........T.#',
        '#.........,,,..........#',
        '#...~~....,,,.....~~...#',
        '#...~~....,,,.....~~...#',
        '#.........,,,...........',
        '#.....F...,,,,,,,,,,,,,,',
        '#.........,,,...........',
        '#...S..................#',
        '#................~~....#',
        '#..~~............~~....#',
        '#T.....................#',
        '########################',
      ],
      at: { '11,0': { big: true }, '4,8': { text: 'Lá dentro dorme o Dragão Fumacinha. Ele tosse fumaça.' } },
      onEnter: async G => {
        if (G.flag('ninho_v')) return;
        G.set('ninho_v');
        await G.pipoca('Uma fonte! Vamos descansar antes da porta grande.');
        await G.pipoca('Lembra: se ele encher o peito, Defenda ou jogue água!');
      },
      hint: 'Toque na fonte para curar e salvar. A porta grande é ao norte.',
    },
    'cratera:0,-3': {
      name: 'Coração do Vulcão', seed: 678,
      map: [
        '########################',
        '#~~~~~~####,####~~~~~~~#',
        '#~~~~~###..o..###~~~~~~#',
        '#~~~~.............~~~~~#',
        '#~~~...............~~~~#',
        '#~~.................~~~#',
        '#~~.................~~~#',
        '#~~~...............~~~~#',
        '#~~~~.............~~~~~#',
        '#~~~~~.....,,.....~~~~~#',
        '#~~~~~~....,,...~~~~~~~#',
        '#~~~~~~~...,,..~~~~~~~~#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 1, to: 'vulcao:4,0', tx: 10, ty: 3, dir: 'down' }],
      npcs: [
        fumaNpc,
        { id: 'chuvisca_v', ...chuv, x: 15, y: 3, if: P => P.flags.v_chuv && !P.flags.v_chuv_done },
      ],
      triggers: [{ x: 6, y: 9, w: 12, h: 1, if: P => !P.flags.pedra6, run: async G => { await lutaDragao(G); } }],
      onEnter: async G => { if (G.flag('pedra6')) open(G, [[11, 2]]); },
      hint: 'Água apaga fogo! Use Onda quando ele encher o peito.',
    },
  });

  async function lutaDragao(G) {
    if (!G.flag('fuma_visto')) {
      G.set('fuma_visto');
      G.shake(4); G.sfx('sneeze'); steam(11, 5, 30);
      await G.say(fuma.name, 'Cof, cof! Vão embora! Ninguém gosta da minha fumaça!', fuma);
      await G.pipoca('Essa voz... Primo Fumacinha? É você?!');
      await G.say(fuma.name, 'Primo? Eu não tenho primo! A névoa disse que não!', fuma);
      await G.pipoca('A névoa pegou meu primo! Vamos libertar ele, {name}!');
      await G.pipoca('Peito cheio de fumaça: Defenda ou use água!');
    } else await G.say(fuma.name, 'Cof! Voltou? Eu vou soprar mais forte!', fuma);
    const r = await G.battle([{ type: 'dragao_fumaca' }], { music: 'boss' });
    if (r === 'win') await winDragao(G);
  }

  async function winDragao(G) {
    G.world.busy = true;
    steam(11, 5, 30); await G.wait(0.4);
    await G.say(fuma.name, 'Cof cof... primo Pipoca? Que saudade! Desculpa a fumaceira.', fuma);
    await G.say(fuma.name, 'Pipoca? Priminho pequenininho? É você mesmo?', fuma);
    await G.pipoca('Sou eu! Você estava tão cinza e tão triste...');
    await G.say(fuma.name, 'A Chuvisca disse que todo mundo odeia fumaça.', fuma);
    await G.say(fuma.name, 'Que dragão que não cospe fogo não serve pra nada.', fuma);
    await G.pipoca('Mentira! Sua fumaça faz desenhos lindos no céu!');
    await G.pipoca('E eu também não cuspo fogo. Só espirro pipoca.');
    await G.say(fuma.name, 'Então vem cá. Vou te ensinar, como vovô me ensinou.', fuma);
    await G.say(fuma.name, 'Respira fundo... e pensa em quem você ama.', fuma);
    G.sfx('sneeze'); G.shake(2);
    Gfx.Particles.burst(G.world.player.px + 8, G.world.player.py, 14, { colors: ['#fff4c0', '#ffe080', '#ffffff'], speed: 1.6, g: 0.08, life: 35, size: 2 });
    await G.pipoca('Atchim! Ops... saiu pipoca de novo.');
    await G.say(fuma.name, 'Hahaha! Tenta de novo. Pensa {no seu amigo|na sua amiga}!', fuma);
    await G.pipoca('Penso em {name}... e na Vovó... e no sol...');
    G.sfx('fire'); G.flash('#ff9a2a'); G.shake(8);
    for (let i = 0; i < 4; i++) { embers(11 + (i % 2 ? 1 : -1), 7, 26); await G.wait(0.15); }
    await G.pipoca('FOGO! Eu cuspi FOGO! De verdade!');
    await G.say(fuma.name, 'Esse é meu priminho! Que orgulho, cof, de alegria!', fuma);
    await G.ability('fogo', 'Pipoca aprendeu a cuspir fogo!', 'Acenda tochas e derreta gelo com o botão A.');
    await G.say(fuma.name, 'A Chuvisca deixou essa pedra quente comigo. Tome.', fuma);
    G.set('pedra6'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'O vulcão voltou a ficar laranja e dourado.');
    await G.say(fuma.name, 'E isto aqui. Forjei com magma, para proteger vocês.', fuma);
    await G.give(Data.makeEquip('peitoral', 'ouro', { name: 'Peitoral de Magma', elem: 'fogo', ability: 'fogo', unique: true, rarity: 3 }));
    // gancho: a Chuvisca aparece
    G.set('v_chuv'); G.world.buildEntities(); open(G, [[11, 2]]);
    G.sfx('water'); steam(15, 3, 24); await G.wait(0.5);
    await G.say(chuv.name, 'Hunf! Um dragão que voltou a sorrir. Que chato!', chuv);
    await G.pipoca('Agora eu tenho fogo! Você não assusta a gente!');
    await G.say(chuv.name, 'Nos Picos Gelados, o Friozão vai apagar esse foguinho.', chuv);
    await G.say(chuv.name, 'Ninguém gosta de chuva. Nem de neve. Você vai ver!', chuv);
    G.sfx('back'); steam(15, 3, 30); G.set('v_chuv_done'); G.removeNpc('chuvisca_v');
    await G.say(fuma.name, 'Ela parece mais triste que brava, né?', fuma);
    await G.pipoca('A pedra abriu uma passagem lá atrás. É um atalho!');
    await G.pipoca('E o Portão do Leste tem tochas. Fogo nelas!');
    G.heal(); G.save();
    G.world.busy = false;
  }

  // Momento uau: o vulcão treme e o rio de lava muda de lugar.
  const RIO_FINAL = [];
  for (let x = 2; x <= 9; x++) { RIO_FINAL.push([x, 1, '~'], [x, 2, '~']); }
  for (let y = 3; y <= 11; y++) for (let x = 10; x <= 12; x++) RIO_FINAL.push([x, y, y >= 5 && y <= 7 ? ',' : ':']);
  async function rioDeLava(G) {
    G.world.busy = true;
    G.sfx('door'); await G.wait(0.3);
    G.shake(4); G.sfx('bump'); await G.wait(0.4);
    await G.pipoca('Opa... o chão está tremendo!');
    G.shake(8); G.sfx('fire'); G.flash('#ff9a2a');
    await G.wait(0.5);
    // a lava vira para o oeste e corre pelo novo canal
    for (let x = 9; x >= 2; x--) {
      G.world.map[1][x] = '~'; G.world.map[2][x] = '~'; sync(G); G.world.redrawTile(x, 1);
      embers(x, 2, 8); G.shake(5); if (x % 2) G.sfx('fire');
      await G.wait(0.16);
    }
    // o leito antigo esfria, de cima para baixo
    for (let y = 3; y <= 11; y++) {
      for (let x = 10; x <= 12; x++) G.world.map[y][x] = y >= 5 && y <= 7 ? ',' : ':';
      sync(G); G.world.redrawTile(10, y); steam(11, y, 10); G.sfx('push'); G.shake(3);
      await G.wait(0.18);
    }
    G.flash('#ffffff'); G.sfx('puzzle');
    await G.wait(0.4);
    await G.pipoca('Uau! O rio de lava mudou de lugar!');
    await G.pipoca('E o tremor... parecia uma tosse gigante. Cof!');
    G.world.busy = false;
  }
})();
