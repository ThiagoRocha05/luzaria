// Região 8: Grutas de Cristal + Vila Toca Funda + masmorra Mina das Mil Cores.
(function () {
  const mae = { name: 'Toupeira Mãe', sprite: 'toupeira_mae' };
  const oculos = { name: 'Toupeira Óculos', sprite: 'toupeira' };
  const coruja = { name: 'Dra. Coruja', sprite: 'cientista_coruja' };
  const golen = { name: 'Golenzinho Trincado', sprite: 'golenzinho' };
  const golem = { name: 'Golem de Cristal', sprite: 'golem_cristal' };
  const chuv = { name: 'Rainha Chuvisca', sprite: 'chuvisca' };
  const vaga = { name: 'Vagalume Assistente', sprite: 'vagalume_azul' };
  const guia = { name: 'Guia das Alturas', look: { skin: 1, hairColor: 6, cloth: 3, hair: 'coque' } };
  const ARCO = ['#ff6a6a', '#ffb04a', '#ffe04a', '#9aff8a', '#8ae8ff', '#c8a0ff', '#ff9ac8'];
  const VAGAS = ['vaga_a', 'vaga_b', 'vaga_c'];
  const vagasAchados = P => VAGAS.filter(v => P.flags[v]).length;
  const sparkle = (x, y, n = 24, colors = ['#8ae8ff', '#c8a0ff', '#ff9ac8', '#ffffff']) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 14, n, { colors, speed: 1.8, g: -0.02, life: 45, size: 2 });
  // tiles animados (água) leem scr.map para as bordas: troca a tela atual por uma cópia com o mapa novo
  const sync = G => { G.world.scr = Object.assign(Object.create(Object.getPrototypeOf(G.world.scr)), G.world.scr, { map: G.world.map.map(r => r.join('')) }); };
  const open = (G, list, ch = ',') => { for (const [x, y] of list) G.world.map[y][x] = ch; sync(G); G.world.redrawTile(0, 0); };
  const litAll = w => w.ents.filter(e => e.kind === 'torch').every(t => t.lit);
  const setLit = w => w.ents.forEach(e => { if (e.kind === 'torch') e.lit = true; });
  const crystalsLit = w => { const c = w.ents.filter(e => e.kind === 'crystal'); return c.length > 0 && c.every(e => e.lit); };
  const platesOn = w => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed);
  // guarda a posição inicial das peças, para o botão de recomeçar
  // (lê do mapa original, então funciona mesmo se a criança já empurrou algo)
  const markHome = w => {
    const S = SCREENS[w.scr.id], at = S.at || {}, homes = [];
    S.map.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch === 'b' || ch === 'B') homes.push([x, y]); }));
    w.ents.filter(e => e.kind === 'block').forEach((b, i) => { if (homes[i]) b.h0 = { x: homes[i][0], y: homes[i][1] }; });
    w.ents.filter(e => e.kind === 'mirror').forEach(m => { m.h0 = { orient: (at[m.x + ',' + m.y] || {}).orient || '/' }; });
  };
  const resetPieces = w => {
    const pl = w.player;
    if (!w.ents.some(e => e.h0)) markHome(w);
    w.ents.forEach(e => {
      if (!e.h0) return;
      if (e.kind === 'mirror') e.orient = e.h0.orient;
      if (e.kind === 'block' && !(pl.x === e.h0.x && pl.y === e.h0.y)) { e.x = e.h0.x; e.y = e.h0.y; e.px = e.x * 16; e.py = e.y * 16; }
    });
    w.checkPlates(); w.computeBeam();
  };
  // deixa a sala como resolvida: espelhos na posição certa, peças fora do caminho, gelo derretido
  const applySolved = (w, sol) => {
    for (const k in (sol.mirrors || {})) { const [x, y] = k.split(',').map(Number); const m = w.ents.find(e => e.kind === 'mirror' && e.x === x && e.y === y); if (m) m.orient = sol.mirrors[k]; }
    (sol.blocks || []).forEach(([x, y, nx, ny]) => { const b = w.ents.find(e => e.kind === 'block' && e.x === x && e.y === y); if (b) { b.x = nx; b.y = ny; b.px = nx * 16; b.py = ny * 16; } });
    (sol.ice || []).forEach(([x, y]) => { const i = w.ents.find(e => e.kind === 'ice' && e.x === x && e.y === y); if (i) w.ents.splice(w.ents.indexOf(i), 1); });
    w.checkPlates(); w.computeBeam();
  };
  // alavanca de recomeçar: se estiver ligada, devolve tudo ao lugar
  const resetLever = (w, msg) => {
    const lv = w.ents.find(e => e.kind === 'lever');
    if (!lv || !lv.on) return false;
    lv.on = false; resetPieces(w);
    w.run(async G2 => { G2.sfx('back'); await G2.pipoca(msg || 'Tudo voltou pro lugar! Vamos tentar de novo.'); });
    return true;
  };

  // ---------- Música própria das grutas (só se ainda não existir) ----------
  if (window.SONGS && !SONGS.grutas) SONGS.grutas = {
    bpm: 100,
    tracks: [
      { type: 'triangle', vol: 0.16, n: [
        'E5 - B4 - G5 - F#5 E5', 'D5 - - - B4 - . .', 'C5 - E5 - A5 - G5 E5', 'F#5 - - - . . . .',
        'E5 - G5 - B5 - A5 G5', 'F#5 - D5 - B4 - D5 -', 'E5 - - - B4 - G4 -', 'A4 - - - . . . .',
        'C5 - E5 - G5 - E5 -', 'D5 - F#5 - A5 - F#5 -', 'B4 - D5 - G5 - D5 -', 'E5 - - - D5 C5 B4 -',
        'A4 - C5 - E5 - C5 -', 'B4 - D5 - F#5 - D5 -', 'E5 - G5 - B5 - G5 -', 'E5 - - - . . . .'].join(' ') },
      { type: 'triangle', vol: 0.2, n: [
        'E2 . E3 . E2 . B2 .', 'G2 . G3 . G2 . D2 .', 'A2 . A3 . A2 . E2 .', 'D2 . D3 . D2 . A2 .',
        'E2 . E3 . E2 . B2 .', 'B2 . B3 . B2 . F#2 .', 'E2 . E3 . E2 . B2 .', 'A2 . A3 . A2 . E2 .',
        'C2 . C3 . C2 . G2 .', 'D2 . D3 . D2 . A2 .', 'G2 . G3 . G2 . D2 .', 'E2 . E3 . E2 . B2 .',
        'A2 . A3 . A2 . E2 .', 'B2 . B3 . B2 . F#2 .', 'E2 . E3 . E2 . B2 .', 'E2 . E3 . E2 . . .'].join(' ') },
    ],
    drums: 'k...s...'.repeat(16),
  };
  const MUS = window.SONGS && SONGS.grutas ? 'grutas' : 'caverna';

  // ---------- Inimigos e chefe ----------
  if (Data.ENEMIES) Object.assign(Data.ENEMIES, {
    toupeira_cristal: { name: 'Toupeira de Cristal', elem: 'planta', lvl: 37, hp: 1.1, atk: 1.0, def: 1.3, agi: 5, ai: ['shell'], region: 8 },
    aranha_cristal: { name: 'Aranha de Cristal', elem: 'agua', lvl: 38, hp: 1.0, atk: 1.05, def: 1.0, agi: 10, ai: ['poison'], region: 8 },
    vagalume_azul: { name: 'Vagalume Azul', elem: 'fogo', lvl: 38, hp: 0.9, atk: 1.0, def: 0.9, agi: 13, ai: ['evasive'], region: 8 },
    golenzinho: { name: 'Golenzinho', elem: 'agua', lvl: 40, hp: 1.3, atk: 1.15, def: 1.25, agi: 3, ai: ['charge'], region: 8 },
    golem_cristal: { name: 'Golem de Cristal', elem: 'fogo', lvl: 43, hp: 3.1, atk: 1.05, def: 1.1, agi: 6, ai: ['boss_golem'], boss: true, region: 8 },
  });

  // Golem de Cristal: a cada turno troca de cor (fogo, água ou planta).
  // Só o elemento que vence a cor atual dá dano completo; o resto mal arranha o cristal.
  const COR = {
    fogo: { nome: 'VERMELHO', dica: 'Água apaga fogo!', cores: ['#ff6a3a', '#ffb04a', '#ffffff'] },
    agua: { nome: 'AZUL', dica: 'Planta bebe água!', cores: ['#4aa8ff', '#9ad8ff', '#ffffff'] },
    planta: { nome: 'VERDE', dica: 'Fogo queima planta!', cores: ['#5ad04a', '#9aff8a', '#ffffff'] },
  };
  let golemCor = 'fogo';
  // o desenho do golem aceita a cor como terceiro parâmetro; a batalha só passa humor para a Chuvisca
  if (window.Creatures && Creatures.battle && !Creatures._golemCor) {
    Creatures._golemCor = true;
    const cb = Creatures.battle;
    Creatures.battle = function (id, frame, mood) { if (id === 'golem_cristal' && !mood) mood = golemCor; return cb.call(this, id, frame, mood); };
  }
  function patchGolemScene(sc) {
    const e = sc.enemies.find(o => o.type === 'golem_cristal');
    if (!e) return;
    golemCor = 'fogo'; e.mood = 'fogo'; e.elem = 'fogo';
    const dmg0 = sc.damageEnemy;
    sc.damageEnemy = function (t, dmg, crit, mult) {
      if (t === e) { t.resisted = !(mult > 1); if (t.resisted) dmg = Math.max(1, Math.round(dmg * 0.15)); }
      return dmg0.call(this, t, dmg, crit, mult);
    };
    const hit0 = sc.onHit;
    sc.onHit = async t => {
      if (hit0) await hit0(t);
      if (t !== e || e.dead || !e.resisted) return;
      e.resisted = false;
      if (e.toldAt === e.turns) return;
      e.toldAt = e.turns;
      await sc.say(`O cristal ${COR[e.mood].nome} quase não sentiu! ${COR[e.mood].dica}`);
    };
  }
  if (window.Battle && window.Engine && !Battle._golemCor) {
    Battle._golemCor = true;
    const st0 = Battle.start;
    Battle.start = function (list, opts) {
      if ((list || []).some(o => (o && o.type) === 'golem_cristal' || o === 'golem_cristal')) {
        const push0 = Engine.push;
        Engine.push = function (sc) {
          if (sc && sc.enemies && sc.enemies.some(o => o.type === 'golem_cristal')) { Engine.push = push0; try { patchGolemScene(sc); } catch (err) { console.error(err); } }
          return push0.apply(this, arguments);
        };
      }
      return st0.apply(this, arguments);
    };
  }
  if (window.Bosses) Bosses.boss_golem = async (sc, e) => {
    if (e.charging) {
      e.charging = false;
      Audio.sfx('light'); Engine.flash = 0.6; Engine.flashColor = COR[e.mood].cores[1];
      await sc.say('O Golem soltou um brilhão de cristal!');
      await sc.enemyHit(e, 2.1, 'BRILHÃO');
      if (sc.hero.defending && Game.p.hp > 0) await sc.say('O escudo segurou o brilho!');
    } else if (e.turns % 4 === 3) {
      e.charging = true; Audio.sfx('magic');
      await sc.say('O Golem está juntando luz! Defenda!');
    } else {
      if (!e.cracked && e.hp < e.maxhp * 0.5) { e.cracked = true; await sc.say('Crec! A névoa está rachando no peito dele!'); }
      await sc.enemyHit(e, 1, { fogo: 'SOCO QUENTE', agua: 'SOCO MOLHADO', planta: 'SOCO DE MUSGO' }[e.mood]);
    }
    if (Game.p.hp <= 0 || e.dead) return;
    // troca de cor no fim do turno: a criança vê a cor nova antes de escolher
    const outras = ['fogo', 'agua', 'planta'].filter(c => c !== e.mood);
    const nova = outras[Math.random() < 0.5 ? 0 : 1];
    e.mood = nova; e.elem = nova; golemCor = nova;
    Audio.sfx('star'); sc.poof(e, COR[nova].cores);
    await sc.say(`Golem ficou ${COR[nova].nome}! ${COR[nova].dica}`);
  };

  // Vagalume assistente perdido (missão da Dra. Coruja): cada um tem a sua fala
  const vagalume = (id, x, y, fala) => ({
    id, x, y, ...vaga, kind: 'npc',
    if: P => P.flags.quest_vagas && !P.flags[id],
    talk: async G => {
      G.sfx('star'); G.set(id); sparkle(x, y, 16, ['#8ae8ff', '#ffffff', '#5ac8ff']); G.removeNpc(id);
      await G.say(vaga.name, fala, vaga);
      const k = vagasAchados(G.p);
      await G.say(null, k < 3 ? `Vagalumes encontrados: ${k} de 3.` : 'Achou os 3 vagalumes! Volte à Dra. Coruja.', { color: '#5ac8ff' });
    },
  });

  // ==== TELAS (continua abaixo) ====
  registerRegion({
    id: 'grutas', num: 8, name: 'Grutas de Cristal', biome: 'grutas', music: MUS,
    objective: P => {
      if (P.flags.arco_iris) return window.SCREENS && SCREENS['ceu:0,0'] ? 'Atravesse a ponte de arco-íris rumo ao Castelo das Nuvens.' : 'A ponte de arco-íris apareceu! Em breve: Castelo das Nuvens.';
      if (P.flags.pedra8) return 'Pegue o atalho do Trono de volta ao Salão do Arco-íris.';
      if (P.flags.mina_entrou) return 'Ache o Golem de Cristal no fundo da Mina das Mil Cores.';
      if (P.flags.grutas_acesa) return 'Atravesse o Lago Escuro e entre na mina, no Salão do Arco-íris.';
      return 'Na Galeria dos Espelhos, acenda os três cristais.';
    },
  }, {
    // ---------------- Entrada ----------------
    'grutas:0,0': {
      name: 'Boca da Gruta', seed: 801,
      // volta para o oeste: a tela dos Picos que aponta para cá (descoberta em tempo de jogo)
      exits: { get w() { const S = window.SCREENS; if (!S) return undefined; for (const k in S) if (S[k].exits && S[k].exits.e === 'grutas:0,0') return k; return undefined; } },
      map: [
        '########################',
        '#T...~~~.....###..###T.#',
        '#....~~~.....#C#..#C#..#',
        '#..T..~......#k#..#I#..#',
        '#......................#',
        '........................',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        '#....o..........o......#',
        '#..~~~.......T.......$.#',
        '#.~~~~~...........o....#',
        '#T.~~~.......T........T#',
        '########################',
      ],
      at: {
        '14,2': { loot: () => Data.makeEquip('braceletes', 'sol', { rarity: 3, perk: 'lucky', name: 'Braceletes Brilho-Geodo' }) },
        '19,2': { loot: () => Data.makeEquip('escudo', 'cristal', { rarity: 2, elem: 'agua' }) },
        '21,9': { item: 'cristal' },
      },
      enemies: [{ type: 'toupeira_cristal', x: 9, y: 9 }, { type: 'vagalume_azul', x: 17, y: 3 }, { type: 'aranha_cristal', x: 20, y: 10, lvl: 38 }, { type: 'cobra_quartzo', x: 5, y: 5, lvl: 38 }],
      onEnter: async G => {
        if (G.flag('grutas_entrou')) return;
        G.set('grutas_entrou');
        await G.pipoca('Uaaau! As paredes brilham que nem doce de vidro!');
        await G.pipoca('E faz eco aqui! Eco... eco... hihi.');
        await G.pipoca('Aquele baú atrás do gelo? Meu fogo resolve!');
      },
      hint: 'Gelo na frente de um baú. Fogo! E aquela parede rachada...',
    },

    // ---------------- Vila Toca Funda ----------------
    'grutas:1,0': {
      name: 'Vila Toca Funda', music: 'vila', safe: true, seed: 811,
      map: [
        '########################',
        '#T.....#.#......HHHHH..#',
        '#......#k#......HHHHH..#',
        '#...............HHHHH..#',
        '#................D.....#',
        '........................',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '.......S......F.........',
        '#..~~~.........o.......#',
        '#..~~~..............T..#',
        '#..........o...........#',
        '#T...................T.#',
        '########################',
      ],
      roofs: [280],
      at: { '7,7': { text: 'Vila Toca Funda. Casa grande: Laboratório da Dra. Coruja. Leste: Galeria dos Espelhos.' } },
      warps: [
        { x: 17, y: 4, to: 'lab_coruja:0,0', tx: 11, ty: 11, dir: 'up' },
        { x: 8, y: 1, to: 'grutas_cofre:0,0', tx: 11, ty: 10, dir: 'up' },
      ],
      deco: [{ type: 'stall', x: 5, y: 10 }, { type: 'barrel', x: 13, y: 10 }, { type: 'pot', x: 19, y: 5 }, { type: 'pot', x: 6, y: 3 }],
      hint: 'A Dra. Coruja mora na casa grande. A parede rachada guarda algo.',
      npcs: [
        { id: 'toupeira_mae', ...mae, x: 5, y: 11, fixed: true, talk: async G => {
          if (G.flag('pedra8')) await G.say(mae.name, 'As grutas brilham de novo! Que lindo, filhote!', mae);
          else if (G.p.abilities.quebrar && !G.flag('chest:grutas_cofre:0,0:11,2')) await G.say(mae.name, 'Braços de cristal! Vá ver o cofre do vovô, querid{o|a}!', mae);
          else if (!G.flag('mae_oi')) {
            G.set('mae_oi');
            await G.say(mae.name, 'Bem-vind{o|a} à Toca Funda, querid{o|a}! Cavamos com amor.', mae);
            await G.say(mae.name, 'Meu vovô escondeu um cofre atrás daquela parede rachada.', mae);
            await G.say(mae.name, 'Só braços fortes de cristal quebram aquilo.', mae);
          } else await G.say(mae.name, 'Minhoca frita? Brincadeira! Tenho pão de mel.', mae);
          await G.shop(['pao', 'pocao', 'antidoto', 'pena']);
        } },
        { id: 'toupeira_oculos', ...oculos, x: 12, y: 8, wander: true, talk: async G => {
          if (G.flag('pedra8')) {
            await G.say(oculos.name, 'As cores voltaram! Ou eu limpei os óculos?', oculos);
            await G.pipoca('As cores voltaram de verdade!');
            await G.say(oculos.name, 'Que bom, Dona Fonte. Digo... Pipoca!', oculos);
            return;
          }
          const n = (G.p.flags.oculos_n || 0) % 3; G.set('oculos_n', (G.p.flags.oculos_n || 0) + 1);
          if (n === 0) {
            await G.say(oculos.name, 'Oi, Dona Pedra! Bonito chapéu!', oculos);
            await G.hero('Eu não sou uma pedra!');
            await G.say(oculos.name, 'Não? Então é uma minhoca gigante! Prazer!', oculos);
          } else if (n === 1) {
            await G.say(oculos.name, 'Que galinha laranja mais fofinha!', oculos);
            await G.pipoca('GALINHA?! Eu sou um DRAGÃO!');
            await G.say(oculos.name, 'Um dragão-galinha! Raríssimo! Vou anotar.', oculos);
          } else {
            await G.say(oculos.name, 'Meus óculos são ótimos. Enxergo tudo!', oculos);
            await G.say(oculos.name, 'Bom dia, Seu Barril. Bom dia, Dona Parede.', oculos);
            await G.pipoca('Ele está dando bom dia pra parede...');
          }
        } },
      ],
    },
    'lab_coruja:0,0': {
      name: 'Laboratório da Dra. Coruja', biome: 'casa', music: 'vila', safe: true,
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
      warps: [{ x: 11, y: 12, to: 'grutas:1,0', tx: 17, ty: 5, dir: 'down' }],
      deco: [{ type: 'shelf', x: 7, y: 3 }, { type: 'shelf', x: 16, y: 3 }, { type: 'table', x: 13, y: 7 }, { type: 'pot', x: 7, y: 10 }, { type: 'barrel', x: 16, y: 10 }],
      npcs: [
        { id: 'coruja', ...coruja, x: 10, y: 4, talk: async G => {
          const P = G.p;
          if (!P.flags.coruja_oi) {
            G.set('coruja_oi');
            await G.say(coruja.name, 'Huu-huu! Ciência! Bem-vind{o|a} ao meu laboratório!', coruja);
            await G.say(coruja.name, 'Estudo cristais cantores. Eles acendem com luz de sol.', coruja);
            await G.pipoca('Igual aos espelhos do deserto!');
          }
          if (P.flags.quest_vagas_done) await G.say(coruja.name, 'Huu! Meus assistentes brilham de alegria!', coruja);
          else if (!P.flags.quest_vagas) {
            await G.say(coruja.name, 'Mas sem luz não há ciência. Meus 3 vagalumes fugiram!', coruja);
            await G.say(coruja.name, 'Eles adoram lugares escuros e água parada.', coruja);
            const c = await G.choice('Procurar os vagalumes da Dra. Coruja?', [{ label: 'Eu procuro!', icon: 'coracao', hue: 200 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_vagas'); G.kind(1); await G.say(coruja.name, 'Excelente! Hipótese: eles estão no escuro. Huu!', coruja); }
            else await G.say(coruja.name, 'Tudo bem. A ciência sabe esperar.', coruja);
          } else if (vagasAchados(P) < 3) {
            await G.say(coruja.name, `Já voltaram ${vagasAchados(P)} de 3. Continue a pesquisa!`, coruja);
            await G.say(coruja.name, 'Galeria escura, lago escuro, lago que canta...', coruja);
          } else {
            G.set('quest_vagas_done'); G.kind(1); sparkle(10, 3, 30, ['#8ae8ff', '#ffffff', '#5ac8ff']);
            await G.say(coruja.name, 'Todos de volta! Experimento concluído com sucesso!', coruja);
            await G.say(coruja.name, 'Inventei isto com a luz deles. É seu!', coruja);
            await G.give(Data.makeEquip('elmo', 'sol', { rarity: 3, perk: 'star', elem: 'sol', name: 'Elmo Lanterna-Azul' }));
          }
          if (!P.flags.pedra8 && P.flags.coruja_oi) await G.say(coruja.name, 'Dica científica: o Golem da mina muda de cor!', coruja);
          const c = await G.choice('', [{ label: 'Melhorar armadura', icon: 'cristal', hue: 200 }, { label: 'Tchau, Doutora!', icon: 'coracao', hue: 330 }]);
          if (c === 0) await G.forge();
        } },
      ],
    },
    'grutas_cofre:0,0': {
      name: 'Cofre do Vovô Toupeira', seed: 815, safe: true, respawn: false,
      map: [
        '########################',
        '########################',
        '#######T...C....T#######',
        '#######..........#######',
        '#######.C......C.#######',
        '#######..........#######',
        '#######..$....$..#######',
        '#######....S.....#######',
        '#######T...$....T#######',
        '#######..........#######',
        '#######...,,,....#######',
        '###########,############',
        '###########,############',
      ],
      at: {
        '11,2': { big: true, loot: () => Data.makeEquip('arma', 'sol', { type: 'martelo', rarity: 3, perk: 'crit', elem: 'planta', name: 'Martelo Quebra-Geodo' }) },
        '8,4': { loot: () => Data.makeEquip('botas', 'sol', { rarity: 3, perk: 'regen', name: 'Botas Pé-de-Toupeira' }) },
        '15,4': { loot: () => 'pena' },
        '9,6': { item: 'cristal' }, '14,6': { item: 'cristal' }, '11,8': { item: 'cristal' },
        '11,7': { text: 'Cofre do Vovô Toupeira. Quem quebrou a parede merece tudo isto!' },
      },
      warps: [{ x: 11, y: 12, to: 'grutas:1,0', tx: 8, ty: 3, dir: 'down' }],
      onEnter: async G => {
        if (G.flag('cofre_visto')) return;
        G.set('cofre_visto'); sparkle(11, 5, 40, ARCO);
        await G.pipoca('Um cofre secreto! Três baús e cristais pelo chão!');
        await G.pipoca('O vovô toupeira era rico de brilho!');
      },
    },

    // ---------------- Galeria dos Espelhos (puzzle combinado + momento uau) ----------------
    'grutas:2,0': {
      name: 'Galeria dos Espelhos', seed: 821,
      // escura até a criança ligar os três cristais
      get dark() { return !(window.Game && Game.p && Game.p.flags.grutas_acesa); },
      map: [
        '########################',
        '#......................#',
        '#.Z..B...M...Z.I...M...#',
        '#......................#',
        '#.S...R..*......R..*.L.#',
        '.......................#',
        ',,,,,,,,,,,,,,,,,,,,,,,#',
        '.......................#',
        '#.....R.....M..b...*...#',
        '#.....................T#',
        '#.Z.........M........R.#',
        '#T.....................#',
        '########################',
      ],
      at: {
        '2,2': { dir: 'right' }, '13,2': { dir: 'right' }, '2,10': { dir: 'right' },
        '9,2': { orient: '/' }, '19,2': { orient: '/' }, '12,10': { orient: '\\' }, '12,8': { orient: '\\' },
        '2,4': { text: 'Três raios, três cristais. Tire o que atrapalha e gire os espelhos. Alavanca: recomeçar.' },
      },
      enemies: [{ type: 'vagalume_azul', x: 22, y: 2, lvl: 38 }, { type: 'aranha_cristal', x: 17, y: 11, lvl: 39 }, { type: 'cogumelo_luz', x: 16, y: 6, lvl: 38 }],
      npcs: [vagalume('vaga_a', 22, 11, 'Pisc-pisc! Tava escuro e eu me perdi. Obrigado!')],
      puzzle: (G, w) => {
        if (resetLever(w, 'Espelhos e pedras voltaram pro lugar. De novo!')) return false;
        return crystalsLit(w);
      },
      onSolve: async G => { await caveAcende(G); },
      onEnter: async G => {
        const w = G.world; markHome(w);
        if (G.flag('solved:grutas:2,0')) {
          if (!G.flag('grutas_acesa')) G.set('grutas_acesa');
          applySolved(w, { mirrors: { '9,2': '\\', '19,2': '\\', '12,10': '/', '12,8': '/' }, blocks: [[5, 2, 5, 1], [15, 8, 15, 9]], ice: [[15, 2]] });
          setLit(w); open(G, [[23, 5], [23, 6], [23, 7]]);
          return;
        }
        if (G.flag('galeria_vista')) return;
        G.set('galeria_vista');
        await G.pipoca('Tá escuro! Ainda bem que tenho o Elmo-Lanterna.');
        await G.pipoca('Tochas apagadas! Deixa comigo: fogo nelas!');
        await G.pipoca('E a saída do leste está fechada. Os cristais!');
      },
      hint: 'Pedra e gelo bloqueiam os raios. Empurre, derreta, gire os espelhos!',
    },

    // ---------------- Lago Escuro ----------------
    'grutas:3,0': {
      name: 'Lago Escuro', seed: 831, dark: true,
      map: [
        '###########,,###########',
        '#T..R......,,......R..T#',
        '#......................#',
        '#....~~~~~~~~~~~~~~....#',
        '#....~~~~~~~~~~~~~~.o..#',
        '.....~~~~~~~~~~~~~~.....',
        ',,,,,wwwwwwwwwwwwww,,,,,',
        '.....~~~~~ww~~~~~~~.....',
        '#....~~~~~ww~~~~~~~....#',
        '##...~~~~~ww~~~~~~~..o.#',
        '#CI..~~~~,$C,~~~~~~....#',
        '##...~~~~~~~~~~~~~~...T#',
        '########################',
      ],
      at: {
        '1,10': { loot: 'equip+' },
        '11,10': { loot: () => Data.makeEquip('arma', 'cristal', { type: 'lanca', rarity: 3, elem: 'agua', perk: 'star', name: 'Lança Estalactite' }) },
        '10,10': { item: 'cristal' },
      },
      enemies: [{ type: 'aranha_cristal', x: 3, y: 3, lvl: 39 }, { type: 'vagalume_azul', x: 16, y: 2, lvl: 39 }, { type: 'golenzinho', x: 21, y: 4, lvl: 40 }, { type: 'toupeira_cristal', x: 20, y: 10, lvl: 39 }],
      npcs: [vagalume('vaga_b', 9, 10, 'Bzzz! Eu só queria ver o gelo brilhar. Vou pra casa!')],
      onEnter: async G => {
        if (G.flag('lago_visto')) return;
        G.set('lago_visto');
        await G.pipoca('Gelo fino em cima da água! Com as Botas de Gelo dá!');
        await G.pipoca('Olha uma ilhazinha lá embaixo. Brilhando!');
      },
      hint: 'As Botas de Gelo andam no gelo fino. Tem uma ilha ao sul!',
    },

    // ---------------- Lago Cantante (norte, escolha moral + coração) ----------------
    'grutas:3,-1': {
      name: 'Lago Cantante', seed: 841,
      map: [
        '########################',
        '#T.....~~~~~~~~~~.....T#',
        '#......~~~~~~~~~~......#',
        '#..###..~~~~~~~~..###..#',
        '#..#$I..~~~~~~~~..#Ck..#',
        '#..###............##...#',
        '#......................#',
        '#.....o.........o......#',
        '#......................#',
        '#..T...............T...#',
        '#..........,,..........#',
        '#T.........,,.........T#',
        '###########,,###########',
      ],
      at: {
        '4,4': { item: 'coracao' },
        '19,4': { loot: () => Data.makeEquip('peitoral', 'sol', { rarity: 3, elem: 'agua', perk: 'thorns', name: 'Couraça Geodo' }) },
      },
      enemies: [{ type: 'toupeira_cristal', x: 5, y: 9, lvl: 40 }, { type: 'aranha_cristal', x: 17, y: 7, lvl: 40 }, { type: 'vagalume_azul', x: 5, y: 2, lvl: 40 }, { type: 'cobra_quartzo', x: 11, y: 9, lvl: 40 }],
      npcs: [
        vagalume('vaga_c', 21, 1, 'Plim! O lago canta tão bonito que eu esqueci de voltar.'),
        { id: 'golen_trincado', ...golen, x: 9, y: 8, if: P => !P.flags.golen_amigo, talk: async G => {
          await G.say(golen.name, 'Tlim... tlim... meu coração de cristal rachou.', golen);
          await G.say(golen.name, 'Um cristalzinho novo consertaria. Ou um abraço bem forte.', golen);
          const tem = G.p.crystals > 0;
          const c = await G.choice('O que você faz?', [{ label: tem ? 'Dar um cristal' : 'Dar um abraço', icon: 'coracao', hue: 280 }, { label: 'Seguir viagem', icon: 'fugir', hue: 215 }]);
          if (c !== 0) { await G.say(golen.name, 'Tudo bem... vou ficar cantando baixinho aqui.', golen); return; }
          if (tem) G.p.crystals--;
          G.kind(2); G.set('golen_amigo'); G.sfx('heal'); sparkle(9, 8, 30, ARCO);
          await G.say(golen.name, 'Tlim-tlim! Inteirinho de novo! Obrigado, amig{o|a}!', golen);
          await G.say(golen.name, 'Vou na frente, pra mina. Lá eu te ajudo!', golen);
          await G.walkNpc('golen_trincado', 'dddrr', 0.22);
          G.removeNpc('golen_trincado');
          await G.pipoca('Gentileza conserta até cristal!');
        } },
      ],
      hint: 'Fogo derrete aquele gelo. Tem um coração atrás dele!',
    },

    // ---------------- Salão do Arco-íris (mina + saída leste) ----------------
    'grutas:4,0': {
      name: 'Salão do Arco-íris', seed: 851,
      map: [
        '########################',
        '########################',
        '##########D#######~~~###',
        '#T......S,,,......~~~..#',
        '#........,,,...S..~~~..#',
        '..................~~~...',
        ',,,,,,,,,,,,,,,,,,~~~,,,',
        '..................~~~...',
        '#....o............~~~..#',
        '#..T.......o......~~~.T#',
        '#.........T.......~~~..#',
        '#T...............T~~~..#',
        '########################',
      ],
      exits: { e: 'ceu:0,0' },
      at: { '15,4': { text: 'Rio Sem Fundo. Dizem que oito luzes fazem uma ponte.' }, '8,3': { text: 'Mina das Mil Cores. Lá no fundo mora um cristal que bate como coração.' } },
      warps: [{ x: 10, y: 2, to: 'mina:0,0', tx: 11, ty: 11, dir: 'up' }],
      enemies: [{ type: 'golenzinho', x: 5, y: 10, lvl: 41 }, { type: 'vagalume_azul', x: 14, y: 9, lvl: 40 }, { type: 'cogumelo_luz', x: 6, y: 5, lvl: 40 }],
      npcs: [
        { id: 'embreve_ceu', ...guia, x: 22, y: 6, if: () => !(window.SCREENS && SCREENS['ceu:0,0']), talk: async G => {
          await G.say(guia.name, 'Em breve: Castelo das Nuvens! A ponte ainda está secando.', guia);
        } },
      ],
      onEnter: async G => {
        if (G.flag('arco_iris')) { open(G, PONTE, '='); return; }
        if (G.flag('pedra8')) { await ponteArcoIris(G); return; }
        if (G.flag('salao_visto')) return;
        G.set('salao_visto');
        await G.pipoca('Um rio sem fundo! Nem pulando a gente passa.');
        await G.pipoca('Aquela porta no norte deve ser a mina.');
      },
      // a ponte de madeira ganha brilho de arco-íris (o motor não tem tile de arco-íris)
      onUpdate: (G, w) => {
        if (!G.p.flags.arco_iris || Math.random() > 0.5) return;
        const k = Math.floor(Math.random() * ARCO.length);
        Gfx.Particles.add({ x: 18 * 16 + Math.random() * 48, y: 6 * 16 + 2 + k * 2, vy: -0.15 - Math.random() * 0.2, life: 30, size: 2, color: ARCO[k] });
      },
      hint: 'A mina fica na porta ao norte. O rio fica pra depois.',
    },
  });

  // ================= Masmorra: Mina das Mil Cores =================
  const golemNpc = { id: 'golem', ...golem, x: 11, y: 5, fixed: true, talk: async G => {
    if (!G.flag('pedra8')) { await lutaGolem(G); return; }
    await G.say(golem.name, 'Bum... bum... Meu coração agora toca música.', golem);
    await G.say(golem.name, 'Obrigado por me devolver as cores, pequen{o|a}.', golem);
  } };

  registerRegion({ id: 'grutas', num: 8, name: 'Grutas de Cristal', biome: 'grutas', music: 'caverna' }, {
    'mina:0,0': {
      name: 'Mina das Mil Cores', seed: 871,
      map: [
        '###########K############',
        '#T........#,#.........T#',
        '#.........#,#..........#',
        '#..~~.....#,#.....~~...#',
        '#..~~......,......~~...#',
        '...........,............',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '...........,............',
        '#...o......,........o..#',
        '#......T...,...T.......#',
        '#..........,...........#',
        '#..........,...........#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'grutas:4,0', tx: 10, ty: 3, dir: 'down' }],
      enemies: [{ type: 'golenzinho', x: 5, y: 10, lvl: 41 }, { type: 'aranha_cristal', x: 18, y: 10, lvl: 41 }, { type: 'vagalume_azul', x: 16, y: 2, lvl: 41 }, { type: 'cobra_quartzo', x: 2, y: 6, lvl: 41 }],
      onEnter: async G => {
        if (G.flag('mina_entrou')) return;
        G.set('mina_entrou');
        await G.pipoca('Uma mina inteira de cristal! Escuta... bum, bum.');
        await G.pipoca('Parece um coração gigante batendo lá no fundo.');
        await G.pipoca('A porta do norte está trancada. Oeste ou leste?');
      },
      hint: 'A chave da porta norte está em uma das salas do lado.',
    },
    'mina:-1,0': {
      name: 'Sala das Tochas Dormidas', seed: 872, dark: true,
      map: [
        '########################',
        '#T..R.....#C#.....R...T#',
        '#.........#o#..........#',
        '#..~~..............~~..#',
        '#..~~..S...........~~..#',
        '#.......................',
        '#.......,,,,,,,,,,,,,,,,',
        '#.......................',
        '#..~~..............~~..#',
        '#..~~..............~~..#',
        '#...R..............R...#',
        '#T....................T#',
        '########################',
      ],
      at: { '11,1': { loot: 'chave' }, '7,4': { text: 'Quatro tochas dormem nos cantos. Acorde todas e o baú acorda também.' } },
      enemies: [{ type: 'aranha_cristal', x: 14, y: 9, lvl: 41 }, { type: 'vagalume_azul', x: 8, y: 3, lvl: 41 }, { type: 'cogumelo_luz', x: 3, y: 6, lvl: 41 }],
      puzzle: (G, w) => litAll(w),
      onSolve: async G => { G.sfx('puzzle'); G.shake(4); open(G, [[11, 2]]); sparkle(11, 2, 26); await G.pipoca('As quatro acordaram! A pedra do baú rolou!'); },
      onEnter: async G => { if (G.flag('solved:mina:-1,0')) { setLit(G.world); open(G, [[11, 2]]); } },
      hint: 'Tem uma tocha em cada canto da sala. Fogo em todas!',
    },
    'mina:1,0': {
      name: 'Sala do Gelo e das Pedras', seed: 873,
      map: [
        '########################',
        '#T..........#C#.......T#',
        '#...........#o#........#',
        '#.....b...........b....#',
        '#......................#',
        '..................I....#',
        ',,,,,,I................#',
        '.......................#',
        '#.S..........b.........#',
        '#............I.........#',
        '#....._.....L....._....#',
        '#T..........._........T#',
        '########################',
      ],
      at: {
        '13,1': { loot: () => Data.makeEquip('escudo', 'sol', { rarity: 3, elem: 'planta', perk: 'thorns', name: 'Escudo Prisma' }) },
        '2,8': { text: 'Três pedras, três placas. Derreta o gelo e empurre reto. Alavanca: recomeçar.' },
        '6,10': { blockOnly: true }, '18,10': { blockOnly: true }, '13,11': { blockOnly: true },
      },
      enemies: [{ type: 'toupeira_cristal', x: 20, y: 8, lvl: 41 }, { type: 'golenzinho', x: 3, y: 9, lvl: 42 }, { type: 'cobra_quartzo', x: 10, y: 4, lvl: 42 }],
      puzzle: (G, w) => {
        if (resetLever(w, 'As pedras voltaram pro começo. Tenta de novo!')) return false;
        return platesOn(w);
      },
      onSolve: async G => { G.sfx('puzzle'); G.shake(4); open(G, [[13, 2]]); sparkle(13, 2, 26); await G.pipoca('Três pedras, três placas! O baú abriu caminho!'); },
      onEnter: async G => {
        const w = G.world; markHome(w);
        if (G.flag('solved:mina:1,0')) { applySolved(w, { blocks: [[6, 3, 6, 10], [18, 3, 18, 10], [13, 8, 13, 11]], ice: [[6, 6], [18, 5], [13, 9]] }); open(G, [[13, 2]]); }
      },
      hint: 'Derreta o gelo e empurre cada pedra reto até a placa. Alavanca recomeça!',
    },
    'mina:0,-1': {
      name: 'Corredor dos Prismas', seed: 874,
      map: [
        '###########,############',
        '#T.........o.........T.#',
        '#.Z.....M......M.....Z.#',
        '#..........,...........#',
        '#..~~......,.......~~..#',
        '#..~~......,...*...~~..#',
        '#..........,...........#',
        '#..........,...........#',
        '#.......M..,..B.....*..#',
        '#..........,...........#',
        '#...L......,......S....#',
        '#T.........,..........T#',
        '###########,############',
      ],
      at: {
        '2,2': { dir: 'right' }, '21,2': { dir: 'left' },
        '8,2': { orient: '/' }, '15,2': { orient: '\\' }, '8,8': { orient: '/' },
        '18,10': { text: 'Dois raios, dois cristais. A pedra azul atrapalha. Alavanca: recomeçar.' },
      },
      enemies: [{ type: 'aranha_cristal', x: 5, y: 6, lvl: 42 }, { type: 'vagalume_azul', x: 17, y: 10, lvl: 42 }, { type: 'cogumelo_luz', x: 8, y: 4, lvl: 42 }],
      puzzle: (G, w) => {
        if (resetLever(w, 'Espelhos e pedra voltaram. Mais uma vez!')) return false;
        return crystalsLit(w);
      },
      onSolve: async G => { G.sfx('puzzle'); G.shake(5); open(G, [[11, 1]]); sparkle(11, 1, 30, ARCO); await G.pipoca('Os prismas acenderam! A pedra do norte rolou!'); },
      onEnter: async G => {
        const w = G.world; markHome(w);
        if (G.flag('solved:mina:0,-1')) { applySolved(w, { mirrors: { '8,2': '\\', '15,2': '/', '8,8': '\\' }, blocks: [[14, 8, 14, 9]] }); open(G, [[11, 1]]); }
      },
      hint: 'Siga o raio com os olhos. Onde ele bate, gire o espelho!',
    },
    'mina:0,-2': {
      name: 'Arena dos Cristais', seed: 875,
      map: [
        '########################',
        '#T.~~~....#C#....~~~.T.#',
        '#..~~~....#o#....~~~...#',
        '#......................#',
        '#......................#',
        '.......................#',
        ',,,,,,,,,,,,...........#',
        '...........,...........#',
        '#..~~~.....,.....~~~...#',
        '#..~~~.....,.....~~~...#',
        '#..........,...........#',
        '#T.........,.........T.#',
        '###########,############',
      ],
      at: { '11,1': { big: true, loot: 'chave_grande' } },
      npcs: [
        { id: 'sub_golen', name: 'Guarda Golenzão', sprite: 'golenzinho', x: 11, y: 4, if: P => !P.flags.m8_sub },
        { id: 'sub_aranha', name: 'Aranha de Cristal', sprite: 'aranha_cristal', x: 9, y: 5, if: P => !P.flags.m8_sub },
      ],
      triggers: [{
        x: 1, y: 8, w: 22, h: 1, if: P => !P.flags.m8_sub, run: async G => {
          await G.say('Guarda Golenzão', 'TLONC! Ninguém passa! A névoa mandou guardar a chave!', { sprite: 'golenzinho' });
          await G.pipoca('Quando ele junta força, Defenda! E água não vence ele.');
          const r = await G.battle([{ type: 'golenzinho', lvl: 43 }, { type: 'aranha_cristal', lvl: 41 }], { music: 'boss' });
          if (r !== 'win') return;
          G.set('m8_sub'); G.removeNpc('sub_golen'); G.removeNpc('sub_aranha');
          await G.say('Guarda Golenzão', 'Tlonc... minha cabeça parou de zumbir. Desculpa!', { sprite: 'golenzinho' });
          await G.say('Aranha de Cristal', 'E eu volto a tecer teias que brilham, não que prendem!', { sprite: 'aranha_cristal' });
          G.sfx('puzzle'); G.shake(4); open(G, [[11, 2]]); sparkle(11, 2, 26);
          await G.pipoca('O baú grande! A Chave Grande, aposto!');
        },
      }],
      onEnter: async G => { if (G.flag('m8_sub')) open(G, [[11, 2]]); },
      hint: 'O baú grande está no norte. A porta do chefe fica a oeste.',
    },
    'mina:-1,-2': {
      name: 'Ninho de Descanso', seed: 876,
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
        '#T....................T#',
        '########################',
      ],
      at: { '11,0': { big: true }, '4,8': { text: 'O Golem troca de cor: vermelho, azul, verde. Use o que vence a cor!' } },
      npcs: [
        { id: 'golen_amigo', ...golen, name: 'Golenzinho', x: 14, y: 3, if: P => P.flags.golen_amigo, talk: async G => {
          if (G.flag('golen_presente')) { await G.say('Golenzinho', 'Tlim! Vermelho? Água! Azul? Planta! Verde? Fogo!', golen); return; }
          G.set('golen_presente');
          await G.say('Golenzinho', 'Tlim! Cheguei antes! Achei isto na mina pra você.', golen);
          await G.give('pena', 2);
          await G.say('Golenzinho', 'O Golem grandão muda de cor a cada turno.', golen);
          await G.say('Golenzinho', 'Olhe a cor dele e use o elemento que vence!', golen);
          await G.pipoca('Um amigo de cristal! Obrigado, Golenzinho!');
        } },
      ],
      onEnter: async G => {
        if (G.flag('m8_ninho')) return;
        G.set('m8_ninho');
        await G.pipoca('Uma fonte! Vamos descansar antes da porta grande.');
        await G.pipoca('Lembra da placa: vermelho, azul, verde. Pense no que vence!');
      },
      hint: 'Toque na fonte para curar e salvar. A porta grande é ao norte.',
    },
    'mina:-1,-3': {
      name: 'Trono de Cristal', seed: 877,
      map: [
        '########################',
        '#TT.T..####,####..T.TT.#',
        '#T....###..o..###.....T#',
        '#......................#',
        '#..T................T..#',
        '#......................#',
        '#......................#',
        '#..T................T..#',
        '#......................#',
        '#.........,,,..........#',
        '#T........,,,.........T#',
        '#.........,,,..........#',
        '###########,############',
      ],
      warps: [{ x: 11, y: 1, to: 'grutas:4,0', tx: 10, ty: 3, dir: 'down' }],
      npcs: [golemNpc],
      triggers: [{ x: 1, y: 9, w: 22, h: 1, if: P => !P.flags.pedra8, run: async G => { await lutaGolem(G); } }],
      onEnter: async G => { if (G.flag('pedra8')) open(G, [[11, 2]]); },
      hint: 'Vermelho? Água! Azul? Planta! Verde? Fogo!',
    },
  });

  async function lutaGolem(G) {
    if (!G.flag('golem_visto')) {
      G.set('golem_visto');
      G.shake(6); G.sfx('bump'); sparkle(11, 5, 30, COR.fogo.cores);
      await G.say(golem.name, 'BUM. BUM. Ninguém... me... acende.', golem);
      await G.say(golem.name, 'A névoa disse: cristal apagado não brilha nunca mais.', golem);
      await G.pipoca('Ele está trocando de cor! Vermelho agora.');
      await G.pipoca('Cada cor tem uma fraqueza. Olho nela, {name}!');
    } else await G.say(golem.name, 'BUM. Voltou? Minhas cores... são... muitas.', golem);
    golemCor = 'fogo';
    const r = await G.battle([{ type: 'golem_cristal' }], { music: 'boss' });
    if (r === 'win') await winGolem(G);
  }

  async function winGolem(G) {
    G.world.busy = true;
    sparkle(11, 5, 40, ARCO); await G.wait(0.4);
    await G.say(golem.name, 'Bum... bum... que luz quentinha. Eu lembro das cores!', golem);
    await G.say(golem.name, 'Eu era o guardião das grutas. Eu acendia tudo.', golem);
    await G.pipoca('E por que você apagou?');
    await G.say(golem.name, 'A Chuvisca chorou aqui. Disse que a luz dela sumiu.', golem);
    await G.say(golem.name, 'Fiquei tão triste que apaguei junto. Mas vocês me acenderam.', golem);
    await G.say(golem.name, 'Ela deixou esta pedra quentinha. É sua.', golem);
    G.set('pedra8'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'As grutas brilham em todas as cores outra vez.');
    await G.pipoca('Oito pedras, {name}! Só falta uma luz no mundo!');
    await G.say(golem.name, 'E isto. Braceletes feitos do meu próprio cristal.', golem);
    await G.give(Data.makeEquip('braceletes', 'cristal', { name: 'Braceletes de Cristal', ability: 'quebrar', unique: true, rarity: 3, elem: 'sol' }));
    await G.ability('quebrar', 'Agora você quebra paredes rachadas!', 'Fique de frente para a parede rachada e aperte A.');
    await G.say(golem.name, 'Com eles, parede rachada vira poeira de estrela.', golem);
    await G.pipoca('A parede do cofre na vila! E as do Deserto!');
    await G.pipoca('E aquela da Boca da Gruta e a do Lago Cantante!');
    G.world.buildEntities(); open(G, [[11, 2]]);
    await G.say(golem.name, 'O caminho atrás de mim leva ao Salão do Arco-íris.', golem);
    G.heal(); G.save();
    G.world.busy = false;
  }

  // Momento uau: a caverna inteira acende em cores quando os três cristais ligam.
  async function caveAcende(G) {
    G.world.busy = true;
    await G.wait(0.4);
    G.shake(3); G.sfx('star');
    await G.pipoca('Os três cristais acenderam! O chão... está zumbindo!');
    const cristais = [];
    G.world.map.forEach((r, y) => r.forEach((ch, x) => { if (ch === 'T') cristais.push([x, y]); }));
    G.world.ents.forEach(e => { if (e.kind === 'crystal') cristais.push([e.x, e.y]); });
    for (let i = 0; i < ARCO.length; i++) {
      G.flash(ARCO[i]); G.sfx(i % 2 ? 'star' : 'magic'); G.shake(2 + i);
      for (const [x, y] of cristais) sparkle(x, y, 8, [ARCO[i], '#ffffff']);
      for (let k = 0; k < 6; k++) sparkle(1 + Math.floor(Math.random() * 22), 1 + Math.floor(Math.random() * 11), 6, [ARCO[(i + k) % ARCO.length], '#ffffff']);
      await G.wait(0.3);
    }
    G.set('grutas_acesa'); setLit(G.world);
    G.flash('#ffffff'); G.sfx('puzzle'); G.shake(6);
    for (const y of [5, 6, 7]) { open(G, [[23, y]]); sparkle(23, y, 14, ARCO); G.sfx('push'); await G.wait(0.2); }
    await G.wait(0.3);
    await G.pipoca('Uaaaau! A caverna inteira acendeu em cores!');
    await G.hero('Parece um arco-íris morando dentro da pedra!');
    await G.pipoca('E a parede do leste abriu! Vamos!');
    G.save();
    G.world.busy = false;
  }

  // Gancho final: a Chuvisca triste e a ponte de arco-íris das 8 pedras.
  const PONTE = [[18, 6], [19, 6], [20, 6]];
  async function ponteArcoIris(G) {
    G.world.busy = true;
    await G.wait(0.4);
    G.sfx('water'); G.flash('#b0a0d8');
    const w = G.world;
    w.ents.push({ kind: 'npc', id: 'chuv_tmp', sprite: 'chuvisca', name: chuv.name, x: 15, y: 8, px: 15 * 16, py: 8 * 16, dir: 'left', anim: 0, solid: true });
    for (let i = 0; i < 16; i++) { Gfx.Particles.add({ x: 15 * 16 + Math.random() * 16, y: 6 * 16 + 8, vy: 1 + Math.random(), life: 22, size: 1, color: i % 2 ? '#8ac8f0' : '#ffffff' }); await G.wait(0.04); }
    await G.say(chuv.name, 'Oito pedras... Vocês têm tantos amigos, né?', chuv);
    await G.say(chuv.name, 'Ninguém nunca me convidou pra nada. Nem pra brincar.', chuv);
    await G.say(chuv.name, '"Chuva estraga a festa", diziam. Então eu estraguei tudo.', chuv);
    await G.pipoca('Rainha... a gente não sabia que você estava sozinha.');
    const c = await G.choice('O que você diz a ela?', [{ label: 'Quer brincar com a gente?', icon: 'coracao', hue: 280 }, { label: 'Por que apagou o sol?', icon: 'estrela', hue: 48 }]);
    if (c === 0) {
      G.kind(1); G.set('convite_chuvisca');
      await G.hero('Quer brincar com a gente, Rainha?');
      await G.say(chuv.name, 'Brincar? Eu? Ninguém nunca... perguntou isso.', chuv);
    } else {
      await G.hero('Por que você apagou o sol?');
      await G.say(chuv.name, 'Porque com sol ninguém sente falta de chuva!', chuv);
    }
    await G.say(chuv.name, 'Eu... preciso ir! Não olhem pra mim!', chuv);
    G.sfx('water'); G.flash('#d8d0f0'); G.removeNpc('chuv_tmp');
    for (let i = 0; i < 20; i++) { Gfx.Particles.add({ x: 15 * 16 + Math.random() * 16, y: 7 * 16, vy: 1.2 + Math.random(), life: 20, size: 1, color: '#8ac8f0' }); await G.wait(0.05); }
    await G.pipoca('Ela estava chorando... A Rainha Chuvisca chora.');
    await G.wait(0.3);
    // as 8 pedras brilham e a ponte aparece, uma cor por vez
    G.sfx('levelup'); G.shake(4);
    await G.pipoca('Espera... minha mochila está brilhando! As oito pedras!');
    const px = w.player.px + 8, py = w.player.py;
    for (let i = 0; i < 8; i++) { Gfx.Particles.burst(px, py, 10, { colors: [ARCO[i % ARCO.length], '#ffffff'], speed: 2.2, g: -0.03, life: 40, size: 2 }); G.sfx('star'); await G.wait(0.12); }
    for (const [x, y] of PONTE) {
      open(G, [[x, y]], '='); G.flash(ARCO[(x - 18) * 2]); G.sfx('magic');
      for (let k = 0; k < ARCO.length; k++) sparkle(x, y - 1 + (k % 3), 6, [ARCO[k], '#ffffff']);
      await G.wait(0.35);
    }
    G.set('arco_iris'); G.flash('#ffffff'); G.sfx('puzzle'); G.shake(5);
    await G.pipoca('Uma ponte de arco-íris! Feita das oito pedras!');
    await G.pipoca('Ela sobe até o Castelo das Nuvens. A casa da Rainha.');
    await G.hero('Vamos lá. Talvez ela só precise de um amigo.');
    G.save();
    w.busy = false;
  }
})();
