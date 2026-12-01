#!/usr/bin/env python3
"""Optional PC browser probe: open a local game copy in a fresh browser context.
Samples allowed runtime fields, never reads localStorage or network credentials.
No gameplay automation; tester drives the game in offline Sandbox.
"""
import argparse, datetime, hashlib, json, pathlib, time, re
from playwright.sync_api import sync_playwright
SNAP=r'''() => {const d=typeof D==='undefined'?null:D, s=d?.me, f=document.getElementById('duel');let out={flight_visible:!!f&&!f.hidden};const put=(k,v)=>{if(typeof v==='number'&&Number.isFinite(v)||typeof v==='boolean')out[k]=v};if(s){put('speed_mps',s.vel&&typeof M_PER_TILE!=='undefined'?Math.hypot(s.vel.x,s.vel.y)*M_PER_TILE:undefined);put('vel_x',s.vel?.x);put('vel_y',s.vel?.y);put('heading',s.head);put('battery',s.battery);put('fuel',s.fuel);put('lock',s.lock);put('ship_mass',s.st?.mass);put('range_tiles',s.st?.range);put('lock_range_tiles',s.st?.lockR);out.phase=d.over?'ended':d.salv?'salvage':'flight'}if(typeof speedLimit!=='undefined')put('limit_mps',speedLimit);if(typeof autoBrake!=='undefined')put('auto_brake',autoBrake);return out}'''
def clean(s):
    s=str(s)[:1000];s=re.sub(r'(?i)(token|password|authorization|api[_ -]?key)\s*[:=]\s*[^\s,;]+',r'\1=[REDACTED]',s);s=re.sub(r'https?://[^\s\)]+','[URL]',s);return s

def main():
    a=argparse.ArgumentParser();a.add_argument('game',help='Local copy of DRIFT index.html');a.add_argument('--seconds',type=int,default=90);a.add_argument('--phone',action='store_true');a.add_argument('--smoke',action='store_true',help='Headless load-only check, no input');a.add_argument('--chromium',help='Path to installed Chromium executable');a.add_argument('--out',default='captures');a.add_argument('--screenshot',action='store_true',help='Save final screenshot (may contain private data)');args=a.parse_args()
    path=pathlib.Path(args.game).resolve();assert path.is_file(),'Game file not found';out=pathlib.Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True);stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S');errors=[];events=[];snapshots=[]
    with sync_playwright() as p:
        b=p.chromium.launch(headless=args.smoke,**({'executable_path':args.chromium} if args.chromium else {}));c=b.new_context(viewport={'width':850,'height':400} if args.phone else {'width':1366,'height':768},has_touch=args.phone,is_mobile=args.phone,accept_downloads=False,offline=True);page=c.new_page()
        page.on('pageerror',lambda e:errors.append(clean(e)) if len(errors)<40 else None);page.on('console',lambda m:events.append(clean(m.text)) if m.type in ('error','warning') and len(events)<80 else None)
        try:
            page.goto(path.as_uri(),wait_until='load',timeout=20000)
            for id in ('grid','launch','duel','d-controls'):
                if page.locator('#'+id).count()!=1:errors.append('Expected one element #'+id)
            if not args.smoke:print(f'Fresh offline profile. Play manually for {max(1,args.seconds)} seconds; then capture is written. Do not enter personal credentials.',flush=True)
            end=time.monotonic()+(1 if args.smoke else max(1,min(args.seconds,1800)))
            while time.monotonic()<end and not page.is_closed():
                try:s=page.evaluate(SNAP);s['time']=datetime.datetime.now(datetime.timezone.utc).isoformat();snapshots.append(s);snapshots=snapshots[-60:];page.wait_for_timeout(1000)
                except Exception as e:errors.append(clean(e));break
            if args.screenshot and not page.is_closed():page.screenshot(path=str(out/(stamp+'.png')))
        except Exception as e:errors.append(clean(e))
        finally:c.close();b.close()
    data={'schema':'drift-probe-1','time':stamp,'build':'sha256:'+hashlib.sha256(path.read_bytes()).hexdigest(),'platform':'Touch-sized Chromium' if args.phone else 'Desktop Chromium','mode':'offline isolated smoke' if args.smoke else 'offline isolated manual','errors':errors[:40],'events':events[-80:],'snapshots':snapshots};dest=out/(stamp+'.json');dest.write_text(json.dumps(data,indent=2),encoding='utf-8');print(dest);print(f'{len(errors)} errors, {len(snapshots)} samples. Review before sharing.');return 1 if args.smoke and errors else 0
if __name__=='__main__':raise SystemExit(main())
