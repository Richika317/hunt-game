import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
NAME={'gs':'大剣','db':'短剣','kt':'刀','ax':'斧','mg':'魔法','bw':'弓','rp':'レイピア','sp':'槍'}
F=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',24,index=0)
F2=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',32,index=0)
OW=640
for w in sys.argv[1:]:
    D=f'/tmp/mv2/{w}'; O=f'/tmp/mv2/{w}_o'; os.makedirs(O,exist_ok=True)
    for f in os.listdir(O): os.remove(O+'/'+f)
    m=json.load(open(f'{D}/meta.json')); ts=m['ts']; L=m['labels']
    # 15fps に並べ直す
    n=int(ts[-1]*12); j=0
    for i in range(n):
        t=i/12
        while j+1<len(ts) and ts[j+1]<=t: j+=1
        im=Image.open(f'{D}/{j:04d}.jpg'); W0,H0=im.size; cw,ch=int(W0*.6),int(H0*.6)
        im=im.crop(((W0-cw)//2,(H0-ch)//2,(W0+cw)//2,(H0+ch)//2)).resize((OW,int(OW*ch/cw)),Image.LANCZOS)
        d=ImageDraw.Draw(im); lab=None
        for st,tx in L:
            if t>=st: lab=tx
        d.text((16,10),NAME[w],font=F2,fill=(255,224,140),stroke_width=4,stroke_fill=(30,15,0))
        if lab:
            bw=d.textlength(lab,font=F); x=(OW-bw)/2; y=im.height-46
            d.rounded_rectangle([x-12,y-6,x+bw+12,y+34],10,fill=(0,0,0))
            d.text((x,y),lab,font=F,fill=(255,255,255))
        im.save(f'{O}/{i:04d}.png')
    out=f'/tmp/gif/全モーション_{NAME[w]}.gif'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',f'{O}/%04d.png','-vf','split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-loop','0',out],check=True)
    print(NAME[w], os.path.getsize(out)//1024,'KB')
