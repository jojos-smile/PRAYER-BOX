"""Pose, morphologies de base, subdivision et outils de couture. Voir README.md."""
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(sys.argv[0])))
from lib import *
import scipy.sparse as sp, trimesh, struct
V,VT,G=load_obj(); N=len(V)
W=json.load(open(D+'rigs/standard/weights.default.json'))['weights']
rig=json.load(open(D+'rigs/standard/rig.default.json'));rig=rig.get('bones',rig)
def jidx(n):
    return np.unique([a[0] for q in G[n] for a in q])
# ---------- pose : bras le long du corps
def rot(ax,deg):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);a=np.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def chain(bone):
    out=[bone];
    for b in rig:
        if rig[b]['parent']==bone: out+=chain(b)
    return out
ARM=33; FORE=-22
bones=[]  # (weights, R, Joint idx, parentR..)
def wsum(bs):
    w=np.zeros(N)
    for b in bs:
        for i,x in W.get(b,[]): w[i]+=x
    return w
tot=wsum(W.keys()); tot[tot==0]=1
def pose(P,Dm=None):
    """applique la pose ; si Dm, renvoie les deltas posés"""
    X=(P if Dm is None else Dm).copy()
    for s,side in((1,'L'),(-1,'R')):
        sh=jidx('joint-%s-shoulder'%side.lower()); el=jidx('joint-%s-elbow'%side.lower())
        R1=rot([0,0,1],-s*ARM); R2=rot([1,0,0],-FORE)
        up=wsum(chain('upperarm01.'+side))/tot; lo=wsum(chain('lowerarm01.'+side))/tot
        # l'avant-bras d'abord (repère de repos), puis tout le bras
        J=X[el].mean(0); X=X+lo[:,None]*((X-J)@R2.T+J-X)
        J=X[sh].mean(0); X=X+up[:,None]*((X-J)@R1.T+J-X)
        # jambes un peu resserrées
        R3=rot([0,0,1],-s*4.5); lg=wsum(chain('upperleg01.'+side))/tot; J=X[jidx('joint-%s-upper-leg'%side.lower())].mean(0); X=X+lg[:,None]*((X-J)@R3.T+J-X)
    return X
mc='macrodetails/'
def base(sex):
    P=V+tgt(mc+f'universal-{sex}-young-averagemuscle-averageweight')
    for e in('african','asian','caucasian'): P=P+tgt(mc+f'{e}-{sex}-young')/3
    P=P+tgt(mc+f'proportions/{sex}-young-averagemuscle-averageweight-idealproportions')*.6
    return P
B={s:base(s) for s in('male','female')}
B['female']+= .25*tgt('breast/female-young-averagemuscle-averageweight-mincup-averagefirmness')
PB={s:pose(B[s]) for s in B}
def quads(g): return np.array([[a[0] for a in q] for q in G[g]]), np.array([[a[1] for a in q] for q in G[g]])
def vnorm(P,T):
    n=np.zeros_like(P);t=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],t)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tri(Q): return np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
def catmull(S,Q):
    """une subdivision de Catmull-Clark : S (n×N) sparse, Q quads locaux"""
    n=S.shape[0];m=len(Q);E={};ef=[]
    for f,q in enumerate(Q):
        for k in range(4):
            e=tuple(sorted((q[k],q[(k+1)%4])))
            if e not in E:E[e]=len(E);ef.append([])
            ef[E[e]].append(f)
    F=sp.csr_matrix((np.full(4*m,.25),(np.repeat(np.arange(m),4),Q.ravel())),(m,n))
    r=[];c=[];d=[]
    bnd=[len(x)==1 for x in ef]; el=list(E)
    A=np.zeros((len(el),2),int)
    for i,(e,x) in enumerate(zip(el,ef)):A[i]=e
    Ev=sp.csr_matrix((np.full(2*len(el),.5),(np.repeat(np.arange(len(el)),2),A.ravel())),(len(el),n))
    Ef=sp.lil_matrix((len(el),m))
    for i,x in enumerate(ef):
        for f in x:Ef[i,f]=1/len(x)
    b=np.array(bnd);k=sp.diags(np.where(b,0,.5));Epts=sp.diags(np.where(b,1,.5))@Ev+k@(Ef.tocsr()@F)
    val=np.zeros(n);np.add.at(val,A.ravel(),1)
    VE=sp.csr_matrix((np.ones(2*len(el)),(A.ravel(),np.repeat(np.arange(len(el)),2))),(n,len(el)))
    fc=np.zeros(n);np.add.at(fc,Q.ravel(),1);VF=sp.csr_matrix((np.ones(4*m),(Q.ravel(),np.repeat(np.arange(m),4))),(n,m))
    isb=np.zeros(n,bool);isb[A[b].ravel()]=True
    inner=sp.diags(1/np.maximum(fc,1)**2)@VF@F+sp.diags(2/np.maximum(val,1)**2)@VE@Ev+sp.diags((np.maximum(val,3)-3)/np.maximum(val,3))
    VEb=VE@sp.diags(b.astype(float));bv=np.asarray(VEb.sum(1)).ravel()
    bord=sp.diags(.5/np.maximum(bv,1))@VEb@Ev+sp.diags(np.full(n,.5))
    Vp=sp.diags(isb.astype(float))@bord+sp.diags((~isb).astype(float))@inner
    S2=sp.vstack([Vp@S,Epts@S,F@S]).tocsr()
    nq=[]
    for f,q in enumerate(Q):
        e=[n+E[tuple(sorted((q[k],q[(k+1)%4])))] for k in range(4)];c=n+len(el)+f
        for k in range(4):nq.append([q[k],e[k],c,e[k-1]])
    return S2,np.array(nq)
def sub(Q):
    u,i=np.unique(Q,return_inverse=True);S=sp.csr_matrix((np.ones(len(u)),(np.arange(len(u)),u)),(len(u),N));return S,i.reshape(Q.shape)
def smooth(S,Q,it,lam=.5,free=None):
    n=S.shape[0];e=np.concatenate([Q[:,[k,(k+1)%4]] for k in range(4)]);A=sp.csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n));A.data[:]=1
    L=sp.diags(1/np.asarray(A.sum(1)).ravel())@A;l=np.full(n,lam) if free is None else lam*free
    M=sp.diags(l)@L+sp.diags(1-l)
    for _ in range(it):S=M@S
    return S
def boundary(Q):
    from collections import Counter
    c=Counter(tuple(sorted((q[k],q[(k+1)%4]))) for q in Q for k in range(4));b=set(e for e,x in c.items() if x==1);out=np.zeros(Q.max()+1,bool)
    for e in b:out[list(e)]=True
    return out
