"""Render every lesson's two-host audio script to MP3 with Microsoft neural voices (edge-tts).

Chinese: both hosts use zh-CN-XiaoxiaoNeural (natural female Mandarin; the host is pitched slightly higher).
English: host en-US-AvaNeural, architect en-US-AndrewNeural.

Outputs
  public/audio/<task>.<en|zh>.mp3   one file per lesson and language (served by the app)
  content/audio-cues.json           start/end seconds of every line, for transcript sync and resume
  <export dir>/                     the same MP3s with readable names, if --export is given

Usage: python scripts/build_audio.py [--export "C:/path/to/folder"] [--only 1.1,2.3] [--force] [--track db101]
Requires: pip install edge-tts; ffmpeg and ffprobe on PATH.
"""
import argparse
import asyncio
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
VOICES = {
    "zh": {"A": ("zh-CN-XiaoxiaoNeural", "+6Hz"), "B": ("zh-CN-XiaoxiaoNeural", "+0Hz")},
    "en": {"A": ("en-US-AvaNeural", "+0Hz"), "B": ("en-US-AndrewNeural", "+0Hz")},
}
GAP = 0.45  # seconds of silence between lines
SEM = asyncio.Semaphore(6)


async def tts(text: str, voice: str, pitch: str, out: Path) -> None:
    async with SEM:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, voice, pitch=pitch).save(str(out))
                if out.stat().st_size > 0:
                    return
            except Exception as err:  # network hiccups: retry with backoff
                if attempt == 3:
                    raise RuntimeError(f"TTS failed for {out.name}: {err}") from err
            await asyncio.sleep(2 ** attempt)


def duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def to_wav(src: Path, dst: Path) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-ar", "24000", "-ac", "1", str(dst)], check=True)


async def render(lesson: dict, lang: str, tmp: Path, out: Path, track: str = "") -> list:
    lines = lesson["podcast"]
    parts = [tmp / f"{lang}-{i:03d}.mp3" for i in range(len(lines))]
    await asyncio.gather(*[tts(l[lang], *VOICES[lang][l["speaker"]], parts[i]) for i, l in enumerate(lines)])
    silence = tmp / "gap.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"anullsrc=r=24000:cl=mono", "-t", str(GAP), str(silence)], check=True)
    cues, t, listing = [], 0.0, []
    for i, p in enumerate(parts):
        wav = p.with_suffix(".wav"); to_wav(p, wav)
        d = duration(wav)
        cues.append([round(t, 2), round(t + d, 2)])
        t += d + GAP
        listing += [f"file '{wav.as_posix()}'", f"file '{silence.as_posix()}'"]
    lst = tmp / f"{lang}.txt"; lst.write_text("\n".join(listing), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-ac", "1", "-ar", "24000", "-b:a", "40k", "-metadata", f"title={lesson['id']} {lesson['title'][lang]}",
                    "-metadata", "artist=DB GenAI Quest", "-metadata", "album=" + ("Databricks 101 Audio Lessons" if track else "Databricks GenAI Engineer Audio Lessons"), str(out)], check=True)
    return cues


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", help="folder to copy MP3s into with readable names")
    ap.add_argument("--only", help="comma-separated task ids")
    ap.add_argument("--force", action="store_true", help="re-render files that already exist")
    ap.add_argument("--track", default="", help="'db101' renders the Databricks 101 lessons in content/db101/lessons")
    a = ap.parse_args()
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found on PATH")
    outdir = ROOT / "public" / "audio"; outdir.mkdir(parents=True, exist_ok=True)
    cue_file = ROOT / "content" / "audio-cues.json"
    cues = json.loads(cue_file.read_text(encoding="utf-8")) if cue_file.exists() else {}
    only = set(a.only.split(",")) if a.only else None
    lessons = sorted((json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "content" / a.track / "lessons").glob("*.json")), key=lambda l: [int(x) if x.isdigit() else x for x in l["id"].split(".")])
    for lesson in lessons:
        if only and lesson["id"] not in only:
            continue
        for lang in ("zh", "en"):
            out = outdir / f"{lesson['id']}.{lang}.mp3"
            key = f"{lesson['id']}.{lang}"
            if out.exists() and key in cues and len(cues[key]) == len(lesson["podcast"]) and not a.force:
                continue
            with tempfile.TemporaryDirectory() as tmp:
                cues[key] = await render(lesson, lang, Path(tmp), out, a.track)
            cue_file.write_text(json.dumps(cues, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"{key}: {len(lesson['podcast'])} lines, {cues[key][-1][1] / 60:.1f} min", flush=True)
    if a.export:
        dest = Path(a.export); dest.mkdir(parents=True, exist_ok=True)
        for lesson in lessons:
            safe = "".join(c for c in lesson["title"]["en"] if c not in '\\/:*?"<>|').strip()
            for lang, tag in (("zh", "中文 普通话"), ("en", "English")):
                src = outdir / f"{lesson['id']}.{lang}.mp3"
                if src.exists():
                    shutil.copy2(src, dest / f"Task {lesson['id']} - {safe} ({tag}).mp3")
        print(f"exported to {dest}")


if __name__ == "__main__":
    asyncio.run(main())
