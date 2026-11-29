import sys, asyncio
from playwright.async_api import async_playwright
# uso: shot.py <arquivo html relativo> <saida.png> [largura altura] [script js extra] [espera ms]
async def main():
    url = sys.argv[1]; out = sys.argv[2]
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 1600
    h = int(sys.argv[4]) if len(sys.argv) > 4 else 900
    js = sys.argv[5] if len(sys.argv) > 5 else ''
    wait = int(sys.argv[6]) if len(sys.argv) > 6 else 800
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        await pg.goto(url)
        await pg.wait_for_timeout(wait)
        if js:
            for part in js.split('|||'):
                if part.startswith('WAIT'):
                    await pg.wait_for_timeout(int(part[4:]))
                else:
                    r = await pg.evaluate(part)
                    if r is not None: print('JS:', r)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=out)
        for e in errs[:30]: print(e)
        await b.close()
asyncio.run(main())
