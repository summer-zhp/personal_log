#!/usr/bin/env python3
"""Generate a unique SVG cover image for every post in posts/.

Output: assets/img/covers/NN.svg  (1200x675)
Run from the blog root:  python3 generate_covers.py
New posts get a cover automatically from their category + title keywords;
add an entry to KEYWORDS below if you want a custom keyword/motif.
"""
import hashlib, html, pathlib, random, re

ROOT = pathlib.Path(__file__).parent
POSTS = ROOT / "posts"
SITE = ROOT / "site" if (ROOT / "site" / "index.html").exists() else ROOT
OUT = SITE / "assets" / "img" / "covers"

# id -> (big keyword, motif)
KEYWORDS = {
    1: ("AGENT", "network"), 2: ("CLAUDE", "terminal"), 3: ("FLUTTER", "phone"),
    4: ("TOKEN", "shield"), 5: ("SIGN", "signature"), 6: ("TEAM", "network"),
    7: ("WATERFALL", "waterfall"), 8: ("PDF", "doc"), 9: ("POSTER", "poster"),
    10: ("NUXT", "terminal"), 11: ("TAILWIND", "layers"), 12: ("CLOUD", "cloud"),
    13: ("COS", "cloud"), 14: ("UNI-APP X", "phone"), 15: ("EXCEL", "chart"),
    16: ("GUIDE", "guide"), 17: ("VALIDATE", "shield"), 18: ("ANIMATE", "poster"),
    19: ("PACKAGE", "layers"), 20: ("REGEX", "terminal"), 21: ("QR CODE", "qr"),
    22: ("IFRAME", "layers"), 23: ("SUBSCRIBE", "phone"), 24: ("301", "guide"),
    25: ("ANT DESIGN", "phone"), 26: ("NPM", "package"), 27: ("NVM", "terminal"),
    28: ("RESIZE", "chart"), 29: ("WASM", "terminal"), 30: ("FRAME", "layers"),
    31: ("ECHARTS", "chart"), 32: ("REACT", "layers"), 33: ("ROUTER", "guide"),
    34: ("ROUTES", "guide"), 35: ("REDUX", "layers"), 36: ("WORKER", "shield"),
    37: ("PINIA", "layers"), 38: ("TTS", "phone"), 39: ("MQTT", "network"),
    40: ("SQLITE", "doc"), 41: ("DEBUG", "shield"), 42: ("PREVIEW", "chart"),
    43: ("AXIOS", "terminal"), 44: ("PROMISE", "terminal"), 45: ("CONSOLE", "terminal"),
    46: ("JSON", "doc"), 47: ("FLEX", "layers"), 48: ("SWIPER", "phone"),
    49: ("BREW", "terminal"), 50: ("ZSH", "terminal"), 51: ("REDIRECT", "guide"),
    52: ("LAZY LOAD", "poster"), 53: ("BROWSER", "terminal"), 54: ("DEBOUNCE", "chart"),
    55: ("SCROLL", "phone"),
}
PALETTES = {
    "AI工程": ("#8b7fb8", "#6f6396", "#6fa8c0"),
    "前端工程": ("#5b93b8", "#3f7396", "#6f9a7d"),
    "跨端开发": ("#6f9a7d", "#4e7d5f", "#6fa8c0"),
    "小程序": ("#5da271", "#3f7d54", "#e0a173"),
    "工具实践": ("#d08a54", "#b06c3a", "#6f9a7d"),
}

def motif(kind, c1, c2, c3):
    """Central illustration, drawn around (880, 300)."""
    s = []
    if kind == "network":
        pts = [(760,180),(880,120),(1000,190),(820,300),(960,320),(880,430),(740,400),(1030,420)]
        for i,(x,y) in enumerate(pts):
            for (x2,y2) in pts[i+1:]:
                if abs(x-x2)+abs(y-y2) < 330:
                    s.append(f'<line x1="{x}" y1="{y}" x2="{x2}" y2="{y2}" stroke="{c1}" stroke-opacity=".45" stroke-width="2"/>')
        for i,(x,y) in enumerate(pts):
            r = 34 if i == 3 else 16 + (i % 3) * 7
            s.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#g)" fill-opacity=".9"/>'
                     f'<circle cx="{x}" cy="{y}" r="{r+14}" fill="none" stroke="{c3}" stroke-opacity=".5" stroke-width="2"/>')
    elif kind == "terminal":
        s.append(f'<rect x="700" y="150" width="420" height="300" rx="22" fill="#0a0f1e" fill-opacity=".88" stroke="{c1}" stroke-opacity=".7" stroke-width="2"/>')
        for i,col in enumerate(["#fb7185","#fbbf24","#34d399"]):
            s.append(f'<circle cx="{738+i*34}" cy="186" r="9" fill="{col}"/>')
        widths = [300,210,340,150,270,190]
        for i,w in enumerate(widths):
            col = [c1,c3,"#e8ecf6",c2,c1,"#fcd34d"][i]
            s.append(f'<rect x="{736+(i%2)*36}" y="{228+i*34}" width="{w}" height="13" rx="6" fill="{col}" fill-opacity=".85"/>')
        s.append(f'<text x="736" y="492" font-family="monospace" font-size="30" fill="{c1}">$ run --future</text>')
    elif kind == "phone":
        s.append(f'<rect x="800" y="105" width="200" height="400" rx="34" fill="#0a0f1e" fill-opacity=".9" stroke="{c1}" stroke-width="3"/>'
                 f'<rect x="868" y="126" width="64" height="10" rx="5" fill="{c1}"/>')
        for i in range(4):
            s.append(f'<rect x="828" y="{170+i*72}" width="144" height="52" rx="14" fill="url(#g)" fill-opacity="{.95-i*.18}"/>')
        s.append(f'<circle cx="900" cy="472" r="13" fill="none" stroke="{c3}" stroke-width="3"/>'
                 f'<circle cx="760" cy="200" r="42" fill="none" stroke="{c3}" stroke-opacity=".6" stroke-width="2" stroke-dasharray="6 8"/>'
                 f'<circle cx="1050" cy="430" r="58" fill="none" stroke="{c1}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 8"/>')
    elif kind == "shield":
        s.append(f'<path d="M900 110 L1030 165 V300 C1030 410 970 480 900 520 C830 480 770 410 770 300 V165 Z" fill="url(#g)" fill-opacity=".9"/>'
                 f'<path d="M845 305 L885 348 L962 255" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>')
    elif kind == "signature":
        s.append(f'<rect x="690" y="170" width="440" height="280" rx="20" fill="#fffdf7" stroke="#d9c9a8" stroke-width="2"/>'
                 f'<path d="M740 360 C800 250 840 430 900 320 C945 240 975 390 1030 300" fill="none" stroke="{c2}" stroke-width="9" stroke-linecap="round"/>'
                 f'<line x1="735" y1="405" x2="1085" y2="405" stroke="#cbd5e1" stroke-width="4"/>'
                 f'<path d="M1010 235 L1085 160 L1125 200 L1050 275 L1000 285 Z" fill="url(#g)"/>')
    elif kind == "waterfall":
        cols = [(700,[150,230,120]),(830,[210,140,190]),(960,[130,250,110])]
        for x,hs in cols:
            y = 120
            for h in hs:
                s.append(f'<rect x="{x}" y="{y}" width="112" height="{h}" rx="16" fill="url(#g)" fill-opacity=".88"/>')
                y += h + 22
    elif kind in ("doc","poster"):
        s.append(f'<rect x="770" y="105" width="290" height="410" rx="18" fill="#fffdf7" stroke="#d9c9a8" stroke-width="2"/>'
                 f'<rect x="770" y="105" width="290" height="86" rx="18" fill="url(#g)"/>')
        for i,w in enumerate([220,240,180,235,150]):
            s.append(f'<rect x="802" y="{228+i*44}" width="{w}" height="15" rx="7" fill="#94a3b8" fill-opacity=".8"/>')
        s.append(f'<circle cx="1045" cy="470" r="52" fill="url(#g)"/><path d="M1022 470 L1040 488 L1072 450" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>')
    elif kind == "layers":
        for i in range(3):
            y = 170 + i*105
            s.append(f'<rect x="{720+i*55}" y="{y}" width="360" height="86" rx="18" fill="url(#g)" fill-opacity="{.95-i*.22}"/>')
    elif kind == "cloud":
        s.append(f'<path d="M770 400 a95 95 0 0 1 18-188 a125 125 0 0 1 238-28 a88 88 0 0 1 62 216 Z" fill="url(#g)" fill-opacity=".92"/>'
                 f'<path d="M900 470 V330 M845 385 L900 330 L955 385" fill="none" stroke="#ffffff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>')
    elif kind == "chart":
        s.append(f'<line x1="715" y1="500" x2="1090" y2="500" stroke="#94a3b8" stroke-opacity=".8" stroke-width="3"/>')
        for i,h in enumerate([120,210,165,300,255,370]):
            s.append(f'<rect x="{745+i*58}" y="{500-h}" width="40" height="{h}" rx="9" fill="url(#g)" fill-opacity=".92"/>')
        s.append(f'<polyline points="765,380 823,290 881,335 939,205 997,250 1055,140" fill="none" stroke="#2e3a3f" stroke-width="6" stroke-linecap="round"/>')
    elif kind == "guide":
        s.append(f'<circle cx="900" cy="300" r="150" fill="none" stroke="{c1}" stroke-width="3" stroke-dasharray="8 10"/>'
                 f'<circle cx="900" cy="300" r="92" fill="url(#g)" fill-opacity=".9"/>'
                 f'<path d="M900 240 L935 335 L900 312 L865 335 Z" fill="#ffffff"/>')
    elif kind == "qr":
        s.append(f'<rect x="760" y="140" width="320" height="320" rx="22" fill="#f8fafc"/>')
        rng = random.Random(42)
        for r in range(9):
            for c in range(9):
                if rng.random() > .52:
                    s.append(f'<rect x="{788+c*30}" y="{168+r*30}" width="25" height="25" fill="#0f172a"/>')
        for (x,y) in [(788,168),(978,168),(788,358)]:
            s.append(f'<rect x="{x}" y="{y}" width="72" height="72" fill="#0f172a"/><rect x="{x+14}" y="{y+14}" width="44" height="44" fill="#f8fafc"/><rect x="{x+26}" y="{y+26}" width="20" height="20" fill="{c2}"/>')
    elif kind == "package":
        s.append(f'<path d="M900 120 L1070 215 V405 L900 500 L730 405 V215 Z" fill="url(#g)" fill-opacity=".92"/>'
                 f'<path d="M730 215 L900 310 L1070 215 M900 310 V500" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="6"/>')
    return "\n".join(s)

def cover(pid, title, category):
    keyword, kind = KEYWORDS.get(pid, (category, "terminal"))
    c1, c2, c3 = PALETTES.get(category, PALETTES["前端工程"])
    rng = random.Random(int(hashlib.md5(str(pid).encode()).hexdigest()[:8], 16))
    stars = "\n".join(
        f'<circle cx="{rng.randint(0,1200)}" cy="{rng.randint(0,675)}" r="{rng.choice([1.4,2,2.6])}" fill="#94a3b8" fill-opacity="{rng.choice([.18,.3,.45])}"/>'
        for _ in range(70))
    grid = "\n".join(f'<line x1="{x}" y1="0" x2="{x}" y2="675" stroke="#94a3b8" stroke-opacity=".16"/>' for x in range(0, 1201, 80))
    grid += "\n" + "\n".join(f'<line x1="0" y1="{y}" x2="1200" y2="{y}" stroke="#94a3b8" stroke-opacity=".16"/>' for y in range(0, 676, 80))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#fdfcf8"/><stop offset=".55" stop-color="#f5f2e9"/><stop offset="1" stop-color="#ebe8db"/>
</linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="{c1}"/><stop offset=".55" stop-color="{c2}"/><stop offset="1" stop-color="{c3}"/>
</linearGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5">
<stop offset="0" stop-color="{c2}" stop-opacity=".28"/><stop offset="1" stop-color="{c2}" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="1200" height="675" fill="url(#bg)"/>
{grid}
<circle cx="900" cy="300" r="360" fill="url(#glow)"/>
<circle cx="120" cy="620" r="300" fill="url(#glow)" opacity=".55"/>
{stars}
<circle cx="900" cy="300" r="255" fill="none" stroke="{c3}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="5 12"/>
{motif(kind, c1, c2, c3)}
<text x="72" y="118" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="25" font-weight="700" letter-spacing="6" fill="{c1}">{html.escape(category)}</text>
<text x="68" y="520" font-family="Helvetica Neue, Arial, PingFang SC, sans-serif" font-size="80" font-weight="800" letter-spacing="0" fill="#2e3a3f">{html.escape(keyword)}</text>
<rect x="72" y="548" width="118" height="7" rx="3.5" fill="url(#g)"/>
<text x="72" y="602" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="23" fill="#7c8a8f">Summer · 技术博客</text>
<text x="1080" y="110" font-family="monospace" font-size="54" font-weight="700" fill="#2e3a3f" fill-opacity=".14">{pid:02d}</text>
</svg>
'''

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    for f in sorted(POSTS.glob("*.md")):
        text = f.read_text(encoding="utf-8")
        m = re.match(r"^---\n(.*?)\n---", text, re.S)
        meta = {}
        if m:
            for line in m.group(1).splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip().strip('"')
        pid = int(meta.get("id", f.stem))
        svg = cover(pid, meta.get("title", ""), meta.get("category", "前端工程"))
        (OUT / f"{pid:02d}.svg").write_text(svg, encoding="utf-8")
        count += 1
    print(f"generated {count} covers in {OUT}")

if __name__ == "__main__":
    main()
