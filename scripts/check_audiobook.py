"""Audio-first deep-dive scripts: parse, check coverage, export JSON.

Usage: python audiobook.py <dir-with-inventory.tsv,script.en.txt,script.zh.txt> <lesson-id> [out.json]
Exit code 1 if any check fails. Writes coverage.md next to the inputs.
"""
import json, re, sys, csv
from pathlib import Path

POINT_EN = re.compile(r"\b(here(?: is|'s| are) (?:the |a |an |our )?(?:map|table|diagram|code|flow|chart|picture|slide|list)|on the (left|right)|at the (top|bottom) of|look at the|you can see|as shown|on screen|this diagram|this table|the table below|this slide|pause the video|highlighted|arrow)\b", re.I)
POINT_ZH = re.compile(r"(这张图|这张表|图中|表中|如图|左边|右边|左侧|右侧|屏幕上|暂停视频|箭头|高亮)")
SYMBOLS = re.compile(r"[/_(){}\[\]<>→=|*#`~^\\]|->|\+")

def parse(path):
    chapters, paras, order = [], {}, []
    cur = None
    for block in re.split(r"\n\s*\n", Path(path).read_text(encoding="utf-8")):
        b = block.strip()
        if not b: continue
        if b.startswith("== "):
            cid, title = [x.strip() for x in b[3:].split("|", 1)]
            cur = {"id": cid, "title": title, "items": []}; chapters.append(cur); continue
        m = re.fullmatch(r"\[pause (\d+)\]", b)
        if m: cur["items"].append({"pause": int(m.group(1))}); continue
        m = re.match(r"\[(p\d+)((?: K\d+)*)\]\s*\n(.*)", b, re.S)
        if not m: raise SystemExit(f"bad block in {path}: {b[:80]}")
        pid, kps, text = m.group(1), m.group(2).split(), " ".join(m.group(3).split())
        paras[pid] = {"kp": kps, "text": text}; order.append(pid)
        cur["items"].append({"p": pid})
    return chapters, paras, order

def main(d, lid, out=None):
    d = Path(d)
    inv = list(csv.DictReader(open(d / "inventory.tsv", encoding="utf-8"), delimiter="\t"))
    ch_en, en, order_en = parse(d / "script.en.txt")
    ch_zh, zh, order_zh = parse(d / "script.zh.txt")
    errs = []
    if order_en != order_zh: errs.append(f"paragraph ids differ between EN and ZH: {set(order_en) ^ set(order_zh)}")
    if [c["id"] for c in ch_en] != [c["id"] for c in ch_zh]: errs.append("chapter ids differ")
    for (ce, cz) in zip(ch_en, ch_zh):
        if [list(i) for i in ce["items"]] != [list(i) for i in cz["items"]] or [i.get("pause") for i in ce["items"]] != [i.get("pause") for i in cz["items"]]:
            errs.append(f"chapter {ce['id']}: EN and ZH items/pauses do not line up")
    ids = {k["id"] for k in inv}
    rows = []
    for k in inv:
        ps = [p for p in order_en if k["id"] in en[p]["kp"]]
        miss = []
        if not ps: miss.append("no paragraph tagged")
        for lang, src, terms in (("EN", en, k["en_terms"]), ("ZH", zh, k["zh_terms"])):
            text = " ".join(src[p]["text"] for p in ps).lower()
            for t in [t for t in terms.split(";") if t.strip()]:
                if not any(alt.strip().lower() in text for alt in t.split("|")):
                    miss.append(f"{lang} missing '{t}'")
        rows.append((k, ps, miss))
        if miss: errs.append(f"{k['id']}: " + "; ".join(miss))
    for p in order_en:
        for kp in en[p]["kp"]:
            if kp not in ids: errs.append(f"{p}: unknown point {kp}")
        for lang, src, rx in (("EN", en, POINT_EN), ("ZH", zh, POINT_ZH)):
            t = src[p]["text"]
            if rx.search(t): errs.append(f"{p} {lang}: points at a screen: '{rx.search(t).group(0)}'")
            if SYMBOLS.search(t): errs.append(f"{p} {lang}: symbol '{SYMBOLS.search(t).group(0)}' will be misread")
    # quizzes: a pause must follow a paragraph that reads options A-D
    for lang, chs, src in (("EN", ch_en, en), ("ZH", ch_zh, zh)):
        for c in chs:
            for i, it in enumerate(c["items"]):
                if "pause" in it:
                    prev = src[c["items"][i - 1]["p"]]["text"]
                    lab = ["Option A", "Option B", "Option C", "Option D"] if lang == "EN" else ["选项 A", "选项 B", "选项 C", "选项 D"]
                    if not all(x in prev for x in lab): errs.append(f"{c['id']} {lang}: quiz before pause does not read all four options")
    words = sum(len(en[p]["text"].split()) for p in order_en)
    zchars = sum(len(zh[p]["text"]) for p in order_zh)
    md = [f"# Coverage report: lesson {lid} audiobook", "",
          f"{len(inv)} knowledge points, {sum(1 for r in rows if not r[2])} covered in both languages. "
          f"{len(order_en)} paragraphs, {len(ch_en)} chapters, about {words} English words and {zchars} Chinese characters "
          f"(about {words/140:.0f} and {zchars/230:.0f} minutes).", "",
          "| Point | Source | Knowledge point | Paragraphs | Status |", "| --- | --- | --- | --- | --- |"]
    for k, ps, miss in rows:
        md.append(f"| {k['id']} | {k['source']} | {k['statement'].replace('|', '/')} | {', '.join(ps)} | {'OK' if not miss else 'MISSING: ' + '; '.join(miss)} |")
    md += ["", "## Check results", ""] + ([f"- {e}" for e in errs] or ["- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one."])
    (d / "coverage.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    if out:
        doc = {"id": lid, "chapters": [{"id": ce["id"], "title": {"en": ce["title"], "zh": cz["title"]},
               "items": [({"pause": it["pause"]} if "pause" in it else {"id": it["p"], "kp": en[it["p"]]["kp"], "en": en[it["p"]]["text"], "zh": zh[it["p"]]["text"]}) for it in ce["items"]]}
               for ce, cz in zip(ch_en, ch_zh)]}
        Path(out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\n".join(errs) if errs else "ALL CHECKS PASSED")
    print(f"points {len(inv)}  paragraphs {len(order_en)}  EN words {words}  ZH chars {zchars}")
    return 1 if errs else 0

if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
