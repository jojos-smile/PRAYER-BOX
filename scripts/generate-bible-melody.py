"""Génère la petite mélodie originale (5 secondes) jouée quand la Bible s'ouvre."""
import numpy as np, subprocess, sys
SR = 44100
L = 5.0
n = int(L * SR)
out = np.zeros(n + SR)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def harp(f, d=3.0, v=0.3):
    t = np.arange(int(d * SR)) / SR
    y = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * k) for h, a, k in [(1, 1, 1.4), (2, .45, 2.6), (3, .2, 4), (4, .08, 6)])
    return v * y * np.minimum(1, t / 0.004)
def bell(f, d=3.0, v=0.12):
    t = np.arange(int(d * SR)) / SR
    return v * np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 2) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t * 1.1)
def pad(fs, d, v=0.07):
    t = np.arange(int(d * SR)) / SR
    y = sum(np.sin(2 * np.pi * f * k * t + p) for f in fs for k, p in [(1, 0), (1.003, 1), (0.997, 2)])
    return v * y / len(fs) * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.5)
def add(at, sig):
    i = int(at * SR); out[i:i + len(sig)] += sig[:len(out) - i]
# nappe céleste (ré majeur) puis arpège de harpe ascendant et carillon final
add(0, pad([midi(50), midi(57), midi(62), midi(66)], 5.0))
for k, m in enumerate([62, 66, 69, 74, 78, 81, 86]):
    add(0.15 + k * 0.22, harp(midi(m)))
add(1.9, harp(midi(74), v=0.22)); add(2.1, harp(midi(78), v=0.2)); add(2.3, harp(midi(81), v=0.2))
add(2.7, bell(midi(86))); add(3.1, bell(midi(90), v=0.09))
y = out[:n]
# écho léger
for d, g in [(0.09, .3), (0.17, .2), (0.29, .12)]:
    k = int(d * SR); y[k:] += g * y[:-k]
y *= np.minimum(1, (L - np.arange(n) / SR) / 0.8)
y = y / np.max(np.abs(y)) * 0.8
pcm = (y * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '128k', sys.argv[1]], input=pcm, check=True)
print('ok')
