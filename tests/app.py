"""Phase 1 checks: name, saving and resuming the exact shot, lost graphics, offline play, landscape panel, debug overlay."""
from harness import *

AIM = "()=>__g.st.mode==='aim'"
def settle(pg, sec=40):
    for _ in range(int(sec / 2)):
        if pg.evaluate(AIM): return
        sim(pg, 2)
    assert pg.evaluate(AIM), pg.evaluate('__g.st.mode')
def state(pg): return pg.evaluate('({b:[...__g.st.b],strokes:__g.st.strokes,hole:__g.st.hole,lie:__g.st.lie,tee:__g.st.tee,mode:__g.st.mode})')
def kill(pg):
    """Close the page the hard way and open the app again in the same browser profile."""
    ctx = pg.context; pg.close(); n = ctx.new_page(); n.add_init_script('window.__noperf=1;window.__manual=1'); n.on('pageerror', lambda e: errors.append(str(e)))
    n.goto(URL); wait_ready(n); return n
def cont(pg):
    t = pg.text_content('#bcont'); assert pg.is_visible('#bcont'), 'Continue round should show'; pg.click('#bcont'); return t

with sync_playwright() as p:
    b = launch(p); pg = page(b)
    # name
    assert pg.title() == 'K.E.V. Tour', pg.title()
    assert 'Augusta' not in pg.text_content('#home h1') and 'K.E.V. Tour' in pg.text_content('#home h1')
    assert pg.text_content('#bld').startswith('Build '), pg.text_content('#bld')

    # a shot at rest survives a kill
    tee(pg, 1); settle(pg); pg.evaluate('__g.hit(__g.st.ref,0,false)'); settle(pg); a = state(pg); assert a['strokes'] == 1 and not a['tee'], a
    pg = kill(pg); t = cont(pg); assert 'hole 1, shot 2' in t, t; settle(pg, 4); z = state(pg)
    assert z['strokes'] == 1 and z['hole'] == 0 and z['b'] == a['b'] and z['lie'] == a['lie'], (a, z)

    # a shot killed in the air is played out on resume, and counts
    pg.evaluate('__g.hit(__g.st.ref,0,false)'); sim(pg, .6); assert pg.evaluate("__g.st.mode==='shot'")
    pg = kill(pg); cont(pg); settle(pg, 8); z2 = state(pg); assert z2['strokes'] >= 2 and z2['b'] != z['b'], (z, z2)

    # the next hole is saved once a hole is finished
    pg.evaluate("__g.st.b=[...__g.pin()];__g.address();__g.hit(.3,0,false)"); sim(pg, 6); pg.evaluate("document.getElementById('cnext').click()")
    s = pg.evaluate('__g.loadSave()'); assert s['hole'] == 1 and s['scores'][0] and s['v'] == 3 and s['day'] in (0, 1, 2, 3), s

    # an old save from before the rename still loads, at the start of its hole
    pg.evaluate("__g.st.live=false;localStorage.removeItem('kev.round');localStorage.setItem('augusta.round',JSON.stringify({hole:4,scores:[4,5,3,3,null,null,null,null,null,null,null,null,null,null,null,null,null,null],list:[...Array(18).keys()]}))")
    pg = kill(pg); cont(pg); sim(pg, 8); o = state(pg); assert o['hole'] == 4 and o['strokes'] == 0 and o['mode'] == 'aim' and o['lie'] == 'tee', o

    # lost graphics context comes back and play goes on
    pg.evaluate("window.__lc=__g.renderer.getContext().getExtension('WEBGL_lose_context');__lc.loseContext()"); pg.wait_for_timeout(300)
    pg.evaluate("__lc.restoreContext()"); pg.wait_for_timeout(500); pg.evaluate('__g.frame(.016)')
    assert not pg.evaluate('__g.renderer.getContext().isContextLost()') and pg.evaluate(AIM)

    # hidden page: clock stops and the shot is saved
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))")
    assert pg.evaluate("__g.loadSave().shot.strokes") == 0
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))")
    pg.context.close()

    # Softer greens: switched on the start screen, eases the slopes, keeps mesh and physics together, and is remembered
    pg = page(b); GS = """(()=>{const g=__g.world.course.greens,o=[];for(let n=0;n<18;n++){const [x,z,r]=g[n],s=[];for(let a=0;a<r;a+=1.5)for(let t=0;t<6.28;t+=.4){const px=x+Math.cos(t)*a,pz=z+Math.sin(t)*a;if(__g.sd('green',px,pz)>1){const q=__g.grad(px,pz);s.push(Math.hypot(q[0],q[1]))}}s.sort((a,b)=>a-b);o.push(s[Math.floor(s.length*.85)])}return o})()"""
    assert 'as surveyed' in pg.text_content('#bgreen'), pg.text_content('#bgreen')
    real = pg.evaluate(GS); h0 = pg.evaluate('__g.hAt(...__g.world.course.greens[0].slice(0,2))')
    pg.click('#bgreen'); assert 'softer' in pg.text_content('#bgreen'); soft = pg.evaluate(GS)
    assert max(soft) < .037 and all(s <= r + 1e-6 for s, r in zip(soft, real)), (real, soft)
    assert pg.evaluate("localStorage.getItem('kev.greens')") == 'soft'
    pg = kill(pg); assert 'softer' in pg.text_content('#bgreen') and pg.evaluate(GS) == soft
    tee(pg, 1); assert not pg.is_visible('#bgreen'); pg.evaluate("__g.home()"); pg.click('#bgreen'); assert 'as surveyed' in pg.text_content('#bgreen')
    assert pg.evaluate(GS) == real and abs(pg.evaluate('__g.hAt(...__g.world.course.greens[0].slice(0,2))') - h0) < 1e-6
    print('greens p85 slope, as surveyed:', ' '.join(f'{v*100:.1f}' for v in real)); print('greens p85 slope, softer:     ', ' '.join(f'{v*100:.1f}' for v in soft)); pg.context.close()

    # pins: four per green, the day is chosen on the start screen and kept with the round it started
    pg = page(b); assert 'Sunday' in pg.text_content('#bpins')
    P = "__g.H.map(h=>h.p.at(-1).join())"; sun = pg.evaluate(P); assert all(len(h) == 4 for h in pg.evaluate('__g.H.map(h=>h.pins)'))
    pg.click('#bpins'); assert 'Thursday' in pg.text_content('#bpins'); thu = pg.evaluate(P); assert all(a != b_ for a, b_ in zip(sun, thu)), 'every green should have a different Thursday pin'
    tee(pg, 1); settle(pg); pg.evaluate('__g.hit(__g.st.ref,0,false)'); settle(pg); assert pg.evaluate('__g.loadSave().day') == 0
    pg.evaluate('__g.home()'); pg.click('#bpins'); pg.click('#bpins'); pg.click('#bpins'); assert 'Sunday' in pg.text_content('#bpins')
    pg = kill(pg); cont(pg); settle(pg, 4); assert pg.evaluate(P) == thu, 'a round in progress keeps its own pins'
    pg.evaluate("__g.st.live=false;localStorage.setItem('kev.round',JSON.stringify({v:2,hole:2,scores:[4,5,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],list:[...Array(18).keys()]}))")
    pg = kill(pg); cont(pg); settle(pg, 8); assert pg.evaluate(P) == thu and pg.evaluate('__g.st.hole') == 2, 'a version 2 save plays Thursday pins'
    pg.context.close()

    # graphics: drawn frames on holes with water, sand and live shadows raise no WebGL error (some only show in the GL error state)
    pg = page(b)
    for h in (6, 12, 16):
        tee(pg, h); settle(pg); pg.evaluate("__g.renderer.getContext().getError()")
        if h == 16: pg.evaluate("(()=>{const w=__g.world.course.reflect[15];__g.world.ring(w[0],w[1]);})()")
        e = pg.evaluate("(()=>{const gl=__g.renderer.getContext();let e=0;for(let i=0;i<8;i++){__g.frame(1/30);e=e||gl.getError();}return e})()"); assert e == 0, f'WebGL error {e} on hole {h}'
    pg.context.close()

    # landscape panel only where landscape is short
    pg = page(b, 844, 390); assert pg.is_visible('#turn'); pg.context.close()
    pg = page(b, 390, 844); assert not pg.is_visible('#turn'); assert not pg.is_visible('#dbg'); pg.context.close()

    # debug overlay and report
    pg = page(b, live=True, query='?debug=1'); pg.wait_for_timeout(2500); txt = pg.text_content('#dbgt')
    assert 'draw calls' in txt and 'fps' in txt and 'Build' in txt, txt; print(txt); pg.context.close()

    # offline: load once with the service worker, go offline, reload, play a shot
    pg = page(b, live=True, sw='allow')
    pg.wait_for_function("navigator.serviceWorker.ready.then(r=>!!r.active)", timeout=60000)
    n = pg.evaluate("caches.keys().then(async k=>{let n=0;for(const c of k)n+=(await (await caches.open(c)).keys()).length;return n})"); import re; want = len(set(re.findall(r'url:"([^"]+)"', (root / 'dist/sw.js').read_text()))); assert want >= 15 and n >= want, (n, want)   # every file in the build's precache list
    pg.reload(); wait_ready(pg); assert pg.evaluate('!!navigator.serviceWorker.controller')
    pg.context.set_offline(True); pg.reload(); wait_ready(pg)
    pg.evaluate('window.__manual=1;__g.renderer.setAnimationLoop(null)'); tee(pg, 12); settle(pg); pg.evaluate('__g.st.wind=[0,0];__g.st.mph=0;__g.hit(__g.st.ref,0,false)')   # calm: 12 is a shallow green over the creek; settle(pg); assert state(pg)['strokes'] == 1
    assert not pg.is_visible('#bupd'), 'no update should be offered on a fresh install'
    print('offline ok,', n, 'files cached'); b.close()
assert not errors, errors
print('app ok')
