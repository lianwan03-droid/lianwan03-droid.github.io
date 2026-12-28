from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, sys, time, os, wave, subprocess as sp
from pathlib import Path
from functools import lru_cache
D=Path(__file__).parent.resolve()
os.chdir(D)
ff=sys.argv[1]
W,H=1920,1080
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
@lru_cache
def font(s,bold=True):
    from font_paths import face_file
    return ImageFont.truetype(face_file('Bold' if bold else 'Regular'),s)
orig=Image.open('raw/cafe.png').convert('RGB')
wide=Image.open('raw/wide.png').convert('RGB')
bg=Image.new('RGB',(W,H),'#fafafa')
d=ImageDraw.Draw(bg)
for x in range(10,W,27):
    for y in range(10,H,27):d.ellipse((x,y,x+2,y+2),fill='#e5e5e5')
ink='#19191c';purple='#6752ed';gray='#77767e'
def text(d,xy,s,size,color=ink,anchor='mm',bold=True):
    d.text(xy,s,font=font(size,bold),anchor=anchor,fill=color)
def card(im,rect,r=22):
    layer=Image.new('RGBA',im.size)
    ImageDraw.Draw(layer).rounded_rectangle(tuple(x+(6 if i%2 else 0) for i,x in enumerate(rect)),r,fill=(20,18,45,32))
    layer=layer.filter(ImageFilter.GaussianBlur(15))
    im.paste(layer,mask=layer)
    d=ImageDraw.Draw(im)
    d.rounded_rectangle(rect,r,fill='white',outline='#e6e6e9',width=2)
    return d
d=card(bg,(485,48,1435,134),34)
for i,label in enumerate(['产品抠图','AI 消除','AI 扩图','变清晰','改尺寸']):
    x=580+i*190
    text(d,(x,90),label,32,ink,'mm',False)
    if i<4:d.line((x+95,74,x+95,110),fill='#d7d7dc',width=2)
text(d,(64,86),'挖物画布',36,ink,'lm')
text(d,(1850,86),'操作演示',28,gray,'rm',False)
def press(d,t,rect,label,size=32,col=purple):
    d.rounded_rectangle(rect,16,fill=col)
    x,y=(rect[0]+rect[2])//2,(rect[1]+rect[3])//2
    text(d,(x,y-2),label,size,'white')
panel=bg.copy()
d=card(panel,(1327,218,1777,856),30)
text(d,(1365,282),'AI 扩图',43,ink,'lm')
text(d,(1365,364),'目标比例',30,gray,'lm',False)
for i,txt in enumerate(['1:1','16:9','9:16']):
    x=1365+i*130
    d.rounded_rectangle((x,403,x+115,479),14,outline='#dedee4',width=2)
    text(d,(x+58,441),txt,30)
text(d,(1365,540),'清晰度',30,gray,'lm',False)
d.rounded_rectangle((1365,581,1737,654),14,fill='#f0eefc')
text(d,(1550,617),'1K',31,purple)
press(d,0,(1365,710,1737,804),'开始扩图',34)
o=orig.resize((548,726),Image.Resampling.LANCZOS)
result=wide.resize((1424,802),Image.Resampling.LANCZOS)
def frame(t):
    if t<3.53:
        a=smooth((t-1.1)/.37)
        im=(Image.blend(bg,panel,a) if 0<a<1 else panel.copy() if a else bg.copy())
        d=ImageDraw.Draw(im)
        if t>.89:press(d,t,(874,59,1046,123),'AI 扩图')
        x=round(960-a*216)
        if t>=1.98:
            press(d,t,(1495,403,1610,479),'16:9',30)
            for start,end in [(193,x-274),(x+274,1295)]:
                d.rectangle((start,230,end,850),fill='#eeebfc')
                for yy in range(230,850,24):
                    for xx in range(start,end-23,24):
                        if ((xx-start)//24+(yy-230)//24)%2==0:d.rectangle((xx,yy,xx+23,yy+23),fill='#e2dff6')
            d.rounded_rectangle((188,226,1301,854),6,outline=purple,width=4)
            im.paste(o.resize((468,620)),(x-234,230))
        else:
            im.paste(o,(x-274,177))
            d.rectangle((x-277,174,x+276,905),outline=purple,width=3)
        if t>=2.89:
            press(d,t,(1365,710,1737,804),'正在扩图…',31,'#998def')
            text(d,(1552,902),'已跳过等待',26,gray)
        if t<3.2:
            stages=[(0,1220,760),(.89,1000,105),(1.2,1000,105),(1.98,1571,460),(2.23,1571,460),(2.89,1590,766),(3.23,1590,766)]
            for m,n in zip(stages,stages[1:]):
                if m[0]<=t<n[0]:
                    k=smooth((t-m[0])/(n[0]-m[0]));px=round(m[1]*(1-k)+n[1]*k);py=round(m[2]*(1-k)+n[2]*k)
                    for at in [.89,1.98,2.89]:
                        if 0<t-at<.21:
                            R=int((t-at)*172)+10; d.ellipse((px-R,py-R,px+R,py+R),outline='#b8aaff',width=5)
                    pts=[(px+dx,py+dy) for dx,dy in [(0,0),(6,50),(19,39),(30,60),(40,55),(28,33),(45,31),(0,0)]]
                    d.polygon(pts,fill='#141414');d.line(pts,fill='white',width=3,joint='curve')
                    break
        line='原图是竖版' if t<1.1 else '选「AI 扩图」，比例改成 16:9'
        text(d,(960,985),line,45)
    else:
        im=bg.copy();d=ImageDraw.Draw(im)
        d.rectangle((415,35,1500,160),fill='#fafafa')
        text(d,(960,80),'竖图扩成横幅',46)
        a=smooth((t-3.68)/.94)
        w=round(303+409*a)
        if t<3.68: im.paste(orig.resize((606,802)),(657,144))
        else: im.paste(result.crop((712-w,0,712+w,802)),(960-w,144))
        if t<5.3:
            for x in [657,1263]:
                for y in range(144,938,27):d.line((x,y,x,y+14),fill='white',width=4)
        if t>4.54:
            text(d,(960,1010),'门没有被拉扁，两边多了露天座位',42)
        else:text(d,(960,1010),'向两侧延展',42)
    return im
def fx():
    rng=np.random.default_rng(6203)
    N=312000
    out=np.zeros(N)
    def rustle(at,dur,attack,amp,k):
        n=int(48000*dur); t=np.arange(n)/48000
        noise=rng.normal(size=n);noise=np.convolve(noise,np.ones(k)/np.sqrt(k),'same')
        out[int(at*48000):int(at*48000)+n]+=noise*amp*(1-np.exp(-t/attack))*np.exp(-4*t/dur)*np.minimum(1,(dur-t)/.02)
    for a in [.89,1.98,2.89]:
        rustle(a,.055,.001,.14,9);rustle(a+.065,.04,.0003,.08,4)
    rustle(.01,.45,.018,.032,13);rustle(3.52,1.5,.28,.085,42)
    rustle(4.54,.13,.002,.12,12)
    out+=np.convolve(rng.normal(size=N),np.ones(100)/10,'same')*.0028
    with wave.open('demo.wav','wb') as w:
        w.setparams((1,2,48000,0,'NONE','NONE'));w.writeframes((np.clip(out,-.98,.98)*32767).astype('<i2').tobytes())
fx()
if len(sys.argv)>2:
    check=Image.new('RGB',(960,540))
    for i,t in enumerate([.2,1.6,2.44,3.18,4.12,5.8]):check.paste(frame(t).resize((320,180)),(i%3*320,i//3*180))
    check.crop((0,0,960,360)).save('demo_check.jpg',quality=91)
t0=time.perf_counter()
small=len(sys.argv)>2
n=30 if small else 390
cmd=[ff,'-loglevel','error','-y','-f','rawvideo','-s','1920x1080','-pix_fmt','rgb24','-r','60','-i','-','-i','demo.wav','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','15','-c:a','aac','-ar','48000','-ac','2','-b:a','192k','-shortest','testdemo.mp4' if small else 'demo.mp4']
p=sp.Popen(cmd,stdin=sp.PIPE)
for i in range(n):p.stdin.write(frame(i*6.5/n).tobytes())
p.stdin.close();assert p.wait()==0
print(n,round(time.perf_counter()-t0,2))
