import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1152, 'height': 648})
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await pg.goto('file://' + __import__('os').path.abspath('index.html')); await pg.wait_for_timeout(800)
        ids = await pg.evaluate("Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Game.p.flags.intro=1; Game.p.flags.pipoca=1; Engine.replace(World); Object.keys(SCREENS)")
        bad = {}
        for sid in ids:
            n = len(errs)
            r = await pg.evaluate(f"""(()=>{{ try {{ const s=SCREENS['{sid}']; World.busy=false; World.load('{sid}', 11, 6, 'down'); for(let i=0;i<5;i++){{World.update(); World.render(Engine.ctx);}} return 'ok'; }} catch(e) {{ return 'ERR '+e.message; }} }})()""")
            await pg.wait_for_timeout(60)
            # fecha diálogos abertos por onEnter
            await pg.evaluate("while(Engine.scenes.length>1) Engine.pop(); World.busy=false;")
            if r != 'ok' or len(errs) > n: bad[sid] = [r] + errs[n:]
        print(len(ids), 'telas carregadas')
        for k, v in bad.items(): print(k, v[:3])
        await b.close()
asyncio.run(main())
