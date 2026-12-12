"""The Eye | Six Tenths. Original music and sound design. Run instruments.py for CC0 samples."""

from functools import lru_cache
import warnings
import numpy as np
from scipy import signal, ndimage
from scipy.io.wavfile import read, write, WavFileWarning
from instruments import banks, local

warnings.simplefilter("ignore", WavFileWarning)
sr = 48000
N = 90 * sr
clock = np.arange(N) / sr
rng = np.random.default_rng(12872)
pi = np.pi
tau = 2 * pi
sin = np.sin
buses = {
    b: np.zeros((N, 2))
    for b in ("pno", "harp", "strings", "air", "low", "shore", "world")
}


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def tbase(s):
    return clock[: round(sr * s)]


def exp_env(t, a, d):
    return (1 - np.exp(-t / a)) * np.exp(-t / d)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def filt(x, fc, kind="lowpass", order=2):
    return signal.sosfilt(
        signal.butter(order, fc, kind, fs=sr, output="sos"), x, axis=0
    )


def noise(t, lo, hi):
    y = filt(rng.normal(size=len(t)), [lo, hi], "bandpass")
    return y / np.std(y)


def add(bus, at, x, pan=0.5):
    idx = round(at * sr)
    if idx >= N:
        return
    if x.ndim == 1:
        x = x[:, None]
    pan = np.asarray(pan)
    if pan.ndim:
        pan = pan[:, None]
    x = (
        x
        * np.sqrt(2)
        * np.concatenate(
            (np.atleast_2d(np.cos(pan * pi / 2)), np.atleast_2d(np.sin(pan * pi / 2))),
            axis=1,
        )
    )
    if idx < 0:
        x = x[-idx:]
        idx = 0
    x = x[: N - idx]
    buses[bus][idx : idx + len(x)] += x


def midi(key, label):
    # The filenames for winds and bowed strings use C3 for middle C.
    return (
        (12 if key in ["pno", "harp"] else 24)
        + 12 * int(label[-1])
        + "C D EF G A B".index(label[0])
        + int("#" in label)
    )


@lru_cache(maxsize=65)
def sample(key, label):
    rate, x = read(local(key, label))
    x = x[: rate * 6].astype(float)
    if x.ndim == 1:
        x = np.stack((x, x), axis=1)
    x = filt(x, 36, "highpass")
    peak = np.max(np.abs(x))
    attack = int(np.argmax(np.max(np.abs(x), axis=1) > 0.036 * peak))
    pre = 0.005 if key in ["pno", "harp", "drum", "chime"] else 0.048
    x = x[max(0, attack - int(rate * pre)) :]
    if rate != sr:
        from math import gcd

        g = gcd(rate, sr)
        x = signal.resample_poly(x, sr // g, rate // g, axis=0)
    # Match the perceived attack levels of the various microphones.
    blocks = x[: len(x) // 2400 * 2400].reshape(-1, 2400, 2)
    rms = np.sqrt((blocks * blocks).mean(axis=(1, 2)))
    x /= np.sort(rms)[-5:].mean() + 1e-10
    x = 0.56 * x + 0.44 * x.mean(axis=1, keepdims=True)
    return x.astype("float32")


@lru_cache(maxsize=96)
def pitch(key, m):
    options = banks[key][1].split()
    note = min(options, key=lambda k: abs(midi(key, k) - m))
    delta = m - midi(key, note) + (0.085 if key == "harp" else 0)
    x = sample(key, note)
    a = np.arange(0, len(x) - 1, 2 ** (delta / 12))
    i = a.astype(int)
    return (x[i] + (x[i + 1] - x[i]) * (a - i)[:, None]).astype("float32")


def note(key, m, at, dur, gain, pan=0.5, attack=None, release=None):
    if key in ("pno", "harp"):
        a = 0.005
        r = 0.74 if release is None else release
        shift = 0.005
    else:
        a = (0.32 if key == "vn" else 0.23) if attack is None else attack
        r = 0.5 if release is None else release
        shift = 0.75 * a
    y = pitch(key, m)[: round((dur + r + shift) * sr)]
    t = clock[: len(y)]
    env = smooth(t / a) * smooth((t[-1] - t) / r)
    if key not in ("pno", "harp"):
        env *= 0.81 + 0.22 * sin(pi * t / t[-1]) + 0.047 * sin(4 * t + at)
    add(
        {
            "pno": "pno",
            "harp": "harp",
            "vn": "strings",
            "vc": "strings",
            "horn": "air",
            "fl": "air",
        }[key],
        at - shift,
        y * (env * gain)[:, None],
        pan,
    )


def glass(at, midi_note, a=.07, pan=.55, size=1., shift=0.):
    t=tbase(3.21*size)
    f=hz(midi_note)
    w=t+.13*shift*(1-np.exp(-t*7.7))
    y=np.zeros_like(t)
    for i,rate in enumerate([1.,2.006,2.973,4.217,5.87]):
        y+=sin(tau*f*w*rate)*exp_env(t,.004+.001*i,size*(.58-.116*i))/(1+i*1.91)
    add("world",at,a*y,pan)

def brush(at,dur,amp,pan=.54,low=460,high=3500):
    t=tbase(dur)
    y=noise(t,low,high)
    add("shore",at,amp*y*(sin(pi*t/dur)**2.4)*(.83+.17*sin(58*t)),pan)

def ripple(at,gain):
    t=tbase(.96)
    y=sin(tau*(592*t+63*(1-np.exp(-t*15.3))))*exp_env(t,.0009,.055)
    y+=.56*sin(tau*(1350*t+.62*(1-np.exp(-t*94.))))*exp_env(t,.0007,.112)
    y+=.22*noise(t,2300,6400)*exp_env(t,.0007,.011)
    y+=.68*sin(236*t*tau)*exp_env(t,.005,.056)
    add("world",at,y*gain,.436)
    glass(at+.018,88,.045,.58,.75)

def pad(at,bass,notes,dur,vol):
    note("vc",bass,at,dur,.038*vol,.48,.68,.84)
    t=tbase(dur+1.3)
    y=sin(tau*hz(bass-12)*t)+.19*sin(tau*hz(bass)*t+.18*sin(3*t))
    add("low",at,y*.037*vol*smooth(t/.73)*smooth((t[-1]-t)/1.44))
    for j,m in enumerate(notes):
        key="vc" if m<55 else "vn"
        note(key,m,at+.08*j,dur,.0134*vol*(1.-j*.037),.28+j*.15,.83,1.12)

def phrase(at,notes,g=.05,key="pno",pan=.51):
    for i,(delta,m) in enumerate(notes):
        note(key,m,at+delta,2.71,g*(.95+.13*sin(3.7*i)),pan+.096*sin(i*3.86+at))

# The room breathes across the seam. Air, release and the two suspended notes.
brush(.034,1.1,.008,.38,1200,4800)
glass(.48,86,.049,.4,1.53)
phrase(1.48,[(0,62),(1.85,69)],.058)
pad(1.42,50,[57,62,69],4.7,.64)
for at in [3.44,4.39,5.53,6.53,7.39,83.69,84.6,85.53,86.5]:
    for j in [0,1]:
        brush(at+.29*j,.31+.134*j,.0083-.002*j,.74-j*.19,460,3800-j*1200)
        if at<8:
            brush(at-.37+.22*j,.245,.0037,.32,600,3470)
ripple(7.6,.19)
ripple(82.6,.245)
for a,b,notes,dur,g in [
    (8.25,38,[50,57,64,69],3.24,.77),(11.81,35,[50,54,62,69],3.46,.86),
    (15.66,31,[47,54,57,62],4.62,.76),(20.68,33,[45,52,59,64],3.93,.75),
    (24.97,35,[50,54,62,66],3.55,.93),(28.72,31,[50,57,59,66],2.65,.91),
    (31.77,38,[50,54,57,64],3.2,.96),(35.38,40,[47,55,59,66],3.14,.92),
    (38.87,42,[49,57,61,64],2.64,.94),(41.97,43,[50,55,59,62],3.81,1.31),
    (46.09,45,[52,57,62,64],2.98,1.29),(49.18,42,[49,57,61,66],1.29,.94),
    (52.19,35,[47,54,62,69],3.34,.9),(55.76,31,[50,54,59,62],2.58,.85),
    (58.66,33,[45,52,59,64],2.56,.84),(61.64,38,[57,64],2.51,.64),
    (66.14,38,[50,57,64,69],3.68,1.03),(70.23,31,[50,55,62,66],3.02,.92),
    (73.63,35,[47,54,62,69],3.15,.82),(77.13,33,[45,52,59,62],3.72,.69),
    (83.05,38,[50,57,62,66],3.38,.66)]:
    pad(a,b,notes,dur,g)

glass(9.71,88,.018,.58,2.33,-.026)
phrase(10.27,[(0,52),(1.51,57),(2.51,62),(5.47,47),(8.44,54)],.053)
phrase(14.,[(0,38),(1.47,45),(4.5,50),(6.37,52)],.051,"harp")
note("fl",76,15.34,2.61,.012,.67,.67)
glass(19.73,78,.065,.63,.61,.31)
brush(18.9,1.38,.0056,.71,250,1380)
for i in range(32):
    m=[78,81,76,74,71,69,66,74][i%8]
    glass(23.61+.102*i+rng.uniform(-.031,.031),m,.029 if i%7==0 else .009,
          .5+.37*sin(i*.614),.49+.04*(i%4))
phrase(25.47,[(0,59),(1.5,66),(2.96,74),(4.5,69)],.047)
note("fl",78,26.62,2.45,.013,.66,.42)
brush(28.4,3.8,.0051,.54,440,2310)
for i in range(18):
    m=[62,69,76,73,69,66,64,71,78,76,74,71,66,73,76,69,66,64][i]
    note("harp",m,31.28+i*.58,1.6,.042 if i%3==0 else .026,.44+.216*sin(i*.81))
    if i%2==0:
        note("vc",m-24,31.27+i*.58,.64,.015,.47,.14,.51)
for i in range(12):
    brush(36.2+i*.187,.36,.004+.002*sin(i*.7),.28+i*.038,425,1260)
brush(36.81,1.52,.0124,.61,190,1140)


# The field turns, with the largest statement of the theme.
for key,octave,gain,pan in [("vn",12,.019,.3),("horn",0,.023,.59),("fl",12,.012,.67)]:
    for m,at,length in [(50,41.53,1.58),(57,43.32,2.38),(64,46.01,2.07),(61,48.42,1.17)]:
        note(key,m+octave,at,length,gain,pan,.51,.73)
phrase(41.55,[(0,50),(1.72,57),(4.43,64),(5.56,69),(6.62,76)],.058)
phrase(43.19,[(0,50),(.69,55),(1.38,62),(2.07,71),(2.76,69),(4.14,64)],.035,"harp",.32)
brush(41.48,4.78,.008,.45,196,1200)
brush(50.6,.59,.009,.48,739,2450)
glass(51.24,76,.033,.41,.69,-.02)
phrase(52.31,[(0,50),(1.78,57),(3.44,64),(5.7,66),(7.22,57)],.055)
note("vc",50,53.,1.53,.022,.49,.5)
for j in range(10):
    at=52.37+.425*j
    glass(at,[81,76,78,83,74][j%5],.012+.006*sin(2*j),.49+.32*sin(2*j),.33,.012)
    brush(at,.22,.0043,.58+.19*sin(2*j),1200,4800)
brush(57.84,3.8,.0087,.44,179,1280)
t=tbase(4.44)
for side,pan in [(-1,.426),(1,.574)]:
    phi=hz(62)*(t+side*.64*(t-t*t/4.44+t**3/(3*4.44**2)))
    env=smooth(t/1.53)*smooth((4.44-t)/.83)
    add("world",61.03,.024*env*sin(tau*phi),pan)
brush(60.56,4.57,.0047,.54,950,4100)
glass(63.42,76,.027,.52,1.25,-.078)
brush(65.81,2.95,.009,.41,260,850)
brush(67.37,2.34,.0115,.57,128,1120)
brush(68.51,1.73,.014,.45,244,2170)
brush(69.71,2.07,.009,.61,240,1260)
note("fl",69,67.63,2.58,.013,.32,.94)
note("vn",76,69.49,2.19,.014,.66,.85)
phrase(66.29,[(0,38),(1.4,50),(2.83,57),(4.12,66)],.037,"harp")
glass(72.35,86,.034,.59,1.69)
phrase(73.32,[(0,57),(1.56,66),(3.11,69)],.036,"harp")
for j in range(5):
    brush(73.16+1.53*j,1.43-.22*j,.005,.61-.04*j,420,2100+j*222)
phrase(78.05,[(0,62),(1.85,69)],.062)
phrase(83.09,[(0,76),(1.54,69),(3.03,62)],.047)
glass(86.14,74,.029,.53,1.64)
brush(88.25,1.55,.006,.42,700,3900)

# Damped chamber impulse, different early arrivals at each ear.
dry=np.zeros((N,2))
send=np.zeros_like(dry)
for key,fc,amount in [("pno",4220,.29),("harp",6400,.31),("strings",4460,.38),
                       ("air",4650,.42),("low",340,.06),("shore",8100,.18),("world",9700,.29)]:
    y=filt(buses.pop(key),fc)
    dry+=y
    send+=amount*y
depth=smooth((clock-7.9)/6.7)*smooth((81.7-clock)/7.6)
wet=np.zeros_like(dry)
for j in [0,1]:
    t=tbase(3.83)
    ir=noise(t,150,5600)*exp_env(t,.072,.605)*smooth((t-.019)/.073)
    ir/=np.linalg.norm(ir)
    for k in range(6):
        ir[int(sr*(.018+k*.018+.002*j))]+=.21/(k+1)**.79
    wet[:,j]=signal.oaconvolve(.73*send[:,j]+.27*send[:,1-j],ir)[:N]
mix=dry+wet*(.61+.84*depth)[:,None]
mix=filt(mix,31,"highpass")
sub=filt(mix,119)
mix+=sub.mean(axis=1,keepdims=True)-sub
for at,length,amount in [(7.49,.136,.74),(51.64,.41,.91),(65.39,.38,.993),(82.4,.194,.76)]:
    mix*=(1-amount*np.exp(-((clock-at)/length)**4))[:,None]
mix*=smooth(clock/.09)[:,None]*smooth((90-clock)/.73)[:,None]
for j in [0,1]:
    air=noise(clock,216,2900)
    mix[:,j]+=.00048*air
# Gentle shared stereo dynamics, leave space above the two taps.
power=np.sqrt(ndimage.uniform_filter1d(np.mean(mix*mix,axis=1),int(.63*sr)).clip(1.e-10))
mix*=((.052/(power+.027))**.45)[:,None]
mix=np.tanh(2.94*mix)
mix=.821*mix/np.max(np.abs(mix))
print("L/R correlation",np.corrcoef(mix.T)[0,1],"RMS dBFS",20*np.log10(np.std(mix)))
write("score.wav",sr,mix.astype("float32"))

