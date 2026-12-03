// Região 2: Floresta Sussurrante + Galhópolis + masmorra Toca das Raízes.
(function () {
  const gugu = { name: 'Professor Gugu', sprite: 'sapo_gugu' };
  const nozinho = { name: 'Nozinho', sprite: 'esquilo' };
  const toupa = { name: 'Tia Toupa', sprite: 'toupeira' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };
  const raposa = { name: 'Raposinha', sprite: 'raposa' };
  const lobinho = { name: 'Lobinho', sprite: 'lobo_folha' };
  const lia = { name: 'Lia', look: { skin: 1, hairColor: 2, cloth: 1, hair: 'trancas' } };
  const alfaSprite = () => (window.Creatures && Creatures.defs.lobo_alfa ? 'lobo_alfa' : 'lobo_folha');
  const livros = P => (P.keys.livro || 0);
  const leaves = (x, y, n = 18) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors: ['#4d8a48', '#86b85a', '#e6f27a', '#2e6040'], speed: 1.8, g: 0.06, life: 40, size: 2 });
  const sparkle = (x, y, n = 24) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors: ['#fff6c0', '#ffd84a', '#9aff8a', '#ffffff'], speed: 2, g: -0.02, life: 45, size: 2 });
  // abre tiles (usado em puzzles e atalhos; refeito no onEnter)
  const open = (G, list, ch = ',') => { for (const [x, y] of list) G.world.map[y][x] = ch; G.world.redrawTile(0, 0); };

  // Livros perdidos do Professor Gugu (missão secundária) e subchefe.
  if (Data.ITEMS) Object.assign(Data.ITEMS, {
    livro: { name: 'Livro do Gugu', kind: 'key', icon: 'album', desc: 'Um livro do Professor Gugu.' },
  });
  if (Data.ENEMIES) Object.assign(Data.ENEMIES, {
    lobo_alfa: { name: 'Lobo Alfa', elem: 'planta', lvl: 10, hp: 2.4, atk: 1.0, def: 1.0, agi: 12, ai: ['boss_lobo_alfa'], region: 2 },
  });

  // Lobo Alfa: uiva avisando o bote (Defender deixa tonto) e chama a matilha.
  if (window.Bosses) Bosses.boss_lobo_alfa = async (sc, e) => {
    const wait = s => new Promise(r => Tween.wait(s, r));
    if (e.charging) {
      e.charging = false;
      await sc.say('O Lobo Alfa deu o bote!');
      if (sc.hero.defending) {
        Tween.to(e, { lunge: 1 }, 0.2, 'inQuad'); await wait(0.22);
        Audio.sfx('block'); Engine.shake = 8; Tween.to(e, { lunge: 0 }, 0.3);
        sc.num(sc.heroPos().x, sc.heroPos().y - 60, 'BONK!', '#8ad8ff');
        e.stunned = 1;
        await sc.say('Ele bateu no escudo e ficou tonto!');
      } else await sc.enemyHit(e, 2.2, 'BOTE');
      return;
    }
    if (e.turns % 3 === 1) { e.charging = true; Audio.sfx('magic'); await sc.say('Lobo Alfa: "Auuuu!" Vai dar o bote! Defenda!'); return; }
    if (!Game.p.flags.lobinho_amigo && e.turns % 4 === 0 && sc.alive().length < 2) {
      await sc.say('O Lobo Alfa chamou a matilha!');
      const w = sc.makeEnemy('lobo_folha', Math.max(6, e.lvl - 2), sc.enemies.length); w.x = Engine.W + 40;
      sc.enemies.push(w); sc.layout(); sc.alive().forEach(o => Tween.to(o, { x: o.tx }, 0.4)); await wait(0.45);
      return;
    }
    await sc.enemyHit(e, 1);
  };

  registerRegion({
    id: 'floresta', num: 2, name: 'Floresta Sussurrante', biome: 'floresta', music: 'vale',
    objective: P => {
      if (P.flags.pedra2) return 'Corte os espinhos a leste do Portão das Raízes. Rumo ao Pântano!';
      if (P.flags.raizes_entrou) return 'Liberte o Cogumelão no fundo da Toca das Raízes.';
      if (P.flags.chuvisca_r2) return 'Siga a leste do rio até a Toca das Raízes.';
      return 'Passe por Galhópolis e siga a trilha para o leste.';
    },
  }, {
    // ---------------- Entrada ----------------
    'floresta:0,0': {
      name: 'Entrada da Floresta', seed: 61, exits: { s: 'vale:3,-1' },
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T.."""....T,,T....f...TT',
        'T.""""""...,,.....""..oT',
        'T..""""....,,....""""..T',
        'TT.........,,......"...T',
        'T##B##.....,,..........T',
        'T#...#.....,,....%%....T',
        'T#C..#.....,,..........T',
        'T#####.....,,.....f....T',
        'T....TT.f..,,......""..T',
        'T....TT....,,....."""".T',
        'T..........,,......""..T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      at: { '2,7': { loot: () => Data.makeEquip('escudo', 'ouro', { rarity: 3, elem: 'planta', name: 'Escudo da Raiz Antiga' }) } },
      enemies: [{ type: 'lobo_folha', x: 19, y: 9, lvl: 6 }, { type: 'corujinha', x: 4, y: 2, lvl: 6 }, { type: 'lobo_folha', x: 18, y: 3, lvl: 7 }, { type: 'esquilo_bolota', x: 21, y: 6, lvl: 6 }],
      npcs: [
        { id: 'raposa2', ...raposa, x: 15, y: 4, if: P => P.flags.raposa_amiga && !P.flags.raposa_r2, talk: async G => {
          await G.say(raposa.name, '{name}! Lembra de mim? A da maçã!', raposa);
          await G.say(raposa.name, 'Guardei uns cristais brilhantes para você.', raposa);
          await G.give('cristal', 3);
          await G.say(raposa.name, 'Segredo: no lago, pule o buraco entre as árvores.', raposa);
          G.set('raposa_r2'); G.kind(1);
          await G.walkNpc('raposa2', 'rrrruuu', 0.12); G.removeNpc('raposa2');
        } },
      ],
      triggers: [{ x: 10, y: 9, w: 4, h: 3, once: 'r2_intro', run: async G => {
        await G.pipoca('Uau, que árvores enormes! Elas estão cochichando?');
        await G.pipoca('Psiu, psiu... acho que falaram de mim!');
        await G.pipoca('Lá no alto tem uma vila. Vamos subir!');
      } }],
      hint: 'Aquela pedra azul é pesada. Um dia a gente empurra!',
    },

    // ---------------- Galhópolis (vila) ----------------
    'floresta:0,-1': {
      name: 'Galhópolis', music: 'vila', safe: true, seed: 63,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T.f.....TTTTT...f.....TT',
        'T.HHHH...TTT...HHHHH...T',
        'T.HHHH.........HHHHH...T',
        'T...D.....S.......D....T',
        'T...,,,,,,,,,,,,,,,,....',
        'T..........,,......,,,,,',
        'T.f..F.....,,...........',
        'T~~~.......,,.....f....T',
        'T~~~~..f...,,..........T',
        'T~~~~~.....,,....""..f.T',
        'T~~~~......,,...""""...T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      roofs: [120, 30],
      at: { '10,4': { text: 'Galhópolis, a vila dos galhos. Leste: rio e Toca.' } },
      warps: [{ x: 4, y: 4, to: 'casa_gugu:0,0', tx: 11, ty: 11, dir: 'up' }, { x: 18, y: 4, to: 'toca_nozinho:0,0', tx: 11, ty: 11, dir: 'up' }],
      deco: [{ type: 'stall', x: 15, y: 8 }, { type: 'barrel', x: 20, y: 4 }, { type: 'pot', x: 1, y: 4 }],
      hint: 'O Professor Gugu parece triste. Fale com ele!',
      npcs: [
        { id: 'gugu', ...gugu, x: 7, y: 6, get mark() { return Game.p.flags.quest_livros ? null : '!'; }, talk: async (G, n) => {
          const P = G.p; n.mark = null;
          if (P.flags.quest_livros_done) {
            if (P.flags.pedra2) await G.say(gugu.name, 'Interessantíssimo! As folhas voltaram a ficar verdinhas!', gugu);
            else await G.say(gugu.name, 'Croac! Estou relendo tudo. Interessantíssimo!', gugu);
            return;
          }
          if (!P.flags.quest_livros) {
            await G.say(gugu.name, 'Croac! Interessantíssimo... digo, que desastre!', gugu);
            await G.say(gugu.name, 'O vento da Chuvisca levou meus 3 livros!', gugu);
            const c = await G.choice('Procurar os livros do Gugu?', [{ label: 'Eu procuro!', icon: 'album', hue: 130 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_livros'); G.kind(1); await G.say(gugu.name, 'Eles caíram pela floresta. Livros brilham, viu?', gugu); }
            else await G.say(gugu.name, 'Tudo bem. Vou ler... o meu pé. Croac.', gugu);
            return;
          }
          const k = livros(P);
          if (k < 3) { await G.say(gugu.name, `Você tem ${k} de 3 livros. Interessantíssimo!`, gugu); return; }
          await G.say(gugu.name, 'Meus três livros! Que alegria interessantíssima!', gugu);
          await G.say(gugu.name, 'Tome meu chapéu de pensar. Deixa a cabeça esperta!', gugu);
          delete P.keys.livro; G.set('quest_livros_done'); G.kind(1);
          await G.give(Data.makeEquip('elmo', 'prata', { rarity: 3, perk: 'xp', name: 'Chapéu do Professor Gugu' }));
        } },
        { id: 'toupa', ...toupa, x: 15, y: 9, fixed: true, talk: async G => {
          await G.say(toupa.name, 'Cavei a loja sozinha! Quer comprar algo?', toupa);
          await G.shop(['maca', 'pao', 'antidoto', 'pocao', 'pena']);
        } },
        { id: 'lia', ...lia, x: 21, y: 8, talk: async G => {
          if (G.flag('pedra2')) { await G.say(lia.name, 'O céu ficou mais colorido! Foi você?', lia); return; }
          await G.say(lia.name, 'Depois do rio tem uma toca cheia de raízes.', lia);
          await G.say(lia.name, 'Dizem que um cogumelo gigante ronca lá dentro!', lia);
        } },
      ],
    },
    'casa_gugu:0,0': {
      name: 'Biblioteca do Gugu', biome: 'casa', music: 'vila', safe: true,
      map: [
        '########################',
        '########################',
        '######............######',
        '######....S.......######',
        '######....,,,,....######',
        '######....,,,,....######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######.C..........######',
        '######.....,......######',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'floresta:0,-1', tx: 4, ty: 5, dir: 'down' }],
      deco: [
        { type: 'shelf', x: 7, y: 2 }, { type: 'shelf', x: 8, y: 2 }, { type: 'shelf', x: 15, y: 2 }, { type: 'shelf', x: 16, y: 2 },
        { type: 'table', x: 12, y: 8 }, { type: 'rug', x: 11, y: 5, solid: false }, { type: 'pot', x: 16, y: 10 },
      ],
      at: { '7,10': { loot: () => Data.makeEquip('braceletes', 'prata', { rarity: 2, elem: 'agua' }) }, '10,3': { text: 'Estante vazia. Falta um livro aqui... e aqui... e aqui.' } },
    },
    'toca_nozinho:0,0': {
      name: 'Toca do Nozinho', biome: 'casa', music: 'vila', safe: true,
      map: [
        '########################',
        '########################',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######............######',
        '######.....,......######',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'floresta:0,-1', tx: 18, ty: 5, dir: 'down' }],
      deco: [
        { type: 'barrel', x: 7, y: 2 }, { type: 'barrel', x: 8, y: 2 }, { type: 'pot', x: 9, y: 2 }, { type: 'barrel', x: 7, y: 3 }, { type: 'pot', x: 8, y: 3 },
        { type: 'pot', x: 16, y: 2 }, { type: 'barrel', x: 15, y: 2 }, { type: 'pot', x: 16, y: 3 }, { type: 'barrel', x: 16, y: 6 }, { type: 'pot', x: 7, y: 9 }, { type: 'bed', x: 15, y: 8 },
      ],
      npcs: [
        { id: 'nozinho', ...nozinho, x: 11, y: 5, get mark() { return Game.p.flags.nozinho_troca ? null : '?'; }, talk: async (G, n) => {
          const P = G.p; n.mark = null;
          if (P.flags.nozinho_troca) {
            if (P.flags.pedra2) await G.say(nozinho.name, 'As cores voltaram! Minhas coisas ficaram mais bonitas!', nozinho);
            else await G.say(nozinho.name, 'Não toca em nada! Tá tudo organizado... mais ou menos.', nozinho);
            return;
          }
          await G.say(nozinho.name, 'Oi! Eu guardo tudo. Tudo, tudinho, tudão!', nozinho);
          await G.say(nozinho.name, 'Você tem alguma coisa redonda? Eu amo redondo!', nozinho);
          const tem = (P.bag.maca || 0) > 0;
          const c = await G.choice('Trocar com o Nozinho?', [{ label: tem ? 'Dar uma maçã' : 'Dar uma maçã (não tenho)', icon: 'maca', hue: 130 }, { label: 'Não, obrigad{o|a}', icon: 'fugir', hue: 215 }]);
          if (c !== 0) { await G.say(nozinho.name, 'Tá bom. Mas eu vou ficar olhando sua mochila.', nozinho); return; }
          if (!tem) { await G.say(nozinho.name, 'Sem maçã? Volte com uma! A Tia Toupa vende.', nozinho); return; }
          P.bag.maca--; if (P.bag.maca <= 0) delete P.bag.maca;
          await G.say(nozinho.name, 'Redondinha! Vou guardar para sempre... nham. Ops.', nozinho);
          await G.say(nozinho.name, 'Em troca, uma meia sem par! Brincadeira, toma!', nozinho);
          G.set('nozinho_troca');
          await G.give('cristal', 2);
          await G.give('pocao');
        } },
      ],
    },

    // ---------------- Bosque dos Vagalumes ----------------
    'floresta:1,-1': {
      name: 'Bosque dos Vagalumes', seed: 71,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T...""....T,,T..hhhhh..T',
        'T..""""...T,,...h.C.h..T',
        'T..."".....,,...hhhhh..T',
        'TT.........,,..........T',
        '.....f.....,,.....f.....',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '......TT...........""...',
        'T.....TT..$.f....."""".T',
        'T..""".........%.."""..T',
        'T.""""".......%%.......T',
        'T..""".........f.......T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '18,2': { loot: () => Data.makeEquip('botas', 'prata', { rarity: 2, name: 'Botas de Musgo' }) }, '10,8': { item: 'livro' } },
      enemies: [{ type: 'corujinha', x: 4, y: 2, lvl: 7 }, { type: 'planta_mordida', x: 13, y: 8, lvl: 8 }, { type: 'lobo_folha', x: 20, y: 9, lvl: 7 }],
      npcs: [
        { id: 'lobinho', ...lobinho, x: 3, y: 8, if: P => !P.flags.lobinho_feito, talk: async G => {
          await G.say(lobinho.name, 'Auuu... tem um espinho na minha patinha. Dói!', lobinho);
          await G.pipoca('É um lobinho de névoa... mas ele é tão pequeno!');
          const c = await G.choice('O que você faz?', [{ label: 'Tirar o espinho', icon: 'coracao', hue: 130 }, { label: 'Seguir viagem', icon: 'fugir', hue: 215 }]);
          G.set('lobinho_feito');
          if (c === 0) {
            G.sfx('heal'); G.kind(2); G.set('lobinho_amigo');
            Gfx.Particles.burst(3 * 16 + 8, 8 * 16 + 4, 16, { colors: ['#ff8ac8', '#ffffff', '#9aff8a'], speed: 1.4, g: -0.02, life: 35 });
            await G.say(lobinho.name, 'Saiu! Obrigado! A névoa até sumiu de mim!', lobinho);
            await G.say(lobinho.name, 'Vou contar pro meu papai que você é legal!', lobinho);
          } else {
            await G.say(lobinho.name, 'Tudo bem... eu espero aqui. Auuu.', lobinho);
          }
          await G.walkNpc('lobinho', 'rrrrrrrrrrrrrrrrrrr', 0.1); G.removeNpc('lobinho');
        } },
      ],
      hint: 'Aquele baú está cercado. Com as botas, a gente pula!',
    },

    // ---------------- Clareira das Pedras (puzzle) ----------------
    'floresta:1,-2': {
      name: 'Clareira das Pedras', seed: 73,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T.......TTT.......#C.$#T',
        'T..f..............#...#T',
        'T.................##o##T',
        'T..TT..........S.......T',
        'T......b..........b....T',
        'T......................T',
        'T....._........_.......T',
        'T..f...................T',
        'T.....""""......""""...T',
        'T....""""""....""""""..T',
        'T..........,,..........T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      at: {
        '6,7': { blockOnly: true }, '15,7': { blockOnly: true },
        '15,4': { text: 'Pedras nas placas abrem a toca. Errou? Segure B.' },
        '19,1': { loot: 'pena' }, '21,1': { item: 'livro' },
      },
      enemies: [{ type: 'corujinha', x: 7, y: 9, lvl: 8 }, { type: 'sapo_bolha', x: 18, y: 9, lvl: 8 }, { type: 'esquilo_bolota', x: 9, y: 4, lvl: 8 }],
      puzzle: (G, w) => { const p = w.ents.filter(e => e.kind === 'plate'); return p.length > 0 && p.every(e => e.pressed); },
      onEnter: async G => { if (G.flag('solved:floresta:1,-2')) open(G, [[20, 3]]); },
      onSolve: async G => {
        G.shake(4); open(G, [[20, 3]]); sparkle(20, 3);
        await G.pipoca('A pedra rolou! Tem um baú lá em cima!');
      },
      hint: 'Empurre as pedrinhas até as placas amarelas!',
    },

    // ---------------- Rio dos Sussurros (Chuvisca + momento uau) ----------------
    'floresta:2,-1': {
      name: 'Rio dos Sussurros', seed: 81,
      map: [
        'TTTTTTTTTTTTTT~~~TTTTTTT',
        'T....""".....T~~~T.....T',
        'T...""""......~~~...C..T',
        'T....""......f~~~..f...T',
        'TT............~~~.....TT',
        '.............T~~~.......',
        ',,,,,,,,,,,,,,~~~,,,,,,,',
        '...........,,.~~~.......',
        'T..""".....,,.~~~..""..T',
        'T.""""".f..,,.~~~.""""%T',
        'T..""".....,,.~~~..""..T',
        'T..........,,.~~~......T',
        'TTTTTTTTTTT,,T~~~TTTTTTT',
      ],
      at: { '20,2': { loot: 'equip+' } },
      enemies: [{ type: 'lobo_folha', x: 5, y: 2, lvl: 8 }, { type: 'sapo_bolha', x: 4, y: 9, lvl: 8 }, { type: 'corujinha', x: 19, y: 9, lvl: 9 }, { type: 'toco_vivo', x: 7, y: 5, lvl: 8 }],
      onEnter: async G => { if (G.flag('chuvisca_r2')) open(G, [[13, 5]], '.'), open(G, [[14, 6], [15, 6], [16, 6]], '='); },
      triggers: [{ x: 8, y: 5, w: 3, h: 3, once: 'chuvisca_r2', run: async G => {
        await G.pipoca('Um rio! E não tem ponte... e agora?');
        G.sfx('magic'); G.flash('#d8d0f0'); G.shake(3);
        G.world.ents.push({ kind: 'npc', id: 'chuvisca', name: chuv.name, sprite: 'chuvisca', x: 19, y: 4, px: 19 * 16, py: 4 * 16, dir: 'down', solid: true, anim: 0 });
        Gfx.Particles.burst(19 * 16 + 8, 4 * 16, 30, { colors: ['#b0a0d8', '#ffffff', '#8ac8f0'], speed: 2, life: 40, size: 2 });
        await G.wait(0.5);
        await G.say(chuv.name, 'Hihihi! Olha só, {o pequeno herói|a pequena heroína}!', chuv);
        await G.say(chuv.name, 'Ninguém gosta de chuva. Então ninguém terá sol!', chuv);
        await G.pipoca('Ei! Devolve as Pedras do Sol agora!');
        await G.say(chuv.name, 'Nunquinha! Sem ponte, sem passagem. Tchauzinho!', chuv);
        Gfx.Particles.burst(19 * 16 + 8, 4 * 16 + 16, 6, { colors: ['#8ac8f0', '#ffffff'], speed: 0.6, g: 0.15, life: 40 });
        await G.walkNpc('chuvisca', 'uuu', 0.15); G.removeNpc('chuvisca');
        await G.pipoca('Ué... caiu uma lágrima dela. E nasceu uma florzinha ali.');
        // raio derruba a árvore, que vira ponte
        await G.wait(0.3);
        G.sfx('crit'); G.flash('#ffffff'); G.shake(10);
        await G.wait(0.4);
        G.sfx('hit'); leaves(13, 5, 30); G.setTile(13, 5, '.');
        for (const x of [14, 15, 16]) { await G.wait(0.18); G.sfx('bump'); G.shake(6); leaves(x, 6, 12); G.setTile(x, 6, '='); }
        await G.wait(0.3);
        await G.pipoca('O raio derrubou a árvore! Virou uma ponte!');
        await G.pipoca('A Chuvisca ajudou sem querer! Hihi, que trapalhona.');
      } }],
      hint: 'A ponte nova leva para o leste. Lá fica a Toca!',
    },

    // ---------------- Lago Escondido ----------------
    'floresta:2,0': {
      name: 'Lago Escondido', seed: 83,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T#C#.......,,.....T...$T',
        'T#.#.......,,.....T....T',
        'T#I#..f....,,.....T....T',
        'T..........,,.....TTgTTT',
        'T..........,,..........T',
        'T...~~~~~..,,..........T',
        'T..~~~~~~~.,,..""".....T',
        'T..~~~~~~~.,,.."""".f..T',
        'T.$.~~~~~..,,....."".$.T',
        'T.........f,,..........T',
        'T..f...........""".....T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '2,1': { loot: () => Data.makeEquip('arma', 'ouro', { type: 'martelo', rarity: 3, elem: 'fogo', name: 'Martelo Brasinha' }) }, '22,1': { item: 'coracao' }, '2,9': { item: 'livro' }, '21,9': { item: 'cristal' } },
      enemies: [{ type: 'sapo_bolha', x: 13, y: 8, lvl: 9 }, { type: 'planta_mordida', x: 17, y: 8, lvl: 9 }, { type: 'lobo_folha', x: 8, y: 10, lvl: 9 }, { type: 'toco_vivo', x: 8, y: 3, lvl: 9 }],
      hint: 'Aquele buraco entre as árvores... dá para pular!',
    },

    // ---------------- Portão das Raízes (entrada da masmorra e saída leste) ----------------
    'floresta:3,-1': {
      name: 'Portão das Raízes', seed: 91,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T#########.....TT....TTT',
        'T####,####..f.......""TT',
        'T####,####..........""TT',
        'T...R,R....S......######',
        '.....,..............x...',
        ',,,,,,,,,,,,,,,,,,,,x,,,',
        '....................x...',
        'T...""".........$.######',
        'T..""""".......f.......T',
        'T...""".....%.......%..T',
        'T......f...............T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      exits: { e: 'pantano:0,0' },
      at: { '11,4': { text: 'Norte: Toca das Raízes. Leste: Pântano das Lanternas.' }, '16,8': { item: 'cristal' }, '4,4': { lit: true }, '6,4': { lit: true } },
      warps: [{ x: 5, y: 2, to: 'raizes:0,0', tx: 11, ty: 11, dir: 'up' }],
      enemies: [{ type: 'planta_mordida', x: 14, y: 9, lvl: 10 }, { type: 'lobo_folha', x: 14, y: 2, lvl: 10 }, { type: 'corujinha', x: 5, y: 9, lvl: 10 }, { type: 'toco_vivo', x: 7, y: 6, lvl: 10 }],
      npcs: [
        { id: 'guarda', name: 'Guarda Tatu', sprite: 'ferreiro_tatu', x: 22, y: 6, if: P => !window.SCREENS['pantano:0,0'], talk: async G => {
          await G.say('Guarda Tatu', 'Em breve: Pântano das Lanternas!', { sprite: 'ferreiro_tatu' });
          await G.say('Guarda Tatu', 'Estão acendendo as lanternas. Volte daqui a pouco!', { sprite: 'ferreiro_tatu' });
        } },
      ],
      onEnter: async G => {
        if (!G.flag('pedra2') || G.flag('gancho_r2')) return;
        G.set('gancho_r2');
        await G.wait(0.4);
        G.sfx('magic'); G.flash('#d8d0f0');
        await G.say(chuv.name, 'Hmpf! Achou outra pedrinha, é?', chuv);
        await G.say(chuv.name, 'No Pântano é tão escuro que você vai se perder!', chuv);
        await G.pipoca('Escuro? Eu tenho medo de escuro... Atchim!');
        await G.pipoca('Mas com você eu vou! Corte os espinhos a leste!');
      },
      hint: 'A Toca fica entre as tochas. Espinhos pedem espada forte!',
    },
  });
  // ---------------- Toca das Raízes (masmorra) ----------------
  registerRegion({ id: 'floresta', num: 2, name: 'Floresta Sussurrante', biome: 'masmorra_floresta', music: 'caverna' }, {
    'raizes:0,0': {
      name: 'Toca das Raízes', seed: 101,
      map: [
        '###########,,###########',
        '#~~........,,........~~#',
        '#~.........,,.........~#',
        '#...o......,,......o...#',
        '#..........,,..........#',
        '#..........,,...........',
        '#..........,,,,,,,,,,,,,',
        '#..........,,...........',
        '#...S......,,..........#',
        '#..%.......,,.......%..#',
        '#..........,,..........#',
        '#..........,,..........#',
        '###########,############',
      ],
      at: { '4,8': { text: 'Toca das Raízes. Leste: pedras. Norte: o Lobo Alfa.' } },
      warps: [{ x: 11, y: 12, to: 'floresta:3,-1', tx: 5, ty: 4, dir: 'down' }],
      enemies: [{ type: 'lobo_folha', x: 5, y: 10, lvl: 10 }, { type: 'planta_mordida', x: 18, y: 3, lvl: 10 }, { type: 'sapo_bolha', x: 17, y: 10, lvl: 10 }, { type: 'toco_vivo', x: 2, y: 5, lvl: 10 }],
      onEnter: async G => {
        if (G.flag('raizes_entrou')) return;
        G.set('raizes_entrou');
        await G.pipoca('Que escurinho... e tem raiz pra todo lado!');
        await G.pipoca('Precisamos de uma chave. Vamos procurar!');
      },
      hint: 'A sala do leste tem pedras e placas. Lá deve ter uma chave!',
    },
    'raizes:1,0': {
      name: 'Sala das Três Pedras', seed: 103,
      map: [
        '########################',
        '#......................#',
        '#..........b......######',
        '#...............b.#....#',
        '#.....##..........#....#',
        '......##..._......#....#',
        '..........._......o..C.#',
        '.....b....._......#....#',
        '#.................#....#',
        '#.....##..........#....#',
        '#.....##..........######',
        '#.......S..............#',
        '########################',
      ],
      at: {
        '11,5': { blockOnly: true }, '11,6': { blockOnly: true }, '11,7': { blockOnly: true },
        '8,11': { text: 'Três pedras, três placas. Errou? Segure B.' },
        '21,6': { loot: 'chave' },
      },
      enemies: [{ type: 'corujinha', x: 3, y: 9, lvl: 10 }, { type: 'lobo_folha', x: 14, y: 10, lvl: 10 }, { type: 'esquilo_bolota', x: 13, y: 3, lvl: 10 }],
      puzzle: (G, w) => { const p = w.ents.filter(e => e.kind === 'plate'); return p.length > 0 && p.every(e => e.pressed); },
      onEnter: async G => { if (G.flag('solved:raizes:1,0')) open(G, [[18, 6]]); },
      onSolve: async G => { G.shake(5); open(G, [[18, 6]]); sparkle(18, 6); await G.pipoca('A pedra rolou! Tem um baú ali dentro!'); },
      hint: 'Empurre as três pedras até a fileira de placas.',
    },
    'raizes:0,-1': {
      name: 'Covil do Lobo Alfa', seed: 105,
      map: [
        '###########K############',
        '#.....%..........%.....#',
        '#......................#',
        '#...o..............o...#',
        '#......................#',
        '.......................#',
        '.......................#',
        '.......................#',
        '#......................#',
        '#...%..............%...#',
        '#......................#',
        '#..........,,..........#',
        '###########,,###########',
      ],
      npcs: [{ id: 'alfa', name: 'Lobo Alfa', get sprite() { return alfaSprite(); }, x: 11, y: 4, if: P => !P.flags.alfa_livre }],
      triggers: [{ x: 1, y: 8, w: 22, h: 1, if: P => !P.flags.alfa_livre, run: async G => {
        const first = !G.flag('alfa_visto'); G.set('alfa_visto');
        if (first) {
          await G.say('Lobo Alfa', 'Grrr! Quem entrou no meu covil?', { sprite: alfaSprite() });
          await G.pipoca('Ele é enorme! E cheio de névoa!');
        } else await G.say('Lobo Alfa', 'Voltou? Grrr! Auuuu!', { sprite: alfaSprite() });
        const list = [{ type: 'lobo_alfa', lvl: 10 }];
        if (G.flag('lobinho_amigo')) {
          G.world.ents.push({ kind: 'npc', id: 'lobinho2', ...lobinho, x: 11, y: 7, px: 11 * 16, py: 7 * 16, dir: 'up', solid: true, anim: 0 });
          await G.say(lobinho.name, 'Papai! Foi {ele|ela} que tirou meu espinho!', lobinho);
          await G.say('Lobo Alfa', 'Grr... A névoa não me deixa parar! Lute sozinh{o|a}!', { sprite: alfaSprite() });
          await G.pipoca('Pelo menos a matilha não vai ajudar ele!');
          G.removeNpc('lobinho2');
        } else {
          await G.say('Lobo Alfa', 'Matilha! Auuuu!', { sprite: alfaSprite() });
          list.push({ type: 'lobo_folha', lvl: 8 });
        }
        await G.pipoca('Quando ele uivar, Defenda!');
        const r = await G.battle(list, { music: 'boss' });
        if (r === 'win') await winAlfa(G);
        else if (r === 'flee') { G.world.player.inv = 120; await G.walkHero('d'); }
      } }],
      hint: 'Quando o Lobo Alfa uivar, use Defender!',
    },
    'raizes:-1,-1': {
      name: 'Sala das Alavancas', seed: 107,
      map: [
        '########################',
        '#.........#.C..#.......#',
        '#.........#....#.......#',
        '#.........##o###.......#',
        '#......................#',
        '#........f.......f......',
        '#....L...L...L...L......',
        '#........f.......f......',
        '#......................#',
        '#...S..................#',
        '#..%................%..#',
        '#......................#',
        '########################',
      ],
      at: { '12,1': { big: true, loot: 'chave_grande' }, '4,9': { text: 'Ligue só as alavancas que têm flores.' } },
      enemies: [{ type: 'planta_mordida', x: 4, y: 11, lvl: 11 }, { type: 'sapo_bolha', x: 18, y: 11, lvl: 10 }, { type: 'esquilo_bolota', x: 17, y: 4, lvl: 10 }],
      puzzle: (G, w) => {
        const want = { 5: false, 9: true, 13: false, 17: true };
        const L = w.ents.filter(e => e.kind === 'lever');
        return L.length === 4 && L.every(e => !!e.on === want[e.x]);
      },
      onEnter: async G => { if (G.flag('solved:raizes:-1,-1')) open(G, [[12, 3]]); },
      onSolve: async G => { G.shake(5); open(G, [[12, 3]]); sparkle(12, 3); await G.pipoca('Um baú enorme! Deve ser a Chave Grande!'); },
      hint: 'Só as alavancas com flores do lado ficam ligadas!',
    },
    'raizes:0,-2': {
      name: 'Ninho de Descanso', seed: 109,
      map: [
        '###########K############',
        '######.....,......######',
        '######..%..,...%..######',
        '######.....,......######',
        '######.F...,...S..######',
        '##...#..R..,......######',
        '##.C.o.....,......######',
        '##...#..%..,...%..######',
        '######.....,......######',
        '######..R..,......######',
        '######.....,......######',
        '######.....,......######',
        '###########,############',
      ],
      at: { '3,6': { loot: () => Data.makeEquip('escudo', 'prata', { rarity: 3, elem: 'fogo', name: 'Escudo Brasinha' }) }, '11,0': { big: true }, '15,4': { text: 'Ninho de Descanso. Beba da fonte antes do Cogumelão!' } },
      triggers: [{ x: 6, y: 9, w: 12, h: 2, once: 'ninho_r2', run: async G => {
        await G.pipoca('Atchim! Ops, pipoca... estou nervoso!');
        await G.pipoca('Tem algo ENORME roncando atrás daquela porta.');
      } }],
      puzzle: (G, w) => { const t = w.ents.filter(e => e.kind === 'torch'); return t.length > 0 && t.every(e => e.lit); },
      onEnter: async G => { if (G.flag('solved:raizes:0,-2')) open(G, [[5, 6]]); },
      onSolve: async G => { G.shake(4); open(G, [[5, 6]]); sparkle(5, 6); await G.pipoca('Fogo nas tochas! A pedra do cantinho rolou!'); },
      hint: 'A fonte cura e salva. A porta vermelha precisa da Chave Grande.',
    },
    'raizes:0,-3': {
      name: 'Salão do Cogumelão', seed: 111,
      map: [
        '########################',
        '####.......o........####',
        '###..................###',
        '##..f..............f..##',
        '##....................##',
        '#......................#',
        '#..%................%..#',
        '#......................#',
        '##....................##',
        '##.........,..........##',
        '###........,.........###',
        '####.......,........####',
        '###########,############',
      ],
      warps: [{ x: 11, y: 1, to: 'floresta:3,-1', tx: 5, ty: 4, dir: 'down' }],
      npcs: [{ id: 'cogumelao_npc', name: 'Cogumelão', sprite: 'cogumelao', x: 11, y: 4, if: P => !P.flags.pedra2 }],
      onEnter: async G => { if (G.flag('pedra2')) open(G, [[11, 1]]); },
      triggers: [{ x: 2, y: 8, w: 20, h: 1, if: P => !P.flags.pedra2, run: async G => {
        if (!G.flag('cogumelao_visto')) {
          G.set('cogumelao_visto');
          await G.say('Cogumelão', 'Zzzz... Hã? Quem me acordou?! RONC!', { sprite: 'cogumelao' });
          await G.say('Cogumelão', 'Cogumelos unidos! Ninguém pisa no nosso musgo!', { sprite: 'cogumelao' });
          await G.pipoca('Cuidado! Dizem que ele se divide em três!');
          await G.pipoca('O verdadeiro tem o chapéu brilhante!');
        } else await G.say('Cogumelão', 'De novo? Então toma esporo!', { sprite: 'cogumelao' });
        const r = await G.battle([{ type: 'cogumelao' }], { music: 'boss' });
        if (r === 'win') await winCogumelao(G);
      } }],
      hint: 'Mire no cogumelo de chapéu brilhante!',
    },
  });

  async function winAlfa(G) {
    G.set('alfa_livre'); G.removeNpc('alfa');
    sparkle(11, 4);
    await G.say('Lobo Alfa', 'Auuu... minha cabeça clareou. Obrigado, filhote de gente.', { sprite: alfaSprite() });
    if (G.flag('lobinho_amigo')) {
      await G.say('Lobo Alfa', 'Você ajudou meu filhote. Leve meu colete da sorte.', { sprite: alfaSprite() });
      await G.give(Data.makeEquip('peitoral', 'prata', { rarity: 3, perk: 'regen', name: 'Colete do Lobo Alfa' }));
    } else {
      await G.say('Lobo Alfa', 'Obrigado por me libertar. Tome, é seu.', { sprite: alfaSprite() });
      await G.give(Data.makeEquip('peitoral', 'prata', { rarity: 2, name: 'Colete de Folhas' }));
    }
    await G.say('Lobo Alfa', 'O baú grande fica na sala das alavancas, a oeste.', { sprite: alfaSprite() });
    G.save();
  }

  async function winCogumelao(G) {
    G.removeNpc('cogumelao_npc');
    sparkle(11, 4, 40);
    await G.say('Cogumelão', 'Bocejo... Dormi mal com essa névoa na cabeça.', { sprite: 'cogumelao' });
    await G.say('Cogumelão', 'A Chuvisca deixou essa pedra quente aqui. Toma!', { sprite: 'cogumelao' });
    G.set('pedra2'); G.sfx('levelup'); G.flash('#fff6c0'); G.shake(4);
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'Mais um pedacinho do sol voltou a brilhar.');
    await G.say('Cogumelão', 'E essa espada brilhante. Corta qualquer espinho!', { sprite: 'cogumelao' });
    await G.give(Data.makeEquip('arma', 'prata', { type: 'espada', name: 'Espada de Folha-Prata', ability: 'cortar', unique: true, rarity: 3, elem: 'planta' }));
    await G.ability('cortar', 'Agora você corta espinhos!', 'Ataque os espinhos roxos com o botão A.');
    await G.pipoca('Que espada linda! E olha, as cores voltaram um pouquinho!');
    await G.pipoca('Lembra dos espinhos no Prado das Flores, lá no Vale?');
    await G.pipoca('Agora dá para voltar e cortar! Tem um baú lá.');
    G.sfx('puzzle'); G.shake(5); open(G, [[11, 1]]); leaves(11, 1, 30);
    await G.pipoca('As raízes abriram um atalho para fora. Vamos!');
    G.heal(); G.save();
  }
})();
