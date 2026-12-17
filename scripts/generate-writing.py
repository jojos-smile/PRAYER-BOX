"""Génère le son original d'un stylo plume qui écrit sur du papier (3 secondes)."""
import numpy as np, subprocess, sys
SR = 44100
rng = np.random.default_rng(5)
n = 3 * SR
t = np.arange(n) / SR
noise = rng.standard_normal(n)
# grain de papier : bruit aigu (passe-haut simple)
hp = noise - np.convolve(noise, np.ones(6) / 6, mode='same')
# traits de plume : enveloppes courtes avec de petites pauses entre les lettres
env = np.zeros(n)
pos = 0.05
while pos < 2.9:
    d = rng.uniform(0.07, 0.22)
    a = rng.uniform(0.5, 1.0)
    i0, i1 = int(pos * SR), int(min(3, pos + d) * SR)
    k = np.arange(i1 - i0) / max(1, i1 - i0)
    env[i0:i1] += a * np.sin(np.pi * k) ** 0.6 * (1 + 0.3 * np.sin(2 * np.pi * rng.uniform(18, 30) * k * d))
    pos += d + rng.uniform(0.01, 0.09) + (0.18 if rng.random() < 0.12 else 0)  # espace entre les mots
sig = hp * env * 0.6
sig += 0.04 * np.convolve(noise, np.ones(40) / 40, mode='same') * env  # frottement plus grave
sig *= np.minimum(1, (3 - t) / 0.2)
sig = sig / np.max(np.abs(sig)) * 0.5
pcm = (sig * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '96k', sys.argv[1]], input=pcm, check=True)
print('ok')
