"""mix.py — chip foley from events.json + score.wav → mix.wav (48 kHz stereo). No voice: text blips only.
python mix.py <work dir with events.json and score.wav>   (writes <work dir>/mix.wav)"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out')
SR = 48000
_rng0 = np.random.default_rng(3)
def t_(d): return np.arange(int(round(d * SR))) / SR
def env_exp(d, tau): return np.exp(-t_(d) / tau)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def whoosh(d=.2, v=1.0):   # band-passed noise swell
    x = bp(_rng0.standard_normal(len(t_(d))), 600, 3000); e = np.sin(np.pi * np.clip(t_(d) / d, 0, 1)) ** 2
    return norm(x * e) * v

E = json.load(open(os.path.join(WORK, 'events.json'), encoding='utf-8')); DUR = E['dur']; EV = E['ev']
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); HT = TL['hits']
N = int(round(DUR * SR)); bus = np.zeros((N, 2)); rng = np.random.default_rng(7)

def put(x, at, g=1.0, pan=0.0):
    s = int(at * SR); x = np.asarray(x, float) * g
    if s >= N or s < 0: return
    x = x[:N - s]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    bus[s:s + len(x), 0] += x * l * 1.414; bus[s:s + len(x), 1] += x * r * 1.414
def sq(f, d, duty=.5):
    tt = t_(d); f = np.broadcast_to(np.asarray(f, float), tt.shape) if np.ndim(f) else np.full(tt.shape, f)
    return ((np.cumsum(f) / SR % 1) < duty).astype(float) * 2 - 1
def tri(f, d):
    tt = t_(d); f = np.full(tt.shape, f) if not np.ndim(f) else f; p = np.cumsum(f) / SR % 1
    return np.round((2 * np.abs(2 * p - 1) - 1) * 7) / 7
def lnoise(d, rate=12000):
    n = int(round(d * SR)); k = (np.arange(n) * rate / SR).astype(int); v = rng.choice([-1.0, 1.0], k.max() + 1); return v[k]
def crush(x, bits=6): q = 2 ** (bits - 1); return np.round(x * q) / q
def adsr(d, a=.003, r=.04): tt = t_(d); return np.clip(np.minimum(tt / a, (d - tt) / r), 0, 1)
def echo(x, taps=((.12, .3), (.21, .16))):
    y = np.concatenate([x, np.zeros(int(.3 * SR))])
    for dt, g in taps: s = int(dt * SR); y[s:s + len(x)] += x * g
    return y

def S(e):
    k = e['type']
    if k in ('blip', 'blipUI'):
        f = 1180 if k == 'blipUI' else 880 + 60 * (hash(e['t']) % 3)
        return sq(f, .03, .25) * adsr(.03, .001, .015) * .1, 0
    if k == 'cursor': return sq(1046, .035) * adsr(.035, .001, .02) * .16, .3
    if k == 'select': return np.concatenate([sq(1320, .035) * adsr(.035), sq(1760, .07) * adsr(.07, .002, .05)]) * .18, .3
    if k == 'slide': return whoosh(.2, .1), 0
    if k == 'charge':
        d = e['t1'] - e['t']; f = np.linspace(200, 1400, len(t_(d)))
        return crush((sq(f, d, .25) * .5 + lnoise(d, 8000) * .3) * np.linspace(.2, 1, len(t_(d))), 6) * .2, -.3
    if k == 'blast':
        d = .6; x = lp(lnoise(d, 16000), 2500) * env_exp(d, .15) + np.sin(2 * np.pi * 48 * t_(d)) * env_exp(d, .2)
        return crush(norm(x), 6) * .55, 0
    if k == 'tick': return sq(660, .03, .5) * adsr(.03) * .1, .3
    if k == 'flee':
        d = .5; f = np.linspace(400, 1600, len(t_(d))); return sq(f, d, .125) * adsr(d, .005, .1) * .12, .5
    if k == 'swirl':
        d = .7; f = 900 * (1 + .5 * np.sin(np.linspace(0, 30, len(t_(d))))) * np.linspace(1, .3, len(t_(d)))
        return crush(sq(f, d, .5) * adsr(d, .01, .1), 5) * .14, 0
    if k == 'titlehit':
        d = 1.2; return echo(sum(np.sin(2 * np.pi * f * t_(d)) * env_exp(d, .5) * a for f, a in [(1047, 1), (1568, .5), (2093, .3)])) * .12, 0
    if k == 'step':
        d = .05; return crush(hp(lnoise(d, 6000), 500) * env_exp(d, .01), 5) * .09, .1
    if k == 'fanfare':
        out = np.zeros(int(.9 * SR))
        for i, f in enumerate([1047, 1319, 1568, 2093, 2637]): s = sq(f, .14, .25) * adsr(.14, .002, .08); j = int(i * .07 * SR); out[j:j + len(s)] += s * .7
        return echo(out) * .16, .2
    if k == 'thud':
        d = .5; x = np.sin(2 * np.pi * np.cumsum(np.linspace(90, 40, len(t_(d)))) / SR) * env_exp(d, .12)
        return crush(x, 6) * .4, 0
    if k == 'chirp': return echo(np.concatenate([sq(1568, .05, .25) * adsr(.05), sq(2093, .08, .25) * adsr(.08)])) * .1, .4
    if k == 'chime': d = 1.4; return echo(np.sin(2 * np.pi * 1760 * t_(d)) * env_exp(d, .5) + .4 * np.sin(2 * np.pi * 2637 * t_(d)) * env_exp(d, .3)) * .1, -.3
    if k == 'bird':
        d = .22; f = 2600 + 600 * np.sin(np.linspace(0, 18, len(t_(d)))); return sq(f, d, .5) * adsr(d) * .04, .6 if e['t'] < 16 else -.6
    if k == 'mosaic':
        d = .4; f = np.linspace(300, 1400, len(t_(d))) if e.get('up') else np.linspace(1400, 300, len(t_(d)))
        return crush(sq(f, d, .25) * adsr(d, .01, .1), 5) * .1, 0
    if k == 'sparkle':
        out = np.zeros(int(.6 * SR))
        for i, f in enumerate([2093, 2637, 3136]): s = tri(f, .2) * env_exp(.2, .06); j = int(i * .06 * SR); out[j:j + len(s)] += s
        return echo(out) * .12, -.2
    if k == 'item':
        return np.concatenate([sq(880, .04, .25) * adsr(.04), sq(1320, .07, .25) * adsr(.07)]) * .14, .2
    if k == 'shield':
        out = np.zeros(int(.7 * SR))
        for i, f in enumerate([523, 659, 784, 1047, 1319, 1568]): s = tri(f, .12) * adsr(.12); j = int(i * .05 * SR); out[j:j + len(s)] += s
        return echo(out) * .2, .3
    if k == 'deflect':
        d = .5; x = sum(np.sin(2 * np.pi * f * t_(d)) for f in [1870, 2510, 3330]) * env_exp(d, .12)
        return crush(echo(x / 3 + lnoise(d, 20000) * env_exp(d, .03) * .5), 7) * .3, .3
    if k == 'koblink': return sq(220, .05, .5) * adsr(.05) * .06, -.4
    if k == 'victory': return np.zeros(10), 0
    if k == 'fall': return np.zeros(10), 0
    if k == 'draw': return np.concatenate([sq(660, .03, .25) * adsr(.03), sq(990, .05, .25) * adsr(.05)]) * .14, .4
    if k == 'laser':
        d = .18; f = np.linspace(2600, 500, len(t_(d))); return (sq(f, d, .25) * .7 + sq(f * 1.01, d, .5) * .3) * env_exp(d, .07) * .22, .2
    if k == 'hitboss': d = .12; return crush(lnoise(d, 14000) * env_exp(d, .03), 5) * .25, -.4
    if k == 'explode':
        d = .9 if not e.get('small') else .5; x = lp(lnoise(d, 11000), 2200) * env_exp(d, .25) + np.sin(2 * np.pi * np.cumsum(np.linspace(90, 35, len(t_(d)))) / SR) * env_exp(d, .25)
        return crush(norm(x), 6) * (.6 if not e.get('small') else .35), -.4
    if k == 'land':
        d = .45; x = np.sin(2 * np.pi * np.cumsum(np.linspace(120, 45, len(t_(d)))) / SR) * env_exp(d, .1) + lp(lnoise(d, 9000), 1800) * env_exp(d, .05) * .6
        return crush(norm(x), 6) * .5, 0
    if k == 'paper': d = .25; return hp(lnoise(d, 20000), 2500) * env_exp(d, .07) * .08, .3
    if k == 'savetick': return sq(1760, .02, .5) * adsr(.02, .001, .01) * .07, 0
    if k == 'saved': return echo(np.concatenate([sq(1319, .06) * adsr(.06), sq(1760, .2) * adsr(.2, .002, .15)])) * .12, 0
    return None

def hash(x): return int(abs(x) * 1000) * 2654435761 % 4294967296

for e in EV:
    if e['type'] == 'bed':     # crickets: 8-bit noise chirps
        d = e['t1'] - e['t']; x = np.zeros(int(d * SR))
        for c in np.arange(0, d - .2, .37):
            ch = sq(4200, .05, .5) * adsr(.05) * (0.5 + .5 * np.sin(c * 7) ** 2); j = int(c * SR); x[j:j + len(ch)] += ch
        fade = np.minimum(1, np.minimum(np.arange(len(x)) / (.5 * SR), (len(x) - np.arange(len(x))) / (.5 * SR)))
        put(x * fade * .02 * e.get('gain', 1), e['t'], 1, .4); continue
    if e['type'] == 'sub': continue
    r = S(e)
    if r is None: print('no sound for', e['type']); continue
    x, pan = r; put(x, e['t'], 1, pan)

music = sf.read(os.path.join(WORK, 'score.wav'))[0][:N]
mus = np.zeros((N, 2)); mus[:len(music)] = music
mix = mus * .55 + bus
mix /= max(1e-9, np.abs(mix).max()) / .9
sf.write(os.path.join(WORK, 'mix.wav'), mix.astype(np.float32), SR)
print('mix.wav', round(DUR, 2), 's')
