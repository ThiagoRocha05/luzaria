// Bestiário (B4a): nomes novos, fichas (lore), onomatopeias (cry), comportamento de mapa (behavior)
// e animação de espera (idle) de todas as espécies, mais as 18 espécies novas.
// Carregado depois de js/regions/*: só aplica Object.assign em Data.ENEMIES (o id nunca muda).
// behavior: saltitante | cavador | voador | patrulheiro | timido | dorminhoco | emboscada
// idle: quique | flutua | treme | balanca
(function () {
  if (!window.Data || !Data.ENEMIES) return;
  const EN = Data.ENEMIES;

  // ---------- espécies novas (2 por região, 1 a 9) ----------
  const NEW = {
    bolinha_la: { name: 'Fiapinho', elem: 'planta', lvl: 1, hp: 0.7, atk: 0.7, def: 0.7, agi: 3, ai: ['basic'], region: 1, behavior: 'timido', idle: 'quique', cute: true },
    minhoca_tatu: { name: 'Cavucão', elem: 'planta', lvl: 3, hp: 1.1, atk: 1.0, def: 0.9, agi: 4, ai: ['charge'], region: 1, behavior: 'cavador', idle: 'balanca' },
    esquilo_bolota: { name: 'Bolotinha', elem: 'planta', lvl: 6, hp: 0.75, atk: 0.75, def: 0.75, agi: 12, ai: ['steal_star'], region: 2, behavior: 'saltitante', idle: 'quique', cute: true },
    toco_vivo: { name: 'Toquinho', elem: 'planta', lvl: 9, hp: 1.2, atk: 1.0, def: 1.3, agi: 3, ai: ['shell'], region: 2, behavior: 'emboscada', idle: 'treme' },
    libelula: { name: 'Zunzum', elem: 'agua', lvl: 13, hp: 0.9, atk: 1.0, def: 0.85, agi: 13, ai: ['double'], region: 3, behavior: 'voador', idle: 'flutua' },
    caramujo_musgo: { name: 'Lesmolenga', elem: 'planta', lvl: 12, hp: 0.8, atk: 0.7, def: 1.0, agi: 2, ai: ['healer'], region: 3, behavior: 'dorminhoco', idle: 'balanca', cute: true },
    estrela_mar: { name: 'Estrelita', elem: 'agua', lvl: 17, hp: 0.75, atk: 0.7, def: 0.8, agi: 6, ai: ['healer'], region: 4, behavior: 'saltitante', idle: 'quique', cute: true },
    polvo_tinta: { name: 'Borrapolvo', elem: 'agua', lvl: 19, hp: 1.0, atk: 1.05, def: 0.9, agi: 9, ai: ['evasive'], region: 4, behavior: 'emboscada', idle: 'balanca' },
    feneco: { name: 'Orelhudo', elem: 'fogo', lvl: 22, hp: 0.75, atk: 0.75, def: 0.75, agi: 14, ai: ['steal_star'], region: 5, behavior: 'timido', idle: 'treme', cute: true },
    tatu_bola: { name: 'Rolatatu', elem: 'planta', lvl: 24, hp: 1.15, atk: 1.1, def: 1.2, agi: 5, ai: ['charge'], region: 5, behavior: 'cavador', idle: 'balanca' },
    pintinho_brasa: { name: 'Faisquinha', elem: 'fogo', lvl: 27, hp: 0.7, atk: 0.75, def: 0.7, agi: 10, ai: ['basic'], region: 6, behavior: 'saltitante', idle: 'quique', cute: true },
    bolha_lava: { name: 'Borbulava', elem: 'fogo', lvl: 30, hp: 1.1, atk: 1.1, def: 1.0, agi: 4, ai: ['bomb'], region: 6, behavior: 'patrulheiro', idle: 'treme' },
    foquinha: { name: 'Fofoca', elem: 'agua', lvl: 32, hp: 0.8, atk: 0.7, def: 0.8, agi: 4, ai: ['healer'], region: 7, behavior: 'dorminhoco', idle: 'balanca', cute: true },
    ourico_neve: { name: 'Geloriço', elem: 'agua', lvl: 34, hp: 1.1, atk: 1.05, def: 1.3, agi: 5, ai: ['shell'], region: 7, behavior: 'emboscada', idle: 'treme' },
    cogumelo_luz: { name: 'Luzinho', elem: 'planta', lvl: 37, hp: 0.75, atk: 0.7, def: 0.8, agi: 8, ai: ['healer'], region: 8, behavior: 'timido', idle: 'flutua', cute: true },
    cobra_quartzo: { name: 'Quartzobra', elem: 'fogo', lvl: 40, hp: 1.1, atk: 1.15, def: 1.1, agi: 9, ai: ['double'], region: 8, behavior: 'patrulheiro', idle: 'balanca' },
    ovelha_nuvem: { name: 'Algodoce', elem: 'agua', lvl: 43, hp: 0.8, atk: 0.7, def: 0.8, agi: 6, ai: ['sleep'], region: 9, behavior: 'voador', idle: 'flutua', cute: true },
    pipa_vento: { name: 'Ventoinha', elem: 'nevoa', lvl: 45, hp: 0.95, atk: 1.05, def: 0.9, agi: 14, ai: ['evasive'], region: 9, behavior: 'voador', idle: 'balanca' },
  };
  for (const id in NEW) EN[id] = Object.assign(EN[id] || {}, NEW[id]);

  // ---------- nomes, comportamento, idle, ficha e grito de todas ----------
  // [nome (null = mantém), behavior, idle, cry, lore]
  const B = {
    // Região 1
    gosminha: [null, 'saltitante', 'quique', 'Bloop!', 'A Névoa deixou a Gosminha mole e chorona. Com cor, ela pula feliz e brilha como gelatina.'],
    coelho_espinho: ['Espetinho', 'saltitante', 'quique', 'Tsc-tsc!', 'A Névoa encheu o Espetinho de espinhos bravos. Com cor, os espinhos viram pelinhos macios.'],
    besouro_casco: ['Cascudo', 'patrulheiro', 'balanca', 'Toc-toc!', 'Triste, o Cascudo se fechou no casco. Com cor, ele abre as asas e passeia pelo sol.'],
    cogumelo_soneca: ['Sonequinha', 'dorminhoco', 'balanca', 'Zzzuf!', 'A Névoa deu um sono pesado nela. Com cor, a Sonequinha só tira cochilos gostosos.'],
    javali: [null, 'patrulheiro', 'treme', 'Ronc-ronc!', 'A Névoa deixou o Javali resmungando o dia todo. Com cor, ele ri alto e protege o Vale.'],
    bolinha_la: [null, null, null, 'Béé!', 'A Névoa deixou a lã do Fiapinho cinza e murcha. Com cor, ele vira uma nuvem fofa e saltitante.'],
    minhoca_tatu: [null, null, null, 'Fuuup!', 'O Cavucão cavava túneis tristes no escuro. Com cor, ele afofa a terra para as flores.'],
    // Região 2
    lobo_folha: ['Folhobo', 'patrulheiro', 'balanca', 'Auuu!', 'A Névoa fez o Folhobo uivar de saudade. Com cor, ele corre com folhas dançando no pelo.'],
    corujinha: [null, 'voador', 'flutua', 'Uhu-uhu!', 'A Corujinha perdeu o brilho dos olhos na Névoa. Com cor, ela conta histórias à noite.'],
    planta_mordida: ['Mordefolha', 'emboscada', 'treme', 'Nhac!', 'A Névoa deixou a Mordefolha com fome de briga. Com cor, ela só mordisca gotas de orvalho.'],
    sapo_bolha: ['Borbulhão', 'saltitante', 'quique', 'Croac!', 'As bolhas do Borbulhão ficaram cinzas e tristes. Com cor, elas brilham como arco-íris.'],
    cogumelao: [null, 'patrulheiro', 'balanca', 'Pufff!', 'A Névoa fez o Cogumelão se sentir sozinho. Com cor, ele vira casa para os bichinhos.'],
    cogumelinho: [null, 'saltitante', 'quique', 'Pim!', 'Os Cogumelinhos tremiam de medo na Névoa. Com cor, brincam de roda na floresta.'],
    lobo_alfa: [null, 'patrulheiro', 'treme', 'AUUUU!', 'A Névoa deixou o Lobo Alfa mandão. Com cor, ele cuida da matilha com carinho.'],
    esquilo_bolota: [null, null, null, 'Tic-tic!', 'A Névoa fez a Bolotinha esconder tudo, até as estrelas. Com cor, ela divide as bolotas.'],
    toco_vivo: [null, null, null, 'Créc!', 'O Toquinho ficou parado, fingindo ser só um toco. Com cor, ele brota folhas novas.'],
    // Região 3
    vagalume_bravo: ['Piscabrava', 'voador', 'flutua', 'Bzzt!', 'A Névoa apagou a luz da Piscabrava e ela ficou zangada. Com cor, ela ilumina o pântano.'],
    sapo_lama: ['Lameco', 'emboscada', 'balanca', 'Glub!', 'O Lameco se escondia na lama triste. Com cor, ele pula nas poças e espirra água limpa.'],
    cobrinha_cipo: ['Cipozinha', 'patrulheiro', 'balanca', 'Sssip!', 'A Névoa deixou a Cipozinha toda enrolada. Com cor, ela floresce e faz balanço de cipó.'],
    lanterninha: [null, 'voador', 'flutua', 'Flim!', 'A chama da Lanterninha quase apagou na Névoa. Com cor, ela guia quem se perde.'],
    jacare_bocejo: [null, 'dorminhoco', 'balanca', 'Uaaahh!', 'A Névoa deu ao Jacaré um bocejo sem fim. Com cor, ele acorda sorrindo e canta.'],
    libelula: [null, null, null, 'Zzzum!', 'A Névoa deixou as asas do Zunzum pesadas. Com cor, ele voa rápido e brilha no sol.'],
    caramujo_musgo: [null, null, null, 'Hmmm...', 'A Lesmolenga dormia triste no frio da Névoa. Com cor, ela cura plantinhas com seu musgo.'],
    // Região 4
    caranguejinho: [null, 'patrulheiro', 'balanca', 'Clac-clac!', 'A Névoa fez o Caranguejinho andar de lado, emburrado. Com cor, ele dança na areia.'],
    agua_viva: ['Medusinha', 'voador', 'flutua', 'Bloim!', 'A Medusinha ficou sem brilho na água cinza. Com cor, ela acende luzinhas no mar.'],
    gaivota_ladra: ['Pegapega', 'voador', 'flutua', 'Quiá!', 'A Névoa fez a Pegapega pegar o que não é dela. Com cor, ela traz conchas de presente.'],
    ostra_brava: ['Ostrosa', 'emboscada', 'treme', 'Plóc!', 'A Ostrosa se fechou de tristeza na Névoa. Com cor, ela abre e mostra uma pérola.'],
    rei_pinca: [null, 'patrulheiro', 'treme', 'CLAC!', 'A Névoa deixou o Rei Pinça bravo com todos. Com cor, ele volta a ser um rei gentil.'],
    tubarao_bolha: [null, 'patrulheiro', 'balanca', 'Blub-blub!', 'A Névoa encheu o Tubarão de bolhas zangadas. Com cor, ele brinca de pega-pega.'],
    estrela_mar: [null, null, null, 'Plim!', 'A Névoa apagou o brilho da Estrelita. Com cor, ela cura as amigas e cintila na praia.'],
    polvo_tinta: [null, null, null, 'Splosh!', 'O Borrapolvo soltava tinta de tanto medo. Com cor, ele pinta desenhos na areia.'],
    // Região 5
    escorpiao_brasa: ['Ferrãozinho', 'patrulheiro', 'treme', 'Tzzik!', 'A Névoa deixou o Ferrãozinho espetando tudo. Com cor, ele guarda o ferrão e dança.'],
    lagarto_miragem: ['Miragarto', 'timido', 'balanca', 'Fiu-fiu!', 'O Miragarto sumia de tristeza na Névoa. Com cor, ele troca de cor só para brincar.'],
    cacto_bomba: ['Cactubum', 'emboscada', 'treme', 'Tic-tac!', 'A Névoa deixou o Cactubum prestes a estourar. Com cor, ele dá flores em vez de bum.'],
    besourinho_areia: ['Arenito', 'cavador', 'balanca', 'Shhh!', 'O Arenito se enterrava na areia triste. Com cor, ele faz castelos de areia.'],
    escaravelho_rei: [null, 'patrulheiro', 'treme', 'Vrrrum!', 'A Névoa deixou o Escaravelho com a coroa pesada. Com cor, ele brilha como joia.'],
    besouro_rolador: [null, 'patrulheiro', 'balanca', 'Rolarolá!', 'A Névoa fez o Besouro rolar sem parar. Com cor, ele rola bolas para brincar.'],
    feneco: [null, null, null, 'Iip!', 'O Orelhudo escutava só barulhos tristes. Com cor, ele ouve risadas e abana o rabo.'],
    tatu_bola: [null, null, null, 'Rrrolá!', 'A Névoa fez o Rolatatu se fechar numa bola. Com cor, ele rola de alegria nas dunas.'],
    // Região 6
    salamandra: ['Brasandra', 'patrulheiro', 'treme', 'Fsss!', 'A Névoa deixou a Brasandra fria e sem chama. Com cor, ela aquece os amigos.'],
    pedrinha_brasa: ['Carvãozinho', 'emboscada', 'treme', 'Crec!', 'O Carvãozinho fingia ser só uma pedra triste. Com cor, ele brilha como brasa boa.'],
    morcego_fogo: ['Chamurcego', 'voador', 'flutua', 'Fiii!', 'A Névoa deixou o Chamurcego com medo do escuro. Com cor, ele acende o céu da noite.'],
    tartaruga_lava: ['Vaporuga', 'dorminhoco', 'balanca', 'Pshhh!', 'A Vaporuga soltava vapor de raiva na Névoa. Com cor, ela faz saunas quentinhas.'],
    dragao_fumaca: [null, 'patrulheiro', 'balanca', 'Rawr!', 'A Névoa encheu o Dragão de fumaça cinza. Com cor, ele solta argolas coloridas.'],
    pintinho_brasa: [null, null, null, 'Piu-piu!', 'A Névoa apagou a chaminha da Faisquinha. Com cor, ela pula e solta faíscas de festa.'],
    bolha_lava: [null, null, null, 'Blop!', 'A Borbulava fervia de raiva na Névoa. Com cor, ela vira uma bolha morna e risonha.'],
    // Região 7
    pinguim_patinador: ['Patinguim', 'saltitante', 'balanca', 'Uiii!', 'A Névoa fez o Patinguim cair no gelo. Com cor, ele patina e faz piruetas.'],
    golem_gelo: ['Geladão', 'patrulheiro', 'treme', 'Brrrum!', 'O Geladão ficou duro e frio por dentro. Com cor, ele dá abraços fresquinhos.'],
    morcego_neve: ['Nevorcego', 'voador', 'flutua', 'Ziii!', 'A Névoa deixou o Nevorcego tremendo. Com cor, ele faz flocos de neve dançarem.'],
    raposa_gelo: ['Friposa', 'timido', 'balanca', 'Kyap!', 'A Friposa pegava estrelas para não ficar sozinha. Com cor, ela brinca de esconde-esconde.'],
    lince_neve: [null, 'patrulheiro', 'treme', 'Grrrau!', 'A Névoa deixou o Lince sem amigos. Com cor, ele guia viajantes pela neve.'],
    friozao: [null, 'patrulheiro', 'treme', 'BRRRR!', 'A Névoa congelou o coração do Friozão. Com cor, ele derrete num sorriso.'],
    foquinha: [null, null, null, 'Arf-arf!', 'A Fofoca dormia para esquecer a tristeza. Com cor, ela bate palminhas e conta novidades.'],
    ourico_neve: [null, null, null, 'Tlim!', 'O Geloriço se escondia como monte de neve. Com cor, seus espinhos viram cristais lindos.'],
    // Região 8
    toupeira_cristal: ['Cavacristal', 'cavador', 'balanca', 'Tuc-tuc!', 'A Cavacristal cavava sem ver nada na Névoa. Com cor, ela acha cristais brilhantes.'],
    aranha_cristal: ['Cristaranha', 'emboscada', 'treme', 'Tsk-tsk!', 'A Névoa deixou as teias da Cristaranha cinzas. Com cor, elas brilham como colares.'],
    vagalume_azul: ['Piscazul', 'voador', 'flutua', 'Pling!', 'A luz azul do Piscazul quase sumiu. Com cor, ele pisca e ilumina as grutas.'],
    golenzinho: [null, 'patrulheiro', 'balanca', 'Bum-bum!', 'O Golenzinho ficou pesado de tristeza. Com cor, ele empilha pedrinhas coloridas.'],
    golem_cristal: [null, 'patrulheiro', 'treme', 'KRANG!', 'A Névoa rachou o brilho do Golem de Cristal. Com cor, ele reflete arco-íris.'],
    cogumelo_luz: [null, null, null, 'Pirilim!', 'O Luzinho se apagava de vergonha na Névoa. Com cor, ele acende o caminho das grutas.'],
    cobra_quartzo: [null, null, null, 'Sssclin!', 'A Névoa deixou os cristais da Quartzobra opacos. Com cor, eles cantam ao vento.'],
    // Região 9
    nuvem_raio: ['Trovãozinho', 'voador', 'treme', 'Bzzzam!', 'A Névoa fez o Trovãozinho dar choques bravos. Com cor, ele faz luzinhas de festa.'],
    gotinha_brava: ['Pinguinho', 'saltitante', 'quique', 'Ploc!', 'O Pinguinho chorava gotas cinzentas. Com cor, ele rega as flores do céu.'],
    granizo: ['Granizinho', 'patrulheiro', 'treme', 'Tec-tec!', 'A Névoa deixou o Granizinho gelado e duro. Com cor, ele vira raspadinha doce.'],
    nimbo_guarda: [null, 'patrulheiro', 'flutua', 'Alto lá!', 'A Névoa deixou o Nimbo Guarda sério demais. Com cor, ele guarda o castelo sorrindo.'],
    chuvisca: [null, 'patrulheiro', 'flutua', 'Snif!', 'A Rainha Chuvisca chorava porque ninguém gostava de chuva. Com cor, ela faz arco-íris.'],
    ovelha_nuvem: [null, null, null, 'Fuuu!', 'A Algodoce ficou cinza como nuvem de chuva. Com cor, ela fica rosinha e cheira a doce.'],
    pipa_vento: [null, null, null, 'Fiuuu!', 'A Névoa enroscou a linha da Ventoinha. Com cor, ela voa alto e dança com o vento.'],
    // Torre
    sombra_nevoa: [null, 'patrulheiro', 'flutua', 'Vuuuh...', 'A Sombra é a própria Névoa da tristeza. Com cor, ela vira um vento suave e calmo.'],
  };
  for (const id in B) {
    const e = EN[id]; if (!e) continue;
    const [name, behavior, idle, cry, lore] = B[id];
    if (name) e.name = name;
    if (behavior && !e.behavior) e.behavior = behavior;
    if (idle && !e.idle) e.idle = idle;
    e.cry = cry; e.lore = lore;
    if (window.Creatures && Creatures.defs[id] && name) Creatures.defs[id].name = name;
  }
  // garante campos em qualquer espécie que tenha ficado de fora
  for (const id in EN) {
    const e = EN[id];
    if (!e.behavior) e.behavior = e.boss ? 'patrulheiro' : 'patrulheiro';
    if (!e.idle) e.idle = 'balanca';
    if (!e.cry) e.cry = 'Hã?';
    if (!e.lore) e.lore = `A Névoa deixou ${e.name} triste. Com cor, volta a sorrir.`;
  }
})();
