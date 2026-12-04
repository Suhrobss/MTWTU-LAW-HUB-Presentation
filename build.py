#!/usr/bin/env python3
"""Збирає презентацію в один офлайн-файл dist/MTWTU-LAW-HUB.html.

Запуск:  python build.py
Потрібен лише Python 3. Якщо встановлено `segno` (pip install segno),
QR-коди перегенеровуються з content/links.json, інакше беруться з content/qr.json.
"""
import base64, json, pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC, ASSETS, CONTENT, DIST = ROOT / "src", ROOT / "assets", ROOT / "content", ROOT / "dist"
VERSION = (ROOT / "VERSION").read_text(encoding="utf-8").strip()

FONTS = [("Unbounded", "unbounded", w) for w in (400, 700, 900)] + \
        [("Onest", "onest", w) for w in (400, 500)] + \
        [("JetBrains Mono", "jetbrains-mono", w) for w in (400, 500)]
RANGES = {
    "cyrillic": "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
    "latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
}

def b64(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()

def fonts_css():
    out = []
    for family, slug, w in FONTS:
        for sub, rng in RANGES.items():
            f = ASSETS / "fonts" / f"{slug}-{sub}-{w}-normal.woff2"
            out.append(f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{w};font-display:block;"
                       f"src:url({b64(f, 'font/woff2')}) format('woff2');unicode-range:{rng}}}")
    return "\n".join(out)

def qr_data():
    links = json.loads((CONTENT / "links.json").read_text(encoding="utf-8"))
    try:
        import segno
        data = {}
        for key, url in links.items():
            q = segno.make(url, error="q", micro=False)
            data[key] = {"url": url, "m": [[1 if c else 0 for c in row] for row in q.matrix]}
        (CONTENT / "qr.json").write_text(json.dumps(data), encoding="utf-8")
        return data
    except ImportError:
        data = json.loads((CONTENT / "qr.json").read_text(encoding="utf-8"))
        for key, url in links.items():
            if data.get(key, {}).get("url") != url:
                raise SystemExit(f"QR '{key}' застарів: встановіть segno (pip install segno) і повторіть збірку")
        return data

def main():
    logo = b64(ASSETS / "logo" / "logo-gold.png", "image/png")
    badge = b64(ASSETS / "logo" / "logo-badge.png", "image/png")
    js = "\n".join((SRC / "js" / f).read_text(encoding="utf-8") for f in ("engine.js", "shapes.js", "mapdata.js", "slides.js", "notes.js", "presenter.js", "app.js"))
    script = f"const QR={json.dumps(qr_data())};\nconst LOGO_SRC='{logo}';\n(()=>{{\n{js}\n}})();"
    html = (SRC / "index.html").read_text(encoding="utf-8")
    html = (html.replace("{{FONTS}}", fonts_css())
                .replace("{{STYLES}}", (SRC / "styles.css").read_text(encoding="utf-8"))
                .replace("{{SCRIPT}}", script)
                .replace("{{BADGE}}", badge).replace("{{LOGO}}", logo)
                .replace("{{VERSION}}", VERSION))
    for f in sorted((ASSETS / "team").glob("*.jpg")):
        html = html.replace("{{TEAM_" + f.stem + "}}", b64(f, "image/jpeg"))
    left = re.findall(r"\{\{[A-Za-z_]+\}\}", html)
    if left:
        raise SystemExit(f"Незаповнені місця: {left}")
    DIST.mkdir(exist_ok=True)
    out = DIST / "MTWTU-LAW-HUB.html"
    out.write_text(html, encoding="utf-8")
    print(f"OK  {out.relative_to(ROOT)}  {out.stat().st_size // 1024} KB  v{VERSION}")

if __name__ == "__main__":
    main()
