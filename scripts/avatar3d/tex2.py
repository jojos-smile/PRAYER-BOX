"""Étape 3 : masques et textures. Voir README.md."""
import os,sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'tex.py')).read())
from matplotlib.path import Path
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
p=pickle.load(open('/tmp/avatar3d/out/pack.pkl','rb'));V0=p['V0'];hv=p['hv'];uvh=p['uvh'];r=p['ranges'][0]
OUT='assets/avatar/'
W_,H_=1024,2048
# raster tête dans son propre repère
def rasterh(at,W,H):
    global uv,tr
    s=max(W,H);uv=uvh*np.array([W/s,H/s]);tr=p['idx'][:r['count']].reshape(-1,3);im,m=raster(at,s);return im[:H,:W],m[:H,:W]
P,m=rasterh(V0[b['vm']],W_,H_)
from scipy.ndimage import distance_transform_edt
i=distance_transform_edt(~m,return_distances=False,return_indices=True);P=P[i[0],i[1]]
x,y,z=P[...,0],P[...,1],P[...,2];ax=np.abs(x)
def sst(a,b,v):t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def poly(pts,u,v,soft):
    """distance signée (px d'une grille) à un polygone 2D"""
    pts=np.array(pts);best=np.full(u.shape,9.)
    for a,c in zip(pts,np.roll(pts,-1,0)):
        d=c-a;t=np.clip(((u-a[0])*d[0]+(v-a[1])*d[1])/(d@d),0,1);best=np.minimum(best,np.hypot(u-a[0]-t*d[0],v-a[1]-t*d[1]))
    ins=Path(pts).contains_points(np.c_[u.ravel(),v.ravel()]).reshape(u.shape);return np.where(ins,best,-best)/soft
def crop(im,W,H,U=(.638,.178,.36,.68)):
    s=im.size[0];return np.array(im.crop((int(U[0]*s),int(U[1]*s),int((U[0]+U[2])*s),int((U[1]+U[3])*s))).resize((W,H),Image.BICUBIC)).astype(float)/255
tx=lambda n:crop(Image.open(f'/tmp/avatar3d/mpfb2/textures/mpfb_{n}.jpg'),W_,H_)
lips=tx('lips');ears=tx('ears');lids=tx('eyelids')
lips*=(z>1.15)
hair_poly=[(1.7,8.02),(1.38,7.97),(1.24,7.90),(1.13,7.77),(1.03,7.6),(.9,7.38),(.8,7.08),(.68,7.06),(.68,7.32),(.58,7.42),(.45,7.42),(.33,7.25),(.3,6.95),(.1,6.72),(-.6,6.7),(-.6,9),(1.7,9)]
rng=np.random.default_rng(3)
def noise(sc,s=0):
    g=np.random.default_rng(s).normal(size=(H_,W_));g=gf(g,sc);return g/g.std()
sc=poly(hair_poly,z,y,1.)
earm=sst(.3,.7,ears)*((ax>.66)&(z<.75)&(z>.2))
sc=np.where(ax>.735+.02,np.minimum(sc,-(ax-.75)),sc) if 0 else sc
scalp=np.clip(.5+sc*2.2,0,1)*(1-earm)      # 0.5 = ligne de cheveux
# barbe
line=np.interp(z,[.6,.8,1.0,1.2,1.33,1.45],[7.1,6.98,6.83,6.73,6.62,6.5])
full=sst(-.02,.10,line-y)*sst(5.95,6.2,y+ (z-1)*.05)*sst(.6,.7,z)
mous=sst(6.62,6.67,y+.35*np.maximum(ax-.18,0))*(1-sst(6.79,6.84,y+.25*ax))*(1-sst(.24,.34,ax))*(z>1.2)
corner=sst(.24,.29,ax)*(1-sst(.36,.42,ax))*(y<6.72)*sst(6.3,6.4,y)*(z>1.15)
goat=np.maximum((1-sst(.17,.27,ax))*(y<6.5)*sst(6.05,6.15,y)*(z>1.1),corner*.9)*1.0
soul=(1-sst(.05,.09,ax))*(y<6.52)*(y>6.4)
notsoul=1-(1-sst(.0,.06,np.abs(ax-.15)))*.7*(y>6.4)*(y<6.5)
full=np.maximum(full*(1-(z>1.33)*(y>6.55)*1.0),0);full=np.maximum(full,goat)
nl=1-sst(.25,.6,lips)
full,mous,goat=[gf(q,7)*nl for q in(full,mous,goat)]
# sourcils : u le long (0 côté nez → 1 tempe), v en travers
bx=np.array([.085,.16,.25,.34,.43,.53]);by=np.array([7.425,7.455,7.485,7.50,7.485,7.42])
bu=np.clip((ax-.085)/(.53-.085),0,1);bv=(y-np.interp(ax,bx,by))/.14*.5+.5
ok=(z>.9)&(ax>.03)&(ax<.60)&(y>7.25)&(y<7.7)
bu=np.where(z>.6,np.clip((ax-.03)/.57,0,1),1);bv=np.where(z>.6,np.clip(bv,0,1),1)
# rides
wr=np.zeros_like(x)
def groove(d,w):return -np.exp(-(d/w)**2)+.35*np.exp(-((np.abs(d)-1.8*w)/w)**2)
for k,yy in enumerate([7.62,7.73,7.84]):
    c=yy+.02*np.sin(ax*9+k)+.012*np.sin(x*23+k*2)-.03*(ax/.4)**2;wr+=groove(y-c,.012)*(1-sst(.3,.5,ax))*(z>1)*(.8+.2*np.sin(x*31+k))
for a in(-.35,-.05,.25):   # pattes d'oie
    dx=ax-.50;dy=y-(7.29+a*.12);d=dy*np.cos(a)-dx*np.sin(a);l=dx*np.cos(a)+dy*np.sin(a);wr+=groove(d+.01*np.sin(l*30),.008)*sst(0,.03,l)*(1-sst(.09,.17,l))*(z>.9)
nlx=np.interp(y,[6.55,6.7,6.85,6.95],[.335,.30,.235,.185]);wr+=1.5*groove(ax-nlx,.017)*sst(6.5,6.62,y)*(1-sst(6.88,6.96,y))*(z>1.15)
wr+=groove(ax-.045-.02*np.sin(y*12),.009)*sst(7.38,7.43,y)*(1-sst(7.52,7.6,y))*(z>1.3)*.9
for q in(.0,.045):
    wr+=.6*groove(y-(7.165-q+.25*(ax-.31)**2*4),.009)*sst(.17,.24,ax)*(1-sst(.4,.48,ax))*(z>1)
wrk=np.clip(.62+.42*gf(wr,1.0),0,1)
# taches de rousseur
fr=np.zeros((H_,W_));zone=np.exp(-((y-7.0)/.24)**2)*(1-sst(.42,.62,ax))*(z>1.0)*(1-sst(.1,.3,lips))
ys,xs=np.where((zone>.05)&m);pick=rng.choice(len(ys),2600,p=zone[ys,xs]/zone[ys,xs].sum())
sz=np.exp(rng.normal(np.log(2.0),.40,len(pick)));am=rng.uniform(.35,1,len(pick))
for c,s,a in zip(pick,sz,am):
    R=int(s*3)+1;y0,x0=ys[c],xs[c];yy,xx=np.mgrid[max(0,y0-R):min(H_,y0+R),max(0,x0-R):min(W_,x0+R)];e=1+.3*np.sin(y0);fr[yy,xx]=np.maximum(fr[yy,xx],a*np.exp(-(((yy-y0)/e)**2+((xx-x0)*e)**2)/(s*s)))
# variation de teint : rougeur
def bl(cx,cy,w,h):return np.exp(-((ax-cx)/w)**2-((y-cy)/h)**2)*(z>.95)
red=.75*bl(.38,6.98,.17,.15)+.65*bl(0,6.95,.13,.10)+.25*bl(0,6.3,.2,.1)+.6*earm+.2*bl(.3,7.3,.2,.1)
red=np.clip(.32+.55*red+.05*noise(6,1)+.05*noise(22,2),0,1)
dark=np.clip(.55*bl(.29,7.18,.16,.055)+.35*bl(.3,7.38,.18,.08)+.35*lids*(z>1)+.10*np.maximum(noise(9,5),0),0,1)
def save(n,chs,size,q=88):
    a=np.stack(chs,-1);a=(np.clip(a,0,1)*255).round().astype(np.uint8);Image.fromarray(a).resize(size,Image.LANCZOS).save(OUT+n,quality=q,subsampling=0);print(n,os.path.getsize(OUT+n)//1000,'ko')
import os
save('masque-pilosite.jpg',[scalp,full,mous],(512,1024),90)
save('masque-visage.jpg',[lips,bu,bv],(1024,2048),92)
save('masque-details.jpg',[wrk,fr,goat],(1024,2048),86)
save('masque-teint.jpg',[red,dark,earm],(512,1024),88)
# bruit répétable : R pores, G mèches (étirées verticalement), B valeur
def tile(shape,sig,seed):
    g=np.random.default_rng(seed).normal(size=shape);g=gf(g,sig,mode='wrap');return g/g.std()
N_=512
por=np.zeros((N_,N_));rg=np.random.default_rng(8)
from scipy.spatial import cKDTree
pts=rg.uniform(0,N_,(2600,2));tr_=cKDTree(pts,boxsize=N_);yy,xx=np.mgrid[0:N_,0:N_];d,_=tr_.query(np.c_[yy.ravel(),xx.ravel()],k=2)
cell=(d[:,1]-d[:,0]).reshape(N_,N_);pore=np.exp(-(d[:,0].reshape(N_,N_)/2.0)**2)
R=.62+.02*np.clip(cell,0,8)-.42*pore+.05*tile((N_,N_),1.5,2)
st=.5+.2*tile((N_,N_),(26,.8),4)+.11*tile((N_,N_),(60,2.6),5)
st=np.argsort(np.argsort(st.ravel())).reshape(N_,N_)/N_**2
# points de racines (pour les coques de cheveux courts) : valeur aléatoire par cellule, pic au centre
B=.5+.2*tile((N_,N_),3,6)+.1*tile((N_,N_),9,7)
save('bruit.png',[R,st,B],(N_,N_))
pts2=rg.uniform(0,N_,(9000,2));k2=cKDTree(pts2,boxsize=N_);d,i2=k2.query(np.c_[yy.ravel(),xx.ravel()]);hgt=rg.uniform(.35,1,9000)
cone=np.clip(1-d/4.2,0,1).reshape(N_,N_);rh=hgt[i2].reshape(N_,N_);ang=rg.uniform(0,1,9000)[i2].reshape(N_,N_)
save('racines.png',[cone,rh,ang],(N_,N_))
# aperçu
prev=np.concatenate([np.stack([scalp,full,mous],-1),np.stack([lips,bu,bv],-1),np.stack([wrk,fr,goat],-1),np.stack([red,dark,earm],-1)],1);Image.fromarray((prev.clip(0,1)*255).astype(np.uint8)).resize((2048,1024)).save('/tmp/avatar3d/out/masks.png')
# repères UV pour grains de beauté / cicatrices
def at(X,Y):
    k=np.argmin((x-X)**2+(y-Y)**2+(z<.8)*9+(~m)*9);return [round(k%W_/W_,4),round(k//W_/H_,4)]
L={'moles':[at(.2,6.78),at(-.36,6.86),at(.44,7.12),at(-.12,6.36),at(.33,6.5)],'scars':[[at(.36,7.60),at(.41,7.40)],[at(-.34,7.02),at(-.50,6.72)],[at(.10,6.42),at(.17,6.24)]]}
json.dump(L,open('/tmp/avatar3d/out/land.json','w')) if 'json' in globals() else open('/tmp/avatar3d/out/land.json','w').write(repr(L).replace("'",'"'));print(L)
