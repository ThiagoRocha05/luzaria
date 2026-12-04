// Região 1 (extra): minimasmorra "Toca do Javali" entre a Colina dos Girassóis e o Javali.
// Entrada: boca da toca em vale:3,0 (lado oeste). Saída: porta do fundo, lado leste do muro, onde o Javali espera.
(function () {
  const open = (G, list, ch = '.') => { for (const [x, y] of list) G.world.map[y][x] = ch; G.world.redrawTile(0, 0); };
  const spark = (x, y) => Gfx.Particles.burst(x * 16 + 8, y * 16 + 8, 24, { colors: ['#ffd84a', '#ffffff', '#9aff8a'], speed: 1.6, life: 40, size: 2 });

  registerRegion({ id: 'vale', num: 1, name: 'Vale do Amanhecer', biome: 'masmorra_vale', music: 'caverna' }, {
    // ---- 1. Boca da Toca ----
    'javali:0,0': {
      name: 'Boca da Toca', seed: 201,
      map: [
        '########################',
        '#......................#',
        '#..o.........%.........#',
        '#......................#',
        '#...S..................#',
        '#.......................',
        '#.......................',
        '#.......................',
        '#......................#',
        '#..%.............o.....#',
        '#......................#',
        '#......................#',
        '###########,############',
      ],
      at: { '4,4': { text: 'Toca do Javali. Ache a chave e abra a porta do fundo.' } },
      warps: [{ x: 11, y: 12, to: 'vale:3,0', tx: 4, ty: 4, dir: 'down' }],
      enemies: [{ type: 'bolinha_la', x: 6, y: 9, lvl: 3 }, { type: 'minhoca_tatu', x: 17, y: 3, lvl: 4 }],
      onEnter: async G => {
        if (G.flag('toca_entrou')) return; G.set('toca_entrou');
        await G.pipoca('Que escurinho! Cheira a terra molhada.');
        await G.pipoca('Vamos achar uma chave. Eu vou atrás de você!');
      },
      hint: 'A saída da toca é pelo leste. Siga em frente!',
    },
    // ---- 2. Sala da Pedrinha (puzzle de bloco, baú da chave) ----
    'javali:1,0': {
      name: 'Sala da Pedrinha', seed: 203,
      map: [
        '###########,,###########',
        '#..............#.....C.#',
        '#..............#.......#',
        '#..............#.......#',
        '#..............####o####',
        '........................',
        '.....b..................',
        '..........._............',
        '#......................#',
        '#..S...................#',
        '#..............%.......#',
        '#......................#',
        '########################',
      ],
      at: {
        '11,7': { blockOnly: true }, '3,9': { text: 'Empurre a pedrinha até a placa amarela. Errou? Segure B.' },
        '21,1': { loot: 'chave' },
      },
      enemies: [{ type: 'minhoca_tatu', x: 4, y: 2, lvl: 4 }, { type: 'coelho_espinho', x: 8, y: 10, lvl: 4 }],
      puzzle: (G, w) => { const p = w.ents.filter(e => e.kind === 'plate'); return p.length > 0 && p.every(e => e.pressed); },
      onEnter: async G => { if (G.flag('solved:javali:1,0')) open(G, [[19, 4]]); },
      onSolve: async G => { G.shake(4); G.sfx('puzzle'); open(G, [[19, 4]]); spark(19, 4); await G.pipoca('A pedra do muro rolou! Tem um baú lá dentro!'); },
      hint: 'Empurre a pedrinha até a placa. Por baixo dela, depois para o lado!',
    },
    // ---- 3. Câmara do Baú (peça de armadura) ----
    'javali:1,-1': {
      name: 'Câmara do Tesouro', seed: 205,
      map: [
        '########################',
        '#......................#',
        '#...%.......C.......%..#',
        '#......................#',
        '#......................#',
        '#...o...............o..#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#...%..............%...#',
        '#......................#',
        '#......................#',
        '###########,,###########',
      ],
      at: { '12,2': { loot: () => Data.makeEquip('peitoral', 'bronze', { rarity: 2, name: 'Peitoral Casca de Toca' }) } },
      enemies: [{ type: 'minhoca_tatu', x: 6, y: 7, lvl: 5 }, { type: 'besouro_casco', x: 17, y: 7, lvl: 4 }],
      hint: 'O baú está ali em cima. Cuidado com os guardiões!',
    },
    // ---- 4. Corredor da Porta (porta trancada) ----
    'javali:2,0': {
      name: 'Corredor da Porta', seed: 207,
      map: [
        '###########K############',
        '#......................#',
        '#...%..........%.......#',
        '#......................#',
        '#......................#',
        '.......................#',
        '.......................#',
        '.......................#',
        '#......................#',
        '#...o..............o...#',
        '#......................#',
        '#..S...................#',
        '########################',
      ],
      at: { '3,11': { text: 'Porta do Javali. Só abre com a chave pequena.' } },
      enemies: [{ type: 'cogumelo_soneca', x: 5, y: 3, lvl: 5 }, { type: 'minhoca_tatu', x: 18, y: 4, lvl: 5 }],
      hint: 'A porta do chefe fica no alto. Use a chave pequena!',
    },
    // ---- 5. Antessala (fonte e aviso do chefe) ----
    'javali:2,-1': {
      name: 'Antessala do Javali', seed: 209,
      map: [
        '########################',
        '#......................#',
        '#......................#',
        '#..........F...........#',
        '#......................#',
        '#.....................S#',
        '#..........,,,,,,,,,,,##',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#......................#',
        '###########,############',
      ],
      at: { '22,5': { text: 'Do outro lado o Javali ronca. Ele avisa antes de correr: Defenda!' } },
      warps: [{ x: 21, y: 6, to: 'vale:3,0', tx: 8, ty: 5, dir: 'right' }],
      onEnter: async G => {
        if (G.flag('toca_porta')) return; G.set('toca_porta');
        await G.pipoca('Uma fonte! Dá para descansar antes do Javali.');
        await G.pipoca('Quando ele avisar que vai correr, Defenda!');
      },
      hint: 'Descanse na fonte. O Javali está do outro lado, a leste.',
    },
  });
})();
