"""Rebuild the step bank from the extracted CC0 packs listed in docs/AUDIO.md."""
from functools import cache
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfilt

sources = Path(sys.argv[1])
rate = 24000
ms = rate // 1000
time = np.arange(360 * ms) / ms
output = Path(__file__).resolve().parents[1] / 'src' / 'audio'


@cache
def read(name):
    path = next(sources.rglob(name))
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path,
                                   '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'])
    return np.frombuffer(raw, '<f4')


def rms(x):
    return np.sqrt(np.mean(x*x))


def layer(name, start, speed, lo, hi, delay=0, length=290):
    """Trim to the actual contact, damp the edges and match layer energy."""
    x = read(name)
    t = time - delay
    y = np.interp((start + t * speed) * ms, np.arange(len(x)), x, left=0, right=0)
    y = sosfilt(butter(2, [lo, hi], 'bandpass', fs=rate, output='sos'), y)
    y *= np.clip(t / 7, 0, 1) * np.clip((length - t) / (length * .43), 0, 1)**2
    return y / rms(y)


def pair(i):
    # Alternate actual left and right recordings, with three pairs per surface.
    foot = 'LR'[i % 2] + str(i // 2 + 1)
    sand = 'Fantozzi-Sand' + foot + '.flac'
    stone = 'Fantozzi-Stone' + foot + '.flac'
    wood = 'wood0' + str(i % 3 + 1) + '.ogg'
    start = [13, 31, 22][i % 3]
    speed = [.96, 1.03, .94, 1.06, .97, 1.02][i]
    # A common padded sole ties the recordings together under the terrain.
    sole = layer(wood, start, 1.2 * speed, 70, 310, length=142)
    heel = layer(stone, 0, .84, 90, 880, length=202)
    scuff = layer(sand, 0, .85, 220, 2300, 12)
    leaves = layer('leaves0' + str(1+i%2) + '.ogg', 7*i, .67*speed, 310, 2400, 19)
    chips = layer('gravel.ogg', [30, 97, 149, 270, 84, 133][i], 1.13*speed, 170, 2600, 8)
    snow = layer('Corsica_S-Walking_on_snow_covered_gravel_%02d.flac' % [5, 8, 9, 10, 12, 16][i],
                 18, 1.11*speed, 120, 1900, 3)
    mud = layer('mud02.ogg', 0, speed*.78, 110, 1550, 15+i*6)
    splash = layer('water_splash-%02d.flac' % (i+1), [164, 145, 36, 38, 35, 267][i],
                   .58*speed, 190, 2950, 11, 320)
    board = layer(wood, start, speed, 61, 1650, 2)
    return {
        'grass': sole*.7 + heel*.32 + leaves*.32 + scuff*.35,
        'dirt': sole*.8 + heel*.65 + chips*.25,
        'gravel': sole*.66 + heel*.45 + chips*.57 + scuff*.19,
        'concrete': sole*.85 + layer(stone, 0, .92, 115, 2250, 2)*.71,
        'wood': board + heel*.38 + scuff*.15,
        'sand': sole*.72 + layer(sand, 0, .76, 95, 1450, 8)*.61,
        'snow': sole*.55 + snow*.8,
        'mud': sole*.72 + snow*.37 + mud*.47 + splash*.13,
        'water': sole*.48 + mud*.37 + splash*.52 + scuff*.23,
        'landing': sole + heel*.6 + layer(wood, start, .82*speed, 60, 550, 40+i*3)*.7 + chips*.23,
    }


takes = [pair(i) for i in range(6)]
bank = []
for ground in takes[0]:
    for take in takes:
        x = take[ground]
        # Round occasional sharp peaks before encoding. Leave 24 ms of silence
        # between takes for the encoder's overlap at slot boundaries.
        x = .67 * np.tanh(x / rms(x) * .13)
        bank.append(x * (.08 / rms(x)) * np.clip((336-time)/24, 0, 1))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1',
                '-i', '-', '-b:a', '80k', output / 'steps.mp3'],
               input=np.concatenate(bank).astype('<f4').tobytes(), check=True)
print(len(bank), 'footfalls', list(takes[0]))
