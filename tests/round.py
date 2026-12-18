"""A simulated player with small random misses plays full rounds. It reads each putt by trying lines with the game's own
physics, as a player reads the slope grid, misreads it by about a degree and 5% of pace, as people do, then strikes it
with the usual small error. Expect totals of roughly 68 to 85.
python3 tests/round.py [rounds]"""
import sys
from harness import *
JS = """()=>{const g=__g,s=g.st,r=g.renderer,q=r.render;r.render=()=>{};const N=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5,log=[];
 document.getElementById('card').hidden=true;g.start([...Array(18).keys()],0);let guard=0;
 for(let h=0;h<18;h++){const L=[];let n=0;s.ft=1;
  while(document.getElementById('card').hidden&&n++<20000){g.frame(1/30);if(s.mode==='aim'){if(guard++>400)break;const p=s.club===13;L.push((p?'Putt':g.CLUBS[s.club].n)+' from '+s.lie+' '+Math.round(g.toPin()/.9144*(p?3:1))+(p?' ft':' yd'));
    if(p){const D=g.toPin();let best=[1e9,0,D];for(let da=-14;da<=14;da+=1)for(const f of [.95,1.02,1.1,1.2,1.35,1.5]){const e=g.trialPutt(D*f+.25,da);if(e<best[0])best=[e,da,D*f+.25]}s.aim+=(best[1]+N()*1.2)*Math.PI/180;g.hit(best[2]*(1+N()*.05),N()*8,false)}else g.hit(s.ref*(1+N()*.03),N()*9,false)}}
  log.push((h+1)+' par '+g.H[h].par+' made '+s.scores[h]+': '+L.join(', '));if(h<17)document.getElementById('cnext').click();}
 r.render=q;return [s.scores.reduce((a,b)=>a+b,0),log,s.scores]}"""
with sync_playwright() as p:
    b, pg = open_game(p)
    for _ in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1):
        total, log, sc = pg.evaluate(JS); print('\n'.join(log)); print('TOTAL', total); assert all(sc), 'a hole was not finished'; assert 62 <= total <= 90, total
    b.close()
assert not errors, errors
