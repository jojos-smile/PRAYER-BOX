"""Étape 5 : coiffures (cheveux.bin). Voir README.md."""
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(sys.argv[0])))
import pickle,numpy as np,json,struct
from scipy.spatial import cKDTree
from PIL import Image
b=pickle.load(open('/tmp/avatar3d/out/body.pkl','rb'));p=pickle.load(open('/tmp/avatar3d/out/pack.pkl','rb'))
R=b['R']['female'];idx=p['idx'];vm=b['vm'];rg={r['name']:r for r in p['ranges']};uvh=p['uvh']
def tr(n):r=rg[n];return idx[r['start']:r['start']+r['count']].reshape(-1,3)
Th=tr('tete');Tc=np.r_[Th,tr('corps')]
# les cheveux longs passent par-dessus les vêtements : on heurte le mannequin, un peu épaissi
_g=b['MQ'][0];_m=np.r_[_g[:,[0,1,2]],_g[:,[0,2,3]]]
eyeY=6.77
C=np.array([0,eyeY+.12,.40])
mask=np.array(Image.open('assets/avatar/masque-pilosite.jpg')).astype(float)[...,0]/255
def smask(uv):q=(np.clip(uv,0,.999)*[512,1024]).astype(int);return mask[q[:,1],q[:,0]]
rng=np.random.default_rng(5)
def sample(T,n,uv=True):
    a=R[vm[T]];ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1);k=rng.choice(len(T),n,p=ar/ar.sum());r=rng.random((n,2));f=r.sum(1)>1;r[f]=1-r[f];w=np.c_[1-r.sum(1),r]
    N=VN[vm[T[k]]];return (a[k]*w[...,None]).sum(1),(lambda q:q/np.linalg.norm(q,axis=1,keepdims=True))((N*w[...,None]).sum(1)),(uvh[T[k]]*w[...,None]).sum(1)
t=np.r_[vm[Tc],_m];VN=np.zeros_like(R);fn=np.cross(R[t[:,1]]-R[t[:,0]],R[t[:,2]]-R[t[:,0]])
for k in range(3):np.add.at(VN,t[:,k],fn)
VN/=np.maximum(np.linalg.norm(VN,axis=1,keepdims=True),1e-9)
# surface de collision (sans oreilles : on lisse en ignorant l'intérieur)
Sp,Sn,Su=sample(Tc,110000);_vm=vm;vm=np.arange(len(R));_uv=uvh;uvh=np.zeros((len(R),2));Mp,Mn,_u=sample(_m,60000);vm=_vm;uvh=_uv
Sp=np.r_[Sp,Mp+Mn*.17];Sn=np.r_[Sn,Mn];ST=cKDTree(Sp)
def dist(P):
    d,k=ST.query(P,k=6);v=((P[:,None]-Sp[k])*Sn[k]).sum(2).mean(1);n=Sn[k].mean(1);return v,n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
def push(P,m):
    for _ in range(2):
        v,n=dist(P);P=P+n*np.maximum(m-v,0)[:,None]*(v>-.8)[:,None]
    return P
Rp,Rn,Ru=sample(Th,60000);ms=smask(Ru)
def roots(n,th=.5,cond=None):
    ok=ms>th
    if cond is not None:ok&=cond(Rp)
    i=np.where(ok)[0];P=Rp[i]
    # échantillonnage régulier (farthest-ish par tirages)
    rad=np.sqrt(9.0/n)*.55;o=rng.permutation(len(i));t=cKDTree(P);taken=np.zeros(len(i),bool);out=[]
    for scale in(1,.8,.62,.45,.3):
        for j in o:
            if len(out)>=n:break
            if taken[j]:continue
            out.append(j);taken[t.query_ball_point(P[j],rad*scale)]=True
        if len(out)>=n:break
        taken[:]=False
        for j in out:taken[t.query_ball_point(P[j],rad*scale*.75)]=True
    k=np.array(out);return P[k],Rn[i][k]
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Mesh:
    def __init__(s):s.T=[];s.P=[];s.N=[];s.U=[];s.I=[];s.n=0
    def ribbons(s,L,N,W,rnd,ao,taper=.35):
        """L: liste de clés (n,K,3) ; N normales (n,K,3) ; W largeurs (n,)"""
        n,K=L[0].shape[:2];out=[]
        for X in L:
            T=nz(np.gradient(X,axis=1));B=nz(np.cross(T,N));v=np.linspace(0,1,K);w=W[:,None]*(1-(1-taper)*v**2.5)*np.minimum(1,.55+v*4)
            out.append(np.stack([X-B*w[...,None]/2,X+B*w[...,None]/2],2).reshape(n,-1,3))
        v=np.broadcast_to(np.linspace(0,1,K)[None,:,None],(n,K,2));u=np.broadcast_to(np.array([0,1.])[None,None],(n,K,2))
        U=np.stack([u,v,np.broadcast_to(rnd[:,None,None],(n,K,2)),np.broadcast_to(ao[...,None],(n,K,2))],-1).reshape(n,-1,4)
        B=nz(np.cross(nz(np.gradient(L[1],axis=1)),N));NN=nz(np.stack([N-B*.45,N+B*.45],2)).reshape(n,-1,3)
        k=np.arange(K-1)*2;q=np.stack([k,k+1,k+2,k+1,k+3,k+2],1).ravel();I=(np.arange(n)[:,None]*2*K+q[None]).ravel()+s.n
        s.P.append(np.stack(out).reshape(len(L),-1,3));s.N.append(NN.reshape(-1,3));s.U.append(U.reshape(-1,4));s.I.append(I);s.T.append(np.repeat(nz(np.gradient(L[1],axis=1)),2,axis=1).reshape(-1,3));s.n+=n*2*K
    def tubes(s,L,N,rad,rnd,ao,sides=5):
        """L clés (n,K,3), rad (n,K)"""
        n,K=L[0].shape[:2];a=np.arange(sides)/sides*2*np.pi;out=[];nn=None
        for i,X in enumerate(L):
            T=nz(np.gradient(X,axis=1));B=nz(np.cross(T,N));M=np.cross(B,T);d=B[:,:,None]*np.cos(a)[None,None,:,None]+M[:,:,None]*np.sin(a)[None,None,:,None]
            out.append((X[:,:,None]+d*rad[:,:,None,None]).reshape(n,-1,3))
            if i==1:nn=d.reshape(-1,3)
        U=np.stack(np.broadcast_arrays(((a/2/np.pi)*2%1)[None,None],np.linspace(0,1,K)[None,:,None],rnd[:,None,None],ao[...,None]*(.72+.28*(np.sin(a)*.5+.5))[None,None]),-1).reshape(-1,4)
        q=[]
        for k in range(K-1):
            for j in range(sides):
                e=k*sides+j;f=k*sides+(j+1)%sides;q+=[e,f,e+sides,f,f+sides,e+sides]
        I=(np.arange(n)[:,None]*sides*K+np.array(q)[None]).ravel()+s.n
        s.P.append(np.stack(out).reshape(len(L),-1,3));s.N.append(nn);s.U.append(U);s.I.append(I);s.T.append(np.repeat(nz(np.gradient(L[1],axis=1)).reshape(-1,3),sides,axis=0));s.n+=n*K*sides
    def cat(s):return np.concatenate(s.P,1),np.concatenate(s.N),np.concatenate(s.U),np.concatenate(s.I),np.concatenate(s.T)
LEN=[.55,1.,1.65]
def fall(P,N,length,vol,K=15,part=0.,back=.35,stiff=.62,front=None,seed=0,lift=.10):
    """mèches qui partent de la raie puis tombent"""
    n=len(P);r=np.random.default_rng(seed);j=r.normal(size=(n,3))*.10
    side=np.sign(P[:,0]-part);side[side==0]=1
    up=ss(-.3,1.1,P[:,1]-C[1]);fr=ss(.25,.9,P[:,2]-C[2])
    d=nz(N*(.45+.9*vol)[...,None] if np.ndim(vol) else N*(.45+.9*vol)+np.stack([side*(.55*up+.2),np.zeros(n)-.1,-back*(.6+fr)],1)+j)
    X=np.zeros((n,K,3));X[:,0]=P-N*.02;st=length/(K-1);m0=lift*(.35+1.5*vol)*(.35+.9*up)+r.random(n)*.05*(1+vol)
    q=X[:,0].copy()
    for k in range(1,K):
        t=k/(K-1);g=np.zeros((n,3));g[:,1]=-1
        # contourne le visage : tant que la mèche est devant, elle s'écarte sur le côté
        inface=ss(.35,.7,q[:,2]-C[2])*(1-ss(.62,.80,np.abs(q[:,0])))*(q[:,1]>eyeY-1.2)
        g[:,0]+=side*inface*1.5;g[:,2]-=inface*.6;g[:,0]-=np.sign(q[:,0])*ss(.72,1.0,np.abs(q[:,0]))*.45*(1-min(1,vol if np.ndim(vol)==0 else .5)*.6)*(q[:,1]<eyeY+.3)
        low=1-ss(eyeY-1.75,eyeY-1.05,q[:,1]);g[:,2]+=low*np.where(P[:,2]+q[:,2]*1.2>.75,.75,-.22);g[:,0]-=low*np.sign(q[:,0])*ss(.45,.95,np.abs(q[:,0]))*1.6
        d=nz(d*stiff+nz(g)*(1-stiff)+j*.02)
        q=q+d*st[:,None];q=push(q,(m0*(.5+.5*np.minimum(1,t*3))));X[:,k]=q
        d=nz(q-X[:,k-1])
    # lissage
    for _ in range(3):X[:,1:-1]=.25*X[:,:-2]+.5*X[:,1:-1]+.25*X[:,2:]
    return X
def nrm(X,N0,k=.75):
    ax=X-np.array([0,0,C[2]-.1]);ax[...,1]=np.where(X[...,1]>C[1],X[...,1]-C[1],(X[...,1]-C[1])*.06);r=nz(ax);return nz(r*k+(1-k)*N0[:,None])
def wave(X,N,amp,freq,rnd,start=.15):
    K=X.shape[1];T=nz(np.gradient(X,axis=1));B=nz(np.cross(T,N));s=np.r_[0,np.cumsum(np.ones(K-1))]/(K-1)
    L=np.linalg.norm(np.diff(X,axis=1),axis=2).sum(1);ph=rnd[:,None]*6.283+s[None]*L[:,None]*freq;a=amp*ss(start*.3,start+.25,s)[None]
    return X+N*(np.sin(ph)*a)[...,None]+B*(np.cos(ph)*a*.8)[...,None]
def resample(X,K2):
    n,K=X.shape[:2];s=np.linspace(0,K-1,K2);i=np.minimum(s.astype(int),K-2);f=(s-i)[None,:,None];
    # catmull-rom
    g=lambda k:X[:,np.clip(k,0,K-1)];p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
    return .5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3)
STY={}
def keys(fn):return [fn(LEN[0],.5),fn(LEN[1],.5),fn(LEN[2],.5),fn(1.,1.)]
def aoOf(P,K,lo=.55):
    up=ss(-.5,1.0,P[:,1]-C[1]);v=np.linspace(0,1,K);return np.clip((lo+(1-lo)*up)[:,None]*(.62+.38*ss(0,.25,v))[None],0,1)
def loose(name,n,L0,width,K=15,w_amp=0,w_freq=0,K2=None,part=0.,vol=1.,seed=1,stiff=.62,back=.35,fringe=False,lvar=.18,layered=0.,lift=.10):
    P,N=roots(n);rnd=rng.random(n);r=np.random.default_rng(seed);up=ss(-.4,1.1,P[:,1]-C[1]);lv=(1+r.normal(size=n)*lvar*.5)*(1-layered*(1-up)*.0)
    # la pointe doit arriver à la même hauteur : longueur selon la hauteur de la racine
    base=np.maximum(L0+(P[:,1]-(C[1]-.7))*.95,.3)
    M=Mesh();W=width*(.75+.5*r.random(n));K2=K2 or K
    def f(l,v):
        X=fall(P,N,(base+(l-1)*L0)*lv,v*vol,K,part,back,stiff,seed=seed,lift=lift)
        if K2!=K:X=resample(X,K2)
        if w_amp:X=wave(X,nrm(X,N),w_amp*(.7+.6*v)*(.8+.4*r.random()*0),w_freq,rnd)
        return X
    k=keys(f);NN=nrm(k[1],N);M.ribbons(k,NN,W,rnd,aoOf(P,K2));return M
def braid3(M,path,N,rad,rnd,ao,pitch):
    """tresse à trois brins autour de chemins (clés)"""
    n,K=path[0].shape[:2]
    for s in range(3):
        L=[]
        for X in path:
            T=nz(np.gradient(X,axis=1));B=nz(np.cross(T,N));l=np.r_['1',np.zeros((n,1)),np.cumsum(np.linalg.norm(np.diff(path[1],axis=1),axis=2),1)];ph=l/pitch*2*np.pi+s*2*np.pi/3
            L.append(X+B*(np.sin(ph)*rad)[...,None]+np.cross(B,T)*(np.sin(2*ph)*rad*.5)[...,None])
        M.tubes(L,N,rad*.72,(rnd+s*.31)%1,ao,4)
# --- coiffures
def st_tresses():
    n=78;P,N=roots(n,.55);rnd=rng.random(n);L0=2.3;base=np.maximum(L0+(P[:,1]-(C[1]-.7))*.9,.5)*(1+rng.normal(size=n)*.04);M=Mesh();K2=34
    f=lambda l,v:resample(fall(P,N,base+(l-1)*L0,v*.75,16,0.,.35,.60,seed=3,lift=.12),K2)
    k=keys(f);NN=nrm(k[1],N);rad=np.full((n,K2),.047)*(1-.45*np.linspace(0,1,K2)[None]**3);braid3(M,k,NN,rad,rnd,aoOf(P,K2,.6),.26);return M
def scalp_path(a,b_,K,m):
    X=np.linspace(0,1,K)[:,None]*(b_-a)+a;X=C+nz(X-C)*1.0
    X=push(C+nz(X-C)*.75,m) if 0 else X
    # projection sur le crâne par rayon depuis le centre
    d,k=RT.query(nz(X-C),k=5);return (Rp[k].mean(1)),(nz(Rn[k].mean(1)))
RT=cKDTree(nz(Rp-C))
def st_nattes():
    M=Mesh();rows=[];K=54
    xs=np.linspace(-.62,.62,9);X0=[];N0=[];tail=[]
    for x in xs:
        # du front à la nuque, en arcs parallèles
        th=np.linspace(np.radians(36+6*abs(x)),np.radians(192-8*abs(x)),30);yz=np.stack([np.sin(th),np.cos(th)],1);lat=np.sin(x*1.45)
        dirv=np.c_[np.full(30,lat)*(1-.25*ss(.6,1,np.linspace(0,1,30))),yz[:,0]*np.sqrt(1-lat**2),yz[:,1]*np.sqrt(1-lat**2)]
        d,k=RT.query(nz(dirv),k=9);Q=Rp[k].mean(1);Nn=nz(Rn[k].mean(1));ok=smask(Ru[k[:,0]])>.5;i0=np.argmax(ok);i1=len(ok)-np.argmax(ok[::-1])
        Q,Nn=Q[i0:i1],Nn[i0:i1];s=resample(Q[None],34)[0];nn=nz(resample(Nn[None],34)[0]);X0.append(s+nn*.02);N0.append(nn)
    X0=np.array(X0);N0=np.array(N0);n=len(X0);E=X0[:,-1];En=N0[:,-1]
    def f(l,v):
        t=fall(E,En,np.full(n,1.25)*l**1.4,.25,12,0.,.1,.35,seed=4,lift=.05);t=resample(t,K-34+1)[:,1:];return np.concatenate([X0*1.0+N0*(.012+.03*(v-.5)),t+En[:,None]*.02],1)
    k=keys(f);NN=np.concatenate([N0,nrm(k[1][:,34:],En)],1);rad=np.r_[np.full(34,.075),np.linspace(.07,.035,K-34)][None].repeat(n,0);rad[:,:4]*=np.array([.35,.6,.8,.95]);braid3(M,[resample(x,96) for x in k],nz(resample(NN,96)),resample(rad[...,None],96)[...,0],rng.random(n),np.full((n,96),.95),.34);return M
def gather(G,n,width,K=16,m0=.045,seed=6):
    """cheveux tirés vers un point G"""
    P,N=roots(n,.40);r=np.random.default_rng(seed);g=nz(G-C)
    def f(l,v):
        a=nz(P-C);w=np.linspace(0,1,K)**.9;ca=np.clip((a*g).sum(1),-1,1);om=np.arccos(ca);so=np.maximum(np.sin(om),1e-3)
        S=(np.sin((1-w)[None]*om[:,None])/so[:,None])[...,None]*a[:,None]+(np.sin(w[None]*om[:,None])/so[:,None])[...,None]*g
        d,k=RT.query(nz(S.reshape(-1,3)),k=8);Q=Rp[k].mean(1).reshape(n,K,3);Nn=nz(Rn[k].mean(1)).reshape(n,K,3)
        h=(m0*(.4+1.6*v)*(.5+r.random(n)*0+.6*rn1))[:,None]*np.sin(np.minimum(w*1.4,1)*np.pi/2)[None]+.03*ss(.8,1,w)[None]
        X=Q+Nn*h[...,None]
        for _ in range(2):X[:,1:-1]=.25*X[:,:-2]+.5*X[:,1:-1]+.25*X[:,2:]
        f.N=Nn;return X
    rn1=r.random(n);k=keys(f);f(1,.5);M=Mesh();M.ribbons(k,f.N,width*(.7+.6*r.random(n)),r.random(n),np.full((n,K),.9)*(.7+.3*np.linspace(0,1,K)[None]*0+.3*ss(0,.2,np.linspace(0,1,K)))[...],.6);return M
def st_chignon():
    G=C+nz(np.array([0,.62,-.78]))*1.28;M=gather(G,520,.16);d,k=RT.query(nz(G-C),k=20);base=Rp[k].mean(0);ax=nz(nz(G-C)*.8+np.array([0,.3,0]))
    # chignon : écheveaux enroulés sur un tore épais
    n=150;r=np.random.default_rng(2);K=26;e1=nz(np.cross(ax,[1,0,0]));e2=np.cross(ax,e1);a0=r.random(n)*6.283;c0=r.uniform(-.5,2.9,n);q=r.random(n)
    def f(l,v):
        S=.30*(.62+.42*l)*(.85+.3*v);t=np.linspace(0,1,K)[None];A=a0[:,None]+t*(2.6+q[:,None]*1.2);B=c0[:,None]+t*.9*(q[:,None]-.35)
        rr=S*(.52+.62*np.cos(B)*(1));hh=S*(.62+.62*np.sin(B)+.08*q[:,None]);c=base+ax*.02
        X=c+(e1*np.cos(A)[...,None]+e2*np.sin(A)[...,None])*rr[...,None]*(1+.06*q[:,None,None])+ax*hh[...,None]
        f.N=nz((e1*np.cos(A)[...,None]+e2*np.sin(A)[...,None])*np.cos(B)[...,None]+ax*np.sin(B)[...,None]);return X
    k=keys(f);f(1,.5);M.ribbons(k,f.N,np.full(n,.15),r.random(n),np.clip(.75+.25*np.sin(c0)[:,None]+np.zeros((n,K)),.35,1),.8);return M
def st_queue():
    G=C+nz(np.array([0,.55,-.83]))*1.2;M=gather(G,520,.16);d,k=RT.query(nz(G-C),k=20);base=Rp[k].mean(0);g=nz(G-C)
    n=130;r=np.random.default_rng(9);o=r.normal(size=(n,3))*.055;q=r.random(n);P=base+g*.06+o*.6
    def f(l,v):
        K=20;X=np.zeros((n,K,3));p_=P.copy();d=nz(np.broadcast_to(g*1.0+np.array([0,.12,0]),(n,3))+o*4*(.6+v));st=2.6*l*(.85+.25*q)/(K-1);X[:,0]=p_
        for i in range(1,K):
            d=nz(d*.72+np.array([0,-1.,0])*.28+o*.55*(.4+1.2*v));p_=p_+d*st[:,None];p_=push(p_,.06+.14*q);X[:,i]=p_
        for _ in range(3):X[:,1:-1]=.25*X[:,:-2]+.5*X[:,1:-1]+.25*X[:,2:]
        return X
    k=keys(f);c=k[1].mean(0,keepdims=True);N=nz(k[1]-c+np.array([0,.02,-.12]));M.ribbons(k,N,np.full(n,.17),r.random(n),np.clip(.6+.4*np.linalg.norm(k[1]-c,axis=2)/.2,.5,1),.25)
    # élastique
    K=14;a=np.linspace(0,2*np.pi,K);e1=nz(np.cross(g,[1,0,0]));e2=np.cross(g,e1);rg_=(base+g*.10+(e1*np.cos(a)[:,None]+e2*np.sin(a)[:,None])*.10)[None]
    M.ribbons([rg_]*4,nz(rg_-base-g*.1),np.array([.10]),np.array([.1]),np.full((1,K),.25),1.);return M
def st_short(kind):
    n=900;P,N=roots(n,.57);r=np.random.default_rng(21);q=r.random(n);j=r.normal(size=(n,3));up=ss(-.35,.75,P[:,1]-C[1])
    if kind=='raie':
        sd=np.where(P[:,0]>.30,1.,-1.);flow=np.stack([sd*1.0,np.full(n,-.12),np.full(n,.12)],1);L0=.18+.42*up;lay=.62
    else:
        flow=np.stack([P[:,0]*.35,np.full(n,-.30),np.where(P[:,2]>C[2]-.45,.95,-.45)],1);L0=.13+.30*up;lay=.58
    fr=ss(.75,1.0,P[:,2]-C[2])*ss(.3,.6,P[:,1]-C[1])
    def f(l,v):
        K=8;X=np.zeros((n,K,3));X[:,0]=P-N*.01;t_=nz(flow-N*(flow*N).sum(1,keepdims=True));d=nz(N*(.55+1.1*v+fr*(.9 if kind!='raie' else .5))[...,None]+t_*.8+j*.14);st=L0*l*(.8+.4*q)/(K-1);p_=X[:,0].copy()
        for k in range(1,K):
            _,nn=dist(p_);tt=nz(flow-nn*(flow*nn).sum(1,keepdims=True));d=nz(d*(1-lay*.45)+tt*lay*.55+j*.03+np.array([0,-.06,0]));p_=push(p_+d*st[:,None],.03+(.03+.07*v)*up*min(1,k/3)*(.5+q));X[:,k]=p_
        return X
    k=keys(f);M=Mesh();K=8;M.ribbons(k,nrm(k[1],N,.35),.085*(.7+.6*r.random(n)),r.random(n),np.clip((.62+.38*up)[:,None]*(.55+.45*ss(0,.6,np.linspace(0,1,K)))[None],0,1),.3);return M
def main():
    S={}
    S['court']=(st_short('court'),True);S['raie']=(st_short('raie'),True)
    S['tresses']=(st_tresses(),False);S['nattes']=(st_nattes(),False)
    S['long']=(loose('long',620,1.9,.17,w_amp=.03,w_freq=3.2,K2=20,part=.12,vol=.8,seed=11),True)
    S['lisse']=(loose('lisse',620,2.2,.17,part=0.,vol=.35,seed=12,stiff=.55,lvar=.08),True)
    S['carre']=(loose('carre',560,.62,.17,K=13,part=.2,vol=.75,seed=13,lvar=.06,stiff=.55),True)
    S['ondule']=(loose('ondule',560,1.35,.18,w_amp=.075,w_freq=6.5,K2=30,part=.15,vol=1.,seed=14,lvar=.25),True)
    S['boucle']=(loose('boucle',400,.75,.13,w_amp=.085,w_freq=17,K2=40,part=.1,vol=1.55,seed=15,lvar=.5,stiff=.74,lift=.2),True)
    S['chignon']=(st_chignon(),True);S['queue']=(st_queue(),True)
    # --- export
    Q=2000.;out=bytearray();
    def add(a):
        nonlocal out
        while len(out)%4:out+=b'\0'
        o=len(out);out+=np.ascontiguousarray(a).tobytes();return [o,int(a.size),{'uint8':'u8','int8':'i8','uint16':'u16','int16':'i16'}[a.dtype.name]]
    st_=np.unique(vm[Th][smask(uvh[Th].mean(1))>.5]);sh=np.unique(_m);kh=cKDTree(R[st_]);ks=cKDTree(R[sh]);H={}
    for n,(M,two) in S.items():
        P,N,U,I,TT=M.cat();P1=P[1];assert len(P1)<65536
        _,a=kh.query(P1,k=2);_,c=ks.query(P1,k=2);w=1-ss(4.75,5.75,P1[:,1]);w=np.round(w*127).astype(int)
        an=np.c_[st_[a],sh[c]];wt=np.c_[127-w,128-(0)*w-w,w,w];wt[:,1]=255-wt[:,0]-2*w
        base=(R[an]*(wt/255.)[...,None]).sum(1);q=lambda x:np.round(x*Q).clip(-32767,32767).astype(np.int16)
        n4=np.c_[np.round(N*127),np.zeros(len(N))].astype(np.int8)
        H[n]=dict(n=len(P1),idx=add(I.astype(np.uint16)),keys=[add(q(P[k]-base)) for k in range(3)],volScale=float(np.abs(P[3]-P[1]).max()/127),vol=add(np.round((P[3]-P[1])/(np.abs(P[3]-P[1]).max()/127)).astype(np.int8)),nrm=add(n4),tan=add(np.c_[np.round(TT*127),np.zeros(len(N))].astype(np.int8)),uv=add((U*255).clip(0,255).round().astype(np.uint8)),anchor=add(an.astype(np.uint16)),weight=add(wt.astype(np.uint8)),twoSided=two)
        print(n,len(P1),len(I)//3)
    h=json.dumps(dict(q=1/Q,styles=H),separators=(',',':')).encode();h+=b' '*((4-len(h)%4)%4);open('assets/avatar/cheveux.bin','wb').write(struct.pack('<I',len(h))+h+bytes(out));print(len(out)/1e6,'Mo')
if __name__=='__main__':main()
