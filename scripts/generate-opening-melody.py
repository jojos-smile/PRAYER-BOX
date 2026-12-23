"""Génère la musique originale et entraînante (12,6 s, 120 battements/min) de l'animation d'ouverture.

Usage : python3 scripts/generate-opening-melody.py assets/sfx/ouverture.m4a
"""
import numpy as np, subprocess, sys

SR = 44100
BEAT = 0.5  # l'animation danse sur ce battement
L = 12.6
n = int(L * SR)
out = np.zeros(n + 3 * SR)
rng = np.random.default_rng(7)


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


def add(beat, sig, gain=1.0):
    i = int(beat * BEAT * SR)
    sig = sig[: len(out) - i]
    out[i:i + len(sig)] += gain * sig


def tone(m, d, partials, attack=0.004):
    t = np.arange(int(d * SR)) / SR
    f = midi(m)
    y = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * k) for h, a, k in partials)
    return y * np.minimum(1, t / attack) * np.minimum(1, (d - t) / 0.03)


def piano(m, d=0.6):
    return tone(m, d, [(1, 1, 3.5), (2.001, .5, 5), (3.003, .28, 7), (4.01, .14, 9), (5.02, .06, 12)])


def bass(m, d=0.42):
    return tone(m, d, [(1, 1, 3), (2, .45, 5), (3, .15, 8)], 0.008)


def bell(m, d=1.4):
    return tone(m, d, [(1, 1, 2.6), (2.76, .35, 5), (5.4, .12, 9)], 0.002)


def noise(d, decay, lo):
    """Bruit bref dont on retire les graves (différence avec une moyenne glissante)."""
    x = rng.standard_normal(int(d * SR))
    x -= np.convolve(x, np.ones(lo) / lo, 'same')
    return x * np.exp(-np.arange(len(x)) / SR * decay)


def kick():
    t = np.arange(int(0.3 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)


def clap():
    y = np.zeros(int(0.25 * SR))
    for d in (0, .011, .023):
        b = noise(0.2, 32, 24)
        i = int(d * SR)
        y[i:i + len(b)] += b
    return y


# Accords : ré, la, si mineur, sol, ré/sol, la, puis ré final.
CHORDS = [
    (38, [62, 66, 69]), (45, [61, 64, 69]), (47, [62, 66, 71]),
    (43, [62, 67, 71]), (43, [62, 67, 71]), (45, [61, 64, 69]),
]
for bar, (root, notes) in enumerate(CHORDS):
    b = bar * 4
    for k, m in ((0, root), (1.5, root), (2, root + 7), (3, root), (3.5, root + 12 if root < 42 else root)):
        add(b + k, bass(m), .55)
    for k in (0, .75, 1.5, 2.5, 3.25):  # accords syncopés
        for m in notes:
            add(b + k, piano(m, 0.5), .13)
    for k in range(4):
        add(b + k, kick(), .6 if k % 2 == 0 else .38)
        add(b + k + .5, noise(0.06, 70, 6), .07)
        if k % 2:
            add(b + k, clap(), .13)

# Mélodie joyeuse, doublée par un carillon à l'octave.
TUNE = [
    (0, 74), (.5, 76), (1, 78), (2, 81), (3, 78), (3.5, 76),
    (4, 76), (4.5, 73), (5, 76), (6, 81), (7, 76), (7.5, 78),
    (8, 78), (8.5, 74), (9, 78), (10, 83), (11, 81), (11.5, 78),
    (12, 79), (12.5, 78), (13, 76), (14, 74), (15, 76), (15.5, 78),
    (16, 79), (16.5, 81), (17, 83), (18, 86), (19, 83), (19.5, 81),
    (20, 81), (20.5, 83), (21, 85), (22, 81), (22.5, 83), (23, 85),
]
for b, m in TUNE:
    add(b, piano(m, 0.9), .34)
    add(b, bell(m + 12, 0.9), .07)

# Accord final lumineux.
for m in (38, 50, 62, 66, 69, 74, 78, 86):
    add(24, piano(m, 1.6), .2)
add(24, bell(98, 1.6), .1)
add(24, kick(), .6)
add(24, clap(), .16)

y = out[:n]
for d, g in ((0.11, .16), (0.19, .1)):  # léger écho
    k = int(d * SR)
    y[k:] += g * y[:-k].copy()
y = np.tanh(1.3 * y / np.max(np.abs(y)))
y *= np.minimum(1, (L - np.arange(n) / SR) / 0.5)
y *= 0.85 / np.max(np.abs(y))
pcm = (y * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '128k', sys.argv[1]], input=pcm, check=True)
print('ok')
