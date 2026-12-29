# Summer 的技术博客

Summer 的个人技术博客，记录前端工程、小程序、跨端开发与 AI 工程的实践。
CSDN：https://blog.csdn.net/z001126

纯静态站点，无构建依赖、无第三方 CDN。线上地址：https://summer-zhp.github.io/personal_log/

## 本地查看

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

也可以直接双击 `index.html` 打开。

## 目录结构

```text
├── index.html              页面骨架
├── assets/
│   ├── css/style.css       全部样式
│   ├── js/app.js           路由、搜索筛选、Markdown 渲染、动效
│   ├── js/data.js          文章数据（由 posts/ 生成，不要手改）
│   └── img/                站点图标、文章封面与照片
├── posts/                  文章源文件（Markdown，一篇一个文件）
├── build.py                把 posts/*.md 重新生成 assets/js/data.js
└── generate_covers.py      给每篇文章生成封面图到 assets/img/covers/
```

## 发新文章

1. 在 `posts/` 里新建 Markdown 文件（编号顺延），头部写 frontmatter（id、title、date、views、likes、tags、category、summary、source）。
2. 运行 `python3 build.py` 和 `python3 generate_covers.py`。
3. 提交并推送，GitHub Pages 会自动更新。

分类可选：AI工程 / 前端工程 / 跨端开发 / 小程序 / 工具实践。
