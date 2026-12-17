#!/usr/bin/env python3
"""HeartWave ad — parallel frame render + single-pass x264 encode + audio mux."""

from __future__ import annotations

import argparse
import multiprocessing as mp
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build"
RAW = BUILD / "frames_raw"
W, H, FPS = 1080, 1920, 30
TOTAL = 18.5
TOTAL_FRAMES = int(round(TOTAL * FPS))
CHUNK = 35


def _worker(job):
    idx, f0, f1 = job
    import ad_scene as sc

    RAW.mkdir(parents=True, exist_ok=True)
    out = RAW / f"chunk_{idx:03d}.raw"
    t0 = time.time()
    with open(out, "wb") as fh:
        for f in range(f0, f1):
            im = sc.render_frame(f / FPS)
            assert im.size == (W, H), im.size
            fh.write(im.tobytes())
    return idx, f1 - f0, time.time() - t0


def _ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=12)
    ap.add_argument("--crf", type=int, default=17)
    ap.add_argument("--preset", default="slow")
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--end", type=int, default=TOTAL_FRAMES)
    ap.add_argument("--out", default=str(HERE / "heartwave-ad-1080x1920.mp4"))
    ap.add_argument("--skip-mux", action="store_true")
    args = ap.parse_args()

    f_start, f_end = args.start, args.end
    jobs = []
    idx = 0
    f = f_start
    while f < f_end:
        f1 = min(f_end, f + CHUNK)
        jobs.append((idx, f, f1))
        idx += 1
        f = f1

    RAW.mkdir(parents=True, exist_ok=True)
    for p in RAW.glob("*.raw"):
        p.unlink()

    print(f"rendering {f_end - f_start} frames in {len(jobs)} chunks with {args.workers} workers", flush=True)
    t_start = time.time()
    order = {}
    with mp.Pool(processes=args.workers) as pool:
        for done, (ci, n, dt) in enumerate(pool.imap_unordered(_worker, jobs), 1):
            order[ci] = jobs[ci]
            print(f"  chunk {ci:02d} done ({n} frames in {dt:.1f}s) [{done}/{len(jobs)}] elapsed {time.time() - t_start:.0f}s", flush=True)

    video_only = BUILD / "video_silent.mp4"
    print("encoding ->", video_only, flush=True)
    cmd = [
        _ffmpeg(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", args.preset, "-crf", str(args.crf),
        "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-g", "60", "-movflags", "+faststart", str(video_only),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    written = 0
    try:
        for ci in range(len(jobs)):
            chunk = RAW / f"chunk_{ci:03d}.raw"
            with open(chunk, "rb") as fh:
                while True:
                    buf = fh.read(1024 * 1024 * 16)
                    if not buf:
                        break
                    proc.stdin.write(buf)
                    written += len(buf)
    finally:
        proc.stdin.close()
        rc = proc.wait()
    print("ffmpeg rc", rc, "raw bytes", written, "expected", (f_end - f_start) * W * H * 3, flush=True)
    if rc != 0:
        raise SystemExit(rc)

    raw_dir = RAW
    if f_start == 0 and f_end == TOTAL_FRAMES:
        shutil.rmtree(raw_dir, ignore_errors=True)

    if args.skip_mux:
        return
    mix = BUILD / "ad_mix.wav"
    out = Path(args.out)
    cmd = [
        _ffmpeg(), "-y", "-loglevel", "error",
        "-i", str(video_only), "-i", str(mix),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy",
        "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-t", f"{TOTAL}", "-movflags", "+faststart", "-metadata", "title=HeartWave — Love at first bump (2D arcade ad)",
        str(out),
    ]
    subprocess.run(cmd, check=True)
    print("wrote", out, "bytes", out.stat().st_size, "in", round(time.time() - t_start, 1), "s total")


if __name__ == "__main__":
    main()
