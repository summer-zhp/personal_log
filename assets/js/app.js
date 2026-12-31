(function () {
  "use strict";
  var POSTS = (window.POSTS || []).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  var app = document.getElementById("app");
  var CATS = ["全部", "AI工程", "前端工程", "跨端开发", "小程序", "工具实践"];
  var COVERS = {
    "AI工程": "linear-gradient(135deg,#0ea5e9,#6366f1 55%,#d946ef)",
    "前端工程": "linear-gradient(135deg,#06b6d4,#3b82f6 55%,#8b5cf6)",
    "跨端开发": "linear-gradient(135deg,#10b981,#06b6d4 55%,#3b82f6)",
    "小程序": "linear-gradient(135deg,#22c55e,#14b8a6 55%,#0ea5e9)",
    "工具实践": "linear-gradient(135deg,#f59e0b,#f43f5e 55%,#a855f7)"
  };
  var state = { cat: "全部", q: "", sort: "date", shown: 9 };
  var typeTimer = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(n) { return Number(n || 0).toLocaleString("zh-CN"); }
  function coverSrc(p) { return "assets/img/covers/" + String(p.id).padStart(2, "0") + ".svg"; }
  function cover(p, big) {
    return '<div class="cover" style="background:' + (COVERS[p.category] || COVERS["前端工程"]) + '">' +
      '<img class="cover-img" src="' + coverSrc(p) + '" alt="' + esc(p.title) + ' 封面图" loading="lazy">' +
      '<span class="cover-cat">' + esc(p.category) + (big ? " · Featured" : "") + "</span></div>";
  }
  function meta(p) {
    return '<div class="meta"><span>' + esc(p.date) + "</span><span>阅读 " + fmt(p.views) + "</span>" +
      (p.likes ? "<span>点赞 " + fmt(p.likes) + "</span>" : "<span>" + esc(p.category) + "</span>") + "</div>";
  }
  function card(p) {
    return '<article class="card reveal" data-tilt><a href="#/post/' + p.id + '">' + cover(p) +
      '<div class="card-body"><span class="card-cat">' + esc(p.category) + "</span><h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p>" +
      '<div class="tags">' + (p.tags || []).slice(0, 3).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>" +
      meta(p) + '<span class="card-go">阅读全文<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></div></a></article>';
  }

  /* ---------------- Markdown ---------------- */
  function inline(s) {
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy">');
    s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/(^|[\s(])((?:https?:\/\/)[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    return s;
  }
  function renderMd(md) {
    var lines = String(md || "").split(/\r?\n/), html = [], i = 0, toc = [], hid = 0;
    function isTableRow(l) { return /^\s*\|.*\|\s*$/.test(l); }
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*```/.test(line)) {
        var lang = line.replace(/^\s*```/, "").trim() || "code", buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        html.push('<div class="code-block"><div class="code-head"><span>' + esc(lang) + '</span><button class="copy-btn" type="button">复制代码</button></div><pre><code>' + esc(buf.join("\n")) + "</code></pre></div>");
        continue;
      }
      if (isTableRow(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        var head = line.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); });
        i += 2; var rows = [];
        while (i < lines.length && isTableRow(lines[i])) {
          rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); })); i++;
        }
        html.push('<div class="table-wrap"><table><thead><tr>' + head.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>");
        continue;
      }
      var h = line.match(/^(#{1,4})\s+(.+)$/);
      if (h) {
        var lv = Math.min(h[1].length + 1, 4), text = h[2].replace(/\*\*/g, "").trim(), id = "h-" + (++hid);
        if (lv <= 3) toc.push({ lv: lv, text: text, id: id });
        html.push("<h" + lv + ' id="' + id + '">' + inline(text) + "</h" + lv + ">"); i++; continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { html.push("<hr>"); i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
        html.push("<blockquote>" + q.filter(Boolean).map(function (t) { return "<p>" + inline(t) + "</p>"; }).join("") + "</blockquote>"); continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, "")); i++; }
        html.push("<ul>" + items.map(function (t) { return "<li>" + inline(t) + "</li>"; }).join("") + "</ul>"); continue;
      }
      if (/^\s*\d+[.、)]\s+/.test(line)) {
        var oitems = [];
        while (i < lines.length && /^\s*\d+[.、)]\s+/.test(lines[i])) { oitems.push(lines[i].replace(/^\s*\d+[.、)]\s+/, "")); i++; }
        html.push("<ol>" + oitems.map(function (t) { return "<li>" + inline(t) + "</li>"; }).join("") + "</ol>"); continue;
      }
      if (!line.trim()) { i++; continue; }
      var para = [line.trim()]; i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*>\s?|\s*[-*+]\s+|\s*\d+[.、)]\s+)/.test(lines[i]) && !isTableRow(lines[i])) { para.push(lines[i].trim()); i++; }
      html.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return { html: html.join("\n"), toc: toc };
  }

  /* ---------------- Views ---------------- */
  function stats() {
    var views = POSTS.reduce(function (s, p) { return s + (p.views || 0); }, 0);
    var likes = POSTS.reduce(function (s, p) { return s + (p.likes || 0); }, 0);
    var years = POSTS.length ? (POSTS[POSTS.length - 1].date.slice(0, 4) + " - " + POSTS[0].date.slice(0, 4)) : "";
    return { views: views, likes: likes, years: years };
  }

  function homeView() {
    var featured = POSTS[0];
    var hot = POSTS.slice().sort(function (a, b) { return b.views - a.views; }).slice(0, 5);
    return '<div class="wrap">' +
      '<section class="hero">' +
      '<div class="intro">' +
      '<p class="intro-label reveal"><i></i>个人技术博客 · 自 2022 年开始记录</p>' +
      '<h1 class="reveal">Summer<svg class="title-stroke" viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16 C 70 6, 150 20, 316 9" fill="none" stroke-linecap="round"/></svg></h1>' +
      '<p class="intro-role reveal"><span class="typed" id="typed"></span><span class="caret"></span></p>' +
      '<p class="intro-desc reveal">前端开发工程师，日常做业务系统，也折腾 AI 工程。这个博客收录了我这些年写下的全部文章，' +
      '从 2022 年的第一篇到现在，一共 ' + POSTS.length + ' 篇。写下来的目的很简单：下次再遇到同样的问题，先来这里找答案。</p>' +
      '<p class="intro-links reveal"><a class="btn btn-primary magnetic" href="#/articles">全部文章</a>' +
      '<a class="btn btn-ghost magnetic" href="#/archive">按年份归档</a>' +
      '<a class="intro-textlink" href="https://github.com/summer-zhp" target="_blank" rel="noopener">GitHub</a>' +
      '<a class="intro-textlink" href="https://blog.csdn.net/z001126" target="_blank" rel="noopener">CSDN</a></p>' +
      "</div>" +
      '<div class="hero-visual reveal-zoom" id="heroVisual" aria-hidden="true">' +
      '<span class="ring ring-a" data-depth="14"></span><span class="ring ring-b" data-depth="22"></span>' +
      '<span class="dotgrid" data-depth="10"></span>' +
      '<figure class="collage-main" data-depth="8"><img src="assets/img/photo/desk.webp" alt=""><figcaption>白天写业务，晚上折腾 AI 工程</figcaption></figure>' +
      '<figure class="collage-sub" data-depth="18"><img src="' + coverSrc(hot[0]) + '" alt=""></figure>' +
      '<figure class="collage-mini" data-depth="26"><img src="assets/img/photo/reading.webp" alt=""></figure>' +
      '<span class="float-dot fd-a" data-depth="30"></span><span class="float-dot fd-b" data-depth="20"></span><span class="float-dot fd-c" data-depth="36"></span>' +
      "</div></section>" +

      (featured ? '<section class="section"><div class="section-head reveal"><h2>最新文章</h2><a class="section-link" href="#/articles">查看全部</a></div>' +
        '<a class="featured reveal" href="#/post/' + featured.id + '">' +
        '<div class="featured-body"><p class="post-meta-line">' + esc(featured.date) + " · " + esc(featured.category) + "</p>" +
        "<h3>" + esc(featured.title) + "</h3><p>" + esc(featured.summary) + "</p>" +
        '<span class="read-more">阅读全文</span></div>' + cover(featured, true) + "</a></section>" : "") +

      '<section class="section"><div class="section-head reveal"><h2>常被读到的</h2></div><div class="post-list">' +
      hot.map(function (p) {
        return '<a class="post-row reveal" href="#/post/' + p.id + '"><time>' + esc(p.date) + "</time>" +
          '<span class="post-row-main"><b>' + esc(p.title) + "</b><small>" + esc(p.summary) + "</small></span>" +
          '<span class="post-row-cat">' + esc(p.category) + '</span><img class="post-row-thumb" src="' + coverSrc(p) + '" alt="" loading="lazy"></a>';
      }).join("") + "</div></section>" +

      '<section class="section"><div class="section-head reveal"><h2>按方向</h2></div><div class="cat-grid">' +
      CATS.slice(1).sort(function (a, b) { return POSTS.filter(function (p) { return p.category === b; }).length - POSTS.filter(function (p) { return p.category === a; }).length; }).map(function (c) {
        var n = POSTS.filter(function (p) { return p.category === c; }).length;
        var desc = { "AI工程": "Agent、Claude Code 与 AI 应用的工程化实践", "前端工程": "Vue、Nuxt、组件封装与浏览器里的真问题", "跨端开发": "uni-app、Flutter 与多端一致性的取舍", "小程序": "微信小程序的签名、上传、分包与订阅", "工具实践": "发包、环境、构建工具的实战记录" }[c];
        var imgs = { "AI工程": "waves", "前端工程": "desk", "跨端开发": "devices", "小程序": "mobile", "工具实践": "tools" };
        var icons = { "AI工程": "智", "前端工程": "前", "跨端开发": "跨", "小程序": "程", "工具实践": "具" };
        var top = POSTS.filter(function (p) { return p.category === c; }).sort(function (a, b) { return b.views - a.views; })[0];
        return '<a class="cat-item reveal" href="#/articles" data-gocat="' + c + '">' +
          '<span class="cat-media"><img class="cat-img" src="assets/img/photo/' + imgs[c] + '.webp" alt="" loading="lazy"></span>' +
          '<span class="cat-shade"></span><span class="cat-content">' +
          '<span class="cat-head"><span class="cat-icon">' + icons[c] + '</span>' +
          '<span class="cat-titles"><small>方向分类</small><b>' + c + '</b></span>' +
          '<span class="cat-arrow">→</span></span>' +
          '<span class="cat-detail">' +
          '<span class="cat-row"><i>核心内容</i><em>' + desc + '</em></span>' +
          '<span class="cat-row"><i>代表文章</i><em>' + esc(top ? top.title : "") + '</em></span>' +
          '<span class="cat-row"><i>文章数量</i><em>' + n + ' 篇，持续更新中</em></span>' +
          '</span></span></a>';
      }).join("") + "</div></section>" +

      '<section class="section"><div class="section-head reveal"><h2>最近更新</h2><a class="section-link" href="#/articles">全部 ' + POSTS.length + ' 篇</a></div><div class="post-list">' +
      POSTS.slice(1, 7).map(function (p) {
        return '<a class="post-row reveal" href="#/post/' + p.id + '"><time>' + esc(p.date) + "</time>" +
          '<span class="post-row-main"><b>' + esc(p.title) + "</b><small>" + esc(p.summary) + "</small></span>" +
          '<span class="post-row-cat">' + esc(p.category) + '</span><img class="post-row-thumb" src="' + coverSrc(p) + '" alt="" loading="lazy"></a>';
      }).join("") + "</div></section>" +

      '<section class="manifesto reveal-zoom"><img class="manifesto-bg" src="assets/img/photo/waves.webp" alt="">' +
      '<div class="manifesto-inner"><p class="manifesto-quote">把踩过的坑，写成路标。</p>' +
      '<p class="manifesto-sub">代码会过时，复盘不会。从 2022 年的第一篇到现在，每一次重构、每一个真正跑通的方案，都留在这里。</p>' +
      '<a class="btn btn-primary magnetic" href="#/archive">沿着时间线看</a></div></section>' +

      '<section class="section"><div class="section-head reveal"><h2>写作轨迹</h2></div><div class="years">' +
      [2022, 2023, 2024, 2025, 2026].map(function (y, yi) {
        var n = POSTS.filter(function (p) { return p.date.slice(0, 4) == y; }).length;
        var note = { 2022: "开始记录", 2023: "小程序与工具", 2024: "跨端探索", 2025: "前端工程化", 2026: "AI 工程" }[y];
        return '<a class="year-item reveal" style="--i:' + yi + '" href="#/archive"><span class="year-node"></span><b>' + y + '</b><span class="year-count">' + n + ' 篇文章</span><p>' + note + '</p><span class="year-bar"><i style="width:' + Math.max(14, n / 12 * 100) + '%"></i></span></a>';
      }).join("") + "</div></section>" +

      '<section class="about-band reveal"><img class="about-band-img" src="assets/img/photo/reading.webp" alt="">' +
      '<div class="about-band-body"><p class="post-meta-line">关于作者</p><h3>你好，我是 Summer</h3>' +
      '<p>前端开发工程师，日常在业务系统里打磨页面与交互，业余时间研究 Claude Code、Agent 工程和各种能提高效率的工具。这个博客是我的第二大脑：写下来，才算真的学会。</p>' +
      '<a class="read-more" href="#/about">认识作者</a></div></section></div>';
  }

  function filtered() {
    var list = POSTS.filter(function (p) {
      var okCat = state.cat === "全部" || p.category === state.cat;
      var q = state.q.trim().toLowerCase();
      var okQ = !q || (p.title + " " + p.summary + " " + (p.tags || []).join(" ")).toLowerCase().indexOf(q) > -1;
      return okCat && okQ;
    });
    if (state.sort === "views") list.sort(function (a, b) { return b.views - a.views; });
    if (state.sort === "likes") list.sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });
    if (state.sort === "date") list.sort(function (a, b) { return b.date.localeCompare(a.date); });
    return list;
  }

  function articlesView() {
    return '<div class="wrap"><section class="section articles-page" style="padding-top:64px">' +
      '<div class="page-head reveal"><div class="section-head reveal"><div><h2>全部<span class="grad">文章</span></h2><p>共 ' + POSTS.length + ' 篇 · Summer 的技术博客</p></div></div></div>' +
      '<div class="toolbar"><div class="search"><input id="searchInput" type="search" placeholder="搜索标题、摘要或标签，例如：Token、签名、Claude" value="' + esc(state.q) + '"></div>' +
      '<select class="sort-select" id="sortSelect"><option value="date">最新优先</option><option value="views">阅读最多</option><option value="likes">点赞最多</option></select></div>' +
      '<div class="chips" style="margin-bottom:34px">' + CATS.map(function (c) {
        return '<button class="chip' + (state.cat === c ? " is-active" : "") + '" data-cat="' + c + '">' + c + "</button>";
      }).join("") + "</div>" +
      '<div class="grid" id="articleGrid"></div>' +
      '<button class="btn btn-ghost load-more" id="loadMore" style="display:none">加载更多文章</button>' +
      "</section></div>";
  }

  function paintGrid() {
    var grid = document.getElementById("articleGrid"); if (!grid) return;
    var list = filtered(), slice = list.slice(0, state.shown);
    grid.innerHTML = slice.length ? slice.map(card).join("") :
      '<div class="empty"><h3 style="margin-bottom:10px">没有找到匹配的文章</h3><p>换个关键词，或者切回「全部」分类看看。</p></div>';
    var more = document.getElementById("loadMore");
    if (more) more.style.display = list.length > state.shown ? "block" : "none";
    bindTilt(); bindReveal();
  }

  function archiveView() {
    var byYear = {};
    POSTS.forEach(function (p) { var y = p.date.slice(0, 4); (byYear[y] = byYear[y] || []).push(p); });
    var years = Object.keys(byYear).sort().reverse();
    return '<div class="wrap"><section class="section" style="padding-top:64px">' +
      '<div class="page-head reveal"><div class="section-head reveal"><div><h2>文章<span class="grad">归档</span></h2><p>从 ' + (POSTS.length ? POSTS[POSTS.length - 1].date : "") + ' 到 ' + (POSTS.length ? POSTS[0].date : "") + '，一条时间线看完</p></div></div></div>' +
      years.map(function (y) {
        return '<div class="archive-year reveal"><h3><span>' + y + "</span> · " + byYear[y].length + ' 篇</h3><div class="timeline">' +
          byYear[y].map(function (p) {
            return '<a href="#/post/' + p.id + '"><time>' + esc(p.date.slice(5)) + '</time><span class="t-title">' + esc(p.title) + '</span><span class="t-cat">' + esc(p.category) + "</span></a>";
          }).join("") + "</div></div>";
      }).join("") + "</section></div>";
  }

  function aboutView() {
    var s = stats();
    return '<div class="wrap"><section class="section about-page" style="padding-top:64px">' +
      '<div class="page-head reveal"><div class="section-head reveal"><div><h2>关于<span class="grad">作者</span></h2><p>一个把踩坑当日常、把复盘当习惯的前端</p></div></div></div>' +
      '<div class="about-hero reveal"><div class="about-photo"><img src="assets/img/photo/desk.webp" alt="Summer 的工作台" loading="lazy"><span class="about-badge">S</span></div>' +
      '<div class="about-intro"><p class="role">前端开发工程师 / AI 工程探索者</p><h3>你好，我是 Summer</h3>' +
      "<p>日常在 React、Vue 与 uni-app 之间切换，做过小程序、商城、直播与 AI 剪辑相关的业务系统；业余时间深度折腾 Claude Code、Agent 工程与各种能提效的工具。</p>" +
      "<p>这个博客收录了我这些年写下的全部文章。写下来的目的很简单：下次再遇到同样的问题，先来这里找答案。</p>" +
      '<div class="hero-cta"><a class="btn btn-primary" href="https://github.com/summer-zhp" target="_blank" rel="noopener">GitHub</a>' +
      '<a class="btn btn-ghost" href="https://blog.csdn.net/z001126" target="_blank" rel="noopener">CSDN 原站</a></div></div></div>' +
      '<div class="about-stats reveal"><div class="stat"><b>' + POSTS.length + '</b><span>篇文章</span></div>' +
      '<div class="stat"><b>' + fmt(s.views) + '</b><span>累计阅读</span></div><div class="stat"><b>' + fmt(s.likes) + '</b><span>累计点赞</span></div>' +
      '<div class="stat"><b>2022 — 2026</b><span>写作年份</span></div></div>' +
      '<div class="section-head reveal about-path-head"><div><h2>写作<span class="grad">轨迹</span></h2><p>从基础问题，到把 AI 当工程团队</p></div></div>' +
      '<div class="path reveal">' +
      '<div class="path-item"><span class="yr">2022</span><b>从基础问题开始记录</b><p>wasm 引入、frame 框架——把查到的答案留下来，是写作的起点。</p></div>' +
      '<div class="path-item"><span class="yr">2023</span><b>工具链与小程序实战</b><p>npm 发包、nvm 环境、Ant Design Mini，开始系统记录工程问题。</p></div>' +
      '<div class="path-item"><span class="yr">2024</span><b>Nuxt 与跨端深入</b><p>useFetch 封装、301 重定向、微信订阅与二维码，业务驱动写作。</p></div>' +
      '<div class="path-item"><span class="yr">2025</span><b>组件、云存储与文档生成</b><p>电子签名、对象存储、海报与 PDF 生成，沉淀可复用的方案。</p></div>' +
      '<div class="path-item"><span class="yr">2026</span><b>全面转向 AI 工程</b><p>Claude Code 全家桶、Agent Engineering——把 AI 当工程团队来经营。</p></div>' +
      "</div></section></div>";
  }

  function postView(id) {
    var idx = POSTS.findIndex(function (p) { return String(p.id) === String(id); });
    if (idx < 0) return '<div class="wrap"><section class="section" style="padding-top:80px"><div class="empty"><h3>文章不存在</h3><p style="margin-top:10px"><a class="section-link" href="#/articles">回到文章列表</a></p></div></section></div>';
    var p = POSTS[idx], rendered = renderMd(p.content || "");
    var prev = POSTS[idx + 1], next = POSTS[idx - 1];
    document.title = p.title + " · Summer";
    return '<div class="article-wrap"><a class="back-link" href="#/articles">← 返回文章列表</a>' +
      '<div class="article-head"><span class="badge">' + esc(p.category) + "</span><h1>" + esc(p.title) + "</h1>" +
      '<p class="article-summary">' + esc(p.summary) + "</p>" + meta(p) +
      '<img class="article-cover" src="' + coverSrc(p) + '" alt="' + esc(p.title) + ' 封面图">' +
      '<div class="tags" style="margin-top:18px">' + (p.tags || []).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div></div>" +
      '<div class="article-layout' + (rendered.toc.length > 2 ? "" : " no-toc") + '"><article class="article-body">' + rendered.html +
      (p.source ? '<div class="source-note">原文链接：<a href="' + esc(p.source) + '" target="_blank" rel="noopener">' + esc(p.source) + "</a></div>" : "") +
      '<div class="pager">' +
      (prev ? '<a href="#/post/' + prev.id + '"><small>上一篇 · 更早</small><b>' + esc(prev.title) + "</b></a>" : "<span></span>") +
      (next ? '<a class="next" href="#/post/' + next.id + '"><small>下一篇 · 更新</small><b>' + esc(next.title) + "</b></a>" : "<span></span>") +
      "</div></article>" +
      (rendered.toc.length > 2 ? '<aside class="toc"><h4>本文目录</h4>' + rendered.toc.map(function (t) {
        return '<a href="#/post/' + p.id + '" data-anchor="' + t.id + '" class="' + (t.lv === 3 ? "lv3" : "") + '">' + esc(t.text) + "</a>";
      }).join("") + "</aside>" : "<aside></aside>") +
      "</div></div>";
  }

  /* ---------------- Effects ---------------- */
  function bindReveal() {
    var els = document.querySelectorAll(".reveal:not(.in), .reveal-left:not(.in), .reveal-right:not(.in), .reveal-zoom:not(.in)");
    els.forEach(function (e) {
      var sibs = e.parentElement ? Array.prototype.filter.call(e.parentElement.children, function (c) {
        return c.classList && (c.classList.contains("reveal") || c.classList.contains("reveal-left") || c.classList.contains("reveal-right"));
      }) : [];
      var idx = sibs.indexOf(e);
      if (idx > 0) e.style.transitionDelay = Math.min(idx * 90, 540) + "ms";
    });
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  function bindMotion() {
    var visual = document.getElementById("heroVisual");
    if (visual && !visual.dataset.bound) {
      visual.dataset.bound = "1";
      var hero = visual.closest(".hero");
      hero.addEventListener("mousemove", function (e) {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        visual.style.setProperty("--mx", x.toFixed(3));
        visual.style.setProperty("--my", y.toFixed(3));
      });
      hero.addEventListener("mouseleave", function () {
        visual.style.setProperty("--mx", "0"); visual.style.setProperty("--my", "0");
      });
    }
    document.querySelectorAll(".magnetic").forEach(function (el) {
      if (el.dataset.magBound) return; el.dataset.magBound = "1";
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + (x * 0.18) + "px," + (y * 0.28) + "px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }
  function bindTilt() {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      if (el.dataset.tiltBound) return; el.dataset.tiltBound = "1";
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "perspective(900px) rotateY(" + (x * 5) + "deg) rotateX(" + (-y * 5) + "deg) translateY(-3px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }
  function countUp() {
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var target = Number(el.dataset.count), start = null;
      function step(ts) {
        if (!start) start = ts;
        var k = Math.min((ts - start) / 1400, 1);
        el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  function typeRoles() {
    var el = document.getElementById("typed"); if (!el) return;
    var roles = ["前端开发工程师", "AI Agent 工程探索者", "Claude Code 深度玩家", "小程序与跨端开发者", "把踩过的坑写成路标的人"];
    var ri = 0, ci = 0, del = false;
    clearInterval(typeTimer);
    typeTimer = setInterval(function () {
      var word = roles[ri];
      ci += del ? -1 : 1;
      el.textContent = word.slice(0, ci);
      if (!del && ci === word.length) { del = true; ci = word.length + 14; }
      else if (del && ci <= 0) { del = false; ci = 0; ri = (ri + 1) % roles.length; }
    }, 95);
  }

  /* ---------------- Router ---------------- */
  function route() {
    var hash = location.hash || "#/";
    var postMatch = hash.match(/^#\/post\/(\d+)/);
    document.title = "Summer 的技术博客";
    var nav = "home";
    if (postMatch) { app.innerHTML = postView(postMatch[1]); nav = "articles"; }
    else if (hash.indexOf("#/articles") === 0) { app.innerHTML = articlesView(); nav = "articles"; paintGrid(); bindArticles(); }
    else if (hash.indexOf("#/archive") === 0) { app.innerHTML = archiveView(); nav = "archive"; }
    else if (hash.indexOf("#/about") === 0) { app.innerHTML = aboutView(); nav = "about"; }
    else { app.innerHTML = homeView(); nav = "home"; typeRoles(); countUp(); }
    document.querySelectorAll("[data-nav]").forEach(function (a) { a.classList.toggle("is-active", a.dataset.nav === nav); });
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    bindReveal(); bindTilt(); bindPostExtras(); bindMotion(); parallax();
  }
  function bindArticles() {
    var input = document.getElementById("searchInput");
    var sort = document.getElementById("sortSelect");
    if (sort) sort.value = state.sort;
    if (input) input.addEventListener("input", function () { state.q = input.value; state.shown = 9; paintGrid(); });
    if (sort) sort.addEventListener("change", function () { state.sort = sort.value; paintGrid(); });
    document.querySelectorAll("[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.cat = btn.dataset.cat; state.shown = 9;
        document.querySelectorAll("[data-cat]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        paintGrid();
      });
    });
    var more = document.getElementById("loadMore");
    if (more) more.addEventListener("click", function () { state.shown += 9; paintGrid(); });
  }
  function bindPostExtras() {
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.closest(".code-block").querySelector("code").textContent;
        if (navigator.clipboard) navigator.clipboard.writeText(code);
        btn.textContent = "已复制"; setTimeout(function () { btn.textContent = "复制代码"; }, 1600);
      });
    });
    document.querySelectorAll("[data-anchor]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var target = document.getElementById(a.dataset.anchor);
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });
    document.querySelectorAll("[data-gocat]").forEach(function (a) {
      a.addEventListener("click", function () { state.cat = a.dataset.gocat; state.shown = 9; });
    });
  }

  /* ---------------- Global chrome ---------------- */
  document.getElementById("year").textContent = new Date().getFullYear();
  document.querySelectorAll(".dot").forEach(function (d) {
    d.addEventListener("click", function () {
      document.body.dataset.accent = d.dataset.accent;
      document.querySelectorAll(".dot").forEach(function (x) { x.classList.toggle("is-active", x === d); });
      try { localStorage.setItem("blog-accent", d.dataset.accent); } catch (e) {}
    });
  });
  try {
    var saved = localStorage.getItem("blog-accent");
    if (saved) { document.body.dataset.accent = saved; document.querySelectorAll(".dot").forEach(function (x) { x.classList.toggle("is-active", x.dataset.accent === saved); }); }
  } catch (e) {}

  var glow = document.getElementById("cursorGlow");
  window.addEventListener("mousemove", function (e) { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }, { passive: true });

  var toTop = document.getElementById("toTop"), progress = document.getElementById("progress");
  var nav = document.querySelector(".nav"), ticking = false;
  function parallax() {
    ticking = false;
    document.querySelectorAll("[data-parallax]").forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var offset = (r.top + r.height / 2 - innerHeight / 2) * -Number(el.dataset.parallax);
      el.style.transform = "translateY(" + offset.toFixed(1) + "px) scale(1.18)";
    });
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    if (nav) nav.classList.toggle("scrolled", scrollY > 40);
    var max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
    toTop.classList.toggle("show", scrollY > 600);
    var heads = document.querySelectorAll(".article-body h2[id], .article-body h3[id]");
    var current = null;
    heads.forEach(function (h) { if (h.getBoundingClientRect().top < 140) current = h.id; });
    document.querySelectorAll("[data-anchor]").forEach(function (a) { a.classList.toggle("is-active", a.dataset.anchor === current); });
  }, { passive: true });
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* starfield */
  var canvas = document.getElementById("stars"), ctx = canvas.getContext("2d"), stars = [];
  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    stars = Array.from({ length: Math.min(150, innerWidth / 9) }, function () {
      return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 3.2 + 1, s: Math.random() * 0.32 + 0.06, o: Math.random() * 0.7 + 0.25, c: Math.floor(Math.random() * 4), ph: Math.random() * 6.28 };
    });
  }
  resize(); window.addEventListener("resize", resize);
  (function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(function (st) {
      st.y -= st.s; st.ph += 0.008; st.x += Math.sin(st.ph) * 0.35; if (st.y < -6) { st.y = canvas.height + 6; st.x = Math.random() * canvas.width; }
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = ["rgba(111,154,125,","rgba(111,168,192,","rgba(224,161,115,","rgba(167,154,194,"][st.c] + (st.o * 0.55) + ")"; ctx.fill();
    });
    requestAnimationFrame(draw);
  })();

  window.addEventListener("hashchange", route);
  route();
})();
