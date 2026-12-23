"""Étapes 2 et 4 : écriture de corps.bin. Voir README.md."""
import os,sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'build_body.py')).read())
import pickle
b=pickle.load(open('/tmp/avatar3d/out/body.pkl','rb'));S=b['S'];R=b['R'];T=b['T'];vm=b['vm'];uv=b['uv'];idx=b['idx'];ranges=b['ranges'];nv=S.shape[0]
U=[.638,.178,.36,.68]
V0=S@V   # position dans le repère neutre
# découpe peau : tête d'abord
r=ranges[0];tq=idx[r['start']:r['start']+r['count']].reshape(-1,3);c=uv[tq].mean(1)
head=(c[:,0]>U[0])&(c[:,0]<U[0]+U[2])&(c[:,1]>U[1])&(c[:,1]<U[1]+U[3])
# cavités internes : langue, bouche -> gardées
tq2=np.r_[tq[head],tq[~head]];idx=idx.copy();idx[r['start']:r['start']+r['count']]=tq2.ravel()
nh=head.sum()*3
ranges=[dict(name='tete',sex='both',start=0,count=int(nh)),dict(name='corps',sex='both',start=int(nh),count=int(r['count']-nh))]+ranges[1:]
hv=np.zeros(len(vm),bool);hv[tq[head].ravel()]=True
uvh=np.full((len(vm),2),-1.);uvh[hv]=(uv[hv]-U[:2])/U[2:]
rc=[x for x in ranges if x['name']=='cils'][0];li=np.unique(idx[rc['start']:rc['start']+rc['count']]);LP=V0[vm[li]]
ec=np.array([V[jidx('helper-l-eye')].mean(0),V[jidx('helper-r-eye')].mean(0)]);rr=np.linalg.norm(LP-ec[(LP[:,0]<0).astype(int)],axis=1)
hi=LP[:,1]>7.278
uvh[li,0]=(np.abs(LP[:,0])-.18)/.33;uvh[li,1]=np.clip((rr-.155)/np.where(hi,.075,.05),0,1)
print('cils r',rr.min(),rr.max())
# encolure : distance signée à la courbe du col (positif = au-dessus, découpé)
rs=[x for x in ranges if x['name']=='haut'][0];si=np.unique(idx[rs['start']:rs['start']+rs['count']])
Pm_=(R['male']+R['female'])/2;ny=((PB['male']+PB['female'])/2)[jidx('joint-neck')].mean(0)
q_=Pm_[vm[si]]-ny-np.array([0,-.12,.16]);d_=np.maximum(.85-np.linalg.norm(q_*[1,.85,1],axis=1),q_[:,1]-.25);uvh[si,0]=np.clip(d_,-1,1);uvh[si,1]=np.arctan2(q_[:,0],q_[:,2])
# retire les triangles entièrement découpés (ni ombre, ni occlusion)
a_,b_=rs['start'],rs['start']+rs['count'];tt=idx[a_:b_].reshape(-1,3);tt=tt[(uvh[tt,0]<=0).any(1)];rem=b_-a_-tt.size;idx=np.r_[idx[:a_],tt.ravel(),idx[b_:]];rs['count']=int(tt.size)
for x in ranges:
    if x['start']>a_:x['start']-=int(rem)
# le bord du col est dessiné mais ne porte pas d'ombre (ses triangles sont découpés au rendu)
tt=idx[a_:a_+rs['count']].reshape(-1,3);e_=(uvh[tt,0]>-.03).any(1);tt=np.r_[tt[~e_],tt[e_]];idx[a_:a_+rs['count']]=tt.ravel();ne=int((~e_).sum()*3)
ranges.insert(ranges.index(rs)+1,dict(name='col',sex='both',start=a_+ne,count=rs['count']-ne));rs['count']=ne
# occlusion ambiante
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
def ao(sex):
    P=R[sex];t=np.concatenate([idx[x['start']:x['start']+x['count']] for x in ranges if x['sex'] in('both',sex) and x['name'] not in('cils','col')]).reshape(-1,3);t=vm[t]
    n=vnorm(P,t);m=trimesh.Trimesh(P,t,process=False);I=RayMeshIntersector(m)
    rng=np.random.default_rng(1);K=96;d=rng.normal(size=(K,3));d/=np.linalg.norm(d,axis=1,keepdims=True)
    out=np.zeros(nv);wt=np.zeros(nv);u=np.unique(t)
    for k in range(K):
        dd=n[u]+d[k]*.98;dd/=np.linalg.norm(dd,axis=1,keepdims=True)
        loc,ri,_=I.intersects_location(P[u]+n[u]*.012,dd,multiple_hits=False)
        h=np.zeros(len(u));L=np.linalg.norm(loc-P[u][ri],axis=1);h[ri]=np.clip(1-L/3.5,0,1);out[u]+=1-h
    a=out/K;a[np.setdiff1d(np.arange(nv),u)]=1;return a
AO={s:ao(s) for s in R};print('ao',AO['male'].mean())
# ongles
from PIL import Image
im=np.maximum(np.array(Image.open(D+'textures/mpfb_fingernails.jpg')),np.array(Image.open(D+'textures/mpfb_toenails.jpg'))).astype(float)/255
px=(uv*2047).astype(int).clip(0,2047);nail=im[px[:,1],px[:,0]]
# bras : coord le long, pour la pilosité
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'export_body.py')).read().split('# ---- vêtements')[0].split('parts=[]')[0].split('Pm,Pf',1)[1].join(['Pm,Pf','']))
aux=np.zeros((len(vm),4));aux[:,0]=AO['male'][vm];aux[:,1]=AO['female'][vm];aux[:,2]=nail
hair=(S@((w_lo>.4)*1.0+0*w_lo))[vm]*np.clip((2.05-armt(S@Pa)[vm])*3,0,1)+(S@((~isarm if 0 else (w_up<.5))&(Pa[:,1]<knee+.6)&(Pa[:,1]>ankle)).astype(float))[vm]*.8 if 'knee' in globals() else np.zeros(len(vm))
aux[:,3]=np.clip(hair,0,1)
# ancres : centre des yeux, bout avant ; repères
anch={}
def an(name,ii):anch[name]=np.array(ii)
for s in'lr':
    ii=jidx(f'helper-{s}-eye');an(s+'eye',ii);f=ii[np.argmax(V[ii][:,2])];an(s+'front',[f])
Sa=sp.vstack([sp.csr_matrix((np.full(len(i),1/len(i)),(np.zeros(len(i),int),i)),(1,N)) for i in anch.values()]).tocsr()
# export
class Bin:
    def __init__(s):s.b=bytearray();s.h={}
    def add(s,a):
        while len(s.b)%4:s.b+=b'\0'
        o=len(s.b);a=np.ascontiguousarray(a);s.b+=a.tobytes();return [o,int(a.size),{'uint8':'u8','int8':'i8','uint16':'u16','int16':'i16','float32':'f32'}[a.dtype.name]]
    def save(s,p):
        h=json.dumps(s.h,separators=(',',':')).encode();h+=b' '*((4-len(h)%4)%4);open(p,'wb').write(struct.pack('<I',len(h))+h+bytes(s.b));print(p,(4+len(h)+len(s.b))/1e6,'Mo')
Q=2000. # 1/2000 dm
def q16(x):return np.round(x*Q).clip(-32767,32767).astype(np.int16)
if __name__=='__main__':
    B_=Bin();h=B_.h;h['q']=1/Q;h['nv']=nv;h['ng']=len(vm);h['ranges']=ranges;h['anchors']=list(anch)
    full=lambda P,o:np.r_[P+0*o if o is None else P]
    h['pos']={s:B_.add(q16(np.r_[R[s],Sa@PB[s]])) for s in R}
    h['vm']=B_.add(vm.astype(np.uint16));h['idx']=B_.add(idx.astype(np.uint16))
    h['uv']=B_.add(uvh.astype(np.float32));h['aux']=B_.add((aux*255).clip(0,255).astype(np.uint8))
    # triangles porteurs de cheveux courts / de barbe
    def msk(ch,th):
        from PIL import Image as I;from scipy.ndimage import maximum_filter
        a=np.array(I.open('assets/avatar/masque-pilosite.jpg'))[...,ch].max(-1)>th;a=maximum_filter(a,5)
        q=(np.clip(uvh,0,.999)*[512,1024]).astype(int);f=a[q[:,1],q[:,0]]&hv
        t=idx[:ranges[0]['count']].reshape(-1,3);return t[f[t].any(1)].ravel().astype(np.uint16)
    h['scalp']=B_.add(msk([0],80));h['beard']=B_.add(msk([1,2],8))
    # cibles : deltas creux
    raw={}
    exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'export_body.py')).read().split('# ---- cibles (deltas posés)')[1].split('# ---- yeux')[0].replace('d=S@pose(None,d);T[name]=d','d=pose(None,d);T[name]=np.r_[S@d,Sa@d]'))
    h=B_.h;h['t']={}
    for k,d in T.items():
        i=np.where(np.abs(d).max(1)>8e-4)[0];m=max(np.abs(d).max(),1e-6);x=d[i]
        if m>2 or 1:
            sc=m/32000 if len(i)>6000 else m/127 if m<.06 else m/32000
        t=np.int8 if sc==m/127 else np.int16
        h['t'][k]=[float('%.6g'%sc),B_.add(i.astype(np.uint16)),B_.add(np.round(x/sc).astype(t))]
    os.makedirs('assets/avatar',exist_ok=True);B_.save('assets/avatar/corps.bin')
    pickle.dump(dict(V0=np.r_[V0],uvh=uvh,ranges=ranges,idx=idx,aux=aux,hv=hv,T=T,AO=AO),open('/tmp/avatar3d/out/pack.pkl','wb'))
