# Luzaria e as Pedras do Sol

RPG de aventura para crianças de 7 a 12 anos, feito para tablet. A Rainha Chuvisca roubou as Pedras do Sol e Luzaria está perdendo as cores. A criança cria seu herói ou heroína no Espelho Falante, parte com o dragãozinho Pipoca, explora o continente, liberta os bichinhos tomados pela névoa em batalhas por turno e ganha armaduras e armas cada vez mais fortes.

Toda a arte, a música e os efeitos são gerados por código, sem arquivos de imagem ou áudio.

## Como jogar

Abra o jogo no navegador do tablet e, de preferência, adicione à tela inicial:

- **iPad (Safari):** botão Compartilhar, depois "Adicionar à Tela de Início".
- **Android (Chrome):** menu de três pontos, depois "Adicionar à tela inicial".

Assim ele abre em tela cheia, como um aplicativo, e o progresso fica protegido.

**Controles no tablet:** toque e arraste no lado esquerdo da tela para andar. O botão vermelho **A** fala, abre baús e ataca com a espada. O botão de menu fica no canto superior direito. Nas batalhas, é só tocar nos botões grandes.

**No computador:** setas ou WASD para andar, Z ou Espaço para A, X para voltar, C para o menu.

## Salvamento

Cada criança tem sua aventura em um dos 4 espaços da tela inicial. O jogo salva sozinho a cada troca de tela e nas fontes brilhantes. O save fica no próprio aparelho e navegador. Para levar uma aventura para outro aparelho, use Menu, Opções, "Copiar código" e cole o código na tela inicial do outro aparelho ("Colar código").

## O que tem nesta versão

- Criação de personagem: menino ou menina, 7 penteados, cores de cabelo, pele, olhos e roupa.
- Nove regiões em sequência: Vale do Amanhecer, Floresta Sussurrante, Pântano das Lanternas, Costa das Conchas, Deserto Dourado, Vulcão Brasa, Picos Gelados, Grutas de Cristal e Castelo das Nuvens, cada uma com vila, missão secundária, masmorra, subchefe, chefe e segredos que só abrem com habilidades conquistadas depois.
- Final por empatia contra a Rainha Chuvisca, com os amigos que a criança ajudou aparecendo para apoiar, festa e créditos.
- Pós-jogo: a Torre dos Desafios, com 20 andares, revanche dos chefes e equipamentos lendários.
- Mapa do continente no menu e mundo que recupera as cores a cada Pedra do Sol.
- Batalhas por turno com elementos (fogo, água, planta, sol), estrelas para golpes especiais, toque no tempo certo para golpe perfeito e bloqueio, e botão AUTO que escolhe a melhor jogada.
- Equipamentos visíveis no personagem (arma, elmo, peitoral, braceletes, botas, escudo), cinco tipos de arma, materiais de couro a cristal e raridades de 1 a 4 estrelas.
- Escolhas durante a história que mudam o caminho e o final.
- Narração por voz em português, três níveis de dificuldade, sem game over punitivo.

## Desenvolvimento

Página única em HTML e JavaScript puro, sem etapa de build. Para rodar localmente, sirva a pasta com qualquer servidor estático (por exemplo `python3 -m http.server`) e abra `index.html`.

Estrutura principal em `js/`: `engine.js` (loop, entrada, save), `gfx.js` e `hero.js` (pixel art por código), `creatures.js` (bichos e personagens), `tiles.js` (cenários), `world.js` (exploração e roteiros), `battle.js` e `bosses.js` (batalhas), `menu.js`, `ui.js`, `music.js` e `regions/` (mapas e história de cada região).
