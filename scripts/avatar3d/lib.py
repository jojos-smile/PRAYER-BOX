"""Lecture du maillage et des déformations MakeHuman (CC0). Voir README.md."""
import numpy as np, gzip, json, glob, os
D='/tmp/avatar3d/mpfb2/'
def load_obj():
    V=[];VT=[];G={};g=None
    for l in open(D+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]; G.setdefault(g,[])
        elif p[0]=='f': G[g].append([tuple(int(a)-1 for a in q.split('/')[:2]) for q in p[1:]])
    return np.array(V),np.array(VT),G
def tgt(name,n=19158):
    p=D+'targets/'+name+'.target.gz'
    f=gzip.open(p,'rt') if os.path.exists(p) else open(D+'../faceunits01/targets/faceunits/'+name+'.target')
    d=np.zeros((n,3))
    for l in f:
        if l[0]=='#': continue
        q=l.split()
        if len(q)==4: d[int(q[0])]=[float(x) for x in q[1:]]
    return d
