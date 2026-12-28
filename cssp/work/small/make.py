"""小旺别玩啦 · 闹钟商品图实测
Python 3.12 + Skia + ffmpeg. All camera coordinates normalized against source.
Use run.ps1 --bench, --inspect, --render. Only an explicit config allows export.
"""
from pathlib import Path
import argparse, os, time, subprocess as sp, math, json, wave, sys
import numpy as np
from PIL import Image
import skia as s
from functools import lru_cache
B=Path(__file__).resolve().parent
os.chdir(B)
OUT=B.parent.parent/'outputs'/'小旺'
W,H,F,D=1080,1920,60,22
ff=os.getenv('FF','ffmpeg')
opts=argparse.ArgumentParser()
for flag in ('bench','inspect','render','covers'):
    opts.add_argument('--'+flag, action='store_true')
a=opts.parse_args()

# 色彩和字形
paper,ink,white,yel=0xfff9f7ef,0xff122523,0xffffffff,0xffe0ff42
muted,mute_ink=0xffaebab6,0xff556462
sys.path.insert(0,str(B.parent))
from font_paths import face_file
family=[s.Typeface.MakeFromFile(face_file(f)) for f in ('Bold','Heavy','Medium','DIN')]
assert all(family)
L=s.SamplingOptions(s.FilterMode.kLinear)
pix=np.zeros((H,W,4),np.uint8)
surface=s.Surface.MakeRasterDirect(s.ImageInfo.MakeN32Premul(W,H),pix)
c=surface.getCanvas()
def clamp(x,a=0,b=1):return min(b,max(a,x))
def e(x):return 1-(1-clamp(x))**4
def sm(x):
    u=clamp(x)
    return u*u*(3-2*u)
def mix(a,b,u):return a*(1-u)+b*u
def box(x,y,w,h):return s.Rect.MakeXYWH(x,y,w,h)
def paint(k):return s.Paint(Color=k,AntiAlias=True)
def stroke(k,th):return s.Paint(Color=k, AntiAlias=True, Style=s.Paint.kStroke_Style, StrokeWidth=th, StrokeCap=s.Paint.kRound_Cap, StrokeJoin=s.Paint.kRound_Join)
def rect(x,y,w,h,k):
    c.drawRect(box(x,y,w,h),paint(k))
def line(x,y,a,b,k,th=3):
    c.drawLine(x,y,a,b,stroke(k,th))
def circle(x,y,r,k,th=0):
    c.drawCircle(x,y,r,stroke(k,th) if th else paint(k))
@lru_cache(None)
def font(sz,i):
    f=s.Font(family[i],sz)
    f.setSubpixel(True)
    return f
def tx(t,x,y,sz,k=ink,i=0,al=0):
    f=font(sz,i);w=f.measureText(t);x=x-w*al
    c.drawString(t,x,y,f,paint(k));return w
def grad(y,Y,k,l,w=W):
    c.drawRect(box(0,y,w,Y-y),s.Paint(Shader=s.GradientShader.MakeLinear([(0,y),(0,Y)],[k,l])))
def draw_partial(path,u,col,th):
    if u<=0:return
    m=s.PathMeasure(path,False)
    seg=s.Path()
    m.getSegment(0,m.getLength()*clamp(u),seg,True)
    c.drawPath(seg,stroke(0x5a05130f,th+5))
    c.drawPath(seg,stroke(col,th))
def circlemark(x,y,rx,ry,u=1,th=10,col=yel):
    if u<=0:return
    c.save();c.translate(x,y);c.rotate(-9)
    p=s.Path();p.moveTo(.27*rx,-.95*ry)
    p.cubicTo(-.22*rx,-1.28*ry,-1.18*rx,-.42*ry,-.97*rx,.31*ry)
    p.cubicTo(-.75*rx,1.19*ry,.59*rx,1.23*ry,.95*rx,.43*ry)
    p.cubicTo(1.31*rx,-.35*ry,.66*rx,-1.27*ry,-.19*rx,-.86*ry)
    draw_partial(p,u,col,th);c.restore()
def underline(x,y,w,k=yel,u=1,th=12):
    if u<=0:return
    p=s.Path();p.moveTo(x,y+3);p.quadTo(x+w*.44,y-15,x+w,y)
    m=s.PathMeasure(p,False);seg=s.Path();m.getSegment(0,m.getLength()*clamp(u),seg,True)
    c.drawPath(seg,stroke(k,th))

# Inputs: no composited "result" or drawn restoration. Decode the supplied full-frame photos.
def photo(path):
    bgra=np.ascontiguousarray(np.asarray(Image.open(path).convert('RGBA'))[:,:,[2,1,0,3]])
    return s.Image.fromarray(bgra,s.ColorType.kBGRA_8888_ColorType,s.AlphaType.kPremul_AlphaType)
conf=json.loads(Path('assets.json').read_text('utf-8-sig'))
demo=not conf.get('result2')
if demo:
    assert not a.render
    conf.setdefault('scene2',conf['before'])
    conf.setdefault('result2',conf['scene2'])
    conf.setdefault('mask2',conf['mask'])
im={k:photo(conf[k]) for k in ['before','after','source','scene2','result2']}
ar=im['before'].width()/im['before'].height()
ar2=im['scene2'].width()/im['scene2'].height()
if not demo:
    assert abs(im['after'].width()/im['after'].height()-ar)<.025
    assert abs(im['result2'].width()/im['result2'].height()-ar2)<.025
def maskimage(key):
    m=Image.open(conf[key])
    a=np.array(m.getchannel(conf['mask_channel']) if conf.get('mask_channel') else m.convert('L'))
    if conf.get('invert'):a=255-a
    l,t,r,b=Image.fromarray(a).getbbox()
    if key=='mask':assert (l,t,r,b)==(1010,566,1422,959)
    assert np.min(a[t:b,l:r])==255
    rgba=np.empty((*a.shape,4),np.uint8);rgba[:,:,:3]=[221,255,32];rgba[:,:,3]=np.uint8(np.float32(a)*.30)
    rgb=np.uint8(np.uint16(rgba[:,:,:3])*np.uint16(rgba[:,:,3:])/255)
    rgba[:,:,:3]=rgb[:,:,::-1]
    return s.Image.fromarray(rgba,s.ColorType.kBGRA_8888_ColorType,s.AlphaType.kPremul_AlphaType),(l/m.width,t/m.height,r/m.width,b/m.height)
im['selected'],roi=maskimage('mask')
im['newselected'],roi2=maskimage('mask2')
sx,sy,sw,sh=conf['stool']
cx,cy=conf['clock']
fx,fy=conf.get('feet2',conf['feet'])
hx,hy=conf['shadow']
ox,oy,ow=conf['overview']
ox2,oy2,ow2=conf.get('overview2',conf['overview'])
sx2,sy2,sw2=conf.get('crop2',(.762,.694,.538))
def cam(y,h,xmid,ymid,span,w=W,X=0,ratio=ar):
    iw=max(w/span,h*ratio);ih=iw/ratio
    x=X+clamp(w/2-xmid*iw,w-iw,0);top=y+clamp(h/2-ymid*ih,h-ih,0)
    return (X,y,w,h,x,top,iw,ih)
def draw(k,m,frac=1):
    X,y,w,h,x,t,iw,ih=m
    c.save();c.clipRect(box(X,y,w,h*frac))
    c.drawImageRect(im[k],box(x,t,iw,ih),L);c.restore()
def pos(m,x,y):return m[4]+m[6]*x,m[5]+m[7]*y
def marked(m,progress):
    mx,my=pos(m,sx,sy);rx=m[6]*sw*.555;ry=m[7]*sh*.60
    circlemark(mx,my,rx,ry,progress)
    return mx,my,rx,ry
def point(x,y,u):
    if u<=0:return
    v=e(u/.38)
    p=s.Path();p.moveTo(537,1479);p.quadTo(max(648,x-105),1512,x-6,y)
    draw_partial(p,v,yel,9)
    p=s.Path();p.moveTo(x-59,y+37);p.lineTo(x-6,y);p.lineTo(x+12,y+61)
    draw_partial(p,e((u-.15)/.12),yel,9)
def wipe(m,u,show=True,before='before',after='after'):
    draw(before,m)
    if u<=0:return
    X,y,w,h=m[:4]
    a=X+(1-u)*w
    c.save();c.clipRect(box(a,y,w*u,h))
    draw(after,m);c.restore()
    if u<1 and show:
        line(a,y,a,y+h,yel,6);b=y+h*.4
        circle(a,b,30,yel)
        for side in [-1,1]:
            for j in [-1,1]:line(a+side*16,b,a+side*6,b+j*10,ink,4)
def progress(t,ln=True):
    # 与平台标题、互动栏保持距离。
    x=66;K=paper if ln else ink
    tx('挖物实测',x,158,39,K,0)
    line(251,127,251,155,0x7bffffff if ln else 0x7b102019,2)
    tx('商品图',277,158,37,K,2)
    for n,(l,r) in enumerate(zip([0,2.45,5.35,10.5,16.1],[2.45,5.35,10.5,16.1,D])):
        x=618+n*70
        rect(x,142,57,5,0x52ffffff if ln else 0x52102019)
        rect(x,142,57*clamp((t-l)/(r-l)),5,yel if ln else ink)
def headline(s1,s2,u=None,light=False,sz=98,second=100):
    k,col=(ink,ink) if light else (paper,yel)
    tx(s1,59,326,sz,k,1)
    v=1 if u is None else e(u/.29)
    if v<=0:return
    c.save();c.clipRect(box(0,342,W,122));c.translate(0,115*(1-v))
    if light:rect(59,414,font(second,1).measureText(s2),46,yel)
    tx(s2,60,443,second,col,1);c.restore()
def lower(first,second='',light=False):
    tx(first,64,1488,65,ink if light else paper,0)
    if second:tx(second,66,1574,46,mute_ink if light else muted,2)
def scene_m(z=1):
    return cam(527,794,ox,oy,ow/z)
def intro(t):
    c.clear(ink)
    if t>=1.14:
        u=t-1.14
        progress(t)
        headline('凳子没了，','桌角多了一层？')
        v=e(u/.41)
        m=cam(525,796,.738,.799,.35-.087*v)
        draw('after',m)
        x,y=pos(m,.733,.801)
        circlemark(x,y,269,223,sm((u-.086)/.39),10)
        lower('哪里出了问题？')
        return
    m=scene_m(1+.038*(1-e(t/.52))+.011*t)
    draw('before',m)
    progress(t)
    headline('买闹钟，','还送凳子？',t-.16,sz=114,second=112)
    x,y,rx,ry=marked(m,sm((t-.12)/.53))
    v=e((t-.38)/.2)
    if v>0:
        c.save();c.translate(0,20*(1-v));lower('就它最抢镜。');c.restore()
        point(x-.27*rx,y+ry+14,t-.56)
def source(t):
    u=t-2.45
    if u<1.42:
        c.clear(white);progress(t,False)
        headline('先给白底图','换个背景',None,True)
        q=im['source'].width()/im['source'].height()
        w=956-60*e(u/.7)+38*u
        m=cam(493,922,.5,.5,1,w,515-w/2,q)
        draw('source',m)
        lower('放到旧店的木柜台上',light=True)
    else:
        c.clear(ink);progress(t)
        headline('场景有了，','蓝凳有点多余。')
        m=scene_m(1+.08*(1-e((u-1.42)/.5))+.013*(u-1.42))
        draw('before',m)
        marked(m,sm((u-1.83)/.4))
        lower('只去掉这把凳子')
def select(t):
    u=t-5.35
    c.clear(ink);progress(t)
    headline('在挖物里','用 AI 消除')
    v=sm(u/.68)
    m=cam(524,784,mix(ox,sx,v),mix(oy,sy,v),mix(ow/1.01,sw*1.94,v))
    draw('before',m)
    p=sm((u-.71)/1.32)
    mask_anim(m,roi,'selected',p)
    if u<1.91:lower('框住整把凳子','别漏了地上的影子')
    else:
        lower('等等，框到桌角了。')
        x,y=pos(m,.735,.819)
        circlemark(x,y,121,92,sm((u-1.98)/.42),8,white)
def mask_anim(m,roi,key,p):
    if p>0:
        # 真实矩形选区数据。动态展开仅用于解说。
        a,b=pos(m,*roi[:2]);d,g=pos(m,*roi[2:])
        area=box(a,b,(d-a)*p,(g-b)*p)
        c.save();c.clipRect(area);draw(key,m);c.restore()
        c.drawRect(area,stroke(0x4f021411,9));c.drawRect(area,stroke(yel,5))
        if 0<p<1:
            x,cut=mix(a,d,p),mix(b,g,p)
            circle(x,cut,28,0x4cffffff);circle(x,cut,27,white,4);circle(x,cut,6,white)
def diagnose(t):
    c.clear(ink);progress(t)
    u=t-8.55
    headline('第一次消除','桌沿错位了。')
    m=cam(524,784,.746,.793,.377-.055*sm((u-.58)/1.15))
    wipe(m,sm((u-.043)/.62))
    x,y=pos(m,.741,.8)
    circlemark(x,y,217,170,sm((u-.75)/.37),9)
    lower('消除前' if u<.35 else '消除后','这张先别用。' if u>.65 else '')
def retry(t):
    c.clear(ink);progress(t)
    u=t-10.5
    if u<2.85:
        headline('重做场景图','拉开一点距离')
        m=cam(524,784,ox2,oy2,ow2/(1+.025*u/2.8),ratio=ar2)
        draw('scene2',m)
        x,y=pos(m,.587,.663);X,Y=pos(m,.729,.663)
        v=e((u-.6)/.39)
        if v>0:
            a=mix((x+X)/2,x,v);b=mix((x+X)/2,X,v)
            for co,th in [(0x99331410,12),(yel,7)]:
                line(a,y,b,Y,co,th)
                for j in [-1,1]:
                    line(a,y,a+22*v,y+j*19*v,co,th);line(b,Y,b-22*v,Y+j*19*v,co,th)
        lower('让凳子离桌子远一点')
    else:
        headline('再框一次','这回避开桌沿')
        v=sm((u-2.85)/.65)
        m=cam(524,784,mix(ox2,sx2,v),mix(oy2,sy2,v),mix(ow2/1.025,sw2,v),ratio=ar2)
        draw('scene2',m)
        mask_anim(m,roi2,'newselected',sm((u-3.48)/1.24))
        lower('只选凳子和它的影子')
def pair(t):
    u=t-16.1
    c.clear(ink);progress(t)
    if u<1.86:
        headline('第二次消除','桌沿保住了。')
        m=cam(524,784,sx2,sy2,sw2,ratio=ar2)
        v=sm((u-.096)/.68);wipe(m,v,True,'scene2','result2')
        if v<.46:lower('消除前')
        else:
            lower('地面还有轻微色差','右上角能看到一条边')
            x,y=pos(m,.897,.483)
            circlemark(x,y,105,65,sm((u-.76)/.39),7)
    else:
        headline('检查钟脚','看边缘和投影')
        w=conf.get('feet_span2',.39)
        for j,k in enumerate(['scene2','result2']):
            y=515+j*442
            m=cam(y,430,fx,fy,w/(1+.027*(u-1.86)),ratio=ar2)
            draw(k,m)
            label='消除前' if not j else '消除后'
            rect(41,y+26,163,63,ink if not j else yel)
            tx(label,122,y+73,41,paper if not j else ink,0,.5)
        tx('这次，钟脚和投影没变。',63,1517,64,paper)
def ending(t):
    u=t-19.85
    c.clear(ink);progress(t)
    headline('上架前，','记得放大检查。',u-.11)
    m=cam(524,784,ox2,oy2,ow2/(1+.024*sm(u/2.1)),ratio=ar2)
    wipe(m,sm((u-.18)/.61),True,'scene2','result2')
    if u<.85:lower('消除前' if u<.47 else '消除后')
    else:
        c.save();c.translate(0,25*(1-e((u-.85)/.3)))
        tx('这张，我会再修。',62,1488,87,paper)
        underline(420,1528,260,yel,e((u-1.09)/.3),10);c.restore()
def frame(i):
    t=i/F
    if t<2.45:intro(t)
    elif t<5.35:source(t)
    elif t<8.55:select(t)
    elif t<10.5:diagnose(t)
    elif t<16.1:retry(t)
    elif t<19.85:pair(t)
    else:ending(t)
    for pivot in (2.45,3.87,10.5,19.85):
        u=t-pivot
        if -.035<u<.09:rect(0,0,W,H,(int(214*(1-abs(u)/(.09 if u>=0 else .035)))<<24)|0xffffff)
    if demo:tx('TEST',532,1702,76,yel,3,.5)
    return pix

def cover(horizontal):
    global c
    old=c; cw,ch=(1440,1080) if horizontal else (1080,1440)
    surf=s.Surface(cw,ch);c=surf.getCanvas();c.clear(ink)
    h=860 if horizontal else 840
    m=cam(ch-h,h,ox,oy,ow if horizontal else ow,w=cw)
    draw('before',m);marked(m,1)
    if horizontal:
        tx('买闹钟，',60,159,144,paper,1)
        tx('还送凳子？',595,159,150,yel,1)
    else:
        tx('买闹钟，',67,248,158,paper,1)
        tx('还送凳子？',55,473,188,yel,1)
    c=old;return surf.makeImageSnapshot()

def check():
    seq=[.97,1.84,2.98,4.8,6.85,8.17,9.99,11.8,13.8,15.71,16.44,17.36,18.8,20.12,21.56]
    ww,hh=153,272;surf=s.Surface(ww*5,hh*3);cc=surf.getCanvas()
    for j,t in enumerate(seq):
        frame(round(t*F))
        cc.drawImageRect(surface.makeImageSnapshot(),box(ww*(j%5),hh*(j//5),ww,hh),L)
    surf.makeImageSnapshot().save('check.jpg',s.kJPEG,87)
    surf=s.Surface(786,372);cc=surf.getCanvas();cc.clear(ink)
    for j,(x,w) in enumerate([(0,279),(290,496)]):cc.drawImageRect(cover(j),box(x,0,w,372),L)
    surf.makeImageSnapshot().save('covercheck.jpg',s.kJPEG,87)
def export(bench):
    seq=[int(F*t)+i for t in (1,3,5.59,7.63,10.2,13.7,16.46) for i in range(9)] if bench else range(round(F*D))
    target='probe.mp4' if bench else 'picture.mp4'
    cmd=[ff,'-hide_banner','-v','error','-y','-f','rawvideo','-pix_fmt','bgra','-s','1080x1920','-r','60','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-crf','16','-preset','veryfast','-threads','6','-movflags','+faststart',target]
    start=time.perf_counter();proc=sp.Popen(cmd,stdin=sp.PIPE)
    for j,i in enumerate(seq):
        proc.stdin.write(memoryview(frame(i)))
        if (j+1)%180==0:print(j+1,'frames',round(time.perf_counter()-start,2),'sec',flush=True)
    proc.stdin.close()
    if proc.wait():raise RuntimeError('Encoder failure')
    sec=time.perf_counter()-start;print(len(seq),'frames',round(sec,3),'seconds',round(len(seq)/sec,2),'fps')
if a.bench:export(True)
if a.inspect:check()
if a.covers:
    for n,tag in enumerate(('竖版3x4','横版4x3')):
        cover(n).save(str(OUT/('小旺-封面-'+tag+'.jpg')),s.kJPEG,96)
if a.render:export(False)
