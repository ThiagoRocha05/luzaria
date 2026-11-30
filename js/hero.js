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
      hair: { k: hair[4], h: hair[1], i: hair[2], j: hair[3], g: cloth[1], s0: hair[0] },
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
    refineMap(x, P, dir);
    cache[key] = c;
    return c;
  }
  // Acabamento do sprite do mapa: contorno seletivo (lado da luz usa um tom escuro da cor vizinha,
  // lado da sombra mantém o contorno escuro) e brilho de 2-3 px no cabelo.
  const OUTRGB = [0x24, 0x1a, 0x30];
  function refineMap(x, P, dir) {
    const img = x.getImageData(0, 0, 16, 24), d = img.data;
    const at = (i, j) => (i < 0 || j < 0 || i > 15 || j > 23) ? -1 : (j * 16 + i) * 4;
    const isOut = o => o >= 0 && d[o + 3] && d[o] === OUTRGB[0] && d[o + 1] === OUTRGB[1] && d[o + 2] === OUTRGB[2];
    const empty = o => o < 0 || !d[o + 3];
    const src = new Uint8ClampedArray(d);
    for (let j = 0; j < 24; j++) for (let i = 0; i < 16; i++) {
      const o = at(i, j); if (!isOut(o)) continue;
      // só contorno externo voltado para cima/esquerda (luz)
      let lit = null;
      if (empty(at(i, j - 1)) && !empty(at(i, j + 1)) && !isOut(at(i, j + 1))) lit = at(i, j + 1);
      else if (empty(at(i - 1, j)) && !empty(at(i + 1, j)) && !isOut(at(i + 1, j))) lit = at(i + 1, j);
      if (lit == null || j > 17) continue;
      d[o] = src[lit] * 0.5; d[o + 1] = src[lit + 1] * 0.45; d[o + 2] = Math.min(255, src[lit + 2] * 0.55 + 18);
    }
    // brilho no cabelo: primeiros pixels de tom 'h' das linhas 2-4, lado esquerdo
    const hl = Gfx.rgb(P.hair.h), shine = Gfx.rgb(P.hair.s0);
    if (dir !== 'up') {
      let n = 0;
      for (let j = 1; j < 6 && n < 3; j++) for (let i = 3; i < 9 && n < 3; i++) {
        const o = at(i, j); if (d[o + 3] && d[o] === hl[0] && d[o + 1] === hl[1] && d[o + 2] === hl[2] && !empty(at(i, j + 1))) { d[o] = shine[0]; d[o + 1] = shine[1]; d[o + 2] = shine[2]; n++; if (n === 2) j++; }
      }
    }
    x.putImageData(img, 0, 0);
  }
  function equipKey(e) { const o = {}; for (const k in e) if (e[k]) o[k] = [e[k].mat, e[k].type, e[k].elem]; return o; }

  // ---------- Figura de batalha (de costas, 76x92) ----------
  // Proporção ~4,5 cabeças: cabeça pequena, ombros, cintura, saia ou calça, botas.
  // Construída em coordenadas-base (pés em y=77) e deslocada 13px para baixo para caber a arma erguida.
  const BW = 76, BH = 92, BOY = 13;
  const WOOD = R(30, 42, 40), GOLD = R(45, 85, 55);
  function shiftShapes(S, dy) {
    for (const s of S) {
      if (s.y != null) s.y += dy;
      if (s.y1 != null) { s.y1 += dy; s.y2 += dy; }
      if (s.pts) s.pts = s.pts.map(p => [p[0], p[1] + dy]);
      if (s.ymax != null) s.ymax += dy;
      if (s.ymin != null) s.ymin += dy;
    }
  }
  const GIRL_HAIR = ['longo', 'rabo', 'trancas', 'coque', 'curto'];
  function battleSprite(look, equip, pose = 'idle', gender) {
    gender = gender || (GIRL_HAIR.includes(look.hair) ? 'menina' : 'menino');
    const key = 'b2' + JSON.stringify([look, equipKey(equip), pose, gender]);
    if (cache[key]) return cache[key];
    const skin = SKINS[look.skin] || SKINS[0];
    const hc = HAIRS[look.hairColor] || HAIRS[0], cc = CLOTHS[look.cloth] || CLOTHS[0];
    const hair = R(hc.h, hc.s, hc.l), hairB = hair.slice();
    const cloth = R(cc.h, cc.s, cc.l), cloth2 = R(cc.h, Math.min(95, cc.s + 6), Math.max(20, cc.l - 13));
    const skinR = [skin[0], skin[1], skin[2], skin[3], skin[4]];
    const pants = R(228, 30, 34), leather = R(26, 42, 34);
    const mat = s => MATERIALS[equip[s].mat].ramp.slice();
    const gemOf = s => ELEM_GEM[(equip[s] && equip[s].elem) || 'null'];
    const shiny = s => equip[s] && (equip[s].mat === 'cristal' || equip[s].mat === 'sol');
    const fancy = s => equip[s] && ['ouro', 'cristal', 'sol'].includes(equip[s].mat);
    const boot = equip.botas ? mat('botas') : R(24, 38, 34);
    const S = [], add = o => (S.push(o), o);
    const line = (x1, y1, x2, y2, col, z, w = 1.2) => add({ t: 'l', x1, y1, x2, y2, w, solid: col, z, noInner: true, noOutline: true });
    const dot = (x, y, col, z) => add({ t: 'r', x: Math.round(x), y: Math.round(y), w: 1, h: 1, solid: col, z, noInner: true, noOutline: true });
    // poses: idle, attack (golpe/conjurar), hurt, windup (arma para trás), strike (golpe para a frente), thrust (estocada), win (comemora)
    const L = pose === 'attack' || pose === 'windup' || pose === 'win' ? -2 : pose === 'hurt' ? 2 : pose === 'strike' ? 1 : 0; // tronco
    const cx = 30;

    // ---- pernas e botas (não se mexem) ----
    if (gender === 'menina') {
      add({ t: 'r', x: cx - 7, y: 55, w: 5, h: 10, r: 2, ramp: skinR, z: 1 });
      add({ t: 'r', x: cx + 2, y: 55, w: 5, h: 10, r: 2, ramp: skinR, z: 1 });
    } else {
      add({ t: 'p', pts: [[cx - 8.5, 46 + L], [cx + 0.5, 46 + L], [cx - 0.5, 66], [cx - 8, 66]], ramp: pants, z: 1.5 });
      add({ t: 'p', pts: [[cx - 0.5, 46 + L], [cx + 8.5, 46 + L], [cx + 8, 66], [cx + 0.5, 66]], ramp: pants, z: 1.5 });
      line(cx, 48 + L, cx, 64, pants[4], 1.6);
    }
    const bootB = boot.slice();
    for (const bx of [cx - 9, cx + 1]) {
      add({ t: 'r', x: bx, y: 63, w: 8, h: 14, r: 2.5, ramp: boot, z: 2 });
      add({ t: 'r', x: bx - 0.5, y: 62, w: 9, h: 3.5, r: 1.5, ramp: bootB, z: 2.5 });
      line(bx + 1, 75.5, bx + 7, 75.5, boot[4], 2.1, 1.4); // sola
      if (equip.botas && equip.botas.mat !== 'couro') {
        add({ t: 'e', x: bx + 4, y: 63.5, rx: 4.2, ry: 2.8, ramp: bootB.slice(), z: 2.7 });
        dot(bx + 3, 62.5, boot[0], 2.8);
      } else line(bx + 2, 68, bx + 6, 68, boot[3], 2.1, 1); // costura do couro
      if (shiny('botas')) dot(bx + 2, 66, '#ffffff', 2.9);
    }

    // ---- tronco ----
    add({ t: 'p', pts: [[cx - 11, 28], [cx + 11, 28], [cx + 13, 33], [cx + 8.5, 46], [cx - 8.5, 46], [cx - 13, 33]].map(p => [p[0], p[1] + L]), ramp: cloth, z: 3 });
    add({ t: 'e', x: cx - 11, y: 32 + L, rx: 4.5, ry: 4.5, ramp: cloth, z: 3 });
    add({ t: 'e', x: cx + 11, y: 32 + L, rx: 4.5, ry: 4.5, ramp: cloth, z: 3 });
    line(cx - 4, 33 + L, cx - 3, 42 + L, cloth[3], 3.1); line(cx + 5, 34 + L, cx + 4, 42 + L, cloth[3], 3.1); // dobras
    add({ t: 'e', x: cx, y: 28.5 + L, rx: 5, ry: 2, ramp: cloth2, z: 3.6 }); // gola
    if (gender === 'menina') {
      add({ t: 'p', pts: [[cx - 8.5, 45], [cx + 8.5, 45], [cx + 13.5, 58], [cx - 13.5, 58]].map(p => [p[0], p[1] + L]), ramp: cloth2, z: 3.2 });
      add({ t: 'p', pts: [[cx - 12.6, 55.5], [cx + 12.6, 55.5], [cx + 13.5, 58], [cx - 13.5, 58]].map(p => [p[0], p[1] + L]), ramp: cloth.slice(), z: 3.3 });
      line(cx - 3, 47 + L, cx - 5, 55 + L, cloth2[3], 3.4); line(cx + 3, 47 + L, cx + 5, 55 + L, cloth2[3], 3.4);
      line(cx - 8, 48 + L, cx - 10.5, 55 + L, cloth2[1], 3.4);
    } else {
      add({ t: 'p', pts: [[cx - 8.5, 45], [cx + 8.5, 45], [cx + 10, 50], [cx - 10, 50]].map(p => [p[0], p[1] + L]), ramp: cloth, z: 3 });
    }
    add({ t: 'r', x: cx - 9, y: 43.5 + L, w: 18, h: 3, ramp: leather, z: 4 }); // cinto
    add({ t: 'r', x: cx + 4, y: 45 + L, w: 4, h: 4, r: 1, ramp: leather.slice(), z: 4.5 }); // bolsinha

    // ---- braços ----
    const arm = side => {
      const sx = cx + side * 12, sy = 30 + L;
      let ex, ey;
      if (side > 0 && (pose === 'attack' || pose === 'win')) { ex = cx + 19.5; ey = 20 + L; }
      else if (side > 0 && pose === 'windup') { ex = cx + 13; ey = 13 + L; }
      else if (side > 0 && pose === 'strike') { ex = cx + 20.5; ey = 37 + L; }
      else if (side > 0 && pose === 'thrust') { ex = cx + 21.5; ey = 29 + L; }
      else if (side < 0 && pose === 'win') { ex = cx - 18.5; ey = 17 + L; }
      else if (pose === 'hurt') { ex = cx + side * 18.5; ey = 46 + L; }
      else { ex = cx + side * 15.5; ey = 50 + L; }
      const mx = sx + (ex - sx) * 0.45, my = sy + (ey - sy) * 0.45;
      add({ t: 'l', x1: sx, y1: sy, x2: mx, y2: my, w: 6.5, ramp: cloth, z: 2.4 });
      add({ t: 'l', x1: mx, y1: my, x2: ex, y2: ey, w: 4.6, ramp: skinR, z: 2 });
      add({ t: 'e', x: ex, y: ey + 0.5, rx: 2.8, ry: 3, ramp: skinR, z: 2.2 });
      return { mx, my, ex, ey };
    };
    const armL = arm(-1), armR = arm(1);

    // ---- cabeça ----
    add({ t: 'r', x: cx - 3, y: 22 + L, w: 6, h: 7, ramp: skinR, z: 2.8 });
    add({ t: 'e', x: cx, y: 16 + L, rx: 8.5, ry: 9, ramp: skinR, z: 5 });
    add({ t: 'e', x: cx - 8.6, y: 17 + L, rx: 1.8, ry: 2.6, ramp: skinR, z: 4.9 });
    add({ t: 'e', x: cx + 8.6, y: 17 + L, rx: 1.8, ry: 2.6, ramp: skinR, z: 4.9 });

    // ---- cabelo ----
    const hy = L;
    add({ t: 'e', x: cx, y: 14.5 + hy, rx: 9.6, ry: 9.6, ramp: hair, z: 9 });
    const strands = [];
    const st = (x1, y1, x2, y2) => strands.push([x1, y1 + hy, x2, y2 + hy]);
    st(cx - 2, 7, cx - 6, 21); st(cx + 1, 6.5, cx + 1.5, 22); st(cx + 3.5, 7, cx + 7, 20);
    const hairStyle = equip.elmo && (look.hair === 'espetado' || look.hair === 'coque') ? 'curtinho' : look.hair;
    switch (hairStyle) {
      case 'longo':
        add({ t: 'p', pts: [[cx - 9.5, 14], [cx + 9.5, 14], [cx + 11, 28], [cx + 10.5, 40], [cx + 8, 44], [cx + 5.5, 41], [cx + 3, 45], [cx, 42], [cx - 3, 45], [cx - 5.5, 41], [cx - 8, 44], [cx - 10.5, 40], [cx - 11, 28]].map(p => [p[0], p[1] + hy]), ramp: hair, z: 8 });
        st(cx - 6, 20, cx - 7.5, 41); st(cx - 2, 21, cx - 2.5, 42); st(cx + 2.5, 21, cx + 3, 42); st(cx + 6.5, 20, cx + 7.5, 40);
        line(cx - 9, 22 + hy, cx - 9.5, 34 + hy, hair[1], 9.7);
        break;
      case 'rabo':
        add({ t: 'p', pts: [[cx - 3, 21], [cx + 3, 21], [cx + 4.5, 30], [cx + 3.5, 38], [cx + 0.5, 45], [cx - 2, 38], [cx - 4, 30]].map(p => [p[0], p[1] + hy]), ramp: hairB, z: 8 });
        add({ t: 'e', x: cx, y: 21.5 + hy, rx: 3.2, ry: 2, ramp: cloth.slice(), z: 10 });
        st(cx - 1, 25, cx - 1, 40); st(cx + 2, 25, cx + 1.5, 38);
        line(cx - 2.5, 27 + hy, cx - 2.5, 34 + hy, hair[1], 9.7);
        break;
      case 'curto':
        add({ t: 'p', pts: [[cx - 10, 13], [cx + 10, 13], [cx + 11, 22], [cx + 10.5, 27], [cx - 10.5, 27], [cx - 11, 22]].map(p => [p[0], p[1] + hy]), ramp: hair, z: 8.6 });
        for (let i = -8; i <= 8; i += 4) st(cx + i, 22, cx + i, 26.5);
        break;
      case 'trancas':
        for (const sd of [-1, 1]) {
          for (let i = 0; i < 5; i++) add({ t: 'e', x: cx + sd * (7 + i * 0.6), y: 24 + i * 4 + hy, rx: 2.9, ry: 2.6, ramp: i % 2 ? hairB : hair, z: 8 + i * 0.01 });
          add({ t: 'e', x: cx + sd * 10, y: 44 + hy, rx: 2.2, ry: 1.8, ramp: cloth.slice(), z: 8.2 });
          add({ t: 'p', pts: [[cx + sd * 8.8, 45.5 + hy], [cx + sd * 11.2, 45.5 + hy], [cx + sd * 10.6, 49 + hy], [cx + sd * 9.4, 49 + hy]], ramp: hair, z: 8.1 });
        }
        break;
      case 'espetado':
        add({ t: 'p', pts: [[cx - 10, 18], [cx - 14, 12], [cx - 9, 10], [cx - 11, 4], [cx - 5, 6], [cx - 3, 0], [cx + 1, 5], [cx + 4, 0], [cx + 6, 6], [cx + 11, 3], [cx + 9, 10], [cx + 14, 12], [cx + 10, 18], [cx + 8, 24], [cx + 4, 21], [cx, 25], [cx - 4, 21], [cx - 8, 24]].map(p => [p[0], p[1] + hy]), ramp: hair, z: 9.2 });
        st(cx - 10, 11, cx - 5, 15); st(cx - 4, 3, cx - 2, 12); st(cx + 4, 3, cx + 3, 12); st(cx + 10, 6, cx + 6, 13);
        break;
      case 'curtinho':
        add({ t: 'p', pts: [[cx - 9, 17], [cx + 9, 17], [cx + 8, 23], [cx + 5, 21], [cx + 2, 24], [cx - 1, 21], [cx - 4, 24], [cx - 7, 21]].map(p => [p[0], p[1] + hy]), ramp: hair, z: 9.1 });
        break;
      case 'coque':
        add({ t: 'e', x: cx, y: 4.5 + hy, rx: 5.5, ry: 4.5, ramp: hairB, z: 9.3 });
        add({ t: 'r', x: cx - 4, y: 8 + hy, w: 8, h: 2, ramp: cloth.slice(), z: 9.4 });
        line(cx - 2.5, 3 + hy, cx + 1, 2 + hy, hair[0], 9.5);
        break;
    }
    for (const [x1, y1, x2, y2] of strands) line(x1, y1, x2, y2, hair[3], 9.6);
    add({ t: 'e', x: cx - 3.5, y: 9.5 + hy, rx: 3.6, ry: 1.3, rot: -0.35, solid: hair[1], z: 9.65, noInner: true, noOutline: true });
    add({ t: 'e', x: cx - 4, y: 9.2 + hy, rx: 1.6, ry: 0.8, rot: -0.35, solid: hair[0], z: 9.7, noInner: true, noOutline: true });

    // ---- armadura ----
    if (equip.peitoral) {
      const m = mat('peitoral'), mB = m.slice();
      add({ t: 'p', pts: [[cx - 10, 29], [cx + 10, 29], [cx + 11.5, 33], [cx + 7.5, 45], [cx - 7.5, 45], [cx - 11.5, 33]].map(p => [p[0], p[1] + L]), ramp: m, z: 6 });
      line(cx - 0.5, 31 + L, cx - 0.5, 43 + L, m[0], 6.2); line(cx + 0.5, 31 + L, cx + 0.5, 43 + L, m[3], 6.2);
      line(cx - 7, 37 + L, cx - 2, 38 + L, m[3], 6.2); line(cx + 7, 37 + L, cx + 2, 38 + L, m[3], 6.2);
      for (const sd of [-1, 1]) {
        add({ t: 'e', x: cx + sd * 12, y: 31.5 + L, rx: 5.6, ry: 4.3, ramp: mB, z: 7 });
        line(cx + sd * 8, 33.5 + L, cx + sd * 16, 33.5 + L, m[3], 7.1, 1);
        dot(cx + sd * 12 - 1, 30 + L, m[0], 7.2);
      }
      if (fancy('peitoral')) line(cx - 7, 44 + L, cx + 7, 44 + L, equip.peitoral.mat === 'ouro' ? '#fff0a0' : gemOf('peitoral'), 6.3, 1.4);
      if (equip.peitoral.elem) add({ t: 'e', x: cx, y: 35 + L, rx: 1.8, ry: 1.8, solid: gemOf('peitoral'), z: 6.4, noInner: true });
      if (shiny('peitoral')) { dot(cx - 13, 30 + L, '#ffffff', 7.3); dot(cx - 5, 33 + L, '#ffffff', 6.5); }
    }
    if (equip.braceletes) {
      const m = mat('braceletes');
      for (const a of [armL, armR]) {
        const p1 = [a.mx + (a.ex - a.mx) * 0.4, a.my + (a.ey - a.my) * 0.4], p2 = [a.mx + (a.ex - a.mx) * 0.85, a.my + (a.ey - a.my) * 0.85];
        add({ t: 'l', x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], w: 6.2, ramp: m, z: 2.6 });
        if (shiny('braceletes')) dot(p1[0] - 1, p1[1] + 1, '#ffffff', 2.7);
      }
    }
    if (equip.elmo) {
      const m = mat('elmo'), mB = m.slice(), em = equip.elmo.mat;
      add({ t: 'e', x: cx, y: 13.5 + L, rx: 10.5, ry: 10, ramp: m, z: 12, ymax: 18 + L });
      add({ t: 'r', x: cx - 8, y: 18 + L, w: 16, h: 4.5, r: 1.5, ramp: m, z: 12.1 }); // protetor de nuca
      add({ t: 'r', x: cx - 11, y: 15.5 + L, w: 22, h: 3.5, r: 1, ramp: mB, z: 12.5 }); // aro
      if (em !== 'couro') add({ t: 'l', x1: cx, y1: 4 + L, x2: cx, y2: 15.5 + L, w: 2.4, ramp: mB.slice(), z: 12.6 });
      else for (let i = -8; i <= 8; i += 4) dot(cx + i, 17 + L, m[3], 12.7);
      if (fancy('elmo')) for (const sd of [-1, 1]) add({ t: 'p', pts: [[cx + sd * 10, 12], [cx + sd * 17, 3], [cx + sd * 15.5, 8], [cx + sd * 19, 7.5], [cx + sd * 12, 15.5]].map(p => [p[0], p[1] + L]), ramp: mB, z: 12.4 });
      if (equip.elmo.elem) add({ t: 'e', x: cx, y: 6.5 + L, rx: 1.7, ry: 1.7, solid: gemOf('elmo'), z: 12.8, noInner: true });
      if (shiny('elmo')) { dot(cx - 5, 8 + L, '#ffffff', 12.9); dot(cx - 6, 9 + L, '#ffffff', 12.9); }
    }
    if (equip.escudo) {
      const m = mat('escudo'), em = equip.escudo.mat;
      const face = em === 'couro' ? WOOD.slice() : m.slice();
      const sy = 45 + L, sxx = cx - 17;
      add({ t: 'e', x: sxx, y: sy, rx: 8.5, ry: 10.5, ramp: m, z: 13 });
      add({ t: 'e', x: sxx, y: sy, rx: 6.2, ry: 8.2, ramp: face, z: 13.1, flat: true });
      if (em === 'couro') { line(sxx - 3, sy - 7, sxx - 3, sy + 7, WOOD[3], 13.2, 1); line(sxx + 3, sy - 7, sxx + 3, sy + 7, WOOD[3], 13.2, 1); }
      else { line(sxx, sy - 7.5, sxx, sy + 7.5, m[3], 13.2, 1); line(sxx - 5.5, sy, sxx + 5.5, sy, m[3], 13.2, 1); }
      add({ t: 'e', x: sxx, y: sy, rx: 2.4, ry: 2.4, solid: gemOf('escudo'), z: 13.3 });
      dot(sxx - 1, sy - 1, '#ffffff', 13.4);
      if (shiny('escudo')) { dot(sxx - 5, sy - 6, '#ffffff', 13.4); dot(sxx - 6, sy - 5, '#ffffff', 13.4); }
    }

    // ---- arma na mão direita ----
    const w = equip.arma, wt = w ? w.type : 'madeira';
    const wr = w && wt !== 'madeira' ? mat('arma') : WOOD.slice();
    const hx = armR.ex, hyy = armR.ey;
    let d = pose === 'attack' || pose === 'win' ? [0.55, -0.83] : pose === 'hurt' ? [0.6, -0.8] : pose === 'windup' ? [-0.5, -0.87] : pose === 'strike' ? [0.96, 0.28] : pose === 'thrust' ? [0.86, -0.51] : [0.33, -0.94];
    const nl = Math.hypot(d[0], d[1]); d = [d[0] / nl, d[1] / nl];
    const n = [-d[1], d[0]];
    const P = (t, s = 0) => [hx + d[0] * t + n[0] * s, hyy + d[1] * t + n[1] * s];
    const seg = (t1, t2, wd, ramp, z) => { const a = P(t1), b = P(t2); return add({ t: 'l', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w: wd, ramp, z }); };
    const poly = (pts, ramp, z) => add({ t: 'p', pts: pts.map(([t, s]) => P(t, s)), ramp, z });
    const gem = gemOf('arma');
    if (wt === 'espada' || wt === 'madeira') {
      const len = wt === 'madeira' ? 20 : 25;
      seg(-4.5, 3, 2.6, wt === 'madeira' ? WOOD.slice() : leather.slice(), 14);
      add({ t: 'e', x: P(-5.5)[0], y: P(-5.5)[1], rx: 1.9, ry: 1.9, ramp: wt === 'madeira' ? WOOD.slice() : GOLD.slice(), z: 14.1 });
      seg(3, 3.1, 2.2, wt === 'madeira' ? WOOD.slice() : GOLD.slice(), 14.2);
      const g = P(3, -5), g2 = P(3, 5); add({ t: 'l', x1: g[0], y1: g[1], x2: g2[0], y2: g2[1], w: 2.4, ramp: wt === 'madeira' ? WOOD.slice() : GOLD.slice(), z: 14.2 });
      poly([[4, -2.1], [4, 2.1], [len - 4, 1.8], [len, 0], [len - 4, -1.8]], wr, 14.3);
      const f1 = P(6, -0.4), f2 = P(len - 5, -0.4); line(f1[0], f1[1], f2[0], f2[1], wr[0], 14.4, 1);
      if (w && w.elem) { const q = P(3); add({ t: 'e', x: q[0], y: q[1], rx: 1.3, ry: 1.3, solid: gem, z: 14.5, noInner: true }); }
    } else if (wt === 'machado') {
      seg(-6, 20, 2.6, WOOD.slice(), 14);
      poly([[12, 1], [9, 9], [14, 11.5], [21.5, 9], [19, 1]], wr, 14.3);
      poly([[14, -1], [17, -4.5], [17.5, -1]], wr.slice(), 14.3);
      const e1 = P(10, 9.2), e2 = P(20.5, 9.2); line(e1[0], e1[1], e2[0], e2[1], wr[0], 14.4, 1);
      if (w && w.elem) { const q = P(16, 4); add({ t: 'e', x: q[0], y: q[1], rx: 1.4, ry: 1.4, solid: gem, z: 14.5, noInner: true }); }
    } else if (wt === 'martelo') {
      seg(-6, 15, 2.6, WOOD.slice(), 14);
      poly([[14, -6.5], [14, 6.5], [22.5, 6.5], [22.5, -6.5]], wr, 14.3);
      for (const t of [15.5, 21]) { const a = P(t, -6.3), b = P(t, 6.3); line(a[0], a[1], b[0], b[1], wr[3], 14.4, 1.1); }
      if (w && w.elem) { const q = P(18.3); add({ t: 'e', x: q[0], y: q[1], rx: 1.8, ry: 1.8, solid: gem, z: 14.5, noInner: true }); }
    } else if (wt === 'lanca') {
      seg(-12, 29, 2.1, WOOD.slice(), 14);
      poly([[28, -2.8], [37, 0], [28, 2.8], [26, 0]], wr, 14.3);
      add({ t: 'e', x: P(25.5)[0], y: P(25.5)[1], rx: 1.8, ry: 1.8, ramp: R(355, 70, 50), z: 14.4 });
      const t1 = P(25.5, 0.5), t2 = P(21, 2.5); line(t1[0], t1[1], t2[0], t2[1], '#e85a5a', 14.35, 1.4);
    } else if (wt === 'varinha') {
      seg(-3, 14, 2.1, WOOD.slice(), 14);
      const gr = R(w && w.elem ? { fogo: 15, agua: 210, planta: 120, sol: 48 }[w.elem] : 320, 85, 62);
      const q = P(17);
      add({ t: 'e', x: q[0], y: q[1], rx: 3.8, ry: 3.8, ramp: gr, z: 14.3 });
      for (const [a, b] of [[0, -6.5], [0, 6.5], [-6.5, 0], [6.5, 0]]) dot(q[0] + a, q[1] + b, '#fff6c0', 14.4);
      seg(13.5, 14.5, 3.6, wr, 14.2);
    }
    add({ t: 'e', x: hx, y: hyy + 0.5, rx: 2.7, ry: 2.7, ramp: skinR, z: 15 }); // punho por cima do cabo

    shiftShapes(S, BOY);
    const c = Gfx.renderFigure(S, BW, BH, { outline: OUT, innerLines: true });
    cache[key] = c;
    return c;
  }

  // nome do material / slot
  const SLOT_NAMES = { arma: 'Arma', elmo: 'Elmo', peitoral: 'Peitoral', braceletes: 'Braceletes', botas: 'Botas', escudo: 'Escudo' };

  window.Hero = { SKINS, HAIRS, CLOTHS, EYES, MATERIALS, HAIRSTYLES, HAIR_NAMES, WEAPON_NAMES, SLOT_NAMES, ELEM_GEM, mapSprite, battleSprite, BATTLE_W: BW, BATTLE_H: BH, clearCache: () => { for (const k in cache) delete cache[k]; } };
})();
