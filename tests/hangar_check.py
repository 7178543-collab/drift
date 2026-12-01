import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS=os.path.join(ROOT,'tests','shots'); os.makedirs(SHOTS,exist_ok=True)
from playwright.sync_api import sync_playwright
JS=open(os.path.join(ROOT,'chatgpt','hangar.js')).read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,vp in [('pc',{'width':1280,'height':800}),('phone',{'width':844,'height':390})]:
        pg=b.new_page(viewport=vp); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto('file://'+os.path.join(ROOT,'index.html')); pg.wait_for_timeout(300)
        pg.add_script_tag(content=JS)
        for k in ['bomber','needle','waspnest']:
            pg.evaluate("""k=>{let c=document.getElementById('hg'); if(!c){c=document.createElement('canvas');c.id='hg';c.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:9999';document.body.appendChild(c);}
              window.H=renderHangar(c,FIXTURES[k].f() && (d=>({hull:d.hull,parts:d.parts.map(a=>Array.isArray(a)?{t:a[0],x:a[1],y:a[2]}:a)}))(FIXTURES[k].f()),PARTS,HULLS,{spin:true});}""",k)
            pg.wait_for_timeout(700); pg.screenshot(path=f'{SHOTS}/hangar_{name}_{k}.png')
        t0=pg.evaluate("performance.now()"); n=pg.evaluate("""()=>new Promise(r=>{let f=0,s=performance.now();(function l(){f++; if(performance.now()-s<2000) requestAnimationFrame(l); else r(f)})()})""")
        pg.evaluate("H.stop()"); print(name,'errors',errs,'raf frames/2s',n)
