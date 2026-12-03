# Conselho, rodada 2: plano consolidado para votação

Notas médias da rodada 1 (4 conselheiros): Diversão 7,8 | Clareza 6,8 | Beleza 7,9 | Som 7,0 | Ritmo e progressão 6,0 | Polimento 7,5.
Os dois pontos mais fracos: RITMO/PROGRESSÃO e CLAREZA para criança de 7 anos.

## Onda A (executar já, em paralelo, arquivos separados)
A1 Combate (battle.js, bosses.js)
- Batalha mais rápida: AUTO 2x, toque avança/pula texto, mensagens curtas (faixa com o nome do golpe), segundo golpe sem texto novo, no máximo 2 ataques inimigos entre turnos da criança.
- Timing justo: anel sincronizado com o impacto da arma; toques antes da janela são ignorados (não queimam a chance); aviso de bloqueio de 0,7 s com "!" e som subindo; feedback "Cedo!"/"Quase!"/"Perfeito!" grande; texto do anel acima do inimigo.
- Juice: "Perfeito!", "Combo!", "Super eficaz!" 2-3x maiores com efeito elástico; eficácia anunciada antes do PUF.
- "Fugir" sai de cima da caixa de texto (para baixo do AUTO); "Golpes" cinza com cadeado quando não há golpe.
- AUTO usa fogo contra o Friozão (fraqueza declarada no inimigo, ex.: e.weak = 'fogo').
A2 Progressão, economia e save (data.js, engine.js parte Save, main.js carregamento, menu.js loja/oficina/equipar)
- Save robusto: religar equip ao inventário por uid ao carregar; salvar em pagehide/visibilitychange e após chefe; cópia reserva; navigator.storage.persist(); erro de gravação avisado.
- Curva: XP cai com a diferença de nível (inimigo muito abaixo dá pouco), xpToNext 12+10n, vitória automática sem luta só com 8+ níveis de vantagem.
- Equipamento pesa mais: degrau maior entre materiais; raridade pesa menos que material; prêmios roteirizados Épicos viram Raros (exceto segredos e missões); peça de habilidade sempre material da região +1.
- Moedas com destino: vender equipamentos repetidos; Oficina disponível em toda Fonte até Aurora; medalhas dão prêmio (cristais, moedas, cor de roupa especial).
A3 Som (audio.js, music.js)
- Música de batalha com parte B (loop mais longo), variação de tema para chefes por fase de vida, som próprio por tipo de arma e para dano recebido, batida de coração abaixo de 25% de vida, correção do amontoado de notas após o app voltar do segundo plano, som da espadada no campo.

## Onda B (depois da A)
B1 Clareza e toque (ui.js, world.js, engine.js resize)
- Tutorial sem leitura: mãozinha animada no direcional até andar 3 passos; A piscando perto da Vovó; na 1ª batalha dedo apontando Lutar e o anel; dica visual de correr.
- Controles de toque mais visíveis (opacidade 0,6 com contorno), A com ícone de contexto (falar, abrir, atacar), usar as faixas laterais do tablet para os controles quando houver espaço.
- Contraste mínimo 4,5:1 nos textos secundários; vida com número; aviso de medalha fora do HUD.
B2 Conteúdo (regiões)
- Vale ganha minimasmorra "Toca do Javali" (4 salas, chave, flores, fonte, chefe com aviso antes).
- Promessas cumpridas: revisar dicas de NPC (cristal da Raposinha etc.), 1 Coração Inteiro escondido à mão por região.
- Chuvisca: aparição curta depois do Javali e um momento frágil no Pântano e na Costa.
B3 Masmorras bonitas (tiles.js)
- Kit de enfeites por bioma desenhado automaticamente no chão das masmorras (raízes, rachaduras, poças, colunas, estandartes), chão em 2-3 tons, sombra na base das paredes, contorno claro nos inimigos em fundo escuro.

## Onda C (proposta grande, decidir depois da reavaliação)
- Habilidade da região entregue depois do subchefe e usada nas salas finais e no chefe (ciclo Zelda) nas regiões 2 a 8.
- Mecanismo que muda o estado de cada masmorra (maré, lava, luz) e 2 cavernas opcionais por região para chegar às 15 horas.

## Fica como está (unanimidade)
Tela de batalha 2x2 com ícones; o PUF da libertação; o final com Coração de Herói; a escala base herói x inimigo.
