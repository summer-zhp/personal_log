#!/usr/bin/env python3
"""Generate assets/js/data.js from posts/*.md frontmatter + body."""
import json, re, pathlib, sys

ROOT = pathlib.Path(__file__).parent
POSTS_DIR = ROOT / "posts"
OUT = ROOT / "site" / "assets" / "js" / "data.js"

EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF\uFE0F\u200d]+"
)

def parse_frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        if ":" not in line:
            continue
        key, val = line.split(":", 1)
        key, val = key.strip(), val.strip()
        if val.startswith("["):
            try:
                meta[key] = json.loads(val.replace("'", '"'))
            except Exception:
                meta[key] = [t.strip().strip("\"'") for t in val.strip("[]").split(",") if t.strip()]
        elif val.startswith('"') and val.endswith('"'):
            try:
                meta[key] = json.loads(val)
            except Exception:
                meta[key] = val.strip('"')
        elif re.fullmatch(r"-?\d+", val):
            meta[key] = int(val)
        else:
            meta[key] = val.strip("\"'")
    return meta, m.group(2)

def clean_body(body, title):
    body = EMOJI.sub("", body)
    # drop a leading H1 that repeats the title
    body = re.sub(r"^\s*#\s+" + re.escape(title) + r"\s*\n", "", body)
    # drop CSDN footer junk
    body = re.sub(r"(?im)^.*(版权声明|本文为博主原创|遵循 CC|原文链接：https://blog\.csdn\.net).*\n?", "", body)
    body = re.sub(r"\n{3,}", "\n\n", body).strip()
    return body

posts, missing = [], []
for f in sorted(POSTS_DIR.glob("*.md")):
    meta, body = parse_frontmatter(f.read_text(encoding="utf-8"))
    if not meta.get("title"):
        missing.append(f.name)
        continue
    body = clean_body(body, meta["title"])
    failed = ("抓取失败" in body and len(body) < 600) or len(body) < 80
    if failed:
        missing.append(f"{f.name} (placeholder)")
        summary = meta.get("summary", "")
        body = (
            "## 文章摘要\n\n" + summary + "\n\n"
            "> 这篇文章的全文暂时请通过文末的原文链接阅读。\n"
        )
    posts.append({
        "id": int(meta.get("id", f.stem)),
        "title": EMOJI.sub("", str(meta["title"])).strip(),
        "date": str(meta.get("date", "")),
        "views": int(meta.get("views", 0) or 0),
        "likes": int(meta.get("likes", 0) or 0),
        "tags": meta.get("tags", []),
        "category": meta.get("category", "前端工程"),
        "summary": EMOJI.sub("", str(meta.get("summary", ""))).strip(),
        "source": str(meta.get("source", "")),
        "content": body,
    })

posts.sort(key=lambda p: p["date"], reverse=True)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(
    "window.POSTS = " + json.dumps(posts, ensure_ascii=False, indent=1) + ";\n",
    encoding="utf-8",
)
print(f"posts: {len(posts)}  data.js: {OUT.stat().st_size/1024:.0f} KB")
for p in posts:
    print(f"  {p['id']:02d} {p['date']} {p['category']} chars={len(p['content'])} {p['title'][:40]}")
if missing:
    print("MISSING/PLACEHOLDER:", ", ".join(missing))
