import subprocess as sp,os,sys
from pathlib import Path
os.chdir(Path(__file__).parent)
ff=sys.argv[1]
graph="""
[0:v]split=2[c1][c2];
[1:v]split=2[p1][p2];
[p1]trim=start_frame=2:end_frame=94,setpts=PTS-STARTPTS,setsar=1[o1];
[c1]trim=start_frame=92:end_frame=159,setpts=PTS-STARTPTS,crop=1152:648:366:0,scale=1920:1080:flags=lanczos,setsar=1[o2];
[c2]trim=start_frame=159:end_frame=431,setpts=PTS-STARTPTS,setsar=1[o3];
[p2]trim=start_frame=98:end_frame=191,setpts=PTS-STARTPTS,setsar=1[o4];
[o1][o2][o3][o4]concat=n=4:v=1:a=0,format=yuv420p[v];
[0:a]atrim=end=19.96,afade=t=out:st=19.66:d=0.3,asetpts=PTS-STARTPTS[b];
[1:a]atrim=start=6.32:end=7.99,asetpts=PTS-STARTPTS,volume=-4dB,afade=t=in:st=0:d=0.18,afade=t=out:st=1.43:d=0.23,adelay=19800:all=1[a];
[b][a]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur=21.5[aout]""".strip()
sp.run([ff,'-v','error','-y','-i','raw/C.mp4','-i','raw/pick.mp4','-filter_complex',graph,'-map','[v]','-map','[aout]','-r','24','-c:v','libx264','-preset','veryfast','-crf','14','-c:a','aac','-b:a','240k','-t','21.5','Ccut.mp4'],check=True)
