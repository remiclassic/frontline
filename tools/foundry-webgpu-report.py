"""Summarize fresh WebGPU results by block. Run from the project root."""
import csv
import json
import statistics as stats
from pathlib import Path

root = Path('docs/warcamp/foundry/v3/webgpu')
variants = ['v2', 'original', 'v3']


def quantile(values, fraction=.5):
    return sorted(values)[int(len(values) * fraction)]


def metrics(block):
    frames, gpu = block['frames'], block['gpu']
    intervals = [b[0] - a[0] for a, b in zip(frames, frames[1:])]
    assert len(gpu) >= 10 and len(frames) >= 160
    expected = 38996 if block['version'] == 'v2' else 37168
    assert all(row[4] == expected for row in frames)
    return [quantile(gpu), stats.mean(gpu), quantile(gpu, .95),
            quantile(intervals), quantile(intervals, .95),
            *[quantile([row[i] for row in frames]) for i in (1, 2, 3)]]


fields = ['GPU median', 'GPU mean', 'GPU p95', 'frame median', 'frame p95',
          'CPU median', 'draws', 'triangles']
def valid(row):
    parts = row.split(',')
    return len(parts)==4 and all(x.strip().isdigit() for x in parts[:2]) and int(parts[0])>100 and int(parts[1])>100

blocks = []
with (root / 'blocks.csv').open('w', newline='') as f:
    out = csv.writer(f)
    out.writerow(['session', 'block', 'view', 'version', 'queries',
                  'graphics MHz', 'memory MHz', *fields])
    for session in ('forward', 'reverse'):
        data = json.loads((root / (session + '.json')).read_text())
        assert data['backend'] == 'WebGPU' and data['canvas'] == [1152, 648]
        assert data['quality'] == 'medium' and data['cloth'] > 0
        assert len(data['blocks']) == 36
        for i, b in enumerate(data['blocks']):
            clocks = [row.split(',') for t, row in data.get('telemetry', [])
                      if b['start'] <= t <= b['end'] and valid(row)]
            rates = [stats.median(int(row[j]) for row in clocks) if clocks else ''
                     for j in (0, 1)]
            out.writerow([session, i + 1, b['view'], b['version'], len(b['gpu']),
                          *rates, *metrics(b)])
            blocks.append(b)
        print(session, data['gpu'], data.get('checks', []))

print('view build blocks queries', *fields, sep=' | ')
for view in ('front', 'street'):
    cases = [b for b in blocks if b['view'] == view]
    for v in variants:
        group = [b for b in cases if b['version'] == v]
        print(view, v, len(group), sum(len(b['gpu']) for b in group),
              *[round(stats.median(c), 4) for c in zip(*map(metrics, group))])
    for baseline in ('v2', 'original'):
        differences = []
        for i in range(0, len(cases), 3):
            means = {b['version']: stats.mean(b['gpu']) for b in cases[i:i+3]}
            assert sorted(means) == sorted(variants)
            differences.append(means['v3'] - means[baseline])
        print('V3 minus', baseline, 'paired GPU mean delta (ms), median and range',
              *[round(fn(differences), 4) for fn in (stats.median, min, max)])


