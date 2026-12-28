# 挖物视频制作工程

先看成片，请打开 outputs 下对应的作品文件夹。横、竖两版封面与视频放在一起。

需要复做时，先看 [制作记录与提示词](outputs/素材/制作记录与提示词.md)。每项操作都列出素材顺序、参考视频、输出文件和生成参数。机器可读版本位于 work/inputs.json。

官号的 C 段、补镜及无字幕版以无损分片保存。成片和封面可以直接打开。运行 python render.py ep03 时会自动还原原片，也可在本目录先运行 python restore.py 单独合并。还原时逐个校验 SHA-256，保留分片。

## 官号《挖物宇宙 03 · 相亲桌》

打开 outputs/官号 可播放 67.55 秒横版成片。work/nosub.mp4 为无字幕版，work/demo.mp4 为独立扩图演示。work/raw 存放 A、B、C 三段原片和 pick 补镜。work/ref 下 Atail、Btail 为续拍使用的五秒参考片。字幕见 work/ep03.srt 与 work/ep03.ass，剪辑时点在 work/assemble.py 和 work/c.json，结尾补镜由 work/cut.py 处理。

## AIGC《它比我还困》

打开 outputs/AIGC 可播放 15 秒竖版短片和查看两张封面。视频即 HappyWan 直接输出的原片，无需二次合成。work/ref 包含角色正背面、表情、服饰横标、闹钟白底图与封面参考帧。按提示词页中列出的顺序加载各张图即可重做。

## 小旺《买闹钟，还送凳子？》

打开 outputs/小旺 可播放 22 秒实测成片。work/raw 保存两组消除前后原图。work/ref 内 mask.png、mask2.png 分别对应第一和第二次框选。work/small 下的 assets.json 记录取景位置，make.py 负责画面和两张封面，foley.py 生成拟音 fx.wav，package.py 负责混合音轨和成片校验。

## 重新渲染

已附本次生成的实际素材。重新剪辑、加字幕和混音可在本机完成，无需重新生成视频或图片。

1. 使用 Python 3.12，在本目录运行 `python -m pip install -r requirements.txt`。FFmpeg 可安装到系统路径，也可使用依赖包中的版本。官号叠加字幕需要支持 libass 的 FFmpeg。
2. 使用本机已授权的字体。建议把 PingFang-Bold.ttf、PingFang-Regular.ttf、PingFang-Heavy.ttf 和 PingFang-Medium.ttf 放入 work/fonts。也能使用 NotoSansCJKsc-Bold.otf、SourceHanSansCN-Bold.otf 或系统微软雅黑。替换字体会改变字形与排版。官号替换字幕字体时，将 CSSP_SUBTITLE_FONT 环境变量设为该字体的内部名称。
3. 在解压目录运行下列命令。带 --test 的命令只做短样。完整输出放在 build 下，原始素材和发布成片保持不变。再次运行时，可加 --out 指定另一个空目录。

```sh
python render.py ep03 --test
python render.py ep03
python render.py xiaowang --test
python render.py xiaowang
```

需要指定 FFmpeg 时，加上 `--ffmpeg` 和可执行文件的完整路径。主入口会先复制这一部所需的材料，再运行各段脚本。直接在 work 中运行单段脚本会覆盖部分原文件，请在副本中修改。

## 文件核对

SHA256SUMS.txt 列出包内各文件的校验值，路径均相对于本目录。字体与渲染软件需自行安装，播放成片无需安装这些依赖。
