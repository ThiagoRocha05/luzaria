// Região 4: Costa das Conchas (praia) + masmorra Farol de Coral.
(function () {
  // ---------- Inimigos da região (faixa 17-22) ----------
  if (window.Data && Data.ENEMIES && Data.ENEMIES.caranguejinho) {
    Object.assign(Data.ENEMIES.caranguejinho, { lvl: 17, region: 4 });
    Object.assign(Data.ENEMIES.agua_viva, { lvl: 18, region: 4 });
    Object.assign(Data.ENEMIES.gaivota_ladra, { lvl: 18, region: 4 });
    Object.assign(Data.ENEMIES.ostra_brava, { lvl: 19, region: 4 });
    Object.assign(Data.ENEMIES.rei_pinca, { lvl: 22, hp: 3.4, atk: 1.1, region: 4 });
    Object.assign(Data.ENEMIES, {
      tubarao_bolha: { name: 'Tubarão Bolha', elem: 'agua', lvl: 21, hp: 2.2, atk: 1.05, def: 1.1, agi: 8, ai: ['boss_tubarao'], boss: true, region: 4 },
    });
  }
  if (window.Data && Data.ITEMS) {
    Object.assign(Data.ITEMS, { estrela_mar: { name: 'Estrela-do-mar da Sorte', kind: 'key', icon: 'estrela', desc: 'Do Pescador Bigode.' } });
  }

  // ---------- Chefes ----------
  if (window.Bosses) {
    const wait = s => new Promise(r => Tween.wait(s, r));
    const summon = (sc, type, lvl, n) => {
      const list = [];
      for (let i = 0; i < n; i++) { const d = sc.makeEnemy(type, lvl, sc.enemies.length + i); d.x = Engine.W + 40; list.push(d); }
      sc.enemies.push(...list); sc.layout();
      sc.enemies.forEach(o => { if (!o.removed && !o.dead) Tween.to(o, { x: o.tx }, 0.4, 'outQuad'); });
    };
    // Tubarão Bolha: enquanto as águas-vivas vivem, a bolha protege. Derrube-as primeiro.
    Bosses.boss_tubarao = async (sc, e) => {
      const helpers = sc.alive().filter(o => o !== e && o.type === 'agua_viva');
      if (helpers.length && !e.shell) { e.shell = true; Audio.sfx('block'); await sc.say('As águas-vivas sopram uma bolha no tubarão!'); }
      if (!helpers.length && e.shell) {
        e.shell = false; e.stunned = 1; e.charging = false; Audio.sfx('miss'); Engine.shake = 5;
        sc.num(e.x, e.ty - 60, 'PLOC!', '#b0f0ff');
        await sc.say('A bolha estourou! O tubarão ficou tonto!');
        return;
      }
      if (e.charging) { e.charging = false; await sc.enemyHit(e, 2.0, 'ONDA'); return; }
      if (!e.called && e.hp <= e.maxhp * 0.5) {
        e.called = true; await sc.say('Tubarão: "Bolhinhas, voltem!"'); summon(sc, 'agua_viva', Math.max(1, e.lvl - 2), 2 - helpers.length || 1); await wait(0.45);
        e.shell = true; await sc.say('A bolha voltou. Acerte as águas-vivas!'); return;
      }
      if (e.turns % 3 === 0) { e.charging = true; Audio.sfx('magic'); await sc.say('O tubarão nada em círculos... Vem onda! Defenda!'); return; }
      await sc.enemyHit(e, 1);
    };
    // Rei Pinça: carapaça fechada (dano baixo). Ergue as garras e avisa; Defender prende a pinça no escudo.
    Bosses.boss_pinca = async (sc, e) => {
      if (!e.called && e.hp <= e.maxhp * 0.5) {
        e.called = true; e.shell = true; e.charging = false;
        await sc.say('Rei Pinça: "Guardas! Protejam o rei!"');
        summon(sc, 'caranguejinho', Math.max(1, e.lvl - 4), 2); await wait(0.45);
        return;
      }
      if (e.charging) {
        e.charging = false;
        if (sc.hero.defending) {
          Tween.to(e, { lunge: 1 }, 0.2, 'inQuad'); await wait(0.22);
          Audio.sfx('block'); Engine.shake = 8; Tween.to(e, { lunge: 0 }, 0.3);
          sc.num(sc.heroPos().x, sc.heroPos().y - 60, 'CLANC!', '#8ad8ff');
          e.stunned = 1; e.shell = false;
          await sc.say('A pinça ficou presa no escudo! Ataque agora!');
          return;
        }
        e.shell = false; await sc.enemyHit(e, 2.2, 'PINÇADA'); e.shell = true; return;
      }
      if (e.turns % 3 === 0) { e.charging = true; e.shell = false; Audio.sfx('magic'); await sc.say('O Rei Pinça ergueu as garras! Defenda!'); return; }
      e.shell = true; await sc.enemyHit(e, 1);
    };
  }

  // ---------- Personagens ----------
  const capita = { name: 'Capitã Gaivota', sprite: 'gaivota_capita' };
  const vo = { name: 'Vó Lenta', sprite: 'tartaruga' };
  const bigode = { name: 'Pescador Bigode', sprite: 'pescador' };
  const gaiv = { name: 'Gaivota', sprite: 'gaivota_ladra' };
  const siri = { name: 'Dona Siri', look: { skin: 1, hairColor: 2, cloth: 5, hair: 'coque' } };
  const estrelas = P => (P.keys && P.keys.estrela_mar) || 0;

  // maré da Ponta da Maré: faixa de areia entre a praia e a ilha do farol
  const BAR = []; for (let x = 9; x <= 15; x++) BAR.push(x);
  function setTide(G, low) { for (const x of BAR) { G.world.map[6][x] = low ? ':' : '~'; G.world.map[7][x] = low ? ':' : '~'; } G.world.redrawTile(0, 0); }
  async function animTide(G, low) {
    G.sfx('water'); G.shake(3);
    const xs = low ? BAR : BAR.slice().reverse();
    for (const x of xs) {
      G.world.map[6][x] = low ? ':' : '~'; G.world.map[7][x] = low ? ':' : '~'; G.world.redrawTile(x, 6);
      Gfx.Particles.burst(x * 16 + 8, 7 * 16 + 8, 8, { colors: ['#ffffff', '#b0f0ff', '#4ac0e8'], speed: 1.4, g: 0.06, life: 26, size: 2 });
      G.sfx('step'); await G.wait(0.14);
    }
    G.shake(2);
  }
  const syncLevers = (G, on) => G.world.ents.forEach(e => { if (e.kind === 'lever') e.on = on; });

  registerRegion({
    id: 'costa', num: 4, name: 'Costa das Conchas', biome: 'costa', music: 'vale',
    objective: P => {
      if (P.flags.pedra4) return 'Siga a leste do Cabo para o Deserto Dourado.';
      if (P.flags.chave_grande_farol) return 'Suba o Farol de Coral e liberte o Rei Pinça.';
      if (P.flags.mare_baixa || P.flags.mare_subiu) return 'Entre no Farol de Coral, na ilha da Ponta da Maré.';
      return 'Fale com a Capitã Gaivota no Porto Caramujo.';
    },
  }, {
    // ---------------- Praia da Chegada ----------------
    'costa:0,0': {
      name: 'Praia da Chegada', seed: 91,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..::.....#...#..."""..T',
        'T.::::....#C..#..""""..T',
        'T..::.....#...#...""..oT',
        'T.........##B##........T',
        '::::::::::::::::::::::::',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        'T:::::o:::::::::::o::::T',
        '~~:::::::::::::::$:::~~~',
        '~~~~~::::::::~~~~:::~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      exits: { w: 'pantano:3,0' },
      at: {
        '11,2': { loot: () => Data.makeEquip('braceletes', 'ouro', { rarity: 3, perk: 'thorns', name: 'Braceletes de Coral Vivo' }) },
        '17,9': { item: 'estrela_mar' },
      },
      enemies: [{ type: 'caranguejinho', x: 6, y: 9, lvl: 17 }, { type: 'agua_viva', x: 15, y: 8, lvl: 17 }, { type: 'gaivota_ladra', x: 19, y: 2, lvl: 18 }, { type: 'estrela_mar', x: 4, y: 4, lvl: 17 }],
      triggers: [{ x: 0, y: 5, w: 3, h: 3, once: 'r4_intro', run: async G => {
        await G.pipoca('Que cheiro de mar! Areia quentinha nos pés!');
        await G.pipoca('Olha, conchas por todo lado! Posso guardar umas?');
        await G.pipoca('Ali na frente tem um porto. Vamos perguntar o caminho!');
      } }],
      hint: 'Aquela pedra azul fecha um cantinho. Com mais força, a gente empurra!',
    },

    // ---------------- Porto Caramujo (vila) ----------------
    'costa:1,0': {
      name: 'Porto Caramujo', music: 'vila', safe: true, seed: 93,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..HHHH.....T...HHHH...T',
        'T..HHHH.....T...HHHH...T',
        'T....D.................T',
        'T....,...S........%%...T',
        ':....,.................:',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '........F...............',
        'T::::::::::,,::::::::::T',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~~~~~~~~~,,~~~~~~~~~~~',
      ],
      roofs: [190, 20],
      at: { '9,4': { text: 'Porto Caramujo. Sul: Recife. Leste: Dunas e a Ponta da Maré.' } },
      warps: [{ x: 5, y: 3, to: 'casa_porto:0,0', tx: 11, ty: 11, dir: 'up' }],
      hint: 'A Capitã Gaivota sabe tudo sobre o mar. Vamos falar com ela!',
      npcs: [
        { id: 'capita', ...capita, x: 15, y: 7, talk: async G => {
          const S = (t) => G.say(capita.name, t, capita);
          if (G.flag('pedra4')) {
            await S('As cores voltaram ao mar! Venha, vamos comemorar!');
            await S('Com braceletes de concha, pedra azul ninguém desconcha!');
            await S('Pedras azuis lá atrás, agora empurra quem é capaz!');
            return;
          }
          if (!G.flag('capita_ok')) {
            await S('Ahoy, marujo pequenino! O mar te trouxe por destino!');
            await S('No farol mora um rei de pinça, bravo e cheio de birra!');
            await S('Puxe o sino na Ponta da Maré. O mar abre um caminho!');
            G.set('capita_ok');
            await G.pipoca('Ela fala tudo rimando! Que legal... e que difícil!');
            return;
          }
          if (G.flag('gaivota_solta') && !G.flag('capita_gaiv')) {
            G.set('capita_gaiv');
            await S('Soltou a gaivota da rede? Coração grande como a maré!');
            await S('Tome este presente, gente boa merece o que é decente!');
            await G.give('cristal', 3);
            return;
          }
          await S('O farol fica a leste e ao sul. Vá firme, céu azul!');
        } },
        { id: 'bigode', ...bigode, x: 10, y: 8, fixedDir: 'down', talk: async G => {
          const P = G.p; const S = (t) => G.say(bigode.name, t, bigode);
          if (G.flag('bigode_done')) { await S('Miau-rejada! Desde que voltaram, só pesco peixão!'); return; }
          if (!G.flag('quest_estrelas')) {
            await S('Miau-rejada! Que dia, que dia!');
            await S('A ventania levou minhas 3 estrelas-do-mar da sorte!');
            await S('Sem elas, nem um peixinho morde minha isca.');
            const c = await G.choice('Procurar as estrelas-do-mar?', [{ label: 'Eu procuro!', icon: 'estrela', hue: 45 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_estrelas'); G.kind(1); await S('Miau! Elas brilham na areia da praia. Boa sorte!'); }
            else await S('Tudo bem. Eu fico aqui... pescando nada.');
            return;
          }
          const k = estrelas(P);
          if (k < 3) { await S(`Você achou ${k} de 3. Procure nas praias perto daqui!`); return; }
          await S('As três! Miau-rejada das boas! Obrigado, marujo!');
          delete P.keys.estrela_mar; G.set('bigode_done'); G.kind(1);
          await S('Tome meu arpão de ouro. Ele dá sorte também!');
          await G.give(Data.makeEquip('arma', 'ouro', { type: 'lanca', rarity: 3, elem: 'agua', perk: 'lucky', name: 'Arpão do Bigode' }));
        } },
        { id: 'gaivota_amiga', ...gaiv, name: 'Gaivota Amiga', x: 20, y: 8, if: P => P.flags.gaivota_solta && !P.flags.gaivota_presente, talk: async G => {
          await G.say('Gaivota Amiga', 'Quá! Lembra de mim? A da rede!', gaiv);
          await G.say('Gaivota Amiga', 'Eu devolvi o chapéu da Vó. Isso é pra você.', gaiv);
          await G.give('pena');
          await G.say('Gaivota Amiga', 'Segredo: perto do farol, o mar esconde um cristal.', gaiv);
          G.set('gaivota_presente'); G.removeNpc('gaivota_amiga');
        } },
        { id: 'menina_porto', name: 'Marina', look: { skin: 3, hairColor: 0, cloth: 6, hair: 'trancas' }, x: 6, y: 5, wander: true, talk: async G => {
          const look = { skin: 3, hairColor: 0, cloth: 6, hair: 'trancas' };
          if (G.flag('pedra4')) { await G.say('Marina', 'O mar ficou azulzinho de novo! Que lindo!', { look }); return; }
          await G.say('Marina', 'Água-viva dá soninho. Defenda quando ela brilhar!', { look });
          await G.say('Marina', 'Golpes de planta vencem bichos do mar!', { look });
        } },
      ],
    },
    'casa_porto:0,0': {
      name: 'Loja da Dona Siri', biome: 'casa', music: 'vila', safe: true,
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
      warps: [{ x: 11, y: 12, to: 'costa:1,0', tx: 5, ty: 4, dir: 'down' }],
      deco: [{ type: 'barrel', x: 7, y: 3 }, { type: 'barrel', x: 8, y: 3 }, { type: 'shelf', x: 15, y: 3 }, { type: 'table', x: 11, y: 6 }, { type: 'pot', x: 16, y: 10 }],
      npcs: [{ id: 'siri', ...siri, x: 13, y: 4, talk: async G => {
        await G.say(siri.name, 'Bem-vind{o|a}! Tudo fresquinho, direto do mar!', siri);
        await G.shop(['pao', 'pocao', 'antidoto', 'pena']);
      } }],
    },

    // ---------------- Recife da Vó Lenta ----------------
    'costa:1,1': {
      name: 'Recife da Vó Lenta', seed: 95,
      map: [
        '~~~~~~~~~~~,,~~~~~~~~~~~',
        '~~~~~~~~~~:,,:~~~~~~~~~~',
        '~~~~:::::::,,::::::xxx~~',
        '~~~::::::::,,:::::::xCx~',
        '~~::"""::::,,::::::::x:~',
        '~:::"""::::,,:::::::::::',
        '~::::::::::,,,,,,,,,,,,,',
        '~:::::::::::::::::::::::',
        '~::::::::::::::::::::::~',
        '~~:::::o::::::::::o:::~~',
        '~~~::::::::::$::::::~~~~',
        '~~~~~~::::::::::~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      at: { '21,3': { loot: 'equip+' }, '13,10': { item: 'cristal' } },
      triggers: [{ x: 10, y: 3, w: 4, h: 1, once: 'chuvisca_frag_r4', run: async G => {
        G.world.ents.push({ kind: 'npc', id: 'chuv_frag2', name: 'Rainha Chuvisca', sprite: 'chuvisca', x: 15, y: 5, px: 15 * 16, py: 5 * 16, dir: 'left', solid: true, anim: 0 });
        await G.pipoca('Olha, ela está com uma concha no ouvido!');
        await G.say('Rainha Chuvisca', 'O mar conta de festas. Com música e bolo.', { sprite: 'chuvisca' });
        await G.say('Rainha Chuvisca', 'Eu nunca fui chamada pra nenhuma. Nem uma.', { sprite: 'chuvisca' });
        const c = await G.choice('O que você faz?', [{ label: 'Chamar pra uma festa', icon: 'estrela', hue: 48 }, { label: 'Ficar quiet{o|a}', icon: 'fugir', hue: 215 }]);
        if (c === 0) {
          G.kind(2); G.sfx('star');
          await G.say('Rainha Chuvisca', 'Uma festa? Comigo? ...Hihi. Não. Quer dizer, quem sabe.', { sprite: 'chuvisca' });
          await G.pipoca('Ela sorriu! Eu vi! Foi rapidinho, mas eu vi!');
        } else {
          await G.say('Rainha Chuvisca', 'Esquece. Não ouvi nada de bom mesmo.', { sprite: 'chuvisca' });
          await G.pipoca('Um dia a gente chama ela. Combinado?');
        }
        await G.walkNpc('chuv_frag2', 'rrrrrr', 0.14); G.removeNpc('chuv_frag2');
      } }],
      enemies: [{ type: 'agua_viva', x: 7, y: 3, lvl: 18 }, { type: 'caranguejinho', x: 17, y: 4, lvl: 18 }, { type: 'ostra_brava', x: 20, y: 9, lvl: 19 }],
      npcs: [
        { id: 'vo_lenta', ...vo, x: 5, y: 8, talk: async G => {
          const S = (t) => G.say(vo.name, t, vo);
          if (G.flag('pedra4')) { await S('Ooolha... só... as cores... do pôr do sol...'); await S('Valeu... a pena... esperar... cem anos.'); return; }
          if (!G.flag('gaivota_feita')) {
            await S('Oooolá... netinh{o|a}... que... pressa... é essa?');
            await S('Aquela... gaivota... roubou... meu chapéu...');
            await S('E agora... ficou... presa... na rede. Hmmm...');
            return;
          }
          if (G.flag('gaivota_solta') && !G.flag('vo_presente')) {
            G.set('vo_presente');
            await S('Você... soltou... ela. Bondade... é devagar... mas chega.');
            await G.give('pao', 2);
            return;
          }
          await S('A maré... baixa... com o sino... da Ponta...');
          await S('Eu... levei... três dias... para chegar... aqui.');
        } },
        { id: 'gaivota_rede', ...gaiv, name: 'Gaivota na rede', x: 15, y: 10, if: P => !P.flags.gaivota_feita, talk: async G => {
          await G.say('Gaivota na rede', 'Quá! Socorro! Me enrolei toda nessa rede!', gaiv);
          await G.pipoca('É a gaivota que roubou o chapéu da Vó...');
          const c = await G.choice('O que você faz?', [{ label: 'Soltar a gaivota', icon: 'coracao', hue: 130 }, { label: 'Deixar ela lá', icon: 'fugir', hue: 215 }]);
          G.set('gaivota_feita');
          if (c === 0) {
            G.kind(2); G.set('gaivota_solta'); G.sfx('heal');
            await G.say('Gaivota na rede', 'Livre! Obrigada! Vou devolver o chapéu, prometo!', gaiv);
            await G.walkNpc('gaivota_rede', 'uuuuu', 0.08);
          } else {
            await G.say('Gaivota na rede', 'Quá... tá bom... eu mereço...', gaiv);
            await G.pipoca('Hmm. O Pescador Bigode deve soltar ela depois.');
          }
          G.removeNpc('gaivota_rede');
        } },
      ],
      hint: 'Espinhos roxos guardam aquele baú. Sua espada corta isso!',
    },

    // ---------------- Dunas das Conchas (puzzle) ----------------
    'costa:2,0': {
      name: 'Dunas das Conchas', seed: 97,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T#####...:::::::::::"".T',
        'T#.$.#..::S:::_:::_::".T',
        'T#...#..:::::::::::::::T',
        'T##o##..:::::b::::b::::T',
        '::::::::::::::::::::::::',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        'T::::::::::o:::::"""":.T',
        'T..::::::::::::::"""".$T',
        'T.::::::f:::::::::::o..T',
        'T.:::::::::::::$:::::..T',
        'TTTT::TTTTTTTTTTTTTTTTTT',
      ],
      at: { '3,2': { item: 'coracao' }, '10,2': { text: 'Duas pedrinhas, duas placas. A duna abre o cofre.' }, '15,11': { item: 'cristal' }, '22,9': { item: 'estrela_mar' } },
      enemies: [{ type: 'caranguejinho', x: 6, y: 9, lvl: 18 }, { type: 'ostra_brava', x: 19, y: 9, lvl: 19 }, { type: 'gaivota_ladra', x: 9, y: 3, lvl: 18 }, { type: 'polvo_tinta', x: 15, y: 5, lvl: 18 }],
      puzzle: (G, w) => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed),
      onEnter: async G => { if (G.flag('solved:costa:2,0')) { G.world.map[4][3] = ':'; G.world.redrawTile(3, 4); } },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(4);
        G.setTile(3, 4, ':');
        Gfx.Particles.burst(3 * 16 + 8, 4 * 16 + 8, 26, { colors: ['#f0dca0', '#ffffff', '#f08aa0'], speed: 2, life: 40, size: 2 });
        await G.pipoca('A pedra rolou! Tem um coração no cofre!');
      },
      hint: 'Empurre as pedrinhas para as placas amarelas.',
    },

    // ---------------- Ponta da Maré (momento uau) ----------------
    'costa:2,1': {
      name: 'Ponta da Maré', seed: 99,
      map: [
        'TTTT::TTTTTT~~~~~~~~~~~~',
        'T..S::....~~~~~~~~~~~~~~',
        'T..::::...~~~~~~:HHH:~~~',
        'T..:::::.~~~~~~~:HHH:~~~',
        'T...L::::~~~~~~~::D::~~~',
        ':::::::::~~~~~~~:::::~~~',
        ',,,,,,,,:~~~~~~~::::L:~~',
        ':::::::::~~~~~~~:::::~~~',
        'T:::::::~~~~~~~~~:::~~~~',
        'T::::::~~~~~~~~~~~~~~~~~',
        'T"":::~~~~~~~~~~~~~~~~~~',
        'T""::~~~~~~~~~~~~~~~~~~~',
        'TTTT~~~~~~~~~~~~~~~~~~~~',
      ],
      at: { '3,1': { text: 'Sino da Maré: puxe e o mar dá passagem.' } },
      warps: [{ x: 18, y: 4, to: 'farol:0,0', tx: 11, ty: 11, dir: 'up' }],
      enemies: [{ type: 'gaivota_ladra', x: 6, y: 9, lvl: 19 }, { type: 'ostra_brava', x: 2, y: 10, lvl: 19 }, { type: 'caranguejinho', x: 6, y: 2, lvl: 18 }, { type: 'polvo_tinta', x: 2, y: 4, lvl: 19 }],
      puzzleRepeat: true,
      puzzle: (G, w) => w.ents.some(e => e.kind === 'lever' && e.on !== G.flag('mare_baixa')),
      onEnter: async G => {
        const low = G.flag('mare_baixa');
        syncLevers(G, low);
        if (low) setTide(G, true);
      },
      onSolve: async G => {
        const low = !G.flag('mare_baixa');
        G.set('mare_baixa', low); syncLevers(G, low);
        G.sfx('door');
        await G.wait(0.3);
        if (low) {
          await G.say(null, 'DONG... DONG... o sino ecoou pelo mar.', { color: '#5ac8d8' });
          await animTide(G, true);
          G.flash('#e0faff');
          if (!G.flag('mare_vista')) {
            G.set('mare_vista');
            await G.pipoca('Uau! O mar foi embora e deixou um caminho de areia!');
            await G.pipoca('Corre pra ilha do farol antes que ele volte!');
          }
        } else {
          await animTide(G, false);
          await G.pipoca('Splash! A maré subiu de novo.');
        }
      },
      triggers: [{ x: 16, y: 5, w: 5, h: 1, once: 'mare_subiu', if: P => P.flags.mare_baixa && !P.flags.pedra4, run: async G => {
        G.shake(5); G.sfx('water');
        await G.pipoca('Ei... ouviu isso? Que barulhão é esse?');
        G.set('mare_baixa', false); syncLevers(G, false);
        await animTide(G, false);
        G.flash('#b0f0ff');
        await G.pipoca('Eita! A maré voltou! Agora é o farol ou nada!');
        await G.pipoca('Calma, tem outro sino aqui na ilha. Ufa!');
      } }],
      hint: 'Puxe a alavanca do sino. A maré vai baixar!',
    },

    // ---------------- Cabo Leste (saída) ----------------
    'costa:3,0': {
      triggers: ([{ x: 23, y: 4, w: 1, h: 5, if: P => !P.flags.pedra4, run: async G => { await G.say('Siri Guarda', 'Primeiro liberte o Rei Pinça, tá bom?', { look: { skin: 2, hairColor: 1, cloth: 3, hair: 'curtinho' } }); await G.walkHero('l'); } }]),
      name: 'Cabo Leste', seed: 101,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T:::#...#:::::::::#####T',
        'T:::#C..#::::::::::#C#.T',
        'T:::#...#:::::::::::I::T',
        'T:::##B##::::::"":::::.T',
        '::::::::::::::::::::::::',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '::::::::::::::::::::::::',
        'T:::o::::::"""::::::o::T',
        '~::::::::::::::::::::$~~',
        '~~~:::::::::$::::::~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      exits: { e: 'deserto:0,0' },
      at: {
        '5,2': { loot: () => Data.makeEquip('escudo', 'ouro', { rarity: 3, elem: 'agua', perk: 'regen', name: 'Escudo Concha-Rainha' }) },
        '20,2': { loot: 'equip+' },
        '12,10': { item: 'cristal' },
        '21,9': { item: 'estrela_mar' },
      },
      enemies: [{ type: 'caranguejinho', x: 12, y: 2, lvl: 19 }, { type: 'agua_viva', x: 16, y: 8, lvl: 19 }, { type: 'gaivota_ladra', x: 9, y: 9, lvl: 20 }, { type: 'polvo_tinta', x: 2, y: 5, lvl: 19 }],
      npcs: [
        { id: 'breve_deserto', name: 'Siri Guarda', look: { skin: 2, hairColor: 1, cloth: 3, hair: 'curtinho' }, x: 22, y: 6, if: P => !window.SCREENS || !SCREENS['deserto:0,0'] || !P.flags.pedra4, talk: async G => {
          const look = { skin: 2, hairColor: 1, cloth: 3, hair: 'curtinho' };
          if (!G.flag('pedra4')) { await G.say('Siri Guarda', 'Areia demais lá adiante! Primeiro liberte o Rei Pinça.', { look }); return; }
          await G.say('Siri Guarda', 'Em breve: Deserto Dourado! Tá quente demais ainda.', { look });
        } },
      ],
      hint: 'Gelo em volta daquele baú. Só fogo derrete isso!',
    },
  });

  // ================= Masmorra: Farol de Coral =================
  registerRegion({ id: 'farol', num: 4, name: 'Farol de Coral', biome: 'masmorra_costa', music: 'caverna', objective: P => P.flags.pedra4 ? 'Siga a leste do Cabo para o Deserto Dourado.' : P.flags.chave_grande_farol ? 'Suba ao topo do farol.' : 'Ache a chave grande do farol.' }, {
    'farol:0,0': {
      name: 'Farol de Coral', seed: 111,
      map: [
        '###########,,###########',
        '#~~~......,,,,......~~~#',
        '#~~.......,,,,.......~~#',
        '#.........,,,,.........#',
        '#...S.....,,,,.........#',
        '#.........,,,,..........',
        '#.........,,,,,,,,,,,,,,',
        '#.........,,,,..........',
        '#.........,,,,.........#',
        '#~~.......,,,,.......~~#',
        '#~~~......,,,,......~~~#',
        '#.........,,,,.........#',
        '###########,,###########',
      ],
      at: { '4,4': { text: 'Farol de Coral. O Rei Pinça mora lá no topo.' } },
      warps: [{ x: 11, y: 12, to: 'costa:2,1', tx: 18, ty: 5, dir: 'down' }, { x: 12, y: 12, to: 'costa:2,1', tx: 18, ty: 5, dir: 'down' }],
      enemies: [{ type: 'caranguejinho', x: 5, y: 7, lvl: 19 }, { type: 'agua_viva', x: 18, y: 3, lvl: 19 }, { type: 'estrela_mar', x: 9, y: 5, lvl: 19 }],
      onEnter: async G => {
        if (G.flag('farol_intro')) return; G.set('farol_intro');
        await G.pipoca('Que lugar brilhante! Parece dentro de uma concha.');
      },
      hint: 'Leste tem uma sala com pedrinhas. Norte, um corredor.',
    },
    'farol:1,0': {
      name: 'Câmara das Pedrinhas', seed: 113,
      map: [
        '########################',
        '#......#######.........#',
        '#......#..C..#...._....#',
        '#......#.....#.........#',
        '#......###o###...b.....#',
        '.......................#',
        '.......................#',
        '...........b...........#',
        '#......................#',
        '#.....~~~~......_......#',
        '#.....~~~~.............#',
        '#......................#',
        '########################',
      ],
      at: { '10,2': { loot: 'chave' } },
      enemies: [{ type: 'ostra_brava', x: 4, y: 10, lvl: 20 }, { type: 'gaivota_ladra', x: 20, y: 10, lvl: 19 }, { type: 'estrela_mar', x: 2, y: 5, lvl: 19 }],
      puzzle: (G, w) => w.ents.filter(e => e.kind === 'plate').every(p => p.pressed),
      onEnter: async G => { if (G.flag('solved:farol:1,0')) { G.world.map[4][10] = '.'; G.world.redrawTile(10, 4); } },
      onSolve: async G => {
        G.shake(4); G.setTile(10, 4, '.');
        Gfx.Particles.burst(10 * 16 + 8, 4 * 16 + 8, 22, { colors: ['#b0f0ff', '#ffffff', '#f08aa0'], speed: 2, life: 36, size: 2 });
        await G.pipoca('A pedra do cofre sumiu! Tem um baú lá dentro!');
      },
      hint: 'Uma pedrinha em cada placa amarela abre o cofre.',
    },
    'farol:0,-1': {
      name: 'Corredor das Ostras', seed: 115,
      map: [
        '###########,,###########',
        '###########K############',
        '#~~~~~.....,,.....~~~~~#',
        '#~~~~......,,......~~~~#',
        '#..o.......,,.......o..#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#~~~.......,,.......~~~#',
        '#~~~~......,,......~~~~#',
        '#..........,,..........#',
        '#..$.......,,..........#',
        '#..........,,..........#',
        '###########,,###########',
      ],
      at: { '3,10': { item: 'cristal' } },
      enemies: [{ type: 'ostra_brava', x: 5, y: 5, lvl: 20 }, { type: 'agua_viva', x: 17, y: 5, lvl: 20 }, { type: 'caranguejinho', x: 18, y: 10, lvl: 20 }, { type: 'polvo_tinta', x: 9, y: 8, lvl: 20 }],
      hint: 'Porta trancada! A chave deve estar na sala do leste.',
    },
    'farol:0,-2': {
      name: 'Sala das Alavancas', seed: 117,
      map: [
        '###########,,###########',
        '#..........,,..........#',
        '#..........,,..........#',
        '#...L...L..,,..L...S...#',
        '#..........,,..........#',
        '#..........,,.........o.',
        '#..........,,,,,,,,,,,o.',
        '#..........,,.........o.',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '###########,,###########',
      ],
      at: { '19,3': { text: 'A da esquerda e a da direita acordadas. A do meio dorme.' } },
      enemies: [{ type: 'caranguejinho', x: 5, y: 9, lvl: 20 }, { type: 'gaivota_ladra', x: 18, y: 10, lvl: 20 }, { type: 'estrela_mar', x: 6, y: 5, lvl: 20 }],
      puzzle: (G, w) => {
        const L = w.ents.filter(e => e.kind === 'lever').sort((a, b) => a.x - b.x);
        return L[0].on && !L[1].on && L[2].on;
      },
      onEnter: async G => {
        if (!G.flag('solved:farol:0,-2')) return;
        const L = G.world.ents.filter(e => e.kind === 'lever').sort((a, b) => a.x - b.x); L[0].on = true; L[2].on = true;
        for (const y of [5, 6, 7]) G.world.map[y][22] = '.'; G.world.redrawTile(22, 6);
      },
      onSolve: async G => {
        G.shake(5); G.sfx('door');
        for (const y of [5, 6, 7]) { G.setTile(22, y, '.'); Gfx.Particles.burst(22 * 16 + 8, y * 16 + 8, 10, { colors: ['#b0f0ff', '#ffffff'], speed: 1.6, life: 30 }); await G.wait(0.15); }
        await G.pipoca('As pedras do leste rolaram! Bora ver!');
      },
      hint: 'A placa diz: esquerda e direita acordadas, a do meio dormindo.',
    },
    'farol:1,-2': {
      name: 'Piscina do Tubarão', seed: 119,
      map: [
        '########################',
        '#~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~..................~~#',
        '#~....................~#',
        '#......................#',
        '.......................#',
        '....................C..#',
        '.......................#',
        '#......................#',
        '#~....................~#',
        '#~~..................~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~#',
        '########################',
      ],
      at: { '20,6': { big: true, loot: G => { G.set('chave_grande_farol'); return 'chave_grande'; } } },
      npcs: [{ id: 'tubarao', name: 'Tubarão Bolha', sprite: 'tubarao_bolha', x: 17, y: 6, if: P => !P.flags.tubarao_livre }],
      triggers: [{ x: 11, y: 1, w: 2, h: 11, if: P => !P.flags.tubarao_livre, run: async G => {
        await G.say('Tubarão Bolha', 'Blub blub! Essa chave é minha! Blub!', { sprite: 'tubarao_bolha' });
        await G.pipoca('As águas-vivas fazem a bolha dele! Acerte elas primeiro!');
        const r = await G.battle([{ type: 'agua_viva', lvl: 19 }, { type: 'tubarao_bolha' }, { type: 'agua_viva', lvl: 19 }], { music: 'boss' });
        if (r !== 'win') return;
        G.set('tubarao_livre'); G.removeNpc('tubarao');
        await G.say('Tubarão Bolha', 'Blub! Desculpa o susto. Eu só queria alguém para brincar.', { sprite: 'tubarao_bolha' });
        await G.say('Tubarão Bolha', 'Pode pegar a chave. Desculpa o susto!', { sprite: 'tubarao_bolha' });
      } }],
      hint: 'Derrube as águas-vivas e a bolha do tubarão estoura!',
    },
    'farol:0,-3': {
      name: 'Ninho de Descanso', seed: 121,
      map: [
        '###########,,###########',
        '###########K############',
        '#~~~~~~~~~.,,.~~~~~~~~~#',
        '#~~~~~~~~..,,..~~~~~~~~#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#.......F..,,..S.......#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '#..........,,..........#',
        '###########,,###########',
      ],
      at: { '11,1': { big: true }, '15,6': { text: 'Topo do farol. Toque a fonte antes de subir.' } },
      hint: 'A fonte cura e salva. A porta grande pede a Chave Grande.',
    },
    'farol:0,-4': {
      name: 'Topo do Farol', seed: 123, music: 'caverna',
      map: [
        '########################',
        '#~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~..................~~#',
        '#~....................~#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#~....................~#',
        '#~~.......,,.........~~#',
        '#~~~......,,........~~~#',
        '###########,,###########',
      ],
      npcs: [{ id: 'rei_npc', name: 'Rei Pinça', sprite: 'rei_pinca', x: 11, y: 4, if: P => !P.flags.pedra4 }],
      triggers: [{ x: 9, y: 7, w: 6, h: 2, if: P => !P.flags.pedra4, run: async G => {
        if (!G.flag('rei_visto')) {
          G.set('rei_visto');
          await G.say('Rei Pinça', 'Quem ousa subir no MEU farol? Clac clac!', { sprite: 'rei_pinca' });
          await G.say('Rei Pinça', 'A Chuvisca disse que o mar todo é meu!', { sprite: 'rei_pinca' });
          await G.pipoca('Quando ele erguer as garras, Defenda! A pinça trava!');
        } else await G.say('Rei Pinça', 'Voltou? Clac! Minha carapaça é invencível!', { sprite: 'rei_pinca' });
        const r = await G.battle([{ type: 'rei_pinca' }], { music: 'boss' });
        if (r === 'win') await winPinca(G);
      } }],
    },
  });

  async function winPinca(G) {
    G.removeNpc('rei_npc');
    await G.say('Rei Pinça', 'Clac clac... que vergonha, que vergonha. Um rei não belisca!', { sprite: 'rei_pinca' });
    await G.say('Rei Pinça', 'Um rei de verdade devolve o que não é dele.', { sprite: 'rei_pinca' });
    G.set('pedra4'); G.set('mare_baixa'); G.set('mare_subiu'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'O mar ganhou de volta o azul.');
    await G.give(Data.makeEquip('braceletes', 'prata', { name: 'Braceletes de Concha', ability: 'empurrar', unique: true, rarity: 3, elem: 'agua' }));
    await G.ability('empurrar', 'Agora você empurra pedras azuis!', 'Ande contra uma pedra azul grande.');
    await G.pipoca('Braceletes de concha! Vamos testar nas pedras azuis!');
    await G.pipoca('Lembra da pedra azul na Entrada da Floresta? Dá pra voltar!');
    await G.say('Rei Pinça', 'Vou abrir um redemoinho até a praia. Segurem firme!', { sprite: 'rei_pinca' });
    G.heal(); G.save();
    G.sfx('water'); G.shake(6);
    await G.warp('costa:2,1', 5, 6, 'right');
    await G.wait(0.4);
    // gancho: Chuvisca
    G.sfx('magic'); G.flash('#b0a0d8');
    await G.say('Rainha Chuvisca', 'Hunf! Quatro pedras? Que teimosia!', { sprite: 'chuvisca' });
    await G.say('Rainha Chuvisca', 'No deserto não chove nunca. Lá ninguém vai te ajudar!', { sprite: 'chuvisca' });
    await G.pipoca('Ela parecia... meio triste, né?');
    await G.pipoca('A Capitã vai querer saber. E as cores voltaram!');
    G.save();
  }
})();
