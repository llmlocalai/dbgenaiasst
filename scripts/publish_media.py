"""Publish lesson media to Cloudflare R2 (bucket dbgenaiquest-media) for the app's own video player.

Per lesson id, from video-out/ (render output) and public/audio/deep/:
  video/<id>.en.mp4   <- video-out/<id>.mp4            (first audio track = English)
  video/<id>.zh.mp4   <- video-out/<id>.zh-audio.mp4   (made here if missing: Chinese audio as the only track)
  video/<id>.en.vtt   <- video-out/<id>.en.srt         (converted; the .vtt is also kept in video-out/)
  video/<id>.zh.vtt   <- video-out/<id>.zh.srt
  deep/<id>.<lang>.mp3 <- public/audio/deep/           (GenAI track only; the 101 deep audio is published separately)

Usage:
  python scripts/publish_media.py --dry-run                    # show what would be uploaded
  python scripts/publish_media.py --only 1.1 --skip-existing
  python scripts/publish_media.py --track db101 --skip-existing
  python scripts/publish_media.py --track all --skip-existing
Requires: ffmpeg/ffprobe on PATH, Node (npx wrangler), and a wrangler login with access to the bucket.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "video-out"
DEEP = ROOT / "public" / "audio" / "deep"
MANIFEST = OUT / ".published.json"
BUCKET = "dbgenaiquest-media"
TRACKS = {"genai": ROOT / "content" / "video", "db101": ROOT / "content" / "db101" / "video"}
TYPES = {".mp4": "video/mp4", ".vtt": "text/vtt; charset=utf-8", ".mp3": "audio/mpeg"}
CACHE = "public, max-age=86400"
TS = re.compile(r"(\d{2}:\d{2}:\d{2}),(\d{3})")


def lesson_ids(track):
    return sorted(p.stem for p in TRACKS[track].glob("*.json"))


def srt_to_vtt(srt, vtt):
    text = srt.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    body = "\n".join(TS.sub(r"\1.\2", line) if "-->" in line else line for line in text.split("\n"))
    vtt.write_text("WEBVTT\n\n" + body.lstrip("\n"), encoding="utf-8")


def audio_streams(mp4):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                        "-of", "csv=p=0", str(mp4)], capture_output=True, text=True, check=True)
    return len([x for x in r.stdout.split() if x.strip()])


def make_zh_video(lid, dry):
    """Chinese-audio MP4: copy the second audio track when the bilingual MP4 has one, else mux the zh MP3."""
    src, dst, mp3 = OUT / f"{lid}.mp4", OUT / f"{lid}.zh-audio.mp4", OUT / f"{lid}.zh-audio-track.mp3"
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return dst
    if dry:
        print(f"  would make {dst.name}")
        return dst
    if audio_streams(src) >= 2:
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-map", "0:v:0", "-map", "0:a:1", "-c", "copy"]
    elif mp3.exists():
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-i", str(mp3), "-map", "0:v:0", "-map", "1:a:0",
               "-c:v", "copy", "-c:a", "aac", "-b:a", "64k", "-shortest"]
    else:
        print(f"  ! {lid}: no Chinese audio (neither a 2nd track nor {mp3.name})")
        return None
    subprocess.run(cmd + ["-metadata:s:a:0", "language=chi", "-movflags", "+faststart", str(dst)], check=True)
    return dst


def plan(track, lid, deep, dry):
    """(key, local file) pairs for one lesson; files that don't exist are skipped with a note."""
    items = []
    if (OUT / f"{lid}.mp4").exists():
        items.append((f"video/{lid}.en.mp4", OUT / f"{lid}.mp4"))
        zh = make_zh_video(lid, dry)
        if zh:
            items.append((f"video/{lid}.zh.mp4", zh))
    else:
        print(f"  - {lid}: no video-out/{lid}.mp4, skipping video")
    for L in ("en", "zh"):
        srt, vtt = OUT / f"{lid}.{L}.srt", OUT / f"{lid}.{L}.vtt"
        if srt.exists():
            if not dry:
                srt_to_vtt(srt, vtt)
            items.append((f"video/{lid}.{L}.vtt", vtt))
    if deep and track == "genai":
        items += [(f"deep/{lid}.{L}.mp3", DEEP / f"{lid}.{L}.mp3") for L in ("en", "zh") if (DEEP / f"{lid}.{L}.mp3").exists()]
    return items


def stamp(f):
    st = f.stat()
    return {"size": st.st_size, "mtime": int(st.st_mtime)}


def upload(npx, key, f):
    cmd = [npx, "--yes", "wrangler", "r2", "object", "put", f"{BUCKET}/{key}", "--file", os.path.relpath(f, ROOT),
           "--content-type", TYPES[f.suffix], "--cache-control", CACHE, "--remote"]
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0 or "Upload complete" not in r.stdout + r.stderr:
        raise RuntimeError(f"upload failed for {key}: {(r.stdout + r.stderr).strip()[-400:]}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--track", default="genai", choices=["genai", "db101", "all"])
    ap.add_argument("--only", default="", help="comma-separated lesson ids, e.g. 1.1,4.2 or b01")
    ap.add_argument("--skip-existing", action="store_true", help="skip files whose size+mtime match the last upload")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-deep", action="store_true", help="don't upload deep-dive MP3s")
    a = ap.parse_args()

    tracks = ["genai", "db101"] if a.track == "all" else [a.track]
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx and not a.dry_run:
        sys.exit("npx not found: install Node.js")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}

    done = skipped = 0
    total = 0
    for track in tracks:
        for lid in lesson_ids(track):
            if only and lid not in only:
                continue
            print(f"{track} {lid}")
            for key, f in plan(track, lid, not a.no_deep, a.dry_run):
                if a.dry_run:
                    size = f.stat().st_size if f.exists() else 0
                    print(f"  would put {key}  ({size / 1e6:.1f} MB)")
                    total += size
                    done += 1
                    continue
                if a.skip_existing and manifest.get(key) == stamp(f):
                    skipped += 1
                    continue
                upload(npx, key, f)
                manifest[key] = stamp(f)
                MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True), encoding="utf-8")
                done += 1
                total += f.stat().st_size
                print(f"  put {key}  ({f.stat().st_size / 1e6:.1f} MB)", flush=True)
    verb = "would upload" if a.dry_run else "uploaded"
    print(f"done: {verb} {done} files, {total / 1e9:.2f} GB; skipped {skipped} unchanged")


if __name__ == "__main__":
    main()
