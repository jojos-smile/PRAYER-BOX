"""Projection des sommets dans le repère de texture. Voir README.md."""
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(sys.argv[0])))
import pickle,numpy as np
from PIL import Image
b=pickle.load(open('/tmp/avatar3d/out/body.pkl','rb'))
uv=b['uv'];vm=b['vm'];idx=b['idx'].reshape(-1,3);r=b['ranges'][0];tr=idx[r['start']//3:(r['start']+r['count'])//3]
def raster(attrs,size):
    """attrs: (gpuverts,k) -> image (size,size,k), masque"""
    k=attrs.shape[1];im=np.zeros((size,size,k),np.float32);m=np.zeros((size,size),bool);U=uv*size-.5
    for t in tr:
        a=U[t];x0,y0=np.floor(a.min(0)).astype(int);x1,y1=np.ceil(a.max(0)).astype(int)
        x0=max(x0,0);y0=max(y0,0);x1=min(x1,size-1);y1=min(y1,size-1)
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
        if abs(d)<1e-12:continue
        l0=((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Y-a[2,1]))/d;l1=((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Y-a[2,1]))/d;l2=1-l0-l1
        e=.02+1.0/max(1,min(x1-x0,y1-y0));i=(l0>=-e)&(l1>=-e)&(l2>=-e)
        w=np.stack([l0[i],l1[i],l2[i]],1);yy,xx=Y[i],X[i];inside=(w.min(1)>=0);new=inside|~m[yy,xx]
        im[yy[new],xx[new]]=(w@attrs[t])[new];m[yy[new],xx[new]]=True
    return im,m
