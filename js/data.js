// Dados do jogo: elementos, golpes, itens, inimigos, geração de tesouros.
(function () {
  const ELEMS = {
    fogo: { name: 'Fogo', color: '#ff6a3a', h: 15, beats: 'planta' },
    agua: { name: 'Água', color: '#4aa8ff', h: 210, beats: 'fogo' },
    planta: { name: 'Planta', color: '#5ad04a', h: 115, beats: 'agua' },
    sol: { name: 'Sol', color: '#ffd84a', h: 48, beats: 'nevoa' },
    nevoa: { name: 'Névoa', color: '#b0a0d8', h: 260, beats: null },
  };
  function elemMult(atk, def) {
    if (!atk || !def) return 1;
    if (ELEMS[atk] && ELEMS[atk].beats === def) return 1.5;
    if (ELEMS[def] && ELEMS[def].beats === atk) return 0.67;
    return 1;
  }

  // Golpes (Lutar é o básico, usa o elemento da arma)
  const SKILLS = {
    cipo: { name: 'Cipó', cost: 1, power: 14, elem: 'planta', lvl: 2, desc: 'Laça com cipós.' },
    cura: { name: 'Cura Suave', cost: 2, heal: 0.35, lvl: 3, desc: 'Recupera vida.' },
    onda: { name: 'Onda', cost: 1, power: 14, elem: 'agua', lvl: 4, desc: 'Uma onda de água.' },
    chama: { name: 'Chama', cost: 1, power: 14, elem: 'fogo', lvl: 6, desc: 'Uma bola de fogo.' },
    giro: { name: 'Giro Duplo', cost: 2, power: 10, hits: 2, lvl: 8, desc: 'Dois golpes giratórios.' },
    coragem: { name: 'Coragem', cost: 2, buff: 'atk', lvl: 10, desc: 'Força +30% por 3 turnos.' },
    raio_sol: { name: 'Raio de Sol', cost: 3, power: 30, elem: 'sol', lvl: 99, desc: 'A luz das Pedras do Sol.' },
    redemoinho: { name: 'Redemoinho', cost: 2, power: 22, elem: 'agua', lvl: 14, desc: 'Um redemoinho de água.' },
    floresta: { name: 'Raízes', cost: 2, power: 22, elem: 'planta', lvl: 16, desc: 'Raízes saem do chão.' },
    fogueira: { name: 'Fogaréu', cost: 2, power: 22, elem: 'fogo', lvl: 18, desc: 'Uma onda de fogo.' },
    cura_forte: { name: 'Cura Grande', cost: 3, heal: 0.7, lvl: 22, desc: 'Recupera muita vida.' },
    estrelas: { name: 'Chuva de Estrelas', cost: 4, power: 26, hits: 3, lvl: 30, desc: 'Três estrelas caem do céu.' },
  };

  // Consumíveis e itens-chave
  const ITEMS = {
    maca: { name: 'Maçã', kind: 'use', heal: 30, icon: 'maca', desc: 'Cura 30 de vida.', price: 8 },
    pao: { name: 'Pão de Mel', kind: 'use', heal: 80, icon: 'pao', desc: 'Cura 80 de vida.', price: 20 },
    pocao: { name: 'Poção Estrela', kind: 'use', stars: 3, icon: 'pocao', desc: 'Ganha 3 estrelas.', price: 25 },
    pena: { name: 'Pena de Fênix', kind: 'use', revive: true, icon: 'pena', desc: 'Salva você de cair uma vez.', price: 60 },
    antidoto: { name: 'Chá de Ervas', kind: 'use', cure: true, heal: 10, icon: 'cha', desc: 'Cura sono e veneno.', price: 10 },
    chave: { name: 'Chave Pequena', kind: 'key', icon: 'chave', desc: 'Abre uma porta trancada.' },
    chave_grande: { name: 'Chave Grande', kind: 'key', icon: 'chave_g', desc: 'Abre a porta do chefe.' },
  };

  // Inimigos: atributos base no nível indicado; escalam com o nível.
  const ENEMIES = {
    gosminha: { name: 'Gosminha', elem: 'agua', lvl: 1, hp: 1.0, atk: 0.9, def: 0.8, agi: 4, ai: ['basic'], region: 1 },
    coelho_espinho: { name: 'Coelho-Espinho', elem: 'planta', lvl: 2, hp: 0.9, atk: 1.0, def: 0.8, agi: 9, ai: ['double'], region: 1 },
    besouro_casco: { name: 'Besouro-Casco', elem: 'planta', lvl: 3, hp: 1.1, atk: 0.9, def: 1.3, agi: 3, ai: ['shell'], region: 1 },
    cogumelo_soneca: { name: 'Cogumelo Soneca', elem: 'planta', lvl: 3, hp: 1.0, atk: 0.8, def: 1.0, agi: 4, ai: ['sleep'], region: 1 },
    javali: { name: 'Javali Resmungão', elem: 'fogo', lvl: 6, hp: 3.0, atk: 1.0, def: 1.2, agi: 6, ai: ['boss_javali'], boss: true, region: 1 },
    lobo_folha: { name: 'Lobo-Folha', elem: 'planta', lvl: 6, hp: 1.0, atk: 1.1, def: 0.9, agi: 10, ai: ['double'], region: 2 },
    corujinha: { name: 'Corujinha', elem: 'agua', lvl: 7, hp: 0.9, atk: 1.0, def: 0.9, agi: 11, ai: ['evasive'], region: 2 },
    planta_mordida: { name: 'Planta-Mordida', elem: 'planta', lvl: 8, hp: 1.2, atk: 1.2, def: 1.0, agi: 4, ai: ['charge'], region: 2 },
    sapo_bolha: { name: 'Sapo-Bolha', elem: 'agua', lvl: 8, hp: 1.1, atk: 0.9, def: 1.0, agi: 6, ai: ['healer'], region: 2 },
    cogumelao: { name: 'Cogumelão', elem: 'planta', lvl: 12, hp: 3.2, atk: 1.05, def: 1.1, agi: 5, ai: ['boss_cogumelao'], boss: true, region: 2 },
    cogumelinho: { name: 'Cogumelinho', elem: 'planta', lvl: 12, hp: 0.6, atk: 0.8, def: 1.0, agi: 6, ai: ['basic'], region: 2 },
    // regiões 3-6 (próxima entrega)
    caranguejinho: { name: 'Caranguejinho', elem: 'agua', lvl: 12, hp: 1.1, atk: 1.0, def: 1.3, agi: 6, ai: ['shell'], region: 3 },
    agua_viva: { name: 'Água-Viva', elem: 'agua', lvl: 13, hp: 0.9, atk: 1.0, def: 0.9, agi: 7, ai: ['sleep'], region: 3 },
    gaivota_ladra: { name: 'Gaivota Ladra', elem: 'agua', lvl: 13, hp: 0.9, atk: 1.0, def: 0.8, agi: 12, ai: ['steal_star'], region: 3 },
    ostra_brava: { name: 'Ostra Brava', elem: 'agua', lvl: 14, hp: 1.2, atk: 1.2, def: 1.2, agi: 4, ai: ['charge'], region: 3 },
    rei_pinca: { name: 'Rei Pinça', elem: 'agua', lvl: 16, hp: 3.4, atk: 1.25, def: 1.3, agi: 6, ai: ['boss_pinca'], boss: true, region: 3 },
  };
  // Fraquezas declaradas (o combate lê e.weak; vale também para inimigos definidos nas regiões)
  const WEAK = { friozao: 'fogo' };
  // XP pela diferença de nível: k = 1 + 0,1·(Le − Lj) em [0,2; 1,3]; chefe ×4 com k mínimo 0,5
  function xpFactor(le, lj, boss) { return Math.max(boss ? 0.5 : 0.2, Math.min(1.3, 1 + 0.1 * (le - lj))); }
  // chefe ou subchefe (IA 'boss_*'): nunca vira Dourado e não sofre ajuste de XP
  function isBossLike(type) { const e = ENEMIES[type]; return !!e && (!!e.boss || (e.ai || []).some(a => /^boss_/.test(a))); }
  // regiões 4 a 7 dão cerca de 10% menos XP (inimigos comuns), para achatar a curva no meio do jogo
  function regionXpMult(reg) { return reg >= 4 && reg <= 7 ? 0.9 : 1; }
  function enemyXP(lvl, boss, lj, reg) {
    if (lj == null) lj = window.Game && Game.p ? Game.p.level : lvl;
    return Math.max(1, Math.round((5 + 2 * lvl) * (boss ? 4 : 1) * xpFactor(lvl, lj, boss) * (boss ? 1 : regionXpMult(reg))));
  }
  function enemyStats(type, lvlOverride) {
    const e = ENEMIES[type]; const lvl = lvlOverride || e.lvl;
    return {
      type, name: e.name, elem: e.elem, weak: e.weak || WEAK[type] || null, lvl, boss: !!e.boss, ai: e.ai.slice(),
      maxhp: Math.round((16 + lvl * 7) * e.hp * (e.boss ? 1.5 : 1)), atk: Math.round((5 + lvl * 2.1) * e.atk), def: Math.round((2 + lvl * 1.3) * e.def), agi: e.agi + lvl,
      xp: enemyXP(lvl, !!e.boss, undefined, isBossLike(type) ? 0 : e.region), coins: Math.round((2 + lvl) * (e.boss ? 8 : 1)),
    };
  }

  // ---------- Equipamentos ----------
  const MAT_ORDER = ['couro', 'bronze', 'prata', 'ouro', 'cristal', 'sol'];
  const MAT_TIER = { couro: 1, bronze: 2, prata: 3, ouro: 4, cristal: 5, sol: 6 };
  const MAT_ADJ = { couro: 'de Couro', bronze: 'de Bronze', prata: 'de Prata', ouro: 'de Ouro', cristal: 'de Cristal', sol: 'da Aurora' };
  const ELEM_SUFFIX = { fogo: 'das Chamas', agua: 'das Ondas', planta: 'das Folhas', sol: 'do Sol' };
  const WEAPON_TYPES = {
    madeira: { name: 'Espada de Madeira', atk: 0.55, acc: 1.0, agi: 0, magic: 1.0, desc: 'Leve e simples.' },
    espada: { name: 'Espada', atk: 1.0, acc: 1.0, agi: 0, magic: 1.0, desc: 'Equilibrada.' },
    machado: { name: 'Machado', atk: 1.3, acc: 0.85, agi: -1, magic: 0.9, desc: 'Forte, mas erra às vezes.' },
    martelo: { name: 'Martelo', atk: 1.4, acc: 0.95, agi: -4, magic: 0.85, stun: 0.15, desc: 'Lento. Pode deixar tonto.' },
    lanca: { name: 'Lança', atk: 1.0, acc: 1.0, agi: 5, magic: 1.0, desc: 'Ataca primeiro.' },
    varinha: { name: 'Varinha', atk: 0.7, acc: 1.0, agi: 1, magic: 1.4, desc: 'Golpes mágicos mais fortes.' },
  };
  const SLOT_ARMOR_NAMES = { elmo: 'Elmo', peitoral: 'Peitoral', braceletes: 'Braceletes', botas: 'Botas', escudo: 'Escudo' };
  const PERKS = {
    xp: { name: '+20% de experiência' }, regen: { name: 'Cura 3 por turno' }, star: { name: 'Começa com +1 estrela' },
    crit: { name: 'Golpe perfeito mais fácil' }, thorns: { name: 'Devolve parte do dano' }, lucky: { name: 'Mais tesouros' },
  };
  let uid = 1;
  const RAR_MULT = [1, 1, 1.08, 1.16, 1.25]; // 1 a 4 estrelas: raridade pesa menos que material
  // material "da região" (o mais comum nos baús dela); peça de habilidade vem um degrau acima
  const REGION_BASE = { 1: 'couro', 2: 'bronze', 3: 'bronze', 4: 'prata', 5: 'prata', 6: 'ouro', 7: 'ouro', 8: 'cristal', 9: 'cristal', 10: 'sol' };
  // prêmios de missões secundárias e segredos mantêm a raridade roteirizada
  const KEEP_RARITY = new Set(['Tiara Dourada da Cocó', 'Chapéu do Professor Gugu', 'Colete do Lobo Alfa', 'Pulseiras de Girino', 'Galochas do Tico',
    'Arpão do Bigode', 'Tiara da Última Flor', 'Martelo Tchan-Tchan', 'Luvas-Abraço do Iéti', 'Elmo Lanterna-Azul', 'Escudo Algodão-Doce', 'Elmo da Aurora',
    'Martelo Quebra-Geodo', 'Botas Pé-de-Toupeira']);
  function curRegion() { const w = window.World; return w && w.scr ? { num: w.scr.regionNum || 1, id: w.scr.region } : null; }
  // ajusta prêmios roteirizados das regiões (chamadas de makeEquip feitas pelos roteiros, não sorteio nem oficina)
  function scriptedAdjust(slot, mat, opts) {
    const reg = curRegion(); if (!reg) return { mat, rarity: opts.rarity || 1 };
    let rarity = opts.rarity || 1;
    const top = Math.max(...(REGION_MATS[Math.min(10, reg.num)] || ['couro']).map(m => MAT_TIER[m]));
    const secret = MAT_TIER[mat] > top; // material acima do que a região sorteia: segredo de volta ao mapa
    if (rarity >= 3 && reg.id !== 'torre' && !KEEP_RARITY.has(opts.name) && !secret) rarity = 2;
    if (opts.ability) {
      const want = Math.min(6, MAT_TIER[REGION_BASE[Math.min(10, reg.num)]] + 1);
      if (MAT_TIER[mat] < want) mat = MAT_ORDER[want - 1];
    }
    return { mat, rarity };
  }
  // opts.raw: sem ajuste (oficina, sorteio). Números: design/conselho_decisoes.md
  function makeEquip(slot, mat, opts = {}) {
    if (!opts.raw) { const adj = scriptedAdjust(slot, mat, opts); mat = adj.mat; opts = Object.assign({}, opts, { rarity: adj.rarity }); }
    const tier = MAT_TIER[mat]; const rarity = opts.rarity || 1;
    const rm = RAR_MULT[rarity];
    const it = { uid: 'e' + Date.now().toString(36) + (uid++), kind: 'equip', slot, mat, rarity, elem: opts.elem || null, perk: opts.perk || null, atk: 0, def: 0, agi: 0, hp: 0 };
    if (slot === 'arma') {
      it.type = opts.type || 'espada'; const W = WEAPON_TYPES[it.type];
      it.atk = Math.round((3 + tier * 6) * W.atk * rm); it.agi = W.agi;
      it.name = opts.name || `${W.name} ${MAT_ADJ[mat]}${it.elem ? ' ' + ELEM_SUFFIX[it.elem] : ''}`;
    } else {
      if (slot === 'elmo') { it.def = Math.round((1 + tier * 2.2) * rm); it.hp = Math.round(tier * 4 * rm); }
      if (slot === 'peitoral') it.def = Math.round((1 + tier * 3.5) * rm);
      if (slot === 'braceletes') { it.atk = Math.round(tier * 2 * rm); it.def = Math.round(tier * 0.7 * rm); }
      if (slot === 'botas') { it.agi = Math.round(tier * 1.5 * rm); it.def = Math.round(tier * 1.1 * rm); }
      if (slot === 'escudo') { it.def = Math.round((1 + tier * 3) * rm); it.block = 0.05 * tier; }
      it.name = opts.name || `${SLOT_ARMOR_NAMES[slot]} ${MAT_ADJ[mat]}${it.elem ? ' ' + ELEM_SUFFIX[it.elem] : ''}`;
    }
    if (opts.ability) it.ability = opts.ability;
    if (opts.unique) it.unique = true;
    return it;
  }
  // preço de venda (moedas) por material e raridade; peças únicas/de habilidade não se vendem
  const SELL_MAT = [0, 4, 8, 14, 22, 32, 45], SELL_RAR = [0, 1, 1.5, 2.2, 3];
  function sellPrice(it) {
    if (!it || it.kind !== 'equip' || it.unique || it.ability) return 0;
    return Math.round(SELL_MAT[MAT_TIER[it.mat] || 1] * SELL_RAR[it.rarity || 1]);
  }
  // pontuação para comparar itens (setas verde/vermelha)
  function equipScore(it) {
    if (!it) return 0;
    return it.atk * 1.2 + it.def * 1.0 + it.agi * 0.6 + it.hp * 0.3 + (it.elem ? 2 : 0) + (it.perk ? 3 : 0);
  }
  // sorteio de tesouro por nível de região
  const REGION_MATS = { 1: ['couro', 'couro', 'bronze'], 2: ['bronze', 'bronze', 'prata'], 3: ['bronze', 'prata'], 4: ['prata', 'prata', 'ouro'], 5: ['prata', 'ouro'], 6: ['ouro', 'ouro', 'cristal'], 7: ['ouro', 'cristal'], 8: ['cristal', 'cristal', 'sol'], 9: ['cristal', 'sol'], 10: ['sol'] };
  function rollRarity(luck = 0) {
    const r = Math.random() - luck;
    return r < 0.03 ? 4 : r < 0.13 ? 3 : r < 0.4 ? 2 : 1;
  }
  function rollEquip(region, luck = 0) {
    const mats = REGION_MATS[Math.min(10, Math.max(1, region))];
    const mat = mats[(Math.random() * mats.length) | 0];
    const slots = ['arma', 'arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo'];
    const slot = slots[(Math.random() * slots.length) | 0];
    const rarity = rollRarity(luck);
    const elems = ['fogo', 'agua', 'planta', null, null];
    if (region >= 4) elems.push('sol');
    const elem = (slot === 'arma' || rarity >= 2) ? elems[(Math.random() * elems.length) | 0] : null;
    const types = Object.keys(WEAPON_TYPES).filter(t => t !== 'madeira');
    const perk = rarity >= 3 ? Object.keys(PERKS)[(Math.random() * 6) | 0] : null;
    return makeEquip(slot, mat, { rarity, elem, perk, type: types[(Math.random() * types.length) | 0], raw: true });
  }
  function rollConsumable(region) {
    const pool = region <= 1 ? ['maca', 'maca', 'maca', 'antidoto', 'pao'] : ['maca', 'pao', 'pao', 'pocao', 'antidoto'];
    if (Math.random() < 0.05) return 'pena';
    return pool[(Math.random() * pool.length) | 0];
  }

  const RARITY = [null, { name: 'Comum', color: '#e8e4f0' }, { name: 'Raro', color: '#5ac8ff' }, { name: 'Épico', color: '#d07aff' }, { name: 'Lendário', color: '#ffb02a' }];

  // ---------- Progressão ----------
  const xpToNext = n => 12 + 10 * n;
  function baseStats(lvl) {
    return { maxhp: Math.round(30 + (lvl - 1) * 6), atk: Math.round(8 + (lvl - 1) * 2), def: Math.round(4 + (lvl - 1) * 1.5), agi: Math.round(5 + (lvl - 1)) };
  }
  const DIFF = {
    facil: { name: 'Fácil', taken: 0.7, window: 0.4, saveFatal: true },
    normal: { name: 'Normal', taken: 1.0, window: 0.25 },
    desafio: { name: 'Desafio', taken: 1.25, window: 0.15 },
  };


  // ---------- Medalhas (recompensas de progresso; só leem Game.p) ----------
  // tier: 1 bronze, 2 prata, 3 ouro, 4 sol. goal/prog para barra de progresso.
  const PEDRAS = ['pedra1', 'pedra2', 'pedra3', 'pedra4', 'pedra5', 'pedra6', 'pedra7', 'pedra8'];
  const countFlags = (P, pre) => { let n = 0; for (const k in P.flags) if (P.flags[k] && k.startsWith(pre)) n++; return n; };
  const albumN = P => Object.keys(P.album || {}).filter(k => k !== 'cogumelinho' && P.album[k]).length;
  const bossN = P => Object.keys(P.album || {}).filter(k => ENEMIES[k] && ENEMIES[k].boss && P.album[k]).length;
  const pedrasN = P => PEDRAS.filter(f => P.flags[f]).length;
  const questN = P => { let n = 0; for (const k in P.flags) if (P.flags[k] && /^quest_.*_done$/.test(k)) n++; return n; };
  const MEDALS = [
    { id: 'amigo', name: 'Melhor Amigo', desc: 'Encontrou o Pipoca.', icon: 'pipoca', tier: 1, goal: 1, prog: P => P.flags.pipoca ? 1 : 0 },
    { id: 'chefe1', name: 'Primeiro Chefe', desc: 'Venceu um chefão.', icon: 'espada', tier: 1, goal: 1, prog: P => Math.max(bossN(P), P.flags.pedra1 ? 1 : 0) },
    { id: 'bau10', name: 'Caça-Baús', desc: 'Abriu 10 baús.', icon: 'chave', tier: 1, goal: 10, prog: P => countFlags(P, 'chest:') },
    { id: 'album10', name: 'Amigo dos Bichos', desc: '10 bichinhos no álbum.', icon: 'album', tier: 1, goal: 10, prog: albumN },
    { id: 'nivel10', name: 'Crescendo', desc: 'Chegou ao nível 10.', icon: 'estrela', tier: 1, goal: 10, prog: P => P.level },
    { id: 'raro', name: 'Olho de Águia', desc: 'Achou uma peça épica.', icon: 'cristal', tier: 2, goal: 1, prog: P => (P.inv || []).some(it => it.rarity >= 3) ? 1 : 0 },
    { id: 'ajudante', name: 'Ajudante', desc: 'Ajudou 5 amigos.', icon: 'abracar', tier: 2, goal: 5, prog: questN },
    { id: 'album20', name: 'Álbum de Ouro', desc: '20 bichinhos no álbum.', icon: 'album', tier: 2, goal: 20, prog: albumN },
    { id: 'pedras4', name: 'Meio Sol', desc: 'Juntou 4 Pedras do Sol.', icon: 'sol', tier: 2, goal: 4, prog: pedrasN },
    { id: 'bau40', name: 'Mestre dos Baús', desc: 'Abriu 40 baús.', icon: 'chave_g', tier: 2, goal: 40, prog: P => countFlags(P, 'chest:') },
    { id: 'chefe6', name: 'Caça-Chefões', desc: 'Venceu 6 chefões.', icon: 'escudo', tier: 3, goal: 6, prog: bossN },
    { id: 'lendario', name: 'Tesouro Lendário', desc: 'Achou uma peça lendária.', icon: 'estrela', tier: 3, goal: 1, prog: P => (P.inv || []).some(it => it.rarity >= 4) ? 1 : 0 },
    { id: 'aura', name: 'Aura de Ouro', desc: 'Tudo de ouro ou melhor.', icon: 'peitoral', tier: 3, goal: 6, prog: P => ['arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo'].filter(k => P.equip[k] && MAT_TIER[P.equip[k].mat] >= 4).length },
    { id: 'album40', name: 'Sabe-Tudo', desc: '40 bichinhos no álbum.', icon: 'album', tier: 3, goal: 40, prog: albumN },
    { id: 'zerou', name: 'Herói de Luzaria', desc: 'Trouxe o Sol de volta!', icon: 'sol', tier: 4, goal: 1, prog: P => P.flags.zerou ? 1 : 0 },
    { id: 'torre', name: 'Lenda da Torre', desc: 'Completou a Torre.', icon: 'golpes', tier: 4, goal: 1, prog: P => P.flags.torre_completa ? 1 : 0 },
  ];
  // prêmio entregue quando a medalha é ganha (por nível da medalha)
  const MEDAL_PRIZE = [null, { crystals: 2, coins: 30 }, { crystals: 4, coins: 80 }, { crystals: 6, coins: 150 }, { crystals: 10, coins: 300 }];
  function medalPrize(P, m) {
    const pr = MEDAL_PRIZE[m.tier] || MEDAL_PRIZE[1];
    P.crystals = (P.crystals || 0) + pr.crystals; P.coins = (P.coins || 0) + pr.coins;
    if (window.UI && UI.toast) UI.toast(`Prêmio: +${pr.crystals} cristais, +${pr.coins} moedas`, UI.icon('cristal'), '#5ac8ff');
    return pr;
  }
  const MEDAL_TIERS = [null, { name: 'Bronze', h: 28, s: 60, l: 50 }, { name: 'Prata', h: 220, s: 12, l: 70 }, { name: 'Ouro', h: 46, s: 90, l: 56 }, { name: 'Sol', h: 20, s: 95, l: 58 }];

  window.Data = { ELEMS, elemMult, SKILLS, ITEMS, ENEMIES, enemyStats, MAT_ORDER, MAT_TIER, WEAPON_TYPES, PERKS, makeEquip, equipScore, rollEquip, rollConsumable, RARITY, xpToNext, baseStats, DIFF, ELEM_SUFFIX, MEDALS, MEDAL_TIERS, MEDAL_PRIZE, medalPrize, sellPrice, xpFactor, enemyXP, isBossLike, REGION_MATS, REGION_BASE, MAT_ADJ };
})();
