import cairocffi as c,numpy as np,math
from PIL import Image
CW,CH=512,1024
def surf(w,h): s=c.ImageSurface(c.FORMAT_ARGB32,w,h); x=c.Context(s); x.set_line_cap(c.LINE_CAP_ROUND); return s,x
def arr(s,w,h):
    a=np.frombuffer(bytes(s.get_data()),np.uint8).reshape(h,w,4).astype(np.float32); al=a[...,3:]/255; rgb=np.where(al>0,a[...,:3]/np.maximum(al,1e-3),0)[...,::-1]
    return np.dstack([np.clip(rgb,0,255),a[...,3]])
def mix(a,b,t): return [a[i]+(b[i]-a[i])*t for i in range(3)]
def clump(x,r,cx,cy,R,depth,dark,lite,ln,n,wd,up=.35):
    th=r.rand(n)*2*math.pi; rr=np.sqrt(r.rand(n))*R; px=cx+np.cos(th)*rr*1.15; py=cy+np.sin(th)*rr*.72
    o=np.argsort(-py+r.normal(0,R*.2,n))
    for i in o:
        dx,dy=(px[i]-cx)/R,(py[i]-cy)/R; l=.5-.42*dy-.22*dx+r.normal(0,.10); l=max(0,min(1,l))*depth
        col=mix(dark,lite,l); a=math.atan2(dy-up,dx+r.normal(0,.35))+r.normal(0,.5); L=ln*r.uniform(.6,1.2)
        x.set_source_rgba(col[0],col[1],col[2],.95); x.set_line_width(wd*r.uniform(.7,1.3)); x.move_to(px[i],py[i]); x.line_to(px[i]+math.cos(a)*L,py[i]+math.sin(a)*L); x.stroke()
def trunk(x,r,pts,w0,w1,ca,cb):
    n=len(pts)
    for i in range(n-1):
        t=i/(n-1); w=w0+(w1-w0)*t
        for k in range(-5,6):
            u=k/5; l=.62-.38*u+r.normal(0,.09); col=mix(cb,ca,max(0,min(1,l)))
            x.set_source_rgba(*col,1); x.set_line_width(w/8+.8); x.move_to(pts[i][0]+u*w/2,pts[i][1]); x.line_to(pts[i+1][0]+u*w/2,pts[i+1][1]+1); x.stroke()
def pine(seed):
    r=np.random.RandomState(seed); s,x=surf(CW,CH); lean=r.uniform(-22,22); top=40+r.uniform(0,40)
    P=[(CW/2+lean*(t**1.6)+6*math.sin(t*5+seed),CH-4-(CH-4-top)*t) for t in np.linspace(0,1,26)]
    at=lambda t:P[min(25,int(t*25))]
    start=r.uniform(.46,.58); br=[]
    for i in range(r.randint(50,60)):
        t=start+(1-start)*(i/55)**.95; t=min(.985,t); sd=1 if r.rand()<.5 else -1; env=math.sin(math.pi*min(1,((t-start)/(1-start))*.80+.20))**.8
        L=(52+118*env)*r.uniform(.55,1.08); z=r.uniform(-1,1); br.append((z,t,sd,L*(1-.35*abs(z))))
    br.sort()
    def branch(z,t,sd,L):
        bx,by=at(t); an=r.uniform(-.42,.10)-(t-start)*.55; ex,ey=bx+sd*math.cos(an)*L,by+math.sin(an)*L
        x.set_source_rgba(.24,.18,.14,1); x.set_line_width(3.2*(1.25-t)+1); x.move_to(bx,by); x.curve_to(bx+sd*L*.4,by+8,ex-sd*L*.3,ey+10,ex,ey); x.stroke()
        dep=.62+.38*(z+1)/2
        for q,R_ in((.45,.72),(.72,.9),(1.,1.)):
            if q<.5 and r.rand()<.45: continue
            cx,cy=bx+(ex-bx)*q+r.normal(0,8),by+(ey-by)*q-8+r.normal(0,7); R=R_*r.uniform(15,33)
            clump(x,r,cx,cy+R*.25,R*.95,dep*.45,(.05,.08,.04),(.22,.29,.13),13,70,1.5); clump(x,r,cx,cy,R,dep,(.085,.135,.065),(.50,.58,.27),15,150,1.25)
    back=[b for b in br if b[0]<0]; front=[b for b in br if b[0]>=0]
    for b in back: branch(*b)
    trunk(x,r,P,17+r.uniform(0,5),4,(.60,.44,.33),(.22,.15,.12))
    for _ in range(r.randint(3,8)):
        t=r.uniform(.2,start); bx,by=at(t); sd=r.choice([-1,1]); x.set_source_rgba(.3,.23,.19,1); x.set_line_width(1.6); x.move_to(bx,by); x.line_to(bx+sd*r.uniform(10,28),by-r.uniform(-4,9)); x.stroke()
    for b in front: branch(*b)
    bx,by=at(1); clump(x,r,bx,by+12,26,1,(.085,.135,.065),(.52,.60,.28),14,170,1.25)
    return arr(s,CW,CH)
def broad(seed,dark,lite,flower=None,bot=.30,wid=205):
    r=np.random.RandomState(seed); s,x=surf(CW,CH); P=[(CW/2+5*math.sin(t*4+seed),CH-4-(CH*.62)*t) for t in np.linspace(0,1,20)]
    trunk(x,r,P,30 if not flower else 16,8,(.50,.43,.37),(.20,.16,.14))
    for i in range(9):
        a=r.uniform(-2.6,-.55); x.set_source_rgba(.25,.2,.17,1); x.set_line_width(7); bx,by=P[r.randint(8,18)]; x.move_to(bx,by); x.line_to(bx+math.cos(a)*130,by+math.sin(a)*150); x.stroke()
    cl=[]
    for i in range(120):
        a=r.rand()*2*math.pi; q=math.sqrt(r.rand()); cx=CW/2+math.cos(a)*q*wid; cy=CH*(1-bot)/2+30+math.sin(a)*q*CH*(1-bot)/2*.88; cl.append((r.rand(),cx,cy))
    cl.sort(); top=CH*.05; H=CH*(1-bot)
    for z,cx,cy in cl:
        dep=(.55+.45*z)*(1.05-.45*(cy-top)/H)
        clump(x,r,cx,cy,r.uniform(36,54),dep,dark,lite,7,190,3.4,0)
        if flower:
            for _ in range(60):
                a=r.rand()*6.28; q=math.sqrt(r.rand())*46; l=.78+.22*r.rand(); x.set_source_rgba(*[v*l*(.72+.28*dep) for v in flower],1); x.arc(cx+math.cos(a)*q,cy+math.sin(a)*q*.6-5,r.uniform(2.2,4.2),0,7); x.fill()
    return arr(s,CW,CH)
def pad(a):
    # bleed colour under transparent pixels
    import cv2
    rgb,al=a[...,:3].copy(),a[...,3:]/255; w=al.copy(); acc=rgb*al; cr,cw=acc.copy(),w.copy()
    for k in(2,5,12,30,80): b=cv2.GaussianBlur(acc,(0,0),k); bw=cv2.GaussianBlur(w[...,0],(0,0),k)[...,None]; m=cw<.02; f=np.where(bw>1e-4,b/np.maximum(bw,1e-4),0); cr=np.where(m,f,cr); cw=np.where(m,np.where(bw>1e-3,1,0),cw)
    out=np.where(al>.02,rgb,cr); return np.dstack([np.clip(out,0,255),a[...,3]]).astype(np.uint8)
cells=[pine(s) for s in(3,11,27,41,58)]+[broad(5,(.07,.13,.04),(.46,.60,.22)),broad(9,(.16,.22,.10),(.50,.60,.30),(1,.985,.95),.36,190),broad(21,(.035,.075,.035),(.24,.36,.16),None,.16,170)]
A=np.zeros((CH*2,CW*4,4),np.float32)
for i,a in enumerate(cells): A[(i//4)*CH:(i//4+1)*CH,(i%4)*CW:(i%4+1)*CW]=a
Image.fromarray(np.vstack([np.hstack([pad(c_) for c_ in cells[:4]]),np.hstack([pad(c_) for c_ in cells[4:]])]),'RGBA').save('../../public/course/trees.webp',quality=88,alpha_quality=95,method=6,exact=True)
# azaleas
def azalea(seed,cols):
    r=np.random.RandomState(seed); s,x=surf(512,512)
    cl=sorted([(r.rand(),256+math.cos(a)*q*190,330+math.sin(a)*q*130) for a,q in zip(r.rand(46)*6.283,np.sqrt(r.rand(46)))])
    for i in range(14): x.set_source_rgba(.1,.12,.06,1); x.set_line_width(7); x.move_to(256+r.uniform(-30,30),508); x.line_to(256+r.uniform(-150,150),r.uniform(330,430)); x.stroke()
    for z,cx,cy in cl:
        dep=(.6+.4*z)*(1.15-.5*(cy-200)/260); clump(x,r,cx,cy,r.uniform(40,58),dep,(.05,.10,.04),(.30,.42,.16),10,110,3.5,.2)
        col=cols[r.randint(len(cols))]
        for _ in range(150):
            a=r.rand()*6.28; q=math.sqrt(r.rand())*54; yy=math.sin(a)*q*.75; l=min(1.08,(.62+.5*dep)*(1-.28*yy/54)*r.uniform(.84,1.08)); x.set_source_rgba(*[min(1,v*l) for v in col],1); x.arc(cx+math.cos(a)*q,cy+yy-6,r.uniform(2.6,5),0,7); x.fill()
    return pad(arr(s,512,512))
Z=[azalea(1,[(.97,.36,.62),(.93,.26,.54)]),azalea(2,[(.90,.17,.42),(.82,.12,.40)]),azalea(3,[(1,.97,.96),(1,.86,.91)]),azalea(4,[(1,.60,.72),(.98,.45,.60)])]
Image.fromarray(np.hstack(Z),'RGBA').resize((1024,256),Image.LANCZOS).save('../../public/course/azalea.webp',quality=88,alpha_quality=95,method=6,exact=True)
bg=Image.new('RGB',(2048,2048),(150,185,215)); t=Image.open('../../public/course/trees.webp'); bg.paste(t,(0,0),t); b=bg.resize((1100,1100)); z=Image.open('../../public/course/azalea.webp'); b.paste(z,(40,840),z); b.save('trees_prev.jpg',quality=88)
