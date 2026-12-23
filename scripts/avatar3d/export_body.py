"""Étape 1 : corps, vêtements et cibles de déformation. Voir README.md."""
import os,sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'build_body.py')).read())
from scipy.spatial import cKDTree
Pm,Pf=PB['male'],PB['female']; Pa=(Pm+Pf)/2
w_up=wsum(sum([chain('upperarm01.'+s) for s in'LR'],[]))/tot
w_lo=wsum(sum([chain('lowerarm01.'+s) for s in'LR'],[]))/tot
el={s:Pa[jidx(f'joint-{s}-elbow')].mean(0) for s in'lr'}; shj={s:Pa[jidx(f'joint-{s}-shoulder')].mean(0) for s in'lr'}; hand={s:Pa[jidx(f'joint-{s}-hand')].mean(0) for s in'lr'}
def armt(P):
    """0 à l'épaule, 1 au coude, 2 au poignet"""
    s=np.where(P[:,0]>0,0,1);A=np.array([shj['l'],shj['r']])[s];E=np.array([el['l'],el['r']])[s];H=np.array([hand['l'],hand['r']])[s]
    t1=((P-A)*(E-A)).sum(1)/((E-A)**2).sum(1);t2=((P-E)*(H-E)).sum(1)/((H-E)**2).sum(1)
    return np.where(t1<1,t1,1+np.clip(t2,0,2))
pelv=Pa[jidx('joint-pelvis')].mean(0)[1]; ankle=Pa[jidx('joint-l-ankle')].mean(0)[1]; knee=Pa[jidx('joint-l-knee')].mean(0)[1]; neck=Pa[jidx('joint-neck')].mean(0)[1]
parts=[] # nom, S, Q, uv(per corner) , offset{sex}
# ---- corps
Qb,Tb=quads('body')
isarm=w_up>.5
def cen(Q,P=Pa):return P[Q].mean(1)
at=armt(Pa)
keepv=np.ones(N,bool)
# le décolleté reste visible devant (cols ouverts, encolures en V)
hid=(~isarm)&(Pa[:,1]<neck-1.05-.75*(Pa[:,2]>.3)*(np.abs(Pa[:,0])<.95))&(Pa[:,1]>knee+.6)
hid|=isarm&(at<.42)
kb=~hid[Qb].all(1)
body=(Qb[kb],Tb[kb])
# ---- mannequin : collant et jupe de MakeHuman, lissés. Jamais affiché : les vêtements s'y accrochent.
def mannequin(g,it):
    S,q=sub(quads(g)[0]);return smooth(S,q,it,.5),q
MANN=[mannequin('helper-tights',4),mannequin('helper-skirt',6)]
# ---- cils
lash=[quads(g) for g in G if 'eyelashes' in g]
# ---- pool
rows=[];o={'male':[],'female':[]};ranges=[];nv=0;tris=[];src=[]
def add(S,off):
    global nv
    rows.append(S.tocsr());[o[s].append(off[s] if off else np.zeros((S.shape[0],3))) for s in o];b=nv;nv+=S.shape[0];return b
S,q=sub(body[0]);bo=add(S,None);Qbody=q+bo
Lq=[];Lt=[]
for a,t in lash:
    S,q=sub(a);b=add(S,None);Lq.append(q+b);Lt.append(t)
MQ=[]
for S,q in MANN:MQ.append(q+add(S,None))
S=sp.vstack(rows).tocsr();off={s:np.concatenate(o[s]) for s in o}
R={s:S@PB[s]+off[s] for s in PB}
for s in R: print(s,R[s].min(0),R[s].max(0),nv)
# ---- éclatement par UV
VT2=np.c_[VT[:,0],1-VT[:,1]]
key={};vm=[];uv=[]
def corner(v,t):
    k=(v,t)
    if k not in key:key[k]=len(vm);vm.append(v);uv.append(VT2[t])
    return key[k]
idx=[]
def emit(name,sx,Q,T):
    st=len(idx)
    for i,qq in enumerate(Q):
        c=[corner(v,T[i][k]) if T is not None else corner(v,0) for k,v in enumerate(qq)]
        idx.extend([c[0],c[1],c[2],c[0],c[2],c[3]])
    ranges.append(dict(name=name,sex=sx,start=st,count=len(idx)-st))
emit('peau','both',Qbody,body[1]); emit('cils','both',np.concatenate(Lq),np.concatenate(Lt))
vm=np.array(vm);uv=np.array(uv);idx=np.array(idx);print('gpu verts',len(vm),'tris',len(idx)//3,[(r['name'],r['count']//3) for r in ranges])
# ---- cibles (deltas posés)
T={}
def addt(name,d):
    d=S@pose(None,d);T[name]=d
def addp(name,d):T[name]=S@d
def tg(*n,k=1):return sum(tgt(x) for x in n)*k
def lr(n):return tgt(n.replace('#','l'))+tgt(n.replace('#','r'))
mw={}
for s in('male','female'):
    av=tgt(mc+f'universal-{s}-young-averagemuscle-averageweight')
    for m in('min','average','max'):
        for w in('min','average','max'):
            if m==w=='average':continue
            addt(f'{s}:{m}muscle-{w}weight',tgt(mc+f'universal-{s}-young-{m}muscle-{w}weight')-av)
    for h in('min','max'):addt(f'{s}:{h}height',tgt(mc+f'height/{s}-young-averagemuscle-averageweight-{h}height'))
    addt(f'{s}:old',tgt(mc+f'universal-{s}-old-averagemuscle-averageweight')-av+sum(tgt(mc+f'{e}-{s}-old')-tgt(mc+f'{e}-{s}-young') for e in('african','asian','caucasian'))/3)
for n in('oval','round','square','rectangular','triangular','invertedtriangular','diamond','age-incr','fat-incr','fat-decr'):addt('head-'+n,tgt('head/head-'+n))
for n in('chin/chin-triangle','chin/chin-width-decr','chin/chin-width-incr','chin/chin-bones-incr','chin/chin-jaw-drop-incr','chin/chin-height-incr','chin/chin-height-decr'):addt(n.split('/')[1],tgt(n))
for n in('cheek-bones-incr','cheek-volume-incr','cheek-volume-decr'):addt(n,lr('cheek/#-'+n))
for n in('scale-decr','scale-incr','trans-in','trans-out','corner1-up','corner1-down','corner2-up','corner2-down','height1-incr','height1-decr','height2-incr','height2-decr','height3-incr','height3-decr','epicanthus-in','epicanthus-out','eyefold-down','eyefold-up','eyefold-angle-down','eyefold-angle-up','push1-in','push1-out','push2-in','push2-out','bag-incr'):addt('eye-'+n,lr('eyes/#-eye-'+n))
for n in os.listdir(D+'targets/nose'):
    n=n[:-10];
    if any(k in n for k in('width','volume','point','flaring','hump','curve','base','greek','scale','nostrils')):addt(n,tgt('nose/'+n))
for n in('lowerlip-height','lowerlip-volume','upperlip-height','upperlip-volume','scale-horiz','cupidsbow'):
    for k in('incr','decr'):addt(f'mouth-{n}-{k}',tgt(f'mouth/mouth-{n}-{k}'))
for n in('mouth-laugh-lines-in','mouth-laugh-lines-out','mouth-angles-up'):addt(n,tgt('mouth/'+n))
for n in('lobe-incr','lobe-decr','scale-incr','scale-decr','shape-pointed','shape-round','shape-square','shape-triangle','wing-incr','wing-decr'):addt('ear-'+n,lr('ears/#-ear-'+n))
for n in('shoulder-dist','hips-circ','waist-circ'):
    for k in('incr','decr'):addt(f'{n}-{k}',tgt(f'torso/measure-{n}-{k}'))
for k in('incr','decr'):
    addt(f'hip-{k}',tgt(f'hip/hip-scale-horiz-{k}'));addt(f'vshape-{k}',tgt(f'torso/torso-vshape-{k}'));addt(f'torso-horiz-{k}',tgt(f'torso/torso-scale-horiz-{k}'))
    addt(f'legs-{k}',tgt(f'legs/upperlegs-height-{k}')+tgt(f'legs/lowerlegs-height-{k}'))
for k in('incr','decr'):
    addt(f'membres-gras-{k}',sum(lr(f'legs/#-{x}-fat-{k}') for x in('upperleg','lowerleg'))+sum(lr(f'arms/#-{x}-fat-{k}') for x in('upperarm','lowerarm')))
    addt(f'membres-muscle-{k}',sum(lr(f'legs/#-{x}-muscle-{k}') for x in('upperleg','lowerleg'))+sum(lr(f'arms/#-{x}-muscle-{k}') for x in('upperarm','lowerarm'))+tgt(f'torso/torso-muscle-pectoral-{k}')+tgt(f'torso/torso-muscle-dorsi-{k}'))
    addt(f'bust-circ-{k}',tgt(f'torso/measure-bust-circ-{k}'));addt(f'neck-circ-{k}',tgt(f'neck/measure-neck-circ-{k}'))
# pied cambré pour les chaussures à talons : la cheville pivote, les orteils restent à plat
TALON=30
def cambre(P):
    X=np.zeros_like(P)
    for s in'LR':
        l=s.lower();ft=wsum(chain('foot.'+s))/tot;te=wsum(sum([chain(b) for b in rig if b.startswith('toe') and b.endswith('.'+s) and '-1.' in b],[]))/tot
        A=P[jidx(f'joint-{l}-ankle')].mean(0);R=rot([1,0,0],TALON);X+=ft[:,None]*((P-A)@R.T+A-P)
        J=np.mean([P[jidx(f'joint-{l}-toe-{k}-1')].mean(0) for k in(1,2,3,4,5)],0);J2=(J-A)@R.T+A
        Y=(P-A)@R.T+A;R2=rot([1,0,0],-TALON);X+=te[:,None]*((Y-J2)@R2.T+J2-Y)
    return X
talon_male,talon_female=cambre(PB['male']),cambre(PB['female'])
addt('ventre',tgt('stomach/stomach-pregnant-incr'));addt('double-menton',tgt('neck/neck-double-incr'))
addp('talons',talon_female);addt('blink',tgt('eyeBlinkLeft')+tgt('eyeBlinkRight'));addt('smile',tgt('mouthSmileLeft')+tgt('mouthSmileRight'));addt('browup',tgt('browInnerUp'))
for k in T:
    m=np.abs(T[k]).max()
    if m<1e-4 or m>9:print('!!',k,m)
# ---- yeux : centre = moyenne des sommets de l'œil. On ajoute des sommets virtuels (6 par œil)
np.savez('/tmp/avatar3d/out/body.npz',Rm=R['male'],Rf=R['female'],vm=vm,uv=uv,idx=idx,offm=off['male'],offf=off['female'])
import pickle;pickle.dump(dict(MQ=MQ,nv=nv,T=T,ranges=ranges,S=S,off=off,R=R,vm=vm,uv=uv,idx=idx,PB=PB),open('/tmp/avatar3d/out/body.pkl','wb'))
sz=sum((np.abs(d).max(1)>8e-4).sum() for d in T.values());print(len(T),'cibles, taille Mo',sz*8/1e6)
