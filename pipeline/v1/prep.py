import cv2,numpy as np,json
from scipy import ndimage as nd
H=704.0; N=2816; R=2*H/N  # 0.5 m raster, x east, z south
lat0,lon0=33.4996,-82.0224; KX=92828.; KY=111319.; F=0.91875
def w(lat,lon): return (lon-lon0)*KX,-(lat-lat0)*KY
g=(np.arange(N)+.5)*R-H; X,Z=np.meshgrid(g,g)
# ---- map mosaic
MP=0.49797/F
V=dict(NW=(33.50357,-82.026063),NE=(33.503571,-82.018738),MW=(33.499452,-82.026061),ME=(33.499452,-82.018738),SW=(33.495452,-82.026061),SE=(33.495452,-82.018738))
rgb=np.zeros((N,N,3),np.float32); best=np.full((N,N),-1e9,np.float32)
for k,(la,lo) in V.items():
    im=cv2.cvtColor(cv2.imread(f'raw/m_{k}.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32)
    cx,cz=w(la,lo); mx=((X-cx)/MP+661.5).astype(np.float32); my=((Z-cz)/MP+480.97).astype(np.float32)
    s=cv2.remap(im,mx,my,cv2.INTER_LINEAR)
    ok=(mx>2)&(mx<1284)&(my>98)&(my<888)|(mx>325)&(mx<1284)&(my>54)&(my<893)
    q=np.where(ok,np.minimum(np.minimum(mx-0,1323-mx),np.minimum(my-50,911-my)),-1e9)
    m=q>best; rgb[m]=s[m]; best[m]=q[m]
cv2.imwrite('mosaic.jpg',cv2.cvtColor(rgb.astype(np.uint8),cv2.COLOR_RGB2BGR)[::2,::2])
# ---- classify
pal={'base':(222,247,192),'fair':(205,234,176),'green':(136,224,190),'bunk':(246,233,198),'water':(170,211,223),'wood':(172,209,158)}
names=list(pal); P=np.array([pal[n] for n in names],np.float32)
d=((rgb[:,:,None,:]-P)**2).sum(-1); cls=d.argmin(-1); dist=np.sqrt(d.min(-1))
bad=(dist>17)|(best<-1e8)
# stipple rough inside fairway colour
bl=cv2.blur(rgb,(9,9)); sd=np.sqrt(np.maximum(cv2.blur(rgb[:,:,2]**2,(9,9))-bl[:,:,2]**2,0))
fb=(cls==1)&~bad
mean_f=cv2.blur(np.where(fb,rgb[:,:,2],0).astype(np.float32),(13,13))/np.maximum(cv2.blur(fb.astype(np.float32),(13,13)),1e-3)
stip=(cls==1)&(mean_f<173.6)
stip=cv2.medianBlur(stip.astype(np.uint8)*255,15)>127
cls[stip&(cls==1)]=0
# tree dots: small wood comps
wood=((cls==5)&~bad).astype(np.uint8)
lab,n,=nd.label(cv2.morphologyEx(wood,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)))
sz=nd.sum(np.ones_like(lab),lab,range(n+1)); com=nd.center_of_mass(np.ones_like(lab),lab,range(1,n+1))
dots=[(round(com[i-1][1]*R-H,1),round(com[i-1][0]*R-H,1)) for i in range(1,n+1) if 12<sz[i]<170]
small=np.isin(lab,[i for i in range(1,n+1) if sz[i]<260]); bad|=cv2.dilate(small.astype(np.uint8),np.ones((5,5)))>0
bad=cv2.dilate(bad.astype(np.uint8),np.ones((3,3)))>0
idx=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); cls=cls[idx[0],idx[1]]
def mask(c,k): return cv2.medianBlur((cls==c).astype(np.uint8)*255,k)>127
M=dict(fair=mask(1,21),green=mask(2,9),bunk=mask(3,7),water=mask(4,7),wood=mask(5,19))
M['fair']|=cv2.dilate(M['green'].astype(np.uint8),cv2.getStructuringElement(2,(13,13)))>0  # apron
print('dots',len(dots),{k:int(v.sum()*R*R) for k,v in M.items()})
def sdf(m):
    a=cv2.distanceTransform(m.astype(np.uint8),2,5)-cv2.distanceTransform((~m).astype(np.uint8),2,5)
    return cv2.GaussianBlur(a*R,(0,0),1.6)
S={k:sdf(v) for k,v in M.items()}
# ---- elevation
Hh=np.zeros((N,N),np.float64); W=np.zeros((N,N))
mxl,myl=-82.0224,33.4996
Q=dict(NW=(-82.03,33.5062),NE=(mxl,33.5062),SW=(-82.03,myl),SE=(mxl,myl))
for k,(lo0,la1) in Q.items():
    lo_=cv2.imread(f'raw/e_{k}_lo.jpg',0).astype(np.float32); hi_=cv2.imread(f'raw/e_{k}_hi.jpg',0).astype(np.float32)
    lon=X/KX+lon0; lat=-Z/KY+lat0
    px=((lon-lo0)/0.0076*1140+150)*F; py=((la1-lat)/0.0066*990+1)*F
    ok=(px>139)&(px<1184)&(py>2.5)&(py<909)
    a=cv2.remap(lo_,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR); b=cv2.remap(hi_,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR)
    za=40+a/255*35; zb=70+b/255*40
    t=np.clip((zb-71.5)/1.8,0,1)            # use hi when above ~72
    z=np.where(ok,za*(1-t)+zb*t,0); Hh+=z; W+=ok
Hh=Hh/np.maximum(W,1); hole=W==0
ix=nd.distance_transform_edt(hole,return_distances=False,return_indices=True); Hh=Hh[ix[0],ix[1]]
Hs=cv2.GaussianBlur(Hh,(0,0),3.2); fine=cv2.GaussianBlur(Hh,(0,0),1.6)
Ht=Hs.copy()
print('elev range',Ht.min(),Ht.max())
np.savez_compressed('stage1.npz',H=Ht.astype(np.float32),rgb=rgb.astype(np.uint8),**{'s_'+k:v.astype(np.float32) for k,v in S.items()},**{'m_'+k:v for k,v in M.items()})
json.dump(dots,open('dots.json','w'))
col=np.zeros((N,N,3),np.uint8); col[:]=(70,120,60)
for k,c in (('wood',(30,60,30)),('fair',(110,180,90)),('green',(170,240,150)),('bunk',(240,235,220)),('water',(50,90,140))): col[M[k]]=c
gx,gz=np.gradient(Ht,R); sh=np.clip(1+(gx*1.5+gz*1.5),.5,1.5)[...,None]
cv2.imwrite('class.jpg',cv2.cvtColor(np.clip(col*sh,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR)[::2,::2])
