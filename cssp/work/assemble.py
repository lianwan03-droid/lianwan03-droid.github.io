from pathlib import Path
import subprocess as sp, os, sys, math, time,json
os.chdir(Path(__file__).parent)
exe=sys.argv[1]
test='--test' in sys.argv
def pad(t,fmt):
    n=round(t*1000)
    return ('%02d:%02d:%02d,%03d'%(n//3600000,n//60000%60,n//1000%60,n%1000)) if fmt=='srt' else ('%d:%02d:%02d.%02d'%(n//3600000,n//60000%60,n//1000%60,(n//10)%100))
def run(params):
    t=time.monotonic()
    ret=sp.run([exe,'-loglevel','info','-nostats','-y',*params],capture_output=True)
    st=ret.stderr.decode('utf8','ignore')
    print(round(time.monotonic()-t,2),'\n'.join(x for x in st.splitlines() if 'fontselect' in x or 'frame=' in x)[-650:])
    if ret.returncode:raise Exception(st[-1800:])
def segment(name,pts,length,volume):
    return dict(name=name,lines=pts,length=length,vol=volume)
A=segment('raw/A',[
(5.24,6.20,'我说的是'),
(6.29,7.96,'给我一点私人空间！'),
(10.13,10.89,'这么多'),
(11.09,11.76,'够吗？'),
(13.22,14.73,'连木纹都接上了'),
(15.78,16.40,'老板'),
(16.45,16.76,'嗯？'),
(16.80,18.66,'他已经被开了三回了')
],19.7,5.0)
B=segment('raw/B',[
(.69,1.47,'上回'),
(1.92,3.89,'裁缝让我把裤腿放长两寸'),
(3.96,4.99,'你放了多少？'),
(5.97,7.05,'到下个路口'),
(8.67,9.66,'那这张呢？'),
(10.03,11.25,'店里要做横幅'),
(11.33,12.60,'照片拍竖了'),
(13.19,14.32,'把门拉宽？'),
(14.43,15.29,'门别动'),
(15.38,17.63,'把两边的街接出来')
],19.85,5.6)
demo=segment('demo',[],6.5,10.0)
segs=[A,B,demo]
if not test:
    segs+=[json.loads(Path('c.json').read_text(encoding='utf-8-sig'))]
ass=r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Film,PingFang SC Bold,72,&H00FFFFFF,&H00FFFFFF,&H0017100E,&H60090603,-1,0,0,0,100,100,1,0,1,3.4,2,2,60,60,79,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ass=ass.replace('PingFang SC Bold',os.getenv('CSSP_SUBTITLE_FONT','PingFang SC Bold'))
srt=''
tt=0;n=1;args=[];filters=[];order=''
for i,seg in enumerate(segs):
    length=seg['length']
    for a,b,txt in seg['lines']:
        ass+=f"Dialogue: 0,{pad(tt+a,'ass')},{pad(tt+b,'ass')},Film,,0,0,0,,{txt}\n"
        srt+=f"{n}\n{pad(tt+a,'srt')} --> {pad(tt+b,'srt')}\n{txt}\n\n";n+=1
    args+=['-i',seg['name']+'.mp4']
    filters.append(f'[{i}:v]setpts=PTS-STARTPTS,fps=60,trim=end_frame={round(length*60)},setpts=N/(60*TB),setsar=1,format=yuv420p[v{i}]')
    filters.append(f"[{i}:a]aresample=48000,atrim=duration={length},asetpts=PTS-STARTPTS,volume={seg['vol']}dB,afade=t=in:st=0:d={.003 if i==0 else .025},afade=t=out:st={length-.05}:d=0.05[a{i}]")
    order+=f'[v{i}][a{i}]'
    tt+=length
Path('ep03.ass').write_text(ass,encoding='utf-8-sig')
Path('ep03.srt').write_text(srt,encoding='utf-8-sig')
filters.append(order+f'concat=n={len(segs)}:v=1:a=1[vid][aud]')
filters.append('[aud]alimiter=limit=0.86:level=false:attack=4:release=60:latency=true[outa]')
filters.append("[vid]fps=60,ass=ep03.ass:fontsdir=fonts[outv]")
params=[*args,'-filter_complex',';'.join(filters),'-map','[outv]','-map','[outa]','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','17','-maxrate','20M','-bufsize','32M','-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','192k','-ar','48000','-ac','2']
if test:params+=['-t','7.5','test.mp4']
else:params+=['../outputs/官号/挖物宇宙03-相亲桌.mp4']
run(params)
print('length',tt)
if not test:
    import shutil
    shutil.copyfile('ep03.srt','../outputs/素材/挖物宇宙03-相亲桌.srt')



