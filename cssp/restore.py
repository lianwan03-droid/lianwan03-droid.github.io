"""原始视频无损合并。只使用 Python 3 标准库，不需要安装软件包。"""
from pathlib import Path
import hashlib,sys
def restore():
    base=Path(__file__).resolve().parent
    files={'work/raw/C.mp4': '781e622e313c30ce8277198b8d5e7266e5506c0287d4772ae934d9fce89212f4', 'work/raw/pick.mp4': '34662f3a09c14a019bec47ba8278c965f50da7517429cefd5fe8372219630cd5', 'work/nosub.mp4': '2b5d044a7a2439a7359389ed422f4c85921b5526ac04ee951950e2fdb05a1878'}
    for name,digest in files.items():
        p=base/name
        if p.exists():
            if hashlib.sha256(p.read_bytes()).hexdigest()!=digest:raise ValueError("已有同名改动文件，原样保留，请在新目录解压后重试 "+name)
            continue
        b=b"".join(q.read_bytes() for q in sorted(p.parent.glob(p.name+".part??")))
        if hashlib.sha256(b).hexdigest()!=digest:raise ValueError("分片缺失或损坏 "+name)
        with p.open("xb") as fp:fp.write(b)
        print("已还原",name)
if __name__=="__main__":restore()
