# Matched capture statistics

All timings are milliseconds. Interval, renderer CPU and GPU cells show median / p95 / p99. Memory values are scene-wide decimal MB for geometry attributes plus indices, and textures. Boot includes the entire game. See [review notes](README.md) for sampling details.

| Configuration | Run | Interval | CPU | GPU | Draws | Triangles | Geometry | Textures | Boot |
|---|---|---|---|---|---:|---:|---:|---:|---:|
| [WebGPU original](original-capture.txt) | 1 | 14.4/21.8/23.6 | 9/11.8/14.7 | 1.507/1.573/1.573 | 403 | 1562164 | 153.19 | 92.76 | 17957 |
| [WebGPU original](original-capture.txt) | 2 | 11.4/18.7/22.1 | 7.2/10.7/12.9 | 1.835/2.032/2.032 | 400 | 1559401 | 153.19 | 92.76 | 17957 |
| [WebGPU new](final-capture.txt) | 1 | 10.3/16.8/20.7 | 6.7/9.4/10.1 | 1.18/1.245/1.245 | 405 | 1610158 | 158.52 | 120.71 | 10677 |
| [WebGPU new](final-capture.txt) | 2 | 11.7/18.6/21.9 | 7.4/9.7/11.2 | 1.114/1.245/1.376 | 402 | 1607403 | 158.52 | 120.71 | 10677 |
| [WebGPU new repeat](profile-capture.txt) | 1 | 7.5/14.5/16.7 | 4.8/6.9/9.9 | 1.507/1.507/1.573 | 402 | 1606745 | 158.19 | 120.68 | 9485 |
| [WebGPU new repeat](profile-capture.txt) | 2 | 6.8/12.6/15 | 4.1/7.3/7.9 | 1.507/1.966/2.032 | 405 | 1610230 | 158.52 | 120.71 | 9485 |
| [WebGPU original repeat](control-capture.txt) | 1 | 6.5/10.9/15.3 | 3.9/5.3/7.2 | 1.114/1.18/1.18 | 400 | 1556977 | 152.82 | 120.68 | 8748 |
| [WebGPU original repeat](control-capture.txt) | 2 | 7.6/12.5/18 | 4.5/8/8.7 | 1.114/1.18/1.18 | 400 | 1557289 | 152.82 | 120.68 | 8748 |
| [Touch original](control-capture.txt) | 1 | 7.4/9.9/14 | 4.2/4.9/6.4 | 0.59/0.59/0.59 | 108 | 474103 | 144.5 | 73.06 | 4516 |
| [Touch original](control-capture.txt) | 2 | 7.9/13.9/15.3 | 4.3/4.6/10.2 | 0.59/0.852/0.852 | 108 | 474103 | 144.5 | 73.06 | 4516 |
| [WebGL2 original](glcontrol-capture.txt) | 1 | 12.1/15/17.2 | 8.2/9.6/10.9 | 1.891/3.407/9.197 | 257 | 1560550 | 153.07 | 120.71 | 31677 |
| [WebGL2 original](glcontrol-capture.txt) | 2 | 12.2/15/23.1 | 8.1/9.2/9.8 | 2.764/5.453/7.713 | 254 | 1557795 | 153.07 | 120.71 | 31677 |
| [WebGL2 new](gl-capture.txt) | 1 | 9.4/13.4/17.1 | 5.9/8.6/11.7 | 2.338/8.349/8.911 | 259 | 1610070 | 158.44 | 120.71 | 22679 |
| [WebGL2 new](gl-capture.txt) | 2 | 9.7/14/21 | 6.2/9.4/11.2 | 2.412/3.424/4.576 | 259 | 1610478 | 158.44 | 120.71 | 22679 |
| [Touch new](touch-capture.txt) | 1 | 6.1/8.8/14.2 | 3.2/4.7/5.1 | 0.59/0.852/0.852 | 109 | 507929 | 149.87 | 73.06 | 9079 |
| [Touch new](touch-capture.txt) | 2 | 4.7/8.2/16.1 | 2.5/4.1/4.4 | 0.852/0.918/0.918 | 109 | 507929 | 149.87 | 73.06 | 9079 |
