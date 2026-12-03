# Conselho: decisões finais (rodada 2, consenso)

Base: design/conselho_plano.md. Abaixo as decisões que ajustam o plano. Elas valem acima do plano em caso de conflito.

## Bichos fracos (pedido do dono)
- Encostar NUNCA liberta sem luta. Acaba a vitória automática por contato.
- Bicho 8 ou mais níveis abaixo foge da criança. Se ela encostar, a batalha acontece normalmente (curta, com AUTO 2x).
- Espadada no campo num bicho 8+ níveis abaixo: ele faz o PUF de cores ali mesmo e sai pulando, com "+XP" pequeno (XP com k mínimo 0,2). Fica claro que foi a criança que libertou.

## Pular texto
- Toque só pula/avança DEPOIS que a fala terminou de aparecer, e há 150 ms de espera antes de o próximo toque valer (para não escolher "Lutar" sem querer). Falas de tutorial e história nunca são puladas no meio.

## Números de progressão (simulados pelo conselheiro de sistemas)
- XP de inimigo = round((5 + 2·Le) · k), k = 1 + 0,1·(Le − Lj), limitado a [0,2; 1,3]. Chefe: ×4 com k mínimo 0,5.
- xpToNext(n) = 12 + 10n.
- Arma: ataque = (3 + 6·tier) · tipo · rar. Elmo: defesa 1 + 2,2t, vida 4t. Peitoral: defesa 1 + 3,5t. Braceletes: ataque 2t, defesa 0,7t. Botas: agilidade 1,5t, defesa 1,1t. Escudo: defesa 1 + 3t.
- Multiplicadores de raridade: [1; 1,08; 1,16; 1,25] para 1 a 4 estrelas.
- Alvo de nível ao chegar em cada chefe: 6, 12, 17, 22, 27, 32, 37, 43, 50 (a simulação dá 4, 11, 17, 22, 27, 33, 38, 43, 48).
- A2 só fecha os números depois de simular o nível esperado em cada chefe com as lutas mais curtas de A1 (para ninguém precisar repetir lutas).

## Botões
- "Fugir" vai para baixo do AUTO; contra chefe aparece cinza.
- "Golpes" cinza com cadeado quando não há golpe.

## Controles de toque
- NÃO usar faixas laterais. Primeiro: opacidade 0,6 com contorno e A com ícone de contexto (falar, abrir, atacar) dentro do canvas. Faixa inferior só se tiver 70 px ou mais, botões sempre nos mesmos cantos.

## Vovó
- Com a Oficina em toda Fonte, a Vovó ganha uma fala nova quando a criança passa pela vila (manter o vínculo).

## Ordem
- Onda A (A1 combate, A2 progressão/economia/save, A3 som) agora, em paralelo.
- Onda B depois: B1 (tutorial sem leitura, controles, contraste) depende do anel novo de A1; B2 (Toca do Javali no Vale, promessas, corações, Chuvisca) junto com a curva nova; B3 (enfeites de masmorra).
- Onda C só depois da reavaliação, começando por um piloto na Toca das Raízes (Floresta), com migração cuidadosa de flags.
