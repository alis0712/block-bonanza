#!/usr/bin/env python3
"""Build the techno electropop beds from Kevin MacLeod recordings (CC BY).

Each file is a different song. The loudest passage is placed at a chorus
time that no other techno bed uses. Rock, pop, title and menu rock files
are not rewritten.
"""
import os
import subprocess

import numpy as np
import soundfile as sf

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'music')
SRC = '/tmp/v65-src'
TMP = '/tmp/v65-build'
LOOP = 100.0
EQ = 'highpass=f=40,equalizer=f=90:t=q:w=0.8:g=2,equalizer=f=1800:t=q:w=1.1:g=5,equalizer=f=3200:t=q:w=1.2:g=3,lowpass=f=11000'

# slot, source file, chorus second in the finished loop
BEDS = [
    ('techno-title', 'Newer_Wave.mp3', 5),
    ('techno-menu', 'Disco_Lounge.mp3', 9),
    ('techno-s01', 'Disco_Medusae.mp3', 7),
    ('techno-s02', 'Electrodoodle.mp3', 12),
    ('techno-s03', 'Realizer.mp3', 15),
    ('techno-s04', 'Who_Likes_to_Party.mp3', 18),
    ('techno-s05', 'Ether_Disco.mp3', 21),
    ('techno-s06', 'Laser_Groove.mp3', 24),
    ('techno-s07', 'Getting_it_Done.mp3', 27),
    ('techno-s08', 'Basic_Implosion.mp3', 30),
    ('techno-s09', 'Fantasia_Fantasia.mp3', 33),
    ('techno-s10', 'Super_Power_Cool_Dude.mp3', 36),
    ('techno-s11', 'Stringed_Disco.mp3', 39),
    ('techno-s12', 'Son_Of_A_Rocket.mp3', 42),
    ('techno-s13', 'Funky_Chunk.mp3', 45),
    ('techno-s14', 'Raving_Energy.mp3', 48),
    ('techno-s15', 'Overcast.mp3', 51),
    ('techno-s16', 'Voxel_Revolution.mp3', 54),
    ('techno-s17', 'Latin_Industries.mp3', 57),
]
CHORUS = {name: chorus for name, _src, chorus in BEDS}


def load(path):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', path, '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-',
    ])
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def bright_peak(y):
    """Start of the loudest 6 seconds, wrapping across the loop point."""
    mono = y.mean(axis=1)
    hop = SR
    scores = []
    nsec = len(mono) // hop
    for s in range(nsec):
        seg = mono[s * hop:(s + 1) * hop] * np.hanning(hop)
        spec = np.abs(np.fft.rfft(seg))
        freq = np.fft.rfftfreq(hop, 1.0 / SR)
        scores.append(float(np.sqrt(np.mean(spec[(freq >= 800) & (freq < 4000)] ** 2))))
    best, at = -1.0, 0
    for s in range(nsec):
        val = sum(scores[(s + k) % nsec] for k in range(6)) / 6.0
        if val > best:
            best, at = val, s
    return at


def loud_windows(y):
    mono = y.mean(axis=1)
    hop = SR
    scores = []
    for a in range(0, len(mono) - hop, hop):
        seg = mono[a:a + hop] * np.hanning(hop)
        spec = np.abs(np.fft.rfft(seg))
        freq = np.fft.rfftfreq(hop, 1.0 / SR)
        scores.append(float(np.sqrt(np.mean(spec[(freq >= 800) & (freq < 4000)] ** 2))))
    nsec = len(scores)
    smooth = []
    for s in range(nsec):
        smooth.append(sum(scores[(s + k) % nsec] for k in range(6)) / 6.0)
    return list(np.argsort(smooth)[::-1])


def crossfade_loop(y, fade_s=0.75):
    """y is loop+fade samples. The wrap lands on consecutive source samples."""
    fade = int(fade_s * SR)
    loop = len(y) - fade
    out = y[:loop].copy()
    w = np.linspace(0, 1, fade, dtype=np.float32)[:, None]
    out[-fade:] = y[loop - fade:loop] * (1.0 - w) + y[loop:loop + fade] * w
    return out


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
    raise SystemExit('no lufs ' + path)


def cut_for_chorus(y, chorus_at):
    need = int(LOOP * SR)
    margin = int(2.0 * SR)
    fade = int(0.75 * SR)
    peak = int(loud_windows(y)[0])
    # Keep the loud passage inside the loop. Rotation later puts it on the chorus time.
    start = peak - 20
    if start < margin:
        start = margin
    if start + need + fade + margin > len(y):
        start = len(y) - margin - need - fade
    if start < margin:
        raise SystemExit('source too short')
    span = y[start:start + need + fade]
    if len(span) < need + fade:
        raise SystemExit('source too short for loop')
    return crossfade_loop(span, 0.75), peak


def master(name, y):
    raw = os.path.join(TMP, name + '.wav')
    write(raw, y)
    eqed = os.path.join(TMP, name + '-eq.wav')
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', EQ, eqed])
    z, _ = sf.read(eqed, always_2d=True)
    z = z.astype(np.float32)
    a = np.abs(z)
    knee = 0.3
    over = np.maximum(0, a - knee)
    z = (np.sign(z) * (np.minimum(a, knee) + over * 0.22)).astype(np.float32)
    tamed = os.path.join(TMP, name + '-tame.wav')
    write(tamed, z)
    loud = lufs(tamed)
    z *= np.float32(10 ** ((-12.5 - loud) / 20.0))
    peak = float(np.max(np.abs(z)))
    if peak > 0.89:
        z *= np.float32(0.89 / peak)
    # Place the loud passage on this bed's own chorus time. A rotate keeps the loop seam.
    landed = bright_peak(z)
    shift = int(round((landed - CHORUS[name]) * SR)) % len(z)
    if shift:
        z = np.concatenate([z[shift:], z[:shift]], axis=0)
    final = os.path.join(TMP, name + '-final.wav')
    write(final, z)
    seam = float(np.max(np.abs(z[0] - z[-1])))
    step = float(np.median(np.abs(np.diff(z[:SR, 0]))))
    print('%s  %.2fs  %.1f LUFS  peak %.2f  chorus %ds  seam %.3f  step %.3f' % (
        name, len(z) / SR, lufs(final), float(np.max(np.abs(z))), bright_peak(z), seam, step))
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, name + '.ogg')])
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', final, '-c:a', 'libmp3lame', '-b:a', '160k', os.path.join(OUT, name + '.mp3')])


def main():
    os.makedirs(TMP, exist_ok=True)
    for name, src, chorus in BEDS:
        y = load(os.path.join(SRC, src))
        span, peak = cut_for_chorus(y, chorus)
        print('source', src, 'peak', peak)
        master(name, span)


if __name__ == '__main__':
    main()
