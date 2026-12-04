// Região 3: Pântano das Lanternas (pantano) + masmorra Toca do Bocejo (toca).
(function () {
  // ---------- Dados da região ----------
  if (!Data.ENEMIES) Data.ENEMIES = {};
  if (!Data.ITEMS) Data.ITEMS = {};
  Object.assign(Data.ENEMIES, {
    vagalume_bravo: { name: 'Vagalume Bravo', elem: 'fogo', lvl: 12, hp: 0.9, atk: 1.0, def: 0.8, agi: 12, ai: ['evasive'], region: 3 },
    sapo_lama: { name: 'Sapo-Lama', elem: 'agua', lvl: 13, hp: 1.25, atk: 1.05, def: 1.1, agi: 5, ai: ['charge'], region: 3 },
    cobrinha_cipo: { name: 'Cobrinha-Cipó', elem: 'planta', lvl: 14, hp: 1.0, atk: 1.05, def: 1.0, agi: 10, ai: ['poison'], region: 3 },
    lanterninha: { name: 'Lanterninha', elem: 'fogo', lvl: 14, hp: 0.9, atk: 0.9, def: 1.0, agi: 7, ai: ['sleep'], region: 3 },
    jacare_bocejo: { name: 'Jacaré Bocejo', elem: 'agua', lvl: 17, hp: 3.4, atk: 1.05, def: 1.2, agi: 4, ai: ['boss_jacare'], boss: true, region: 3 },
  });
  Data.ITEMS.lanterna = { name: 'Lanterna da Vila', kind: 'key', icon: 'sol', desc: 'Uma das lanternas da Vila Lamparina.' };

  // ---------- Chefe: Jacaré Bocejo ----------
  // Boceja (aviso). Se a criança Defender em silêncio, ele cochila um turno inteiro e leva dano dobrado.
  // Se ela atacar durante o bocejo, ele acorda bravo e dá uma bocada forte.
  window.Bosses = window.Bosses || {};
  Bosses.boss_jacare = async (sc, e) => {
    const wait = s => new Promise(r => Tween.wait(s, r));
    if (e.sleeping) {
      e.sleeping = false; sc.onHit = null;
      Audio.sfx('cursor');
      await sc.say('O Jacaré acordou se espreguiçando.');
      await sc.enemyHit(e, 1);
      return;
    }
    if (e.yawn) {
      e.yawn = false; e.charging = false;
      if (sc.hero.defending) {
        e.sleeping = true; e.sleepHp = e.hp; Audio.sfx('miss');
        sc.num(e.x, e.ty - 70, 'Zzz...', '#ffffff');
        await sc.say('Shhh... O Jacaré cochilou!');
        await sc.say('Ataque agora: dano dobrado!');
        sc.onHit = async t => {
          if (t !== e || !e.sleeping || e.dead) return;
          const dealt = e.sleepHp - e.hp;
          if (dealt > 0) { sc.damageEnemy(e, dealt, true, 1); sc.num(e.x, e.ty - 74, 'Dobrado!', '#ffd84a'); await wait(0.4); }
          e.sleepHp = e.hp;
          if (e.hp <= 0 && !e.dead) await sc.defeatEnemy(e);
        };
      } else {
        Audio.sfx('magic'); Engine.shake = 6;
        await sc.say('Que barulho! O Jacaré acordou BRAVO!');
        await sc.enemyHit(e, 2.2, 'BOCADA');
      }
      return;
    }
    if (!e.splashed && e.hp <= e.maxhp * 0.5) {
      e.splashed = true;
      await sc.say('O Jacaré bateu o rabo na lama!');
      await sc.enemyHit(e, 1.4, 'SPLASH');
      return;
    }
    if (e.turns % 3 === 0) {
      e.yawn = true; e.charging = true; Audio.sfx('magic');
      await sc.say('Aaaahhh... O Jacaré deu um bocejo enorme!');
      await sc.say('Defenda em silêncio e ele cochila!');
      return;
    }
    await sc.enemyHit(e, 1);
  };

  // ---------- Personagens ----------
  const sabia = { name: 'Sábia', sprite: 'sabia' };
  const tico = { name: 'Tico', sprite: 'menino_lanterna' };
  const lodo = { name: 'Sapo Lodo', sprite: 'sapo_lama' };
  const lamp = { name: 'Dona Lamparina', look: { skin: 1, hairColor: 2, cloth: 5, hair: 'coque' } };
  const FAISCAS = ['faisca1', 'faisca2', 'faisca3'];
  const faiscasFound = P => FAISCAS.filter(f => P.flags[f]).length;
  const lanterns = P => (P.flags.lant1 ? 1 : 0) + (P.flags.lant2 ? 1 : 0) + (P.flags.lant3 ? 1 : 0);
  const swarm = (n = 60) => {
    const W = Engine.W, H = Engine.H;
    for (let i = 0; i < n; i++) World.ambient.push({ x: Math.random() * W, y: 10 + Math.random() * (H - 10), t: 0, life: 300 + Math.random() * 400, kind: 'firefly', ph: Math.random() * 6 });
  };

  // vagalume fujão do Tico (some ao ser encontrado)
  const faisca = (id, x, y) => ({
    id, x, y, name: 'Faísca', sprite: 'vagalume_bravo', deco: true,
    if: P => P.flags.quest_faisca && !P.flags[id],
    talk: async (G) => {
      G.sfx('star'); G.set(id); G.removeNpc(id);
      const k = faiscasFound(G.p);
      Gfx.Particles.burst(x * 16 + 8, y * 16 + 10, 16, { colors: ['#e6f27a', '#fff6a0', '#9aff8a'], speed: 1.2, g: -0.02, life: 40 });
      await G.say(null, k < 3 ? `Bzzz! Achou um vagalume do Tico! (${k} de 3)` : 'Bzzz! Achou os 3 vagalumes! Volte para o Tico.', { color: '#e6f27a' });
    },
  });

  // ---------- Cena uau: o pântano acende ----------
  async function lightVillage(G) {
    const P = G.p;
    if (P.flags.lanternas_cena) return; G.set('lanternas_cena');
    const sapoTraz = P.flags.lant2 === 'sapo';
    await G.say(sabia.name, 'Três lanternas! Vamos pendurar nos postes da praça.', sabia);
    for (const id of ['poste1', 'poste2', 'poste3']) {
      if (id === 'poste3' && sapoTraz) continue;
      const t = G.npc(id); if (!t) continue;
      t.lit = true; G.sfx('fire');
      Gfx.Particles.burst(t.px + 8, t.py + 6, 18, { colors: ['#ffe060', '#ff9a2a', '#fff6a0'], speed: 1.2, g: -0.04, life: 35 });
      await G.wait(0.6);
    }
    if (sapoTraz) {
      await G.say(lodo.name, 'Croac! Esperem por mim! Eu trouxe a lanterna!', lodo);
      G.world.ents.push({ id: 'lodo_vila', kind: 'npc', solid: true, x: 12, y: 12, px: 12 * 16, py: 12 * 16, dir: 'up', anim: 0, ...lodo });
      await G.walkNpc('lodo_vila', 'uu', 0.25);
      const t = G.npc('poste3'); if (t) { t.lit = true; G.sfx('fire'); Gfx.Particles.burst(t.px + 8, t.py + 6, 18, { colors: ['#ffe060', '#ff9a2a', '#fff6a0'], speed: 1.2, g: -0.04, life: 35 }); }
      await G.wait(0.5);
      await G.say(lodo.name, 'Os girinos dormiram felizes. Agora a vila brilha!', lodo);
    }
    // o enxame
    await G.wait(0.3);
    G.sfx('levelup'); G.shake(4); G.flash('#fff6c0');
    G.set('lanternas_ok');
    for (let i = 0; i < 10; i++) Gfx.Particles.burst(Math.random() * Engine.W, 20 + Math.random() * 180, 14, { colors: ['#e6f27a', '#fff6a0', '#9aff8a', '#ffffff'], speed: 1.6, g: -0.03, life: 70, size: 2 });
    swarm(90);
    await G.wait(0.8);
    G.sfx('star');
    await G.pipoca('Uaaau! Mil vagalumes! O pântano inteiro acendeu!');
    await G.say(sabia.name, 'Os vagalumes voltaram para casa. Eles seguem a luz.', sabia);
    await G.say(sabia.name, 'Agora iluminam a ponte da Toca do Bocejo, a leste.', sabia);
    delete P.keys.lanterna;
    if (sapoTraz) {
      await G.say(lodo.name, 'Obrigado por confiar em mim. Tome, presente dos girinos!', lodo);
      await G.give(Data.makeEquip('braceletes', 'prata', { rarity: 3, perk: 'thorns', name: 'Pulseiras de Girino' }));
      G.set('lodo_presente');
    } else {
      await G.say(sabia.name, 'Vou mandar uns vagalumes para os girinos do Lodo.', sabia);
      await G.give('pao', 2);
    }
    G.save();
  }

  async function winJacare(G) {
    G.removeNpc('jacare_npc');
    await G.say('Jacaré Bocejo', 'Aaahh... que soneca boa. A névoa foi embora!', { sprite: 'jacare_bocejo' });
    await G.say('Jacaré Bocejo', 'A névoa não me deixava dormir direito. Desculpa!', { sprite: 'jacare_bocejo' });
    await G.say('Jacaré Bocejo', 'Uma nuvem deixou isso comigo. É seu.', { sprite: 'jacare_bocejo' });
    G.set('pedra3'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'Mais um pedacinho do sol voltou a brilhar.');
    await G.give(Data.makeEquip('elmo', 'prata', { name: 'Elmo-Lanterna', ability: 'luz', unique: true, rarity: 3 }));
    await G.ability('luz', 'Agora você ilumina o escuro!', 'Salas escuras ficam bem mais claras.');
    await G.pipoca('Que elmo brilhante! As salas escuras vão ficar fáceis.');
    // gancho: Chuvisca
    G.world.ents.push({ id: 'chuv', kind: 'npc', solid: true, x: 11, y: 2, px: 11 * 16, py: 2 * 16, dir: 'down', anim: 0, name: 'Rainha Chuvisca', sprite: 'chuvisca' });
    G.sfx('magic'); G.flash('#b0a0d8');
    await G.say('Rainha Chuvisca', 'Hunf! Você acordou meu jacaré dorminhoco.', { sprite: 'chuvisca' });
    await G.say('Rainha Chuvisca', 'Mas o Rei Pinça, na Costa, não dorme nunca!', { sprite: 'chuvisca' });
    await G.say('Rainha Chuvisca', 'Lá, a maré é minha. Tchauzinho!', { sprite: 'chuvisca' });
    G.removeNpc('chuv'); G.sfx('back');
    await G.pipoca('Você ouviu? Ela foi embora cantarolando... uma música bem triste.');
    await G.pipoca('Ela fugiu de novo! Vamos para a Costa das Conchas!');
    await G.pipoca('Aquele caminho iluminado leva de volta para fora.');
    G.heal(); G.save();
  }

  const darkUntilLights = { get dark() { return !(window.Game && Game.p && Game.p.flags.lanternas_ok); } };

  registerRegion({
    id: 'pantano', num: 3, name: 'Pântano das Lanternas', biome: 'pantano', music: 'vale',
    objective: P => !P.flags.lanternas_ok ? (lanterns(P) < 3 ? `Ache as 3 lanternas da vila (${lanterns(P)} de 3).` : 'Leve as lanternas para a Sábia, na vila.')
      : !P.flags.pedra3 ? 'Entre na Toca do Bocejo, a leste da vila.' : 'Siga a passarela a leste, rumo à Costa.',
  }, {
    // ---------------- Margem Enevoada (entrada) ----------------
    'pantano:0,0': {
      name: 'Margem Enevoada', seed: 61, exits: { w: 'floresta:3,-1' },
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T..""......,,..~~~~~~~~T',
        'T.""""..f..,,..~~..C.~~T',
        'T..""......,,.==B....~~T',
        'T..........,,~~~~~~~~~~T',
        '...........,,.~~~.......',
        ',,,,,,,,,,,,,,===,,,,,,,',
        '..............~~~.......',
        'T..o...""....~~~~...o..T',
        'T....."""h...~~~~..f...T',
        'T..f....h$h..~~~%%.....T',
        'T........o...~~........T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '19,2': { loot: 'equip+' }, '9,10': { item: 'cristal' } },
      enemies: [{ type: 'vagalume_bravo', x: 5, y: 9 }, { type: 'sapo_lama', x: 19, y: 8 }, { type: 'cobrinha_cipo', x: 4, y: 2, lvl: 13 }, { type: 'caramujo_musgo', x: 11, y: 3, lvl: 12 }],
      triggers: [{ x: 0, y: 4, w: 3, h: 5, once: 'pantano_entrou', run: async G => {
        await G.pipoca('Que névoa! E que cheirinho de lama... Atchim!');
        await G.pipoca('Olha os vagalumes! Mas por que estão tão tristes?');
      } }],
      hint: 'Aquela pedra azul bloqueia o baú da ilha. Um dia a gente empurra!',
    },

    // ---------------- Bosque do Breu (escuro) ----------------
    'pantano:0,-1': {
      name: 'Bosque do Breu', seed: 63, dark: true,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T.R...T....~~~~.R.TTTCTT',
        'T......""..~~~~.....TITT',
        'T..""".....====......R.T',
        'T..........~~~~........T',
        'T..TT......,,..........T',
        'T.."""....R,,..."""....T',
        'T..""""....,,....""....T',
        'TTT........,,..TT....%.T',
        'T....R.....,,.......R..T',
        'T..""......,,..........T',
        'T..""..TT..,,....TT....T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      at: { '2,1': { lit: true }, '16,1': { lit: true }, '21,3': { lit: true }, '10,6': { lit: true }, '5,9': { lit: true }, '20,9': { lit: true }, '21,1': { loot: () => Data.makeEquip('escudo', 'prata', { rarity: 3, elem: 'fogo' }) } },
      enemies: [{ type: 'lanterninha', x: 7, y: 7 }, { type: 'cobrinha_cipo', x: 16, y: 7 }, { type: 'vagalume_bravo', x: 4, y: 10, lvl: 13 }],
      npcs: [
        faisca('faisca1', 3, 2),
        { id: 'lanterninha_npc', name: 'Lanterninha', sprite: 'lanterninha', x: 17, y: 2, if: P => !P.flags.lant3, talk: async (G) => {
          await G.say('Lanterninha', 'Fffff! Essa lanterna brilha tanto... deixa ela comigo!', { sprite: 'lanterninha' });
          await G.pipoca('Ela pegou uma lanterna da vila! Vamos libertar ela!');
          const r = await G.battle([{ type: 'lanterninha', lvl: 15 }, { type: 'lanterninha', lvl: 14 }]);
          if (r !== 'win') return;
          G.removeNpc('lanterninha_npc');
          await G.say('Lanterninha', 'Fiu! Que alívio. Toma, a luz é de todo mundo.', { sprite: 'lanterninha' });
          await G.say('Lanterninha', 'Leve a lanterna de volta para a vila.', { sprite: 'lanterninha' });
          G.set('lant3'); await G.give('lanterna');
        } },
      ],
      onEnter: async G => {
        if (G.flag('breu_visto')) return; G.set('breu_visto');
        await G.pipoca('Está escuro demais! Fica pertinho das luzes.');
      },
      hint: 'Atravesse a ponte. Algo brilha lá no canto de cima!',
    },

    // ---------------- Vila Lamparina ----------------
    'pantano:1,0': Object.defineProperties({
      name: 'Vila Lamparina', music: 'vila', safe: true, seed: 65,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T~~.HHHH...,,...HHHH.~~T',
        'T~~.HHHH...,,...HHHH.~~T',
        'T~~.R..R...,,...R..R.~~T',
        'T~~........,,........~~T',
        '..........R,,R..........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '.........,,,,,,.........',
        'T..S....R,,F,,R.....%%.T',
        'T.......,,,,,,,R.......T',
        'T~~...R.,,,R,,,.....~~~T',
        'T~~~.......,,.......R~~T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      roofs: [120, 30],
      at: {
        '3,8': { text: 'Vila Lamparina. Norte: lagoa. Sul: brejo. Oeste: bosque.' },
        '4,3': { lit: true }, '7,3': { lit: true }, '16,3': { lit: true }, '19,3': { lit: true }, '10,5': { lit: true }, '13,5': { lit: true }, '15,9': { lit: true }, '6,10': { lit: true }, '20,11': { lit: true },
        '8,8': { id: 'poste1' }, '14,8': { id: 'poste2' }, '11,10': { id: 'poste3' },
      },
      deco: [{ type: 'stall', x: 17, y: 10 }, { type: 'barrel', x: 3, y: 4 }, { type: 'pot', x: 20, y: 4 }],
      npcs: [
        { id: 'sabia', ...sabia, x: 16, y: 7, talk: async G => {
          const P = G.p;
          if (P.flags.pedra3) { await G.say(sabia.name, 'Hmmm... as cores do pântano voltaram! Que verde lindo.', sabia); await G.say(sabia.name, 'Devagarinho se acende o mundo, {name}.', sabia); return; }
          if (P.flags.lanternas_ok) { await G.say(sabia.name, 'O Jacaré dorme na Toca, a leste da vila.', sabia); await G.say(sabia.name, 'Quando ele bocejar, Defenda em silêncio. Ele cochila!', sabia); return; }
          if (!P.flags.sabia_quest) {
            G.set('sabia_quest');
            await G.say(sabia.name, 'Hmmm... uma visita. Devagarinho se acende o mundo.', sabia);
            await G.say(sabia.name, 'A névoa levou as 3 lanternas. Os vagalumes se perderam.', sabia);
            await G.say(sabia.name, 'Uma está na lagoa, outra no brejo, outra no bosque.', sabia);
            await G.pipoca('Deixa com a gente! A gente acha rapidinho!');
            return;
          }
          const n = lanterns(P);
          if (n >= 3) { await lightVillage(G); return; }
          await G.say(sabia.name, `Você tem ${n} de 3 lanternas. Paciência de tartaruga!`, sabia);
          const falta = !P.flags.lant1 ? 'Na lagoa ao norte, os lírios guardam uma.' : !P.flags.lant2 ? 'No brejo ao sul, um sapo sabe de uma.' : 'No bosque escuro a oeste, alguém pegou uma.';
          await G.say(sabia.name, falta, sabia);
        } },
        { id: 'tico', ...tico, x: 5, y: 7, wander: true, talk: async G => {
          const P = G.p;
          if (P.flags.quest_faisca_done) { await G.say(tico.name, P.flags.pedra3 ? 'As cores voltaram! Isso é lama-ravilhoso!' : 'Meus vagalumes estão em casa. Lama-ravilhoso!', tico); return; }
          if (!P.flags.quest_faisca) {
            await G.say(tico.name, 'Oi! Eu sou o Tico. Sabe o que é lama-ravilhoso?', tico);
            await G.say(tico.name, 'Tudo aqui! Hehe. Mas meus 3 vagalumes fugiram...', tico);
            const c = await G.choice('Ajudar o Tico a achar os vagalumes?', [{ label: 'Eu ajudo!', icon: 'coracao', hue: 130 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_faisca'); G.kind(1); await G.say(tico.name, 'Eba! Um no bosque, um no brejo, um perto da Toca!', tico); }
            else await G.say(tico.name, 'Tá bom. Eu espero aqui, fazendo piada sozinho.', tico);
            return;
          }
          const k = faiscasFound(P);
          if (k < 3) { await G.say(tico.name, `Você achou ${k} de 3. Eles gostam de cantinhos!`, tico); return; }
          await G.say(tico.name, 'Todos os 3! Você é {um herói|uma heroína} lama-ravilhos{o|a}!', tico);
          G.set('quest_faisca_done'); G.kind(1);
          await G.give(Data.makeEquip('botas', 'prata', { rarity: 3, perk: 'regen', name: 'Galochas do Tico' }));
        } },
        { id: 'lamparina', ...lamp, x: 17, y: 11, fixed: true, talk: async G => {
          await G.say(lamp.name, 'Chá de ervas para picada de cobrinha? Tenho!', lamp);
          await G.shop(['maca', 'pao', 'antidoto', 'pocao', 'pena']);
        } },
        { id: 'lodo_vila2', ...lodo, x: 13, y: 11, if: P => P.flags.lodo_presente, talk: async G => { await G.say(lodo.name, 'Croac! Os girinos agora dormem com a vila acesa.', lodo); } },
      ],
      onEnter: async G => {
        if (G.flag('lanternas_ok')) { for (const id of ['poste1', 'poste2', 'poste3']) { const t = G.npc(id); if (t) t.lit = true; } swarm(30); return; }
        if (G.flag('vila_vista')) return; G.set('vila_vista');
        await G.pipoca('Que vila escurinha... Cadê as luzes de todo mundo?');
        await G.pipoca('Aquela tartaruga de lanterna parece saber das coisas.');
      },
      hint: 'A Sábia é a tartaruga com lanterna. Vamos falar com ela!',
    }, Object.getOwnPropertyDescriptors(darkUntilLights)),

    // ---------------- Lagoa dos Lírios (puzzle) ----------------
    'pantano:1,-1': {
      name: 'Lagoa dos Lírios', seed: 67,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..~~~~~~~~~~~~~~~~~~..T',
        'T..~~~~~~~..$..~~~~~~..T',
        'T..~~~~~~~.....~~~~~~..T',
        'T..~~~~~~~~~~~~~~~~~~..T',
        'T....u.....,,.....u....T',
        'T.f........,,S......f..T',
        'T......""..,,..""......T',
        'T..u...""..,,..""...u..T',
        'T.......o..,,..o.......T',
        'T..""......,,......""..T',
        'T.""""....,,,,...""""..T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      at: {
        '20,8': { id: 'vermelho', petal: '#ff5a5a' }, '5,5': { id: 'amarelo', petal: '#ffd84a' }, '18,5': { id: 'verde', petal: '#6ae05a' }, '3,8': { id: 'azul', petal: '#5aa8ff' },
        '13,6': { text: 'Lírios na ordem do arco-íris: vermelho, amarelo, verde, azul.' },
        '12,2': { item: 'lanterna', flag: 'lant1' },
      },
      enemies: [{ type: 'cobrinha_cipo', x: 7, y: 10 }, { type: 'vagalume_bravo', x: 16, y: 9, lvl: 13 }, { type: 'libelula', x: 3, y: 7, lvl: 14 }],
      puzzle: (G, w) => {
        const want = ['vermelho', 'amarelo', 'verde', 'azul'];
        const o = w.pressOrder;
        for (let i = 0; i < o.length; i++) if (o[i] !== want[i]) return 'reset';
        return o.length === 4;
      },
      triggers: [{ x: 10, y: 8, w: 4, h: 1, once: 'chuvisca_frag_r3', run: async G => {
        G.world.ents.push({ kind: 'npc', id: 'chuv_frag', name: 'Rainha Chuvisca', sprite: 'chuvisca', x: 15, y: 5, px: 15 * 16, py: 5 * 16, dir: 'left', solid: true, anim: 0 });
        await G.pipoca('Shhh! Tem alguém sentada ali, olhando os lírios.');
        await G.say('Rainha Chuvisca', 'Até os lírios fecham quando eu chego. Todos.', { sprite: 'chuvisca' });
        const c = await G.choice('O que você faz?', [{ label: 'Oferecer um lírio', icon: 'coracao', hue: 330 }, { label: 'Deixar em paz', icon: 'fugir', hue: 215 }]);
        if (c === 0) {
          G.kind(2); G.sfx('heal');
          await G.say('Rainha Chuvisca', 'Pra mim? Por quê? Eu sou a vilã.', { sprite: 'chuvisca' });
          await G.pipoca('Porque você parece precisar de um amigo.');
          await G.say('Rainha Chuvisca', '...Hunf. Fica na lagoa então. Eu não vi nada.', { sprite: 'chuvisca' });
        } else {
          await G.say('Rainha Chuvisca', 'Isso. Ninguém fica. Eu já sei.', { sprite: 'chuvisca' });
          await G.pipoca('Ela disse isso baixinho. Dá um aperto.');
        }
        await G.walkNpc('chuv_frag', 'rrrrrr', 0.14); G.removeNpc('chuv_frag');
      } }],
      onEnter: async G => { if (G.flag('solved:pantano:1,-1')) { G.world.map[4][11] = '='; G.world.map[4][12] = '='; G.world.redrawTile(0, 0); } },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(3);
        G.world.map[4][11] = '='; G.world.map[4][12] = '='; G.world.redrawTile(0, 0);
        Gfx.Particles.burst(12 * 16, 4 * 16 + 8, 30, { colors: ['#ff5a5a', '#ffd84a', '#6ae05a', '#5aa8ff', '#ffffff'], speed: 2, life: 40, size: 2 });
        await G.pipoca('Uma ponte de troncos subiu da água! Que lindo!');
      },
      hint: 'A placa diz a ordem: vermelho, amarelo, verde e azul!',
    },

    // ---------------- Brejo dos Girinos (escolha) ----------------
    'pantano:1,1': {
      name: 'Brejo dos Girinos', seed: 69,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T.."""....,,,........x$T',
        'T..""......,,........xxT',
        'T..........,,..........T',
        'T...~~~~~~~,,~~~~~~~...T',
        'T..~~~~~~~~==~~~~~~~~..T',
        'T..~~~~.R..........~~..T',
        'T..~~~.............~~..T',
        'TTT~~~~~~~~~~~~~~~~~~..T',
        'T..B..""...........hhh.T',
        'TC.T.""""..........h$h.T',
        'TTTT...................T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '22,1': { item: 'cristal' }, '20,10': { item: 'coracao' }, '1,10': { loot: () => Data.makeEquip('arma', 'prata', { type: 'martelo', rarity: 3, elem: 'agua' }) }, '8,6': { id: 'lant_girinos', lit: true } },
      enemies: [{ type: 'sapo_lama', x: 5, y: 2 }, { type: 'vagalume_bravo', x: 16, y: 3 }, { type: 'cobrinha_cipo', x: 14, y: 11, lvl: 15 }, { type: 'lanterninha', x: 7, y: 10 }],
      npcs: [
        faisca('faisca2', 20, 3),
        { id: 'girino1', name: 'Girino', sprite: 'sapo_bolha', x: 9, y: 7, wander: true, lines: ['Blub! A luz espanta o escuro!'] },
        { id: 'girino2', name: 'Girina', sprite: 'sapo_bolha', x: 15, y: 7, wander: true, lines: ['Blub blub! Eu não tenho medo. Só um pouquinho.'] },
        { id: 'lodo', ...lodo, x: 12, y: 7, if: P => P.flags.lant2 !== 'sapo' || !P.flags.lanternas_ok, talk: async G => {
          const P = G.p;
          if (P.flags.lant2 === 'sapo') { await G.say(lodo.name, P.flags.lanternas_ok ? 'Croac!' : 'Quando os girinos dormirem, eu levo a lanterna!', lodo); return; }
          if (P.flags.lant2) { await G.say(lodo.name, P.flags.lanternas_ok ? 'Croac! A vila acesa ilumina até o brejo. Obrigado!' : 'Croac. Leve a lanterna. A vila precisa mais.', lodo); return; }
          await G.say(lodo.name, 'Croac! Essa lanterna? Achei boiando no brejo.', lodo);
          await G.say(lodo.name, 'Meus girinos têm medo do escuro. Ela acalma eles.', lodo);
          await G.pipoca('É uma das lanternas da vila! O que a gente faz?');
          const c = await G.choice('O que você faz?', [{ label: 'Deixar com os girinos', icon: 'coracao', hue: 330 }, { label: 'Pedir a lanterna', icon: 'sol', hue: 45 }]);
          if (c === 0) {
            G.kind(2); G.set('lant2', 'sapo'); G.sfx('heal');
            await G.say(lodo.name, 'Que coração bom! Croac!', lodo);
            await G.say(lodo.name, 'Quando eles dormirem, eu mesmo levo à vila. Prometo!', lodo);
            await G.pipoca('Então já são lanternas suficientes. Confio no Lodo!');
          } else {
            G.set('lant2', true);
            const t = G.npc('lant_girinos'); if (t) t.lit = false;
            await G.say(lodo.name, 'Tudo bem... a vila precisa mais. Tome.', lodo);
            await G.give('lanterna');
            await G.say('Girina', 'Blub... vou ser corajosa. Tá?', { sprite: 'sapo_bolha' });
          }
        } },
      ],
      onEnter: async G => { if (G.p.flags.lant2 === true) { const t = G.npc('lant_girinos'); if (t) t.lit = false; } },
      hint: 'Tem um coração cercado no canto. Com as botas a gente pula!',
    },

    // ---------------- Margem da Toca ----------------
    'pantano:2,0': {
      name: 'Margem da Toca', seed: 71,
      map: [
        'TTTTTTT##########TTTTTTT',
        'T~~~~~~##########~~~~~~T',
        'T~~~~~~####,#####~~~~~~T',
        'T~~~~~~...,,,....~~~~~~T',
        'T~~~~~~~~~~~~~~~~~~~~~~T',
        '.............S..........',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........................',
        'T..""....%....~~~..""..T',
        'T.""""..TT...~~~~~.o...T',
        'T..""........~~~..I$o..T',
        'T.........f..~~....o...T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '13,5': { text: 'Toca do Bocejo. Shhh! Jacaré dormindo.' }, '19,10': { item: 'cristal' } },
      warps: [{ x: 11, y: 2, to: 'toca:0,0', tx: 11, ty: 10, dir: 'up' }],
      enemies: [{ type: 'lanterninha', x: 5, y: 9, lvl: 15 }, { type: 'sapo_lama', x: 18, y: 8, lvl: 15 }, { type: 'cobrinha_cipo', x: 6, y: 11, lvl: 15 }, { type: 'caramujo_musgo', x: 8, y: 6, lvl: 15 }],
      npcs: [faisca('faisca3', 22, 11)],
      triggers: [{ x: 9, y: 5, w: 5, h: 1, if: P => !P.flags.lanternas_ok, run: async G => {
        if (G.world.hintShown.toca_ponte) return; G.world.hintShown.toca_ponte = true;
        await G.pipoca('A Toca fica do outro lado da água. Sem ponte!');
        await G.pipoca('Aposto que a Sábia sabe o que fazer.');
      } }],
      onEnter: async G => {
        if (!G.flag('lanternas_ok')) return;
        G.world.map[4][11] = '='; G.world.redrawTile(0, 0); swarm(20);
        if (!G.flag('ponte_toca_vista')) { G.set('ponte_toca_vista'); await G.pipoca('Os vagalumes fizeram uma ponte de luz! Vamos!'); }
      },
      hint: 'Aquele cristal está atrás de um bloco de gelo. Fogo derreteria!',
    },

    // ---------------- Passarela do Leste (saída) ----------------
    'pantano:3,0': {
      triggers: ([{ x: 23, y: 4, w: 1, h: 5, if: P => !P.flags.pedra3, run: async G => { await G.say('Seu Zé Garça', 'Opa! Primeiro acorde o Jacaré lá na Toca.', { look: { skin: 2, hairColor: 1, cloth: 3, hair: 'curtinho' } }); await G.walkHero('l'); } }]),
      name: 'Passarela do Leste', seed: 73,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T"".....~~~~~~~~...""".T',
        'T""".....~~~~~~~~....""T',
        'T.......~~~~~~~~.......T',
        'T...S...~~~~~~~~.......T',
        '........~~~~~~~~........',
        ',,,,,,,,========,,,,,,,,',
        '........~~~~~~~~........',
        'T.......~~~~~~~~.......T',
        'T..""...~~~~~~~~..C....T',
        'T.""""..~~~~~~~~.......T',
        'T..""...~~~~~~~~....f..T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      exits: { e: 'costa:0,0' },
      at: { '4,4': { text: 'Leste: Costa das Conchas. Cuidado com a maré!' }, '18,9': { loot: 'equip' } },
      enemies: [{ type: 'vagalume_bravo', x: 4, y: 9, lvl: 15 }, { type: 'sapo_lama', x: 20, y: 10, lvl: 16 }, { type: 'libelula', x: 19, y: 3, lvl: 16 }],
      npcs: [
        { id: 'pescador_ze', name: 'Seu Zé Garça', look: { skin: 3, hairColor: 4, cloth: 1, hair: 'curtinho' }, x: 22, y: 6, if: P => !P.flags.pedra3 || !window.SCREENS || !SCREENS['costa:0,0'], talk: async G => {
          const look = { skin: 3, hairColor: 4, cloth: 1, hair: 'curtinho' };
          if (!G.flag('pedra3')) { await G.say('Seu Zé Garça', 'Opa! A névoa do Jacaré tapa o caminho da Costa.', { look }); await G.say('Seu Zé Garça', 'Acorde o Jacaré lá na Toca primeiro.', { look }); return; }
          await G.say('Seu Zé Garça', 'Em breve: Costa das Conchas! A maré ainda está alta.', { look });
        } },
      ],
      hint: 'A Costa fica a leste. Bora seguir a passarela!',
    },
  });

  // ================= Masmorra: Toca do Bocejo =================
  registerRegion({ id: 'toca', num: 3, name: 'Toca do Bocejo', biome: 'masmorra_pantano', music: 'caverna' }, {
    'toca:0,0': {
      name: 'Toca do Bocejo', seed: 81,
      map: [
        '###########,,###########',
        '#~~~.......,,.......~~~#',
        '#~~R.......,,.......R~~#',
        '#~~........,,........~~#',
        '#..........,,..........#',
        '#.....o....,,....o......',
        '#..........,,,,,,,,,,,,,',
        '#..........,,...........',
        '#..o.......,,......o...#',
        '#~~........,,........~~#',
        '#~~R.......,,.......R~~#',
        '#~~~.......,,.......~~~#',
        '########################',
      ],
      at: { '3,2': { lit: true }, '20,2': { lit: true }, '3,10': { lit: true }, '20,10': { lit: true } },
      warps: [{ x: 11, y: 11, to: 'pantano:2,0', tx: 11, ty: 3, dir: 'down' }, { x: 12, y: 11, to: 'pantano:2,0', tx: 11, ty: 3, dir: 'down' }],
      enemies: [{ type: 'sapo_lama', x: 5, y: 4, lvl: 15 }, { type: 'lanterninha', x: 17, y: 9, lvl: 15 }, { type: 'caramujo_musgo', x: 15, y: 4, lvl: 15 }],
      onEnter: async G => {
        if (G.flag('toca_vista')) return; G.set('toca_vista');
        await G.pipoca('Shhh... estou ouvindo um ronco lá no fundo.');
        await G.pipoca('Algumas salas são escuras. Fica pertinho de mim!');
      },
      hint: 'A porta trancada precisa de chave. Procure na sala do leste!',
    },
    // Sala das Placas (escura): chave pequena
    'toca:1,0': {
      name: 'Sala das Placas', seed: 83, dark: true,
      map: [
        '########################',
        '#R............~~.....R.#',
        '#......R......~~.......#',
        '#...b.........~~...C...#',
        '#.....__......~~.......#',
        '..............~~.......#',
        '..........b...~~...$...#',
        '..............~~.......#',
        '#.............~~.......#',
        '#..R..........~~.....R.#',
        '#.............~~.......#',
        '#.............~~.......#',
        '########################',
      ],
      at: { '1,1': { lit: true }, '7,2': { lit: true }, '3,9': { lit: true }, '21,1': { lit: true }, '21,9': { lit: true }, '19,3': { loot: 'chave' }, '19,6': { item: 'cristal' } },
      enemies: [{ type: 'vagalume_bravo', x: 4, y: 10, lvl: 15 }, { type: 'lanterninha', x: 20, y: 10, lvl: 15 }, { type: 'caramujo_musgo', x: 4, y: 5, lvl: 15 }],
      puzzle: (G, w) => { const p = w.ents.filter(e => e.kind === 'plate'); return p.length > 0 && p.every(e => e.pressed); },
      onEnter: async G => { if (G.flag('solved:toca:1,0')) { G.world.map[6][14] = '='; G.world.map[6][15] = '='; G.world.redrawTile(0, 0); } },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(3);
        G.world.map[6][14] = '='; G.world.map[6][15] = '='; G.world.redrawTile(0, 0);
        Gfx.Particles.burst(15 * 16, 6 * 16 + 8, 24, { colors: ['#e6f27a', '#ffffff', '#9aff8a'], speed: 1.6, life: 40 });
        await G.pipoca('Uma ponte apareceu! Tem um baú do outro lado!');
      },
      hint: 'Empurre os dois blocos para as placas amarelas!',
    },
    // Salão Central (escuro): porta trancada a oeste
    'toca:0,-1': {
      name: 'Salão do Ronco', seed: 85, dark: true,
      map: [
        '###########,,###########',
        '#C.~~~.....,,.....~~~..#',
        '#..~~~.....,,.....~~~..#',
        '#..........,,..........#',
        '#...R......,,......R...#',
        '#..........,,..........#',
        'K,,,,,,,,,,,,..........#',
        '#..........,,..........#',
        '#...R......,,......R...#',
        '#..........,,..........#',
        '#..~~~.....,,.....~~~..#',
        '#..~~~.....,,.....~~~..#',
        '###########,,###########',
      ],
      at: { '4,4': { lit: true }, '19,4': { lit: true }, '4,8': { lit: true }, '19,8': { lit: true }, '1,1': { loot: () => 'cristal' } },
      enemies: [{ type: 'cobrinha_cipo', x: 6, y: 9, lvl: 15 }, { type: 'lanterninha', x: 17, y: 3, lvl: 15 }, { type: 'libelula', x: 7, y: 5, lvl: 15 }],
      hint: 'A porta da esquerda está trancada. A chave abre ela!',
    },
    // Subchefe
    'toca:-1,-1': {
      name: 'Poça do Sapão', seed: 87,
      map: [
        '###########,############',
        '#..R.......,.......R...#',
        '#..........,...........#',
        '#...~~~~...,...~~~~....#',
        '#...~~~~.......~~~~....#',
        '#......................#',
        '#.......,,,,,,,,,,,,,,,,',
        '#......................#',
        '#...~~~~.......~~~~....#',
        '#...~~~~.......~~~~....#',
        '#..R...............R...#',
        '#......................#',
        '########################',
      ],
      at: { '3,1': { lit: true }, '19,1': { lit: true }, '3,10': { lit: true }, '19,10': { lit: true } },
      npcs: [{ id: 'sapao', name: 'Sapão do Lodo', sprite: 'sapo_lama', x: 11, y: 1, if: P => !P.flags.sub_sapao }],
      triggers: [{ x: 9, y: 3, w: 5, h: 2, if: P => !P.flags.sub_sapao, run: async G => {
        await G.say('Sapão do Lodo', 'CROOOAC! Ninguém passa! Nem de fininho!', { sprite: 'sapo_lama' });
        await G.pipoca('Ele chamou as lanterninhas! Cuidado com o pó de sono!');
        const r = await G.battle([{ type: 'lanterninha', lvl: 15 }, { type: 'sapo_lama', lvl: 18 }, { type: 'lanterninha', lvl: 15 }], { music: 'boss' });
        if (r !== 'win') return;
        G.set('sub_sapao'); G.removeNpc('sapao'); G.sfx('star');
        await G.say('Sapão do Lodo', 'Croac... desculpa o grito. A névoa me deixa rouco.', { sprite: 'sapo_lama' });
        await G.pipoca('O caminho do norte abriu!');
      } }],
      hint: 'O Sapão bloqueia o norte. Vamos libertar ele!',
    },
    // Sala das Alavancas (escura): Chave Grande
    'toca:-1,-2': {
      name: 'Sala das Lanternas', seed: 89, dark: true,
      map: [
        '########################',
        '#~~~~~~~~~~C~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~#',
        '#......................#',
        '#...R....R....R....R...#',
        '#......................#',
        '#...L....L....L....L...#',
        '#......................#',
        '#....S.................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '###########,############',
      ],
      at: { '4,4': { lit: true }, '9,4': { lit: false }, '14,4': { lit: true }, '19,4': { lit: true }, '5,8': { text: 'Alavanca para cima só onde a lanterna brilha.' }, '11,1': { big: true, loot: 'chave_grande' } },
      enemies: [{ type: 'vagalume_bravo', x: 7, y: 10, lvl: 16 }, { type: 'lanterninha', x: 17, y: 9, lvl: 16 }, { type: 'libelula', x: 21, y: 5, lvl: 16 }],
      puzzle: (G, w) => {
        const lev = w.ents.filter(e => e.kind === 'lever'), tor = w.ents.filter(e => e.kind === 'torch');
        return lev.every(l => { const t = tor.find(t => t.x === l.x); return !!(t && t.lit) === !!l.on; });
      },
      puzzleRepeat: false,
      onEnter: async G => { if (G.flag('solved:toca:-1,-2')) { G.world.map[2][11] = '='; G.world.redrawTile(0, 0); } },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(4);
        G.world.map[2][11] = '='; G.world.redrawTile(0, 0);
        Gfx.Particles.burst(11 * 16 + 8, 2 * 16 + 8, 26, { colors: ['#ffe060', '#ffffff', '#e6f27a'], speed: 1.8, life: 40 });
        await G.pipoca('A ponte para o baú grande! Que esperteza!');
      },
      hint: 'Copie as lanternas: alavanca ligada embaixo de luz acesa.',
    },
    // Fonte antes do chefe
    'toca:0,-2': {
      name: 'Ninho do Descanso', seed: 91,
      map: [
        '###########K############',
        '#~~R.......,.......R~~~#',
        '#~~........,........~~~#',
        '#..........,...........#',
        '#.....F....,.S.........#',
        '#..........,...........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#~~........,,........~~#',
        '#~~R.......,,.......R~~#',
        '#~~~.......,,.......~~~#',
        '###########,,###########',
      ],
      at: { '11,0': { big: true }, '3,1': { lit: true }, '19,1': { lit: true }, '3,10': { lit: true }, '20,10': { lit: true }, '13,4': { text: 'Aqui dorme o Jacaré. Por favor, não faça barulho.' } },
      onEnter: async G => {
        if (G.flag('ninho_visto')) return; G.set('ninho_visto');
        await G.pipoca('Que ronco alto! É atrás daquela porta vermelha.');
        await G.pipoca('Lembra da Sábia: quando ele bocejar, Defenda!');
      },
      hint: 'A porta vermelha precisa da Chave Grande. Está a oeste!',
    },
    // Chefe
    'toca:0,-3': {
      name: 'Cama do Jacaré', seed: 93, music: 'caverna',
      map: [
        '########################',
        '#~~~~~~~~~R,R~~~~~~~~~~#',
        '#~~~~......,......~~~~~#',
        '#~~........,........~~~#',
        '#..........,...........#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#~~....................#',
        '#~~~.................~~#',
        '#~~~~......,......~~~~~#',
        '###########,############',
      ],
      at: { '10,1': { lit: true }, '12,1': { lit: true } },
      npcs: [{ id: 'jacare_npc', name: 'Jacaré Bocejo', sprite: 'jacare_bocejo', x: 11, y: 3, if: P => !P.flags.pedra3 }],
      triggers: [
        { x: 1, y: 6, w: 22, h: 3, once: 'jacare_visto', if: P => !P.flags.pedra3, run: async G => {
          await G.say('Jacaré Bocejo', 'Hmmm? Quem está fazendo barulho na minha toca?', { sprite: 'jacare_bocejo' });
          await G.say('Jacaré Bocejo', 'A névoa não me deixa dormir! Estou BRAVO!', { sprite: 'jacare_bocejo' });
          await G.pipoca('Quando ele bocejar, a gente Defende em silêncio!');
          const r = await G.battle([{ type: 'jacare_bocejo' }], { music: 'boss' });
          if (r === 'win') await winJacare(G); else if (r === 'lose') G.set('jacare_visto', false);
        } },
        { x: 1, y: 6, w: 22, h: 3, if: P => P.flags.jacare_visto && !P.flags.pedra3, run: async G => {
          await G.say('Jacaré Bocejo', 'Você de novo? Aaahh... que sono bravo!', { sprite: 'jacare_bocejo' });
          const r = await G.battle([{ type: 'jacare_bocejo' }], { music: 'boss' });
          if (r === 'win') await winJacare(G);
        } },
        { x: 11, y: 1, if: P => P.flags.pedra3, run: async G => { await G.warp('pantano:3,0', 19, 7, 'down'); } },
      ],
      hint: 'Depois do Jacaré, o caminho iluminado leva para fora.',
    },
  });
})();
