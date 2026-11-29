import asyncio
from playwright.async_api import async_playwright
SETUP="Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Engine.replace(World); World.load('casa_vovo:0,0',11,7,'down'); 'ok'"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'])
    pg=await b.new_page(viewport={'width':1536,'height':864}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file://' + __import__('os').path.abspath('index.html')); await pg.wait_for_timeout(800)
    ev=pg.evaluate
    async def key(c,ms=60):
      await ev(f"window.dispatchEvent(new KeyboardEvent('keydown',{{code:'{c}'}}))"); await pg.wait_for_timeout(ms); await ev(f"window.dispatchEvent(new KeyboardEvent('keyup',{{code:'{c}'}}))")
    async def tap(x,y):
      await ev(f"(()=>{{const c=Engine.canvas,r=c.getBoundingClientRect();const o={{clientX:r.left+{x}/384*r.width,clientY:r.top+{y}/216*r.height,bubbles:true}};c.dispatchEvent(new MouseEvent('mousedown',o));window.dispatchEvent(new MouseEvent('mouseup',o));}})()")
    await ev(SETUP)
    n=0
    for i in range(80):
      await key('KeyZ'); await pg.wait_for_timeout(350); n+=1
      if await ev("Game.p.flags.intro && !World.busy && Engine.top()===World"): break
    print('intro concluida apos',n,'toques; maçãs',await ev("Game.p.bag.maca"), 'arma', await ev("JSON.stringify(Game.p.equip.arma)"))
    # batalha 2 inimigos, AUTO via toque
    await ev("void WorldAPI.battle(['gosminha','gosminha']).then(r=>window._r=r)"); await pg.wait_for_timeout(2500)
    await tap(30,12); await pg.wait_for_timeout(300)
    print('auto apos toque', await ev("Game.p.auto"))
    for i in range(120):
      await pg.wait_for_timeout(500)
      if await ev("window._r!==undefined && Engine.top()===World"): break
      await key('KeyZ')
    print('resultado', await ev("window._r"), 'lvl', await ev("[Game.p.level,Game.p.xp,Game.p.hp]"))
    await ev("Game.save()")
    await pg.reload(); await pg.wait_for_timeout(800)
    print('auto apos reload', await ev("Save.load(3).auto"))
    await ev("Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Save.load(3); Engine.replace(World); World.load('vale:3,0',5,6,'right')"); await pg.wait_for_timeout(700)
    await ev("Game.p.level=6; Game.p.hp=Game.stats().maxhp")
    await key('ArrowRight',250)
    for i in range(200):
      await pg.wait_for_timeout(400)
      if await ev("Game.p.flags.pedra1 && !World.busy && Engine.top()===World"): break
      await key('KeyZ')
    print('pedra1',await ev("[!!Game.p.flags.pedra1, !!Game.p.abilities.pular, Game.p.equip.botas&&Game.p.equip.botas.name]"))
    await ev("World.load('vale:3,0',11,3,'up')"); await pg.wait_for_timeout(600)
    for i in range(5): await key('ArrowUp',400); await pg.wait_for_timeout(300)
    print('apos pular norte', await ev("[Game.p.screen, World.player.x, World.player.y]"))
    # menu open
    await key('KeyC'); await pg.wait_for_timeout(600)
    await pg.screenshot(path='/tmp/qa_menu.png')
    print('ERRS',errs[:10]); await b.close()
asyncio.run(main())
