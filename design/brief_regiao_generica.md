# Brief para construtores de região (vale para regiões 3 em diante)

Você é level designer e roteirista sênior de "Luzaria e as Pedras do Sol". Leia, nesta ordem:
1. design/mundo_e_engajamento.md: ordem do continente, níveis, peça/habilidade/chefe de cada região, ligação oeste para leste e AS 7 REGRAS DE ENGAJAMENTO (obrigatórias).
2. design/GDD.md (visão geral) e design/brief_regiao2.md (legenda completa de tiles, API de roteiro e validação; tudo lá vale aqui, exceto a parte específica da Floresta).
3. js/regions/r1_vale.js: o MODELO de formato. Copie o estilo.
4. js/world.js (seção "API de roteiro"), js/tiles.js (biomas), js/data.js (inimigos, makeEquip), js/bosses.js (exemplos de chefe), js/creatures.js e js/creatures2.js (sprites disponíveis; o segundo pode estar sendo escrito por outro artista agora, então use os ids combinados no brief dele: design/brief_criaturas2.md).

## Regras técnicas
- Trabalhe SOMENTE no seu arquivo de região (o index.html já o carrega). Não edite nenhum outro arquivo.
- Inimigos novos ou ajustes de nível: registre no seu arquivo com `Object.assign(Data.ENEMIES, { id: { name, elem, lvl, hp, atk, def, agi, ai: [...], region: N } })` (veja o formato em data.js; ai possíveis: basic, double, shell, sleep, charge, evasive, healer, steal_star, buff, bomb, poison). Use os ids de sprite que existem (ou que o artista vai criar, conforme brief_criaturas2.md).
- Chefe: comportamento no seu arquivo com `Bosses.boss_xxx = async (sc, e) => { ... }` seguindo os exemplos de js/bosses.js (use sc.say, sc.enemyHit(e, poder), e.charging, e.shell, e.stunned, sc.hero.defending, sc.makeEnemy, sc.layout, sc.alive). Toda mecânica de chefe precisa caber nos verbos da batalha: Defender no aviso, mirar na fraqueza de elemento, escolher o alvo certo, timing. Regra de ouro de dificuldade: chefe com hp multiplicador 3.0 a 3.6 e atk 1.0 a 1.1 no Data.ENEMIES.
- Puzzles via `puzzle: (G, w) => ...` (ver r1: girassóis; placas: todas as w.ents com kind 'plate' e pressed; alavancas: kind 'lever' e on; tochas: kind 'torch' e lit) e `onSolve`. Quando o puzzle muda tiles, refaça a mudança também em onEnter se `G.flag('solved:'+id)`, como em vale:2,0.
- Equipamentos de recompensa com materiais da faixa da região (ver REGION_MATS em data.js).
- Defina `objective: P => '...'` no registerRegion (texto curto do objetivo atual, aparece no menu).
- Ligue a entrada oeste `<area>:0,0` (linhas 5 a 7 da borda oeste abertas) e a saída leste da última tela externa com `exits: { e: '<proxima_area>:0,0' }`. Enquanto a próxima região não existir, coloque uma placa/NPC "Em breve: <nome>" bloqueando gentilmente.

## Validação obrigatória
- `node test/validate.js js/regions/<seu_arquivo>.js` sem erros.
- Screenshot de TODAS as telas com test/shot.py (exemplo em brief_regiao2.md, troque World.load para suas telas e suba Game.p.level para a faixa da região). Abra com Read, corrija o que estiver feio, confuso ou travado (NPC dentro de copa de árvore, porta desalinhada, caminho bloqueado, inimigo em parede).
- Teste por script: carregar cada tela sem erro de console, vencer o chefe com Game.p.auto=true e nível alto, conferir flags e habilidade.

Relatório final em no máximo 200 palavras: telas, momento uau, escolha moral, missão secundária, segredos de habilidades futuras, e limitações do motor encontradas.
