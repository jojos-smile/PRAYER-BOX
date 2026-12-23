"""Étape 6 : vêtements et chaussures (vetements.bin). Voir README.md.

Chaque modèle est construit au repos, puis accroché au mannequin caché de corps.bin : il suit
ainsi toutes les morphologies. Zones de couleur : 0 tissu, 1 détail contrasté, 2 bouton, 3 tissu ombré.
"""
import os,sys
HERE=os.path.dirname(os.path.abspath(sys.argv[0]))
exec(open(os.path.join(HERE,'build_body.py')).read())
exec(open(os.path.join(HERE,'pack.py')).read().split('# export\n')[1].split("if __name__")[0])
import pickle
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector
b_=pickle.load(open('/tmp/avatar3d/out/body.pkl','rb'));POOL=b_['S'];T_=b_['T'];MQ=b_['MQ'];TIG=MQ[0];SKI=MQ[1]
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
w_arm=wsum(sum([chain('upperarm01.'+s) for s in'LR'],[]))/tot
QBODY=quads('body')[0]
class Corps:
    """Repères et sondes d'un corps au repos."""
    def __init__(s,sex,talon=False):
        s.sex=sex;P=PB[sex].copy();s.M=POOL@PB[sex]
        if talon:s.M=s.M+T_['talons']
        s.P=P;J=lambda n:P[jidx('joint-'+n)].mean(0)
        s.neck=J('neck');s.pelv=J('pelvis')[1];s.knee=J('l-knee')[1];s.ank=J('l-ankle')[1];s.J=J
        s.arm=POOL@w_arm
        t=tri(TIG);k=s.arm[t].mean(1)<.35;s.torso=RayMeshIntersector(trimesh.Trimesh(s.M,t[k],process=False))
        s.skirt=RayMeshIntersector(trimesh.Trimesh(s.M,np.r_[tri(SKI),t[k]],process=False))
        s.body=RayMeshIntersector(trimesh.Trimesh(P,tri(QBODY),process=False))
        s.bt=cKDTree(P[np.unique(QBODY)]);s.bn=vnorm(P,tri(QBODY))[np.unique(QBODY)];s.bp=P[np.unique(QBODY)]
        s.at=s.armt(s.M);s.waist=s.pelv+(1.62 if sex=='male' else 1.45)
        s.anchor=trimesh.Trimesh(s.M,np.r_[t,tri(SKI)],process=False)
        s.anchorT=trimesh.Trimesh(s.M,t,process=False)
    def armt(s,X):
        r=np.where(X[:,0]>0,0,1);g=lambda n:np.array([s.J('l-'+n),s.J('r-'+n)])[r];A,E,H=g('shoulder'),g('elbow'),g('hand')
        t1=((X-A)*(E-A)).sum(1)/((E-A)**2).sum(1);t2=((X-E)*(H-E)).sum(1)/((H-E)**2).sum(1)
        return np.where(t1<1,t1,1+np.clip(t2,0,2))
    def radius(s,I,phi,y,cx=0,cz=.15):
        """Distance de l'axe vertical à la surface, sondée depuis l'extérieur."""
        phi,y=np.broadcast_arrays(phi,y);d=np.c_[np.sin(phi.ravel()),0*phi.ravel(),np.cos(phi.ravel())];o=np.c_[d[:,0]*9+cx,y.ravel(),d[:,2]*9+cz]
        loc,i,_=I.intersects_location(o,-d,multiple_hits=False);r=np.full(phi.size,np.nan);r[i]=9-np.linalg.norm(loc-o[i],axis=1)*1.0;r[i]=np.linalg.norm((loc-np.c_[np.full(len(loc),cx),loc[:,1],np.full(len(loc),cz)])[:,[0,2]],axis=1)
        return r.reshape(phi.shape)
def fill(r):
    """Bouche les trous d'une grille de rayons (lignes = hauteurs)."""
    for a in(r,r.T):
        for l in a:
            k=np.isnan(l)
            if k.any() and not k.all():l[k]=np.interp(np.where(k)[0],np.where(~k)[0],l[~k])
    return r
class Piece:
    """Accumule des morceaux : positions, triangles, zone, découpe, coordonnée latérale."""
    def __init__(s,c):s.c=c;s.P=[];s.B=[];s.T=[];s.z=[];s.cut=[];s.lat=[];s.part=[];s.n=0
    def add(s,P,T,zone=0,cut=None,lat=None,base=None,part='corps',orient=True):
        n=len(P);T=np.asarray(T)
        if orient:   # face visible vers l'extérieur
            a=P[T]-P.mean(0)
            if np.einsum('ij,ij->',a.mean(1),np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]))<0:T=T[:,::-1]
        s.P.append(P);s.B.append(P if base is None else base);s.T.append(np.asarray(T)+s.n);s.part+=[part]*len(T)
        s.z.append(np.broadcast_to(np.asarray(zone,float),n));s.cut.append(np.full(n,-.5) if cut is None else cut);s.lat.append(np.zeros(n) if lat is None else lat);s.n+=n
    def surface(s):
        """Surface déjà posée, pour y appliquer cols, poches et boutons."""
        P=np.concatenate(s.P);T=np.concatenate(s.T);c=np.concatenate(s.cut);k=np.ones(len(T),bool);return RayMeshIntersector(trimesh.Trimesh(P,T[k],process=False)),P,T[k]
def grid(m,n,wrap=False):
    i=np.arange(m-1)[:,None];j=np.arange(n if wrap else n-1)[None];a=i*n+j;b=i*n+(j+1)%n;c=a+n;d=b+n
    return np.stack([np.stack([a,b,d],-1),np.stack([a,d,c],-1)],2).reshape(-1,3)
def thick(P,m,n,t):
    """Donne une épaisseur à une grille : bord replié vers l'arrière."""
    T=grid(m,n);N=vnorm(P,T);r=np.r_[np.arange(n),np.arange(1,m)*n+n-1,(m-1)*n+np.arange(n-2,-1,-1),np.arange(m-2,0,-1)*n]
    P2=np.r_[P,P[r]-N[r]*t];k=len(r);i=np.arange(k);j=(i+1)%k;b=len(P)
    return P2,np.r_[T,np.c_[r[i],r[j],b+j],np.c_[r[i],b+j,b+i]]
def drape(pc,X,Y,h=.035,back=False,t=.05,zone=0,part='corps',surf=None):
    """Pièce appliquée : grille (X,Y) projetée sur la face avant (ou arrière)."""
    I=(surf or pc.surface())[0] if surf is None else surf;m,n=X.shape;s=-1 if back else 1
    o=np.c_[X.ravel(),Y.ravel(),np.full(X.size,9.*s)];loc,i,_=I.intersects_location(o,np.tile([0,0,-s],(X.size,1)),multiple_hits=False)
    z=np.full(X.size,np.nan);z[i]=loc[:,2];z=fill(z.reshape(m,n));from scipy.ndimage import gaussian_filter
    P=np.c_[X.ravel(),Y.ravel(),z.ravel()];N=vnorm(P,grid(m,n));N*=np.sign((N*[0,0,s]).sum(1).mean() or 1);P=P+N*h
    if (vnorm(P,grid(m,n))[:,2]*s).mean()<0:P=P.reshape(m,n,3)[:,::-1].reshape(-1,3)
    pc.add(*thick(P,m,n,t),zone=zone,part=part,orient=False)
def button(pc,x,y,r=.062,I=None,zone=2,part='corps',back=False):
    I=I or pc.surface()[0];s=-1 if back else 1;loc,i,_=I.intersects_location([[x,y,9*s]],[[0,0,-s]],multiple_hits=False)
    if not len(loc):return
    a=np.linspace(0,2*np.pi,12,endpoint=False);R=[(r,0),(r,.028),(r*.75,.04),(r*.6,.03),(0,.03)];P=np.concatenate([np.c_[np.cos(a)*q,np.sin(a)*q,np.full(12,s*h)] for q,h in R])
    pc.add(P+loc[0]+[0,0,.03*s],grid(len(R),12,True),zone=zone,part=part)
def tube(pc,C,r,k=8,zone=1,part='corps',flat=1.):
    C=np.asarray(C,float);t=np.gradient(C,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;u=np.cross(t,[0,1,.01]);u/=np.linalg.norm(u,axis=1,keepdims=True)+1e-9;v=np.cross(t,u)
    a=np.linspace(0,2*np.pi,k,endpoint=False);P=(C[:,None]+r*(np.cos(a)[None,:,None]*u[:,None]+flat*np.sin(a)[None,:,None]*v[:,None])).reshape(-1,3);pc.add(P,grid(len(C),k,True),zone=zone,part=part)

# ------------------------------------------------------------------ tissu tiré du mannequin
def cloth(pc,sel,loose,it=2,levels=1,cut=None,lat=None,hem=None,zone=0,shape=None,rim=.05,relax=None):
    c=pc.c;Q=TIG[sel(c.M[TIG].mean(1),c.arm[TIG].mean(1),c.at[TIG].mean(1))]
    u,i=np.unique(Q,return_inverse=True);S=sp.csr_matrix((np.ones(len(u)),(np.arange(len(u)),u)),(len(u),len(c.M)));q=i.reshape(Q.shape);S=smooth(S,q,it,.5)
    for _ in range(levels):S,q=catmull(S,q)
    B0=S@c.M;w=S@c.arm;at=S@c.at;n=vnorm(B0,tri(q));P=B0+n*loose(B0,w,at)[:,None]
    bd=boundary(q)
    if hem is not None:
        k=bd&(w<.3)&(np.abs(B0[:,1]-hem)<.9);y=P[k,1];tr=cKDTree(P[k][:,[0,2]]);d,j=tr.query(P[:,[0,2]],k=4);dy=(hem-y)[j].mean(1);dy[k]=hem-y;P[:,1]+=dy*np.where(k,1,np.exp(-np.abs(P[:,1]-hem)/.35)*(w<.3))
    if shape is not None:P=shape(P,B0,w,at)
    e_=np.concatenate([q[:,[k,(k+1)%4]] for k in range(4)]);LS=sp.csr_matrix((np.ones(2*len(e_)),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),(len(P),len(P)));LS=sp.diags(1/np.asarray(LS.sum(1)).ravel())@LS
    for _ in range(3):   # jamais sous la peau
        d,j=c.bt.query(P,k=5);nb=c.bn[j].mean(1);nb/=np.linalg.norm(nb,axis=1,keepdims=True)+1e-9;h=((P[:,None]-c.bp[j])*c.bn[j]).sum(2).mean(1);dd=np.maximum(.06-h,0)*(h>-.35)*(d[:,0]<.45);P=P+nb*(np.maximum(dd,LS@(LS@dd)))[:,None]
    if relax is not None:   # lissage sans rétrécissement (Taubin)
        rx=(relax(P)*~bd)[:,None]
        for i in range(60):P=P+(.6 if i%2==0 else -.615)*rx*(LS@P-P)
    cu=np.full(len(P),-.5) if cut is None else np.clip(cut(P,w,at),-.5,.5);la=None if lat is None else lat(P,w,at)
    # ourlet replié vers l'intérieur
    from collections import Counter
    e=[(x[k],x[(k+1)%4]) for x in q for k in range(4)];C=Counter(tuple(sorted(x)) for x in e);be=[x for x in e if C[tuple(sorted(x))]==1];bi=np.unique(np.array(be));m={v:i+len(P) for i,v in enumerate(bi)};n=vnorm(P,tri(q))
    Tq=np.r_[tri(q),np.array([t for a,b in be for t in((b,a,m[a]),(b,m[a],m[b]))])]
    z=zone(P,w,at) if callable(zone) else zone
    ext=lambda v:v if np.ndim(v)==0 else np.r_[v,v[bi]]
    pc.add(np.r_[P,P[bi]-n[bi]*rim*1.6],Tq,zone=ext(z),cut=ext(cu),lat=None if la is None else ext(la),base=np.r_[B0,B0[bi]],orient=False)
    Ti=tri(q);tw=w[Ti].mean(1);mk=lambda k:RayMeshIntersector(trimesh.Trimesh(P,Ti[k],process=False));pc.tronc=mk(tw<.4) if (tw<.4).any() else None;pc.bras=mk(tw>.45) if (tw>.45).any() else None
# ------------------------------------------------------------------ cols
def neckline(c,drop=.3,wide=.0):
    """Hauteur de la ligne de cou selon l'angle (0 devant, π derrière)."""
    back=.30 if c.sex=='male' else .34
    return lambda f:c.neck[1]-drop+(back+drop*.55)*(.5-.5*np.cos(f))**.9+0*wide
def ang(c,P):return np.arctan2(P[:,0],P[:,2]-c.neck[2]+.05)
def neckcut(c,y0,v=None,rmax=1.35,ex=0.):
    def f(P,w,at):
        a=ang(c,P);r=np.hypot(P[:,0],P[:,2]-c.neck[2]);k=P[:,1]-y0(a)-ex-(.16*(.5-.5*np.cos(a))**4 if ex else 0)-np.maximum(r-rmax,0)*3
        if v:
            yv,sl=v;k=np.maximum(k,np.where(P[:,2]>.1,((P[:,1]-yv)*sl-np.abs(P[:,0]))*.8,-1))
        return k
    return f
def neck_r(c,a,y):
    r=c.radius(c.body,a,y,0,c.neck[2]-.05);return fill(r)
def round_edge(pc,y0,cut,w=.09,zone=3):
    """Bord-côte le long d'une encolure ronde."""
    c=pc.c;a=np.linspace(-np.pi,np.pi,73)[:-1];I,_,_=pc.surface();y=y0(a);r=fill(c.radius(I,a[None],y[None]-.05,0,c.neck[2]-.05))[0];rb=neck_r(c,a[None],y[None]+.05)[0];r=np.clip(r,rb+.05,rb+.6)
    from scipy.ndimage import gaussian_filter1d as g1;r=g1(r,2,mode='wrap');R=[(.03,-w-.02),(.055,-.04),(.03,.03),(-.04,.045)]
    P=np.concatenate([np.c_[np.sin(a)*(r+dr),y+dy,np.cos(a)*(r+dr)+c.neck[2]-.05] for dr,dy in R]);pc.add(P,grid(4,72,True),zone=zone,part='col')
def collar(pc,y0,gap=0.,stand=.33,leaf=.52,point=.34,spread=.42,zone=0,flare=.30,fold=True,rad=.07):
    """Col : pied droit, puis tombant replié avec deux pointes. gap = ouverture devant (radians)."""
    c=pc.c;n=81;a=np.linspace(gap,2*np.pi-gap,n);f=np.where(a>np.pi,a-2*np.pi,a);u=np.abs(f)
    yb=y0(f)-.06;st=stand*(1+.12*sst(1.5,3.1,u))*(.82+.18*sst(gap,gap+.7,u));rb=neck_r(c,f[None],yb[None])[0];sc_=1. if c.sex=='male' else .82;leaf*=sc_;point*=sc_;rt=neck_r(c,f[None],(yb+st)[None])[0]
    from scipy.ndimage import gaussian_filter1d as g1;rb=g1(np.maximum(rb,rt)+.10+rad,3,mode='nearest');rt=g1(rt+.09+rad,3,mode='nearest');rb=np.minimum(rb,rt+.10)
    if not fold:
        R=[(rb+.01,yb-.05),(rb+.02,yb+st*.5),(rt,yb+st),(rt-.05,yb+st+.01),(rt-.06,yb+st*.5)];P=np.concatenate([np.c_[np.sin(f)*r,y,np.cos(f)*r+c.neck[2]-.05] for r,y in R]);pc.add(P,grid(5,n),zone=zone,part='col');return
    pt=np.clip(1-(u-gap)/(spread*2.1),0,1);lf=leaf*(.80+.12*sst(2,3.1,u))+point*pt
    R=[(rb-.01,yb),(rt-.02,yb+st)];K=7
    prof=[(rt+.03,yb+st+.035)]+[(rt+.05+(flare*(.55+.55*pt))*(k/K)**1.25,yb+st+.02-lf*(k/K)) for k in range(1,K+1)]
    tw=(gap+.02)*0;L=[]
    for i,(r,y) in enumerate(R+prof):   # les pointes s'écartent vers le bas
        g=f+np.sign(np.pi-a)*.34*max(i-2,0)/K*np.clip(1-(u-gap)/.8,0,1)**1.5;L.append(np.c_[np.sin(g)*r,y,np.cos(g)*r+c.neck[2]-.05])
    L=np.array(L)
    # le tombant repose sur les épaules : on le remonte s'il traverse le vêtement
    P=L.reshape(-1,3);I,VP,VT_=pc.surface();vn=vnorm(VP,VT_);uq=np.unique(VT_);tr=cKDTree(VP[uq])
    for _ in range(5):
        d,j=tr.query(P,k=4);nn=vn[uq][j].mean(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;h=((P[:,None]-VP[uq][j])*vn[uq][j]).sum(2).mean(1);k=np.maximum(.05-h,0)*(d[:,0]<.5);k[:3*n]=0;P=P+nn*k[:,None]
    from scipy.ndimage import gaussian_filter1d as g1_;L0=L;L=P.reshape(len(L),n,3);D=g1_(L-L0,2.5,axis=1,mode='nearest');L=L0+D;P2,T2=thick(L.reshape(-1,3),len(L),n,.035);pc.add(P2,T2,zone=zone,part='col')
def placket(pc,y1,y2,w=.125,n=26,step=None,hidden=False,bz=2,x0=0.,I=None):
    y=np.linspace(y1,y2,n);X=np.array([[x0-w,x0-w*.33,x0+w*.33,x0+w]]*n);I=I or pc.surface()[0];drape(pc,X,np.repeat(y[:,None],4,1),h=.02,t=.04,surf=I)
    if not hidden:
        J=pc.surface()[0]
        for yy in np.arange(y1-.12,y2+.1,-(step or .78)):button(pc,x0,yy,I=J,r=.052)
def cuffs(pc,t0,w=.05,zone=3,length=.10):
    """Poignets : anneau autour de l'avant-bras."""
    c=pc.c
    for s in(1,-1):
        l='l' if s>0 else 'r';E,H,A=c.J(l+'-elbow'),c.J(l+'-hand'),c.J(l+'-shoulder');o=(E,H) if t0>=1 else (A,E);d=o[1]-o[0];L=np.linalg.norm(d);d/=L;p0=o[0]+d*L*(t0-(1 if t0>=1 else 0))
        u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);v=np.cross(d,u);a=np.linspace(0,2*np.pi,28,endpoint=False);dr=np.cos(a)[:,None]*u+np.sin(a)[:,None]*v;I=pc.bras or pc.surface()[0];R=[]
        for q in(-length*L,-length*L*.5,0):
            oo=p0+d*q+dr*.95;loc,i,_=I.intersects_location(oo,-dr,multiple_hits=False);r=np.full(28,np.nan);r[i]=np.linalg.norm(loc-(p0+d*q),axis=1);r[r>.8]=np.nan;R.append(r)
        r=fill(np.array(R));r=np.nanmean(r,0);r=.5*r+.5*r.mean();k=[(-length*L-.02,.0),(-length*L,w),(0,w),(.02,w-.03),(-.05,-.02)]
        P=np.concatenate([p0+d*q+dr*(r+e)[:,None] for q,e in k]);pc.add(P,grid(5,28,True),zone=zone)
def tronc_seul(pc):
    """Surface sans les manches, pour ceinturer la taille."""
    P=np.concatenate(pc.P);T=np.concatenate(pc.T);_,j=cKDTree(pc.c.M).query(P);k=(pc.c.arm[j][T]<.4).all(1)&(np.concatenate(pc.cut)[T]<0).any(1);return RayMeshIntersector(trimesh.Trimesh(P,T[k],process=False))
def belt(pc,y,h=.17,out=.05,zone=1,buckle=True,I=None,tie=False):
    c=pc.c;a=np.linspace(-np.pi,np.pi,97)[:-1];I=I or pc.surface()[0];I=tronc_seul(pc);r=fill(c.radius(I,np.tile(a,(5,1)),y+np.linspace(-h,h,5)[:,None]));r=np.nanmax(r,0)
    from scipy.ndimage import gaussian_filter1d as g1;r=g1(r,2,mode='wrap')+out;R=[(-.05,-h-.01),(0,-h),(.012,0),(0,h),(-.05,h+.01)];P=np.concatenate([np.c_[np.sin(a)*(r+e),np.full(96,y+q),np.cos(a)*(r+e)+.15] for e,q in R]);pc.add(P,grid(5,96,True),zone=zone)
    if buckle:
        J=pc.surface()[0]
        for x0,x1,y0,y1 in((-.21,-.15,-h*1.05,h*1.05),(.15,.21,-h*1.05,h*1.05),(-.21,.21,h*.8,h*1.1),(-.21,.21,-h*1.1,-h*.8)):drape(pc,*np.meshgrid(np.linspace(x0,x1,4),y+np.linspace(y1,y0,3)),h=.03,t=.03,zone=2,surf=J)
    if tie:
        z=.15+r[48]+.05
        for s in(1,-1):
            C=[[s*.02,y,z],[s*.14,y-.30,z+.05],[s*.17,y-.75,z+.05],[s*.24,y-1.25,z+.07]];tube(pc,np.array([np.interp(np.linspace(0,3,14),range(4),np.array(C)[:,k]) for k in range(3)]).T,.055,8,zone,flat=.45)
        tube(pc,[[-.09,y+.02,z+.02],[0,y,z+.05],[.09,y-.02,z+.02]],.10,10,zone)
def flap(pc,x,y,w,h,back=False,I=None,zone=0,point=0.,t=.045):
    X,Y=np.meshgrid(np.linspace(-1,1,9),np.linspace(0,1,5));drape(pc,x+X*w/2,y-Y*h-point*Y*(1-np.abs(X)),h=.03,back=back,t=t,zone=zone,surf=I)

# ------------------------------------------------------------------ hauts
def looseT(c,chest,waist,hip,sleeve,cuff,shoulder=.06):
    def f(B,w,at):
        y=B[:,1];o=shoulder+(chest*sst(c.neck[1]-.6,c.neck[1]-2.0,y)+(waist-chest)*sst(c.waist+1.6,c.waist+.2,y)+(hip-waist)*sst(c.waist,c.pelv-.2,y))
        a=shoulder+.03+(sleeve-.03)*sst(.05,.5,at)+(cuff-sleeve)*sst(1.2,1.9,at);k=sst(.3,.7,w);return o*(1-k)+a*k
    return f
def top(c,sl,hem,loose,cut,levels=1,flare=0.,folds=0.,nf=9,y0=None,drop=None,**k):
    """Haut : tissu du mannequin jusqu'à la taille, puis anneaux jusqu'à un ourlet bien net."""
    pc=Piece(c);y0=y0 or c.waist+.35;sc=lambda P,w,at:np.maximum(cut(P,w,at),np.where(w<.5,y0-P[:,1],-1))
    cloth(pc,lambda C,w,t:((w<=.5)&(C[:,1]>y0-1.0))|((w>.5)&(t<sl)),loose,cut=sc,levels=levels,lat=lambda P,w,at:np.where((w<.5)&(P[:,1]<y0+.45),1.,0.),**k)
    m=max(14,int((y0-hem)/.16));n=120;a=np.linspace(-np.pi,np.pi,n+1)[:-1];A,Y=np.meshgrid(a,y0+.03+(hem-y0-.03)*np.linspace(0,1,m))
    from scipy.ndimage import gaussian_filter as g2
    rc=c.radius(pc.tronc,A,np.maximum(Y,y0-.55));rc=fill(rc);rb=fill(c.radius(c.skirt,A,Y));rs=g2(rb,(1.5,3),mode=('nearest','wrap'))
    ff=np.arange(m*n);lo=loose(np.c_[0*ff,Y.ravel(),0*ff],np.zeros(m*n),np.zeros(m*n)).reshape(m,n);hip=c.pelv-.2;yh=np.argmin(np.abs(Y[:,0]-hip));rs=np.where(Y<hip,np.maximum(rs,rs[yh]),rs)
    t=np.clip((y0-Y)/max(y0-hem,.1),0,1);u=rs+lo+flare*sst(c.waist-.1,min(hem,c.pelv-.3),Y)+folds*np.cos(nf*A)*sst(c.waist-.1,c.pelv-.3,Y);x=sst(y0-.02,y0-.62,Y);R=rc*(1-x)+u*x
    if drop is not None:Y=Y+drop(A)*t**2
    mkp=lambda r:np.c_[np.sin(A).ravel()*r.ravel(),Y.ravel(),np.cos(A).ravel()*r.ravel()+.15];P=mkp(R);B0=mkp(rb);P=np.r_[P,P[-n:]*[.96,1,.96]+[0,.05,.006]];B0=np.r_[B0,B0[-n:]]
    pc.add(P,np.r_[grid(m,n,True),grid(2,n,True)+(m-1)*n],cut=np.clip(cut(P,np.zeros(len(P)),np.zeros(len(P))),-.5,.5),base=B0);return pc
def shirt(c,kind):
    nl=neckline(c,.34);long=kind!='courte';op=kind=='ouvert'
    L={'classique':(.13,.17,.24,.17,.10),'decontractee':(.18,.27,.33,.21,.12),'elegante':(.10,.14,.23,.13,.09),'courte':(.15,.22,.28,.20,.2),'ouvert':(.15,.21,.28,.17,.12)}[kind]
    v=(c.neck[1]-1.42,.40) if op else None;hem=c.pelv-(.55 if kind!='decontractee' else .70)
    sl=1.9 if long else .72
    if kind=='decontractee':sl=1.42
    pc=top(c,sl,hem,looseT(c,*L),neckcut(c,nl,v,1.0,.10),drop=lambda A:.22*np.abs(np.sin(A))**3 if kind!='courte' else 0*A);I=pc.surface()[0]
    placket(pc,(nl(np.zeros(1))[0]-.10) if not op else v[0]-.02,hem+.05,hidden=kind=='elegante',I=I)
    if kind=='elegante':
        for s in(1,-1):
            for k in range(4):   # plastron plissé
                y=np.linspace(c.neck[1]-.75,c.waist+.1,16);x=s*(.24+.13*k);drape(pc,np.stack([np.full(16,x-.05),np.full(16,x+.05)],1),np.stack([y,y],1),h=.018,t=.03,surf=I)
    if kind in('decontractee',):
        for s in(1,-1):flap(pc,s*.78,c.neck[1]-1.75,.62,.68,I=I,point=.08);flap(pc,s*.78,c.neck[1]-1.70,.66,.20,I=I,point=.07,t=.08)
    if kind in('courte',):flap(pc,.78,c.neck[1]-1.75,.60,.66,I=I,point=.06)
    if op:
        collar(pc,nl,gap=.62,stand=.20,leaf=.50,point=.42,spread=.5,flare=.40)
    else:collar(pc,nl,gap=.035,stand=.34 if kind!='elegante' else .40,leaf=.44,point=.34 if kind!='elegante' else .24,spread=.40)
    if long and kind!='decontractee':cuffs(pc,1.9,zone=0,w=.035,length=.17)
    else:cuffs(pc,sl,zone=0,w=.03,length=.13)
    return pc
def jacket(c,kind):
    m=dict(classique=(.24,.26,.35,.20,.13),elegante=(.22,.22,.32,.18,.12),decontractee=(.30,.34,.30,.27,.18),moderne=(.24,.25,.33,.20,.14))[kind]
    hem=c.pelv-(.35 if kind=='decontractee' else 1.15);nl=neckline(c,.40);yn=c.neck[1]
    if kind in('classique','elegante'):
        yb=c.waist+(.35 if kind=='classique' else .15);x_n=.62
        edge=lambda y:np.where(y>yb,.06+(x_n-.06)*np.clip((y-yb)/(yn-.25-yb),0,1.3)**.85,np.clip((yb-.75-y)*.30,-.06,.5)-.0)
        cut=lambda P,w,at:np.maximum(neckcut(c,nl,None,1.0,.14)(P,w,at),np.where((P[:,2]>.1)&(w<.5),(edge(P[:,1])-np.abs(P[:,0]))*np.where(P[:,1]>yb,1,.8),-1))
        pc=top(c,1.97,hem,looseT(c,*m,shoulder=.13),cut,levels=1);I=pc.surface()[0]
        for s in(1,-1):   # revers
            v=np.linspace(0,1,26);y=yb-.05+(yn-.02-yb)*v;e=edge(y)-.03;shawl=kind=='elegante'
            wd=(.52*np.sin(np.clip(v*1.02,0,1)*np.pi*.62)**.8 if shawl else .60*v**.62);
            if not shawl:wd=np.where(v>.80,wd*.62,wd)
            u=np.linspace(0,1,7);X=s*(e[:,None]+wd[:,None]*u);Y=np.repeat(y[:,None],7,1)-(.10*u*(v[:,None]>.80) if not shawl else 0);drape(pc,X,Y,h=.05,t=.07,zone=1 if shawl else 0,part='col',surf=I)
        collar(pc,nl,gap=.72,stand=.30,leaf=.50,point=.12,spread=.35,flare=.34,zone=1 if kind=='elegante' else 0,rad=.13)
        J=pc.surface()[0]
        for k in range(2 if kind=='classique' else 1):button(pc,.0,yb-.01-.72*k,r=.095,I=J)
        for s in(1,-1):flap(pc,s*1.12,c.pelv+.05,.86,.24 if kind=='classique' else .10,I=J)
        flap(pc,.92,yn-1.95,.62,.15,I=J)
    elif kind=='decontractee':
        v=(yn-1.0,.34);pc=top(c,1.93,hem,looseT(c,*m,shoulder=.12),neckcut(c,nl,v,1.0,.12),levels=1);I=pc.surface()[0]
        drape(pc,*np.meshgrid(np.array([-.09,-.03,.03,.09]),np.linspace(v[0]+.05,hem+.05,30)),h=.02,t=.04,zone=3,surf=I)
        drape(pc,*np.meshgrid(np.array([-.028,.028]),np.linspace(v[0]+.05,hem+.05,30)),h=.05,t=.03,zone=2,surf=I)
        collar(pc,nl,gap=.45,stand=.42,fold=False,rad=.12,zone=3);cuffs(pc,1.93,zone=3,w=.02,length=.18);belt(pc,hem+.16,h=.20,out=.0,zone=3,buckle=False)
        for s in(1,-1):
            t=np.linspace(0,1,12);drape(pc,np.stack([s*(.95+.35*t)-.05,s*(.95+.35*t)+.05],1),np.stack([c.waist-.1-.75*t]*2,1),h=.03,t=.04,zone=3,surf=I)
    else:
        pc=top(c,1.97,hem,looseT(c,*m,shoulder=.12),neckcut(c,neckline(c,.32),None,1.0,.12),levels=1);I=pc.surface()[0];placket(pc,yn-.42,hem+.05,w=.14,step=.92,I=I);collar(pc,neckline(c,.32),gap=.06,stand=.44,fold=False,rad=.12)
        for s in(1,-1):flap(pc,s*.88,yn-1.95,.64,.62,I=I);flap(pc,s*1.05,c.pelv+.45,.80,.80,I=I)
    return pc
def blouse(c,kind):
    if kind=='classique':
        nl=neckline(c,.55);pc=top(c,.62,c.pelv-.45,looseT(c,.12,.17,.22,.15,.1),neckcut(c,nl));round_edge(pc,nl,None);cuffs(pc,.62,zone=3,w=.015,length=.07)
    elif kind=='elegant':
        nl=neckline(c,.42);v=(c.neck[1]-1.32,.46)
        pc=top(c,1.45,c.pelv-.55,lambda B,w,at:looseT(c,.12,.07,.20,.17,.1)(B,w,at)+.24*sst(.95,1.45,at)*sst(.3,.7,w),neckcut(c,nl,v),flare=.16,folds=.05,nf=10);belt(pc,c.waist-.02,h=.10,out=.02,zone=3,buckle=False,tie=True)
    elif kind=='chemisier':
        nl=neckline(c,.36);pc=top(c,1.9,c.pelv-.55,lambda B,w,at:looseT(c,.15,.21,.28,.20,.24)(B,w,at)+.10*np.exp(-((at-1.55)/.25)**2)*sst(.3,.7,w),neckcut(c,nl,None,1.0,.10));placket(pc,nl(np.zeros(1))[0]-.1,c.pelv-.5,w=.10,step=.62);collar(pc,nl,gap=.04,stand=.28,leaf=.40,point=.26,spread=.5,flare=.32);cuffs(pc,1.9,zone=0,w=.0,length=.17)
    elif kind=='long':
        nl=neckline(c,.40);pc=top(c,1.93,c.pelv-.5,looseT(c,.10,.13,.19,.11,.08),neckcut(c,nl));round_edge(pc,nl,None);cuffs(pc,1.93,zone=3,w=.012,length=.10)
    else:
        nl=neckline(c,.62);pc=top(c,.86,c.pelv-.75,looseT(c,.24,.36,.38,.27,.27),neckcut(c,nl));round_edge(pc,nl,None);cuffs(pc,.86,zone=3,w=.02,length=.07);flap(pc,.70,c.neck[1]-1.95,.52,.56)
    return pc
# ------------------------------------------------------------------ bas
def pants(c,o,crease=False,waistband=True,beltz=False,draw=False,cuff=0.,stripe=False,end=.10,pockets=True):
    """o : ampleur (hanches, cuisse, genou, bas)."""
    pc=Piece(c);y0=c.waist-.28;h,t,k,a=o
    def loose(B,w,at):
        y=B[:,1];return h+(t-h)*sst(c.pelv-.3,c.pelv-1.6,y)+(k-t)*sst(c.pelv-1.6,c.knee,y)+(a-k)*sst(c.knee,c.ank+.4,y)
    legx=lambda y:np.interp(y,[c.ank,c.knee,c.pelv-1],[c.J('l-ankle')[0],c.J('l-knee')[0],c.J('l-upper-leg')[0]*1.05])
    def sh(P,B,w,at):
        P=P.copy();s=np.sign(B[:,0]);k=sst(c.pelv-.75,c.pelv-1.5,P[:,1]);
        # jambes larges : chacune reste de son côté
        x=np.abs(P[:,0])*np.where(np.sign(P[:,0])==s,1,-1);P[:,0]=s*np.where(k>0,np.maximum(x,.035*k+(1-k)*x),x)
        lx=legx(P[:,1]);an=np.arctan2(P[:,0]*s-lx,P[:,2]-.2);low=sst(c.knee+.5,c.ank,P[:,1])
        ph=np.arctan2(P[:,0]*s-lx,P[:,2]-.2);rr=np.hypot(P[:,0]*s-lx,P[:,2]-.2);yr=c.ank+.62
        for sd in(1,-1):
            k_=(s==sd)&(np.abs(P[:,1]-yr)<.16);lo_=(s==sd)&(P[:,1]<yr);o=np.argsort(ph[k_]);xx,yy=ph[k_][o],rr[k_][o];yy=np.convolve(np.r_[yy[-2:],yy,yy[:2]],np.ones(5)/5,'valid');R_=np.interp(ph[lo_],xx,yy,period=2*np.pi)*(1+.10*(yr-P[lo_,1])*(a>.17))
            P[lo_,0]=sd*(lx[lo_]+np.sin(ph[lo_])*R_);P[lo_,2]=.2+np.cos(ph[lo_])*R_
        # cassure du tissu au-dessus de la chaussure, tombé souple
        P[:,2]+=.05*np.sin((P[:,1]-c.ank)*5.2)*np.exp(-np.maximum(P[:,1]-c.ank-.1,0)/.55)*np.cos(an)
        if a>.3:
            r=1+low*.05*np.cos(5*an+s);P[:,0]=s*(lx+(P[:,0]*s-lx)*r);P[:,2]=.2+(P[:,2]-.2)*r;P[:,0]=s*np.maximum(P[:,0]*s,.03)
        if crease:
            e=np.exp(-((P[:,0]*s-lx)/.10)**2)*sst(c.pelv-.4,c.pelv-1.2,P[:,1]);P[:,2]+=np.sign(P[:,2]-.2)*e*.055
        return P
    cloth(pc,lambda C,w,q:(w<=.5)&(C[:,1]<y0+.1)&(C[:,1]>c.ank+end-.42),loose,it=3,levels=1,shape=sh,relax=lambda P:sst(c.ank+.5,c.ank+1.,P[:,1])*sst(c.pelv-1.1,c.pelv-1.7,P[:,1])*(1-.8*crease*np.exp(-((np.abs(P[:,0])-legx(P[:,1]))/.16)**2)),cut=lambda P,w,at:c.ank+end-P[:,1],lat=lambda P,w,at:np.clip((np.abs(P[:,0])-legx(P[:,1]))*.8,-1,1))
    P=pc.P[0];P=P[P[:,1]>c.ank+end-.02];yb=c.ank+end
    I=pc.surface()[0]
    if waistband:belt(pc,y0+.02,h=.15,out=.015,zone=1 if beltz else 0,buckle=beltz,I=I)
    if draw:
        for s in(1,-1):tube(pc,[[s*.03,y0,1.0+.55],[s*.10,y0-.35,1.0+.55],[s*.12,y0-.75,1.0+.52]],.028,6,zone=2)
        q=pc.P[-1],pc.P[-2]
        for i in(-1,-2):
            X=pc.P[i];loc,j,_=I.intersects_location(np.c_[X[:,:2],np.full(len(X),9.)],np.tile([0,0,-1.],(len(X),1)),multiple_hits=False);z=np.full(len(X),1.4);z[j]=loc[:,2];cz=X[:,2]-X[:,2].mean();X[:,2]=z.mean()*0+np.maximum(z,0)+.05+np.clip(cz,-.03,.03);pc.B[i]=X
    if pockets:
        for s in(1,-1):
            t_=np.linspace(0,1,12);x=s*(1.02+.42*t_);y=y0-.2-.85*t_**1.2;drape(pc,np.stack([x-.02,x+.02],1),np.stack([y,y],1),h=.018,t=.03,zone=3,surf=I)
            flap(pc,s*.82,y0-1.0,.72,.055,back=True,I=I,zone=3)
        y=np.linspace(y0-.15,y0-1.15,12);drape(pc,np.stack([np.full(12,.0)+.13*(1-sst(.7,1,np.linspace(0,1,12))),np.full(12,.03)+.13*(1-sst(.7,1,np.linspace(0,1,12)))],1),np.stack([y,y],1),h=.015,t=.02,zone=3,surf=I)
    if cuff or stripe:
        for s in(1,-1):
            lx=legx(np.array([c.ank]))[0]
            if cuff:
                a_=np.linspace(0,2*np.pi,40,endpoint=False);rr=[]
                q=P[(np.sign(P[:,0])==s)&(P[:,1]<yb+.5)];cx,cz=q[:,0].mean(),q[:,2].mean();an=np.arctan2(q[:,0]-cx,q[:,2]-cz);r=np.hypot(q[:,0]-cx,q[:,2]-cz)
                r=np.array([np.max(r[np.abs((an-x+np.pi)%(2*np.pi)-np.pi)<.25],initial=.5) for x in a_]);R=[(-.02,cuff),(.035,cuff-.02),(.045,.02),(.02,-.03),(-.05,0.)]
                pc.add(np.concatenate([np.c_[cx+np.sin(a_)*(r+e),np.full(40,yb+q_),cz+np.cos(a_)*(r+e)] for e,q_ in R]),grid(5,40,True),zone=0)
            if stripe:
                y=np.linspace(y0-.2,yb+.05,60);dirn=np.tile([-s,0,0.],(60,1));out=[]
                for dz in(-.045,.045):
                    loc,i,_=I.intersects_location(np.c_[np.full(60,6.*s),y,np.full(60,.2+dz)],dirn,multiple_hits=False);x=np.full(60,np.nan);x[i]=loc[:,0];x=fill(x[None].copy())[0];out.append(np.c_[x+s*.022,y,np.full(60,.2+dz)])
                X=np.stack(out if s<0 else out[::-1],1).reshape(-1,3);pc.add(X,grid(60,2),zone=1)
    return pc
def skirt_loft(pc,y0,y1,flare,folds=0.,nf=11,start=.02,ease=.07,zone=0,seed=0,hipfold=0.,m=46,n=144):
    """Jupe : anneaux du bassin à l'ourlet, évasés, avec de vrais plis."""
    c=pc.c;a=np.linspace(-np.pi,np.pi,n+1)[:-1];y=y0+(y1-y0)*np.linspace(0,1,m);A,Y=np.meshgrid(a,y);r=fill(c.radius(c.skirt,A,Y))
    from scipy.ndimage import gaussian_filter as g2;rb=r.copy();r=g2(r,(1.2,3),mode=('nearest','wrap'))
    hip=c.pelv-.35;yh=np.argmin(np.abs(y-hip));r=np.where(Y<hip,np.maximum(r,r[yh]*1.0-0*.02),r);t=np.clip((hip+1.2-Y)/(hip+1.2-y1),0,1);r=r+start+(ease-start)*sst(y0,y0-.9,Y)+flare*t**1.15
    rg=np.random.default_rng(seed);ph=rg.uniform(-.5,.5,3);w=np.cos(nf*A+ph[0]+.5*np.sin(2*A+ph[1]))+.45*np.cos((nf*2-3)*A+ph[2]);r=r+w*folds*(hipfold+(1-hipfold)*t**.9)+0
    B0=np.c_[np.sin(A).ravel()*rb.ravel(),Y.ravel(),np.cos(A).ravel()*rb.ravel()+.15]
    P=np.c_[np.sin(A).ravel()*r.ravel(),Y.ravel(),np.cos(A).ravel()*r.ravel()+.15]
    d=np.minimum(np.cos(nf*A.ravel()),0)*0
    P2=np.r_[P,P[-n:]*[.96,1,.96]+[0,.03,.006]];pc.add(P2,np.r_[grid(m,n,True),grid(2,n,True)+(m-1)*n],zone=zone,base=np.r_[B0,B0[-n:]]);return r
def robe(c,sl,W,loose,cut,flare,y1,folds,nf,seed=0,m=58,n=144):
    """Robe d'un seul tenant : buste du mannequin, puis jupe raccordée sous la poitrine."""
    pc=Piece(c);y0=W+.30;sc=lambda P,w,at:np.maximum(cut(P,w,at),np.where(w<.5,y0-P[:,1],-1));cloth(pc,lambda C,w,t:((w<=.5)&(C[:,1]>y0-1.0))|((w>.5)&(t<sl)),loose,cut=sc,lat=lambda P,w,at:np.where((w<.5)&(P[:,1]<y0+.45),1.,0.))
    from scipy.ndimage import gaussian_filter as g2
    a=np.linspace(-np.pi,np.pi,n+1)[:-1];A,Y=np.meshgrid(a,y0+.03+(y1-y0-.03)*np.linspace(0,1,m)**1.1);rc=fill(c.radius(pc.tronc,A,np.maximum(Y,y0-.5)));rb=fill(c.radius(c.skirt,A,Y));r=g2(rb,(1.2,3),mode=('nearest','wrap'))
    hip=c.pelv-.35;yh=np.argmin(np.abs(Y[:,0]-hip));r=np.where(Y<hip,np.maximum(r,r[yh]),r);t=np.clip((W-.1-Y)/(W-.1-y1),0,1);r=r+.06+.04*sst(W,W-.9,Y)+flare*t**1.1
    rg=np.random.default_rng(seed);ph=rg.uniform(-.5,.5,3);w=np.cos(nf*A+ph[0]+.5*np.sin(2*A+ph[1]))+.45*np.cos((nf*2-3)*A+ph[2]);r=r+w*folds*t**.75;x=sst(y0-.02,y0-.40,Y);r=rc*(1-x)+r*x
    mk=lambda r:np.c_[np.sin(A).ravel()*r.ravel(),Y.ravel(),np.cos(A).ravel()*r.ravel()+.15];P=mk(r);B0=mk(rb);P=np.r_[P,P[-n:]*[.96,1,.96]+[0,.05,.006]];pc.add(P,np.r_[grid(m,n,True),grid(2,n,True)+(m-1)*n],base=np.r_[B0,B0[-n:]]);return pc
def skirt(c):
    pc=Piece(c);skirt_loft(pc,c.waist,c.ank+.35,.85,.075,12,ease=.10,hipfold=.12);belt(pc,c.waist-.02,h=.17,out=.02,zone=3,buckle=False);return pc
def dress(c,kind):
    W=c.waist+.05
    P_=dict(florale=(.95,c.ank+1.55,.10,11),fleurie=(.75,c.ank+2.1,.09,9),unie=(.50,c.knee-1.05,.035,8),longue=(1.05,c.ank+.12,.11,13),moderne=(.10,c.ank+1.9,.0,6))[kind]
    nl=neckline(c,dict(florale=.42,fleurie=.60,unie=.55,longue=.42,moderne=.10)[kind]);v={'florale':(c.neck[1]-1.38,.48),'longue':(c.neck[1]-1.20,.44)}.get(kind)
    sl=dict(florale=.74,fleurie=.66,unie=1.35,longue=1.92,moderne=1.92)[kind];lo=looseT(c,.10,.06,.06,.15,.10)
    l2=lambda B,w,at:lo(B,w,at)+(.26*sst(.25,.74,at)*sst(.3,.7,w) if kind=='florale' else .10*np.exp(-((at-.45)/.2)**2)*sst(.3,.7,w) if kind=='fleurie' else .22*sst(1.2,1.9,at)*sst(.3,.7,w) if kind=='longue' else 0)
    pc=robe(c,sl,W,l2,neckcut(c,nl,v),*P_,seed=len(kind))
    if kind in('florale','longue'):belt(pc,W-.02,h=.13,out=.03,zone=3,buckle=False,tie=kind=='florale')
    if kind=='unie':belt(pc,W-.02,h=.11,out=.03,zone=1,buckle=True)
    if kind=='fleurie':belt(pc,W-.02,h=.07,out=.02,zone=0,buckle=False)
    if kind=='moderne':belt(pc,W-.02,h=.03,out=.0,zone=0,buckle=False)
    if kind=='moderne':collar(pc,nl,gap=.0,stand=.40,fold=False,rad=.02)
    elif not v:round_edge(pc,nl,None,w=.06,zone=0)
    if kind!='florale':cuffs(pc,sl,zone=0,w=.02 if kind!='longue' else .0,length=.06 if sl<1.5 else .12)
    return pc
# ------------------------------------------------------------------ chaussures
def shoe(c,kind):
    pc=Piece(c);hl=kind in('talons','aiguilles');spo=kind in('baskets','running')
    for s in(1,-1):
        M=c.M[np.unique(TIG)];F=M[(M[:,0]*s>0)&(M[:,1]<c.ank+.25)];L_=c.P[np.unique(QBODY)];
        zmin,zmax=F[:,2].min(),F[:,2].max();toe=F[F[:,2]>zmax-.5][:,0].mean();heel=F[F[:,2]<zmin+.5][:,0].mean();n=61;K=19
        e_=.10 if not spo else .13;z0,z1=zmin-e_,zmax+dict(derby=.16,elegant=.34,baskets=.14,running=.16,talons=.24,aiguilles=.40,plates=.15,mocassin=.18)[kind]
        t=(1-np.cos(np.linspace(0,np.pi,n)))/2;t=.5*t+.5*np.linspace(0,1,n)*1.0;t=(t-t[0])/(t[-1]-t[0]);z=z0+(z1-z0)*t;L=z1-z0;cx=np.interp(z,[zmin,zmax],[heel,toe])
        fw=np.array([np.ptp(F[np.abs(F[:,2]-q)<.32][:,0]) if (np.abs(F[:,2]-q)<.32).sum()>3 else np.nan for q in z]);fw=np.nanmax(fw[(t>.55)])/2;fh=np.nanmin(F[:,1])
        fl=np.array([F[np.abs(F[:,2]-q)<.3][:,1].min() if (np.abs(F[:,2]-q)<.3).any() else np.nan for q in z]);fl=fill(fl[None])[0];from scipy.ndimage import gaussian_filter1d as g1;fl=g1(fl,3) if hl else np.full(n,fh)
        poi=dict(derby=.72,elegant=1.0,baskets=.78,running=.80,talons=1.05,aiguilles=1.45,plates=.72,mocassin=.66)[kind]
        BF=L_[(L_[:,0]*s>0)&(L_[:,1]<c.ank-.05)] if not hl else F;ex=lambda sd:np.array([np.max((BF[k,0]-np.interp(BF[k,2],z,cx))*sd,initial=.1) if (k:=np.abs(BF[:,2]-q)<.16).any() else .1 for q in z]);wl,wr=g1(ex(-1),2)+.05,g1(ex(1),2)+.05
        prof=np.interp(t,[0,.08,.25,.45,.68,.8,.9,1],[.70,.76,.74,.80,1.06,1.0,.80,.42]);end=np.sqrt(np.clip(1-((.13-np.minimum(t,.13))/.13)**2,0,1));tz=np.clip((t-.70)/.30,0,1);tipf=np.clip(1-tz**(2.2/poi if poi<1 else 1.7),0,1)**(.5 if poi<1 else .72)
        w=(fw+.05)*np.interp(t,[0,.08,.25,.45,.68,1],[.72,.78,.76,.84,1.05,1.05])*end*tipf+.004;wl=np.maximum(w,np.minimum(wl*end,w+.22)*np.where(t<.72,1,0));wr=np.maximum(w,np.minimum(wr*end,w+.22)*np.where(t<.72,1,0));wl,wr=g1(wl,1.5)*end**.2,g1(wr,1.5)*end**.2;cx=cx+s*-.03*tz
        # hauteur du dessus : bout, cou-de-pied, tige
        top_=np.array([np.nan if not (np.abs(F[:,2]-q)<.22).any() else F[np.abs(F[:,2]-q)<.22][:,1].max() for q in z]);h=np.interp(t,[0,.3,.42,.52,.62,.74,.86,.95,1],[1.5,1.5,1.35,1.02,.80,.60,.46,.36,.14])
        if hl:h=np.interp(t,[0,.3,.45,.58,.68,.78,.9,1],[1.25,1.15,1.0,.80,.62,.48,.36,.10])
        so=dict(derby=.11,elegant=.09,baskets=.21,running=.26,talons=.05,aiguilles=.05,plates=.07,mocassin=.10)[kind]
        a=np.linspace(0,np.pi,K);p=.62 if not hl else .7;V=[]
        for i in range(n):
            q=np.where(t[i]<.5,.75,1);wt=np.where(np.cos(a)>0,wr[i],wl[i])*(1-.18*(t[i]<.5)*np.sin(a)**3);sq=np.sign(np.cos(a))*np.abs(np.cos(a))**.8
            V.append(np.c_[cx[i]+wt*sq*(1+.06*np.sin(2*a)**2),fl[i]+h[i]*np.sin(a)**p,np.full(K,z[i])])
        V=np.array(V);yy=V[...,1]-fl[:,None];V[...,2]+=np.clip(yy-.25,0,1.2)*(.24 if not hl else .30)*np.clip(1-t/.34,0,1)[:,None]
        # ligne d'ouverture (au-dessus : découpé)
        op=dict(derby=([0,.12,.30,.42,.50,1],[.92,.86,.72,.95,1.4,3]),elegant=([0,.12,.30,.42,.50,1],[.90,.84,.68,.92,1.4,3]),baskets=([0,.12,.30,.42,.50,1],[1.02,.94,.80,1.05,1.5,3]),running=([0,.1,.30,.42,.50,1],[1.12,.98,.80,1.05,1.5,3]),mocassin=([0,.12,.32,.45,.54,1],[.82,.76,.62,.74,1.4,3]),plates=([0,.12,.35,.62,.70,.76,1],[.62,.55,.34,.30,.36,3,3]),talons=([0,.12,.35,.62,.72,.78,1],[.68,.60,.36,.32,.38,3,3]),aiguilles=([0,.12,.35,.62,.72,.78,1],[.72,.62,.34,.30,.38,3,3]))[kind]
        c_=np.interp(t,*op);cut=np.clip((yy-c_[:,None]),-.5,.5);z_=np.zeros((n,K))
        if kind=='derby':z_[np.argmin(np.abs(t-.80))]=3.
        if spo:
            V[...,0]+=(V[...,0]-cx[:,None])*.04;z_=np.where(t[:,None]>.86,1.,np.where((t[:,None]<.10)&(yy>.2),1.,0)) if kind=='running' else z_
        # toe cap : léger relief
        if kind in('derby','elegant'):
            k=sst(.79,.80,t)[:,None];N=vnorm(V.reshape(-1,3),grid(n,K)).reshape(n,K,3);N*=np.sign((N[n//2,K//2]*[0,1,0]).sum());V=V+N*k[...,None]*.014
        G=grid(n,K);pc.add(V.reshape(-1,3),G,zone=z_.ravel(),cut=cut.ravel())
        # bout refermé, légèrement bombé
        E=V[-1];ce=np.array([E[:,0].mean(),fl[-1],z1]);X=np.array([E,ce+(E-ce)*[.7,.8,1]+[0,0,.02],ce+(E-ce)*[.3,.4,1]+[0,0,.03],np.tile(ce+[0,0,.03],(K,1))]);X=X.reshape(-1,3);TT=grid(4,K);Q_=X[TT];pc.add(X,TT if np.cross(Q_[:,1]-Q_[:,0],Q_[:,2]-Q_[:,0])[:,2].sum()>0 else TT[:,::-1],zone=float(z_[-1,0]==1),orient=False)
        # liseré de l'ouverture
        rim_=[]
        for i in range(n):
            if c_[i]<yy[i].max():
                for side in(0,1):
                    r=range(K//2+1) if side==0 else range(K-1,K//2-1,-1);r=list(r);v=yy[i][r];j=np.searchsorted(v,c_[i]);
                    if 0<j<len(r):
                        f=(c_[i]-v[j-1])/(v[j]-v[j-1]+1e-9);rim_.append((side,i,V[i,r[j-1]]*(1-f)+V[i,r[j]]*f))
        L0=[x[2] for x in rim_ if x[0]==0];R0=[x[2] for x in rim_ if x[0]==1]
        if L0:
            ring=np.array(L0+R0[::-1]);ring=np.r_[ring,ring[:1]];ring=np.array([g1(np.r_[ring[:-1]]*1.0,1,axis=0,mode='wrap')])[0];ring=np.r_[ring,ring[:1]];tube(pc,ring,.028 if not spo else .06,7,zone=0 if not spo else 3)
        # semelle
        ol=np.r_[np.c_[cx-wl,z],np.c_[cx+wr,z][::-1]];m=len(ol);tg_=np.roll(ol,-2,0)-np.roll(ol,2,0);nn_=np.c_[-tg_[:,1],tg_[:,0]];nn_/=np.linalg.norm(nn_,axis=1,keepdims=True)+1e-9;nn_=g1(nn_,1.5,axis=0,mode='wrap');nn_*=np.sign(((ol-ol.mean(0))*nn_).sum());ol=ol+nn_*.035;fy=np.r_[fl,fl[::-1]]
        if hl:
            R=[(0,.03),(.0,-.01),(-.02,-so)];S_=[np.c_[cxx,fy+d,zz] for (g,d) in R for cxx,zz in[(ol[:,0]+(np.r_[cx,cx[::-1]]-ol[:,0])*(-g*2+.02),ol[:,1])]]
        else:
            tz_=np.r_[t,t[::-1]];up=(.05 if not spo else .10+.05*sst(.75,1,tz_)+.06*sst(.2,0,tz_));fla=(.0,.035 if spo else .02,.0,-.10);S_=[np.c_[np.r_[cx,cx[::-1]]+(ol[:,0]-np.r_[cx,cx[::-1]])*(1+g),fy+d,ol[:,1]] for g,d in((fla[0]-.03,up),(fla[1]*.6,up-.02),(fla[1],-so*.5),(fla[0],-so+(.10*sst(.78,1,tz_))))]
        S_=np.array(S_);nr=len(S_);bot=np.c_[np.r_[cx,cx[::-1]],S_[-1][:,1],ol[:,1]];S2=np.r_[S_.reshape(-1,3),bot];pc.add(S2,grid(nr+1,m,True),zone=1)
        gnd=(fl.min()-so)
        if hl:   # talon
            r_=dict(talons=(.42,.20),aiguilles=(.40,.075))[kind];a_=np.linspace(0,2*np.pi,24,endpoint=False);zc=z0+.42;H=[]
            for q in np.linspace(0,1,12):
                r=r_[1]+(r_[0]-r_[1])*(1-q)**2.4;yt=np.interp(zc,z,fl)-.02;y=yt+(gnd-yt)*q;H.append(np.c_[np.interp(zc,z,cx)+np.cos(a_)*r*.92,np.where(q<.05,np.interp(zc-.10*0+np.sin(a_)*r,z,fl)-.01,y),zc-.06*q+np.sin(a_)*r*(1.12-.12*q)])
            H.append(np.tile(H[-1].mean(0),(24,1)));pc.add(np.array(H).reshape(-1,3),grid(13,24,True),zone=0)
        elif not spo and kind!='plates':   # talon bas
            k=[i for i in range(m) if ol[i,1]<z0+.30*L];o=ol[k];cc=np.array([np.interp(o[:,1],z,cx)]).T;b0=fh-so;hh=.20 if kind!='elegant' else .22;R=[(1.0,b0+.01),(.98,b0-hh),(.0,b0-hh)];P=np.array([np.c_[cc[:,0]+(o[:,0]-cc[:,0])*g,np.full(len(o),y),o[:,1]] for g,y in R]);
            pc.add(P.reshape(-1,3),grid(3,len(o),True),zone=1)
        # laçage, brides
        def on(zq,x):   # point sur le dessus
            i=np.interp(zq,z,np.arange(n));i0=int(i);v=V[i0]*(1-(i-i0))+V[min(i0+1,n-1)]*(i-i0);o=np.argsort(v[:,0]);return np.array([np.interp(x,v[o,0],v[o,0]),np.interp(x,v[o,0],v[o,1]),zq])
        if kind in('derby','elegant','baskets','running'):
            r0,r1,nb=(.50,.66,5) if spo else(.51,.63,4);ww=.24 if spo else .16
            for q in np.linspace(r0,r1,nb):
                zq=z0+L*q;cc=np.interp(zq,z,cx);X=np.linspace(-ww,ww,9);C=np.array([on(zq+.05*np.sign(1)*(x/ww)*.6,cc+x) for x in X])+[0,.035,.01];tube(pc,C,.030 if spo else .022,6,zone=2,flat=.7)
            for sd in(1,-1):
                qs=np.linspace(r0-.02,r1+.02,10);X=[];
                for q in qs:
                    zq=z0+L*q;cc=np.interp(zq,z,cx);X+= [on(zq,cc+sd*(ww-.02))+[0,.022,0],on(zq,cc+sd*(ww+.13))+[0,.018,0]]
                X=np.array(X);Tt=grid(10,2);X2,T2=thick(X if vnorm(X,Tt)[:,1].mean()>0 else X.reshape(10,2,3)[:,::-1].reshape(-1,3),10,2,.03);pc.add(X2,T2,zone=0,orient=False)
        if kind=='mocassin':
            for qa,qb,hh_,zn in((.55,.66,.03,0),(.585,.625,.05,3)):
                qs=np.linspace(qa,qb,4);X=[]
                for q in qs:
                    zq=z0+L*q;cc=np.interp(zq,z,cx);ww=np.interp(zq,z,w)*.93;X+=[on(zq,cc+x)+[0,hh_,0] for x in np.linspace(-ww,ww,13)]
                X=np.array(X);Tt=grid(4,13);X=X if vnorm(X,Tt)[:,1].mean()>0 else X.reshape(4,13,3)[:,::-1].reshape(-1,3);pc.add(*thick(X,4,13,.03),zone=zn,orient=False)
        if kind=='plates':
            zq=z0+L*.765;cc=np.interp(zq,z,cx);p0=on(zq,cc)+[0,.05,.02]
            for sd in(1,-1):tube(pc,[p0,p0+[sd*.08,.05,.0],p0+[sd*.17,.03,.01],p0+[sd*.12,-.02,.04],p0+[0,.0,.02]],.026,6,zone=0)
            tube(pc,[p0-[.03,0,0],p0+[.03,.01,0]],.045,8,zone=0)
        if kind=='aiguilles':   # bride de cheville
            A=c.J(('l' if s>0 else 'r')+'-ankle')+[0,.42,0];B=c.P[np.unique(QBODY)];B=B[(B[:,0]*s>0)&(np.abs(B[:,1]-A[1])<.16)];cc=B.mean(0);a_=np.linspace(0,2*np.pi,33);an=np.arctan2(B[:,0]-cc[0],B[:,2]-cc[2]);r=np.hypot(B[:,0]-cc[0],B[:,2]-cc[2]);r=np.array([r[np.abs((an-x+np.pi)%(2*np.pi)-np.pi)<.4].mean() for x in a_]);r=g1(r,2,mode='wrap');tube(pc,np.c_[cc[0]+np.sin(a_)*(r+.03),np.full(33,A[1]),cc[2]+np.cos(a_)*(r+.03)],.045,7,zone=0,flat=.45)
            yb_=np.linspace(fl[0]+.55,A[1]+.05,8);zb=cc[2]-np.interp(np.pi,a_,r)-.05;zq=np.interp(yb_,[fl[0]+.55,A[1]],[V[3,K//2,2]-.0,zb]);xq=np.interp(yb_,[fl[0]+.55,A[1]],[V[3,K//2,0],cc[0]]);tube(pc,np.c_[xq,yb_,zq],.05,8,zone=0)
    return pc
# ------------------------------------------------------------------ catalogue
H,F,FT=Corps('male'),Corps('female'),Corps('female',True)
CAT={}
for k in('classique','decontractee','elegante','courte','ouvert'):CAT['h-chemise-'+k]=lambda k=k:shirt(H,k)
for k in('classique','elegante','decontractee','moderne'):CAT['h-veste-'+k]=lambda k=k:jacket(H,k)
CAT.update({'h-bas-costume':lambda:pants(H,(.12,.16,.19,.20),crease=True,beltz=True),'h-bas-droit':lambda:pants(H,(.11,.15,.18,.21)),'h-bas-decontracte':lambda:pants(H,(.13,.20,.18,.12),cuff=.24,end=.28),
 'h-bas-elegant':lambda:pants(H,(.10,.12,.14,.14),crease=True,stripe=True,pockets=False),'h-bas-ample':lambda:pants(H,(.18,.30,.36,.36),draw=True,pockets=True)})
for k in('derby','elegant','baskets','running'):CAT['h-chaussures-'+k]=lambda k=k:shoe(H,k)
for k in('florale','fleurie','unie','longue','moderne'):CAT['f-robe-'+k]=lambda k=k:dress(F,k)
for k in('classique','elegant','chemisier','long','decontracte'):CAT['f-haut-'+k]=lambda k=k:blouse(F,k)
CAT.update({'f-bas-large':lambda:pants(F,(.12,.30,.44,.52),crease=True,pockets=False),'f-bas-droit':lambda:pants(F,(.11,.17,.23,.26)),'f-bas-fluide':lambda:pants(F,(.17,.30,.36,.38),draw=True,pockets=False),'f-bas-costume':lambda:pants(F,(.12,.18,.22,.24),crease=True,beltz=True),'f-bas-jupe':lambda:skirt(F)})
for k in('talons','aiguilles'):CAT['f-chaussures-'+k]=lambda k=k:shoe(FT,k)
for k in('plates','baskets','mocassin'):CAT['f-chaussures-'+k]=lambda k=k:shoe(F,k)
def ao(c,P,T):
    body=c.P if c is not FT else c.P;V_=np.r_[P,body];Tt=np.r_[T,tri(QBODY)+len(P)];I=RayMeshIntersector(trimesh.Trimesh(V_,Tt,process=False));N=vnorm(P,T);rng=np.random.default_rng(1);K=48;d=rng.normal(size=(K,3));d/=np.linalg.norm(d,axis=1,keepdims=True);o=np.zeros(len(P))
    for k in range(K):
        dd=N+d[k]*.98;dd/=np.linalg.norm(dd,axis=1,keepdims=True)+1e-9;loc,i,_=I.intersects_location(P+N*.02,dd,multiple_hits=False);h=np.zeros(len(P));h[i]=np.clip(1-np.linalg.norm(loc-P[i],axis=1)/3,0,1);o+=1-h
    return o/K
B_=Bin();B_.h['q']=1/Q;B_.h['pieces']={}
def bary(tri_,p):
    a,b,c=tri_[:,0],tri_[:,1],tri_[:,2];return trimesh.triangles.points_to_barycentric(np.stack([a,b,c],1),p)
def closest(A,X,k=14):
    """Point le plus proche, parmi les triangles voisins."""
    t=cKDTree(A.triangles_center);j=t.query(X,k=k)[1];best=np.full(len(X),1e9);pt=np.zeros_like(X);fi=np.zeros(len(X),int)
    for m in range(k):
        q=trimesh.triangles.closest_point(A.vertices[A.faces[j[:,m]]],X);d=np.linalg.norm(q-X,axis=1);b=d<best-1e-9;best[b]=d[b];pt[b]=q[b];fi[b]=j[b,m]
    return pt,fi
only=sys.argv[1:]
for name,f in CAT.items():
    if only and not any(o in name for o in only):continue
    pc=f();c=pc.c;P=np.concatenate(pc.P);Bp=np.concatenate(pc.B);T=np.concatenate(pc.T);z=np.concatenate(pc.z);cut=np.concatenate(pc.cut);lat=np.concatenate(pc.lat);part=np.array(pc.part)
    if '-bas-' in name:   # la taille est toujours sous le haut : rien ne doit pouvoir dépasser
        k_=P[T][:,:,1].min(1)<c.pelv+.25;T=T[k_];part=part[k_] if len(part)==len(k_) else part
    k=(cut[T]<=0).any(1);T,part=T[k],part[k];full=(cut[T]>-.02).any(1)
    # ordre : tissu porteur d'ombre, tissu découpé, col
    o=np.argsort((part=='col')*2+full,kind='stable');T,part,full=T[o],part[o],full[o];u,T=np.unique(T,return_inverse=True);T=T.reshape(-1,3);P,Bp,z,cut,lat=P[u],Bp[u],z[u],cut[u],lat[u]
    A=c.anchor if ('jupe' in name or 'robe' in name) else c.anchorT;pt,fi=closest(A,Bp);tr=A.faces[fi];w=np.clip(bary(A.vertices[tr],pt),0,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255);off=P-np.einsum('ij,ijk->ik',w8/w8.sum(1,keepdims=True),A.vertices[tr])
    aux=np.c_[ao(c,P,T)*255,z*80,(np.clip(cut,-.5,.5)+.5)*255,(lat*.5+.5)*255].clip(0,255).round().astype(np.uint8)
    if np.isnan(P).any():print('NaN',name)
    B_.h['pieces'][name]=dict(n=len(P),idx=B_.add(T.astype(np.uint16)),ombre=int(((part!='col')&~full).sum()*3),corps=int((part!='col').sum()*3),anchor=B_.add(tr.astype(np.uint16)),weight=B_.add(w8.astype(np.uint8)),off=B_.add(q16(off)),aux=B_.add(aux))
    print(name,len(P),len(T))
if not only:B_.save('assets/avatar/vetements.bin')
