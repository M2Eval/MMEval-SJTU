# Eval Atlas

[团队主页](https://m2eval.github.io/) · [动态](https://m2eval.github.io/#news) · [研究目录](https://m2eval.github.io/#research)

这个私有仓库保存网站框架和组员的投稿。公开站点只接收维护者选定的发布文件。首页默认英文，可切换中文。

## 更新 News

在 [site/news.js](site/news.js) 的 updates 数组里加入一条已确认公开的动态，填写日期、类别、标题、正文和可选链接。日期使用 YYYY-MM-DD，页面自动按日期倒序排列。双语文本的顺序为中文、英文。链接填写已收录的论文目录名或主站路由，未收录的项目不会生成链接。动态正文会直接公开，请勿写入尚未公开的论文信息。

通过 `python3 atlas.py preview` 检查中英文效果。确认后提交动态文件，运行 `python3 atlas.py release` 并同步发布目录。原论文索引仍可从 Research 内的 Paper list 进入，旧链接继续有效。

## 每篇论文一个目录

在 [papers/](papers/) 中新建自己的文件夹，编写 index.html，按需添加 style.css、page.js 和媒体。页面结构和实验由作者设计。主站自动读取标题和可选的 HTML 元数据，提供导航、语言切换、背景、字体和转场。请先阅读 [从制作到提交的操作指南](CONTRIBUTING.md)。

- [THEval](papers/theval/) 用可调整的双轨波形说明音画偏移。
- [VBench](papers/vbench/) 先让读者动手比较视频，再观看短片。
- [MMMU](papers/mmmu/) 通过答题和并列的推理说明组织内容。

运行 `python3 atlas.py preview` 即可在本地查看当前选定的版本。查看尚未收录的论文时在命令末尾加上该论文的文件夹名。

## 维护者收录

首次使用请完整克隆私有仓库并保留 Git 历史。预览和校验使用 Python 3.9 或更高版本。发布还需要安装 esbuild 命令行工具。可以将 ESBUILD 环境变量设为其可执行文件路径。

1. 检查 Pull Request 的文件范围、展示内容、素材授权与可公开性。自制 HTML 和脚本也需审核。确认只涉及该论文目录后合并。
2. 在最新主分支运行以下命令。将 motion-bench 替换为本次论文的目录名。

```sh
git pull --ff-only
python3 atlas.py preview motion-bench
```

3. 打开命令输出的本地链接。确认论文内容后，单独收录这一版。

```sh
python3 atlas.py insert motion-bench
git diff -- collection.json
python3 atlas.py list
python3 atlas.py release
```

4. 在本地打开 `dist/index.html`，检查首页、目录和新项目，确认无其他稿件和私密材料。将 `collection.json` 的改动单独提交到私有仓库。

```sh
git add collection.json
git commit -m "Include motion-bench in Eval Atlas"
git push
```

5. 将 `dist/` **内部的发布文件**同步到 [公开仓库](https://github.com/M2Eval/m2eval.github.io) 的 main 分支根目录。同步时保持 `index.html` 和 `papers/<论文简称>/` 的相对位置，按变更清单核对替换或删除的素材。检查 Git 变更列表后再提交。GitHub Pages 会从这个公开仓库部署。

没有任何命令会替你推送到公开仓库。不要把整个私有仓库、`_preview/`、`collection.json` 或源码 ZIP 上传到公开仓库。浏览器能够读取发布的前端脚本和所有展示素材。

## 增量更新

- `python3 atlas.py preview` 在本地还原已选版本。`python3 atlas.py preview motion-bench` 只额外展示该篇当前工作副本，并标注为草稿。预览写入 `_preview/`。
- `python3 atlas.py insert motion-bench` 只更新此篇在 `collection.json` 中的提交号。其他论文仍使用各自的原版本。后来修改同一篇时，再审核并重新执行一次即可。
- `python3 atlas.py release` 从 Git 历史读取收录清单锁定的内容。未收录目录、未声明的文件和新草稿不会进入发布包。修改清单前请保留相关 Git 历史。
- 要撤下某篇，从清单中移除对应项，重新检查并同步发布目录。若有公开素材也要在公开仓库中单独核对移除。公开 Git 历史仍可能保留过去的文件。
- 这是团队分工约定。收录清单并非 GitHub 权限边界。仅邀请受信任的组员加入私有仓库，公开仓库写入权限由维护者保留。不要在任一仓库提交密钥或受保密要求限制的原稿。

## 主站和外部案例

[site/app.js](site/app.js) 管理首页、研究目录和路由，[site/style.css](site/style.css) 提供视觉规范，[site/experiments.js](site/experiments.js) 提供动画和绘图工具。[site/optics.js](site/optics.js) 绘制首页字标与三种光轨，首页展示研究目录排序最前的两篇已收录论文。动态在 [site/news.js](site/news.js) 中维护，论文录用日期采用各会议官方日程中的结果通知日期，链接填写论文文件夹名。每个作者的代码仅在对应路由初始化。审稿时请检查脚本、网络请求和公开素材，页面代码与主站共用执行环境。

[site/examples.txt](site/examples.txt) 列出内置外部案例，每行一个目录名。它们随主站一同更新。删除对应行即可在下次构建时撤下案例，清空该文件可隐藏全部案例。三个示意短片及练习由本站制作，THEval 封面为 AI 生成的虚构成年人物。团队论文只通过收录命令加入，保留独立的版本记录。
