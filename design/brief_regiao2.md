# Brief: Região 2, Floresta Sussurrante (js/regions/r2_floresta.js)

Você é o level designer e roteirista da região 2 de "Luzaria e as Pedras do Sol" (RPG infantil 7-12 anos, estilo Zelda/Pokémon, pt-BR). Leia antes:
- design/GDD.md (visão geral) e design/brief_criaturas.md (lista de sprites disponíveis em Creatures).
- js/regions/r1_vale.js: É O MODELO. Copie o formato exatamente (registerRegion, telas 24x13, at, warps, npcs, enemies, triggers, puzzle/onSolve, onEnter, hint, deco).
- js/world.js: a seção "API de roteiro" (objeto API) lista tudo que os roteiros podem chamar: G.say, G.pipoca, G.hero, G.choice, G.give, G.battle, G.flag, G.set, G.kind, G.ability, G.walkNpc, G.removeNpc, G.setTile, G.shop, G.forge, G.heal, G.save, G.wait, G.shake, G.flash, G.sfx, G.warp. buildEntities mostra os caracteres de objetos.
- js/tiles.js: legenda de tiles e biomas ('floresta', 'masmorra_floresta', 'casa').
- js/data.js: inimigos da região 2 (lobo_folha, corujinha, planta_mordida, sapo_bolha; chefe cogumelao, nível 12) e makeEquip/rollEquip.

## Legenda de tiles (24 colunas x 13 linhas por tela)
'.' chão, ',' caminho, '"' grama alta (esconde inimigos), 'f' flores, 'T' árvore (copa grande por cima), '#' penhasco/parede, '~' água, '=' ponte, 'o' pedra, 'h' cerca baixa (pula com botas), 'g' buraco (pula com botas; bloco empurrado para dentro vira chão), 'x' espinho roxo (corta com a Espada de Folha-Prata, habilidade 'cortar'), '%' arbusto, 'H' casa (bloco retangular contíguo; a porta 'D' fica na linha logo abaixo, dentro da largura), 'D' porta, 'C' baú (conteúdo via at: {'x,y': {loot: ...}}, ou aleatório), 'S' placa (at: {text}), 'F' fonte (cura + save), 'B' pedra grande azul (precisa 'empurrar', região 3: use como segredo para voltar depois), 'b' bloco pequeno empurrável, '_' placa de pressão, 'L' alavanca, 'K' porta trancada (chave pequena; at: {big:true} para a do chefe com Chave Grande), 'R' tocha, 'I' gelo, 'u' girassol, '$' item no chão (at: {item:'cristal'|'coracao'|'chave'|...}).
Itens-chave: G.give('chave'), G.give('chave_grande'). Bordas abertas só onde existe tela vizinha; alinhe as aberturas entre telas vizinhas.

## O que construir
1. Entrada: 'floresta:0,0' (a tela 'vale:3,-1' já sai pelo norte para 'floresta:0,0'; a borda sul de floresta:0,0 precisa ter caminho aberto nas colunas 11-12). Primeira fala do Pipoca ao entrar (trigger once).
2. Galhópolis (vila nas árvores, bioma floresta, music 'vila', safe): Sapo Professor Gugu (sprite sapo_gugu) que perdeu livros; Esquilo Nozinho (esquilo) acumulador com uma troca divertida; loja; uma Fonte; uma casa interior opcional.
3. 3 a 4 telas de floresta com inimigos (níveis 6-10), um puzzle leve de tela única (ex: blocos em placas, ou tambor/alavancas), segredos com recompensa (baús raros, cristais, um Coração Inteiro), e um segredo que só abre com 'empurrar' (pedra 'B', para quando a criança voltar).
4. Escolha moral com consequência (o jogo tem medidor de bondade G.kind): por exemplo uma criatura de névoa presa em espinhos que pede ajuda; libertar dá G.kind e um aliado/benefício depois. Se o jogador fez G.flag('raposa_amiga') na região 1, a Raposinha reaparece e mostra um atalho ou dá um presente.
5. Masmorra 'Toca das Raízes' (bioma 'masmorra_floresta', music 'caverna'): 4 a 5 salas em área própria (ex: 'raizes:0,0'), com uma chave pequena, uma porta trancada, um puzzle de blocos em placas de pressão (use puzzle: (G,w)=> todas as placas w.ents com kind 'plate' pressed), um baú grande com a Chave Grande, um Ninho de Descanso (Fonte) antes do chefe, e a sala do chefe com porta 'K' big.
6. Chefe Cogumelão: G.battle([{type:'cogumelao'}], {music:'boss'}). O comportamento de divisão já existe em js/bosses.js. Ao vencer: diálogo de libertação, G.set('pedra2'), UI.gotItem da Pedra do Sol (como em winJavali na região 1), G.give(Data.makeEquip('arma','prata',{type:'espada', name:'Espada de Folha-Prata', ability:'cortar', unique:true, rarity:3, elem:'planta'})) e G.ability('cortar', 'Agora você corta espinhos!', 'Ataque os espinhos roxos com o botão A.'). Pipoca comenta que dá para voltar ao Vale e cortar os espinhos do Prado das Flores. Depois, um atalho de volta para a saída.
7. Cena com a Rainha Chuvisca (sprite chuvisca, sem batalha) aparecendo pela primeira vez, rindo e fugindo, em algum ponto do meio da região. Falas com no máximo 12 palavras. Ela diz algo como "Ninguém gosta de chuva. Então ninguém terá sol!".
8. Saída para a região 3 (Costa das Conchas) a leste ou norte: uma placa e um NPC bloqueando gentilmente com "Em breve: Costa das Conchas!" (a região 3 virá numa próxima versão).

## Regras
- Textos curtos (máximo 12 palavras por fala), tom fofo e engraçado, sem nada assustador. Use {o|a} para gênero (masculino|feminino) e {name}.
- Cada tela deve ter caminho principal claro, ramificações com recompensa visível e nada de labirinto.
- Inimigos: 2 a 4 por tela de campo, nenhum em vila. Coloque-os em chão livre (não em parede/água).
- Não altere nenhum arquivo além de js/regions/r2_floresta.js. Se precisar de algo que o motor não tem, contorne com o que existe e anote no relatório final.

## Validação obrigatória
1. `node test/validate.js js/regions/r1_vale.js js/regions/r2_floresta.js` sem erros (avisos de borda só onde forem intencionais).
2. Screenshot de cada tela nova, por exemplo:
`python3 test/shot.py "file://$PWD/index.html" /tmp/r2.png 1536 864 "Audio.unlock(); Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Game.p.flags.intro=1; Game.p.flags.pipoca=1; Game.p.level=8; Engine.replace(World); World.load('floresta:0,0',11,11,'up'); 'ok'|||WAIT2500" 1500`
Abra com Read, confira que a tela está bonita, legível e jogável (caminhos, portas alinhadas, NPCs fora de copas de árvores), e corrija. Erros de console aparecem na saída do script.
3. Teste por script que o chefe, o puzzle e os warps funcionam (pode chamar World.load em cada tela e checar World.ents).

Ao terminar, responda em no máximo 200 palavras: lista de telas, onde ficam chave, chave grande, coração, puzzle, escolha moral, e qualquer limitação do motor que você encontrou.
