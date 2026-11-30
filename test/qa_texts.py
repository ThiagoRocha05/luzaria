import re, sys
# falas longas (>12 palavras), sequências >3 do mesmo falante, termos assustadores
SCARY = re.compile(r'\b(morr|mata|sangue|monstro|medo|escuro|assust|terr[ií]vel|caveira|fantasma|matar|morte)', re.I)
for f in sys.argv[1:]:
    src = open(f, encoding='utf-8').read()
    lines = src.split('\n')
    run = []; prev = None
    for i, l in enumerate(lines, 1):
        for m in re.finditer(r"(G\.say\(([^,]+),\s*|G\.pipoca\(|S\(|sc\.say\()(['`])((?:\\.|(?!\3).)*)\3", l):
            who = 'pipoca' if 'pipoca' in m.group(1) else (m.group(2) or 'S').strip()
            t = re.sub(r'\{([^}|]*)\|[^}]*\}', r'\1', m.group(4)); t = re.sub(r'\$\{[^}]*\}', 'X', t)
            n = len(t.split())
            if n > 12: print(f'{f}:{i} LONGA({n}) {who}: {t}')
            if SCARY.search(t): print(f'{f}:{i} TERMO: {t}')
