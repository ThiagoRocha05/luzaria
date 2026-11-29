// Herói/heroína: paper doll em camadas (mapa 16x24) e figura de costas para batalha (48x56).
(function () {
  const R = Gfx.ramp;

  // ---------- Paletas de personalização ----------
  const SKINS = [
    ['#ffe8d6', '#ffe0c8', '#f5b894', '#d08868', '#8a4a3a'],
    ['#f2c49e', '#e8b48a', '#c48558', '#95603c', '#5a3424'],
    ['#c98c62', '#b87a52', '#8e5636', '#643824', '#3a1e12'],
    ['#9a6444', '#8a5638', '#643c26', '#42261a', '#24120c'],
  ];
  const HAIRS = [
    { name: 'Castanho', h: 25, s: 45, l: 38 }, { name: 'Preto', h: 250, s: 18, l: 22 },
    { name: 'Loiro', h: 45, s: 80, l: 62 }, { name: 'Ruivo', h: 15, s: 75, l: 48 },
    { name: 'Rosa', h: 330, s: 70, l: 68 }, { name: 'Azul', h: 215, s: 65, l: 55 },
    { name: 'Roxo', h: 275, s: 50, l: 52 }, { name: 'Branco', h: 220, s: 15, l: 82 },
  ];
  const CLOTHS = [
    { name: 'Vermelho', h: 355, s: 70, l: 52 }, { name: 'Laranja', h: 25, s: 85, l: 55 },
    { name: 'Amarelo', h: 48, s: 85, l: 58 }, { name: 'Verde', h: 130, s: 50, l: 45 },
    { name: 'Azul', h: 215, s: 70, l: 52 }, { name: 'Roxo', h: 275, s: 50, l: 50 },
    { name: 'Rosa', h: 330, s: 65, l: 62 }, { name: 'Branco', h: 220, s: 12, l: 82 },
  ];
  const EYES = ['#2b2340', '#2a5aa8', '#2e7a3a', '#7a4a20'];
  const MATERIALS = {
    couro: { name: 'Couro', ramp: R(28, 45, 42) },
    bronze: { name: 'Bronze', ramp: R(26, 62, 48) },
    prata: { name: 'Prata', ramp: R(220, 14, 70) },
    ouro: { name: 'Ouro', ramp: R(45, 88, 56) },
    cristal: { name: 'Cristal', ramp: R(190, 75, 68) },
    sol: { name: 'Aurora', ramp: R(38, 95, 66) },
  };
  const ELEM_GEM = { fogo: '#ff6a3a', agua: '#4aa8ff', planta: '#5ad04a', sol: '#ffe04a', null: '#e86a8a' };

  const OUT = '#241a30';
  const HAIRSTYLES = ['longo', 'rabo', 'curto', 'trancas', 'espetado', 'curtinho', 'coque'];
  const HAIR_NAMES = { longo: 'Longo', rabo: 'Rabo de cavalo', curto: 'Chanel', trancas: 'Tranças', espetado: 'Espetado', curtinho: 'Curtinho', coque: 'Coque' };

  // ---------- Corpo base ----------
  const HEAD_DOWN = [
    '................', '................', '................',
    '....KKKKKKKK....', '...KaaaaaaabK...', '...KaaaaaaabK...', '...KaaaaaaabK...',
    '...KaweaaawebK..', '...KaeeaaaeebK..', '...KraaraarbK...', '....KbbccbbK....', '.....KKccKK.....',
  ];
  // corrige linhas 7/8 para 16 colunas
  HEAD_DOWN[7] = '...KawaaaawabK..'.slice(0, 16);
  HEAD_DOWN[7] = '...KaweaawebK...';
  HEAD_DOWN[8] = '...KaeeaaeebK...';
  const TORSO_DOWN = [
    '....K112211K....', '...K11222211K...', '..K1K122223K3K..', '..K2K222233K3K..',
    '..KaK333333KbK..', '....K223322K....',
  ];
  const LEGS_DOWN = [
    ['.....KbKKbK.....', '.....KbKKbK.....', '....KmmKKmmK....', '....KmnKKmnK....', '....KKK..KKK....', '................'],
    ['.....KbKKbK.....', '.....KmKKbK.....', '....KmnKKmmK....', '.....KKKKmnK....', '.........KKK....', '................'],
    ['.....KbKKbK.....', '.....KbKKmK.....', '....KmmKKnmK....', '....KmnKKKK.....', '....KKK.........', '................'],
  ];
  const HEAD_UP = [
    '................', '................', '................',
    '....KKKKKKKK....', '...KbbbbbbbbK...', '...KbbbbbbbbK...', '...KbbbbbbbbK...',
    '...KbbbbbbbbK...', '...KbbbbbbbbK...', '...KbbbbbbbbK...', '....KbbbbbbK....', '.....KKccKK.....',
  ];
  const TORSO_UP = [
    '....K223322K....', '...K22333322K...', '..K2K233332K3K..', '..K2K333333K3K..',
    '..KbK333333KbK..', '....K223322K....',
  ];
  const HEAD_SIDE = [
    '................', '................', '................',
    '.....KKKKKK.....', '....KaaaaaaK....', '....KaaaaaaaK...', '....KaaaaaaaK...',
    '....KaaaaweaK...', '....KaaaaaeaaK..', '....KbaaaaraK...', '.....KbbaabK....', '......KccK......',
  ];
  const TORSO_SIDE = [
    '.....K1122K.....', '....K122223K....', '....K1K2K23K....', '....K2K2K33K....',
    '....K3KbK33K....', '.....K22332K....',
  ];
  const LEGS_SIDE = [
    ['......KbbK......', '......KbbK......', '......KmmmK.....', '......KmnnK.....', '......KKKKK.....', '................'],
    ['.....KbKKbK.....', '....KbK..KbK....', '....KmK..KmmK...', '...KmnK..KmnK...', '...KKK....KKK...', '................'],
    ['......KbbK......', '......KbbK......', '......KmmmK.....', '......KmnnK.....', '......KKKKK.....', '................'],
  ];

  // ---------- Cabelos (linhas a partir do topo) ----------
  const H = {
    longo: {
      down: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khii.ii.iijk..', '..khi......ijk..',
        '..kii......ijk..', '..kii......ijk..', '..kii......ijk..', '..kij......jjk..', '..kij......jjk..', '...kj......jk...', '...kj......jk...', '...kk......kk...'],
      up: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhiiiik...', '..khhhiiiiiijk..', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..khiiiiiiijjk..',
        '..kiiiiiiiijjk..', '..kiiiiiiijjjk..', '..kiiiiiijjjjk..', '..kiiiiijjjjjk..', '...kiiiijjjjk...', '...kiiijjjjjk...', '...kjiijjjjjk...', '....kjjjjjjk....', '.....kkkkkk.....'],
      side: ['', '', '....kkkkkk......', '...khhhhhhk.....', '..khhhiiiiik....', '..khiiiiiiijk...', '..kiiiiiij.ik...', '..kiiiiij.......',
        '..kiiiijj.......', '..kiiijjj.......', '..kiijjjk.......', '..kijjjk........', '..kjjjk.........', '..kjjk..........', '..kjk...........', '..kk............'],
    },
    rabo: {
      down: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khii.ii.iijk..', '..khi......ijk..', '...ki......jk...', '...kk......kk...'],
      up: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhiiiik...', '..khhhiiiiiijk..', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kiiiiiiiijjk..',
        '...kiiiiiijjk...', '....kkkggkkk....', '.....khiijk.....', '.....khiijk.....', '.....kiijjk.....', '......kijk......', '......kjjk......', '.......kk.......'],
      side: ['', '', '....kkkkkk......', '...khhhhhhk.....', '..khhhiiiiik....', '..kgiiiiiiijk...', '.khgiiiiij.ik...', 'khiikiiij.......',
        'kiijkiijj.......', 'kijk.kkjk.......', 'kjjk............', '.kk.............'],
    },
    curto: {
      down: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..khi......ijk..', '..khi......ijk..', '..kij......jjk..', '..kjj......jjk..', '...kk......kk...'],
      up: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhiiiik...', '..khhhiiiiiijk..', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kiiiiiiiijjk..', '..kiiiiiiijjjk..', '..kiiiiiijjjjk..', '...kjjjjjjjjk...', '....kkkkkkkk....'],
      side: ['', '', '....kkkkkk......', '...khhhhhhk.....', '..khhhiiiiik....', '..khiiiiiiiik...', '..kiiiiiij.ik...', '..kiiiiij.......', '..kiiiijj.......', '..kijjjjk.......', '...kkkkk........'],
    },
    trancas: {
      down: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khii.ii.iijk..', '..khi......ijk..', '.khk........kjk.', '.kik........kjk.', '.kgk........kgk.', '.kik........kjk.', '.khk........kjk.', '.kik........kjk.', '.kgk........kgk.', '..k..........k..'],
      up: ['', '.....kkkkkk.....', '....khhhhhik....', '...khhhhiiiik...', '..khhhiiiiiijk..', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kiiiiiiiijjk..', '..kkiiiiiijjkk..', '.khk.kkkkkk.kjk.', '.kik........kjk.', '.kgk........kgk.', '.kik........kjk.', '.khk........kjk.', '.kgk........kgk.', '..k..........k..'],
      side: ['', '', '....kkkkkk......', '...khhhhhhk.....', '..khhhiiiiik....', '..khiiiiiiijk...', '..kiiiiiij.ik...', '..kiiiiij.......', '..kiiiijj.......', '..kkjjjjk.......', '..kik...........', '..kgk...........', '..kik...........', '..kjk...........', '..kgk...........', '...k............'],
    },
    espetado: {
      down: ['....k..k..k.....', '...khkkhkkhk....', '..khhhhhhiiik...', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kij.i..i.ijk..', '...kk......kk...'],
      up: ['....k..k..k.....', '...khkkhkkhk....', '..khhhhhhiiik...', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..khiiiiiiijjk..', '..kiiiiiiijjjk..', '...kiiiiijjjk...', '....kkkkkkkk....'],
      side: ['', '.k.k.k..........', 'khkhkhkk........', '.khhhhhhhk......', '..khhhiiiiik....', '..khiiiiiiik....', '..kiiiiij.ik....', '..kiiiiij.......', '..kiiijjk.......', '...kkkkk........'],
    },
    curtinho: {
      down: ['', '', '....kkkkkkkk....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khiiiiii.ijk..', '..ki.......ijk..', '...k........k...'],
      up: ['', '', '....kkkkkkkk....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kiiiiiiiijjk..', '..kiiiiiiijjjk..', '...kjjjjjjjjk...', '....kkkkkkkk....'],
      side: ['', '', '....kkkkkk......', '...khhhhhhk.....', '..khhhiiiiik....', '..khiiiiiiik....', '..kiiiiij.k.....', '..kiiiijk.......', '..kiijjk........', '...kkkk.........'],
    },
    coque: {
      down: ['.....kkkkk......', '....khhhiik.....', '....kkhiikk.....', '...khhhhhiiik...', '..khhiiiiiiijk..', '..khii.ii.iijk..', '..khi......ijk..', '...ki......jk...', '...kk......kk...'],
      up: ['.....kkkkk......', '....khhhiik.....', '....kkgggkk.....', '...khhhhiiiik...', '..khhhiiiiiijk..', '..khhiiiiiiijk..', '..khiiiiiiiijk..', '..kiiiiiiiijjk..', '...kiiiiiijjk...', '....kkkkkkkk....'],
      side: ['.kkkk...........', 'khhiik..........', 'kiijk.kkkk......', '.kkkhhhhhhk.....', '..khhhiiiiik....', '..khiiiiiiijk...', '..kiiiiiij.ik...', '..kiiiiij.......', '..kiiiijj.......', '..kijjjjk.......', '...kkkkk........'],
    },
  };

  // ---------- Armadura (overlays) ----------
  const ARM = {
    elmo: {
      down: ['', '', '..q..qqqqqq..q..', '.qxqqxxxxyyqqyq.', '.qyqxyyggyyzqzq.', '..qqqzzqqzzqqq..'],
      up: ['', '', '..q..qqqqqq..q..', '.qxqqxxxxyyqqyq.', '.qyqxyyyyyyzqzq.', '..qqqzzzzzzqqq..'],
      side: ['', '', '.q..qqqqqq......', 'qxqqxxxxyyq.....', 'qyqxyyyygyzq....', '.qqqzzzzzzzq....'],
    },
    peitoral: {
      down: [...new Array(12).fill(''), '..qqqxxyyyzqqq..', '.qxyqxyggyyqyzq.', '..qqqxyyyyzqqq..', '.....qzzzzq.....'],
      up: [...new Array(12).fill(''), '..qqqxxyyyzqqq..', '.qxyqxyyyyzqyzq.', '..qqqxyyyyzqqq..', '.....qzzzzq.....'],
      side: [...new Array(12).fill(''), '....qqxxyq......', '...qxyqxyyzq....', '...qyzqyyyzq....', '.....qzzzq......'],
    },
    braceletes: {
      down: [...new Array(15).fill(''), '..qxq......qyq..'],
      up: [...new Array(15).fill(''), '..qyq......qxq..'],
      side: [...new Array(15).fill(''), '......qxq.......'],
    },
    escudo: {
      down: [...new Array(13).fill(''), '............qqq.', '...........qxyyq', '...........qygyq', '...........qyyzq', '............qzq.', '.............q..'],
      side: [...new Array(13).fill(''), '...qq...........', '..qxyq..........', '..qygq..........', '..qyzq..........', '...qq...........'],
    },
  };
  ARM.escudo.up = ARM.escudo.down.map(r => r.split('').reverse().join(''));

  // Armas (empunhadas na mão direita, vista de frente: coluna 2)
  const WEAPONS = {
    espada: ['', '', '', '', '', '', '', '', '', '..q', '..x', '..x', '..y', '..y', '.qgq', '..p', '..p'],
    machado: ['', '', '', '', '', '', '', '', '', '', 'qqp', 'xyp', 'yzp', 'qqp', '..p', '..p', '..p'],
    martelo: ['', '', '', '', '', '', '', '', '', '', '.qqq', 'qxyyq', 'qyzzq', '.qpq', '..p', '..p', '..p'],
    lanca: ['', '', '', '', '..q', '.qxq', '..y', '..p', '..p', '..p', '..p', '..p', '..p', '..p', '..p', '..p', '..p'],
    varinha: ['', '', '', '', '', '', '', '', '', '', '', '..g', '.ggg', '..g', '..p', '..p', '..p'],
    madeira: ['', '', '', '', '', '', '', '', '', '..p', '..p', '..p', '..p', '..p', '.ppp', '..p', '..p'],
  };
  const WEAPON_NAMES = { espada: 'Espada', machado: 'Machado', martelo: 'Martelo', lanca: 'Lança', varinha: 'Varinha', madeira: 'Espada de Madeira' };
  const pad16 = r => (r || '').padEnd(16, '.');
  function weaponRows(type, dir) {
    const rows = WEAPONS[type].map(pad16);
    if (dir === 'up') return rows.map(r => r.split('').reverse().join(''));
    if (dir === 'side') return rows.map(r => ('......' + r).slice(0, 16));
    return rows;
  }

  // ---------- Composição ----------
  function palette(look, equip) {
    const skin = SKINS[look.skin] || SKINS[0];
    const hc = HAIRS[look.hairColor] || HAIRS[0];
    const cc = CLOTHS[look.cloth] || CLOTHS[0];
    const hair = R(hc.h, hc.s, hc.l), cloth = R(cc.h, cc.s, cc.l);
    const bootMat = equip.botas ? MATERIALS[equip.botas.mat].ramp : R(25, 35, 32);
    return {
      base: { K: OUT, a: skin[1], b: skin[2], c: skin[3], e: EYES[look.eyes || 0], w: '#ffffff', r: '#e88a8a',
        1: cloth[1], 2: cloth[2], 3: cloth[3], m: bootMat[2], n: bootMat[3] },
      hair: { k: hair[4], h: hair[1], i: hair[2], j: hair[3], g: cloth[1] },
      metal: m => { const r = MATERIALS[m].ramp; return { x: r[0], y: r[2], z: r[3], q: r[4], g: '#e86a8a', p: '#7a4a28' }; },
    };
  }

  const cache = {};
  // retorna canvas 16x24 para (look, equip, dir, frame). dir: down/up/side (side = direita)
  function mapSprite(look, equip, dir, frame) {
    const key = JSON.stringify([look, equipKey(equip), dir, frame]);
    if (cache[key]) return cache[key];
    const c = Gfx.makeCanvas(16, 24), x = c.getContext('2d');
    const P = palette(look, equip);
    const bob = frame % 2 === 1 ? 1 : 0;
    const legs = dir === 'side' ? LEGS_SIDE[frame === 1 ? 1 : frame === 3 ? 1 : 0] : LEGS_DOWN[frame === 1 ? 1 : frame === 3 ? 2 : 0];
    const head = dir === 'down' ? HEAD_DOWN : dir === 'up' ? HEAD_UP : HEAD_SIDE;
    const torso = dir === 'down' ? TORSO_DOWN : dir === 'up' ? TORSO_UP : TORSO_SIDE;
    const upper = (rows, map, oy = 0) => Gfx.drawGrid(x, rows, map, 0, oy + bob);
    const metal = slot => P.metal(equip[slot].mat);
    const gemMap = slot => Object.assign(metal(slot), { g: ELEM_GEM[equip[slot].elem || 'null'] });
    // escudo atrás no lado
    if (dir === 'side' && equip.escudo) upper(ARM.escudo.side, gemMap('escudo'));
    Gfx.drawGrid(x, legs, P.base, 0, 18);
    upper(torso, P.base, 12);
    upper(head, P.base, 0);
    if (equip.peitoral) upper(ARM.peitoral[dir], gemMap('peitoral'));
    if (equip.braceletes) upper(ARM.braceletes[dir], metal('braceletes'));
    const style = H[look.hair] || H.longo;
    upper(style[dir], P.hair);
    if (equip.elmo) upper(ARM.elmo[dir], gemMap('elmo'));
    if (dir !== 'side' && equip.escudo) upper(ARM.escudo[dir], gemMap('escudo'));
    const w = equip.arma;
    const wtype = w ? w.type : 'madeira';
    const wmap = w && wtype !== 'madeira' ? Object.assign(metal('arma'), { g: ELEM_GEM[w.elem || 'null'] }) : { p: '#9a6a3a', q: '#5a3a1a' };
    upper(weaponRows(wtype, dir), wmap);
    cache[key] = c;
    return c;
  }
  function equipKey(e) { const o = {}; for (const k in e) if (e[k]) o[k] = [e[k].mat, e[k].type, e[k].elem]; return o; }

  // ---------- Figura de batalha (de costas, 48x56) ----------
  function battleSprite(look, equip, pose = 'idle') {
    const key = 'b' + JSON.stringify([look, equipKey(equip), pose]);
    if (cache[key]) return cache[key];
    const skin = SKINS[look.skin] || SKINS[0];
    const hc = HAIRS[look.hairColor] || HAIRS[0], cc = CLOTHS[look.cloth] || CLOTHS[0];
    const hair = R(hc.h, hc.s, hc.l), cloth = R(cc.h, cc.s, cc.l), skinR = [skin[0], skin[1], skin[2], skin[3], skin[4]];
    const mat = s => MATERIALS[equip[s].mat].ramp;
    const boot = equip.botas ? mat('botas') : R(25, 35, 32);
    const S = [];
    const lift = pose === 'attack' ? -2 : pose === 'hurt' ? 2 : 0;
    // pernas e botas
    S.push({ t: 'r', x: 17, y: 44, w: 6, h: 10, r: 2, ramp: skinR, z: 1 });
    S.push({ t: 'r', x: 25, y: 44, w: 6, h: 10, r: 2, ramp: skinR, z: 1 });
    S.push({ t: 'r', x: 16, y: 49, w: 8, h: 7, r: 2, ramp: boot, z: 2 });
    S.push({ t: 'r', x: 24, y: 49, w: 8, h: 7, r: 2, ramp: boot, z: 2 });
    // tronco (túnica com saia)
    S.push({ t: 'r', x: 14, y: 27 + lift, w: 20, h: 18, r: 4, ramp: cloth, z: 3 });
    S.push({ t: 'p', pts: [[13, 40], [35, 40], [37, 49], [11, 49]], ramp: cloth, z: 3 });
    // braços
    const armUp = pose === 'attack';
    S.push({ t: 'e', x: 11, y: 37 + lift, rx: 4, ry: 9, ramp: skinR, z: 4 });
    S.push({ t: 'e', x: 37, y: armUp ? 30 : 37 + lift, rx: 4, ry: 9, rot: armUp ? -0.6 : 0, ramp: skinR, z: 4 });
    S.push({ t: 'e', x: 12, y: 31 + lift, rx: 5, ry: 5, ramp: cloth, z: 5 });
    S.push({ t: 'e', x: 36, y: 31 + lift, rx: 5, ry: 5, ramp: cloth, z: 5 });
    // cabeça
    S.push({ t: 'r', x: 20, y: 22 + lift, w: 8, h: 7, ramp: skinR, z: 6 });
    S.push({ t: 'e', x: 24, y: 16 + lift, rx: 11, ry: 10, ramp: skinR, z: 7 });
    S.push({ t: 'e', x: 13, y: 18 + lift, rx: 2, ry: 3, ramp: skinR, z: 7 }); // orelha
    S.push({ t: 'e', x: 35, y: 18 + lift, rx: 2, ry: 3, ramp: skinR, z: 7 });
    // cabelo
    const hz = 9, hl = lift;
    S.push({ t: 'e', x: 24, y: 14 + hl, rx: 12, ry: 10, ramp: hair, z: hz });
    // mechas: linhas escuras e brilho
    for (const [dx, a] of [[-6, -0.35], [-2, -0.1], [3, 0.12], [7, 0.4]]) S.push({ t: 'p', pts: [[24 + dx, 6 + hl], [25 + dx, 6 + hl], [24 + dx + a * 14, 22 + hl], [23 + dx + a * 14, 22 + hl]], solid: hair[3], z: hz + 3, noInner: true, noOutline: true });
    S.push({ t: 'e', x: 19, y: 9 + hl, rx: 5, ry: 2, solid: hair[0], z: hz + 3.5, rot: -0.3, noOutline: true });
    switch (look.hair) {
      case 'longo': S.push({ t: 'r', x: 13, y: 14 + hl, w: 22, h: 26, r: 7, round: true, ramp: hair, z: hz + 1 }); break;
      case 'rabo': S.push({ t: 'e', x: 24, y: 33 + hl, rx: 4, ry: 10, ramp: hair, z: hz + 1 }); S.push({ t: 'e', x: 24, y: 23 + hl, rx: 3, ry: 2, ramp: cloth, z: hz + 2 }); break;
      case 'curto': S.push({ t: 'e', x: 24, y: 18 + hl, rx: 13, ry: 11, ramp: hair, z: hz + 1 }); break;
      case 'trancas':
        for (let i = 0; i < 5; i++) { S.push({ t: 'e', x: 14, y: 24 + i * 4 + hl, rx: 3, ry: 3, ramp: hair, z: hz + 1 }); S.push({ t: 'e', x: 34, y: 24 + i * 4 + hl, rx: 3, ry: 3, ramp: hair, z: hz + 1 }); }
        S.push({ t: 'e', x: 14, y: 44 + hl, rx: 2, ry: 2, ramp: cloth, z: hz + 2 }); S.push({ t: 'e', x: 34, y: 44 + hl, rx: 2, ry: 2, ramp: cloth, z: hz + 2 }); break;
      case 'espetado':
        S.push({ t: 'p', pts: [[12, 14], [16, 1], [20, 9], [24, -1], [28, 9], [32, 1], [36, 14], [24, 24]].map(p => [p[0], p[1] + hl + 2]), ramp: hair, z: hz + 1 }); break;
      case 'coque': S.push({ t: 'e', x: 24, y: 4 + hl, rx: 6, ry: 5, ramp: hair, z: hz + 1 }); S.push({ t: 'r', x: 20, y: 8 + hl, w: 8, h: 2, solid: cloth[1], z: hz + 2 }); break;
      default: break; // curtinho: só a calota
    }
    // armadura
    if (equip.peitoral) {
      const m = mat('peitoral');
      S.push({ t: 'r', x: 15, y: 28 + lift, w: 18, h: 14, r: 3, ramp: m, z: 8 });
      S.push({ t: 'e', x: 12, y: 30 + lift, rx: 6, ry: 4, ramp: m, z: 8 });
      S.push({ t: 'e', x: 36, y: 30 + lift, rx: 6, ry: 4, ramp: m, z: 8 });
    }
    if (equip.braceletes) {
      const m = mat('braceletes');
      S.push({ t: 'r', x: 7, y: 38 + lift, w: 8, h: 6, r: 2, ramp: m, z: 6 });
      S.push({ t: 'r', x: 33, y: (armUp ? 30 : 38 + lift), w: 8, h: 6, r: 2, ramp: m, z: 6 });
    }
    if (equip.elmo) {
      const m = mat('elmo');
      S.push({ t: 'r', x: 12, y: 8 + lift, w: 24, h: 5, r: 2, ramp: m, z: 20 });
      S.push({ t: 'p', pts: [[11, 10], [3, 3], [6, 12]].map(p => [p[0], p[1] + lift]), ramp: m, z: 20 });
      S.push({ t: 'p', pts: [[37, 10], [45, 3], [42, 12]].map(p => [p[0], p[1] + lift]), ramp: m, z: 20 });
    }
    if (equip.escudo) {
      const m = mat('escudo');
      S.push({ t: 'e', x: 8, y: 39 + lift, rx: 8, ry: 10, ramp: m, z: 21 });
      S.push({ t: 'e', x: 8, y: 39 + lift, rx: 4, ry: 5, ramp: R(25, 40, 35), z: 22, flat: true });
    }
    // arma na mão direita
    const w = equip.arma, wt = w ? w.type : 'madeira';
    const wr = w && wt !== 'madeira' ? mat('arma') : R(30, 45, 45);
    const hx = armUp ? 41 : 39, hy = armUp ? 22 : 44 + lift;
    const handle = R(28, 40, 32);
    const dir = armUp ? -1 : 1; // ataque: arma inclinada à frente
    if (wt === 'espada' || wt === 'madeira') {
      S.push({ t: 'p', pts: [[hx - 1, hy - 2], [hx + 1, hy - 2], [hx + 3 + dir * 2, hy - 22], [hx + 1 + dir * 2, hy - 24], [hx - 1 + dir * 2, hy - 22]], ramp: wr, z: 25 });
      S.push({ t: 'r', x: hx - 4, y: hy - 3, w: 9, h: 2, ramp: wt === 'madeira' ? handle : R(45, 80, 50), z: 26 });
      S.push({ t: 'r', x: hx - 1, y: hy - 1, w: 3, h: 6, ramp: handle, z: 26 });
    } else if (wt === 'machado') {
      S.push({ t: 'r', x: hx - 1, y: hy - 22, w: 3, h: 26, ramp: handle, z: 25 });
      S.push({ t: 'p', pts: [[hx + 1, hy - 21], [hx + 9, hy - 25], [hx + 10, hy - 13], [hx + 1, hy - 15]], ramp: wr, z: 26 });
    } else if (wt === 'martelo') {
      S.push({ t: 'r', x: hx - 1, y: hy - 20, w: 3, h: 24, ramp: handle, z: 25 });
      S.push({ t: 'r', x: hx - 6, y: hy - 26, w: 14, h: 9, r: 2, ramp: wr, z: 26 });
    } else if (wt === 'lanca') {
      S.push({ t: 'r', x: hx - 1, y: hy - 34, w: 2, h: 40, ramp: handle, z: 25 });
      S.push({ t: 'p', pts: [[hx, hy - 44], [hx + 4, hy - 34], [hx, hy - 31], [hx - 4, hy - 34]], ramp: wr, z: 26 });
    } else if (wt === 'varinha') {
      S.push({ t: 'r', x: hx - 1, y: hy - 14, w: 2, h: 18, ramp: handle, z: 25 });
      const gem = R(w && w.elem ? { fogo: 15, agua: 210, planta: 120, sol: 48 }[w.elem] : 320, 85, 62);
      S.push({ t: 'e', x: hx, y: hy - 17, rx: 4, ry: 4, ramp: gem, z: 26 });
    }
    const c = Gfx.renderFigure(S, 48, 58, { outline: OUT, innerLines: true });
    cache[key] = c;
    return c;
  }

  // nome do material / slot
  const SLOT_NAMES = { arma: 'Arma', elmo: 'Elmo', peitoral: 'Peitoral', braceletes: 'Braceletes', botas: 'Botas', escudo: 'Escudo' };

  window.Hero = { SKINS, HAIRS, CLOTHS, EYES, MATERIALS, HAIRSTYLES, HAIR_NAMES, WEAPON_NAMES, SLOT_NAMES, ELEM_GEM, mapSprite, battleSprite, clearCache: () => { for (const k in cache) delete cache[k]; } };
})();
