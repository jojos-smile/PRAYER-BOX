"""Génère 12 mélodies instrumentales originales (synthèse), en boucles sans couture."""
import numpy as np, subprocess, sys, os
SR = 32000
rng = np.random.default_rng(7)
OUT = sys.argv[1]

def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

def tone(freq, dur, kind='piano', vel=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'piano':
        partials = [(1, 1.0, 1.0), (2, 0.45, 1.6), (3, 0.22, 2.3), (4, 0.12, 3.0), (5, 0.06, 3.8)]
        y = sum(a * np.sin(2*np.pi*freq*h*(1+0.0004*h*h)*t) * np.exp(-t*(0.9+dk)) for h, a, dk in partials)
        att = np.minimum(1, t/0.006)
    elif kind == 'harp':
        partials = [(1, 1.0, 1.2), (2, 0.5, 2.5), (3, 0.25, 4.0), (4, 0.1, 6.0)]
        y = sum(a*np.sin(2*np.pi*freq*h*t)*np.exp(-t*dk) for h, a, dk in partials)
        att = np.minimum(1, t/0.003)
    elif kind == 'guitar':
        partials = [(1, 1.0, 1.5), (2, 0.6, 2.2), (3, 0.4, 3.5), (4, 0.25, 5), (5, 0.15, 7), (6, 0.08, 9)]
        y = sum(a*np.sin(2*np.pi*freq*h*t)*np.exp(-t*dk) for h, a, dk in partials)
        att = np.minimum(1, t/0.002)
    elif kind == 'bell':
        y = np.sin(2*np.pi*freq*t + 2.0*np.exp(-t*2)*np.sin(2*np.pi*freq*3.5*t)) * np.exp(-t*0.8)
        att = np.minimum(1, t/0.004)
    elif kind == 'flute':
        vib = 1 + 0.006*np.sin(2*np.pi*5*t)
        ph = 2*np.pi*freq*np.cumsum(vib)/SR
        y = np.sin(ph) + 0.18*np.sin(2*ph) + 0.05*np.sin(3*ph) + 0.03*rng.standard_normal(n)*np.exp(-t*8)
        att = np.minimum(1, t/0.08) * np.minimum(1, np.maximum(0, (dur - t))/0.15)
    elif kind == 'organ':
        y = sum(a*np.sin(2*np.pi*freq*h*t) for h, a in [(0.5, .5), (1, 1), (2, .5), (3, .2), (4, .15)]) / 2.4
        att = np.minimum(1, t/0.12) * np.minimum(1, np.maximum(0, (dur - t))/0.4)
    elif kind == 'strings':
        y = sum(np.sin(2*np.pi*freq*d*t*(1+0.003*np.sin(2*np.pi*5.5*t+p)) + p) * a for d, a, p in [(1, 1, 0), (1.004, .7, 1.3), (0.996, .7, 2.1), (2, .3, .4), (3, .12, .9)]) / 2.8
        att = np.minimum(1, t/(dur*0.3)) * np.minimum(1, np.maximum(0, (dur - t))/(dur*0.3))
    elif kind == 'pad':
        y = sum(np.sin(2*np.pi*freq*d*t + p) for d, p in [(1, 0), (1.003, 1.0), (0.997, 2.0), (2.0, 0.5)]) / 3.5
        att = np.minimum(1, t/(dur*0.35)) * np.minimum(1, (dur - t)/(dur*0.35))
    return vel * y * att

class Track:
    def __init__(self, seconds):
        self.n = int(seconds*SR); self.buf = np.zeros(self.n + SR*8)
    def add(self, at, sig):
        i = int(at*SR); self.buf[i:i+len(sig)] += sig[:len(self.buf)-i]
    def loop(self):
        y = self.buf[:self.n].copy(); tail = self.buf[self.n:]
        y[:len(tail)] += tail[:self.n]  # la fin se prolonge au début : boucle sans couture
        return y

def reverb(y, amt=0.25):
    out = y.copy()
    for d, g in [(0.031, .5), (0.047, .42), (0.071, .35), (0.113, .28), (0.167, .2), (0.241, .14)]:
        k = int(d*SR); out[k:] += amt*g*y[:-k]
        out[:k] += amt*g*y[-k:]  # circulaire pour la boucle
    return out

def noise_rain(sec):
    n = int(sec*SR); w = rng.standard_normal(n)
    # bruit rose approximé + gouttes
    b = np.convolve(w, np.ones(12)/12, mode='same') * 0.25
    drops = np.zeros(n); idx = rng.integers(0, n-400, int(sec*35))
    for i in idx:
        L = 300; drops[i:i+L] += rng.uniform(.05, .2)*np.exp(-np.arange(L)/40)*rng.standard_normal(L)
    return b + drops

def wind(sec):
    n = int(sec*SR); w = rng.standard_normal(n)
    s = np.convolve(w, np.ones(60)/60, mode='same')
    lfo = 0.6 + 0.4*np.sin(2*np.pi*np.arange(n)/SR/9)
    return s*lfo*0.6

def bird(at_freq=3200, dur=0.35):
    n = int(dur*SR); t = np.arange(n)/SR
    f = at_freq*(1 + 0.35*np.sin(2*np.pi*14*t)) * (1 + 0.3*t/dur)
    ph = 2*np.pi*np.cumsum(f)/SR
    env = np.sin(np.pi*np.minimum(1, t/dur))**2
    return 0.12*np.sin(ph)*env

PROG_C = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]  # C G Am F

def piano_doux():
    beat = 60/62; bars = 10; tr = Track(bars*4*beat)
    for b in range(bars):
        ch = PROG_C[b % 4]; t0 = b*4*beat
        tr.add(t0, tone(midi(ch[0]-12), 4*beat+2, 'piano', .35))
        for k, n in enumerate([ch[0], ch[1], ch[2], ch[1]+12, ch[2], ch[1], ch[2]+12, ch[1]]):
            tr.add(t0 + k*beat/2, tone(midi(n), 2.5, 'piano', .22))
        if b % 2 == 1: tr.add(t0+2*beat, tone(midi(ch[2]+12), 3, 'piano', .2))
    return reverb(tr.loop(), .35)

def piano_celeste():
    beat = 60/56; bars = 8; tr = Track(bars*4*beat)
    prog = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]  # D Bm G A
    for b in range(bars):
        ch = prog[b % 4]; t0 = b*4*beat
        for n in ch: tr.add(t0, tone(midi(n), 4*beat+1.5, 'pad', .16))
        tr.add(t0, tone(midi(ch[0]-12), 4*beat, 'piano', .3))
        for k, n in enumerate([ch[2]+12, ch[1]+12, ch[0]+12]):
            tr.add(t0 + (k+1)*beat, tone(midi(n), 3, 'piano', .2))
        tr.add(t0 + 3.5*beat, tone(midi(ch[2]+24), 3, 'bell', .06))
    return reverb(tr.loop(), .5)

def harpe():
    beat = 60/72; bars = 12; tr = Track(bars*3*beat)
    prog = [[62, 66, 69, 74], [57, 61, 64, 69], [59, 62, 66, 71], [55, 59, 62, 67]]
    for b in range(bars):
        ch = prog[b % 4]; t0 = b*3*beat
        notes = ch + [ch[2]+12, ch[1]+12]
        for k, n in enumerate(notes):
            tr.add(t0 + k*beat/2, tone(midi(n), 3, 'harp', .3))
    return reverb(tr.loop(), .4)

def piano_pluie():
    beat = 60/58; bars = 8; L = bars*4*beat; tr = Track(L)
    prog = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]  # Am F C G
    for b in range(bars):
        ch = prog[b % 4]; t0 = b*4*beat
        tr.add(t0, tone(midi(ch[0]-12), 4*beat+2, 'piano', .3))
        for k, n in enumerate([ch[2], ch[1]+12, ch[2]+12]):
            tr.add(t0 + k*beat*1.25, tone(midi(n), 3, 'piano', .2))
    y = reverb(tr.loop(), .35); r = noise_rain(L)[:len(y)]
    return y + 0.35*r

def acoustique():
    beat = 60/84; bars = 12; tr = Track(bars*4*beat)
    prog = [[43, 50, 55, 59, 62, 67], [40, 47, 52, 55, 59, 64], [36, 48, 52, 55, 60, 64], [38, 50, 54, 57, 62, 66]]  # G Em C D
    for b in range(bars):
        ch = prog[b % 4]; t0 = b*4*beat
        for k, pos in enumerate([0, 1, 1.5, 2.5, 3]):
            for j, n in enumerate(ch if k % 2 == 0 else ch[::-1]):
                tr.add(t0 + pos*beat + j*0.012, tone(midi(n), 2.2, 'guitar', .09 if k else .12))
    return reverb(tr.loop(), .25)

def nature():
    L = 40.0; tr = Track(L)
    for t0, ch in zip(np.arange(0, L, 10), [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]):
        for n in ch: tr.add(t0, tone(midi(n), 11, 'pad', .1))
    for _ in range(26):
        at = rng.uniform(0, L-1); f = rng.uniform(2600, 4200)
        for k in range(rng.integers(2, 5)):
            tr.add(at + k*0.18, bird(f*rng.uniform(.95, 1.1), rng.uniform(.12, .3)))
    y = reverb(tr.loop(), .3)
    return y + 0.35*wind(L)[:len(y)]

def meditative():
    L = 48.0; tr = Track(L)
    for t0, ch in zip(np.arange(0, L, 12), [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]):
        for n in ch: tr.add(t0, tone(midi(n), 13, 'pad', .13))
    for t0 in np.arange(1, L, 4):
        n = rng.choice([74, 76, 78, 81, 83, 86])
        tr.add(t0, tone(midi(n), 4, 'bell', .07))
    return reverb(tr.loop(), .6)

def orgue():
    L = 44.0; tr = Track(L)
    prog = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]]
    for k, t0 in enumerate(np.arange(0, L, 5.5)):
        for n in prog[k % 4]: tr.add(t0, tone(midi(n), 6.2, 'organ', .1))
    return reverb(tr.loop(), .55)

def flute():
    beat = 60/66; bars = 10; tr = Track(bars*4*beat)
    melody = [[72, 74, 76, 79], [77, 76, 74, 72], [69, 72, 74, 76], [74, 72, 71, 67]]
    prog = [[48, 55, 64], [53, 57, 65], [45, 52, 60], [43, 50, 59]]
    for b in range(bars):
        t0 = b*4*beat
        for n in prog[b % 4]: tr.add(t0, tone(midi(n), 4*beat+1, 'pad', .09))
        for k, n in enumerate(melody[b % 4]):
            if (b + k) % 5 == 4: continue
            tr.add(t0 + k*beat, tone(midi(n), beat*1.1, 'flute', .2))
    return reverb(tr.loop(), .45)

def boite_musique():
    beat = 60/90; bars = 12; tr = Track(bars*3*beat)
    tune = [[84, 88, 91], [86, 89, 93], [83, 86, 91], [84, 88, 96]]
    for b in range(bars):
        t0 = b*3*beat
        tr.add(t0, tone(midi(tune[b % 4][0]-24), 3, 'bell', .08))
        for k, n in enumerate(tune[b % 4]):
            tr.add(t0 + k*beat, tone(midi(n), 3, 'bell', .07))
    return reverb(tr.loop(), .45)

def cordes():
    L = 48.0; tr = Track(L)
    prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]
    for k, t0 in enumerate(np.arange(0, L, 12)):
        for n in prog[k % 4]: tr.add(t0, tone(midi(n), 13, 'strings', .12))
        for j, n in enumerate([prog[k % 4][3]+12, prog[k % 4][2]+12]):
            tr.add(t0 + 2 + j*5, tone(midi(n), 5.5, 'strings', .1))
    return reverb(tr.loop(), .5)

def louange():
    beat = 60/76; bars = 12; tr = Track(bars*4*beat)
    prog = [[43, 50, 55, 59, 62, 67], [36, 48, 52, 55, 60, 64], [40, 47, 52, 55, 59, 64], [38, 50, 54, 57, 62, 66]]  # G C Em D
    for b in range(bars):
        ch = prog[b % 4]; t0 = b*4*beat
        for k, pos in enumerate([0, 2]):
            for j, n in enumerate(ch):
                tr.add(t0 + pos*beat + j*0.015, tone(midi(n), 3, 'guitar', .08))
        tr.add(t0 + beat, tone(midi(ch[-1]+12), 3, 'piano', .16))
        tr.add(t0 + 3*beat, tone(midi(ch[-2]+12), 3, 'piano', .14))
    return reverb(tr.loop(), .3)

TRACKS = {
    '1-piano-doux': piano_doux, '2-piano-celeste': piano_celeste, '3-harpe': harpe,
    '4-piano-pluie': piano_pluie, '5-acoustique': acoustique, '6-nature-oiseaux': nature, '7-meditation': meditative,
    '8-orgue-doux': orgue, '9-flute-paisible': flute, '10-boite-a-musique': boite_musique,
    '11-cordes-douces': cordes, '12-louange-guitare-piano': louange,
}
os.makedirs(OUT, exist_ok=True)
for name, fn in TRACKS.items():
    y = fn(); y = y - np.mean(y)
    y = y / (np.sqrt(np.mean(y**2)) + 1e-9) * 0.2      # niveau moyen identique pour toutes (≈ -14 dB)
    y = np.tanh(y * 1.1) / np.tanh(1.1)                # crêtes adoucies, jamais de saturation
    pcm = (y*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '80k', f'{OUT}/{name}.m4a'], input=pcm, check=True)
    print(name, round(len(y)/SR, 1), 's')
