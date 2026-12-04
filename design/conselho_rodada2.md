# Conselho de Design: reavaliação da rodada 2

Método: allscreens (148 telas carregadas, 0 erros), sim_curve 1 e 1,25, council_feel nos modos auto e mash, sim_boss2 em 6 chefes (javali, cogumelão, rei_pinca, friozão, golem_cristal, chuvisca) e screenshots de 9 regiões, batalha, menu, Álbum e Medalhas. Som não pôde ser ouvido no ambiente sem áudio: a nota de som vem de leitura de código e de eventos, e fica com teto de 8.

## Evidências principais
- Curva de nível ao chegar em cada chefe (alvo 6, 12, 17, 22, 27, 32, 37, 43, 50): x1.0 dá 6, 13, 19, 24, 30, 35, 40, 45, 50 (desvio 0 a 3); x1.25 dá 7, 14, 20, 25, 31, 36, 41, 46, 50 (desvio até 4). Melhorou muito, mas o jogador cuidadoso passa de 3 a 4 níveis acima do alvo no meio do jogo. O jogo todo simula 280 lutas em x1.0 e 347 em x1.25.
- Chefes no AUTO, equipamento do material da região: todos vencem, em 6 a 12 turnos. Vida mínima: javali 51 de 64, cogumelão 47 de 104, rei_pinca 76 de 174, friozão 161 de 262, golem 128 de 302, Chuvisca 348 de 348 (nunca tocada). Há tensão no meio, nenhuma no final.
- Batalha de 2 Folhobos nível 8: AUTO termina em 9,4 s; jogando com toques, 26,5 s. Em mash (toque em ritmo fixo sem olhar), 17 acertos e todos "good", nenhum erro e nenhum "perfect": apertar sem pensar nunca falha. 56% do tempo da batalha o jogador está no controle (menu, anel, bloqueio).
- Telas: biomas distintos e legíveis (floresta, costa, deserto, picos, vulcão, grutas, céu, Javali, Vale). Grutas escuras com círculo de luz e fala do Pipoca funcionam bem.
- Defeito visível: os avisos de "Medalha nova!" e "Prêmio: +2 cristais, +30 moedas" ficam empilhados e cobrem o HUD e o nome do inimigo, inclusive dentro da batalha (screenshots do Vale e da batalha contra Cogumelão). Com várias medalhas juntas o topo some.
- Álbum: ficha com nome, tipo, "Onde vive" e 2 frases de história, ótimo. Mas a ficha do chefe (Sombra de Névoa) mostra "Existe um Dourado raro...", promessa que chefe não cumpre.
- Medalhas: 16 slots, 7 conquistadas na simulação, com descrição e nível (Bronze). Funciona.

## Notas (0 a 10), por conselheiro
Ordem: Diversão e game feel | Clareza para 7 anos | Beleza | Som | Ritmo e progressão | Polimento.

| Conselheiro | Diversão | Clareza | Beleza | Som | Ritmo | Polimento |
|---|---|---|---|---|---|---|
| Gameplay | 8,3 | 7,5 | 8,0 | 7,5 | 7,5 | 8,0 |
| Sistemas e progressão | 8,0 | 7,0 | 7,8 | 7,0 | 7,8 | 8,0 |
| Arte | 8,0 | 7,2 | 8,5 | 7,5 | 7,0 | 7,8 |
| Som | 8,0 | 7,0 | 8,0 | 7,8 | 7,2 | 7,8 |
| UX infantil | 8,0 | 7,3 | 8,2 | 7,3 | 7,5 | 7,5 |
| Média | 8,1 | 7,2 | 8,1 | 7,4 | 7,4 | 7,8 |

Variação sobre a rodada 1: Diversão +0,3, Clareza +0,4, Beleza +0,2, Som +0,4, Ritmo +1,4, Polimento +0,3.

Justificativas de uma linha:
- Gameplay: AUTO 2x fecha lutas em 9 s e o timing é justo, mas mash nunca erra (17 de 17 "good"), então a habilidade não pesa.
- Sistemas: desvio da curva está em 0 a 3 níveis e todos os chefes caem, mas a Chuvisca termina sem tirar vida do jogador.
- Arte: biomas e grutas com luz estão fortes; faltam enfeites repetidos de masmorra que quebrem o chão liso (Vulcão e Céu).
- Som: camadas e variações existem no código, porém sem prova auditiva; nota limitada pela falta de teste com áudio real.
- UX infantil: círculos, ícones e Pipoca guiam, mas os avisos empilhados no topo escondem o HUD e a criança de 7 anos ainda lê muito.

## Os 8 itens que mais valem para chegar a 10/10
Ordenados por impacto sobre custo. Código seguro não altera o formato do save.

Código seguro:
1. Fila única de avisos: medalha e prêmio entram um por vez, abaixo do HUD e nunca durante o menu de batalha (adia para depois da vitória). Impacto alto, esforço P (ui.js, battle.js).
2. Dar peso à habilidade no timing: toque fora da janela vira "Cedo!" com leve perda de dano e perfeito dá bônus claro; hoje mash nunca perde. Impacto alto, esforço P (battle.js).
3. Chuvisca e o fim do jogo com risco real: vida e ataque do chefe final sobem para o jogador ao menos perder 50% da vida no AUTO; hoje sai com 100%. Impacto alto, esforço P (bosses.js, data.js).
4. Achatar o desvio da curva no meio do jogo: reduzir XP das regiões 4 a 7 em cerca de 10% para o jogador de x1.25 ficar em até 2 níveis do alvo. Impacto médio, esforço P (data.js).
5. Esconder "Existe um Dourado raro" nos chefes e na Sombra e mostrar uma dica de como achar o Dourado nos demais. Impacto médio, esforço P (menu.js).
6. Enfeites de chão nas masmorras de Vulcão e Céu e contorno claro nos inimigos em fundo escuro (continuação do B3). Impacto médio, esforço M (tiles.js).
7. Tutorial sem leitura (não verificado nesta rodada, conferir o que já existe em tutorial.js): mãozinha no direcional, A piscando perto da Vovó e dedo no Lutar na primeira batalha, com fala curta e ícone. Impacto alto, esforço M (tutorial.js, ui.js).
8. Teste de áudio de verdade: rodar com saída de som, balancear volumes entre música, golpe e dano, e checar o coração batendo abaixo de 25% de vida. Impacto médio, esforço P (audio.js, music.js).

Mexe no formato do save (decidir depois, com migração de flags e cópia reserva):
- Onda C, piloto na Toca das Raízes: habilidade entregue após o subchefe e usada na sala final (ciclo Zelda), com flags novas por masmorra.
- Mecanismo que muda o estado de cada masmorra (maré, lava, luz) e 2 cavernas opcionais por região para chegar às 15 horas.
- Colecionismo extra: contador de Dourados por espécie e prêmio de Álbum completo guardados no save.

Ficam como estão: a tela de batalha 2x2 com ícones, o PUF da libertação, o final com Coração de Herói e a escala herói e inimigo.
