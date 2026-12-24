# carved maps (out/KEY.png: grey tiles, 4 across and 2 down) -> the files the app loads. Slopes are kept exact, everything else is soft enough to squeeze.
import sys,numpy as np
from PIL import Image
KEYS='dayone ten four triple whale heights hundred million both mark five haul house fuel night circle proof notes'.split(); src,dst=sys.argv[1:3]; Z=256
SN=np.zeros((6*Z,6*Z),'uint8'); SM=np.zeros((12*Z,9*Z),'uint8'); tot=0
for i,k in enumerate(KEYS):
    a=np.asarray(Image.open(f'{src}/{k}.png').convert('L')); n=a.shape[0]//2; T=[a[:n,q*n:q*n+n] for q in range(4)]+[a[n:,q*n:q*n+n] for q in range(4)]
    Image.fromarray(np.hstack(T[:2])).convert('RGB').save(f'{dst}/{k}-n.webp',lossless=True,quality=100,method=6)
    m=np.zeros((2*n,3*n),'uint8')
    small=[np.rint(t.reshape(Z,n//Z,Z,n//Z).mean((1,3))).astype('uint8') for t in T]
    cx,cy=i%3,i//3
    for j,t in enumerate(T[2:7]): m[j//3*n:j//3*n+n,j%3*n:j%3*n+n]=t; SM[(cy*2+j//3)*Z:(cy*2+j//3+1)*Z,(cx*3+j%3)*Z:(cx*3+j%3+1)*Z]=small[j+2]
    for j in (0,1): SN[cy*Z:cy*Z+Z,(cx*2+j)*Z:(cx*2+j+1)*Z]=small[j]
    Image.fromarray(m).convert('RGB').save(f'{dst}/{k}-m.webp',quality=88,method=6)
Image.fromarray(SN).convert('RGB').save(f'{dst}/small-n.webp',lossless=True,quality=100,method=6); Image.fromarray(SM).convert('RGB').save(f'{dst}/small-m.webp',quality=78,method=6)
