# Brief 2: criaturas das novas regiões (arquivo js/creatures2.js)

Você já conhece o padrão: siga EXATAMENTE o formato de js/creatures.js (leia o arquivo e design/brief_criaturas.md). Agora o mundo tem 9 regiões (design/mundo_e_engajamento.md). Crie um NOVO arquivo `js/creatures2.js` que ADICIONA definições ao objeto existente: `Object.assign(Creatures.defs, { ... })`, usando as mesmas funções de cache (Creatures.battle/map/portrait devem funcionar para os novos ids sem mudança; se a implementação atual exigir algo, exponha um helper em creatures2.js sem editar creatures.js; se for impossível, edite creatures.js minimamente e diga no relatório).

## Lista
Região 3 Pântano das Lanternas (bioma verde-musgo escuro, vagalumes): vagalume_bravo, sapo_lama, cobrinha_cipo (cobra fofa de cipó), lanterninha (espírito-lanterna fofo, nada de fantasma assustador). Chefe: jacare_bocejo (jacaré enorme e sonolento, 88x72; frame 2 = boca aberta bocejando).
Região 6 Vulcão Brasa (vermelhos, laranjas, lava): salamandra, pedrinha_brasa (rochinha com brasas), morcego_fogo, tartaruga_lava. Chefe: dragao_fumaca (Dragão Fumacinha, primo grande do Pipoca, vermelho-vinho, fofo apesar do tamanho, 90x80; frame 2 = soltando fumaça).
Região 8 Grutas de Cristal (azuis, lilases, rosa brilhante): toupeira_cristal, aranha_cristal (aranhinha de cristal fofa, olhos grandes), vagalume_azul, golenzinho (mini golem de cristal). Chefe: golem_cristal (Golem de Cristal, 92x92, aceitar parâmetro de cor `Creatures.battle('golem_cristal', frame, 'fogo'|'agua'|'planta')` mudando a rampa dos cristais).
Subchefes (60-72 px): lobo_alfa (floresta), tubarao_bolha (costa, tubarão fofo dentro de uma bolha), escaravelho_rei (deserto), lince_neve (picos).
NPCs (mapa 16x24 ou 16x16 + portrait): sabia (sábia do pântano, uma tartaruga anciã com lanterna), ferreira_lava (tatu ferreira com avental, vulcão), toupeira_mae, pescador (gato pescador com chapéu de palha), menino_lanterna (criança do pântano; pode ser humano estilizado), princesa_nuvem (para o céu), cientista_coruja (coruja de jaleco).

## Teste
Atualize test/creatures.html (ou crie test/creatures2.html) para mostrar os novos ids, tire screenshots com test/shot.py, avalie com olhar de diretor de arte e itere até ficar no nível das primeiras criaturas. O index.html já carrega js/creatures2.js (hoje um arquivo vazio que você vai substituir). Não altere outros arquivos.
Relatório final em no máximo 120 palavras.
