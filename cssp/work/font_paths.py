"""查找已安装的中英文字体，优先选工程目录。"""
import os
from pathlib import Path

def face_file(weight='Bold'):
    here=Path(__file__).resolve().parent
    folders=[here/'fonts']
    if os.getenv('CSSP_FONTS'):folders.append(Path(os.environ['CSSP_FONTS']))
    if os.getenv('LOCALAPPDATA'):folders.append(Path(os.environ['LOCALAPPDATA'])/'Microsoft'/'Windows'/'Fonts')
    if os.getenv('WINDIR'):folders.append(Path(os.environ['WINDIR'])/'Fonts')
    folders.extend([Path.home()/'.fonts',Path.home()/'Library'/'Fonts',Path('/System/Library/Fonts'),Path('/usr/share/fonts/opentype/noto')])
    names=['PingFang-'+weight+'.ttf','PingFang-Bold.ttf','PingFang.ttc','NotoSansCJK-Bold.ttc','NotoSansCJKsc-Bold.otf','SourceHanSansCN-Bold.otf','msyhbd.ttc','msyh.ttc']
    if weight=='DIN':names=['DINNextLTPro-Bold.ttf','Arial Bold.ttf','arialbd.ttf']+names
    for name in names:
        for folder in folders:
            p=folder/name
            if p.is_file():return str(p)
    raise FileNotFoundError('请将可用的中文字体放在 work/fonts 下，文件名见 README.md。')
