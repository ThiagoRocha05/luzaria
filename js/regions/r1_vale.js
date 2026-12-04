// Região 1: Vale do Amanhecer (pradaria) + casa da Vovó Ventania.
(function () {
  const vovo = { name: 'Vovó Ventania', sprite: 'vovo' };
  const coco = { name: 'Dona Cocó', sprite: 'galinha' };
  const esp = { name: 'Espelho Falante', sprite: 'espelho' };
  const CHICKS = ['chick1', 'chick2', 'chick3', 'chick4', 'chick5'];
  const chicksFound = P => CHICKS.filter(c => P.flags[c]).length;

  // pintinho fujão: NPC que some ao ser encontrado
  const chick = (id, x, y) => ({
    id, x, y, name: 'Pintinho', look: null, sprite: null, kind: 'npc', type: 'chick', deco: true,
    if: P => P.flags.quest_pintinhos && !P.flags[id],
    talk: async (G, n) => {
      G.sfx('star'); G.set(id); G.removeNpc(id);
      const k = chicksFound(G.p);
      await G.say(null, k < 5 ? `Piu! Você achou um pintinho! (${k} de 5)` : 'Piu piu! Achou todos os 5 pintinhos! Volte para a Dona Cocó.', { color: '#f0c040' });
    },
  });

  registerRegion({ id: 'vale', num: 1, name: 'Vale do Amanhecer', biome: 'vale', music: 'vale', objective: P => !P.flags.pedra1 ? (!P.flags.toca_entrou ? 'Ache a Toca do Javali, a leste da Colina dos Girassóis.' : !P.flags['door:javali:2,0:11,0'] ? 'Na toca: ache a chave e abra a porta do fundo.' : 'Libere o Javali Resmungão, do outro lado da porta.') : 'Pule a cerca ao norte da Toca do Javali e siga para a Floresta.' }, {
    // ---------------- Casa da Vovó (início) ----------------
    'casa_vovo:0,0': {
      name: 'Casa da Vovó Ventania', biome: 'casa', music: 'vila', safe: true,
      map: [
        '########################',
        '##....................##',
        '##....................##',
        '##....................##',
        '##.......,,,,,,.......##',
        '##.......,,,,,,.......##',
        '##.......,,,,,,.......##',
        '##....................##',
        '##....................##',
        '##....................##',
        '##....................##',
        '##....................##',
        '###########,############',
      ],
      warps: [{ x: 11, y: 12, to: 'vale:0,0', tx: 4, ty: 5, dir: 'down' }],
      deco: [
        { type: 'bed', x: 3, y: 2 }, { type: 'shelf', x: 6, y: 1 }, { type: 'shelf', x: 7, y: 1 }, { type: 'table', x: 12, y: 8 },
        { type: 'pot', x: 2, y: 10 }, { type: 'barrel', x: 20, y: 10 }, { type: 'anvil', x: 19, y: 6 }, { type: 'window', x: 10, y: 1, solid: false }, { type: 'window', x: 14, y: 1, solid: false },
        { type: 'egg', x: 17, y: 3, id: 'egg' },
      ],
      npcs: [
        { id: 'espelho', ...esp, x: 15, y: 2, fixed: true, talk: async G => {
          if (!G.flag('pedra1')) await G.say(esp.name, 'Eu mostro quem você é por fora. A coragem é por dentro!', esp);
          else await G.say(esp.name, 'Estou vendo uma pessoa cada vez mais forte!', esp);
        } },
        { id: 'vovo', ...vovo, x: 8, y: 6, if: P => P.flags.intro, talk: async (G) => {
          if (!G.flag('pedra1')) { await G.say(vovo.name, 'O Javali Resmungão fica a leste. Cuidado, ele avisa antes de correr!', vovo); await G.say(vovo.name, 'Quando ele disser "Vou correr", use Defender!', vovo); }
          else await G.say(vovo.name, 'Traga cristais e moedas. Eu melhoro sua armadura na bigorna!', vovo);
          const c = await G.choice('', [{ label: 'Melhorar armadura', icon: 'cristal', hue: 45 }, { label: 'Tchau, Vovó!', icon: 'coracao', hue: 330 }]);
          if (c === 0) await G.forge();
        } },
      ],
      onEnter: async G => {
        if (G.flag('intro')) return;
        G.world.busy = true;
        G.flash('#ffffff'); G.sfx('hit'); G.shake(5);
        await G.wait(0.6);
        await G.say(esp.name, 'Agora sei quem você é, {name}! Olhe, o ovo está mexendo!', esp);
        G.shake(3); G.sfx('bump'); await G.wait(0.4); G.shake(5); G.sfx('bump'); await G.wait(0.4);
        G.sfx('sneeze'); G.flash('#fff6c0');
        const egg = G.world.ents.find(e => e.id === 'egg'); if (egg) G.world.ents.splice(G.world.ents.indexOf(egg), 1);
        Gfx.Particles.burst(17 * 16 + 8, 3 * 16 + 14, 30, { colors: ['#fff4c0', '#ffe080', '#ffffff'], speed: 2, g: 0.1, life: 40, size: 2 });
        G.set('pipoca');
        await G.wait(0.5);
        await G.pipoca('Atchim! Oi! Eu sou o Pipoca! Você é {meu amigo|minha amiga}?');
        // o sol se apaga
        await G.wait(0.3);
        G.flash('#141018'); G.sfx('faint'); G.shake(4);
        await G.wait(0.6);
        await G.pipoca('Ei... ficou escuro! Cadê o sol?');
        G.set('intro');
        G.world.buildEntities();
        await G.say(vovo.name, '{name}! A Rainha Chuvisca roubou as Pedras do Sol!', vovo);
        await G.say(vovo.name, 'Você é {corajoso|corajosa}. Leve minha espada e essas maçãs.', vovo);
        await G.give(Data.makeEquip('arma', 'couro', { type: 'madeira', name: 'Espada de Madeira da Vovó' }));
        await G.give('maca', 3);
        await G.say(vovo.name, 'A primeira Pedra está com o Javali, a leste.', vovo);
        await G.pipoca('Eu vou junto! Eu sou pequeno, mas sou valente!');
        await G.say(null, 'Dica: toque no lado esquerdo para andar. Botão A fala e ataca.', { color: '#5ac85a' });
        G.world.busy = false;
      },
    },

    // ---------------- Ninho do Sol (vila) ----------------
    'vale:0,0': {
      name: 'Ninho do Sol', music: 'vila', safe: true, seed: 3,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T.f.......T,,T......f..T',
        'T.HHHH.....,,....HHHH..T',
        'T.HHHH.....,,....HHHH..T',
        'T...D......,,......D...T',
        'T...,......,,......,...T',
        'T...,,,,,,,,,,,,,,,,,,,,',
        'T.f.$...S....F......f...',
        'T..HHHH..........%%....T',
        'T..HHHH...f..........T.T',
        'T....D......""""....TTTT',
        'T..........""""""...TTTT',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      roofs: [8, 200, 30],
      at: { '8,7': { text: 'Ninho do Sol. Leste: campos. Norte: prado das flores.' } },
      warps: [{ x: 4, y: 4, to: 'casa_vovo:0,0', tx: 11, ty: 11, dir: 'up' }, { x: 19, y: 4, to: 'casa_coco:0,0', tx: 11, ty: 11, dir: 'up' }],
      deco: [{ type: 'stall', x: 15, y: 9 }],
      hint: 'A Vovó disse que o Javali está a leste. Pela estrada!',
      npcs: [
        { id: 'feirante', name: 'Tia Pamonha', look: { skin: 2, hairColor: 1, cloth: 2, hair: 'coque' }, x: 15, y: 10, fixed: true, talk: async G => {
          await G.say('Tia Pamonha', 'Olá! Quer comprar algo para a viagem?', { look: { skin: 2, hairColor: 1, cloth: 2, hair: 'coque' } });
          await G.shop(['maca', 'pao', 'antidoto', 'pocao']);
        } },
        { id: 'menino', name: 'Juca', look: { skin: 0, hairColor: 3, cloth: 3, hair: 'curtinho' }, x: 10, y: 9, wander: true, talk: async G => {
          await G.say('Juca', 'Bichinhos na névoa ficam bravos. Vencer liberta eles!', { look: { skin: 0, hairColor: 3, cloth: 3, hair: 'curtinho' } });
          await G.say('Juca', 'Tocar com a espada antes deles te encostarem dá ataque surpresa!', { look: { skin: 0, hairColor: 3, cloth: 3, hair: 'curtinho' } });
          if (G.flag('raposa_amiga') && !G.flag('pick:vale:0,0:4,7')) await G.say('Juca', 'Minha casa é a de baixo. Tem um brilho atrás dela. É da raposa?', { look: { skin: 0, hairColor: 3, cloth: 3, hair: 'curtinho' } });
        } },
        { id: 'caracol', name: 'Carteiro Caracol', sprite: 'caracol', x: 17, y: 7, talk: async G => {
          await G.say('Carteiro Caracol', 'Entrego cartas... devagarinho. Muito devagarinho.', { sprite: 'caracol' });
          await G.say('Carteiro Caracol', 'Essa carta é de 3 anos atrás. Quase lá!', { sprite: 'caracol' });
          if (!G.flag('pick:vale:1,0:22,11')) await G.say('Carteiro Caracol', 'Ontem vi um brilho vermelho. No canto dos campos do leste, atrás da pedra.', { sprite: 'caracol' });
        } },
      ],
    },
    'casa_coco:0,0': {
      name: 'Casa da Dona Cocó', biome: 'casa', music: 'vila', safe: true,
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
      warps: [{ x: 11, y: 12, to: 'vale:0,0', tx: 19, ty: 5, dir: 'down' }],
      deco: [{ type: 'barrel', x: 7, y: 3 }, { type: 'pot', x: 16, y: 3 }, { type: 'table', x: 12, y: 8 }, { type: 'chick', x: 15, y: 9, solid: false, id: 'chickhome' }],
      at: { '7,10': {} },
      npcs: [
        { id: 'coco', ...coco, x: 10, y: 6, talk: async G => {
          const P = G.p;
          if (P.flags.quest_pintinhos_done) { await G.say(coco.name, 'Cocoricó! Meus pintinhos estão salvos graças a você!', coco); return; }
          if (!P.flags.quest_pintinhos) {
            await G.say(coco.name, 'Cocoricó! Que tragédia! Que drama!', coco);
            await G.say(coco.name, 'Meus 5 pintinhos fugiram com medo do escuro!', coco);
            const c = await G.choice('Ajudar a Dona Cocó a achar os pintinhos?', [{ label: 'Eu ajudo!', icon: 'coracao', hue: 130 }, { label: 'Agora não', icon: 'fugir', hue: 215 }]);
            if (c === 0) { G.set('quest_pintinhos'); G.kind(1); await G.say(coco.name, 'Ai, que alívio! Eles estão pelo Vale. Piu piu!', coco); }
            else await G.say(coco.name, 'Tudo bem... eu espero aqui. Chorando um pouquinho.', coco);
            return;
          }
          const k = chicksFound(P);
          if (k < 5) { await G.say(coco.name, `Você já achou ${k} de 5. Procure no mato e atrás das árvores!`, coco); return; }
          await G.say(coco.name, 'Todos os 5! Cocoricóóó! Você é {um herói|uma heroína}!', coco);
          G.set('quest_pintinhos_done'); G.kind(1);
          await G.give(Data.makeEquip('elmo', 'bronze', { rarity: 3, perk: 'lucky', name: 'Tiara Dourada da Cocó' }));
        } },
      ],
    },

    // ---------------- Campos do Leste ----------------
    'vale:1,0': {
      name: 'Campos do Leste', seed: 11,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T....""""".....T..hhhhhT',
        'T...""""""""...T..hC..hT',
        'T....""""""....T..h...hT',
        'T......f.......T..hhhhhT',
        'T.........o.............',
        ',,,,,,,,,,,,,,,,,,,,,,,,',
        '.......f..........."""..',
        'T..o.......%...."""""""T',
        'T.......""""......"""".T',
        'T.f....""""""..........T',
        'T.......""""....f....o$T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '19,2': { loot: () => Data.makeEquip('arma', 'bronze', { type: 'machado', rarity: 2, elem: 'fogo' }) }, '22,11': { item: 'coracao' } },
      enemies: [{ type: 'gosminha', x: 6, y: 2 }, { type: 'gosminha', x: 9, y: 9 }, { type: 'coelho_espinho', x: 20, y: 8 }, { type: 'bolinha_la', x: 13, y: 4 }],
      npcs: [chick('chick1', 7, 3), chick('chick2', 22, 10)],
      hint: 'Aquele baú está cercado. Com botas de pular a gente chega lá!',
    },

    // ---------------- Prado das Flores (norte da vila) ----------------
    'vale:0,-1': {
      name: 'Prado das Flores', seed: 21,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'Tf..f...TTT..xxx...f..fT',
        'T...."""....xxCxx......T',
        'T..""""""....xxx...f...T',
        'T...""""..f.........%..T',
        'T.f......,,,,,,,.......T',
        'T........,.....,,......T',
        'T..TT....,..f...,..""..T',
        'T..TT....,......,."""".T',
        'T........,,,,,,,,..""..T',
        'Tf.....f...,,.....f...fT',
        'T..........,,..........T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      at: { '14,2': { loot: () => Data.makeEquip('escudo', 'prata', { rarity: 3, elem: 'planta' }) } },
      enemies: [{ type: 'cogumelo_soneca', x: 5, y: 3 }, { type: 'besouro_casco', x: 19, y: 8 }, { type: 'minhoca_tatu', x: 13, y: 7, lvl: 2 }, { type: 'bolinha_la', x: 7, y: 6, lvl: 1 }],
      npcs: [
        chick('chick3', 3, 1), chick('chick4', 22, 4),
        { id: 'raposa', name: 'Raposinha', sprite: 'raposa', x: 12, y: 6, if: P => !P.flags.raposa_feita, talk: async (G, n) => {
          await G.say('Raposinha', 'Estou com tanta fome... faz dias que não como.', { sprite: 'raposa' });
          const temMaca = (G.p.bag.maca || 0) > 0;
          const c = await G.choice('O que você faz?', [{ label: temMaca ? 'Dar uma maçã' : 'Dar uma maçã (não tenho)', icon: 'maca', hue: 130 }, { label: 'Seguir viagem', icon: 'fugir', hue: 215 }]);
          if (c === 0 && temMaca) {
            G.p.bag.maca--; if (G.p.bag.maca <= 0) delete G.p.bag.maca;
            G.kind(2); G.set('raposa_amiga'); G.sfx('heal');
            await G.say('Raposinha', 'Nham! Obrigada! Eu nunca vou esquecer de você.', { sprite: 'raposa' });
            await G.say('Raposinha', 'Dica de raposa: atrás da casa do Juca tem um cristal! Eu escondi!', { sprite: 'raposa' });
          } else if (c === 0) {
            await G.say('Raposinha', 'Você não tem? Tudo bem, obrigada por querer ajudar.', { sprite: 'raposa' });
            G.kind(1); G.set('raposa_tentou'); return;
          } else await G.say('Raposinha', 'Tudo bem... boa viagem.', { sprite: 'raposa' });
          G.set('raposa_feita'); G.removeNpc('raposa');
        } },
      ],
      hint: 'Espinhos roxos guardam aquele baú. Uma espada melhor corta isso!',
    },

    // ---------------- Colina dos Girassóis (puzzle) ----------------
    'vale:2,0': {
      name: 'Colina dos Girassóis', seed: 31,
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T.....######......f....T',
        'T..f..######...........T',
        'T.....######..u....u...T',
        'T...........S..........T',
        '...........,,,,,,,,..ooT',
        ',,,,,,,,,,,,......,,,ooo',
        '...........,..u......ooT',
        'T....F.....,...........T',
        'T..........,...""""....T',
        'T.f..$.....,..""""""...T',
        'T..........,....f......T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: {
        '14,3': { id: 'amarela', petal: '#ffd84a' }, '19,3': { id: 'rosa', petal: '#ff8ac8' }, '14,7': { id: 'roxa', petal: '#a87ae8' },
        '12,4': { text: 'Pise nas flores na ordem: amarela, rosa e roxa.' },
        '5,10': { item: 'cristal' },
      },
      enemies: [{ type: 'coelho_espinho', x: 17, y: 10, lvl: 3 }, { type: 'besouro_casco', x: 8, y: 2, lvl: 3 }, { type: 'minhoca_tatu', x: 4, y: 5, lvl: 3 }, { type: 'bolinha_la', x: 15, y: 5, lvl: 2 }],
      npcs: [chick('chick5', 22, 1)],
      puzzle: (G, w) => {
        const want = ['amarela', 'rosa', 'roxa'];
        const o = w.pressOrder;
        for (let i = 0; i < o.length; i++) if (o[i] !== want[i]) return 'reset';
        return o.length === 3;
      },
      onEnter: async G => { if (G.flag('solved:vale:2,0')) { for (const [x, y] of [[21, 5], [22, 5], [21, 6], [22, 6], [23, 6], [21, 7], [22, 7]]) G.world.map[y][x] = ','; G.world.redrawTile(0, 0); } },
      onSolve: async G => {
        G.sfx('puzzle'); G.shake(4);
        for (const [x, y] of [[21, 5], [22, 5], [21, 6], [22, 6], [23, 6], [21, 7], [22, 7]]) G.world.map[y][x] = ',';
        G.world.redrawTile(0, 0);
        Gfx.Particles.burst(22 * 16, 6 * 16 + 8, 30, { colors: ['#ffd84a', '#ff8ac8', '#a87ae8', '#ffffff'], speed: 2, life: 40, size: 2 });
        await G.pipoca('Uau! As pedras rolaram! O caminho abriu!');
      },
      hint: 'A placa diz a ordem das flores. Amarela, rosa e roxa!',
    },

    // ---------------- Toca do Javali (chefe) ----------------
    'vale:3,0': {
      name: 'Entrada da Toca', seed: 41, music: 'vale',
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'T....TTTTTThhTTTTTT....T',
        'T..###.T....,..........T',
        'T..#,#.T...,,,.....""".T',
        'T.."""ST............""TT',
        '.......T...............T',
        ',,,,,,.T...............T',
        '.......T...............T',
        'T..""".T...........""".T',
        'T..."".T.....o.....""..T',
        'T....TTT..........TT...T',
        'T......T...............T',
        'TTTTTTTTTTTTTTTTTTTTTTTT',
      ],
      at: { '6,4': { text: 'Toca do Javali. O caminho para leste passa por dentro dela.' } },
      warps: [{ x: 4, y: 3, to: 'javali:0,0', tx: 11, ty: 11, dir: 'up' }],
      onEnter: async G => {
        const P = G.p;
        if (P.flags.pedra1 || P.flags['door:javali:2,0:11,0']) {
          for (let y = 2; y <= 11; y++) if (G.world.map[y][7] === 'T') G.world.map[y][7] = '.';
          G.world.redrawTile(0, 0);
        } else { const pl = G.world.player; if (pl.x === 7) { pl.x = 8; pl.px = 8 * 16; } }
        if (!P.flags.pedra1 && !P.flags.toca_vista) { G.set('toca_vista'); await G.pipoca('Uma toca! O muro de árvores fecha o caminho.'); await G.pipoca('O Javali ronca do outro lado. Vamos entrar!'); }
      },
      npcs: [{ id: 'javali_npc', name: 'Javali Resmungão', sprite: 'javali', x: 14, y: 6, if: P => !P.flags.pedra1, talk: async G => {
        await G.say('Javali Resmungão', 'Grrr! Quer lutar? Então vem! Vou correr!', { sprite: 'javali' });
        const r = await G.battle([{ type: 'javali' }], { music: 'boss' });
        if (r === 'win') await winJavali(G);
      } }],
      triggers: [{
        x: 9, y: 1, w: 2, h: 11, once: 'javali_visto', if: P => !P.flags.pedra1, run: async G => {
          await G.say('Javali Resmungão', 'Grrr! Esse campo é MEU! Sai, sai, sai!', { sprite: 'javali' });
          await G.pipoca('Ele está cheio de névoa! Vamos libertar ele!');
          await G.pipoca('Lembra: quando ele avisar que vai correr, Defenda!');
          const r = await G.battle([{ type: 'javali' }], { music: 'boss' });
          if (r === 'win') await winJavali(G);
          else if (r === 'lose') G.set('javali_visto', false);
        },
      }, {
        x: 9, y: 1, w: 2, h: 11, if: P => P.flags.javali_visto && !P.flags.pedra1, run: async G => {
          await G.say('Javali Resmungão', 'Voltou? Grrr! Vou correr!', { sprite: 'javali' });
          const r = await G.battle([{ type: 'javali' }], { music: 'boss' });
          if (r === 'win') await winJavali(G);
        },
      }],
      hint: 'O caminho para a floresta é ao norte, depois da cerca.',
    },
  });

  async function winJavali(G) {
    G.removeNpc('javali_npc');
    await G.say('Javali Resmungão', 'Ufa... que calor na cabeça. Desculpa o mau humor!', { sprite: 'javali' });
    await G.say('Javali Resmungão', 'A Chuvisca me deu isso. Acho que é seu.', { sprite: 'javali' });
    G.set('pedra1'); G.sfx('levelup'); G.flash('#fff6c0');
    await UI.gotItem('Pedra do Sol!', UI.icon('sol'), '#ffd84a', 'Um pedacinho do sol voltou a brilhar.');
    await G.give(Data.makeEquip('botas', 'bronze', { name: 'Botas de Guerreira', ability: 'pular', unique: true, rarity: 2 }));
    await G.ability('pular', 'Agora você pula!', 'Ande contra cercas baixas e buracos.');
    await G.pipoca('Botas de pular! Agora a cerca do norte não segura a gente!');
    // Chuvisca espia de longe (primeiro sinal de que ela está sozinha)
    G.world.ents.push({ kind: 'npc', id: 'chuvisca', name: 'Rainha Chuvisca', sprite: 'chuvisca', x: 19, y: 4, px: 19 * 16, py: 4 * 16, dir: 'down', solid: true, anim: 0 });
    G.sfx('magic'); Gfx.Particles.burst(19 * 16 + 8, 4 * 16, 20, { colors: ['#b0a0d8', '#ffffff', '#8ac8f0'], speed: 1.6, life: 40, size: 2 });
    await G.wait(0.5);
    await G.say('Rainha Chuvisca', 'Hunf. Ele era o único que não fugia de mim.', { sprite: 'chuvisca' });
    await G.pipoca('Ela parece... triste. Será?');
    await G.say('Rainha Chuvisca', 'Não é nada! Continua, herói. Tchauzinho!', { sprite: 'chuvisca' });
    await G.walkNpc('chuvisca', 'uuu', 0.15); G.removeNpc('chuvisca');
    await G.pipoca('Caiu uma gotinha onde ela estava. Hmm.');
    await G.pipoca('Lá em cima fica a Floresta Sussurrante. Vamos?');
    G.heal(); G.save();
  }

  // Norte da Toca: passagem para a Floresta (precisa pular a cerca)
  registerRegion({ id: 'vale', num: 1, name: 'Vale do Amanhecer', biome: 'vale', music: 'vale' }, {
    'vale:3,-1': {
      name: 'Trilha para a Floresta', seed: 51,
      map: [
        'TTTTTTTTTTT,,TTTTTTTTTTT',
        'TT...TT....,,.....TT..TT',
        'T....""....,,....""""..T',
        'T...""""...,,...""""...T',
        'T....""....,,....""....T',
        'TT.........,,.........TT',
        'T....f.....,,.....f....T',
        'T..........,,..........T',
        'T...TT.....,,.....TT...T',
        'T..........,,..........T',
        'T.....o....,,....o.....T',
        'T..........,,..........T',
        'TTTTTTTTTTT,,TTTTTTTTTTT',
      ],
      exits: { n: 'floresta:0,0' },
      enemies: [{ type: 'coelho_espinho', x: 5, y: 3, lvl: 4 }, { type: 'cogumelo_soneca', x: 18, y: 3, lvl: 4 }, { type: 'besouro_casco', x: 6, y: 9, lvl: 5 }, { type: 'minhoca_tatu', x: 8, y: 6, lvl: 4 }],
    },
  });
})();
