import asyncio, sys, os, json
from playwright.async_api import async_playwright
# uso: council_feel.py <modo> <inimigos csv> <nivel> [shots_prefix]
# modo: auto | perfect | late | early | mash
SETUP = """Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna');
const P=Game.p; P.flags.intro=1; P.flags.pipoca=1; P.level=%(lvl)d; P.bag={maca:2,pao:1};
for (const id in Data.SKILLS) if (Data.SKILLS[id].lvl<=%(lvl)d) P.skills.push(id); P.skillSlots=P.skills.slice(0,4);
P.hp=Game.stats().maxhp; P.auto=%(auto)s; Engine.replace(World); World.load('vale:0,0',8,6,'down');
window.LOG=[]; window.R=null; const T0=performance.now(); const now=()=>((performance.now()-T0)/1000).toFixed(2);
const key=c=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:c})); window.dispatchEvent(new KeyboardEvent('keyup',{code:c}));};
let lastMsg='', lastUi='', menuT=0, ctrl=0, total=0, mode='%(mode)s';
const up=Engine.update.bind(Engine);
Engine.update=function(){ const s=Engine.top();
 if (s && s.hero && !s.vic && !s.over) { total++;
  if (s.msg!==lastMsg) { lastMsg=s.msg; if (s.msg) LOG.push(now()+' MSG '+s.msg); }
  if (s.ui!==lastUi) { LOG.push(now()+' UI '+s.ui); lastUi=s.ui; menuT=0; }
  const r=s.ring, b=s.block;
  if (s.ui!=='none' || r || b) ctrl++;
  if (r && !r._w) { r._w=1; const o=r.res; r.res=v=>{LOG.push(now()+' RING '+v+' t='+r.t.toFixed(2)+' dur='+r.dur+' win='+r.win.toFixed(2)); o(v);}; }
  if (b && !b._w) { b._w=1; const o=b.res; b.res=v=>{LOG.push(now()+' BLOCK '+v+' pa='+b.pressedAt+' dur='+b.dur+' win='+b.win); o(v);}; }
  if (mode!=='auto') {
   if (r && !r.done) { const tgt = mode==='late'? r.dur+r.win*0.45 : r.dur; if (mode==='mash' ? Engine.frame%%7==0 : (r.t+1/60>=tgt-0.004 && !r._p)) { r._p=1; key('KeyZ'); } }
   else if (b && !b.done) { const tgt = mode==='early'? 0.05 : b.dur-b.win*0.2; if (mode==='mash' ? Engine.frame%%7==0 : (b.t+1/60>=tgt && !b._p)) { b._p=1; key('KeyZ'); } }
   else if (s.ui==='menu' || s.ui==='target') { menuT++; if (menuT==20) { if (s.canDupla()) key('KeyC'); else key('KeyZ'); menuT=0; } }
   else if (mode==='mash' && Engine.frame%%7==0) key('KeyZ');
  }
 }
 if (s && s.vic && !s._vl) { s._vl=1; LOG.push(now()+' VICTORY'); window.CTRL=(ctrl/Math.max(1,total)).toFixed(2); window.TOTAL=(total/60).toFixed(1); }
 return up(); };
WorldAPI.battle([%(list)s]).then(r=>{window.R=r; LOG.push(now()+' END '+r);});
'ok'"""

async def main():
    mode, ens, lvl = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3])
    shots = sys.argv[4] if len(sys.argv) > 4 else None
    lst = ','.join("{type:'%s'}" % e for e in ens)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 768, 'height': 432})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + os.path.abspath('index.html')); await pg.wait_for_timeout(700)
        await pg.evaluate(SETUP % dict(lvl=lvl, auto='true' if mode == 'auto' else 'false', mode=mode, list=lst))
        k = 0
        for i in range(400):
            await pg.wait_for_timeout(250)
            if shots and i % 2 == 0 and k < 40:
                await pg.screenshot(path=f'{shots}_{k:02d}.png'); k += 1
            if await pg.evaluate('window.R'): break
        log = await pg.evaluate('LOG')
        print('\n'.join(log))
        print('CTRL fraction', await pg.evaluate('window.CTRL'), 'battle secs', await pg.evaluate('window.TOTAL'))
        print('errs', errs[:3])
        await b.close()
asyncio.run(main())
