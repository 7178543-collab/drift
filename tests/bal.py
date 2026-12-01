import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS=os.path.join(ROOT,'tests','shots'); os.makedirs(SHOTS,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto('file://'+os.path.join(ROOT,'index.html'))
        # headless fast sim: run ticks directly
        for me in ['waspnest','needle','bomber']:
          for opp in ['needle','waspnest','bomber']:
            res=[]
            for k in range(6):
                r = await pg.evaluate("""([me,opp])=>{ setDesign(centred(FIXTURES[me].f())); startDuel(opp); D.me.orders.helm="auto"; D.speed=0;
                   for(let i=0;i<4000 && !D.over;i++){ const dt=0.05; D.clock+=dt; D.ships.forEach(s=>steer(s,dt)); separate(); stepProj(dt); D.acc+=dt; while(D.acc>=TICK&&!D.over){D.acc-=TICK; combatTick();} }
                   return [D.over?D.over.kind:'none', D.T]; }""", [me,opp])
                res.append(r)
            print(me,'vs',opp,res)
        print(errs[:5]); await b.close()
asyncio.run(main())
