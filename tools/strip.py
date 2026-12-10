import json, sys
from PIL import Image
w=sys.argv[1]; t0=float(sys.argv[2]); t1=float(sys.argv[3]); n=int(sys.argv[4]) if len(sys.argv)>4 else 10
D=f'/tmp/mv2/{w}'; m=json.load(open(f'{D}/meta.json')); ts=m['ts']
def at(t): return min(range(len(ts)),key=lambda i:abs(ts[i]-t))
ims=[Image.open(f'{D}/{at(t0+(t1-t0)*i/(n-1)):04d}.jpg') for i in range(n)]
W,H=ims[0].size; cw,ch=int(W*.36),int(H*.42)
cols=5; out=Image.new('RGB',(cols*cw,((n+cols-1)//cols)*ch))
for i,im in enumerate(ims): out.paste(im.crop(((W-cw)//2-int(W*.05),(H-ch)//2,(W+cw)//2-int(W*.05),(H+ch)//2)),((i%cols)*cw,(i//cols)*ch))
out.save(f'/tmp/sh/strip_{w}.png'); print(out.size, [round(l[0],1) for l in m['labels']])
