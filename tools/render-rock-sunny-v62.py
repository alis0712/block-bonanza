#!/usr/bin/env python3
"""Replace Sunny's rock-s14. Valentin Sosnitskiy's guitar, bass and drum jam.

The opening pad is left out. The loudest guitar passage is placed at 0:12.
No organ. Stage 3 and the other rock files are not rewritten.
"""
import os
import subprocess

import numpy as np
import soundfile as sf

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'music')
SRC = '/tmp/v62-src/570516.mp3'
TMP = '/tmp/v62-build'
# driving band, after the held opening chord
START = 16.0
END = 176.0
# source time of the loud guitar, and where it should sit in the loop
HOOK = 108.0
CHORUS_AT = 12.0


def load_span(path, a, b):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', path,
        '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-',
    ])
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def crossfade_loop(y, fade_s=0.06):
    fade = int(fade_s * SR)
    w = np.linspace(0, 1, fade, dtype=np.float32)[:, None]
    y = y.copy()
    y[:fade] = y[-fade:] * (1.0 - w) + y[:fade] * w
    return y[:-fade]


def rotate(y, seconds):
    n = int(round(seconds * SR)) % len(y)
    return np.concatenate([y[n:], y[:n]], axis=0) if n else y


def write(path, y):
    sf.write(path, np.clip(y, -1, 1), SR, subtype='PCM_16')


def lufs(path):
    out = subprocess.check_output(
        ['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'],
        stderr=subprocess.STDOUT, text=True)
    summary = out.split('Integrated loudness:')[-1]
    for line in summary.splitlines():
        if 'I:' in line and 'LUFS' in line:
            return float(line.split('I:')[1].split('LUFS')[0].strip())
    raise SystemExit('no lufs')


def guitar_peak_second(y):
    mono = y.mean(axis=1)
    hop = SR
    scores = []
    for a in range(0, len(mono) - hop, hop):
        seg = mono[a:a + hop] * np.hanning(hop)
        S = np.abs(np.fft.rfft(seg))
        f = np.fft.rfftfreq(hop, 1.0 / SR)
        scores.append(float(np.sqrt(np.mean(S[(f >= 1000) & (f < 4000)] ** 2))))
    sm = np.convolve(scores, np.ones(6) / 6.0, mode='valid')
    return int(np.argmax(sm))


def main():
    os.makedirs(TMP, exist_ok=True)
    y = load_span(SRC, START, END)
    # blend the cut so the section loops, then spin the hook to 0:12
    y = crossfade_loop(y, 0.06)
    shift = (HOOK - START) - CHORUS_AT
    y = rotate(y, shift)
    raw = os.path.join(TMP, 'sunny.wav')
    write(raw, y)
    eqed = os.path.join(TMP, 'sunny-eq.wav')
    af = 'highpass=f=40,equalizer=f=90:t=q:w=0.8:g=2,equalizer=f=1800:t=q:w=1.1:g=5,equalizer=f=3200:t=q:w=1.2:g=3,lowpass=f=11000'
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', af, eqed])
    z, _ = sf.read(eqed, always_2d=True)
    z = z.astype(np.float32)
    a = np.abs(z)
    knee = 0.3
    over = np.maximum(0, a - knee)
    z = (np.sign(z) * (np.minimum(a, knee) + over * 0.22)).astype(np.float32)
    tamed = os.path.join(TMP, 'sunny-tame.wav')
    write(tamed, z)
    loud = lufs(tamed)
    z *= np.float32(10 ** ((-12.5 - loud) / 20.0))
    peak = float(np.max(np.abs(z)))
    if peak > 0.89:
        z *= np.float32(0.89 / peak)
    final = os.path.join(TMP, 'sunny-final.wav')
    write(final, z)
    print('len %.2fs  %.1f LUFS  peak %.2f  chorus %ds' % (
        len(z) / SR, lufs(final), float(np.max(np.abs(z))), guitar_peak_second(z)))
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, 'rock-s14.ogg')])
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libmp3lame', '-b:a', '160k', os.path.join(OUT, 'rock-s14.mp3')])


if __name__ == '__main__':
    main()
