"""Validate content/video/<id>.json scripts and optionally render one still per scene for a visual check.

Usage:
  python scripts/check_video.py                       # validate every script
  python scripts/check_video.py --only 1.1,1.2        # validate some
  python scripts/check_video.py --only 1.1 --frames <dir>   # also write <dir>/<id>-<scene>.<lang>.png (busiest step)
Exit code 1 if any error.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
TRACK = ""

KINDS = {"title", "bullets", "callout", "table", "code", "map", "quiz", "flow"}
REQUIRED_VISUAL = {
    "title": ["subtitle"], "bullets": ["items"], "callout": ["items"], "table": ["columns", "rows"],
    "code": ["lang", "code"], "map": ["diagram", "steps"], "quiz": ["q", "options", "answer"], "flow": ["stages"],
}


def cjk(s):
    return any("㐀" <= c <= "鿿" for c in s)


def bil(v, where, errs, need_cjk=True):
    if not isinstance(v, dict) or not v.get("en") or not v.get("zh"):
        errs.append(f"{where}: needs non-empty en and zh"); return
    # Databricks 101 keeps product/UI names in English (the Chinese UI does too), so an identical short label is fine there
    if need_cjk and not cjk(v["zh"]) and not (TRACK and re.sub(r"\W", "", v["zh"]).lower() == re.sub(r"\W", "", v["en"]).lower()):
        errs.append(f"{where}: zh has no Chinese characters")


def step_count(sc):
    v = sc["visual"]; k = sc["kind"]
    if k == "title": return len(v.get("chips", []))
    if k in ("bullets", "callout"): return len(v["items"])
    if k == "table": return len(v["rows"])
    if k == "code": return len(v.get("focus", []))
    if k == "map": return len(v["steps"])
    if k == "quiz": return 2
    if k == "flow": return len(v["stages"])
    return 0


def check(lesson):
    errs, warns = [], []
    lid = lesson.get("id")
    lf = ROOT / "content" / TRACK / "lessons" / f"{lid}.json"
    if not lf.exists(): errs.append(f"{lid}: no matching lesson file")
    bil(lesson.get("title"), f"{lid} title", errs)
    scenes = lesson.get("scenes", [])
    if not 12 <= len(scenes) <= 30: warns.append(f"{lid}: {len(scenes)} scenes (aim 14-24)")
    ids = set(); n_lines = 0; words = 0
    for i, sc in enumerate(scenes):
        w = f"{lid} scene {i} ({sc.get('id')})"
        if sc.get("id") in ids: errs.append(f"{w}: duplicate id")
        ids.add(sc.get("id"))
        k = sc.get("kind")
        if k not in KINDS: errs.append(f"{w}: unknown kind {k}"); continue
        bil(sc.get("title"), f"{w} title", errs)
        v = sc.get("visual", {})
        for key in REQUIRED_VISUAL[k]:
            if key not in v: errs.append(f"{w}: visual.{key} missing")
        if any(key not in v for key in REQUIRED_VISUAL[k]): continue
        if k in ("bullets", "callout"):
            for j, it in enumerate(v["items"]): bil(it, f"{w} item {j}", errs)
            if len(v["items"]) > 7: warns.append(f"{w}: {len(v['items'])} items may overflow")
        if k == "table":
            nc = len(v["columns"])
            for j, c in enumerate(v["columns"]):
                if j > 0: bil(c, f"{w} column {j}", errs, False)   # the label column may have an empty header
            for j, r in enumerate(v["rows"]):
                if len(r) != nc: errs.append(f"{w} row {j}: {len(r)} cells, {nc} columns")
                for c in r: bil(c, f"{w} row {j} cell", errs, False)
            if len(v["rows"]) > 6: warns.append(f"{w}: {len(v['rows'])} rows may overflow")
        if k == "code":
            nl = len(v["code"].split("\n"))
            if nl > 22: warns.append(f"{w}: {nl} code lines (max ~22)")
            for f in v.get("focus", []):
                if len(f) != 2 or not 1 <= f[0] <= f[1] <= nl: errs.append(f"{w}: bad focus {f} for {nl} lines")
        if k == "map":
            dg = v["diagram"]; nids = {n["id"] for n in dg.get("nodes", [])}
            for n in dg.get("nodes", []):
                bil(n.get("label"), f"{w} node {n.get('id')}", errs, False)
                if not (0 <= n.get("x", -1) <= 1000 and 0 <= n.get("y", -1) <= 600): errs.append(f"{w} node {n['id']}: x 0-1000, y 0-600")
            for e in dg.get("edges", []):
                if e["from"] not in nids or e["to"] not in nids: errs.append(f"{w}: edge {e} references unknown node")
            for s in v["steps"]:
                for nid in s:
                    if nid not in nids: errs.append(f"{w}: step references unknown node {nid}")
        if k == "flow":
            if not 3 <= len(v["stages"]) <= 8: errs.append(f"{w}: flow needs 3-8 stages")
            for j, st in enumerate(v["stages"]):
                bil(st.get("label"), f"{w} stage {j} label", errs, False)
                if st.get("detail"): bil(st["detail"], f"{w} stage {j} detail", errs, False)
                if len(st.get("label", {}).get("en", "")) > 34: warns.append(f"{w} stage {j}: label over 34 chars")
        if k == "quiz":
            if len(v["options"]) != 4 or not 0 <= v["answer"] <= 3: errs.append(f"{w}: quiz needs 4 options and answer 0-3")
            bil(v["q"], f"{w} q", errs)
            for o in v["options"]: bil(o, f"{w} option", errs)
        sc_steps = step_count(sc)
        lines = sc.get("lines", [])
        if not lines: errs.append(f"{w}: no lines")
        for j, ln in enumerate(lines):
            bil(ln, f"{w} line {j}", errs)
            st = ln.get("step")
            if st is not None and not (0 <= st < max(sc_steps, 1)):
                errs.append(f"{w} line {j}: step {st} out of range (0-{sc_steps - 1})")
            n_lines += 1; words += len(ln.get("en", "").split())
    minutes = words / 150
    if not 10 <= minutes <= 30: warns.append(f"{lid}: about {minutes:.0f} min of English narration (aim 14-24)")
    return errs, warns, n_lines, minutes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--frames", default="")
    ap.add_argument("--track", default="")
    a = ap.parse_args()
    global TRACK; TRACK = a.track
    want = {x for x in a.only.split(",") if x}
    bad = 0
    for f in sorted((ROOT / "content" / a.track / "video").glob("*.json")):
        try:
            lesson = json.loads(f.read_text(encoding="utf-8"))
        except json.JSONDecodeError as err:
            print(f"ERROR {f.name}: invalid JSON: {err}"); bad += 1; continue
        if want and lesson.get("id") not in want: continue
        errs, warns, n, mins = check(lesson)
        for e in errs: print("ERROR", e)
        for w in warns: print("WARN ", w)
        print(f"{lesson.get('id')}: {len(lesson.get('scenes', []))} scenes, {n} lines, ~{mins:.0f} min EN, {len(errs)} errors")
        bad += len(errs)
        if a.frames and not errs:
            import build_video as b
            out = Path(a.frames); out.mkdir(parents=True, exist_ok=True)
            for si, sc in enumerate(lesson["scenes"]):
                ln = max(sc["lines"], key=lambda x: x.get("step") or 0)
                for L in ("en", "zh"):
                    b.frame(lesson, si, ln, L, out / f"{lesson['id']}-{si:02d}-{sc['id']}.{L}.png", ln[L][:220])
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
