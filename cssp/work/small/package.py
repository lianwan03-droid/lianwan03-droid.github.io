"""将锁定画面与拟音合成。可选配音文件 voice.wav，已按最终时间线对齐。"""
from pathlib import Path
import os, subprocess as sp,re,sys,json
B=Path(__file__).resolve().parent
os.chdir(B)
ff=os.getenv('FF','ffmpeg')
OUT=B.parent.parent/'outputs'/'小旺'
assert Path('assets.json').exists()
assert Path('picture.mp4').stat().st_mtime>=Path('assets.json').stat().st_mtime
target=OUT/'小旺-买闹钟还送凳子.mp4'
args=[ff,'-loglevel','error','-y','-i','picture.mp4','-i','fx.wav']
limiter='aresample=192000,alimiter=limit=0.73:attack=4:release=45:level=false:latency=true,aresample=48000'
if Path('voice.wav').exists():
    args+=['-i','voice.wav','-filter_complex','[1:a]volume=-9dB[fx];[2:a]aformat=sample_rates=48000:channel_layouts=stereo[vo];[fx][vo]amix=inputs=2:duration=first:normalize=0,'+limiter+'[sound]','-map','0:v','-map','[sound]']
else:
    args+=['-map','0:v','-map','1:a','-af',limiter]
args+=['-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(target)]
sp.run(args,check=True)
a=sp.run([ff,'-hide_banner','-xerror','-i',str(target),'-af','ebur128=peak=true:framelog=verbose','-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace',check=True)
Path('validate.log').write_text(a.stderr,encoding='utf-8')
print('\n'.join(x for x in a.stderr.splitlines() if any(k in x for k in ('Duration','Video:','Audio:','LUFS','Peak:','frame='))))
print(target.name,target.stat().st_size)
assert '1920' in a.stderr and '60 fps' in a.stderr and '1080' in a.stderr
assert re.search(r'frame=\s*1320\b',a.stderr)
assert '00:00:22.00' in a.stderr
