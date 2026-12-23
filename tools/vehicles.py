"""Build the mono vehicle bank from the CC0 Freesound recordings in docs/AUDIO.md.

Usage: python tools/vehicles.py path/to/recordings
Name each high quality MP3 preview after its numeric sound ID, e.g. 865228.mp3.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy import signal


root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'src/audio'
rate = 32000
pad = rate // 16
parts, index = [], {}


def cut(sound, start, duration, low, high):
    data = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(duration),
        '-i', str(root / f'{sound}.mp3'), '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'])
    x = np.frombuffer(data, '<f4')
    if len(x) < rate * (duration - .002):
        raise ValueError(f'Short recording {sound}')
    return signal.sosfiltfilt(signal.butter(4, [low, high], 'bandpass', fs=rate, output='sos'), x)


def level(x):
    return x / np.std(x)


def store(name, x, loop=True):
    # Pad with copies of the seam so MP3 pre-echo and sample-rate conversion
    # never encounter a hard edge in the region we play.
    x = .82 * np.tanh(.128 * level(x) / .82)
    index[name] = [(sum(map(len, parts)) + pad) / rate, len(x) / rate]
    parts.append(np.pad(x, pad, mode='wrap' if loop else 'constant'))


def bed(name, x, overlap=.22, search=.12):
    # Choose the most correlated pair of windows near the requested length.
    # Keep the combustion cycle in phase through the crossfade.
    n = round(overlap * rate)
    end = len(x) - n - round(search * rate)
    head, tail = x[:n], x[end:]
    energy = np.cumsum(np.r_[0, tail**2])
    corr = signal.correlate(tail, head, 'valid', method='fft')
    corr /= np.sqrt((energy[n:] - energy[:-n]) * (head @ head))
    i = np.argmax(corr)
    a = np.sin(np.linspace(0, np.pi/2, n))**2
    # Preserve energy for uncorrelated textures, avoid a bump for tonal ones.
    mix = (1-a) * tail[i:i+n] + a * head
    mix /= np.sqrt(1 - 2 * (1-corr[i]) * a * (1-a))
    store(name, np.r_[mix, x[n:end+i]])


def hit(name, x, fade):
    x[:96] *= np.linspace(0, 1, 96)
    n = round(fade * rate)
    x[-n:] *= np.linspace(1, 0, n)**2
    store(name, x, False)


# Stabilise the fundamental during the short held rev. The recording keeps
# the intake and valvetrain detail while the game controls the pitch.
rev = cut(865222, 53.52, .77, 55, 8800)
fundamental = signal.sosfiltfilt(signal.butter(3, [115, 142], 'bandpass', fs=rate, output='sos'), rev)
cycles = np.unwrap(np.angle(signal.hilbert(fundamental))) / (2*np.pi)
steady = np.interp(np.arange(cycles[0]+7, cycles[-1]-6, 130/rate), cycles, rev)
bed('pull', steady, .09, .05)
bed('idle', cut(865228, 10.7, 3.9, 34, 7200))
bed('diesel', cut(435656, 14.4, 4.1, 36, 6800))
bed('haul', cut(405085, 8.11, 3.45, 65, 6200))
bed('bike', cut(148868, 5.16, .82, 45, 7100), .13, .08)
bed('prop', cut(403316, 7.55, 1.9, 60, 5500), .16)
bed('heli', cut(348991, 12.2, 4.2, 66, 940))
bed('steam', cut(470646, 70.2, 4.2, 74, 7800))
bed('marine', cut(690161, 34.2, 3.9, 66, 8100))
bed('wash', cut(371169, 30.1, 5.1, 140, 10800))
bed('road', cut(685233, 32.4, 4.8, 65, 7900))
bed('grit', cut(390798, .4, 4.2, 168, 8800))
bed('scrub', cut(104026, .34, .68, 390, 5250), .09, .045)
hit('starter', cut(50898, .277, 1.2, 51, 7100), .4)
hit('crank', cut(435656, 1.47, 1.52, 44, 7200), .4)
hit('brake', cut(504865, 0, .82, 305, 7400), .48)

subprocess.run([
    'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-',
    '-b:a', '128k', str(out / 'vehicles.mp3')], input=np.concatenate(parts).astype('<f4').tobytes(), check=True)
(out / 'vehicles.json').write_text(json.dumps(index, indent=2) + '\n')
