# Luzaria: A Guerreira das Cores (GDD v1, consolidado)

## Premissa
A Rainha Chuvisca, uma nuvem de chuva magoada porque todos diziam que chuva estraga tudo, roubou as Pedras do Sol e Luzaria está perdendo as cores. A heroína (criada pela criança diante do Espelho Falante, no sótão da Vovó Ventania) parte com Pipoca, um dragãozinho laranja que espirra pipoca quando fica nervoso. Os capangas são criaturas de névoa: quando vencidas, viram bichinhos coloridos e saem saltitando (ninguém morre). Final por empatia: Chuvisca é acalmada com Conversar e Abraçar, sol + chuva = primeiro arco-íris.

## Mundo (6 regiões, telas fixas estilo Zelda)
Tela = 24x13 tiles de 16 px (384x208) + faixa de HUD de 8 px no topo. Troca de tela com deslizamento.
| # | Região | Bioma | Vila/ponto seguro | Peça (habilidade) | Chefe |
|---|---|---|---|---|---|
| 1 | Vale do Amanhecer | pradaria | Ninho do Sol (Vovó Ventania, Dona Cocó) | Botas (Pular cercas baixas e vãos de 1 tile) | Javali Resmungão (avisa a investida; Defender deixa tonto) |
| 2 | Floresta Sussurrante | floresta | Galhópolis (Sapo Prof. Gugu) | Espada de Folha-Prata (Cortar arbustos roxos) | Cogumelão (divide em 3; acertar o de chapéu brilhante) |
| 3 | Costa das Conchas | praia | Porto Caramujo (Capitã Gaivota, rimas) | Braceletes de Concha (Empurrar pedras grandes) | Rei Pinça (carapaça fechada = dano 1; abre ao erguer as garras) |
| 4 | Deserto Dourado | deserto | Oásis Tâmara (Sami e a última flor) | Escudo do Sol (refletir raio de sol em cristais) | Besouro Rolador (Defender no turno certo devolve a bola) |
| 5 | Picos Gelados | neve + caverna de cristal | Iglulândia (Iéti Fofão) | Peitoral de Cristal + Fogo do Pipoca (derrete gelo, acende tochas) | Friozão (se reconstrói a cada 3 turnos; fogo impede) |
| 6 | Castelo das Nuvens | céu | Jardim da Nuvenzinha | Elmo da Aurora (entregue por Chuvisca redimida) | Rainha Chuvisca (3 fases; fase 3: Conversar/Abraçar) |
Backtracking: cada habilidade abre um segredo visível antes em regiões anteriores (baú, Cristal, Coração).

## Batalha
- 4 botões grandes 2x2: Lutar (golpe básico), Golpes (até 4 golpes que custam estrelas), Mochila, Defender. Fugir pequeno no canto (não funciona em chefe).
- Estrelas 0 a 5 no lugar de MP: +1 por turno, +1 extra ao Defender.
- Golpes: Corte Rápido (básico), Chama (1★, fogo), Onda (1★, água), Cipó (1★, planta), Giro Duplo (2★), Cura Suave (2★, 35% vida), Grito de Coragem (2★, força +30% 3 turnos), Raio de Sol (3★, sol). Liberados por nível/eventos.
- Elementos: Fogo > Planta > Água > Fogo; Sol forte contra Névoa (capangas e Chuvisca). Botão do golpe eficaz pulsa com seta verde; ineficaz mostra seta cinza. x1,5 / x0,67.
- Dano = max(1, round((Força × Poder / 10 − Defesa/2) × elemento × timing × 0,9..1,1)).
- Timing opcional: anel que encolhe ao atacar (toque/A no fechamento = x1,5 e +1★); bloqueio ao ser atacado (toque no impacto = −50%, perfeito = 0). Janela 400/250/150 ms por dificuldade.
- Pipoca age sozinho a cada 3 turnos (pipoca curativa ou espirro que distrai).
- Sem game over: "Ufa!" e volta à última Fonte com vida cheia, mantendo XP e itens. Após 2 derrotas no mesmo chefe, Pipoca oferece "Abraço de Coragem" (+25% força/defesa).

## Progressão
- Nível 1 a 30. XP para o próximo: 10 + 8n. Inimigo dá 5 + 2 × nível; chefe 10×.
- Atributos nível 1 / ganho: Vida 30/+6, Força 8/+2, Defesa 4/+1,5, Agilidade 5/+1.
- Armadura: 6 slots visíveis (elmo, peitoral, braceletes, botas, escudo, espada). Cada peça tem 3 materiais por troca de paleta: Bronze → Prata → Ouro, melhorados com Cristais na oficina da Vovó. Todas em Ouro = aura brilhante.
- Coletáveis: Cristais (moeda de melhoria), Corações (+5 vida máx.), Estrelinhas de Cor (cores novas de roupa), Álbum de figurinhas dos bichos.

## Exploração
- Encontros visíveis; inimigos andam na tela e perseguem levemente. Golpe de espada no campo antes do contato = primeiro turno. Inimigos 5+ níveis abaixo fogem.
- Puzzles de até 3 passos, uma tela: blocos em placas, alavancas, chaves, girassóis em ordem, espelhos, tochas, gelo deslizante.
- Fontes Brilhantes curam e salvam; save automático na troca de tela; 3 slots.
- Pipoca dá dica após 45 s parada; estrela no mapa aponta o objetivo.

## Acessibilidade
Frases de até 12 palavras, narração por voz pt-BR (speechSynthesis) ligada por padrão, ícones em tudo, dificuldade Fácil/Normal/Desafio trocável a qualquer hora.

## Arte
384x216, tile 16, heroína 16x24 no mapa (paper doll por camadas e rampas), 48x56 de costas na batalha, inimigos por primitivas com sombreamento por normal + Bayer e contorno automático, Chuvisca 80x64 com rampa que muda do cinza ao rosado na redenção. Redemoinho de entrada em batalha. Partículas ambientes por região.
