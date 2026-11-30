# Rodada de melhorias (feedback do dono do jogo após jogar)

O jogo está completo (9 regiões + Torre, 143 telas) e no ar. O dono jogou e pediu melhorias em: som (efeitos fracos, voz da narração, volume e equilíbrio), jogabilidade (batalhas repetitivas, andar e explorar, recompensas e progressão) e gráficos (cenários do mapa, efeitos especiais, interface e menus, animações).

## Regras para todos
- Leia design/GDD.md e design/mundo_e_engajamento.md para contexto. Público: 7 a 12 anos, tablet com toque.
- Mexa SOMENTE nos arquivos liberados no seu pedido. Outras pessoas estão editando outros arquivos em paralelo.
- Não quebre nada: depois de cada mudança grande rode `python3 test/allscreens.py` (tem que terminar com "143 telas carregadas" e sem erros) e, se tocar na batalha, `python3 test/sim_boss.py cogumelao 12 bronze` (tem que vencer).
- Desempenho: o jogo roda em tablet. Nada de alocar canvas ou objetos grandes por quadro; use cache.
- Tudo gerado por código (sem arquivos de imagem ou áudio externos).
- Textos em português, curtos (máximo 12 palavras por fala).
- Seja econômico: no máximo 8 screenshots no total. Não faça commit (eu faço).
- Relatório final em até 200 palavras: o que mudou e como testar.
