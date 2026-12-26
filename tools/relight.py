# Makes the icy blue pictures the app shows from the lime ones in night/ and guides/b: python3 tools/relight.py [part of a name, ...]   (needs pillow and numpy)
# Swap the green light for blue light. In linear light a pixel is steel + lime light + whatever else; only the lime part is replaced.
import numpy as np, sys, os, glob, shutil
from PIL import Image
from multiprocessing import Pool
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); gam=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
LUT=lin(np.arange(256)/255).astype(np.float32)
L=lin(np.array([193,248,50])/255); B=lin(np.array([46,155,255])/255)
u=L-L.mean(); uu=u@u; un=np.linalg.norm(u)
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# The icy set: lime turned by exactly what the browser's hue-rotate(132deg) saturate(.95) does, because that is the blue that was chosen.
def hue(d):
    c,s=np.cos(np.radians(d)),np.sin(np.radians(d)); return np.array([[.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928],[.213-c*.213+s*.143,.715+c*.285+s*.140,.072-c*.072-s*.283],[.213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072]],np.float32)
def sat(s): return np.array([[.213+.787*s,.715-.715*s,.072-.072*s],[.213-.213*s,.715+.285*s,.072-.072*s],[.213-.213*s,.715-.715*s,.072+.928*s]],np.float32)
H,S=hue(132),sat(.95)
def relight(rgb,ice=False):
    c=LUT[rgb]; m=c.mean(-1,keepdims=True); p=c-m; a=np.maximum(p@u.astype(np.float32),0)/uu; cos=(p@u.astype(np.float32))/(np.linalg.norm(p,axis=-1)*un+1e-7)
    dark=1-st(.012,.05,c.max(-1))                      # the darkest green has drifted, so be less strict there
    w=np.maximum(st(.72,.90,cos),st(.50,.66,cos)*dark)[...,None].astype(np.float32); a=a[...,None].astype(np.float32); g=np.maximum(m-a*np.float32(L.mean()),0)   # steel, then the lime on it
    n=g+a*B.astype(np.float32); n[...,1:2]+=a*.34*g/(g+a+1e-5)      # pale blue needs a little more green or it looks lavender
    a=a*w
    if ice:
        x=rgb.astype(np.float32); t=np.clip(np.clip(x@H.T,0,255)@S.T,0,255); return (x*(1-w)+t*w+.5).astype(np.uint8),float(a.max())
    o=c*(1-w)+n*w
    over=np.maximum(o-1,0).sum(-1,keepdims=True); o=np.minimum(o+over*.35,1)      # too bright to be blue any more, so it runs to white
    return (np.clip(gam(o),0,1)*255+.5).astype(np.uint8),float(a.max())
def one(q):
    s,d=q; os.makedirs(os.path.dirname(d),exist_ok=True)
    if s.endswith('.png'): shutil.copy(s,d); return s,0,os.path.getsize(s),os.path.getsize(d)
    im=Image.open(s); alpha=im.mode=='RGBA'; x=np.asarray(im.convert('RGBA' if alpha else 'RGB')); r,a=relight(x[...,:3],'-ice'+os.sep in d)
    if a<.004: shutil.copy(s,d); return s,a,os.path.getsize(s),os.path.getsize(d)
    o=Image.fromarray(np.dstack([r,x[...,3]]) if alpha else r); n=os.path.getsize(s)
    for ql in (90,86,82,78):
        o.save(d,quality=ql,method=6,alpha_quality=95)
        if os.path.getsize(d)<n*1.12: break
    return s,a,n,os.path.getsize(d)
def strip(frames,out):                                   # one lift, frame by frame, side by side, in the icy set
    x=np.concatenate(frames,1); r,_=relight(x[...,:3],True); Image.fromarray(np.dstack([r,x[...,3]])).save(out,quality=80,method=6,alpha_quality=90)
if __name__=='__main__':
    R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')+'../'; J=[(f,f.replace('/night'+os.sep,'/night-'+k+os.sep)) for k in ('ice',) for f in glob.glob(R+'night/*')]+[(f,f.replace('/guides/','/guides-'+k+'/')) for k in ('ice',) for f in glob.glob(R+'guides/b/*')]
    if len(sys.argv)>1: J=[j for j in J if any(k in j[0] for k in sys.argv[1].split(','))]
    with Pool(2) as p: Q=p.map(one,J,chunksize=8)
    print(len(Q),'pictures, no green in',sum(q[1]<.004 for q in Q),'| before %.1f MB after %.1f MB'%(sum(q[2] for q in Q)/1e6,sum(q[3] for q in Q)/1e6))
