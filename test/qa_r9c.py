# QA r9 parte 2: termina Sala das Tochas, (teste) Nuvenzinha com 3 fitas, Rainha com fase 3 tocada à mão,
# festa, créditos, mundo livre, save com 'zerou', Torre até o andar 5.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume, click

def say(*a): print(*a, flush=True)
TOR = "JSON.stringify(World.ents.filter(e=>e.kind==='torch').map(m=>[m.x,m.y,m.lit]))"
BLK = "JSON.stringify(World.ents.filter(e=>e.kind==='block').map(m=>[m.x,m.y]))"

async def pushn(q, x, y, d, n):
    dx, dy = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}[d]
    i = 0; tries = 0
    while i < n and tries < n + 6:
        tries += 1
        if await q.push(x, y, d): x += dx; y += dy; i += 1
        else: await q.wait(800)
    return i == n

async def warp(q, x, y):
    await q.goto({'x': x, 'y': y}, avoid=False); await q.wait(900); await q.settle()

async def final_battle(q, manual):
    """dirige a luta final; manual=True: na fase 3 desliga o AUTO tocando nele e toca Abraçar, Conversar, Conversar, Abraçar."""
    E = q.ev; plan = ['abracar', 'conversar', 'conversar', 'abracar']; log = []; phases = []
    t = 0; idle = 0
    while t < 400000:
        top = await E("QA.top()")
        if top == 'battle':
            info = await E("(()=>{const s=Engine.top();return {ph:s.phase,p3:!!s.phase3,ui:s.ui,auto:s.auto,tc:s.talkCount||0,msg:s.msg,hp:Game.p.hp}})()")
            if info['p3'] and info['msg'] and (not log or log[-1] != 'msg:'+info['msg']): log.append('msg:'+info['msg'])
            if not phases or phases[-1] != info['ph']: phases.append(info['ph']); say('  fase', info['ph'], 'hp', info['hp'])
            if info['p3'] and manual:
                if info['auto']:
                    await click(q, 33, 14); await q.wait(200); say('  tocou AUTO ->', await E("Engine.top().auto")); continue
                if info['ui'] == 'menu' and plan:
                    b = plan.pop(0); x = 240 if b == 'conversar' else 290
                    await click(q, x, 161); log.append(b); await q.wait(300); say('  tocou', b, 'talkCount', await E("Engine.top().talkCount||0"))
                    continue
            elif not info['p3']:
                await E("Engine.top().auto=true")
            await q.wait(150); t += 150; continue
        if top == 'overlay':
            await q.tap('KeyZ'); await q.wait(80); t += 100; continue
        if top == 'world' and await E("QA.idle()"):
            if await E("!!Game.p.flags.zerou"):
                await q.wait(300)
                if await E("QA.top()==='world' && QA.idle()"): break
            idle += 1
            if idle > 40 and not await E("!!Game.p.flags.final_feliz"): break
        else: idle = 0
        if top == 'other':
            await q.wait(100)
        await q.wait(60); t += 60
    return log

async def main():
    q = QA(); await q.start(5); E = q.ev
    await resume(q, '/tmp/qa89_trono_sala.json')
    say('trono', await q.st())
    # perder para a Rainha
    await E("QA.forceLose=true"); await E("QA.seq=['u','u','u','u','u']"); await q.wait(2500); await q.settle(120000); await E("QA.forceLose=false"); await q.settle()
    say('apos derrota', await q.st(), 'final', await E("Game.p.flags.final_feliz"), 'rainha_vista', await E("Game.p.flags.rainha_vista"))
    st = await q.st()
    if st['scr'] != 'castelo:0,-4':
        say('respawn fora do trono!'); await q.goto({'edge': 'n'})
    await q.goto({'x': 11, 'y': 9})
    await E("QA.seq=['u','u']")
    log = await final_battle(q, True)
    say('toques', log)
    say('falas', await E("JSON.stringify(QA.log.filter(l=>/encolheu|conversar com ela|Ninguém nunca|corria embora|Que tal um abraço|Quentinho|convite/.test(l[3])).map(l=>l[2]+': '+l[3]))"))
    say('fim', await q.st(), 'zerou', await E("Game.p.flags.zerou"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
