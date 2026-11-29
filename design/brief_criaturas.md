# Brief: arte de criaturas, chefes e personagens (js/creatures.js)

Jogo: "Luzaria e as Pedras do Sol", RPG para crianças de 7 a 12 anos, pixel art estilo Nintendo DS gerada 100% por código em canvas. Leia design/GDD.md para contexto. Tom fofo e colorido; nada assustador.

## API disponível (js/gfx.js, já carregado)
- `Gfx.ramp(h, s, l)` → array de 5 cores [brilho, luz, base, sombra, contorno] com hue shifting.
- `Gfx.renderFigure(shapes, w, h, opts)` → canvas. Rasteriza formas com sombreamento por normal (luz do alto à esquerda), Bayer e contorno automático.
  - Formas: `{t:'e', x, y, rx, ry, rot?, ramp, z}` elipse/elipsoide; `{t:'r', x, y, w, h, r?, round?, ramp, z}` retângulo arredondado (cilindro); `{t:'p', pts:[[x,y],...], ramp, z}` polígono.
  - `solid: '#cor'` no lugar de ramp = cor chapada (bom para olhos, bocas, brilhos). `flat:true` em elipse achata o volume. `light: 0.2` clareia a forma. `z` maior fica na frente.
  - `opts`: `{outline: '#241a30', innerLines: true}` (use sempre os dois).
- Veja js/hero.js (função battleSprite) como exemplo real de figura montada com formas.

## O que entregar
Arquivo `js/creatures.js` que define `window.Creatures` com:
```js
Creatures.defs = {
  gosminha: { name: 'Gosminha', w: 40, h: 36, shapes: (f) => [...], map: { w: 16, h: 16, shapes: (f) => [...] } },
  ...
};
Creatures.battle(id, frame)  // canvas da batalha (cache), frame 0/1 = respiração (squash de 1 px), frame 2 = pose de ataque se fizer sentido
Creatures.map(id, frame)     // canvas do mapa (cache), frame 0/1 = andar/pular
```
- `f` é o frame (0, 1 ou 2). Respiração: altere 1 px de altura/posição de partes, nunca escala fracionária.
- Inimigos de batalha: 32 a 64 px; chefes: 72 a 96 px; Chuvisca até 96x80. Vista de frente (encarando a heroína, que fica à esquerda), levemente 3/4.
- Mapa: inimigos e animais 16x16 (podem ter até 20 px de altura); personagens humanos e bípedes 16x24. Formas simplificadas e silhueta clara; nesse tamanho, olhos de 1 a 2 px com `solid`.
- Use as paletas por região do bioma (pradaria verdes e amarelos, floresta verdes escuros e vermelhos de cogumelo, praia areia e azuis, deserto laranjas, neve azuis claros e brancos, céu lilases e dourados).
- Os inimigos são "bichinhos possuídos por névoa": eu aplico um filtro de névoa por código (dessaturação + tom lilás) enquanto lutam e removo quando são vencidos, revelando as cores. Então desenhe as cores normais e bonitas, sem cinza.

## Lista
Região 1 Vale (pradaria): gosminha (gota de geleia com olhos grandes), coelho_espinho, besouro_casco, cogumelo_soneca. Chefe: javali (Javali Resmungão, bravo mas engraçado, com tufo de pelo).
Região 2 Floresta: lobo_folha (lobinho com orelhas de folha), corujinha, planta_mordida (planta com boca de pétalas, não assustadora), sapo_bolha. Chefe: cogumelao (cogumelo gigante de chapéu vermelho com pintas) e cogumelinho (versão pequena; o "verdadeiro" ganha brilho por código).
Região 3 Costa: caranguejinho, agua_viva, gaivota_ladra, ostra_brava. Chefe: rei_pinca (caranguejo rei com coroa e duas garras grandes; frame 2 = garras erguidas/abertas).
Região 4 Deserto: escorpiao_brasa, lagarto_miragem, cacto_bomba (cacto fofo com pavio), besourinho_areia. Chefe: besouro_rolador (besouro com bola de areia grande).
Região 5 Picos: pinguim_patinador, golem_gelo (com rachaduras vermelhas), morcego_neve, raposa_gelo. Chefe: friozao (boneco de neve gigante com cachecol).
Região 6 Céu: nuvem_raio, gotinha_brava, granizo, nimbo_guarda. Chefe: chuvisca (Rainha Chuvisca, nuvem com coroa de gotas, olhos enormes e expressivos; aceite um parâmetro de humor: `Creatures.battle('chuvisca', frame, 'brava'|'triste'|'feliz')` onde feliz usa rampa branco-rosada em vez de cinza-azulada).
Mascote: pipoca (dragãozinho laranja #f08a3a, barriga creme #ffe6b0, asinhas, chifrinhos, olhos grandes). Mapa 16x16 com 2 frames de asa; batalha 32x32.
NPCs (só mapa 16x24 ou 16x16 conforme o corpo, e um retrato 32x32 opcional `portrait`): vovo (Vovó Ventania: senhora de coque branco, óculos, avental), galinha (Dona Cocó), caracol (Carteiro Caracol com boné e bolsa), sapo_gugu (sapo professor de óculos e capelo), esquilo, gaivota_capita (gaivota pirata com chapéu), tartaruga, sami (menina do deserto com lenço), camelo, ieti (Iéti Fofão, branco e fofo), pinguim, toupeira (óculos grossos), nuvenzinha (nuvem bebê), espelho (espelho oval dourado, 32x48), raposa (raposinha laranja faminta, para uma escolha de história), ferreiro_tatu (tatu ferreiro com avental, opcional).

## Qualidade
Pense como artista de Pokémon HeartGold: silhueta legível, olhos grandes e expressivos com brilho branco, volume, cores saturadas, contorno colorido escuro. Nada genérico.

## Teste obrigatório
Crie `test/creatures.html` que mostra todas as criaturas (batalha e mapa, todos os frames) sobre fundos verde e azul, e tire screenshots com:
`python3 test/shot.py file://$PWD/test/creatures.html /tmp/c.png 1600 1000`
Abra a imagem com a ferramenta Read, avalie com olhar crítico de diretor de arte e itere até ficar bonito. Corrija qualquer erro de console que o script imprimir. Não altere outros arquivos além de js/creatures.js e test/creatures.html.
Ao terminar, responda com um resumo curto (máximo 150 palavras): ids definidos, tamanhos, e qualquer limitação.
