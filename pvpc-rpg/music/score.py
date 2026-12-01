"""score.py — original chiptune for "PVPC RPG" (120 bpm), from ../timeline.json → score.wav (48 kHz stereo).
Voices: pulse 12.5/25/50 %, 4-bit triangle bass, LFSR noise drums, stereo echo (3 taps, low-passed feedback).
Motif (C major): E5 G5 C6 B5 A5 (3-5-1'-7-6). The battle is the motif in A minor.
The day is scored by layers that follow the hour: night = triangle + echo lead, dawn adds bass, peaks turn minor
with drums, the plan stops on the dominant (G), the silence is true zero, the victory resolves to C."""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, '..', 'timeline.json')))
SR = 48000; DUR = TL['dur']; N = int(round(DUR * SR)); B = 60 / TL['bpm']   # beat = 0.5 s
SEC = {s['id']: s for s in TL['sections']}; HT = TL['hits']

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    if not isinstance(n, str): return n
    k = NAMES[n[0]]; i = 1
    while i < len(n) and n[i] in '#b': k += 1 if n[i] == '#' else -1; i += 1
    return k + 12 * (int(n[i:]) + 1)
hz = lambda n: 440.0 * 2 ** ((midi(n) - 69) / 12)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)

def ph(f, n, vib=0.0):
    t = np.arange(n) / SR; fr = f * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - .2) / .3, 0, 1))
    return np.cumsum(fr / SR) % 1.0
def pulse(f, n, duty, vib=0.0): p = ph(f, n, vib); return np.where(p < duty, 1.0, -1.0) - (2 * duty - 1)
TRI32 = np.concatenate([np.arange(15, -1, -1), np.arange(0, 16)]) / 7.5 - 1
def tri(f, n): return TRI32[(ph(f, n) * 32).astype(int) % 32]
def _lfsr(short):
    reg, o = 1, np.empty(93 if short else 32767)
    for i in range(len(o)): b = (reg ^ (reg >> (6 if short else 1))) & 1; reg = (reg >> 1) | (b << 14); o[i] = reg & 1
    return o * 2 - 1
LF, LFS = _lfsr(False), _lfsr(True)
def noise(n, rate, short=False): tab = LFS if short else LF; return tab[(np.arange(n) * rate / SR).astype(int) % len(tab)]
def env(n, a=.004, d=.1, s=.6, r=.04):
    t = np.arange(n) / SR; dur = n / SR
    e = np.where(t < a, t / a, s + (1 - s) * np.exp(-(t - a) / d)); return e * np.clip((dur - t) / r, 0, 1)

lead = np.zeros(N); harm = np.zeros(N); bass = np.zeros(N); drum = np.zeros(N)
def put(buf, x, t):
    s = int(round(t * SR)); x = x[:max(0, N - s)]; buf[s:s + len(x)] += x
def L(t, n, beats, duty=.25, v=.5, buf=None, vib=.004):
    m = int(beats * B * SR * .92); put(lead if buf is None else buf, pulse(hz(n), m, duty, vib) * env(m, d=.2, s=.55) * v, t)
def Hm(t, n, beats, v=.25, duty=.125): m = int(beats * B * SR * .9); put(harm, pulse(hz(n), m, duty) * env(m, d=.08, s=.35) * v, t)
def Bs(t, n, beats, v=.5): m = int(beats * B * SR * .85); put(bass, tri(hz(n), m) * env(m, a=.002, d=.3, s=.8, r=.02) * v, t)
def kick(t, v=.8):
    m = int(.12 * SR); tt = np.arange(m) / SR; f = 150 * np.exp(-tt / .03) + 45
    put(drum, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .06) * v, t)
def snare(t, v=.35): m = int(.14 * SR); put(drum, noise(m, 9000) * np.exp(-np.arange(m) / SR / .05) * v, t)
def hat(t, v=.12): m = int(.04 * SR); put(drum, noise(m, 22000, True) * np.exp(-np.arange(m) / SR / .012) * v, t)

def arp(t0, t1, notes, step=.5, fn=None, **kw):
    k, t = 0, t0
    while t < t1 - 1e-6: (fn or Hm)(t, notes[k % len(notes)], step / B, **kw); k += 1; t += step

# ——— 1. Battle: A minor, driving (0 – 7.3) ———
def battle(t0, t1, full=1.0, stop=None):
    prog = [('A2', ['A4', 'C5', 'E5']), ('F2', ['F4', 'A4', 'C5']), ('G2', ['G4', 'B4', 'D5']), ('E2', ['E4', 'G#4', 'B4'])]
    mel = [('A4', 1), ('C5', 1), ('E5', 1), ('D5', .5), ('C5', .5), ('B4', 2), ('G#4', 2),
           ('A4', 1), ('E5', 1), ('A5', 1), ('G5', .5), ('F5', .5), ('E5', 3), ('B4', 1)]
    t, bar = t0, 0
    while t < t1 - 1e-6:
        root, ch = prog[bar % 4]
        for k in range(8):
            tt = t + k * B / 2
            if tt >= t1 or (stop and stop[0] <= tt < stop[1]): continue
            Bs(tt, midi(root) + (12 if k % 4 == 2 else 0), .45, .55)
            hat(tt, .1 * full)
            if k % 4 == 0: kick(tt, .7)
            if k % 4 == 2: snare(tt, .3 * full)
            if full > .5: Hm(tt, ch[k % 3], .45, .12)
        bar += 1; t += 4 * B
    t = t0; i = 0
    while t < t1 - 1e-6:
        n, b = mel[i % len(mel)]
        if not (stop and stop[0] <= t < stop[1]): L(t, n, b, .25, .42)
        t += b * B; i += 1
battle(0.0, 5.2)
for k, n in enumerate(['A4', 'C5', 'E5', 'A5', 'C6']): L(5.2 + k * .12, n, .25, .5, .35)      # the flee: run up
arp(5.9, 7.3, ['A4', 'E5', 'A5', 'E5'], .25, v=.15)

# ——— 2. Title stinger (8.0) ———
for n in ['C4', 'E4', 'G4', 'C5']: Hm(8.0, n, 6, .14, .25)
Bs(8.0, 'C2', 6, .55)
L(8.0, 'G5', 1, .5, .35); L(8.5, 'C6', 5, .5, .38)
arp(10.0, 11.6, ['C5', 'G5', 'E5', 'G5'], .25, v=.08)

# ——— 3. The day (12 – 32), by layers ———
MOT = [('E5', 1), ('G5', 1), ('C6', 1.5), ('B5', .5), ('A5', 2), ('G5', 1), ('E5', 1), ('D5', 2)]
def motif(t0, t1, duty=.25, v=.36, tr=0):
    t, i = t0, 0
    while t < t1 - 1e-6: n, b = MOT[i % len(MOT)]; L(t, midi(n) + tr, b, duty, v); t += b * B; i += 1
# night 12 – 15.8: triangle arpeggio + echo lead
arp(12.0, 15.8, ['C4', 'G4', 'E5', 'G4'], .25, fn=lambda t, n, b, **k: Bs(t, midi(n), b, .28))
motif(12.5, 15.8, .125, .26)
# dawn 15.8 – 18.0: bass in, motif in full
for t in np.arange(15.8, 18.0, 1.0): Bs(t, 'C3' if int((t - 15.8)) % 2 == 0 else 'A2', 1.8, .5)
arp(15.8, 18.0, ['C5', 'E5', 'G5', 'E5'], .25, v=.1)
motif(15.8, 18.0, .25, .34)
# the peak 18.0 – 22.4: A minor, tense chromatic bass, drums
for k, t in enumerate(np.arange(18.0, 22.4, .25)):
    Bs(t, ['A2', 'A2', 'Bb2', 'A2', 'G#2', 'A2', 'C3', 'B2'][k % 8], .45, .55)
    hat(t, .1)
    if k % 4 == 0: kick(t, .7)
    if k % 8 == 4: snare(t, .3)
for t, n in [(18.0, 'E5'), (19.0, 'F5'), (20.0, 'E5'), (21.0, 'D#5')]: L(t, n, 2, .5, .3, vib=.012)
# afternoon 22.4 – 26.0: full band, major
for k, t in enumerate(np.arange(22.4, 26.0, .5)):
    Bs(t, ['F2', 'F2', 'G2', 'G2', 'C3', 'C3', 'A2', 'A2'][k % 8], .45, .5)
    hat(t, .08); hat(t + .25, .05)
    if k % 2 == 0: kick(t, .55)
    else: snare(t, .22)
motif(22.4, 26.0, .25, .36)
# dusk 26.0 – 28.0: tension again (second wall)
for k, t in enumerate(np.arange(26.0, 28.0, .25)):
    Bs(t, ['D3', 'D3', 'Eb3', 'D3'][k % 4], .45, .5); hat(t, .08)
    if k % 4 == 0: kick(t, .6)
L(26.0, 'F5', 2, .5, .3, vib=.012); L(27.0, 'G5', 2, .5, .3, vib=.012)
# night 28.0 – 32.0: layers drop, phrase stops on G (dominant)
arp(28.0, 30.0, ['C4', 'G4', 'E5', 'G4'], .25, fn=lambda t, n, b, **k: Bs(t, midi(n), b, .26))
L(28.0, 'E5', 2, .125, .22); L(29.0, 'D5', 2, .125, .2)
arp(30.0, 32.0, ['G3', 'D4', 'B4', 'D4'], .25, fn=lambda t, n, b, **k: Bs(t, midi(n), b, .24))
L(30.0, 'B4', 4, .125, .2)

# ——— 4. Map + plan 32 – 42: over the dominant, unresolved ———
arp(32.0, 36.0, ['G4', 'B4', 'D5', 'F5'], .25, v=.12)
Bs(32.0, 'G2', 8, .45)
L(32.4, 'D5', 2, .25, .28); L(33.4, 'F5', 2, .25, .28); L(34.4, 'G5', 3, .25, .3)
arp(36.0, 41.5, ['G4', 'D5', 'B4', 'D5'], .5, v=.1)
for t in [36.0, 38.0, 40.0]: Bs(t, 'G2', 3.6, .4)
L(37.0, 'B4', 1, .125, .24); L(37.5, 'D5', 1, .125, .24); L(38.0, 'F5', 1, .125, .26)
L(39.0, 'E5', 1, .125, .22); L(39.5, 'D5', 3, .125, .22)

# ——— 5. Rematch 43.0 – 48.15 (music stops one beat on the hesitation) ———
battle(43.0, 48.15, 1.0, stop=tuple(HT['hesitate']))

# ——— 6. Victory 48.15: resolves to C ———
v0 = 48.15
for k, n in enumerate(['G4', 'C5', 'E5', 'G5']): L(v0 + k * .125, n, .25, .5, .4)
L(v0 + .5, 'E5', .5, .5, .4); L(v0 + .75, 'F5', .5, .5, .4); L(v0 + 1.0, 'G5', 1, .5, .42); L(v0 + 1.5, 'C6', 4, .5, .44)
for n in ['C4', 'E4', 'G4']: Hm(v0 + 1.5, n, 4, .14, .25)
Bs(v0, 'G2', 1, .55); Bs(v0 + 1.5, 'C2', 4, .6)
kick(v0 + 1.5, .7); snare(v0 + 1.5, .35)

# ——— 7. Save 51.4 – 56.4: the motif, calm, ends on C ———
motif(51.8, 55.0, .125, .26)
arp(51.4, 55.4, ['C4', 'G4', 'E4', 'G4'], .5, fn=lambda t, n, b, **k: Bs(t, midi(n), b, .24))
L(55.0, 'C6', 2.6, .125, .28); Bs(55.0, 'C3', 2.6, .4)

# ——— Echo (16-bit): 3 taps, low-passed, stereo ———
def echo(x, taps=((.18, .38, -.5), (.27, .26, .5), (.37, .16, -.2))):
    yl, yr = np.zeros(N), np.zeros(N); w = lp(x, 3000)
    for dt, g, pan in taps:
        s = int(dt * SR); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        yl[s:] += w[:N - s] * g * l * 1.414; yr[s:] += w[:N - s] * g * r * 1.414
    return yl, yr
bass = hp(bass, 35)
el, er = echo(lead * .9 + harm * .6)
Lm = lead * .9 + harm * .8 * 1.1 + bass + drum + el
Rm = lead * .9 + harm * .8 * .9 + bass + drum + er
mix = np.stack([Lm, Rm], 1)
# true silences: before the rematch and on the hesitation (echo tails cut too)
for a, b in [(42.0, 42.5), tuple(HT['hesitate'])]:
    s, e = int(a * SR), int(b * SR); ramp = int(.01 * SR)
    mix[s - ramp:s] *= np.linspace(1, 0, ramp)[:, None]; mix[s:e] = 0
fs = int(41.5 * SR); mix[fs:fs + int(.5 * SR)] *= np.linspace(1, 0, int(.5 * SR))[:, None]
mix /= max(1e-9, np.abs(mix).max()) / .8
# ——— Opening (calendar landing), prepended: falling whistle, then the battle's bass creeping in ———
OPEN = TL.get('open', 0.0)
if OPEN:
    NO = int(round(OPEN * SR)); io = np.zeros(NO)
    def iput(x, t): s0 = int(t * SR); x = x[:max(0, NO - s0)]; io[s0:s0 + len(x)] += x
    m0 = int(.6 * SR); f = np.linspace(1800, 300, m0)
    iput((np.where((np.cumsum(f) / SR % 1) < .25, 1.0, -1.0)) * np.linspace(.15, .3, m0), 0.0)
    for k, n in enumerate(['C5', 'E5', 'G5']): mm = int(.12 * SR); iput(pulse(hz(n), mm, .25) * env(mm) * .3, .7 + k * .1)
    for k, t in enumerate(np.arange(1.2, OPEN, .25)): mm = int(.2 * SR); iput(tri(hz('A1' if k % 2 else 'A2'), mm) * env(mm, d=.2, s=.7) * (.25 + .35 * (t - 1.2) / (OPEN - 1.2)), t)
    mm = int(.6 * SR); iput(noise(mm, 16000) * np.linspace(0, .25, mm), OPEN - .6)
    io = np.stack([io, io], 1) / max(1e-9, np.abs(io).max()) * .6
    mix = np.concatenate([io, mix])
OUTF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'score.wav')
sf.write(OUTF, mix.astype(np.float32), SR)
print('score.wav', round(DUR, 2), 's')
