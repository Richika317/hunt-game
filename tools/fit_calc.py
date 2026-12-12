# 武器の持ち手の位置と、防具の部品の位置合わせを画像から計算して js/fit.js に書く(絵そのものは変えない)
import numpy as np, json, os, glob
from PIL import Image
from scipy import ndimage
def mask(p):
    a=np.array(Image.open(p).convert('RGBA'))[:,:,3]>40
    lab,n=ndimage.label(a,structure=np.ones((3,3)))
    if n>1:  # 小さなかけら・薄い線(切り抜きのカス)は数えない
        sz=ndimage.sum(a,lab,range(1,n+1)); keep=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=.03*sz.max()]); a=a&keep
    return a
def runs(col):
    ys=np.where(col)[0]
    if not len(ys): return []
    out=[]; s=ys[0]; prev=ys[0]
    for y in ys[1:]:
        if y!=prev+1: out.append((s,prev)); s=y
        prev=y
    out.append((s,prev)); return out
GRIP={}
for p in sorted(glob.glob('assets/gear/*.png')):
    wid=os.path.basename(p)[:-4]; t=wid[:2]; m=mask(p); h,w=m.shape
    cols=np.where(m.any(0))[0]; L,R=cols.min(),cols.max()
    def thin_center(x0,x1):
        cs=[]
        for x in range(int(x0),int(x1)+1):
            rs=runs(m[:,x])
            if len(rs)==1 and rs[0][1]-rs[0][0] < .3*h: cs.append((rs[0][0]+rs[0][1])/2)
        return float(np.median(cs)) if cs else h/2
    if t=='bw':
        xs=range(int(.44*w),int(.56*w)); ys=[]
        for x in xs:
            rs=[r for r in runs(m[:,x]) if r[1]-r[0]>4]
            if rs: ys.append((rs[-1][0]+rs[-1][1])/2)
        GRIP[wid]=[.5, round(float(np.median(ys))/h,3) if ys else .7]
    elif t in ('ax','mg','sp'):
        gx=L+.14*(R-L)
        GRIP[wid]=[round(gx/w,3), round(thin_center(L+.06*(R-L), L+.24*(R-L))/h,3)]
    else:
        span=[(m[:,x].sum() if True else 0) for x in range(w)]
        lim=int(L+.5*(R-L)); g=max(range(L+3,lim), key=lambda x: np.ptp(np.where(m[:,x])[0]) if m[:,x].any() else 0)
        gx=L+.55*(g-L); gy=thin_center(L+.15*(g-L), g-.12*(g-L))
        GRIP[wid]=[round(gx/w,3), round(gy/h,3)]
# 防具: 部品ごとに「上の端の中心」と「下側の中心」を基準(段階0)にそろえる(拡大・回転・移動)
def band_center(m,y0,y1):
    xs=np.where(m[int(y0):int(y1)+1].any(0))[0]
    if not len(xs): return None
    sub=m[int(y0):int(y1)+1]; cx=np.where(sub)[1].mean(); return float(cx)
def part_pts(p,part):
    m=mask(p); h,w=m.shape; rows=np.where(m.any(1))[0]; T,B=rows.min(),rows.max(); H=B-T
    if part in ('fore',): a=(band_center(m,T,T+.1*H),T+.05*H); b=(band_center(m,B-.12*H,B),B-.06*H)
    elif part=='shin': a=(band_center(m,T,T+.1*H),T+.05*H); b=(band_center(m,T+.6*H,T+.7*H),T+.65*H)
    elif part in ('upper','thigh'): a=(band_center(m,T,T+.12*H),T+.06*H); b=(band_center(m,B-.12*H,B),B-.06*H)
    else: a=(band_center(m,T,T+.1*H),T); b=(band_center(m,B-.1*H,B),B)
    cols=np.where(m[int(T+.45*H):int(T+.55*H)].any(0))[0]; wid=cols.max()-cols.min()
    # 画像の座標を「高さ=1、横の中心=0」にする
    f=lambda q:[(q[0]-w/2)/h,q[1]/h]
    return f(a),f(b),wid/h,h
FIT={}
def info(p,part):
    m=mask(p); h,w=m.shape; rows=np.where(m.any(1))[0]; T,B=rows.min(),rows.max(); H=B-T
    if part=='fore': anc=(band_center(m,B-.12*H,B),B-.06*H)          # 手(いちばん下)
    elif part=='shin': anc=(band_center(m,T+.6*H,T+.7*H),T+.65*H)    # 足首
    elif part=='torso': anc=(band_center(m,T+.45*H,T+.55*H),T)       # 胴の真ん中の上の端
    else: anc=(band_center(m,T,T+.15*H),T)                            # 腰: ベルトの上の端
    cols=np.where(m[int(T+.45*H):int(T+.55*H)].any(0))[0]; wid=cols.max()-cols.min()
    return [(anc[0]-w/2)/h,anc[1]/h], H/h, wid/h
for part,pre,base,wmax in [('thigh','f','f0',1.2),('fore','g','g0',1.5),('shin','f','f0',1.3),('torso','b','b0',1.25),('waist','k','k0',1.2)]:
    ra,rH,rw=info(f'assets/armor/{base}/{part}.png',part)
    for i in range(1,15):
        p=f'assets/armor/{pre}{i}/{part}.png'
        if not os.path.exists(p): continue
        a,H,ww=info(p,part)
        s=rH/H                      # 絵の中身の高さを基準にそろえる
        if part=='torso': s=min(s,1.0)
        if part=='torso' and i!=5: continue  # 胴は豪牙だけ(持ち主の指摘)。ほかは今のまま
        if ww*s>wmax*rw: s=max((.85 if part=='thigh' else .72)*min(1,rH/H), wmax*rw/ww)  # 太すぎる物は小さく(小さくしすぎない)
        FIT[f'{pre}{i}/{part}']=[round(float(x),4) for x in (a[0],a[1],ra[0],ra[1],s,0)]
os.makedirs('js',exist_ok=True)
open('js/fit.js','w').write('// tools/fit_calc.py が作る。武器の持ち手(横・縦の割合)と、防具の部品の位置合わせ [元の点x,y, 合わせる点x,y, 大きさ, 回転](高さ=1、横の中心=0)\nexport const GRIP = '+json.dumps(GRIP)+';\nexport const FIT = '+json.dumps(FIT)+';\n')
print(json.dumps(FIT,indent=0)[:1500]); print({k:v for k,v in GRIP.items() if k.endswith('0') or k.endswith('6')})
