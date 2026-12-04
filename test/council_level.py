import asyncio, time, json, sys
from playwright.async_api import async_playwright
from PIL import Image
# Conselho: level/narrative designer joga o começo do jogo e mede ritmo.
URL = 'file://index.html'
OUT = '/tmp/lv'
frames = []
log = []

async def top(pg):
    return await pg.evaluate("(()=>{const s=Engine.scenes[Engine.scenes.length-1]; return s===World?'world':(s&&s.enemies?'battle':(s&&s.overlay?'overlay':'other'))})()")

async def snap(pg, name):
    p = f'{OUT}_{len(frames)}_{name}.png'
    await pg.screenshot(path=p); frames.append((name, p))

async def mash(pg, maxn=400, shot_at=None):
    # aperta A até voltar ao mundo livre; conta caixas de diálogo
    n = 0; t0 = time.time(); shots = set()
    while n < maxn:
        st = await pg.evaluate("[Engine.scenes.length, World.busy, (Engine.scenes[Engine.scenes.length-1]===World)]")
        if st[2] and not st[1]:
            await pg.wait_for_timeout(400)
            st = await pg.evaluate("[Engine.scenes.length, World.busy, (Engine.scenes[Engine.scenes.length-1]===World)]")
            if st[2] and not st[1]: break
        if shot_at and n in shot_at and n not in shots:
            shots.add(n); await snap(pg, shot_at[n])
        await pg.keyboard.press('KeyZ'); n += 1
        if n % 40 == 0: print('  mash', n, st, flush=True)
        await pg.wait_for_timeout(260)
    return n, round(time.time() - t0, 1)

async def hold(pg, key, ms):
    await pg.keyboard.down(key); await pg.wait_for_timeout(ms); await pg.keyboard.up(key)

async def pos(pg):
    return await pg.evaluate("[Game.p.screen, World.player.x, World.player.y]")

async def walk_until(pg, key, cond_js, maxms=8000, label=''):
    # anda segurando a tecla; se cair em batalha ou diálogo, resolve e continua
    t = 0; battles = 0
    await pg.keyboard.down(key)
    while t < maxms:
        await pg.wait_for_timeout(150); t += 150
        tp = await top(pg)
        if tp != 'world':
            await pg.keyboard.up(key)
            if tp == 'battle':
                battles += 1
                if battles == 1 and not any(n == 'batalha' for n, _ in frames):
                    await pg.wait_for_timeout(1800); await snap(pg, 'batalha')
                n, s = await mash(pg, 300)
                log.append(f'batalha em {label}: {n} toques A, {s}s'); print(log[-1], flush=True)
            else:
                n, s = await mash(pg, 60)
                log.append(f'diálogo em {label}: {n} toques'); print(log[-1], flush=True)
            await pg.keyboard.down(key)
        if await pg.evaluate(cond_js): break
    await pg.keyboard.up(key)
    return battles

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1152, 'height': 648})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await snap(pg, 'titulo')
        T0 = time.time()
        await pg.evaluate("Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Engine.replace(World); World.load('casa_vovo:0,0',11,9,'up'); 'ok'")
        await pg.wait_for_timeout(1200)
        n, s = await mash(pg, 80, shot_at={6: 'intro_pipoca'})
        log.append(f'intro: {n} toques A, {s}s'); print(log[-1], flush=True)
        # sai da casa
        await walk_until(pg, 'ArrowDown', "Game.p.screen!=='casa_vovo:0,0'", 4000, 'casa')
        await pg.wait_for_timeout(900)
        log.append('pos vila: ' + json.dumps(await pos(pg))); print(log[-1], flush=True)
        await hold(pg, 'ArrowDown', 70)
        await pg.evaluate("Game.p.auto=true")
        log.append('pos2: ' + json.dumps(await pos(pg))); print(log[-1], flush=True)
        await snap(pg, 'vila')
        b1 = await walk_until(pg, 'ArrowRight', "Game.p.screen!=='vale:0,0'", 9000, 'vila')
        log.append('apos vila: ' + json.dumps(await pos(pg))); print(log[-1], flush=True)
        await pg.wait_for_timeout(800)
        await snap(pg, 'campos')
        b2 = await walk_until(pg, 'ArrowRight', "Game.p.screen==='vale:2,0'", 60000, 'campos')
        log.append('apos campos: ' + json.dumps(await pos(pg)) + f' batalhas={b2}'); print(log[-1], flush=True)
        await pg.wait_for_timeout(800)
        await snap(pg, 'colina')
        st = await pg.evaluate("({lvl:Game.p.level, xp:Game.p.xp, hp:Game.p.hp, coins:Game.p.coins, t:Math.round(Game.p.playTime||0)})")
        log.append('estado: ' + json.dumps(st) + f' tempo real {round(time.time()-T0)}s'); print(log[-1], flush=True)
        # vai direto ao chefe para ver tamanho da luta
        await pg.evaluate("Game.p.flags['solved:vale:2,0']=1; World.load('vale:3,0',2,6,'right'); 'ok'")
        await pg.wait_for_timeout(800)
        b3 = await walk_until(pg, 'ArrowRight', "Game.p.flags.pedra1 || Game.p.screen!=='vale:3,0'", 90000, 'toca')
        log.append('apos chefe: ' + json.dumps(await pos(pg)) + json.dumps(await pg.evaluate("({lvl:Game.p.level, pedra:!!Game.p.flags.pedra1})"))); print(log[-1], flush=True)
        await snap(pg, 'pos_chefe')
        print('\n'.join(log)); print('ERROS', errs[:5])
        await b.close()
    # grade
    ims = [Image.open(f) for _, f in frames]
    w, h = 576, 324; cols = 3; rows = (len(ims) + cols - 1) // cols
    g = Image.new('RGB', (w * cols, h * rows), 'black')
    for i, im in enumerate(ims): g.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
    g.save('/tmp/lv_grid.png'); print('frames', [n for n, _ in frames])

asyncio.run(main())
