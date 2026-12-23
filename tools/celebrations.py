"""Build the mono celebration bank from the CC0 recordings in docs/AUDIO.md.

python tools/celebrations.py path/to/numbered/mp3s
"""
import json
import subprocess
import sys
from functools import cache
from pathlib import Path

import numpy as np
from scipy import signal

RATE = 44100
AUDIO = Path(__file__).resolve().parents[1] / 'src/audio'
SOURCES = Path(sys.argv[1])


@cache
def source(key):
    folder = SOURCES if isinstance(key, int) else AUDIO
    pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', folder / f'{key}.mp3',
                                   '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'])
    return np.frombuffer(pcm, '<f4')


def envelope(x, attack, tail):
    a, b = round(attack * RATE), round(tail * RATE)
    x[:a] *= np.sin(np.linspace(0, np.pi/2, a))**2
    x[-b:] *= np.cos(np.linspace(0, np.pi/2, b))**2
    return x


def cut(key, start, length, low=80, high=15500, attack=.003, tail=.055):
    i = round(start * RATE)
    x = source(key)[i:i + round(length * RATE)]
    assert len(x) == round(length * RATE), (key, start, length)
    sos = signal.butter(3, [low, high], 'bandpass', fs=RATE, output='sos')
    x = envelope(signal.sosfiltfilt(sos, x), attack, tail)
    return x / np.max(abs(x))


def mix(*layers):
    # Offset in seconds, relative level and take.
    out = np.zeros(max(round(t * RATE) + len(x) for t, gain, x in layers))
    for t, gain, x in layers:
        i = round(t * RATE)
        out[i:i + len(x)] += gain * x
    return out


def step(material, take):
    return cut('steps', (6 * material + take) * .36, .32, 55)


def brush(i):
    # A breeze beneath two grass scuffs, crossing at the apex of the flick.
    air = cut(871240, .09 + .33*i, .385, 175, 6200, .155, .23)
    lift = cut('steps', i * .36 + .012, .15, 300, 5500, .019)[::-1]
    fall = cut('steps', (i+2) * .36, .24, 180, 6800, .029)
    return mix((0, 1, air), (.013, .21, lift), (.103, .31, fall))


clips = {}
parts = [np.zeros(round(.05 * RATE))]


def add(group, *takes):
    clips[group] = []
    for x in takes:
        # Balance the loudest 80 ms, keeping the transient of a single clap.
        window = round(.08 * RATE)
        power = np.cumsum(np.r_[0, x*x])
        rms = np.sqrt(np.max(power[window:] - power[:-window]) / window)
        x *= min(.155 / rms, .82 / np.max(abs(x)))
        clips[group].append([sum(map(len, parts)), len(x)])
        parts.extend([x, np.zeros(round(.065 * RATE))])


# Individual hands with real room tails. The two whoops have different voices.
add('clap', *(cut(351776, t, .33, 155, 14000) for t in (.052, .743, 1.294, 1.848, 2.878)),
    *(cut(452709, t, .34, 175, 13500) for t in (1.032, 2.035, 3.001)))
add('cheer', cut(557125, .081, .65, 175, 11500), cut(801291, 0, .71, 160, 11800))
add('yip', cut(527361, 2.36, .575, 470, 9700), cut(527361, 2.946, .549, 470, 9700))
add('hoot', cut(558396, .994, .712, 245, 3200, .022, .16),
    cut(558396, 1.75, .55, 245, 3200, .025, .12))
add('peek', cut(558396, .664, .278, 230, 3500), cut(558396, 2.301, .628, 230, 3500, .012, .17))
add('sweep', *(brush(i) for i in range(3)))
add('wing', *(mix((0, .86, brush(i)), (.13, .62, step(6, i)), (.07, .58, brush(i+1)))
              for i in range(2)))
add('tap', *(cut(734612, t, .172, 125, 9800) for t in (.587, .84, 1.348, 1.594)))

# Badger's left and right paws, heel drop and scrabbling claws.
add('chest', *(mix((0, .88, cut('orchestra', 137.5+i*1.25, .415, 50, tail=.16)),
                    (.004, .49, cut(351776, t, .29, 120, 4400)))
               for i, t in enumerate((2.38, 3.325))))
add('stomp', mix((0, .82, step(9, 2)), (.012, .84, cut('orchestra', 140, .75, 43, tail=.32))))
add('dig', *(step(5, i) for i in (0, 1, 3, 4)))
add('heave', cut('orchestra', 68, .57, 50, tail=.18))
add('heel', *(mix((0, 1, cut(386007, t, .31, 60)), (.016, .39, step(1, i)))
              for i, t in enumerate((.622, 3.863))))
add('hop', cut('orchestra', 110.5, .69, tail=.29))
add('heart', cut('orchestra', 114, .94, tail=.41))

# Otter, stag and owl. Leave the valley echo to the performance timeline.
add('drop', *(cut(50623, t, .52, 160, 12500, tail=.13) for t in (.077, 5.356, 7.215, 8.687)))
add('splash', *(step(8, i) for i in (0, 1, 3)))
add('hoof', *(cut(571312, t, .179, 150, 12500, .009, .097) for t in (3.44, 3.69, 4.21, 4.713)))
add('horn', cut('orchestra', 73, .76, 62, tail=.33))
add('call', cut('orchestra', 77, .82, 72, tail=.32))
add('chime', mix((0, 1, cut('orchestra', 107, 1.04, tail=.42)),
                 (.032, .34, cut('orchestra', 114, .96, tail=.43))))

# A small woody crackle for acorns and a rounder, heavier log impact.
add('nut', *(cut(443394, t, .16, 400, 11000, .005, .075) for t in (6.24, 7.35, 7.723)))
add('branch', cut('orchestra', 72, .485, 115, tail=.125))
add('log', *(mix((0, .83, step(4, i)), (.003, 1, cut(571312, t, .172, 110, 7400, .01, .092)))
             for i, t in enumerate((3.44, 3.69, 4.21, 4.713))))
add('fall', mix((0, .52, cut(443394, 7.22, .695, 330, 9400)),
                (.09, .31, brush(1)), (.39, 1, step(4, 4)), (.435, .61, step(0, 2))))

subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
                '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '1', AUDIO / 'celebrations.mp3'],
               input=np.concatenate(parts).astype('<f4').tobytes(), check=True)
rows = [f'  "{group}": {json.dumps(takes)}' for group, takes in clips.items()]
(AUDIO / 'celebrations.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n', encoding='utf8')
