# Mundo de 9 regiões e regras de engajamento (vale para TODA região)

Meta: ~15 horas de jogo para uma criança de 7 anos (cerca de 1h30 por região + extras). Público 7 a 12 anos, tablet.

## Ordem do continente (cada região liga OESTE -> LESTE)
| # | Região (id da área) | Bioma | Níveis | Peça narrativa (habilidade) | Chefe | Pedra |
|---|---|---|---|---|---|---|
| 1 | Vale do Amanhecer (vale) | vale | 1-6 | Botas (pular) | Javali Resmungão | pedra1 |
| 2 | Floresta Sussurrante (floresta) | floresta | 6-12 | Espada de Folha-Prata (cortar) | Cogumelão | pedra2 |
| 3 | Pântano das Lanternas (pantano) | pantano | 12-17 | Elmo-Lanterna (luz: enxerga longe em telas escuras, scr.dark) | Jacaré Bocejo | pedra3 |
| 4 | Costa das Conchas (costa) | costa | 17-22 | Braceletes de Concha (empurrar pedras 'B') | Rei Pinça | pedra4 |
| 5 | Deserto Dourado (deserto) | deserto | 22-27 | Escudo do Sol (refletir: girar espelhos 'M' com o botão A; o raio sai de 'Z' e acende cristais '*') | Besouro Rolador | pedra5 |
| 6 | Vulcão Brasa (vulcao) | vulcao | 27-32 | Peitoral de Magma + Fogo do Pipoca (fogo: acende tochas 'R', derrete gelo 'I') | Dragão Fumacinha (primo do Pipoca, ensina o fogo) | pedra6 |
| 7 | Picos Gelados (picos) | picos | 32-37 | Botas de Gelo (patinar: anda no gelo 'i' sem escorregar e atravessa gelo fino 'w') | Friozão | pedra7 |
| 8 | Grutas de Cristal (grutas) | grutas | 37-43 | Braceletes de Cristal (quebrar: parede rachada 'k' com o botão A) | Golem de Cristal | pedra8 |
| 9 | Castelo das Nuvens (ceu) | ceu | 43-50 | Elmo da Aurora (entregue por Chuvisca redimida) | Rainha Chuvisca (3 fases, final por empatia) | final |

Ligação entre regiões: a última tela de uma região tem `exits: { e: '<proxima>:0,0' }` (ou o lado combinado no brief), com abertura nas linhas 5 a 7 da borda leste; a tela de entrada da próxima abre as linhas 5 a 7 da borda oeste. Use exatamente o id de entrada `<area>:0,0`.

## As 7 regras de engajamento
1. **Ritmo de recompensa.** A cada 3 a 5 minutos de jogo acontece algo: baú, item no chão, bichinho novo, piada do Pipoca, NPC engraçado. A cada 10 a 15 minutos algo grande: peça de armadura visível, habilidade, subchefe ou chefe.
2. **O mundo recupera as cores.** O motor já desbota a tela conforme faltam Pedras do Sol. Cada chefe devolve uma pedra (G.set('pedraN')) e um NPC comenta que as cores voltaram.
3. **Momento uau por região.** Uma cena única e memorável, com G.shake, G.flash, partículas, NPC andando (G.walkNpc), mudança de tiles (G.setTile) ou batalha especial. Ex.: ponte que desaba, maré que sobe e revela o caminho, perseguição, chuva de estrelas, vulcão que acorda.
4. **Curiosidade plantada.** Toda região mostra pelo menos 2 baús ou passagens visíveis mas inalcançáveis que precisam de habilidade futura (cerca 'h', espinho 'x', pedra 'B', tocha 'R', gelo 'I', buraco 'g') e 1 que precisa de habilidade já conhecida (recompensa imediata para quem presta atenção).
5. **Gancho no final.** Depois do chefe, uma cena curta de 2 a 4 falas com a Chuvisca (sprite chuvisca) ou uma pista misteriosa da próxima região.
6. **Personagem marcante.** Pelo menos 1 NPC com personalidade forte (bordão, mania, humor) e uma missão secundária curta com recompensa boa (equipamento raro 3 estrelas, Coração Inteiro ou cristais).
7. **Escolha com consequência.** Pelo menos 1 escolha moral por região (G.choice), gentileza soma G.kind(1 ou 2) e muda algo depois (aliado, presente, fala diferente). Nenhuma escolha pune ou trava o jogo.

## Estrutura de cada região (~1h30)
- Tela de entrada com fala do Pipoca (trigger once).
- Vila (safe, music 'vila' ou própria): fonte, loja (G.shop com itens da faixa), 2 a 4 NPCs, missão secundária.
- 5 a 7 telas de exploração, 2 a 4 inimigos por tela, 1 puzzle de tela única, 1 Coração Inteiro escondido ('$' com item 'coracao'), 3 ou mais cristais.
- Masmorra de 6 a 8 salas (área própria, bioma masmorra_*/caverna/grutas, music 'caverna'): chave pequena, porta 'K', 2 puzzles (blocos em placas, alavancas, tochas, girassóis, gelo), baú grande com Chave Grande, subchefe no meio (batalha com 2 ou 3 inimigos fortes ou um inimigo nível +3), Fonte antes do chefe, porta 'K' big, chefe, atalho de volta.
- Recompensas do chefe: diálogo de libertação, Pedra do Sol (UI.gotItem + G.set('pedraN')), peça narrativa via G.give(Data.makeEquip(slot, material, {name, ability, unique:true, rarity:3})) e G.ability(...).

## Tom
Fofo, engraçado, corajoso. Frases de no máximo 12 palavras. Nada assustador: inimigos são bichinhos possuídos por névoa que ficam livres ao perder. Use {o|a} para gênero e {name}.

## Tiles e objetos extras (motor)
- 'M' espelho (at: {orient: '/' ou '\\'}), gira com A se tiver 'refletir'. 'Z' emissor de raio de sol (at: {dir: 'right'|'left'|'up'|'down'}). '*' cristal; acende quando o raio chega (puzzle: todos os w.ents kind 'crystal' com lit).
- 'k' parede rachada: quebra com A se tiver 'quebrar'.
- 'w' gelo fino sobre água: só atravessa com 'patinar'. 'i' gelo escorregadio: com 'patinar' não escorrega.
- scr.dark = true: tela escura; com 'luz' o raio de visão dobra.
