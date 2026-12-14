"""Optional offline packer. Run with a VSCO-2-CE directory (see docs/AUDIO.md).
The project ships the rendered bank. No Python or network access at runtime.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

source = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / "src/audio"
rate = 32000
files = {p.stem: p for p in source.rglob("*.wav")}
samples, index = [], {}


def group(name, seconds, pitches, names):
    takes, remainder = divmod(len(names), len(pitches))
    assert not remainder and takes
    offset = sum(map(len, samples)) / rate
    index[name] = dict(offset=offset, length=seconds, pitches=pitches, takes=takes)
    for key in names:
        sr, x = wavfile.read(files[key])
        x = x.astype(float)
        if x.ndim == 2:
            x = x.mean(axis=1)
        x = signal.resample_poly(x, rate, sr)
        x = signal.sosfilt(signal.butter(2, 31, fs=rate, btype='highpass', output='sos'), x)
        # Keep the bow and breath attacks. Leave space between slices for MP3 frames.
        n = int(rate * seconds)
        start = max(0, np.argmax(np.abs(x) > .045 * np.max(np.abs(x))) - rate // 125)
        buf = np.zeros(n)
        y = x[start:start+n-int(.08*rate)]
        y[:32] *= np.linspace(0, 1, 32)
        fade = int(min(.22, seconds * .1) * rate)
        y[-fade:] *= np.linspace(1, 0, fade)
        rms = np.sqrt(np.mean(y[:len(y)//1600*1600].reshape(-1, 1600)**2, axis=1))
        buf[:len(y)] = y * min(.84 / np.max(np.abs(y)), .26 / np.max(rms))
        samples.append(buf)


group('bass', 5, [31, 38], [f'BKCtbss_SusNV_{p}_v3_rr1' for p in ('G0','D1')])
group('cello', 5, [36,43,50,57,64], [f'susvib_{p}_v{v}_1' for p,v in zip(('C1','G1','D2','A2','E3'), (3,3,1,1,1))])
group('viola', 5, [55,62,69], [f'ViolaEns_susvib_{p}_v1_1' for p in ('G2','D3','A3')])
group('violin', 5, [62,69,76], [f'VlnEns_susVib_{p}_v2' for p in ('D3','A3','E4')])
group('spiccato', 1, [40,47,53,60.1], [f'spic_{p}_v2_RR{i}' for p in ('E1','B1','F2','C3') for i in (1,2)])
group('horn', 4, [50,57,60], [f'MOHorn_sus_{p}_v3_1' for p in ('D2','A2','C3')])
group('brass', 4, [41,50], [f'tenortbn_sus_{p}_v3_1' for p in ('F1','D2')])
group('harp', 3.5, [37.94,44.93,51.95,58.94,61.95,64.98,68.93],
      [f'KSHarp_{p}_mf' for p in ('D2','A2','E3','B3','D4','F4','A4')])
group('clarinet', 4, [53,62], [f'DCClar_susLong_{p}_v1_rr1_sum' for p in ('F2','D3')])
group('flute', 4, [64,69], [f'LDFlute_susvib_{p}_v1_1' for p in ('E3','A3')])
group('drum', 2, [36], ['BDrumNewhit_v6_rr1_Sum','BDrumNewhit_v5_rr2_Sum'])
group('frame', 1.25, [48], ['EthnicLargeMallet_hit_ff_1','EthnicLargeSticks_hit_f_2'])
group('tenor', 1.25, [48], ['tenor_f_1','tenor_f_2'])
group('snare', .75, [48], ['snare3_f_1','snare3_f_2'])
group('cymbal', 4, [60], ['susCymb1-hit_mp_rr1'])
group('swell', 5, [60], ['susCymb1-cresc-Short_v1'])
group('gong', 5, [60], ['gongHit_mf'])

subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-',
                '-codec:a','libmp3lame','-b:a','96k',str(out/'orchestra.mp3')],
               input=np.concatenate(samples).astype('<f4').tobytes(), check=True)
rows = [f'  "{name}": {json.dumps(data)}' for name, data in index.items()]
(out/'orchestra.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n', encoding='utf8')
