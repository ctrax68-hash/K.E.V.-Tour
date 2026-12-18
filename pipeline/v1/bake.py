import cv2,numpy as np,json,math
from scipy import ndimage as nd
from scipy.spatial import cKDTree
rs=np.random.RandomState(12)
d=np.load('stage1.npz'); H0=704.;N=2816;R=.5
H=d['H'].astype(np.float64); S={k:d['s_'+k].astype(np.float32) for k in('fair','green','bunk','water','wood')}; M={k:d['m_'+k] for k in S}
g=(np.arange(N)+.5)*R-H0; X,Z=np.meshgrid(g,g)
# seam repair: remove strip and diffuse
st=np.zeros((N,N),bool); st[:,N//2-12:N//2+12]=1; st[N//2-12:N//2+12,:]=1
W=(~st).astype(np.float32); B=cv2.GaussianBlur((H*W).astype(np.float32),(0,0),9)/cv2.GaussianBlur(W,(0,0),9)
f=cv2.GaussianBlur(st.astype(np.float32),(0,0),4); H=H*(1-f)+B*f
U=.54202
C=dict(NW=(-340,-441.9),NE=(339.9,-442),MW=(-339.9,16.5),ME=(339.9,16.5),SW=(-339.9,461.8),SE=(339.9,461.8))
def p(v,x,y): c=C[v]; return (c[0]+(x-661.5)*U, c[1]+(y-480.97)*U)
HO=[(4,445,'Tea Olive',[p('NE',460,723),p('NE',25,477),p('NW',1100,290)]),
(5,585,'Pink Dogwood',[p('NW',978,228),p('NW',893,738),p('MW',1000,198),p('MW',1100,290)]),
(4,350,'Flowering Peach',[p('MW',1107,401),p('MW',782,148),p('NW',671,862)]),
(3,240,'Flowering Crab Apple',[p('NW',745,801),p('NW',335,830)]),
(4,495,'Magnolia',[p('NW',240,762),p('MW',265,437),p('MW',427,703)]),
(3,180,'Juniper',[p('MW',449,606),p('MW',527,296)]),
(4,450,'Pampas',[p('MW',430,180),p('MW',780,322),p('MW',1127,468)]),
(5,570,'Yellow Jasmine',[p('MW',1295,527),p('NW',1132,865),p('NW',1120,540),p('NW',1062,445)]),
(4,460,'Carolina Cherry',[p('NW',997,290),p('NE',103,711),p('NE',335,743)]),
(4,495,'Camellia',[p('NE',505,793),p('ME',330,375),p('ME',371,762)]),
(4,520,'White Dogwood',[p('ME',618,653),p('SE',280,340),p('SE',73,528)]),
(3,155,'Golden Bell',[p('SW',1287,444),p('SW',1158,668)]),
(5,545,'Azalea',[p('SW',1097,832),p('SW',1095,338),p('SW',857,156),p('SW',749,143)]),
(4,440,'Chinese Fir',[p('MW',738,872),p('SW',1195,115),p('ME',215,887)]),
(5,550,'Firethorn',[p('ME',385,864),p('MW',1180,725),p('MW',742,590)]),
(3,170,'Redbud',[p('MW',712,725),p('MW',588,449)]),
(4,450,'Nandina',[p('MW',610,401),p('MW',1045,553),p('ME',75,615)]),
(4,465,'Holly',[p('ME',160,732),p('ME',195,240),p('NE',360,824)])]
# distance to hole corridors
cor=np.full((N,N),255,np.uint8)
for h in HO: cv2.polylines(cor,[np.array([[(x+H0)/R,(z+H0)/R] for x,z in h[3]],np.int32)],False,0,1)
dc=cv2.distanceTransform(cor,2,5)*R
out=(dc>105)
keep=np.zeros((N,N),bool); keep|=dc<=105
# clubhouse lawn stays open
cl=(X>120)&(X<330)&(Z<-250)&(Z>-470); keep|=cl
wood=np.where(keep,S['wood'],np.minimum(40,np.abs(dc-105)+.5)); 
wood=np.where(cl&(S['wood']<0),S['wood'],wood)
far=dc>115
for k in('fair','green','bunk'): S[k]=np.where(far,np.minimum(S[k],-8),S[k])
S['water']=np.where(dc>150,np.minimum(S['water'],-8),S['water'])
S['wood']=cv2.GaussianBlur(wood.astype(np.float32),(0,0),1.5)
# water surface level: local low, very smooth
wm=S['water']>0
lab,n=nd.label(wm); lvl=H.copy()
for i in range(1,n+1):
    m=lab==i; a=m.sum()*.25
    ys,xs=np.where(m); y0,y1,x0,x1=max(ys.min()-60,0),ys.max()+60,max(xs.min()-60,0),xs.max()+60
    mm=m[y0:y1,x0:x1]; hh=H[y0:y1,x0:x1]
    if (xs.max()-xs.min())*R>130 or a<300:      # creek: follows its bed
        w=mm.astype(np.float32); base=cv2.erode(np.where(mm,hh,999).astype(np.float32),np.ones((25,25)))
        base=np.where(mm,base,0); L=cv2.GaussianBlur(base.astype(np.float32),(0,0),22)/np.maximum(cv2.GaussianBlur(w,(0,0),22),1e-4)+.15
    else: L=np.full(hh.shape,np.percentile(hh[mm],25))
    sd=S['water'][y0:y1,x0:x1]; t=np.clip((sd+2.2)/2.2,0,1); t=t*t*(3-2*t)
    near=cv2.dilate(mm.astype(np.uint8),np.ones((13,13)))>0
    H[y0:y1,x0:x1]=np.where(near,hh*(1-t)+L*t,hh)
    print('water',i,round(a),'lvl',round(float(L[mm].min()),1),round(float(L[mm].max()),1),'at',round(xs.mean()*R-H0),round(ys.mean()*R-H0))
# greens: smooth, limit tilt
gl,gn=nd.label(S['green']>0); Hs=cv2.GaussianBlur(H,(0,0),5.0)
for i in range(1,gn+1):
    m=gl==i
    if m.sum()*.25<150: continue
    ys,xs=np.where(m); y0,y1,x0,x1=max(ys.min()-50,0),ys.max()+50,max(xs.min()-50,0),xs.max()+50
    sl=slice(y0,y1),slice(x0,x1); mm=m[sl]; gy,gx=np.gradient(Hs[sl],R); s=np.hypot(gx,gy)[mm]; s85=np.percentile(s,85)
    k=min(1,.032/s85); mean=Hs[sl][mm].mean(); tgt=mean+(Hs[sl]-mean)*k
    sd=S['green'][sl]; own=cv2.dilate(mm.astype(np.uint8),np.ones((41,41)))>0
    t=np.where(own,np.clip((sd+9)/9,0,1),0); t=t*t*(3-2*t); H[sl]=H[sl]*(1-t)+tgt*t
# bunkers
sb=S['bunk']; t=np.clip(sb/2.6,0,1); H-=.75*t*t*(3-2*t); H+=.22*np.exp(-((sb+.9)/.8)**2)
H=cv2.GaussianBlur(H,(0,0),1.2)
gy,gx=np.gradient(cv2.GaussianBlur(H,(0,0),2),R); slope=np.hypot(gx,gy)
def hat(x,z): i=int((z+H0)/R);j=int((x+H0)/R); return H[i,j]
holes=[]
for i,(par,yd,nm,pts) in enumerate(HO):
    gx_,gz_=pts[-1]; r=np.hypot(X-gx_,Z-gz_); ok=(r<14)&(S['green']>3.6)&(slope<.024)
    if not ok.any(): ok=(r<16)&(S['green']>3)
    c=np.where(ok,r+slope*120,1e9); j=np.unravel_index(c.argmin(),c.shape); pin=(float(X[j]),float(Z[j]))
    tx,tz=pts[0]; tlen=sum(math.dist(a,b) for a,b in zip(pts,pts[1:]))/.9144
    q=[[round(x,1),round(z,1)] for x,z in pts]; q[-1]=[round(pin[0],2),round(pin[1],2)]
    holes.append(dict(n=i+1,par=par,yd=yd,name=nm,p=q)); print(i+1,nm,yd,'map',round(tlen),'drop ft',round((hat(*pin)-hat(tx,tz))*3.28),'pin slope %.1f%%'%(slope[j]*100))
# tees: level pad + keep trees clear along tee shot
for h in holes:
    x,z=h['p'][0]; x2,z2=h['p'][1]; L=math.hypot(x2-x,z2-z); ah=hat(x+(x2-x)/L*22,z+(z2-z)/L*22); up=ah-hat(x,z)>2.5; y=ah+.2 if up else hat(x,z) # a tee built up since the survey
    r=np.hypot(X-x,Z-z); t=np.clip(((22 if up else 10.5)-r)/(11 if up else 4),0,1); t=t*t*(3-2*t); H=H*(1-t)+y*t
clear=np.full((N,N),255,np.uint8)
for h in holes:
    (x,z),(x2,z2)=h['p'][0],h['p'][1]; L=math.hypot(x2-x,z2-z); ux,uz=(x2-x)/L,(z2-z)/L; a=(X-x)*ux+(Z-z)*uz+4; b=-(X-x)*uz+(Z-z)*ux
    qx,qz=np.abs(a)-6.5,np.abs(b)-2.6; box=2.2-(np.hypot(np.maximum(qx,0),np.maximum(qz,0))+np.minimum(np.maximum(qx,qz),0)); S['fair']=np.maximum(S['fair'],box); S['wood']=np.minimum(S['wood'],-box-4)
    cv2.line(clear,(int((x-ux*14+H0)/R),int((z-uz*14+H0)/R)),(int((x+H0)/R),int((z+H0)/R)),0,1)
for h in holes:
    a=[((x+H0)/R,(z+H0)/R) for x,z in h['p']]; cv2.polylines(clear,[np.array(a,np.int32)],False,0,1)
dcl=cv2.distanceTransform(clear,2,5)*R
# ---- trees
def poisson(mask,sp,seed):
    r=np.random.RandomState(seed); ys,xs=np.where(mask[::4,::4]); k=r.permutation(len(xs)); pts=np.c_[xs*4*R-H0,ys*4*R-H0]+r.rand(len(xs),2)*2; pts=pts[k]
    cell={}; o=[]
    for x,z in pts:
        a,b=int(x//sp),int(z//sp); 
        if any((x-u)**2+(z-v)**2<sp*sp for i in(-1,0,1) for j in(-1,0,1) for u,v in cell.get((a+i,b+j),())): continue
        cell.setdefault((a,b),[]).append((x,z)); o.append((x,z))
    return o
sw=S['wood']; ban=(S['water']>-3)|(S['green']>-9)|(S['bunk']>-4)|(dcl<12)
e1=(sw>1.5)&(sw<26)&~ban&(dc<190); e2=(sw>=26)&~ban&(dc<190); e3=(dc>=190)&(dc<330)&(sw>2)
T=[]
for m,sp,s in((e1,6.0,1),(e2,9.5,2),(e3,15,3)):
    for x,z in poisson(m,sp,s): T.append((x,z))
dots=[q for q in json.load(open('dots.json'))]
for x,z in dots:
    i,j=int((z+H0)/R),int((x+H0)/R)
    if 0<i<N and 0<j<N and dc[i,j]<150 and not ban[i,j] : T.append((x,z))
trees=[]
for x,z in T:
    i,j=min(N-1,max(0,int((z+H0)/R))),min(N-1,max(0,int((x+H0)/R))); e=sw[i,j]
    u=rs.rand(); 
    if e<9 and u<.10: ty,h=6,rs.uniform(6,9)       # dogwood
    elif u<.80: ty,h=rs.randint(0,5),rs.uniform(25,37)
    else: ty,h=5 if u<.93 else 7,rs.uniform(14,22)
    trees.append((round(x,1),round(z,1),ty,round(h,1)))
print('trees',len(trees))
# azaleas
P={'12':(holes[11]['p'][-1],40,130),'13g':(holes[12]['p'][-1],55,150),'13':(holes[12]['p'][2],60,90),'13b':((-150,470),75,130),'6':(holes[5]['p'][0],50,60),'16':(holes[15]['p'][-1],50,100),'10':(holes[9]['p'][-1],60,70),'11':(holes[10]['p'][-1],45,40),'2':(holes[1]['p'][-1],60,40),'7':(holes[6]['p'][-1],50,40),'15':(holes[14]['p'][-1],60,60),'5':(holes[4]['p'][-1],50,40),'4':(holes[3]['p'][-1],45,45),'1':(holes[0]['p'][-1],45,30),'8':(holes[7]['p'][-1],45,30),'18':(holes[17]['p'][0],40,30),'9':(holes[8]['p'][-1],40,15),'14':(holes[13]['p'][-1],45,30),'3':(holes[2]['p'][-1],45,30)}
az=[]
band=(sw>-1.5)&(sw<5)&(S['water']<-2)&(S['green']<-6)&(S['bunk']<-2.5)&(dcl>10)
for k,((x,z),r,n) in P.items():
    ys,xs=np.where(band&(np.hypot(X-x,Z-z)<r)); 
    if len(xs)==0: print('no band',k); continue
    for q in rs.choice(len(xs),min(n,len(xs)),False): az.append((round(xs[q]*R-H0,1),round(ys[q]*R-H0,1),int(rs.randint(0,4)),round(rs.uniform(1.6,3.2),1)))
print('azaleas',len(az))
# ---- shadows (sun from WSW, 38 deg)
SN=2048; q=SN/(2*H0); sh=np.zeros((SN,SN),np.float32); el=math.radians(40); ang=math.radians(-28) # shadow heading east, slightly north
dx,dz=math.cos(ang)/math.tan(el),math.sin(ang)/math.tan(el)
lay=np.zeros((SN,SN),np.uint8)
def E(c,ax,a,v): cv2.ellipse(lay,(int(c[0]*16),int(c[1]*16)),(int(ax[0]*16),int(ax[1]*16)),a,0,360,v,-1,cv2.LINE_AA,4)
for x,z,ty,h in trees:
    bx,bz=(x+H0)*q,(z+H0)*q; pine=ty<5
    cv2.line(lay,(int(bx*16),int(bz*16)),(int((bx+dx*h*.6*q)*16),int((bz+dz*h*.6*q)*16)),255,1,cv2.LINE_AA,4)
    r=np.random.RandomState(int(abs(x*7+z*13))%99991)
    for _ in range(9 if pine else 7):
        t=r.uniform(.5,.98) if pine else r.uniform(.3,.95); w=h*(.10 if pine else .22)
        ox,oz=r.normal(0,w*.6),r.normal(0,w*.6); s=w*r.uniform(.35,.6)*q
        E((bx+(dx*h*t+ox)*q,bz+(dz*h*t+oz)*q),(s*1.5,s),math.degrees(ang),255)
for x,z,ty,h in az: E(((x+H0)*q+dx*h*.4*q,(z+H0)*q+dz*h*.4*q),(h*.6*q,h*.45*q),math.degrees(ang),230)
sh=cv2.GaussianBlur(lay,(0,0),.8).astype(np.float32)/255
ao=cv2.resize(np.clip((sw+2)/10,0,1),(SN,SN),interpolation=cv2.INTER_AREA)*.35
shade=np.clip(1-(1-sh*.95)*(1-ao),0,1)
# ---- write
def rs2(a,n): return cv2.resize(a.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA)
def enc(a): return np.clip(rs2(a,SN)/8*127.5+127.5,0,255).round().astype(np.uint8)
o='../../public/course/'
cv2.imwrite(o+'surf.png',np.dstack([enc(S['bunk']),enc(S['green']),enc(S['fair'])]),[cv2.IMWRITE_PNG_COMPRESSION,9])
cv2.imwrite(o+'surf2.png',np.dstack([np.zeros((SN,SN),np.uint8),enc(S['wood']),enc(S['water'])]),[cv2.IMWRITE_PNG_COMPRESSION,9]); cv2.imwrite(o+'shade.webp',(shade*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,72])
HN=1024; h1=rs2(H,HN); lo,hi=44.,106.; v=np.clip((h1-lo)/(hi-lo)*65535,0,65535).round().astype(np.uint32)
cv2.imwrite(o+'height.png',np.dstack([np.zeros_like(v),v&255,v>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
json.dump(dict(half=H0,lo=lo,hi=hi,sun=[-math.cos(ang)*math.cos(el),math.sin(el),-math.sin(ang)*math.cos(el)],holes=holes,trees=[v for t in trees for v in t],az=[v for t in az for v in t]),open(o+'course.json','w'),separators=(',',':'))
cv2.imwrite('shade.jpg',(255-shade*200).astype(np.uint8))
