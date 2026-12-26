"""Draws the exercise pictures: python3 draw.py [--moving] out-folder [name ...]
--moving makes the strip of in-between pictures, already in icy blue, instead of the start and move pictures. (Needs pillow, numpy, fonttools and brotli; build render.cpp first, see the main README.md.)"""
import sys, os, re, subprocess, tempfile, numpy as np, math
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); import figure as F, poses, relight
HERE=os.path.dirname(os.path.abspath(__file__)); W,H=438,740
def textures(d):
    svg=open(HERE+'/../../brand/mark-white.svg').read(); big=1024; im=Image.new('L',(big,big),0); path=re.search(r' d="([^"]+)"',svg)[1]; subs=[]
    for sub in re.findall(r'M[^M]+',path):                 # straight lines only: M x y, L, H, V, Z
        pts=[]; x=y=0; tok=re.findall(r'[MLHVZ]|-?[\d.]+',sub); i=0; cmd='M'
        while i<len(tok):
            if tok[i].isalpha(): cmd=tok[i]; i+=1; continue
            if cmd=='H': x=float(tok[i]); i+=1
            elif cmd=='V': y=float(tok[i]); i+=1
            else: x,y=float(tok[i]),float(tok[i+1]); i+=2; cmd='L' if cmd=='M' else cmd
            pts.append((x,y))
        subs.append(pts)
    def mark(size,cx,cy,img):
        k=size/532; acc=np.zeros((img.size[1],img.size[0]),bool)
        for p in subs: t=Image.new('1',img.size); ImageDraw.Draw(t).polygon([(cx+(x-245)*k,cy+(y-266)*k) for x,y in p],fill=1); acc^=np.array(t)
        img.paste(255,mask=Image.fromarray(acc))
    mark(960,512,512,im); im.resize((512,512),1).save(d+'/logo.pgm')
    font=d+'/font.ttf'; ft=TTFont(HERE+'/../../fonts/barlow-condensed-800.woff2'); ft.flavor=None; ft.save(font)
    for name,ringed in (('plate',1),('dumb',0)):
        p=Image.new('L',(big,big),0); q=ImageDraw.Draw(p); q.ellipse((44,44,980,980),outline=255,width=22 if ringed else 46); mark(400 if ringed else 560,512,512,p)
        if ringed:
            ft=ImageFont.truetype(font,112)
            for word,mid,up in (('BOTHPLATES',-90,1),('BOTHPLATES',90,0)):
                adv=[ft.getlength(ch)+9 for ch in word]; tot=sum(adv); a=-tot/2
                for ch,w in zip(word,adv):
                    ang=(a+w/2)/392*57.2958; a+=w; t=mid+(ang if up else -ang); g=Image.new('L',(200,200)); ImageDraw.Draw(g).text((100,100),ch,font=ft,fill=255,anchor='mm'); g=g.rotate(-(t+90) if up else -(t-90),resample=3)
                    x,y=512+385*math.cos(math.radians(t)),512+385*math.sin(math.radians(t)); p.paste(255,(int(x-100),int(y-100)),g)
        p.resize((512,512),1).save(d+f'/{name}.pgm')
def camera(scenes,az,el,zoom=1,fov=9):
    d=F.V(math.sin(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el)),math.cos(math.radians(az))*math.cos(math.radians(el))); f=-d; r=F.unit(np.cross(f,F.V(0,1,0))); u=np.cross(r,f)
    pts=[(p,q) for s in scenes for p,q in s.pts]; at=np.mean([p for p,_ in pts],0); dist=11.
    for _ in range(12):
        eye=at+d*dist; X=[];Y=[]; th=math.tan(math.radians(fov/2))
        for p,q in pts:
            v=p-eye; z=v@f
            for k in(-1,1): X.append((v@r+k*q)/z/th/(W/H)); Y.append((v@u+k*q)/z/th)
        at=at+r*((max(X)+min(X))/2*th*W/H*dist)+u*((max(Y)+min(Y))/2+.05)*th*dist; dist*=max((max(X)-min(X))/2/.93,(max(Y)-min(Y))/2/.86)/zoom
    return at+d*dist,at,(f,r,u,th)
STEPS=13                                                # pictures in a moving strip, start and move included
def shoot(s,cam,ss):
    eye,at,(f,r,u,th)=cam
    with tempfile.TemporaryDirectory(dir='/tmp') as d:
        for t in('logo','plate','dumb'): os.symlink(f'{TEX}/{t}.pgm',f'{d}/{t}.pgm')
        open(d+'/s.txt','w').write(s.text('cam %s %s %.3f %d %d %d'%(F.f3(eye),F.f3(at),9,W,H,ss))); subprocess.run([RENDER,d+'/s.txt',d+'/o'],check=True); a=np.fromfile(d+'/o',np.uint8).reshape(H,W,4).astype(float)
    c=F.V(s.P[0],0,s.P[2])-eye; gx=(c@r/(c@f)/th/(W/H)+1)/2*W; gy=(1-c@u/(c@f)/th)/2*H; gy=min(gy,H-52); yy,xx=np.mgrid[0:H,0:W]; g=np.clip(1-np.sqrt(((xx-gx)/215)**2+((yy-gy)/62)**2),0,1)**1.6*30/255
    g*=np.clip((H-1-yy)/30,0,1)*np.clip(xx/40,0,1)*np.clip((W-1-xx)/40,0,1); al=a[...,3]/255; o=al+g*(1-al); rgb=(a[...,:3]*al[...,None]+np.array([193,248,50.])*(g*(1-al))[...,None])/np.maximum(o,1e-6)[...,None]
    return np.dstack([np.clip(rgb,0,255),o*255+.5]).astype(np.uint8)
def draw(name,out,ss=3,moving=False):
    P=poses.POSES[name]; T=[k/(STEPS-1) for k in range(STEPS)] if moving else [0,1]; A=[]
    for t in T: s=F.Scene(); P['draw'](s,t*t*(3-2*t)); A.append(s)          # slow at both ends
    cam=camera([A[0],A[-1]],*P['cam']); X=[shoot(s,cam,ss) for s in A]
    if moving: relight.strip(X,f'{out}/{name}.webp'); return
    for j,x in enumerate(X): Image.fromarray(x).save(f'{out}/{name}-{j+1}.webp',quality=88,method=6,alpha_quality=95)
RENDER=os.environ.get('FIGURE_RENDER',HERE+'/render'); TEX=tempfile.mkdtemp()
if __name__=='__main__':
    textures(TEX); args=[a for a in sys.argv[1:] if a!='--moving']; out=args[0]; os.makedirs(out,exist_ok=True)
    for n in args[1:] or poses.POSES: draw(n,out,int(os.environ.get('SS','3')),'--moving' in sys.argv); print(n,flush=True)
