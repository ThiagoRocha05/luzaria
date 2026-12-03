# Conselho: Bichos vivos (pedido do dono, rodada 3)

Diagnóstico: são uns 45 bichos, todos se movem igual no mapa (vagam e perseguem), muitos nomes são descritivos demais (Lobo-Folha, Sapo-Lama) e nenhum tem história. O Álbum mostra só a figura. Para criança de 7 a 12 anos, bicho com personalidade e nome gostoso de falar é o que vira assunto no recreio.

## Decisões de consenso

1. Nomes: cada espécie ganha um nome próprio sonoro, fácil de ler em voz alta, com trocadilho leve em português (ex.: Gosminha continua; Lobo-Folha vira Folhobo; Sapo-Bolha vira Borbulhão). Regra: até 12 letras, sem palavra difícil, sem nome de marca, sem parecer com nome de Pokémon existente. Manter o id interno (save e regiões não quebram); mudar só o campo name. Os nomes que já são bons ficam.
2. História: cada espécie tem uma ficha curta no Álbum (2 frases, até 110 caracteres): o que a Névoa da tristeza fez com ela e como ela é quando volta a ter cor. Isso amarra todos os bichos ao enredo de salvar a terra: eles não são vilões, são bichos tristes que a criança liberta.
3. Mais espécies: 2 novas por região (18 no total), cada uma com um comportamento de mapa e um truque de batalha que ainda não existem naquela região. Pelo menos uma por região é fofa e inofensiva de propósito.
4. Variante rara: 1 em 40 encontros vira versão Dourada (mesma espécie, paleta dourada com brilho, dá o triplo de moedas e uma marca dourada no Álbum). Colecionar é o motor de rejogabilidade nessa idade.
5. Dinamismo no mapa (comportamentos por espécie): saltitante (anda em pulos de 2 casas), cavador (some na terra e reaparece perto), voador (passa por cima de água e arbustos), patrulheiro (vai e volta numa linha), tímido (foge mesmo sendo forte e precisa ser encurralado), dorminhoco (parado com Zzz até a criança chegar perto), emboscada (escondido como pedra ou planta, pula ao chegar perto). Cada espécie usa um.
6. Dinamismo na batalha: animação de idle própria (respirar, balançar, piscar já existe; somar quique, flutuar ou tremer conforme o tipo), uma fala-onomatopeia ao entrar ("Glub!", "Rrrr!"), e uma cena curta de libertação mostrando o bicho colorido e feliz indo embora.

## Divisão
- B4a (pode começar já, só arquivos novos e regiões): arte das 18 espécies novas e da paleta Dourada em js/creatures3.js; nomes novos, fichas e definições das novas espécies em js/bestiary.js (carregado depois das regiões, aplica Object.assign nos ENEMIES); colocar as novas espécies nas listas enemies das telas.
- B4b (depois da Onda A, porque mexe em world.js, battle.js e menu.js): comportamentos de mapa, idle e onomatopeia de batalha, cena de libertação, Dourado no encontro, ficha e marca dourada no Álbum.
