"""Render narrated lesson videos (MP4) from content/video/<id>.json.

Each scene is a slide (title, bullets, table, code, course map, callout or quiz). Every narration line becomes one
frame that highlights the step it talks about, held for exactly as long as the voice speaks, with a subtitle.

Default (bilingual) outputs, ignored by git:
  video-out/<id>.mp4                      1920x1080 H.264, bilingual slides, TWO audio tracks (English default, 中文)
  video-out/<id>.zh-audio-track.mp3       the Chinese track alone: YouTube Studio → Languages → Add audio
  video-out/<id>.en.srt, <id>.zh.srt      subtitles to upload as captions (CC toggle)
  video-out/<id>.youtube.txt              title, description and chapter timestamps
With --separate: video-out/<id>.<lang>.mp4 per language with burned-in subtitles (the old format).
  public/audio/deep/<id>.<lang>.mp3       only with --deep-audio: the same narration as 48 kbps audio (default off; scripts/build_audiobook.py makes these now)
  content/video-chapters.json             chapter start times, used by the app

Usage:
  python scripts/build_video.py --only 4.4                 # both languages
  python scripts/build_video.py --only 4.4 --lang zh
  python scripts/build_video.py --only 4.4 --preview       # no TTS: silent audio with estimated timing
Requires: pip install edge-tts pillow; ffmpeg and ffprobe on PATH.
"""
import argparse
import asyncio
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TRACK = ""  # set by --track (e.g. "db101"): changes source folder, on-screen branding and YouTube titles
OUT = ROOT / "video-out"
W, H = 1920, 1080
VOICE = {"en": ("en-US-AndrewNeural", "+0%"), "zh": ("zh-CN-XiaoxiaoNeural", "+0%")}
GAP = 0.35          # silence after each line (seconds)
SCENE_GAP = 0.8     # extra silence at the end of a scene

# Colours (dark theme, matches the app)
BG = (11, 16, 28); PANEL = (21, 29, 46); PANEL2 = (28, 38, 60); LINE = (52, 66, 94)
TEXT = (232, 237, 245); DIM = (120, 134, 160); FAINT = (70, 82, 104)
ACCENT = (255, 140, 66); ACCENT_SOFT = (255, 140, 66, 60); GOOD = (74, 222, 128); WARN = (251, 191, 36)
KIND = {"user": (56, 189, 248), "data": (251, 191, 36), "external": (148, 163, 184), "decision": (244, 114, 182), "service": (255, 154, 60)}

FONT_CANDIDATES = {
    "sans": ["C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/msyh.ttf", "/System/Library/Fonts/PingFang.ttc",
             "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"],
    "bold": ["C:/Windows/Fonts/msyhbd.ttc", "C:/Windows/Fonts/msyhbd.ttf", "/System/Library/Fonts/PingFang.ttc",
             "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"],
    "mono": ["C:/Windows/Fonts/consola.ttf", "/System/Library/Fonts/Menlo.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"],
}
_fc = {}


def font(kind: str, size: int):
    key = (kind, size)
    if key not in _fc:
        for p in FONT_CANDIDATES[kind]:
            if os.path.exists(p):
                _fc[key] = ImageFont.truetype(p, size); break
        else:
            sys.exit(f"No {kind} font found; edit FONT_CANDIDATES in build_video.py")
    return _fc[key]


def cjk(s: str) -> bool:
    return any("\u3400" <= c <= "\u9fff" for c in s)


_TOK = None


def wrap(text: str, f, width: int, max_lines: int = 99):
    """Wrap by pixel width. Chinese breaks between characters, English between words; never inside a Latin word
    unless the word alone is wider than the line (then it breaks after '.', '_' or anywhere)."""
    import re
    global _TOK
    if _TOK is None:
        _TOK = re.compile(r"[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u3400-\u9fff\u3000-\u303f\uff00-\uffef]+|\s+")
    out = []
    for para in text.split("\n"):
        cur = ""
        for t in _TOK.findall(para):
            if t.isspace():
                if cur: cur += " "
                continue
            if f.getlength(cur + t) <= width or (t in "，。、；：！？）」』,.;:!?)" and cur):
                cur += t; continue
            if cur.strip(): out.append(cur.rstrip())
            cur = ""
            while f.getlength(t) > width:          # overlong token: split it
                cut = len(t)
                while cut > 1 and f.getlength(t[:cut]) > width: cut -= 1
                soft = max(t.rfind(".", 0, cut), t.rfind("_", 0, cut))
                if soft > cut // 2: cut = soft + 1
                out.append(t[:cut]); t = t[cut:]
            cur = t
        out.append(cur.rstrip())
    if len(out) > max_lines:
        out = out[:max_lines]; out[-1] = out[-1].rstrip() + "…"
    return out


def rr(d, box, r, fill=None, outline=None, width=2):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def text_block(d, xy, text, f, fill, width, spacing=1.3, max_lines=99):
    x, y = xy
    lh = int(f.size * spacing)
    for ln in wrap(text, f, width, max_lines):
        d.text((x, y), ln, font=f, fill=fill); y += lh
    return y


# ---------------------------------------------------------------- scene painters
# L is "en", "zh" or "bi". In "bi" (one video, two audio tracks) every slide shows English with Chinese beneath it
# in a smaller, softer type, and subtitles are delivered as separate .srt files instead of being burned in.
ZH_SOFT = (176, 190, 214)


def parts(o, L):
    """Lines to draw for a bilingual value: [(text, is_secondary)]."""
    if not isinstance(o, dict): return [(str(o), False)]
    if L != "bi": return [(o[L], False)]
    return [(o["en"], False)] + ([(o["zh"], True)] if o["zh"].strip() != o["en"].strip() else [])


def bt(d, xy, o, kind, size, fill, width, L, max_lines=99, spacing=1.3, center=False):
    """Draw (or, when d is None, only measure) a bilingual value. Returns the y below the last line."""
    x, y = xy
    for text, sec in parts(o, L):
        f = font("sans" if sec else kind, int(size * 0.84) if sec else size)
        col = ZH_SOFT if (sec and fill == TEXT) else fill
        for ln in wrap(text, f, width, max_lines):
            if d is not None:
                d.text((x - f.getlength(ln) / 2 if center else x, y), ln, font=f, fill=col)
            y += int(f.size * spacing)
        y += 4 if sec is False and L == "bi" else 0
    return y


def fit(size, measure, limit, low=20):
    """Largest font size <= size whose layout ends above `limit`."""
    s = size
    while s > low and measure(s) > limit: s -= 2
    return s


BOTTOM = {"sub": 860, "bi": 1020}   # lowest y content may reach (subtitle box vs. no subtitles)


def paint_title(d, sc, step, L):
    v = sc["visual"]
    y = bt(d, (140, 250 if L == "bi" else 300), sc["title"], "bold", 66 if L == "bi" else 72, TEXT, 1640, L) + 20
    y = bt(d, (140, y), v["subtitle"], "sans", 38, DIM, 1600, L) + 40
    for i, c in enumerate(v.get("chips", [])):
        on = step is not None and i <= step
        col = ACCENT if (step == i) else (TEXT if on else FAINT)
        h = bt(None, (0, 0), c, "sans", 34, col, 1300, L) + 30
        rr(d, (140, y, 1500, y + h), 18, fill=PANEL2 if on else PANEL, outline=col, width=3 if step == i else 1)
        bt(d, (175, y + 16), c, "sans", 34, col, 1300, L); y += h + 20


def _bullets(d, items, step, L, warn, size):
    y = 190
    for i, it in enumerate(items):
        shown = step is None or i <= step
        cur = step == i
        col = TEXT if shown else FAINT
        h = bt(None, (0, y), it, "sans", size, col, 1560, L) - y
        if cur and d is not None:
            rr(d, (110, y - 14, 1810, y + h + 6), 16, fill=PANEL2, outline=WARN if warn else ACCENT, width=3)
        if d is not None:
            d.ellipse((140, y + 14, 160, y + 34), fill=(WARN if warn else ACCENT) if shown else FAINT)
        y = bt(d, (190, y), it, "sans", size, col, 1560, L) + (34 if L != "bi" else 26)
    return y


def paint_bullets(d, sc, step, L, warn=False):
    items = sc["visual"]["items"]
    base = 40 if len(items) <= 5 else 36
    lim = BOTTOM["bi" if L == "bi" else "sub"]
    size = fit(base, lambda s: _bullets(None, items, step, L, warn, s), lim)
    _bullets(d, items, step, L, warn, size)


def _table(d, v, step, L, size):
    cols = v["columns"]; rows = v["rows"]
    n = len(cols); x0, x1 = 100, 1820
    widths = [1.0] * n
    if n >= 3: widths[0] = 0.7
    tot = sum(widths); ws = [int((x1 - x0) * w / tot) for w in widths]
    y = 180
    hh = max(bt(None, (0, 0), c, "bold", size + 2, ACCENT, ws[j] - 36, L) for j, c in enumerate(cols)) + 24
    if d is not None:
        rr(d, (x0, y, x1, y + hh), 12, fill=PANEL2)
        x = x0
        for j, c in enumerate(cols):
            bt(d, (x + 18, y + 12), c, "bold", size + 2, ACCENT, ws[j] - 36, L); x += ws[j]
    y += hh + 12
    for i, r in enumerate(rows):
        cur = step == i
        fill = TEXT if (step is None or cur) else DIM
        hgt = max(bt(None, (0, 0), c, "sans", size, fill, ws[j] - 36, L, max_lines=5) for j, c in enumerate(r)) + 24
        if d is not None:
            rr(d, (x0, y, x1, y + hgt), 12, fill=PANEL2 if cur else PANEL, outline=ACCENT if cur else LINE, width=3 if cur else 1)
            x = x0
            for j, c in enumerate(r):
                bt(d, (x + 18, y + 12), c, "sans", size, fill, ws[j] - 36, L, max_lines=5); x += ws[j]
        y += hgt + 12
    return y


def paint_table(d, sc, step, L):
    v = sc["visual"]
    lim = BOTTOM["bi" if L == "bi" else "sub"]
    size = fit(30, lambda s: _table(None, v, step, L, s), lim, low=18)
    _table(d, v, step, L, size)


def paint_code(d, sc, step, L):
    v = sc["visual"]; code = v["code"].split("\n"); focus = v.get("focus", [])
    rng = focus[step] if (step is not None and step < len(focus)) else None
    top = 170; avail = (BOTTOM["bi"] - 40 if L == "bi" else 820) - top - 70
    size = max(18, min(30, int(avail / (len(code) * 1.45))))
    fm = font("mono", size); lh = int(size * 1.45)
    box_h = lh * len(code) + 66
    rr(d, (100, top, 1820, top + box_h), 18, fill=(15, 20, 34), outline=LINE)
    d.text((130, top + 14), v.get("lang", ""), font=font("sans", 22), fill=DIM)
    y = top + 50
    for i, ln in enumerate(code, start=1):
        on = rng is None or rng[0] <= i <= rng[1]
        if rng and on:
            d.rectangle((104, y - 4, 1816, y + lh - 6), fill=(40, 34, 30))
        d.text((130, y), f"{i:>2}", font=fm, fill=FAINT)
        col = TEXT if on else (78, 88, 108)
        if on and ln.lstrip().startswith(("#", "//", "--")): col = (134, 239, 172)
        d.text((200, y), ln[:95], font=fm, fill=col)
        y += lh
        if y > top + box_h - lh: break


def _dashed_rect(d, box, col, width=3, dash=18, gap=12):
    x0, y0, x1, y1 = box
    for (ax, ay, bx, by) in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
        import math
        length = math.hypot(bx - ax, by - ay); t = 0.0
        while t < length:
            s0 = t / length; s1 = min(t + dash, length) / length
            d.line(((ax + (bx - ax) * s0, ay + (by - ay) * s0), (ax + (bx - ax) * s1, ay + (by - ay) * s1)), fill=col, width=width)
            t += dash + gap


def paint_map(d, sc, step, L):
    import math
    v = sc["visual"]; dg = v["diagram"]; steps = v.get("steps", [])
    if step is not None and step < 0: step = -1
    seen = set(n for s in steps[: max(step, 0)] for n in s) if step is not None else set(n["id"] for n in dg["nodes"])
    cur = set(steps[step]) if (step is not None and 0 <= step < len(steps)) else set()
    bi = L == "bi"
    # fit the 1000x600 canvas (plus any groups) into the slide area
    xs = [n["x"] for n in dg["nodes"]] + [g["x"] for g in dg.get("groups", [])] + [g["x"] + g["w"] for g in dg.get("groups", [])]
    ys = [n["y"] for n in dg["nodes"]] + [g["y"] for g in dg.get("groups", [])] + [g["y"] + g["h"] for g in dg.get("groups", [])]
    bw, bh = (310, 128) if bi else (300, 104)
    for _ in range(2):   # size boxes from the node spacing so neighbours never overlap
        top, bottom = 175 + bh / 2, (BOTTOM["bi"] if bi else 840) - bh / 2
        left, right = 100 + bw / 2, 1820 - bw / 2
        minx, maxx = min(xs), max(max(xs), min(xs) + 1); miny, maxy = min(ys), max(max(ys), min(ys) + 1)
        sx = min(1.7, (right - left) / (maxx - minx)); sy = min(1.7 if bi else 1.25, (bottom - top) / (maxy - miny))
        N = dg["nodes"]
        dxs = [abs(a["x"] - b["x"]) for i, a in enumerate(N) for b in N[i + 1:] if abs(a["y"] - b["y"]) * sy < bh and a["x"] != b["x"]]
        if dxs: bw = max(170, min(bw, min(dxs) * sx - 16))
        dys = [abs(a["y"] - b["y"]) for i, a in enumerate(N) for b in N[i + 1:] if abs(a["x"] - b["x"]) * sx < bw and a["y"] != b["y"]]
        if dys: bh = max(64, min(bh, min(dys) * sy - 12))
    ox = left - minx * sx + ((right - left) - (maxx - minx) * sx) / 2; oy = top - miny * sy
    P = {n["id"]: (ox + n["x"] * sx, oy + n["y"] * sy) for n in dg["nodes"]}
    lsz = int(max(17, min(25, bw / 12.5, bh / (5.2 if bi else 4))))
    fl = font("sans", lsz); fe = font("sans", max(16, min(21, lsz - 3)))
    for g in dg.get("groups", []):
        box = (ox + g["x"] * sx - bw / 2 + 20, oy + g["y"] * sy - bh / 2 + 4, ox + (g["x"] + g["w"]) * sx - bw / 2 + 20, oy + (g["y"] + g["h"]) * sy - bh / 2 + 4)
        box = (max(90, box[0]), max(150, box[1]), min(1830, box[2] + bw / 2), box[3] + bh / 2)
        col = (96, 165, 250) if g.get("tone") == "blue" else (ACCENT if g.get("tone") == "brand" else LINE)
        if g.get("dashed"): _dashed_rect(d, box, col, 2)
        else: rr(d, box, 18, outline=col, width=2)
        lab = " · ".join(t for t, _ in parts(g["label"], L))
        tw = fe.getlength(lab); d.rectangle((box[0] + 16, box[1] - 14, box[0] + 30 + tw, box[1] + 14), fill=BG)
        d.text((box[0] + 22, box[1] - 13), lab, font=fe, fill=col)
    pairs = {(e["from"], e["to"]) for e in dg["edges"]}
    for e in dg["edges"]:
        a, b = P.get(e["from"]), P.get(e["to"])
        if not a or not b: continue
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        if (e["to"], e["from"]) in pairs:        # twin edges: offset so both arrows show
            off = 12 if e["from"] < e["to"] else -12
            a = (a[0] - math.sin(ang) * off, a[1] + math.cos(ang) * off); b = (b[0] - math.sin(ang) * off, b[1] + math.cos(ang) * off)
        active = e["from"] in cur or e["to"] in cur
        col = ACCENT if active else LINE
        wd = 5 if active else 3
        if e.get("dashed"):
            length = math.hypot(b[0] - a[0], b[1] - a[1]); t = 0.0
            while t < length:
                s0, s1 = t / length, min(t + 16, length) / length
                d.line(((a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0), (a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1)), fill=col, width=wd)
                t += 28
        else:
            d.line((a, b), fill=col, width=wd)
        k = min(abs((bw / 2) / (math.cos(ang) or 1e-6)), abs((bh / 2) / (math.sin(ang) or 1e-6)))
        tip = (b[0] - math.cos(ang) * k, b[1] - math.sin(ang) * k)
        for s in (0.45, -0.45):
            d.line((tip, (tip[0] - 22 * math.cos(ang + s), tip[1] - 22 * math.sin(ang + s))), fill=col, width=wd)
        if e.get("label"):
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            ls = [t for t, _ in parts(e["label"], L)]
            tw = max(fe.getlength(t) for t in ls); hgt = 26 * len(ls)
            d.rectangle((mx - tw / 2 - 8, my - hgt / 2 - 4, mx + tw / 2 + 8, my + hgt / 2 + 4), fill=BG)
            yy = my - hgt / 2
            for j, t in enumerate(ls):
                d.text((mx - fe.getlength(t) / 2, yy), t, font=fe, fill=(ACCENT if active else (DIM if j == 0 else FAINT))); yy += 26
    for n in dg["nodes"]:
        x, y = P[n["id"]]
        kc = KIND.get(n.get("kind", "service"), KIND["service"])
        is_cur = n["id"] in cur; is_seen = n["id"] in seen or is_cur
        box = (x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)
        if is_cur:
            rr(d, (box[0] - 10, box[1] - 10, box[2] + 10, box[3] + 10), 22, outline=ACCENT, width=4)
        rr(d, box, 16, fill=PANEL2 if is_seen else PANEL, outline=kc if is_seen else FAINT, width=3)
        rows = []
        cap = max(2, int((bh - 10) // (lsz * 1.25)))
        for text, sec in parts(n["label"], L):
            f = font("sans", max(15, lsz - 4)) if sec else fl
            room = cap - len(rows) - (1 if (bi and not sec) else 0)
            for ln in wrap(text, f, bw - 22, max(1, min(2 if bi else 3, room))): rows.append((ln, f, sec))
        tot = sum(int(f.size * 1.25) for _, f, _ in rows); ty = y - tot / 2
        for ln, f, sec in rows:
            d.text((x - f.getlength(ln) / 2, ty), ln, font=f, fill=(ZH_SOFT if sec else TEXT) if is_seen else DIM); ty += int(f.size * 1.25)


def paint_quiz(d, sc, step, L):
    v = sc["visual"]
    y = bt(d, (120, 190), v["q"], "bold", 38 if L == "bi" else 40, TEXT, 1680, L) + 24
    size = 32 if L == "bi" else 36
    for i, o in enumerate(v["options"]):
        reveal = step is not None and step >= 1
        right = reveal and i == v["answer"]
        hgt = bt(None, (0, 0), o, "sans", size, TEXT, 1500, L) + 30
        rr(d, (120, y, 1800, y + hgt), 16, fill=(22, 60, 40) if right else PANEL, outline=GOOD if right else LINE, width=3 if right else 1)
        d.text((150, y + 14), "ABCD"[i], font=font("bold", size), fill=GOOD if right else ACCENT)
        bt(d, (220, y + 14), o, "sans", size, TEXT, 1500, L)
        y += hgt + 14


def _flow(d, stages, step, L, size):
    """Numbered stages top to bottom with arrows between them; the current step is highlighted."""
    y = 185
    for i, stg in enumerate(stages):
        cur = step == i; shown = step is None or i <= step
        col = TEXT if shown else FAINT
        h1 = bt(None, (0, 0), stg["label"], "bold", size + 4, col, 1440, L)
        h2 = bt(None, (0, h1), stg["detail"], "sans", size, DIM, 1440, L)
        hgt = max(h2, 60) + 26
        if d is not None:
            rr(d, (110, y, 1810, y + hgt), 16, fill=PANEL2 if cur else PANEL, outline=ACCENT if cur else LINE, width=3 if cur else 1)
            cx, cy = 175, y + hgt / 2
            d.ellipse((cx - 30, cy - 30, cx + 30, cy + 30), fill=ACCENT if shown else LINE)
            n = str(i + 1); fb = font("bold", 32)
            d.text((cx - fb.getlength(n) / 2, cy - 20), n, font=fb, fill=(10, 14, 24))
            yy = bt(d, (240, y + 13), stg["label"], "bold", size + 4, col, 1440, L)
            bt(d, (240, yy), stg["detail"], "sans", size, DIM if shown else FAINT, 1440, L)
        y += hgt
        if i < len(stages) - 1:
            if d is not None:
                d.polygon(((165, y + 4), (185, y + 4), (175, y + 18)), fill=ACCENT if (step is None or i < step) else LINE)
            y += 22
    return y


def paint_flow(d, sc, step, L):
    stages = sc["visual"]["stages"]
    lim = BOTTOM["bi" if L == "bi" else "sub"]
    size = fit(32, lambda s: _flow(None, stages, step, L, s), lim, low=18)
    _flow(d, stages, step, L, size)


PAINT = {"title": paint_title, "bullets": paint_bullets, "callout": lambda d, s, st, L: paint_bullets(d, s, st, L, warn=True),
         "table": paint_table, "code": paint_code, "map": paint_map, "quiz": paint_quiz, "flow": paint_flow}


def frame(lesson, si, line, L, path: Path, sub_text=None):
    sc = lesson["scenes"][si]
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    if L == "bi":
        d.text((100, 46), (f"{lesson['title']['en']}  ·  {lesson['title']['zh']}" if TRACK else f"{lesson['id']}  ·  {lesson['title']['en']}  ·  {lesson['title']['zh']}"), font=font("sans", 24), fill=DIM)
        if sc["kind"] != "title":
            fb = font("bold", 42); d.text((100, 80), sc["title"]["en"], font=fb, fill=TEXT)
            x = 100 + fb.getlength(sc["title"]["en"]) + 28
            fz = font("sans", 32)
            if x + fz.getlength(sc["title"]["zh"]) < W - 100: d.text((x, 90), sc["title"]["zh"], font=fz, fill=ZH_SOFT)
            else: d.text((100, 128), sc["title"]["zh"], font=font("sans", 26), fill=ZH_SOFT)
    else:
        d.text((100, 52), lesson['title'][L] if TRACK else f"{lesson['id']}  ·  {lesson['title'][L]}", font=font("sans", 28), fill=DIM)
        if sc["kind"] != "title":
            d.text((100, 92), sc["title"][L], font=font("bold", 46), fill=TEXT)
    n = len(lesson["scenes"]); seg = (W - 200) / n
    for i in range(n):
        d.rectangle((100 + i * seg + 2, 22, 100 + (i + 1) * seg - 2, 28), fill=ACCENT if i <= si else LINE)
    PAINT[sc["kind"]](d, sc, line.get("step"), L)
    if L != "bi":
        fs = font("sans", 34 if L == "en" else 36)
        sub = wrap(sub_text if sub_text is not None else line[L], fs, W - 320, 3)
        bh = len(sub) * int(fs.size * 1.35) + 30
        over = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(over)
        od.rounded_rectangle((140, H - 60 - bh, W - 140, H - 60), 18, fill=(0, 0, 0, 190))
        img = Image.alpha_composite(img.convert("RGBA"), over).convert("RGB"); d = ImageDraw.Draw(img)
        y = H - 60 - bh + 15
        for ln in sub:
            tw = fs.getlength(ln); d.text(((W - tw) / 2, y), ln, font=fs, fill=(250, 250, 250)); y += int(fs.size * 1.35)
    d.text((W - 470, H - 44), "Databricks 101 · DB GenAI Quest" if TRACK else "Databricks GenAI Engineer Quest", font=font("sans", 22), fill=FAINT)
    img.save(path)


# ---------------------------------------------------------------- audio
async def tts(text, L, out: Path, sem):
    import edge_tts
    voice, rate = VOICE[L]
    async with sem:
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text, voice, rate=rate).save(str(out))
                if out.stat().st_size > 0: return
            except Exception as err:
                if attempt == 4: raise RuntimeError(f"TTS failed for {out.name}: {err}") from err
            await asyncio.sleep(2 ** attempt)


def pages(text, L):
    """Split a narration line into subtitle pages of at most 3 wrapped lines, breaking at sentence ends."""
    fs = font("sans", 34 if L == "en" else 36)
    import re
    parts = [p for p in re.split(r"(?<=[.!?。！？；;])\s*", text) if p.strip()]
    out, cur = [], ""
    for p in parts:
        cand = (cur + (" " if L == "en" and cur else "") + p) if cur else p
        if len(wrap(cand, fs, W - 320)) <= 3: cur = cand
        else:
            if cur: out.append(cur)
            cur = p
            while len(wrap(cur, fs, W - 320)) > 3:           # one very long sentence
                ls = wrap(cur, fs, W - 320); out.append((" " if L == "en" else "").join(ls[:3])); cur = (" " if L == "en" else "").join(ls[3:])
    if cur: out.append(cur)
    return out or [text]


def dur(p: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def estimate(text, L):
    return max(1.5, (len(text) / 4.6) if L == "zh" else (len(text.split()) / 2.55))


def ts(sec: float) -> str:
    sec = int(sec); return f"{sec // 3600}:{sec // 60 % 60:02d}:{sec % 60:02d}" if sec >= 3600 else f"{sec // 60}:{sec % 60:02d}"


def build(lesson, L, preview: bool, save_audio: bool = True):
    OUT.mkdir(exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=f"vid-{lesson['id']}-{L}-"))
    items = [(si, li, ln) for si, sc in enumerate(lesson["scenes"]) for li, ln in enumerate(sc["lines"])]
    print(f"{lesson['id']} {L}: {len(items)} lines, rendering frames…")
    pg = []
    for k, (si, li, ln) in enumerate(items):
        ps = pages(ln[L], L); pg.append(ps)
        for j, p in enumerate(ps):
            frame(lesson, si, ln, L, tmp / f"f{k:04d}_{j}.png", p)
    wavs = []
    if not preview:
        sem = asyncio.Semaphore(6)
        async def run():
            await asyncio.gather(*[tts(ln[L], L, tmp / f"a{k:04d}.mp3", sem) for k, (_, _, ln) in enumerate(items)])
        asyncio.run(run())
    durations = []; chapters = []; t = 0.0
    for k, (si, li, ln) in enumerate(items):
        last_in_scene = li == len(lesson["scenes"][si]["lines"]) - 1
        pad = GAP + (SCENE_GAP if last_in_scene else 0)
        if li == 0: chapters.append((t, lesson["scenes"][si]["title"][L]))
        wav = tmp / f"w{k:04d}.wav"
        if preview:
            d0 = estimate(ln[L], L)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", f"{d0 + pad:.3f}", str(wav)], check=True)
        else:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / f"a{k:04d}.mp3"), "-af", f"apad=pad_dur={pad}", "-ar", "24000", "-ac", "1", str(wav)], check=True)
        dd = dur(wav); durations.append(dd); wavs.append(wav); t += dd
    # image list with exact durations
    lst = tmp / "frames.txt"
    with open(lst, "w", encoding="utf-8") as fh:
        for k, dd in enumerate(durations):
            ps = pg[k]; tot = sum(len(p) for p in ps) or 1
            for j, p in enumerate(ps):
                fh.write(f"file 'f{k:04d}_{j}.png'\nduration {dd * len(p) / tot:.3f}\n")
        fh.write(f"file 'f{len(durations) - 1:04d}_{len(pg[-1]) - 1}.png'\n")
    alist = tmp / "audio.txt"
    with open(alist, "w", encoding="utf-8") as fh:
        for w in wavs: fh.write(f"file '{w.name}'\n")
    audio = tmp / "audio.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(alist), "-c", "copy", str(audio)], check=True, cwd=tmp)
    if save_audio and not preview:
        deep = ROOT / "public" / "audio" / "deep"; deep.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(audio), "-ac", "1", "-b:a", "48k",
                        "-metadata", f"title=Lesson {lesson['id']} deep dive ({L})", "-metadata", "artist=DB GenAI Quest",
                        str(deep / f"{lesson['id']}.{L}.mp3")], check=True)
    # chapter index for the app's deep-dive player
    cj = ROOT / "content" / "video-chapters.json"
    allc = json.loads(cj.read_text(encoding="utf-8")) if cj.exists() else {}
    if save_audio:  # en/zh chapters belong to the deep-dive audio; the audiobooks (build_audiobook.py) own them unless --deep-audio
        allc.setdefault(lesson["id"], {})[L] = {"seconds": round(t, 1), "chapters": [[round(c[0], 1), c[1]] for c in chapters]}
    if not preview:
        cj.write_text(json.dumps(allc, ensure_ascii=False, indent=1), encoding="utf-8")
    mp4 = OUT / f"{lesson['id']}.{L}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(audio),
                    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", "20",
                    "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", str(mp4)], check=True, cwd=tmp)
    # YouTube text: chapters must start at 0:00
    title = lesson['title'][L] if TRACK else (f"Databricks GenAI Engineer · Lesson {lesson['id']}: {lesson['title'][L]}" if L == "en" else f"Databricks 生成式 AI 工程师 · 第 {lesson['id']} 课：{lesson['title'][L]}")
    desc = [title, "", "Chapters:" if L == "en" else "章节："] + [f"{ts(c[0])} {c[1]}" for c in chapters]
    (OUT / f"{lesson['id']}.{L}.youtube.txt").write_text("\n".join(desc) + "\n", encoding="utf-8")
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"  → {mp4.name}  {t / 60:.1f} min  {mp4.stat().st_size / 1e6:.1f} MB")


def srt_pages(text, L):
    """Caption cues of about two short lines: split at sentence/clause ends, then by length."""
    import re
    cap = 84 if L == "en" else 34
    bits = [b for b in re.split(r"(?<=[.!?;:。！？；：，,])\s*", text) if b.strip()]
    out, cur = [], ""
    for b in bits:
        cand = (cur + (" " if L == "en" and cur else "") + b) if cur else b
        if len(cand) <= cap: cur = cand; continue
        if cur: out.append(cur)
        while len(b) > cap:
            cut = b.rfind(" ", 0, cap) if L == "en" else cap
            cut = cut if cut > cap // 2 else cap
            out.append(b[:cut].strip()); b = b[cut:].strip()
        cur = b
    if cur: out.append(cur)
    return out or [text]


def srt_ts(sec: float) -> str:
    ms = int(round(sec * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def build_dual(lesson, preview: bool, save_audio: bool = True):
    """One MP4 per lesson with bilingual slides and two audio tracks (English default, Chinese second).
    Each line is held for max(English, Chinese) speech time; the shorter voice is padded with silence so both tracks
    stay in sync with the slides. Subtitles are written as .srt files (upload both as YouTube captions)."""
    OUT.mkdir(exist_ok=True)
    lid = lesson["id"]
    tmp = Path(tempfile.mkdtemp(prefix=f"vid-{lid}-bi-"))
    items = [(si, li, ln) for si, sc in enumerate(lesson["scenes"]) for li, ln in enumerate(sc["lines"])]
    print(f"{lid} bilingual: {len(items)} lines, rendering frames…")
    for k, (si, li, ln) in enumerate(items):
        frame(lesson, si, ln, "bi", tmp / f"f{k:04d}.png")
    if not preview:
        sem = asyncio.Semaphore(6)
        async def run():
            await asyncio.gather(*[tts(ln[L], L, tmp / f"a{k:04d}.{L}.mp3", sem) for k, (_, _, ln) in enumerate(items) for L in ("en", "zh")])
        asyncio.run(run())
    speech = {"en": [], "zh": []}
    for k, (_, _, ln) in enumerate(items):
        for L in ("en", "zh"):
            speech[L].append(estimate(ln[L], L) if preview else dur(tmp / f"a{k:04d}.{L}.mp3"))
    slots, chapters, t = [], [], 0.0
    for k, (si, li, ln) in enumerate(items):
        last = li == len(lesson["scenes"][si]["lines"]) - 1
        slot = max(speech["en"][k], speech["zh"][k]) + GAP + (SCENE_GAP if last else 0)
        if li == 0: chapters.append((t, lesson["scenes"][si]["title"]))
        slots.append(slot); t += slot
    total = t

    def track(L, synced: bool) -> Path:
        """synced: padded to the shared slide timeline (video). Otherwise natural pacing (app audio)."""
        wavs = []
        for k, (si, li, ln) in enumerate(items):
            last = li == len(lesson["scenes"][si]["lines"]) - 1
            length = slots[k] if synced else speech[L][k] + GAP + (SCENE_GAP if last else 0)
            w = tmp / f"w{k:04d}.{L}.{'s' if synced else 'n'}.wav"
            src = ["-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono"] if preview else ["-i", str(tmp / f"a{k:04d}.{L}.mp3")]
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *src, "-af", "apad", "-t", f"{length:.3f}", "-ar", "24000", "-ac", "1", str(w)], check=True)
            wavs.append(w)
        lst = tmp / f"audio.{L}.{synced}.txt"
        lst.write_text("".join(f"file '{w.name}'\n" for w in wavs), encoding="utf-8")
        out = tmp / f"track.{L}.{'s' if synced else 'n'}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out)], check=True, cwd=tmp)
        return out

    en_s, zh_s = track("en", True), track("zh", True)
    # frames with exact durations
    fl = tmp / "frames.txt"
    with open(fl, "w", encoding="utf-8") as fh:
        for k, s in enumerate(slots): fh.write(f"file 'f{k:04d}.png'\nduration {s:.3f}\n")
        fh.write(f"file 'f{len(slots) - 1:04d}.png'\n")
    mp4 = OUT / f"{lid}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(fl), "-i", str(en_s), "-i", str(zh_s),
                    "-map", "0:v", "-map", "1:a", "-map", "2:a",
                    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", "20",
                    "-c:a", "aac", "-b:a", "128k",
                    "-metadata:s:a:0", "language=eng", "-metadata:s:a:0", "title=English",
                    "-metadata:s:a:1", "language=chi", "-metadata:s:a:1", "title=中文",
                    "-disposition:a:0", "default", "-disposition:a:1", "0",
                    "-shortest", "-movflags", "+faststart", str(mp4)], check=True, cwd=tmp)
    # Chinese track as a separate file for YouTube Studio → Languages → Add audio
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(zh_s), "-ac", "1", "-b:a", "128k", str(OUT / f"{lid}.zh-audio-track.mp3")], check=True)
    # subtitles: each line's pages share its speech time in proportion to length
    for L in ("en", "zh"):
        cues, t = [], 0.0
        for k, (_, _, ln) in enumerate(items):
            ps = srt_pages(ln[L], L); tot = sum(len(p) for p in ps) or 1; s = t
            for p in ps:
                e = s + speech[L][k] * len(p) / tot
                cues.append((s, min(e + 0.15, t + slots[k]), p.replace("\n", " "))); s = e
            t += slots[k]
        (OUT / f"{lid}.{L}.srt").write_text("".join(f"{i}\n{srt_ts(a)} --> {srt_ts(b)}\n{x}\n\n" for i, (a, b, x) in enumerate(cues, 1)), encoding="utf-8")
    # app deep-dive audio keeps natural pacing per language (no padding for the other voice)
    cj = ROOT / "content" / "video-chapters.json"
    allc = json.loads(cj.read_text(encoding="utf-8")) if cj.exists() else {}
    for L in ("en", "zh"):
        nat = track(L, False)
        if save_audio and not preview:
            deep = ROOT / "public" / "audio" / "deep"; deep.mkdir(parents=True, exist_ok=True)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(nat), "-ac", "1", "-b:a", "48k",
                            "-metadata", f"title=Lesson {lid} deep dive ({L})", "-metadata", "artist=DB GenAI Quest",
                            str(deep / f"{lid}.{L}.mp3")], check=True)
        ch, t = [], 0.0
        for k, (si, li, ln) in enumerate(items):
            if li == 0: ch.append([round(t, 1), lesson["scenes"][si]["title"][L]])
            last = li == len(lesson["scenes"][si]["lines"]) - 1
            t += speech[L][k] + GAP + (SCENE_GAP if last else 0)
        if save_audio:  # see build(): only replace the deep-dive chapters together with the deep-dive MP3s
            allc.setdefault(lid, {})[L] = {"seconds": round(t, 1), "chapters": ch}
    allc.setdefault(lid, {})["video"] = {"seconds": round(total, 1), "chapters": [[round(c[0], 1), c[1]["en"] + " · " + c[1]["zh"]] for c in chapters]}
    if not preview:
        cj.write_text(json.dumps(allc, ensure_ascii=False, indent=1), encoding="utf-8")
    title = f"{lesson['title']['en']} | {lesson['title']['zh']}" if TRACK else f"Databricks GenAI Engineer · Lesson {lid}: {lesson['title']['en']} | 第 {lid} 课：{lesson['title']['zh']}"
    desc = [title[:100], "", "English + 中文 audio: ⚙ Settings → Audio track. Subtitles: CC (English / 中文).", "",
            "Chapters / 章节:"] + [f"{ts(c[0])} {c[1]['en']} · {c[1]['zh']}" for c in chapters]
    (OUT / f"{lid}.youtube.txt").write_text("\n".join(desc) + "\n", encoding="utf-8")
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"  → {mp4.name}  {total / 60:.1f} min  {mp4.stat().st_size / 1e6:.1f} MB (+ zh-audio-track.mp3, en/zh .srt)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="comma-separated lesson ids, e.g. 4.4")
    ap.add_argument("--lang", default="en,zh")
    ap.add_argument("--preview", action="store_true", help="skip TTS; silent audio with estimated timing")
    ap.add_argument("--deep-audio", action="store_true",
                    help="also overwrite public/audio/deep/<id>.<lang>.mp3 and the en/zh deep-dive chapters with this narration "
                         "(off by default: those now hold the audio-first audiobooks from scripts/build_audiobook.py)")
    ap.add_argument("--separate", action="store_true", help="old mode: one video per language with burned-in subtitles")
    ap.add_argument("--track", default="", help="'db101' renders the Databricks 101 videos in content/db101/video")
    a = ap.parse_args()
    global TRACK; TRACK = a.track
    files = sorted((ROOT / "content" / a.track / "video").glob("*.json"))
    want = set(x for x in a.only.split(",") if x)
    for f in files:
        lesson = json.loads(f.read_text(encoding="utf-8"))
        if want and lesson["id"] not in want: continue
        if not a.separate:
            build_dual(lesson, a.preview, a.deep_audio); continue
        for L in a.lang.split(","):
            build(lesson, L, a.preview, a.deep_audio)


if __name__ == "__main__":
    main()
