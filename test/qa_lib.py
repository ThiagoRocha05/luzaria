# Biblioteca de QA: dirige o jogo de verdade (teclas) com BFS para andar.
import asyncio, os, json, time
from playwright.async_api import async_playwright

HELP = r"""
window.QA = {
  dirs: {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},
  state() { const t=Engine.top(); return { top: t===World?'world':(t===window.Battle?'battle':'overlay'), busy: World.busy, tr: !!(World.transition||World.fade||World.spiral), scr: World.scr&&World.scr.id, x: World.player&&World.player.x, y: World.player&&World.player.y, moving: World.player&&World.player.moving, n: Engine.scenes.length }; },
  // BFS: retorna primeira direção (ou 'cut:dir') rumo a (tx,ty)
  next(tx, ty, avoidEnemies) {
    const W=World, P=Game.p, pl=W.player, C=24, R=13;
    if (pl.x===tx && pl.y===ty) return 'here';
    const key=(x,y)=>x+','+y; const prev={}; const q=[[pl.x,pl.y]]; prev[key(pl.x,pl.y)]=null;
    const pass=(x,y)=>{ if(window.QA_AVOID&&QA_AVOID.includes(x+','+y)&&!(x===tx&&y===ty)) return false; const ch=W.tileAt(x,y); if(ch===null) return false; const e=W.entAt(x,y,o=>o.solid&&!o.dead); if(e) return e.kind==='enemy' && !avoidEnemies ? 'enemy' : false; if(ch==='x'&&P.abilities.cortar) return 'cut'; return !W.blocked(x,y); };
    while(q.length){ const [x,y]=q.shift(); if(x===tx&&y===ty) break;
      for(const d in this.dirs){ const [dx,dy]=this.dirs[d]; let nx=x+dx, ny=y+dy; const ch=W.tileAt(nx,ny);
        if((ch==='h'||ch==='g')&&P.abilities.pular){ const lx=nx+dx, ly=ny+dy; const l=W.tileAt(lx,ly); if(l!==null&&!W.blocked(lx,ly)&&l!=='g'&&l!=='h'&&!(key(lx,ly) in prev)){ prev[key(lx,ly)]=[x,y,d]; q.push([lx,ly]); } continue; }
        if(key(nx,ny) in prev) continue; const p=pass(nx,ny); if(!p && !(nx===tx&&ny===ty&&W.tileAt(nx,ny)!==null&&W.entAt(nx,ny,o=>o.solid))) continue; if(!p) { prev[key(nx,ny)]=[x,y,d]; continue; }
        prev[key(nx,ny)]=[x,y,d]; q.push([nx,ny]); }
    }
    if(!(key(tx,ty) in prev)) return null;
    let cur=[tx,ty], first=null, firstCell=null;
    while(prev[key(cur[0],cur[1])]){ const [px,py,d]=prev[key(cur[0],cur[1])]; first=d; firstCell=cur; cur=[px,py]; }
    const ch=W.tileAt(pl.x+this.dirs[first][0], pl.y+this.dirs[first][1]);
    if(ch==='x') return 'cut:'+first;
    if(firstCell[0]===tx&&firstCell[1]===ty&&W.entAt(tx,ty,o=>o.solid&&o.kind!=='enemy')) return 'face:'+first;
    return first;
  },
  key(code, down) { window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code})); },
  async step(d) {
    const map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}; const pl=World.player; const sx=pl.x, sy=pl.y, sid=World.scr.id;
    this.key(map[d],true); const t0=performance.now();
    while(performance.now()-t0<400){ await new Promise(r=>requestAnimationFrame(r)); if(World.player.moving||World.scr.id!==sid||World.busy||Engine.top()!==World||World.transition) break; }
    this.key(map[d],false);
    const t1=performance.now(); while(performance.now()-t1<600 && World.player.moving) await new Promise(r=>requestAnimationFrame(r));
    return World.scr.id!==sid || World.player.x!==sx || World.player.y!==sy;
  },
  async face(d) { const map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}; World.player.dir=d; Game.p.dir=d; },
  async press(code) { this.key(code,true); await new Promise(r=>setTimeout(r,70)); this.key(code,false); },
};
'ok'
"""

class QA:
    def __init__(s, log):
        s.logf = open(log, 'w'); s.errs = []; s.shots = 0
    def log(s, *a):
        line = ' '.join(str(x) for x in a); print(line, flush=True); s.logf.write(line + '\n'); s.logf.flush()
    async def start(s, p):
        s.b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
        s.pg = await s.b.new_page(viewport={'width': 1152, 'height': 648})
        s.pg.on('pageerror', lambda e: s.errs.append('PAGEERROR ' + str(e)))
        s.pg.on('console', lambda m: s.errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        await s.pg.goto('file://' + os.path.abspath('index.html')); await s.pg.wait_for_timeout(800)
        await s.ev(HELP)
    async def reload(s):
        await s.pg.reload(); await s.pg.wait_for_timeout(900); await s.ev(HELP)
    async def ev(s, js):
        return await s.pg.evaluate(js)
    async def shot(s, name):
        s.shots += 1; await s.pg.screenshot(path=f'/tmp/qa/{name}.png'); s.log('SHOT', name)
    async def st(s):
        return await s.ev('QA.state()')
    async def settle(s, maxs=240, hplock=None, choice=0):
        """avança diálogos/batalhas até o mundo ficar livre"""
        t0 = time.time(); idle = 0; texts = []
        while time.time() - t0 < maxs:
            st = await s.st()
            if hplock is not None: await s.ev(f'Game.p.hp=Math.min(Game.p.hp,{hplock})')
            if st['top'] == 'world' and not st['busy'] and not st['tr']:
                idle += 1
                if idle >= 3: return True
                await s.pg.wait_for_timeout(120); continue
            idle = 0
            if st['top'] == 'world':
                await s.pg.wait_for_timeout(150); continue
            if st['top'] == 'battle':
                await s.ev('Game.p.auto=true; if(Battle.auto===false){Battle.auto=true}')
            await s.ev("QA.press('KeyZ')"); await s.pg.wait_for_timeout(260)
        s.log('SETTLE TIMEOUT', await s.st()); return False
    async def goto(s, tx, ty, maxsteps=200, avoid=False):
        sid0 = (await s.st())['scr']
        for i in range(maxsteps):
            await s.settle()
            if (await s.st())['scr'] != sid0: return 'screen'
            d = await s.ev(f'QA.next({tx},{ty},{str(avoid).lower()})')
            if d == 'here': return True
            if d is None:
                st = await s.st(); s.log(f'  NO PATH to ({tx},{ty}) from', st); return False
            if d.startswith('cut:'):
                await s.ev(f"QA.face('{d[4:]}')"); await s.ev("QA.press('KeyZ')"); await s.pg.wait_for_timeout(300); continue
            if d.startswith('face:'):
                await s.ev(f"QA.face('{d[5:]}')"); return 'face'
            sid = (await s.st())['scr']
            await s.ev(f"QA.step('{d}')")
            if (await s.st())['scr'] != sid: return 'screen'
        s.log('  goto gave up', tx, ty); return False
    async def interact(s, tx, ty, choice=0):
        r = await s.goto(tx, ty)
        if r == 'face':
            await s.ev("QA.press('KeyZ')"); await s.pg.wait_for_timeout(300); await s.settle(); return True
        s.log('  interact failed', tx, ty, r); return False
    async def exit(s, d, rows=None, expect=None):
        """anda até a borda e sai pela direção d"""
        st = await s.st(); x, y = st['x'], st['y']
        cand = []
        rng = rows or (range(13) if d in ('left', 'right') else range(24))
        for c in rng:
            if d == 'left': cand.append((0, c))
            if d == 'right': cand.append((23, c))
            if d == 'up': cand.append((c, 0))
            if d == 'down': cand.append((c, 12))
        for (cx, cy) in sorted(cand, key=lambda p: abs(p[0]-x)+abs(p[1]-y)):
            ok = await s.ev(f'QA.next({cx},{cy})')
            if ok is None: continue
            r = await s.goto(cx, cy)
            if r == 'screen': break
            if r is True:
                for k in range(3):
                    await s.ev(f"QA.step('{d}')"); await s.settle()
                    if (await s.st())['scr'] != st['scr']: break
                break
        await s.settle()
        st2 = await s.st()
        res = st2['scr']
        s.log(f'  exit {d} from {st["scr"]} -> {res} at ({st2["x"]},{st2["y"]})' + ('' if not expect or expect == res else f'  !!! EXPECTED {expect}'))
        return res
    async def warpto(s, tx, ty):
        st = await s.st(); r = await s.goto(tx, ty)
        await s.pg.wait_for_timeout(700); await s.settle(); st2 = await s.st()
        s.log(f'  warp ({tx},{ty}) {st["scr"]} -> {st2["scr"]} ({st2["x"]},{st2["y"]})'); return st2['scr']
    async def push(s, bx, by, d, n=1):
        """empurra o bloco em (bx,by) n vezes na direção d"""
        D = {'up': (0, -1), 'down': (0, 1), 'left': (-1, 0), 'right': (1, 0)}
        dx, dy = D[d]
        for i in range(n):
            px, py = bx - dx, by - dy
            r = await s.goto(px, py, avoid=True)
            if r is not True: s.log('  push: cannot reach', px, py, r); return False
            moved = await s.ev(f"QA.step('{d}')"); await s.settle()
            ok = await s.ev(f"!!World.ents.find(e=>e.kind==='block'&&e.x==={bx+dx}&&e.y==={by+dy})")
            if not ok: s.log('  push failed at', bx, by, d); return False
            bx += dx; by += dy
        return True
