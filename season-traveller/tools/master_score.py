"""Master the five original Sound renders. Only the Ogg files ship in the game."""
import argparse
from pathlib import Path
import subprocess

import numpy as np
from scipy.io import wavfile

# Source, asset, title, gain (dB), loop seconds, usable tail overlapping the opening.
SCORE = [
    ("spring", "petals", "花落听风", 3.0, 106, 1.72),
    ("lake", "ripples", "湖心微澜", 5.6, 98, 1.0),
    ("summer", "summer", "白帆摇夏", 2.5, 86, 1.8),
    ("autumn", "autumn", "麦田慢车", 3.3, 90, 2.0),
    ("winter", "winter", "雪灯未眠", 5.8, 96, 0),
]


def fade(n):
    return np.sin(np.linspace(0, np.pi / 2, n))[:, None] ** 2


def master(source, exports, name, asset, title, gain, period, overlap):
    rate, pcm = wavfile.read(source / f"{name}.wav")
    if rate != 48000 or pcm.dtype != np.int16 or pcm.shape[1:] != (2,):
        raise ValueError(f"{name} requires a stereo 48 kHz 16-bit WAV")
    size, tail = rate * period, round(rate * overlap)
    if len(pcm) < size + tail:
        raise ValueError(f"{name} is shorter than the intended loop")
    music = pcm[:size].astype(float)
    attack = round(rate * .018)
    music[:attack] *= fade(attack)
    if tail:
        # Let the last chord decay over the downbeat without dulling the attack.
        music[:tail] += pcm[size:size + tail] * fade(tail)[::-1]
        # Place the file boundary just before that downbeat, at a quiet crossing.
        margin = round(rate * .18)
        boundary = np.argmin(np.abs(music[-margin:-attack]).max(axis=1))
        music = np.roll(music, margin - boundary, axis=0)
    for edge, seconds in ((music, .004), (music[::-1], .004 if tail else .4)):
        n = round(rate * seconds)
        edge[:n] *= fade(n)
    music *= 10 ** (gain / 20)
    if np.abs(music).max() >= 32767:
        raise ValueError(f"{name} clips")
    wav = exports / f"{name}.wav"
    wavfile.write(wav, rate, np.rint(music).astype(np.int16))
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", wav, "-map_metadata", "-1",
           "-metadata", f"title={title}", "-metadata", "album=四季旅人"]
    subprocess.run(cmd + ["-c:a", "libopus", "-b:a", "112k", "-vbr", "on",
                          f"assets/audio/{asset}.ogg"], check=True)
    subprocess.run(cmd + ["-c:a", "libmp3lame", "-q:a", "2", exports / f"{name}.mp3"], check=True)
    print(name, period, "s", title)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("exports", type=Path)
    args = parser.parse_args()
    if args.source.resolve() == args.exports.resolve():
        parser.error("Keep the renders and exports in separate directories")
    args.exports.mkdir(parents=True, exist_ok=True)
    for track in SCORE:
        master(args.source, args.exports, *track)
