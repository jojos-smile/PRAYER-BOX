"""Génère le son original de l'épée (2 secondes) pour l'animation d'ouverture."""
import numpy as np, subprocess, sys
SR = 44100
rng = np.random.default_rng(3)
n = 2 * SR
t = np.arange(n) / SR
# « Whoosh » : souffle filtré qui monte puis s'éteint (0 – 0,35 s)
w = rng.standard_normal(n)
w = np.convolve(w, np.ones(18) / 18, mode='same')
whoosh = w * np.exp(-((t - 0.18) / 0.09) ** 2) * 0.9
# « Shing » métallique : partiels inharmoniques qui résonnent longtemps
start = 0.28
tt = np.clip(t - start, 0, None)
on = (t >= start).astype(float)
ring = sum(a * np.sin(2 * np.pi * f * (1 + 0.012 * np.exp(-tt * 6)) * tt) * np.exp(-tt * d)
           for f, a, d in [(2093, 1.0, 2.2), (3322, 0.7, 2.8), (4987, 0.5, 3.5), (6841, 0.35, 4.5), (9120, 0.2, 6)])
scrape = rng.standard_normal(n) * np.exp(-tt * 18) * 0.35
hp = scrape - np.convolve(scrape, np.ones(4) / 4, mode='same')
sig = whoosh + on * (ring * 0.5 + hp)
sig *= np.minimum(1, (2.0 - t) / 0.15)  # fin douce
sig = sig / np.max(np.abs(sig)) * 0.85
pcm = (sig * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '96k', sys.argv[1]], input=pcm, check=True)
print('ok')
