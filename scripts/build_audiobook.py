"""Render an audio-first deep-dive script (content/audiobook/<id>.json) to MP3 with edge-tts.

Usage (repo root, Windows):  python scripts/build_audiobook.py <id> [--out DIR]
Writes DIR/<id>.en.mp3, DIR/<id>.zh.mp3 and DIR/<id>.chapters.json (start seconds per chapter, video-chapters.json shape).
"""
import argparse, asyncio, json, subprocess, tempfile, shutil
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parents[1]
VOICE = {"en": "en-US-AndrewNeural", "zh": "zh-CN-XiaoxiaoNeural"}
RATE = "-4%"
GAP, CHAPTER_GAP, TITLE_GAP = 0.7, 1.6, 1.0
ZH_NUM = "零一二三四五六七八九十"

def zh_num(n):
    if n <= 10: return ZH_NUM[n]
    tens, ones = divmod(n, 10)
    return ("" if tens == 1 else ZH_NUM[tens]) + "十" + (ZH_NUM[ones] if ones else "")

async def tts(text, voice, path, sem):
    async with sem:
        for i in range(6):
            try:
                await edge_tts.Communicate(text, voice, rate=RATE).save(str(path))
                if path.stat().st_size > 0: return
            except Exception as e:
                print("  retry", i + 1, type(e).__name__)
            await asyncio.sleep(2 * (i + 1))
        raise RuntimeError("TTS failed: " + text[:60])

def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout)

async def render(doc, lang, out):
    tmp = Path(tempfile.mkdtemp())
    segs = []  # (text or None, gap_after, chapter_title or None)
    for n, ch in enumerate(doc["chapters"]):
        title = ch["title"][lang]
        if n > 0:
            spoken = f"Chapter {n}. {title}." if lang == "en" else f"第{zh_num(n)}章：{title}。"
            segs.append((spoken, TITLE_GAP, title))
        items = ch["items"]
        for i, it in enumerate(items):
            first = (n == 0 and i == 0)
            if "pause" in it:
                segs.append((None, float(it["pause"]), None))
            else:
                gap = CHAPTER_GAP if i == len(items) - 1 else (1.2 if first else GAP)
                segs.append((it[lang], gap, title if first else None))
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*[tts(t, VOICE[lang], tmp / f"{k:04d}.mp3", sem) for k, (t, _, _) in enumerate(segs) if t])
    lst, t, chapters = [], 0.0, []
    for k, (text, gap, title) in enumerate(segs):
        if title is not None: chapters.append([round(t, 1), title])
        if text:
            w = tmp / f"{k:04d}.wav"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / f"{k:04d}.mp3"), "-af", f"apad=pad_dur={gap}", "-ar", "24000", "-ac", "1", str(w)], check=True)
        else:
            w = tmp / f"{k:04d}.wav"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(gap), str(w)], check=True)
        t += dur(w); lst.append(w)
    (tmp / "list.txt").write_text("\n".join(f"file '{p.as_posix()}'" for p in lst), encoding="utf-8")
    mp3 = out / f"{doc['id']}.{lang}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(tmp / "list.txt"), "-ac", "1", "-b:a", "48k",
                    "-metadata", f"title=Lesson {doc['id']} deep dive ({lang})", "-metadata", "artist=DB GenAI Quest", str(mp3)], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"  {mp3.name}: {t/60:.1f} min, {mp3.stat().st_size/1e6:.1f} MB")
    return {"seconds": round(t, 1), "chapters": chapters}

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("id"); ap.add_argument("--out", default=str(ROOT / "audiobook-out"))
    ap.add_argument("--src", default=str(ROOT / "content" / "audiobook"))
    a = ap.parse_args()
    doc = json.loads((Path(a.src) / f"{a.id}.json").read_text(encoding="utf-8"))
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    chap = {}
    for lang in ("en", "zh"):
        chap[lang] = await render(doc, lang, out)
    (out / f"{a.id}.chapters.json").write_text(json.dumps(chap, ensure_ascii=False, indent=1), encoding="utf-8")

asyncio.run(main())
