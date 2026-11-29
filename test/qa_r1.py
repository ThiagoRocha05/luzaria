import asyncio, sys
from playwright.async_api import async_playwright
SETUP="Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); Game.p.flags.intro=true; Game.p.flags.pipoca=true; Engine.replace(World); World.load('casa_vovo:0,0',11,7,'down'); 'ok'"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'])
    pg=await b.new_page(viewport={'width':1536,'height':864}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file://' + __import__('os').path.abspath('index.html')); await pg.wait_for_timeout(800)
    ev=pg.evaluate
    await ev(SETUP)
    # FPS world
    await ev("World.load('vale:1,0',3,6,'right')"); await pg.wait_for_timeout(1500)
    fps="new Promise(r=>{let n=0,t0=performance.now();function f(){n++; if(performance.now()-t0<2000) requestAnimationFrame(f); else r(n/2)} requestAnimationFrame(f)})"
    print('FPS mundo', await ev(fps))
    # floresta exists?
    print('floresta:0,0 existe', await ev("!!SCREENS['floresta:0,0']"))
    # Toca: bypass trigger via row 2
    await ev("World.load('vale:3,0',1,2,'right')"); await pg.wait_for_timeout(600)
    for i in range(10):
      await ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}))"); await pg.wait_for_timeout(260)
    await ev("window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}))"); await pg.wait_for_timeout(400)
    print('bypass pos', await ev("[World.player.x,World.player.y,World.busy,!!Game.p.flags.javali_visto]"))
    # lose to javali
    await ev("World.load('vale:3,0',5,6,'right')"); await pg.wait_for_timeout(600)
    await ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}))"); await pg.wait_for_timeout(250)
    await ev("window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}))")
    for i in range(12):
      await ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}))"); await pg.wait_for_timeout(60); await ev("window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ'}))"); await pg.wait_for_timeout(500)
      if await ev("Engine.top()!==World"): break
    print('em batalha', await ev("Engine.top()!==World"))
    await pg.wait_for_timeout(1500)
    print('FPS batalha', await ev(fps))
    await ev("Game.p.hp=1"); 
    for i in range(80):
      await ev("Game.p.hp=Math.min(Game.p.hp,1); window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}))"); await pg.wait_for_timeout(60); await ev("window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ'}))"); await pg.wait_for_timeout(300)
      if await ev("Engine.top()===World && !World.busy"): break
    await pg.wait_for_timeout(800)
    print('pos apos derrota', await ev("[Game.p.screen,World.player.x,World.player.y,Game.p.hp,Game.stats().maxhp,!!Game.p.flags.javali_visto]"))
    await pg.screenshot(path='/tmp/qa_lose.png')
    print('ERRS',errs[:10]); await b.close()
asyncio.run(main())
