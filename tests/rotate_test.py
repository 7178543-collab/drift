"""Shipyard: tap a part to see what it is, move it, rotate it.
Run: python3 tests/rotate_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for vp, label in [({'width': 1280, 'height': 800}, 'PC'), ({'width': 844, 'height': 390}, 'phone')]:
        pg = b.new_page(viewport=vp, has_touch=(label == 'phone')); errs = []
        pg.add_init_script("window.setDesignF = d => { setDesign(d); const H = HULLS[state.hull]; for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) state.blocks[x + ',' + y] = 1; render(); };")   # old tests: a full rectangle hull (pre block hulls)
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
        # an empty corvette with a pod (3x2) in open space, plus a drive
        pg.evaluate("setDesignF({hull:'corvette', parts:[{t:'pod',x:8,y:2},{t:'drive',x:0,y:3},{t:'cargo',x:14,y:3}]})")
        # tap the pod: it gets selected and the info card names it (with the Pod picked: since Dec 4 a tap on an empty pod cell with another part picked places that part in the pod)
        pg.evaluate("selected = 'pod'; render()")
        box = pg.evaluate("(()=>{const r=$('grid').getBoundingClientRect(); return {x:r.left+(8.5)*cellPx, y:r.top+(3.5)*cellPx};})()")
        if label == 'phone': pg.touchscreen.tap(box['x'], box['y'])
        else: pg.mouse.click(box['x'], box['y'])
        pg.wait_for_timeout(150)
        info = pg.evaluate("({shown:!$('pinfo').hidden, text:$('pinfo').textContent, sel:[...sel]})")
        check(label + ': tapping a part shows what it is', info['shown'] and 'Pod' in info['text'] and '3×2' in info['text'], json.dumps(info)[:160])
        # rotate from the card: 3x2 -> 2x3, centre stays put
        pg.click('#pinfo [data-pi=rot]'); pg.wait_for_timeout(100)
        r = pg.evaluate("(()=>{const q=state.parts.find(p=>p.t==='pod'), d=PD(q); return {x:q.x,y:q.y,o:q.o,w:d.w,h:d.h, txt:$('pinfo').textContent};})()")
        check(label + ': rotate turns 3x2 into 2x3 about its centre', r['w'] == 2 and r['h'] == 3 and r['o'] == 1 and abs((r['x'] + 1) - (8 + 1.5)) <= 0.5 and abs((r['y'] + 1.5) - (2 + 1)) <= 0.5, json.dumps(r)[:160])
        # 3 more turns -> back where it started
        for _ in range(3): pg.keyboard.press('r') if label == 'PC' else pg.click('#sel-rot')
        r = pg.evaluate("(()=>{const q=state.parts.find(p=>p.t==='pod'); return {x:q.x,y:q.y,o:q.o||0};})()")
        check(label + ': four turns come back to the start', r == {'x': 8, 'y': 2, 'o': 0}, json.dumps(r))
        # drag it: move still works
        pg.evaluate("sel.clear(); sel.add(state.parts.findIndex(p=>p.t==='pod')); moveSel(1,0)")
        check(label + ': moving still works', pg.evaluate("state.parts.find(p=>p.t==='pod').x") == 9)
        # drives turn now (brakes / steering)
        r = pg.evaluate("(()=>{sel.clear(); sel.add(state.parts.findIndex(p=>p.t==='drive')); render(); rotateSel(); return {o:state.parts.find(p=>p.t==='drive').o||0, msg:$('msg').textContent};})()")
        check(label + ': drives can be turned', r['o'] == 1, json.dumps(r))
        # no room: a long part against the hull edge with a neighbour can't turn into it
        r = pg.evaluate("""(()=>{ setDesignF({hull:'shuttle', parts:[{t:'ammoL',x:0,y:1},{t:'cargo',x:0,y:0},{t:'cargo',x:1,y:0},{t:'cargo',x:2,y:0},{t:'cargo',x:3,y:0},{t:'cargo',x:0,y:3},{t:'cargo',x:1,y:3},{t:'cargo',x:2,y:3},{t:'cargo',x:3,y:3}]});   /* Dec 3: a long part (the pod frame now holds a cockpit, so it uses the ammo rack) */
            sel.add(0); render(); rotateSel(); const q=state.parts[0]; return {o:q.o||0, x:q.x, msg:$('msg').textContent}; })()""")
        check(label + ': blocked turn leaves the part alone', r['o'] == 0 and r['x'] == 0 and 'No room' in r['msg'], json.dumps(r))
        # nothing selected: R turns the part you are about to place
        r = pg.evaluate("""(()=>{ setDesignF({hull:'corvette', parts:[]}); selected='hangar'; placeRot=0; rotateSel();
            const occ=occupancy(); const okTall=fits('hangar',2,1,occ,placeRot); const d=PD({t:'hangar',o:placeRot}); return {placeRot, w:d.w, h:d.h, okTall}; })()""")
        check(label + ': R turns the part before placing', r['placeRot'] == 1 and r['w'] == 4 and r['h'] == 6 and r['okTall'], json.dumps(r))
        # save codes keep the facing, and a fight reads the turned footprint
        r = pg.evaluate("""(()=>{ setDesignF({hull:'shuttle', parts:[{t:'pod',x:3,y:2,o:1},{t:'drive',x:0,y:2},{t:'drive',x:0,y:3},{t:'rcs',x:1,y:1,r:1},{t:'rcs',x:1,y:4,r:3},{t:'rcs',x:7,y:1,r:1},{t:'rcs',x:7,y:4,r:3},{t:'gen',x:1,y:2},{t:'lgun',x:7,y:2}]});
            const code=encode(); const back=decode(code); const pod=back.parts.find(p=>p.t==='pod');
            const cells=HELM.frameCells(state.parts.find(p=>p.t==='pod')).map(([x,y])=>x+','+y);   /* Dec 3: the pod is a frame with a cockpit in it */
            startDuel('tug'); const sp=D.me.parts.find(p=>p.t==='pod'); const dd=PD(sp);
            return {o:pod.o, cells:cells.length, rows:[...new Set(cells.map(c=>c.split(',')[1]))].length, duelW:dd.w, duelH:dd.h}; })()""")
        check(label + ': save code and fight keep the turn', r['o'] == 1 and r['cells'] == 6 and r['rows'] == 3 and r['duelW'] == 2 and r['duelH'] == 3, json.dumps(r))
        pg.wait_for_timeout(600)
        check(label + ': no errors', not errs, str(errs[:3]))
        pg.close()
    b.close()
print('PASS' if ok else 'FAIL')

# ---- broadside railguns ----
ok2 = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.add_init_script("window.setDesignF = d => { setDesign(d); const H = HULLS[state.hull]; for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) state.blocks[x + ',' + y] = 1; render(); };")   # old tests: a full rectangle hull (pre block hulls)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    # Needle with its rail turned to fire starboard: clear line down, so no blocked error
    r = pg.evaluate("""(()=>{ setDesignF({hull:'corvette', parts:[{t:'spinal',x:8,y:0,o:1},{t:'helmS',x:2,y:3},{t:'drive',x:0,y:3},{t:'drive',x:0,y:4},{t:'nuke',x:4,y:3},{t:'batt',x:6,y:3},{t:'batt',x:6,y:4}]});
        const s=analyse(); sel.clear(); sel.add(0); render();
        return {blocked: s.issues ? s.issues.some(i=>/Railgun is blocked/.test(i[1])) : null, card:$('pinfo').textContent}; })()""")
    check('turned rail can be placed and says where it fires', r['blocked'] is False and 'fires starboard' in r['card'], json.dumps(r)[:200])
    r = pg.evaluate("""(()=>{ rotateSel(); return state.parts[0].o; })()""")
    check('railgun can be rotated', r == 2)
    # in a fight: a starboard rail fires 90 deg off the nose, and hits a target sitting off the starboard side
    r = pg.evaluate("""(()=>{ setDesignF({hull:'corvette', parts:[{t:'spinal',x:8,y:0,o:1},{t:'helmS',x:2,y:3},{t:'drive',x:0,y:3},{t:'drive',x:0,y:4},{t:'nuke',x:4,y:3},{t:'batt',x:6,y:3},{t:'batt',x:6,y:4}]});
        startDuel('tug'); setSpeed(0); const me=D.me, tg=other(me), sp=me.parts.find(p=>p.t==='spinal');
        me.head=0; me.pos={x:0,y:0}; me.vel={x:0,y:0}; tg.vel={x:0,y:0}; const m0=railRay(me,sp).from; tg.pos={x:m0.x,y:m0.y+120};
        const ray=railRay(me,sp); const inCone=aimRail(me,ray); const hits=traceRail(ray,tg).length;
        tg.pos={x:120,y:0}; const ray2=railRay(me,sp); const ahead=aimRail(me,ray2);
        return {base:+ray.base.toFixed(3), inCone, hits, ahead, face:railFace(me)}; })()""")
    check('starboard rail aims starboard and hits a ship there', abs(r['base'] - 1.571) < 0.01 and r['inCone'] and r['hits'] > 0, json.dumps(r))
    check('starboard rail cannot hit a ship dead ahead', r['ahead'] is False and r['face'] == 1, json.dumps(r))
    # AI with a broadside rail turns its side to you when in range
    r = pg.evaluate("""(()=>{ const ai=other(D.me); ai.parts.forEach(p=>{}); const sh=D.me; sh.orders.helm='auto';
        const st=sh.st, tg=other(sh); tg.pos={x:200,y:0}; sh.pos={x:0,y:0};
        let d=null; for(let dd=40; dd<400; dd+=5){ tg.pos={x:dd,y:0}; const q=aiDecide(sh,tg,st,dd,0); if(q.thr===0){ d=q; break; } } return {des:d?+angNorm(d.des).toFixed(3):null, thr:d?d.thr:null, spinal: st.spinalDps>=st.dps*0.5}; })()""")
    check('autopilot turns a broadside rail onto the target', r['spinal'] and r['des'] is not None and abs(r['des'] + 1.571) < 0.05, json.dumps(r))
    check('no errors (broadside)', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
