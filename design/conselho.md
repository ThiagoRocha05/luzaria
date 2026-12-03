# Conselho de Design: rumo ao 10/10

O jogo "Luzaria e as Pedras do Sol" (.) está completo e no ar: 9 regiões + Torre dos Desafios, 143 telas, batalha por turnos com animações, Ataque em Dupla, combo, AUTO, exploração com correr, itens escondidos, clima, medalhas, som em camadas. O dono jogou e disse que está "bem incrível". Agora quer 10/10. Público: crianças de 7 a 12 anos, tablet com toque, pt-BR.

Contexto: design/GDD.md, design/mundo_e_engajamento.md, README.md, e o código em js/.

## Como jogar para avaliar
- test/shot.py abre o jogo no Chrome headless, executa JS (partes separadas por '|||', 'WAITms' espera) e tira screenshot. Exemplo:
  python3 test/shot.py "file://$PWD/index.html" /tmp/c.png 1536 864 "Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Game.p.flags.intro=1; Game.p.flags.pipoca=1; Engine.replace(World); World.load('vale:0,0',8,6,'down'); 'ok'|||WAIT2000" 1500
- Batalha: WorldAPI.battle([{type:'lobo_folha'}]). Menu: Engine.push(Menu.create()). Título: só abrir index.html. Espelho: Engine.replace(Creator.create()).
- Scripts Playwright próprios em test/council_*.py para sequências (teclas por KeyboardEvent: setas, KeyZ=A, KeyX=B, KeyC=menu). test/sim_boss2.py <tipo> <nivel> <material> simula chefe no AUTO.
- Máximo 6 screenshots por pessoa (use grades). Não edite nada em js/ nesta fase.

## Entrega da rodada 1 (máximo 350 palavras)
1. Nota de 0 a 10 para: Diversão e game feel; Clareza para criança de 7 anos; Beleza; Som; Ritmo e progressão; Polimento técnico.
2. As 5 melhorias de maior impacto na sua área, cada uma com: problema observado (evidência concreta), solução proposta, impacto (alto/médio), esforço (P/M/G) e arquivos afetados.
3. Uma coisa que NÃO deve ser mexida porque já está ótima.
