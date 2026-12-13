#!/usr/bin/env python3
"""Sunny's boss track only. BaDoink Purple Rock Loop, a 150 BPM 60s-style
band performance. Stage 3 keeps rock-s03. Nothing else is rewritten.

The brightest guitar passage is rotated to 0:16, a chorus time none of the
other stages use. The file already plays as one loop, so the join stays put.
"""
import os
import subprocess

import numpy as np
import soundfile as sf

SR = 44100
BPM = 150.0
BAR = 60.0 / BPM * 4
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'music')
SRC = '/tmp/v61-src/561058.mp3'
TMP = '/tmp/v61-build'
CHORUS_AT = 16.0


def load(path):
    raw = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', path, '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'])
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def guitar_second(y):
    mono = y.mean(axis=1)
    hop = SR
    best, bi = -1.0, 0
    scores = []
    for i, a in enumerate(range(0, len(mono) - hop, hop)):
        seg = mono[a:a + hop] * np.hanning(hop)
        S = np.abs(np.fft.rfft(seg))
        f = np.fft.rfftfreq(hop, 1.0 / SR)
        g = float(np.sqrt(np.mean(S[(f >= 1000) & (f < 4000)] ** 2)))
        scores.append(g)
        if g > best:
            best, bi = g, i
    sm = np.convolve(scores, np.ones(8) / 8.0, mode='valid')
    return int(np.argmax(sm))


def downbeat(y):
    mono = y.mean(axis=1)
    spec = np.fft.rfft(mono)
    f = np.fft.rfftfreq(len(mono), 1.0 / SR)
    spec[(f < 40) | (f > 140)] = 0
    k = np.abs(np.fft.irfft(spec, len(mono)))
    beat = 60.0 / BPM
    best, ph = -1.0, 0.0
    for p in np.linspace(0, beat, 48, endpoint=False):
        sc, n, t = 0.0, 0, float(p)
        while t < min(len(mono) / SR, 12):
            a = int(t * SR)
            b = min(len(k), a + int(0.04 * SR))
            if b > a:
                sc += float(k[a:b].max())
            t += beat
            n += 1
        if n and sc / n > best:
            best, ph = sc / n, float(p)
    return ph


def rotate(y, seconds):
    n = int(round(seconds * SR)) % len(y)
    return np.concatenate([y[n:], y[:n]], axis=0) if n else y


def crossfade_loop(y, fade_s=0.04):
    fade = int(fade_s * SR)
    w = np.linspace(0, 1, fade, dtype=np.float32)[:, None]
    y = y.copy()
    y[:fade] = y[-fade:] * (1.0 - w) + y[:fade] * w
    return y[:-fade]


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


def band_level(path, lo, hi):
    y, sr = sf.read(path, always_2d=True)
    x = y.mean(axis=1)
    spec = np.abs(np.fft.rfft(x))
    f = np.fft.rfftfreq(len(x), 1.0 / sr)
    m = (f >= lo) & (f < hi)
    return float(np.sqrt(np.mean(spec[m] ** 2)))


def main():
    os.makedirs(TMP, exist_ok=True)
    y = load(SRC)
    hook = guitar_second(y)
    # land the bright passage at 0:16, on a bar
    raw_shift = (hook - CHORUS_AT) % (len(y) / SR)
    phase = downbeat(y)
    # shift amount snapped so a downbeat stays on a bar line
    bars = round((raw_shift - phase) / BAR)
    shift = phase + bars * BAR
    print('hook at %ds  shift %.2fs' % (hook, shift))
    y = rotate(y, shift)
    y = crossfade_loop(y, 0.03)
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
    # where the guitar is brightest after the rotate
    mono = z.mean(axis=1)
    hop = SR
    scores = []
    for a0 in range(0, len(mono) - hop, hop):
        seg = mono[a0:a0 + hop] * np.hanning(hop)
        S = np.abs(np.fft.rfft(seg))
        f = np.fft.rfftfreq(hop, 1.0 / SR)
        scores.append(float(np.sqrt(np.mean(S[(f >= 1000) & (f < 4000)] ** 2))))
    sm = np.convolve(scores, np.ones(8) / 8.0, mode='valid')
    print('len %.2fs  %.1f LUFS  peak %.2f  chorus %.0fs' % (
        len(z) / SR, lufs(final), float(np.max(np.abs(z))), float(np.argmax(sm))))
    print('sunny 1-4 kHz %.1f   2-6 kHz %.1f' % (band_level(final, 1000, 4000), band_level(final, 2000, 6000)))
    stage = os.path.join(OUT, 'rock-s03.ogg')
    print('stage3 1-4 kHz %.1f   2-6 kHz %.1f' % (band_level(stage, 1000, 4000), band_level(stage, 2000, 6000)))
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, 'rock-s14.ogg')])
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libmp3lame', '-b:a', '160k', os.path.join(OUT, 'rock-s14.mp3')])


if __name__ == '__main__':
    main()
