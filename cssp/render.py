"""在独立的 build 子目录重建成片，保留归档原件。"""
import os, sys, shutil, argparse, subprocess
from pathlib import Path
p=argparse.ArgumentParser(description='重建本地视频工程')
p.add_argument('project',choices=['ep03','xiaowang','aigc'])
p.add_argument('--test',action='store_true',help='制作低耗时小样')
p.add_argument('--ffmpeg',default=os.getenv('FF'))
p.add_argument('--out',type=Path,help='指定空的输出目录')
a=p.parse_args()
root=Path(__file__).resolve().parent
folders={'ep03':'官号','aigc':'AIGC','xiaowang':'小旺'}
src=root/'outputs'/folders[a.project]
if not src.is_dir():p.error('本包不含所选工程。')
if a.project=='aigc':
    print('原生视频无需合成，请直接播放',next(src.glob('*.mp4')))
    sys.exit()
ff=a.ffmpeg or shutil.which('ffmpeg')
if not ff:
    try:
        import imageio_ffmpeg
        ff=imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:p.error('未检测到 ffmpeg，请安装后重试。')
ff=shutil.which(ff) or str(Path(ff).resolve())
if not Path(ff).is_file():p.error('找不到 ffmpeg 可执行文件。')
os.environ['FF']=ff
dest=(a.out or root/'build'/(a.project+('-test' if a.test else ''))).resolve()
if dest.exists() and any(dest.iterdir()):p.error('输出目录非空，可用 --out 指定其他目录。')
if dest==root/'work' or root/'work' in dest.parents:p.error('请在 work 之外选择输出目录。')
work=dest/'work'
target=dest/'outputs'
(work/'raw').mkdir(parents=True,exist_ok=True)
(work/'ref').mkdir()
(target/folders[a.project]).mkdir(parents=True)
(target/'素材').mkdir()
def copy(path):shutil.copy2(root/'work'/path,work/path)
copy('font_paths.py')
if (root/'work/fonts').is_dir():shutil.copytree(root/'work/fonts',work/'fonts')
else:(work/'fonts').mkdir()
def run(*args):
    subprocess.run([sys.executable,*args],cwd=work,check=True)
if a.project=='ep03':
    from restore import restore
    restore()
    for filename in ['demo.py','cut.py','assemble.py','without.py','c.json','raw/cafe.png','raw/wide.png','raw/A.mp4','raw/B.mp4','raw/C.mp4','raw/pick.mp4']:copy(filename)
    if a.test:
        run('demo.py',ff,'--test')
        copy('demo.mp4')
        run('assemble.py',ff,'--test')
    else:
        run('demo.py',ff)
        run('cut.py',ff)
        run('assemble.py',ff)
        run('without.py',ff)
else:
    for filename in ['raw/scene.png','raw/shop.png','raw/clean2.png','ref/mask2.png','ref/clock.png']:copy(filename)
    shutil.copytree(root/'work'/'small',work/'small',ignore=shutil.ignore_patterns('__pycache__','*.log','picture.mp4','probe.mp4'))
    if a.test:run('small/make.py','--inspect','--bench')
    else:
        run('small/foley.py')
        run('small/make.py','--render','--covers')
        run('small/package.py')
print('已生成',dest)
