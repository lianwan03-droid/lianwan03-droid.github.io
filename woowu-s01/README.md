# 挖物宇宙 · 创作手册

入口为 index.html，支持直接打开。只发布允许公开的图片、视频、文案及必要的源码节选。切勿复制平台地址、内部编号、客户资料、凭据、操作截图或交接文档。

## 增加第三至第八集

1. 在同级新建 EP03，以已上线集为目录参考。准备 portrait.webp、wide.webp、film/main.mp4、可选 film/sub.mp4 和课程素材。视频建议 H.264 / AAC，网页预览使用 faststart。
2. 在 season.json 追加本集记录。填写片名、简介、时长、字幕开关、成片时间轴、素材与提示词路径。每个提示词条目为标题、文案、集内相对路径，更新时从文件重读文案。
3. 在 lessons.json 的 assets 填写素材。键名全站唯一，复用已有角色时直接使用旧键。新增 EP03portrait 与 EP03wide 两个封面键。path 从网站根目录算起。来源不明的附件保留空路径与说明。
4. 复制一条 lessons 记录，id 为 EP03A，ep 为 EP03，key 为 A，后续按 B、C 排列。src、poster、path 指向片段、封面帧和提示词 TXT。at 为在成片中的秒数，未采用填 null。refs 严格按回执或工程输入排序，extra 单列复拍建议和剧照。tips 包含小标题与三步讲解。纯代码课增加 source 和 snippet，生成课可增加 rewrite。关键帧可在记录中加入 stops 数组，每项为秒数与动作名称。
5. 在本目录运行 python update.py，核验通过后将 woowu-s01 目录提交到 main。页面自动生成分集、课程、素材索引和收藏入口。收藏仅保存在当前浏览器，不跨设备同步。
