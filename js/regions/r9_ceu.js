// Região 9: Castelo das Nuvens (céu) + Jardim da Nuvenzinha + masmorra Castelo + batalha final e créditos.
(function () {
  const nuv = { name: 'Nuvenzinha', sprite: 'nuvenzinha' };
  const princesa = { name: 'Princesa Nuvem', sprite: 'princesa_nuvem' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };
  const gota = { name: 'Gotinha', sprite: 'gotinha_brava' };
  const vovo = { name: 'Vovó Ventania', sprite: 'vovo' };
  const esp = { name: 'Espelho Falante', sprite: 'espelho' };
  const algodao = { name: 'Seu Algodão', look: { skin: 0, hairColor: 5, cloth: 6, hair: 'curtinho' } };
  const viajante = { name: 'Viajante', look: { skin: 2, hairColor: 1, cloth: 5, hair: 'coque' } };
  const ARCO = ['#ff6a6a', '#ffb04a', '#ffe04a', '#9aff8a', '#8ae8ff', '#c8a0ff', '#ff9ac8'];
  const FITAS_TOTAL = 3;
  const sparkle = (x, y, n = 24, colors = ['#ffffff', '#fff6a0', '#ff9ac8', '#9ae8ff']) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors, speed: 1.8, g: -0.02, life: 45, size: 2 });
  // tiles animados leem scr.map: troca a tela atual por uma cópia com o mapa novo
  const sync = G => { G.world.scr = Object.assign(Object.create(Object.getPrototypeOf(G.world.scr)), G.world.scr, { map: G.world.map.map(r => r.join('')) }); };
  const open = (G, list, ch = ',') => { for (const [x, y] of list) G.world.map[y][x] = ch; sync(G); G.world.redrawTile(0, 0); };
  const litAll = w => { const t = w.ents.filter(e => e.kind === 'torch'); return t.length > 0 && t.every(e => e.lit); };
  const crystalsLit = w => { const c = w.ents.filter(e => e.kind === 'crystal'); return c.length > 0 && c.every(e => e.lit); };
  const platesOn = w => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed);
  const setLit = w => w.ents.forEach(e => { if (e.kind === 'torch') e.lit = true; });
  const fitas = P => (P.keys && P.keys.fita) || 0;
  // o motor não recalcula o raio quando o gelo derrete: confere a cada quadro
  const beamOnMelt = (G, w) => { const n = w.ents.filter(e => e.kind === 'ice').length; if (w.ents._iceN !== undefined && n !== w.ents._iceN) w.computeBeam(); w.ents._iceN = n; };

  // ---------- Bioma do castelo (mármore de nuvem com paredes lilás) ----------
  if (window.Tiles && Tiles.BIOMES && !Tiles.BIOMES.castelo_nuvem) {
    Tiles.BIOMES.castelo_nuvem = Object.assign({}, Tiles.BIOMES.ceu, {
      g: ['#c4b0e0', '#dccef2', '#efe6fb', '#ffffff'],
      cliff: ['#5e4290', '#7e60b4', '#b49ce0', '#33225a'],
      acc: ['#ff9ac8', '#ffe04a', '#9ae8ff', '#ffffff'],
    });
  }

  // ---------- Itens, inimigos e chefe ----------
  if (Data.ITEMS) Object.assign(Data.ITEMS, {
    fita: { name: 'Fitinha de Arco-Íris', kind: 'key', icon: 'estrela', desc: 'Uma fita da Nuvenzinha.' },
  });
  if (Data.ENEMIES) Object.assign(Data.ENEMIES, {
    nuvem_raio: { name: 'Nuvem-Raio', elem: 'nevoa', lvl: 43, hp: 1.0, atk: 1.05, def: 0.9, agi: 10, ai: ['charge'], region: 9 },
    gotinha_brava: { name: 'Gotinha Brava', elem: 'agua', lvl: 43, hp: 0.9, atk: 1.0, def: 0.9, agi: 12, ai: ['double'], region: 9 },
    granizo: { name: 'Granizo', elem: 'agua', lvl: 44, hp: 1.1, atk: 1.0, def: 1.3, agi: 5, ai: ['shell'], region: 9 },
    nimbo_guarda: { name: 'Nimbo Guarda', elem: 'nevoa', lvl: 45, hp: 1.2, atk: 1.0, def: 1.15, agi: 6, ai: ['charge'], region: 9 },
    chuvisca: { name: 'Rainha Chuvisca', elem: 'nevoa', lvl: 50, hp: 3.4, atk: 1.05, def: 1.1, agi: 9, ai: ['boss_chuvisca'], boss: true, region: 9 },
  });

  // ---------- Fitinha (missão da Nuvenzinha) ----------
  const fitaAt = (x, y) => ({ [x + ',' + y]: { item: 'fita' } });

  registerRegion({
    id: 'ceu', num: 9, name: 'Castelo das Nuvens', biome: 'ceu', music: 'ceu',
    objective: P => {
      if (P.flags.zerou) return 'Luzaria brilha! Procure segredos pelo mundo.';
      if (P.flags.final_feliz) return 'Vá para a Festa do Arco-Íris no Ninho do Sol.';
      if ((P.keys.chave_grande || 0) > 0 || P.flags['door:castelo:0,-3:11,1']) return 'Suba até a Sala do Trono. A Rainha espera.';
      if (P.flags['solved:ceu:3,0']) return 'Ache duas chaves e a Chave Grande no castelo.';
      if (P.flags['solved:ceu:2,0']) return 'Acenda as 4 tochas do Portão do Castelo.';
      return 'Passe pelo Jardim e abra a Escadaria do Vento.';
    },
  }, {
    // ---------------- Entrada ----------------
    'ceu:0,0': {
      name: 'Ponte das Nuvens', seed: 901,
      // volta para o oeste: a tela das Grutas que aponta para cá
      exits: { get w() { const S = window.SCREENS; if (!S) return undefined; for (const k in S) if (S[k].exits && S[k].exits.e === 'ceu:0,0') return k; return undefined; } },
      map: [
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~T...~~~~~~~~~~~~T..~~~',
        '~~..f..~~~~~~~~~~...C.~~',
        '~~~....~~~~~~~~~~..ff.~~',
        '~~~~..~~~~~~~~~~~g~~~~~~',
        '.....,,,,,,====,,,,.....',
        ',,,,,,....,====,..,,,,,,',
        '......~~~~,====,......f.',
        '~~~..."~~~~~~~~~~~..~~~~',
        '~~$""""".~~~~~~~~..$..~~',
        '~~~""".T~~~~~~~~~~...T~~',
        '~~~~..~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      at: Object.assign({
        '20,2': { loot: () => Data.makeEquip('botas', 'sol', { rarity: 2, name: 'Botas Pé-de-Vento' }) },
        '19,9': { item: 'cristal' },
      }, fitaAt(2, 9)),
      enemies: [{ type: 'gotinha_brava', x: 5, y: 10, lvl: 43 }, { type: 'nuvem_raio', x: 19, y: 6, lvl: 44 }, { type: 'granizo', x: 8, y: 5, lvl: 43 }, { type: 'pipa_vento', x: 2, y: 6, lvl: 43 }],
      triggers: [{ x: 0, y: 5, w: 2, h: 3, once: 'ceu_chegou', run: async G => {
        await G.pipoca('Uau! A gente está andando em cima das nuvens!');
        await G.hero('Olha lá no alto! O Castelo das Nuvens!');
        await G.pipoca('Minhas asinhas tremem... mas eu vou junto!');
      } }],
      hint: 'Aquele baú no alto fica depois de um buraco. A gente pula!',
    },

    // ---------------- Vila ----------------
    'ceu:1,0': {
      name: 'Jardim da Nuvenzinha', music: 'vila', safe: true, seed: 911,
      map: [
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~T.f...T~~~~~~T..f..T~~',
        '~~......f~~~~~~...f...~~',
        '~~.f..,,,,,,,,,,,,,..f~~',
        '~~....,..........,....~~',
        '......,....F.....,......',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '......f..S........,.....',
        '~~..T....,,,,,,,,,,..T~~',
        '~~.f.....,..f.f...,..f~~',
        '~~~..f...,........,...~~',
        '~~~~~~...,,,,,,,,,,.~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      at: { '9,7': { text: 'Jardim da Nuvenzinha. Leste: Escadaria do Vento.' }, '6,10': { item: 'cristal' } },
      deco: [{ type: 'stall', x: 19, y: 8 }],
      npcs: [
        { id: 'princesa', ...princesa, x: 13, y: 4, talk: G => princesaTalk(G) },
        { id: 'nuvenzinha', ...nuv, x: 4, y: 9, talk: G => nuvenzinhaTalk(G), if: P => !P.flags.nuvenzinha_corajosa || P.flags.final_feliz },
        { id: 'algodao', ...algodao, x: 19, y: 9, fixed: true, talk: async G => {
          await G.say(algodao.name, 'Algodão-doce de nuvem! Fofinho por fora, doce por dentro!', algodao);
          await G.shop(['pao', 'pocao', 'antidoto', 'pena']);
        } },
      ],
      hint: 'A Princesa Nuvem sabe muito sobre a Rainha. Vamos falar com ela?',
    },

    // ---------------- Escadaria do Vento (puzzle de raio) ----------------
    'ceu:2,0': {
      name: 'Escadaria do Vento', seed: 921,
      map: [
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~T.......,,.......T~~~',
        '~~~Z...k...,,...M.....~~',
        '~~~........,,.........~~',
        '~~~~..f....,,...I..f..~~',
        '...........,,.......Sooo',
        ',,,,,,,,,,,,,,,,,,,,,ooo',
        '.....................ooo',
        '~~.."""........~......~~',
        '~~."""".....~~~.*.....~~',
        '~~~.""..$..~~~~...T...~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      at: {
        '3,2': { dir: 'right' }, '16,2': { orient: '/' },
        '20,5': { text: 'O sol abre a escada. Quebre, derreta e reflita!' },
        '8,10': { item: 'cristal' },
      },
      enemies: [{ type: 'granizo', x: 5, y: 9, lvl: 44 }, { type: 'gotinha_brava', x: 19, y: 9, lvl: 44 }, { type: 'nuvem_raio', x: 8, y: 7, lvl: 45 }, { type: 'pipa_vento', x: 11, y: 3, lvl: 44 }],
      puzzle: (G, w) => crystalsLit(w),
      onUpdate: beamOnMelt,
      onEnter: async G => {
        if (G.flag('solved:ceu:2,0')) { open(G, GATE_ESCADA); return; }
      },
      onSolve: async G => {
        G.shake(5); G.sfx('puzzle');
        for (const [x, y] of GATE_ESCADA) { sparkle(x, y, 8); }
        open(G, GATE_ESCADA);
        await G.pipoca('O cristal acendeu e as nuvens duras sumiram!');
        await G.hero('Quebrar, derreter e refletir. Tudo junto!');
      },
      hint: 'Quebre a parede rachada, derreta o gelo e gire o espelho.',
    },

    // ---------------- Ilha do Arco-Íris (norte, segredos) ----------------
    'ceu:2,-1': {
      name: 'Ilha do Arco-Íris', seed: 931,
      map: [
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~T.$.~~~',
        '~~T.f.~~~~~~~~~~~....~~~',
        '~~.$..~~~~~~~~~~~~~I~~~~',
        '~~..f.wwwww..~~~~.h.~~~~',
        '~~~...~~~~~.......,..~~~',
        '~~~..f~~~~~...,,,,,..~~~',
        '~~~~~~~~~~~...,..f...~~~',
        '~~~~~~~~~~...,,....T.~~~',
        '~~~~~~~~~~..,,..f....~~~',
        '~~~~~~~~~~~.,,.......~~~',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
      ],
      at: Object.assign({ '19,1': { item: 'coracao' } }, fitaAt(3, 3)),
      enemies: [{ type: 'nuvem_raio', x: 16, y: 9, lvl: 45 }, { type: 'granizo', x: 13, y: 6, lvl: 44 }, { type: 'pipa_vento', x: 18, y: 6, lvl: 45 }],
      npcs: [
        { id: 'gotinha_presa', ...gota, name: 'Gotinha Presa', x: 4, y: 6, if: P => !P.flags.gotinha_feita, talk: G => gotinhaTalk(G) },
      ],
      hint: 'Gelo fino, cerca e gelo duro. A gente tem tudo pra isso!',
    },

    // ---------------- Portão do Castelo (4 tochas) ----------------
    'ceu:3,0': {
      name: 'Portão do Castelo', seed: 941,
      map: [
        '########################',
        '##########,,,,######.###',
        '##Rk######,,,,######BR##',
        '#.#..T~~~~~~~~~~~~T..#.#',
        '#.....~~~~~~~~~~~~.....#',
        '......~~~~~~~~~~~~.....#',
        ',,,,,,,,,,,,,,,,,,,,,..#',
        '.......f.....f.........#',
        '#..hhhh...S.......~w~~~#',
        '#..hR.h........T..~w~~~#',
        '#..hhhh.f.....f...~wwwR#',
        '#.......T.........~~~~~#',
        '########################',
      ],
      at: { '10,8': { text: 'Quatro tochas acordam a ponte do castelo.' }, '1,3': { item: 'cristal' } },
      warps: [{ x: 11, y: 1, to: 'castelo:0,0', tx: 11, ty: 11, dir: 'up' }, { x: 12, y: 1, to: 'castelo:0,0', tx: 12, ty: 11, dir: 'up' }],
      enemies: [{ type: 'nimbo_guarda', x: 16, y: 10, lvl: 46 }, { type: 'nuvem_raio', x: 9, y: 7, lvl: 45 }, { type: 'gotinha_brava', x: 4, y: 7, lvl: 45 }, { type: 'pipa_vento', x: 19, y: 6, lvl: 45 }],
      puzzle: (G, w) => litAll(w),
      onEnter: async G => {
        if (G.flag('solved:ceu:3,0')) { open(G, PONTE_PORTAO, '='); setLit(G.world); return; }
        if (G.flag('portao_visto')) return;
        G.set('portao_visto');
        await G.pipoca('O castelo! Mas não tem ponte até a porta.');
        await G.pipoca('Quatro tochas apagadas... Eu cuido do fogo!');
      },
      onSolve: async G => {
        G.world.busy = true;
        G.sfx('puzzle'); G.shake(4);
        for (const [x, y] of PONTE_PORTAO) { open(G, [[x, y]], '='); sparkle(x, y, 10, ARCO); G.sfx('magic'); await G.wait(0.15); }
        await G.pipoca('Uma ponte de nuvem dourada! Para a porta do castelo!');
        G.world.busy = false;
      },
      hint: 'Uma tocha atrás da parede rachada, outra atrás da pedra azul...',
    },
  });

  const GATE_ESCADA = [[21, 5], [22, 5], [23, 5], [21, 6], [22, 6], [23, 6], [21, 7], [22, 7], [23, 7]];
  const PONTE_PORTAO = [[11, 3], [12, 3], [11, 4], [12, 4], [11, 5], [12, 5]];

  // ---------- Conversas da vila ----------
  async function princesaTalk(G) {
    const S = t => G.say(princesa.name, t, princesa);
    if (G.flag('final_feliz')) { await S('A Chuvisca sorriu! Faz tanto tempo que eu esperava isso.'); return; }
    if (!G.flag('princesa_oi')) {
      G.set('princesa_oi');
      await S('Bem-vind{o|a} ao Reino das Nuvens. Sou a Princesa Nuvem.');
      await S('A Chuvisca era a guardiã da chuva. Ela era alegre!');
      await S('Um dia pararam de convidar ela para as festas.');
      await G.pipoca('Que triste... Por isso ela ficou brava?');
      await S('Ficou cinza por dentro. Leve isso, vai precisar.');
      await G.give('pena', 2);
      return;
    }
    if (!G.flag('solved:ceu:3,0')) { await S('O portão do castelo acorda com quatro tochas.'); return; }
    await S('Lá dentro, procure duas chaves e a Chave Grande.');
    await S('E lembre: nem toda luta se vence com espada.');
  }

  async function nuvenzinhaTalk(G) {
    const P = G.p, S = t => G.say(nuv.name, t, nuv);
    if (G.flag('final_feliz')) { await S('Eu não tenho mais medo da chuva. Ela é minha tia agora!'); return; }
    if (G.flag('nuvenzinha_corajosa')) return;
    if (!G.flag('quest_fitas')) {
      await S('Shhh! Fala baixinho! A Rainha Chuvisca pode ouvir!');
      await S('Eu tenho muito medo dela. E o vento levou minhas fitinhas.');
      const c = await G.choice('Ajudar a Nuvenzinha a achar 3 fitinhas?', [{ label: 'Eu ajudo!', icon: 'coracao', hue: 330 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
      if (c !== 0) { await S('Tá... eu fico escondidinha aqui.'); return; }
      G.set('quest_fitas'); G.kind(1);
      await S('Obrigada! Uma voou pra ponte, uma pra ilha, uma pro castelo.');
      return;
    }
    const k = fitas(P);
    if (k < FITAS_TOTAL) { await S(`Você achou ${k} de ${FITAS_TOTAL} fitinhas. Elas brilham com as cores!`); return; }
    delete P.keys.fita;
    await S('Minhas três fitinhas! Agora eu fico linda e corajosa!');
    await S('Sabe... vou esperar você no jardim do castelo.');
    await S('Se você enfrenta a Rainha, eu também posso ser valente.');
    G.set('nuvenzinha_corajosa'); G.kind(1); G.sfx('heal'); sparkle(4, 9, 30, ARCO);
    await G.give(Data.makeEquip('escudo', 'sol', { rarity: 3, perk: 'star', name: 'Escudo Algodão-Doce' }));
    G.removeNpc('nuvenzinha');
  }

  async function gotinhaTalk(G) {
    const S = t => G.say(gota.name, t, gota);
    await S('Glub! O vento me prendeu nessa nuvem! Não consigo sair!');
    await G.pipoca('É uma gotinha da Rainha... mas tá chorando.');
    const c = await G.choice('O que você faz?', [{ label: 'Soltar a gotinha', icon: 'coracao', hue: 200 }, { label: 'Seguir viagem', icon: 'fugir', hue: 215 }]);
    G.set('gotinha_feita');
    if (c === 0) {
      G.kind(2); G.set('gotinha_amiga'); G.sfx('heal'); sparkle(4, 6, 20, ['#9ae8ff', '#ffffff', '#5ac8ff']);
      await S('Pluft! Livre! Você é diferente do que a Rainha disse.');
      await S('Vou contar pros guardas que você é do bem!');
    } else {
      await S('Tá bom... espero o vento mudar. Glub.');
    }
    G.removeNpc('gotinha_presa');
  }

  // ================= Masmorra: o próprio Castelo das Nuvens =================
  // alavanca de recomeçar da Sala do Granizo: devolve os blocos ao lugar
  const blockHomes = id => { const h = []; SCREENS[id].map.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch === 'b') h.push([x, y]); })); return h; };
  function resetBlocks(w) {
    const homes = blockHomes(w.scr.id), pl = w.player;
    w.ents.filter(e => e.kind === 'block').forEach((b, i) => { const [x, y] = homes[i] || [b.x, b.y]; if (pl.x === x && pl.y === y) return; b.x = x; b.y = y; b.px = x * 16; b.py = y * 16; });
    w.checkPlates();
  }

  registerRegion({ id: 'ceu', num: 9, name: 'Castelo das Nuvens', biome: 'castelo_nuvem', music: 'ceu' }, {
    'castelo:0,0': {
      name: 'Saguão das Nuvens', seed: 951,
      map: [
        'ccccccccccc,cccccccccccc',
        '###########K############',
        'c#R..f.....,.....f...R#c',
        'c#.........,..........#c',
        'c#..oo.....,......oo..#c',
        '..........,,,...........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '..........,,,...........',
        'c#..oo.....,......oo..#c',
        'c#..........S.........#c',
        'c#R..................R#c',
        'c#.........,,........$#c',
        'ccccccccccc,,ccccccccccc',
      ],
      at: { '2,2': { lit: true }, '21,2': { lit: true }, '2,10': { lit: true }, '21,10': { lit: true }, '12,9': { text: 'Oeste: Sala do Granizo. Leste: Sala dos Espelhos.' }, '21,11': { item: 'cristal' } },
      warps: [{ x: 11, y: 12, to: 'ceu:3,0', tx: 11, ty: 2, dir: 'down' }, { x: 12, y: 12, to: 'ceu:3,0', tx: 12, ty: 2, dir: 'down' }],
      enemies: [{ type: 'nimbo_guarda', x: 6, y: 3, lvl: 46 }, { type: 'gotinha_brava', x: 17, y: 9, lvl: 46 }, { type: 'ovelha_nuvem', x: 2, y: 6, lvl: 46 }],
      onEnter: async G => {
        if (G.flag('castelo_entrou')) return;
        G.set('castelo_entrou');
        await G.pipoca('Que castelo fofinho... e que silêncio.');
        await G.pipoca('A porta do norte tá trancada. Bora achar chaves!');
      },
      hint: 'Cada sala, oeste e leste, esconde uma chave.',
    },
    'castelo:-1,0': {
      name: 'Sala do Granizo', seed: 961,
      map: [
        'cccccccccccccccccccccccc',
        '#..........#.........L.#',
        '#.........oCo..........#',
        '#.........ooo..........#',
        '#....b............b....#',
        '#.......................',
        '#.......................',
        '#.......................',
        '#......................#',
        '#......._......_.......#',
        'c#.....................#',
        '#$k....................#',
        'cccccccccccccccccccccccc',
      ],
      at: Object.assign({ '11,2': { loot: 'chave', flag: 'chest:castelo:chave1' } }, fitaAt(1, 11)),
      enemies: [{ type: 'granizo', x: 12, y: 7, lvl: 46 }, { type: 'gotinha_brava', x: 4, y: 7, lvl: 46 }, { type: 'ovelha_nuvem', x: 21, y: 4, lvl: 46 }],
      puzzle: (G, w) => { const lv = w.ents.find(e => e.kind === 'lever'); if (lv && lv.on) { lv.on = false; resetBlocks(w); w.run(async G2 => { G2.sfx('back'); await G2.pipoca('Os blocos voltaram pro lugar!'); }); return false; } return platesOn(w); },
      onEnter: async G => { if (G.flag('solved:castelo:-1,0')) open(G, [[11, 3]]); },
      onSolve: async G => {
        G.shake(4); sparkle(11, 3, 20, ['#9ae8ff', '#ffffff']);
        open(G, [[11, 3]]);
        await G.pipoca('As pedras de granizo derreteram! O baú abriu caminho!');
      },
      hint: 'Leve os dois blocos até as placas. A alavanca recomeça.',
    },
    'castelo:1,0': {
      name: 'Sala dos Espelhos', seed: 971,
      map: [
        'cccccccccccccccccccccccc',
        '#..................oCo.#',
        '#.Z....k......M....ooo.#',
        '#......................#',
        '#.............I........#',
        '.......................#',
        ',,,,,,,,,,,,,,.........#',
        '.......................#',
        '#......................#',
        '#....*........M........#',
        '#......................#',
        '#......................#',
        'cccccccccccccccccccccccc',
      ],
      at: { '2,2': { dir: 'right' }, '14,2': { orient: '/' }, '14,9': { orient: '\\' }, '20,1': { loot: 'chave', flag: 'chest:castelo:chave2' } },
      enemies: [{ type: 'nuvem_raio', x: 4, y: 11, lvl: 47 }, { type: 'granizo', x: 19, y: 6, lvl: 46 }, { type: 'ovelha_nuvem', x: 3, y: 5, lvl: 46 }],
      puzzle: (G, w) => crystalsLit(w),
      onUpdate: beamOnMelt,
      onEnter: async G => {
        if (G.flag('solved:castelo:1,0')) { open(G, [[20, 2]]); const w = G.world; const k = (x, y, o) => { const m = w.ents.find(e => e.kind === 'mirror' && e.x === x && e.y === y); if (m) m.orient = o; }; k(14, 2, '\\'); k(14, 9, '/'); w.map[2][7] = '.'; const ice = w.ents.find(e => e.kind === 'ice'); if (ice) w.ents.splice(w.ents.indexOf(ice), 1); sync(G); w.redrawTile(0, 0); w.computeBeam(); }
      },
      onSolve: async G => {
        G.shake(4); sparkle(20, 2, 20, ARCO);
        open(G, [[20, 2]]);
        await G.pipoca('O cristal brilhou! Abriu o cantinho do baú!');
      },
      hint: 'O raio precisa passar pela parede rachada e pelo gelo.',
    },
    'castelo:0,-1': {
      name: 'Galeria dos Guardas', seed: 981,
      map: [
        'ccccccccccc,cccccccccccc',
        '###########K############',
        'c#R........,.........R#c',
        'c#.....o...,...o......#c',
        'c#.........,..........#c',
        'c#.....o...,...o......#c',
        'c#.........,..........#c',
        'c#.....o...,...o......#c',
        'c#.........,..........#c',
        'c#.....o...,...o......#c',
        'c#R........,.........R#c',
        'c#.........,..........#c',
        'ccccccccccc,cccccccccccc',
      ],
      at: { '2,2': { lit: true }, '21,2': { lit: true }, '2,10': { lit: true }, '21,10': { lit: true } },
      triggers: [{ x: 2, y: 6, w: 20, h: 2, if: P => !P.flags.guardas_ok, run: G => lutaGuardas(G) }],
      hint: 'A porta do norte precisa da segunda chave pequena.',
    },
    'castelo:0,-2': {
      name: 'Sala das Tochas', seed: 991,
      map: [
        'ccccccccccc,cccccccccccc',
        'c#.........,..........#c',
        'c#..oCo....,.....hhhh.#c',
        'c#..ooo....,.....h.Rh.#c',
        'c#.........,.....hhhh.#c',
        'c#.........,..........#c',
        'c#.b.......,..........#c',
        'c#.........,..........#c',
        'c#~~~~~~...,.._.......#c',
        'c#Rwwwww...,..........#c',
        'c#~~~~~~...,..........#c',
        'c#.........,..........#c',
        'ccccccccccc,cccccccccccc',
      ],
      at: { '5,2': { big: true, loot: 'chave_grande', flag: 'chest:castelo:chave_grande' }, '14,8': { blockOnly: true } },
      enemies: [{ type: 'nimbo_guarda', x: 17, y: 10, lvl: 47 }, { type: 'gotinha_brava', x: 14, y: 10, lvl: 47 }, { type: 'ovelha_nuvem', x: 9, y: 4, lvl: 47 }],
      puzzle: (G, w) => litAll(w) && platesOn(w),
      onEnter: async G => {
        if (G.flag('solved:castelo:0,-2')) { open(G, [[5, 3]]); setLit(G.world); return; }
        if (G.flag('tochas_vistas')) return;
        G.set('tochas_vistas');
        await G.pipoca('Duas tochas e uma placa. O baú grande está preso!');
      },
      onSolve: async G => {
        G.shake(5); sparkle(5, 3, 24, ARCO);
        open(G, [[5, 3]]);
        await G.pipoca('Fogo, salto, gelo e força! O baú grande abriu!');
      },
      hint: 'Tocha no gelo fino, tocha na cerca, bloco na placa!',
    },
    'castelo:0,-3': {
      name: 'Jardim Suspenso', seed: 1001,
      map: [
        'ccccccccccc,cccccccccccc',
        '###########K############',
        'c#f...T.........T....f#c',
        'c#.........,..........#c',
        'c#..f......,.......f..#c',
        'c#.........,..........#c',
        'c#.....F...,...f......#c',
        'c#.........,..........#c',
        'c#..f......,......f...#c',
        'c#.........,.......S..#c',
        'c#.........,.......,..#c',
        'c#.........,..........#c',
        'ccccccccccc,cccccccccccc',
      ],
      at: { '11,1': { big: true }, '19,9': { text: 'Nuvem expressa: volta para o Saguão.' } },
      warps: [{ x: 19, y: 10, to: 'castelo:0,0', tx: 11, ty: 10, dir: 'down' }],
      npcs: [
        { id: 'nuv_jardim', ...nuv, x: 14, y: 8, if: P => P.flags.nuvenzinha_corajosa && !P.flags.final_feliz, talk: async G => {
          await G.say(nuv.name, 'Eu vim! Tô tremendo, mas vim!', nuv);
          await G.say(nuv.name, 'A Rainha está lá em cima. Você consegue!', nuv);
        } },
      ],
      onEnter: async G => {
        if (G.flag('jardim_visto')) return;
        G.set('jardim_visto');
        await G.pipoca('Uma fonte! Vamos descansar antes da Rainha.');
      },
      hint: 'Beba na fonte. A porta grande precisa da Chave Grande.',
    },
    'castelo:0,-4': {
      name: 'Sala do Trono', seed: 1011, music: 'ceu',
      map: [
        'cccccccccccccccccccccccc',
        'cc#R.......,,.......R#cc',
        'cc#..................#cc',
        'cc#..................#cc',
        'cc#..o............o..#cc',
        'cc#..................#cc',
        'cc#..o............o..#cc',
        'cc#..................#cc',
        'cc#..o............o..#cc',
        'cc#..................#cc',
        'cc#R.......,........R#cc',
        'cc#........,.........#cc',
        'ccccccccccc,cccccccccccc',
      ],
      at: { '3,1': { lit: true }, '20,1': { lit: true }, '3,10': { lit: true }, '20,10': { lit: true } },
      npcs: [
        { id: 'chuvisca_trono', ...chuv, x: 11, y: 2, fixed: true, if: P => !P.flags.final_feliz, talk: G => encontroRainha(G) },
        { id: 'princesa_trono', ...princesa, x: 11, y: 3, if: P => P.flags.final_feliz, talk: async G => {
          await G.say(princesa.name, 'O trono ficou vazio. A Chuvisca prefere brincar no Vale!', princesa);
        } },
      ],
      triggers: [{ x: 3, y: 6, w: 18, h: 2, if: P => !P.flags.final_feliz, run: G => encontroRainha(G) }],
      hint: 'Converse com o coração. A Rainha está muito triste.',
    },
  });

  // ---------- Subchefe: guardas do castelo ----------
  async function lutaGuardas(G) {
    const amiga = G.flag('gotinha_amiga');
    await G.say('Nimbo Guarda', 'Alto lá! Ninguém sobe até a Rainha!', { sprite: 'nimbo_guarda' });
    const time = [{ type: 'nimbo_guarda', lvl: 46 }];
    if (amiga) {
      await G.say(gota.name, 'Espera! Ess{e|a} aí me salvou! É do bem!', gota);
      await G.pipoca('A gotinha que a gente soltou! Ela veio ajudar!');
      await G.say(gota.name, 'Eu não vou lutar. Mas o Nimbo é teimoso. Boa sorte!', gota);
    } else time.push({ type: 'gotinha_brava', lvl: 44 });
    const r = await G.battle(time, { music: 'boss' });
    if (r !== 'win') return;
    G.set('guardas_ok');
    await G.say('Nimbo Guarda', 'Ufa... a névoa saiu. Desculpa a grosseria!', { sprite: 'nimbo_guarda' });
    await G.say('Nimbo Guarda', 'Leve isso. A Rainha precisa de alguém como você.', { sprite: 'nimbo_guarda' });
    await G.give(Data.makeEquip('arma', 'sol', { type: 'lanca', rarity: 3, elem: 'sol', name: 'Lança Raio-de-Sol' }));
    G.save();
  }

  // ================= Batalha final: Rainha Chuvisca (3 fases) =================
  const wait = s => new Promise(r => Tween.wait(s, r));
  const BOTOES = sc => sc.phase3 ? ['conversar', 'abracar', 'mochila', 'defender'] : ['lutar', 'golpes', 'mochila', 'defender'];
  const PISO1 = 0.5, PISO2 = 0.2; // vida mínima de cada fase (fração)

  // amigos que podem aparecer no Coração de Herói (ordem de prioridade)
  const AMIGOS = [
    { f: P => P.flags.nuvenzinha_corajosa, name: 'Nuvenzinha', sprite: 'nuvenzinha', t: 'Eu tinha medo de você, Rainha. Agora não tenho mais!' },
    { f: P => P.flags.gotinha_amiga, name: 'Gotinha', sprite: 'gotinha_brava', t: 'Rainha, ess{e|a} aí é do bem. Eu juro!' },
    { f: P => P.flags.raposa_amiga, name: 'Raposinha', sprite: 'raposa', t: 'Você me deu sua maçã. Agora te dou coragem!' },
    { f: P => P.flags.quest_pintinhos_done, name: 'Dona Cocó', sprite: 'galinha', t: 'Cocoricó! Abraço resolve até tempestade!' },
    { f: P => P.flags.lobinho_amigo, name: 'Lobinho', sprite: 'lobo_folha', t: 'Auuu! Você cuidou da minha patinha. Eu cuido de você!' },
    { f: P => P.flags.ieti_corajoso, name: 'Iéti Fofão', sprite: 'ieti', t: 'Eu tinha medo de neve. Você me deu coragem!' },
    { f: P => P.flags.golen_amigo, name: 'Golenzinho', sprite: 'golenzinho', t: 'Tlim-tlim! Abraço conserta até coração de cristal!' },
    { f: P => P.flags.lagarto_amigo, name: 'Lagartinho', sprite: 'lagarto_miragem', t: 'Você dividiu sua água. Divide um abraço agora!' },
    { f: P => P.flags.tartaruga_amiga, name: 'Tartaruguinha', sprite: 'tartaruga_lava', t: 'Você me desvirou! Agora desvira o dia dela!' },
    { f: P => P.flags.gaivota_solta, name: 'Gaivota', sprite: 'gaivota_ladra', t: 'Quá! Você me soltou da rede. Solta esse abraço!' },
    { f: P => P.flags.morcego_amigo, name: 'Morceguinho', sprite: 'morcego_neve', t: 'Ii-ii! Minha asinha voa de novo graças a você!' },
    { f: P => P.flags.lant2 === 'sapo', name: 'Sapo Lodo', sprite: 'sapo_lama', t: 'Croac! Meus girinos mandaram um beijo de lanterna!' },
    { f: P => P.flags.quest_livros_done, name: 'Prof. Gugu', sprite: 'sapo_gugu', t: 'Nos livros, todo final feliz começa com um abraço!' },
  ];
  const amigosDe = P => AMIGOS.filter(a => { try { return a.f(P); } catch (e) { return false; } });

  function patchScene(sc) {
    const q = sc.enemies.find(e => e.type === 'chuvisca');
    if (!q) return;
    q.queen = true; q.mood = 'brava';
    sc.queen = q; sc.phase = 1; sc.talkCount = 0;
    const dmg0 = sc.damageEnemy;
    sc.damageEnemy = function (t, dmg, crit, mult) {
      if (t.fake) dmg = t.hp; // nuvem de mentira some com qualquer golpe
      else if (t.queen) {
        if (sc.phase >= 3) dmg = 0;
        else { const piso = Math.ceil(t.maxhp * (sc.phase === 1 ? PISO1 : PISO2)); dmg = Math.max(0, Math.min(dmg, t.hp - piso)); }
      }
      return dmg0.call(this, t, dmg, crit, mult);
    };
    // as fases mudam no turno da Rainha (logo depois do golpe que passou do limite)
    // rótulos bonitos para os botões da fase 3 (o motor usaria o id cru)
    const br0 = sc.btnRect;
    sc.btnRect = function (k, i) {
      const r = br0.call(this, k, i);
      if (k === 'conversar') Object.assign(r, { label: 'Conversar', icon: 'conversar', h1: 200 });
      if (k === 'abracar') Object.assign(r, { label: 'Abraçar', icon: 'abracar', h1: 330 });
      return r;
    };
  }

  async function checkPhase(sc) {
    if (sc.phaseBusy || sc.over || !sc.queen) return;
    const q = sc.queen;
    sc.phaseBusy = true;
    try {
      if (sc.phase === 1 && q.hp <= Math.ceil(q.maxhp * PISO1)) await toPhase2(sc);
      else if (sc.phase === 2 && q.hp <= Math.ceil(q.maxhp * PISO2)) await toPhase3(sc);
    } finally { sc.phaseBusy = false; }
  }

  function makeFake(sc, real, i, x) {
    const d = sc.makeEnemy('nuvem_raio', real.lvl - 2, i);
    Object.assign(d, { name: 'Nuvem de Chuva', fake: true, maxhp: real.maxhp, hp: real.hp, atk: Math.round(real.atk * 0.55), elem: 'nevoa', ai: ['basic'], xp: 0, coins: 0, x: x == null ? Engine.W + 40 : x });
    return d;
  }
  async function shuffleClouds(sc) {
    const live = sc.alive(); if (live.length < 2) return;
    const xs = live.map(o => o.tx); xs.push(xs.shift());
    live.forEach((o, i) => { o.tx = xs[i]; Tween.to(o, { x: o.tx }, 0.35); });
    await wait(0.4);
  }

  async function toPhase2(sc) {
    const old = sc.queen;
    old.charging = false;
    await sc.say('Rainha: "Vocês nunca vão me achar!"');
    Audio.sfx('magic'); Engine.flash = 0.6; Engine.flashColor = '#d8d0f0';
    sc.poof(old, ['#b0a0d8', '#ffffff', '#8ac8f0']);
    old.removed = true; old.dead = true;
    const real = sc.makeEnemy('nuvem_raio', old.lvl, 0);
    Object.assign(real, { name: 'Nuvem de Chuva', maxhp: old.maxhp, hp: old.hp, atk: old.atk, def: old.def, agi: old.agi, elem: 'nevoa', queen: true, shiny: true, ai: ['boss_chuvisca_nuvem'], xp: 0, coins: 0, x: old.x });
    const fakes = [1, 2].map(i => makeFake(sc, real, i, old.x));
    const order = [fakes[0], real, fakes[1]].sort(() => Math.random() - 0.5);
    sc.enemies.push(...order); sc.layout();
    order.forEach(o => Tween.to(o, { x: o.tx }, 0.4, 'outBack'));
    sc.queen = real; sc.phase = 2;
    await wait(0.5);
    await sc.say('A Rainha virou três nuvens de chuva!');
    await sc.say('Só a nuvem com a coroa brilhante é ela!');
  }

  async function toPhase3(sc) {
    const real = sc.queen;
    real.charging = false;
    await sc.say('As nuvens tremeram... e pararam de brigar.');
    for (const e of sc.alive()) { sc.poof(e, ['#d8d0f0', '#ffffff', '#9ae8ff']); e.removed = true; e.dead = true; }
    const q = sc.makeEnemy('chuvisca', 50, 0);
    Object.assign(q, { hp: real.hp, maxhp: real.maxhp, queen: true, mood: 'triste', ai: ['boss_chuvisca3'], xp: 0, coins: 0, x: Engine.W + 60 });
    sc.enemies.push(q); sc.layout(); Tween.to(q, { x: q.tx }, 0.8, 'outQuad');
    sc.queen = q; sc.phase = 3; sc.phase3 = true;
    sc.pipocaPhase = async () => {}; // Pipoca não espirra numa amiga triste
    sc.hero.poison = 0; sc.hero.sleep = 0;
    await wait(0.9);
    await WorldAPI.say(chuv.name, 'Chega... Eu cansei. Cansei de chover em todo mundo.', chuv);
    await WorldAPI.pipoca('Ela parou de lutar. Olha, {name}... ela está chorando.');
    await WorldAPI.pipoca('Será que a gente pode conversar com ela?');
    sc.menuSel = 0;
    await sc.say('Novos botões: Conversar e Abraçar!');
    sc.msg = '';
  }

  async function trovao(sc, e) {
    e.charging = false;
    Audio.sfx('magic'); Engine.flash = 0.7; Engine.flashColor = '#fff6a0';
    await sc.say('TROVÃO! Um raio caiu do céu!');
    await sc.enemyHit(e, 2.2, 'RAIO');
    if (sc.hero.defending && Game.p.hp > 0) await sc.say('O escudo segurou o raio!');
  }

  if (window.Bosses) {
    // Fase 1: chuva, chuvarada e raio com aviso (Defender reduz)
    Bosses.boss_chuvisca = async (sc, e) => {
      await checkPhase(sc); if (sc.phase !== 1 || e.removed) return;
      if (e.charging) { await trovao(sc, e); return; }
      const k = e.turns % 4;
      if (k === 3) { e.charging = true; Audio.sfx('magic'); await sc.say('A Rainha junta nuvens de raio! Defenda!'); return; }
      if (k === 1) {
        await sc.say('Chuvarada! Gotas por todo lado!');
        await sc.enemyHit(e, 0.65, 'CHUVA'); if (Game.p.hp > 0) await sc.enemyHit(e, 0.65, 'CHUVA');
        return;
      }
      if (k === 2 && !e.taunted) { e.taunted = true; await sc.say('Rainha: "Todo mundo diz que chuva estraga tudo!"'); }
      await sc.say('A Rainha jogou uma gota gelada!');
      await sc.enemyHit(e, 1, 'GOTA');
    };
    // Fase 2: a nuvem da coroa (as outras são de mentira)
    Bosses.boss_chuvisca_nuvem = async (sc, e) => {
      await checkPhase(sc); if (sc.phase !== 2 || e.removed) return;
      if (e.charging) { await trovao(sc, e); return; }
      const fakes = sc.alive().filter(o => o.fake);
      if (e.turns % 3 === 0 && fakes.length < 2) {
        await sc.say('Novas nuvens de mentira apareceram!');
        for (let i = fakes.length; i < 2; i++) sc.enemies.push(makeFake(sc, e, i + 1));
        const live = sc.enemies.filter(o => !o.removed && !o.dead), others = sc.enemies.filter(o => o.removed || o.dead);
        live.sort(() => Math.random() - 0.5); sc.enemies = others.concat(live); sc.layout();
        live.forEach(o => Tween.to(o, { x: o.tx }, 0.4)); await wait(0.45);
        return;
      }
      if (e.turns % 4 === 1) { e.charging = true; Audio.sfx('magic'); await sc.say('A nuvem da coroa carrega um raio! Defenda!'); return; }
      if (e.turns % 2 === 0 && sc.alive().length > 1) { await sc.say('As nuvens trocaram de lugar!'); await shuffleClouds(sc); }
      await sc.say('A Rainha jogou granizo!');
      await sc.enemyHit(e, 1, 'GRANIZO');
    };
    // Fase 3: ela não ataca mais
    Bosses.boss_chuvisca3 = async (sc, e) => {
      const L = (sc.talkCount || 0) >= 2 ? ['A Rainha olha para você, esperando...', 'Ela abre um pouquinho os braços de nuvem.'] : ['A Rainha chora baixinho. Ela não ataca.', 'Uma chuvinha fraca cai. Ela não quer lutar.'];
      await sc.say(L[e.turns % 2]);
    };
  }

  // Conversar e Abraçar (a batalha já conta sc.talkCount antes de chamar)
  async function especial(sc, act) {
    const e = sc.queen, C = t => WorldAPI.say(chuv.name, t, chuv), H = t => WorldAPI.hero(t);
    if (act.kind === 'talk') {
      const n = sc.talkCount || 0;
      if (n === 1) {
        await H('Rainha... por que você está tão triste?');
        await C('Triste? Rainhas não ficam tristes! Eu só... eu só...');
        await C('Ninguém nunca me perguntou isso antes.');
        await sc.say('A chuva dela ficou mais fraquinha.');
      } else if (n === 2) {
        await H('Pode me contar. Eu escuto você.');
        await C('Diziam que eu estragava as festas. Todas elas.');
        await C('"Lá vem a chuva!", e todo mundo corria embora.');
        await C('Então peguei o sol. Pra ninguém festejar sem mim.');
        await WorldAPI.pipoca('Ela só queria ser convidada...');
        Engine.flash = 0.3; Engine.flashColor = '#ffe8f0';
        await sc.say('A tempestade dela se acalmou. Que tal um abraço?');
      } else {
        await H(n % 2 ? 'Você não está mais sozinha, Rainha.' : 'Eu fico aqui com você. Sem pressa.');
        await C('Você... ainda está aqui? Mesmo comigo assim?');
      }
      return;
    }
    // Abraçar: só depois de conversar (errar nunca pune)
    if ((sc.talkCount || 0) < 2) {
      await sc.say('A Rainha se encolheu. Ainda está assustada.');
      await WorldAPI.pipoca('Vamos conversar com ela primeiro? Com calma.');
      return;
    }
    await coracaoDeHeroi(sc);
    Tween.to(sc.hero, { x: 120 }, 0.7, 'outQuad'); await wait(0.75);
    Audio.sfx('heal');
    for (let i = 0; i < 6; i++) { sc.sparkle(e.x - 20 + (i % 3) * 20, e.ty - 40 + (i % 2) * 16, ARCO); await wait(0.12); }
    e.mood = 'feliz'; Engine.flash = 0.8; Engine.flashColor = '#fff6c0';
    await sc.say('Você deu um abraço bem apertado na Rainha!');
    await C('Quentinho... Faz tanto tempo que ninguém me abraçava.');
    await C('Desculpa. Desculpa por apagar o sol de todo mundo.');
    Tween.to(sc.hero, { x: 0 }, 0.5);
    await sc.finish('win');
  }

  // Coração de Herói: quanto mais gentileza, mais amigos aparecem
  async function coracaoDeHeroi(sc) {
    const P = Game.p, k = P.kindness || 0;
    const max = k >= 18 ? 7 : k >= 11 ? 5 : k >= 5 ? 3 : 1;
    const lista = amigosDe(P).slice(0, max);
    Audio.sfx('star');
    sc.sparkle(sc.heroPos().x, sc.heroPos().y - 30, ['#ff9ac8', '#ffffff', '#ffe04a']);
    await sc.say('Uma luz quentinha saiu do seu coração...');
    if (lista.length) {
      await WorldAPI.pipoca('Olha! Os amigos que você ajudou vieram!');
      for (const a of lista) {
        sc.sparkle(40 + Math.random() * 80, 60 + Math.random() * 40, ARCO);
        await WorldAPI.say(a.name, a.t, { sprite: a.sprite });
      }
    }
    if (P.flags.convite_chuvisca) await WorldAPI.hero('Meu convite pra brincar ainda vale, Rainha!');
    await WorldAPI.pipoca(lista.length >= 5 ? 'Viu, Rainha? Todo mundo quer ser seu amigo!' : 'Rainha, a gente quer ser seu amigo também!');
  }

  function lutaFinal(G) {
    const push0 = Engine.push;
    Engine.push = function (s) {
      if (s && s.enemies && s.enemies.some(o => o.type === 'chuvisca')) { Engine.push = push0; try { patchScene(s); } catch (err) { console.error(err); } }
      return push0.apply(this, arguments);
    };
    return G.battle([{ type: 'chuvisca' }], { music: 'chuvisca', specialButtons: BOTOES, special: especial });
  }

  async function encontroRainha(G) {
    if (G.flag('final_feliz')) return;
    const C = t => G.say(chuv.name, t, chuv);
    if (!G.flag('rainha_vista')) {
      G.set('rainha_vista');
      await C('Então você chegou, {name}. Com as oito pedras.');
      await C('Veio dizer que chuva estraga tudo? Todo mundo diz!');
      await C('Pois agora ninguém terá sol. Nunca mais!');
      await G.pipoca('Ela está brava... mas parece tão triste.');
      await G.hero('A gente veio devolver as cores. Para todo mundo.');
      await C('Então venha! Eu sou a Rainha das Tempestades!');
    } else await C('Voltou? A tempestade ainda não acabou!');
    const r = await lutaFinal(G);
    if (r === 'win') await finalFeliz(G);
  }

  // ================= Final feliz =================
  // camada de efeitos por cima do mundo (arco-íris e confete)
  function fxLayer(confete) {
    const t0 = Engine.t;
    const bits = confete ? Array.from({ length: 40 }, () => ({ x: Math.random() * Engine.W, y: Math.random() * Engine.H, v: 0.3 + Math.random() * 0.6, c: ARCO[(Math.random() * ARCO.length) | 0], p: Math.random() * 6 })) : [];
    const fx = {
      overlay: true, fx: true,
      update() { World.update(); },
      render(ctx) {
        const W = Engine.W, k = Math.min(1, (Engine.t - t0) / 2.5);
        ctx.save(); ctx.globalAlpha = 0.55 + 0.1 * Math.sin(Engine.t * 2);
        ARCO.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, 190, 150 - i * 5, Math.PI, Math.PI + Math.PI * k); ctx.stroke(); });
        ctx.restore();
        for (const b of bits) { b.y += b.v; b.x += Math.sin(Engine.t * 2 + b.p) * 0.4; if (b.y > Engine.H) b.y = 10; ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
      },
    };
    Engine.push(fx);
    return () => { const i = Engine.scenes.indexOf(fx); if (i >= 0) Engine.scenes.splice(i, 1); };
  }
  const tempNpc = (id, sprite, name, x, y) => ({ kind: 'npc', id, sprite, name, x, y, px: x * 16, py: y * 16, dir: 'down', anim: 0, solid: true, fixed: true });
  async function esperaFade(G) { for (let i = 0; i < 40 && G.world.fade; i++) await G.wait(0.05); G.world.busy = true; }

  async function finalFeliz(G) {
    const w = G.world; w.busy = true;
    G.removeNpc('chuvisca_trono');
    w.ents.push(tempNpc('chuv_feliz', 'chuvisca', chuv.name, 11, 3));
    await G.wait(0.4);
    const C = t => G.say(chuv.name, t, chuv);
    await C('Eu ainda posso... ser amiga de alguém?');
    await G.hero('Já é. Minha amiga, e de todo mundo.');
    await C('Então tome. O Elmo da Aurora guardava o nascer do sol.');
    G.flash('#fff6c0'); G.sfx('levelup');
    await G.give(Data.makeEquip('elmo', 'sol', { name: 'Elmo da Aurora', rarity: 4, unique: true, perk: 'star' }));
    // as cores voltam por inteiro
    G.set('final_feliz'); w.redrawTile(0, 0);
    G.shake(6); G.flash('#ffffff');
    await UI.gotItem('O Sol voltou inteiro!', UI.icon('sol'), '#ffd84a', 'Luzaria recuperou todas as cores.');
    // o primeiro arco-íris
    const fim = fxLayer(false);
    for (let i = 0; i < 30; i++) { Gfx.Particles.add({ x: 140 + Math.random() * 100, y: 40 + Math.random() * 20, vy: 1.4 + Math.random(), life: 40, size: 1, color: i % 2 ? '#9ae8ff' : '#ffffff' }); if (i % 3 === 0) await G.wait(0.05); }
    await G.wait(1.2);
    await G.pipoca('Sol e chuva juntos... Olhem o céu!');
    await C('Isso... fui eu? Eu e o sol, juntos?');
    await G.pipoca('O primeiro arco-íris de Luzaria!');
    await G.hero('Viu? A chuva não estraga nada. Ela completa!');
    await C('Tem festa lá embaixo? Eu... posso ir?');
    await G.hero('Você é a convidada especial!');
    fim();
    G.save();
    await festa(G);
  }

  async function festa(G) {
    await G.warp('vale:0,0', 11, 7, 'up');
    await esperaFade(G);
    const w = G.world;
    const fim = fxLayer(true);
    w.banner = { text: 'Festa do Arco-Íris!', t: 0 };
    G.sfx('levelup');
    await G.wait(1.0);
    await G.say(vovo.name, '{name}! Você trouxe o sol e uma amiga nova!', vovo);
    await G.say(chuv.name, 'Oi... Eu trouxe chuva. Pode?', chuv);
    await G.say(vovo.name, 'Pode e deve! Minhas flores estavam com sede.', vovo);
    // a Chuvisca rega as flores
    for (let i = 0; i < 40; i++) { Gfx.Particles.add({ x: 7 * 16 + Math.random() * 64, y: 6 * 16 + 8, vy: 1.2 + Math.random(), life: 28, size: 1, color: i % 2 ? '#8ac8f0' : '#ffffff' }); if (i % 4 === 0) { G.sfx('talk'); await G.wait(0.06); } }
    const FLORES = [[8, 8], [9, 8], [10, 8], [9, 9], [11, 9]];
    for (const [x, y] of FLORES) { if (w.map[y][x] === '.') { w.map[y][x] = 'f'; } sparkle(x, y, 8, ARCO); }
    sync(G); w.redrawTile(0, 0); G.sfx('star');
    await G.pipoca('As flores cresceram num piscar de olhos!');
    await G.say(princesa.name, 'Sol e chuva juntos. Agora Luzaria está completa.', princesa);
    G.sfx('sneeze'); Gfx.Particles.burst(w.player.px + 8, w.player.py, 30, { colors: ['#fff4c0', '#ffe080', '#ffffff'], speed: 2, g: 0.08, life: 40, size: 2 });
    await G.pipoca('Atchim! Desculpa, é pipoca de felicidade!');
    await G.say(vovo.name, 'Venha, querid{o|a}. O Espelho quer ver você.', vovo);
    fim();
    await G.warp('casa_vovo:0,0', 15, 4, 'up');
    await esperaFade(G);
    await G.wait(0.4);
    G.flash('#ffffff'); G.sfx('magic');
    await G.say(esp.name, 'Agora eu sei quem você é.', esp);
    await G.say(esp.name, 'Você é {o herói|a heroína} das cores, {name}.', esp);
    await G.say(esp.name, 'E por dentro, você brilha mais que o sol.', esp);
    await creditos();
    G.world.busy = true;
    G.set('zerou'); G.heal(); G.save();
    await G.pipoca('E agora? Ainda tem segredos pelo mundo todo!');
    await G.pipoca('Vamos explorar, {name}? Eu vou junto!');
    G.world.busy = false;
  }

  // ---------- Créditos ----------
  function creditos() {
    return new Promise(res => {
      const P = Game.p, W = Engine.W, H = Engine.H;
      const min = Math.floor((P.playTime || 0) / 60), hh = Math.floor(min / 60), mm = min % 60;
      const L = [
        ['Luzaria e as Pedras do Sol', '#ffd84a'], [''], [''],
        ['Criado por', '#c8b8f0'], ['Thiago Rocha', '#ffffff'], [''],
        ['Estrelando', '#c8b8f0'], [UI.fmt('{name}, {o herói|a heroína} das cores'), '#ffffff'], ['Pipoca, o dragãozinho valente', '#ffffff'], ['Rainha Chuvisca, amiga de todos', '#ffffff'], [''],
        ['Com', '#c8b8f0'], ['Vovó Ventania e Dona Cocó', '#ffffff'], ['Prof. Gugu, Sami e o Iéti Fofão', '#ffffff'], ['Dra. Coruja, Nuvenzinha e a Princesa Nuvem', '#ffffff'], ['e todos os bichinhos de Luzaria', '#ffffff'], [''],
        ['Amigos que você ajudou: ' + amigosDe(P).length, '#9aff8a'], ['Tempo de aventura: ' + hh + 'h ' + (mm < 10 ? '0' : '') + mm + 'min', '#9ae8ff'], [''], [''],
        ['Para todas as crianças corajosas', '#ff9ac8'], [''], [''],
        ['Fim', '#ffd84a'], ['...ou só o começo?', '#ffffff'],
      ];
      const GAP = 16, total = L.length * GAP;
      const stars = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6 }));
      const sc = {
        y: H + 4, t: 0, done: false,
        touchRole() { return 'tap'; },
        update() {
          this.t++;
          const fast = Input.held('a') || Input.held('b');
          if (Input.anyTap()) this.boost = 60;
          if (this.boost > 0) this.boost--;
          this.y -= (fast || this.boost > 0) ? 1.6 : 0.4;
          const fimY = H / 2 - total + GAP; // a última linha para no meio da tela
          if (this.y < fimY) { this.y = fimY; this.hold = (this.hold || 0) + 1; }
          if (this.hold > 200 && !this.done) {
            this.done = true;
            const i = Engine.scenes.indexOf(sc); if (i >= 0) { if (i === Engine.scenes.length - 1) Engine.pop(); else Engine.scenes.splice(i, 1); }
            res();
          }
        },
        render(ctx) {
          const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1440'); g.addColorStop(1, '#5a3a7a');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          for (const s of stars) { ctx.fillStyle = Math.sin(Engine.t * 2 + s.p) > 0.3 ? '#ffffff' : '#8a80b0'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); }
          ctx.save(); ctx.globalAlpha = 0.5;
          ARCO.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H + 40, 170 - i * 3, Math.PI, 2 * Math.PI); ctx.stroke(); });
          ctx.restore();
          L.forEach(([txt, col], i) => { const y = Math.round(this.y + i * GAP); if (!txt || y < -12 || y > H) return; Font.drawCentered(ctx, txt, W / 2, y, col || '#fff', '#241a30'); });
        },
      };
      Audio.play('ceu');
      Engine.push(sc);
    });
  }

  // ================= Festa no Ninho do Sol e Espelho (pós-jogo) =================
  const FESTA = [
    { id: 'chuv_vale', ...chuv, x: 12, y: 8, if: P => P.flags.final_feliz, talk: async G => {
      await G.say(chuv.name, 'Agora eu rego as flores todo dia. Elas adoram!', chuv);
      await G.say(chuv.name, 'Quando eu chover, procure o arco-íris. É a gente!', chuv);
    } },
    { id: 'princesa_vale', ...princesa, x: 7, y: 5, if: P => P.flags.final_feliz, talk: async G => {
      await G.say(princesa.name, 'O céu nunca esteve tão bonito. Obrigada, {name}!', princesa);
    } },
    { id: 'nuv_vale', ...nuv, x: 9, y: 4, if: P => P.flags.final_feliz, talk: async G => {
      await G.say(nuv.name, 'Eu brinquei de pega-pega com a Rainha! Ela é rápida!', nuv);
    } },
    { id: 'vovo_vale', ...vovo, x: 14, y: 4, if: P => P.flags.final_feliz && !P.flags.zerou, talk: async G => {
      await G.say(vovo.name, 'Que festa linda! Nunca vi tantas cores.', vovo);
    } },
    { id: 'raposa_vale', name: 'Raposinha', sprite: 'raposa', x: 2, y: 9, if: P => P.flags.final_feliz && P.flags.raposa_amiga, talk: async G => {
      await G.say('Raposinha', 'Lembra da maçã? Foi o começo de tudo!', { sprite: 'raposa' });
    } },
    { id: 'ieti_vale', name: 'Iéti Fofão', sprite: 'ieti', x: 16, y: 5, if: P => P.flags.final_feliz && P.flags.ieti_corajoso, talk: async G => {
      await G.say('Iéti Fofão', 'Desci da montanha só pra dançar! Olha meu cachecol!', { sprite: 'ieti' });
    } },
    { id: 'golen_vale', name: 'Golenzinho', sprite: 'golenzinho', x: 20, y: 9, if: P => P.flags.final_feliz && P.flags.golen_amigo, talk: async G => {
      await G.say('Golenzinho', 'Tlim! Meu coração de cristal brilha em sete cores!', { sprite: 'golenzinho' });
    } },
    { id: 'sami_vale', name: 'Sami', sprite: 'sami', x: 8, y: 10, if: P => P.flags.final_feliz && P.flags.sami_done, talk: async G => {
      await G.say('Sami', 'Trouxe uma semente da minha flor. Vou plantar aqui!', { sprite: 'sami' });
    } },
    { id: 'gugu_vale', name: 'Prof. Gugu', sprite: 'sapo_gugu', x: 6, y: 11, if: P => P.flags.final_feliz && P.flags.quest_livros_done, talk: async G => {
      await G.say('Prof. Gugu', 'Vou escrever um livro sobre você. Capítulo um: coragem!', { sprite: 'sapo_gugu' });
    } },
    { id: 'viajante_torre', ...viajante, x: 21, y: 8, if: P => P.flags.zerou, talk: async G => {
      await G.say(viajante.name, 'Dizem que uma Torre apareceu no Vale...', viajante);
      await G.say(viajante.name, 'Dizem que só os mais corajosos chegam lá em cima.', viajante);
    } },
  ];
  if (window.SCREENS) {
    const vale = SCREENS['vale:0,0'];
    if (vale && !vale._r9) { vale._r9 = true; vale.npcs = (vale.npcs || []).concat(FESTA); }
    const casa = SCREENS['casa_vovo:0,0'];
    const e = casa && (casa.npcs || []).find(n => n.id === 'espelho');
    if (e && !e._r9) {
      e._r9 = true; const t0 = e.talk;
      e.talk = async (G, n) => {
        if (!G.flag('final_feliz')) return t0(G, n);
        await G.say(esp.name, 'Agora eu sei quem você é.', esp);
        await G.say(esp.name, 'Você é {o herói|a heroína} de Luzaria. Para sempre!', esp);
      };
    }
  }
})();
