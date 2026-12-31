# 给自己的论文做一个项目页

每篇论文在私有仓库 [M2Eval/MMEval-SJTU](https://github.com/M2Eval/MMEval-SJTU) 下独占一个文件夹。你决定读者先看什么、怎样操作、如何理解结果。主站提供导航、动态背景、字体、语言切换和转场。**只提交自己的目录，维护者决定何时收录、发布哪个版本。**

## 1　建分支

用自己的 GitHub 账号接受仓库邀请。首次协作时完整克隆仓库。

```sh
git clone https://github.com/M2Eval/MMEval-SJTU.git
cd MMEval-SJTU
```

已有工作副本时，在仓库根目录运行 `git remote -v`。如仍指向旧账号，用 `git remote set-url origin https://github.com/M2Eval/MMEval-SJTU.git` 更新。确认手头改动已保存，然后从 main 建分支。下文用 motion-bench 举例，请换成自己的论文简称，使用字母开头的小写英文、数字和短横线。

```sh
git switch main
git pull --ff-only
git switch -c paper/motion-bench
mkdir -p papers/motion-bench
```

## 2　设计自己的页面

在这个文件夹里写 `index.html`。主站读取标准 HTML 的 `<title>` 作为目录简称，并将 `<body>` 内的内容挂到主站导航下。正文可以是连续长页、若干屏、交互图、可控视频或一个完整实验。无需填写 JSON，也没有规定的屏数和顺序。

- **样式**可以写在同目录的 `style.css`。文件随页面载入，切走时移除。用 `main[data-paper="motion-bench"]` 或项目专属类限定范围，避免修改主导航或其他项目。
- **交互**可以写在同目录的 `page.js`。两个文件均由主站自动加载，无需写引用标签。将脚本和样式放在这两个文件中，避免内联脚本。使用浏览器原生 API，无需 npm。若用其他框架，请先在本地打包成可直接执行的脚本。
- **媒体**放在本目录或子目录，用相对路径，例如 `assets/plot.webp`。构建器会收集 HTML 的 `src`、`poster`、`href` 及 CSS 的 `url()`。文件名请用英文字母、数字、短横线、点和下划线，以字母或数字开头。外链请用 HTTPS。只在 JS 中引用的本地资源需在 head 里用 `<meta name="asset" content="assets/data.json">` 声明，在代码里通过 `api.asset("assets/data.json")` 获取地址。用 fetch 读取数据时请用下方本地服务器预览。
- **目录预览**在 head 中按需写入标准的 meta 标签，例如 `<meta name="teaser" content="teaser.mp4">`。可选名称包括 `author`、`citation_title`、`year`、`topic`、`topic-zh`、`subtitle`、`subtitle-zh`、`cover` 和 `teaser`。目录常驻展示封面或预告片。视频可选。
- **会议和机构**也写在论文自己的 HTML head 里。用 `venue` 填会议简称，年份单独写入 `year`。按论文署名顺序填写 `affiliations`，可加 `affiliations-short` 用于 Research 简写，两个字段都支持 `-zh`。完整名称显示在 Paper list 中。未录用的论文请省略会议字段。可参考 [Q-Real](papers/q-real/index.html)。

### 视觉与交互约定

保留深色动态背景、浅色衬线标题和清晰的无衬线正文。复用 `var(--serif)`、`var(--ink)`、`var(--body)`、`var(--blue)`、`var(--line)`。留出顶部导航空间，窄屏让图和控件按阅读顺序排布。默认写英文，纯文本节点可用 `data-zh` 标注中文，复杂图表可读取 `api.lang`。请用真实数据并标明来源，示意实验要明确标注。音频由用户主动开启。

想使用主站的逐屏过渡时，给任意章节加 `class="screen"`，用 `data-label` 和 `data-label-zh` 指定侧边导航文字。内部的 `.wrap` 控制内容宽度，`.reveal` 控制入场动画。按钮用 `data-go="章节的id"` 跳转。需要文末上下篇导航时可放置 `<div class="pager" data-paper-nav></div>`。连续长页也可以不用这些约定。

交互脚本可以定义 `mount(root, api)`。进入页面和切换语言时调用一次。下面的代码只展示怎样绑定滑块，控件的布局由你设计。

```js
function mount(root, api) {
  const slider = root.querySelector('input[type="range"]')
  const output = root.querySelector('output')
  const update = () => { output.textContent = slider.value + ' ms' }
  slider.addEventListener('input', update, { signal: api.signal })
  update()
}
```

`root` 是当前项目的 main 元素。离开页面时 `api.signal` 自动取消监听。可返回一个带有 `draw(seconds)`、`sync()`、`destroy()` 中任意方法的对象。主站暂停时会停止 draw，调用 sync。用 `api.paused()` 检查状态，在 destroy 中释放音频、定时器和图形资源。`api.back` 与 `api.next` 提供返回目录和下一篇地址。请勿在页面内写密钥或未公开的材料，脚本与主站在同一个页面中运行。

参考 [THEval 的波形与音频](papers/theval/page.js)、[VBench 的视频对比](papers/vbench/) 或 [MMMU 的交互答题](papers/mmmu/)。三个外部案例仅供参考，可自行设计其他形式。

## 3　预览和检查

在仓库根目录运行，使用 Python 3.9 或更新版本。

```sh
python3 atlas.py check motion-bench
python3 atlas.py preview motion-bench
```

打开命令输出的地址，确认当前项目在目录中标为内部预览。请检查窄屏、语言切换、键盘导航、暂停动画、离开页面后声音停止，以及论文和代码链接。需要 HTTP 时运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory _preview`，访问 `http://127.0.0.1:8000/#/motion-bench`。

## 4　只提交自己的工作

```sh
git add -- papers/motion-bench
git diff --cached --name-only
git commit -m "Add MotionBench project page"
git push -u origin paper/motion-bench
```

确认文件列表只涉及自己的论文后再运行 commit。进入 [Pull Requests](https://github.com/M2Eval/MMEval-SJTU/pulls)，选择 **New pull request**，以 main 为目标分支，选择刚推送的分支。简述论文、交互操作、使用的素材和可公开时间，附上桌面及手机预览截图。修改时继续向同一分支提交即可。

合并进私有仓库后，维护者仍需单独收录并发布。组员无需修改首页、收录清单或公开仓库。后续更新沿用同一个论文目录，重新从最新 main 建分支。
