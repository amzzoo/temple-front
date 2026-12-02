# temporal 2nd-difference shimmer metric. usage: analyze2.py <dir> label x0,y0,x1,y1 ...
import sys, json, os
from PIL import Image, ImageFilter, ImageChops, ImageStat
import array
d = sys.argv[1]
crops = [(sys.argv[i], tuple(int(v) for v in sys.argv[i + 1].split(','))) for i in range(2, len(sys.argv), 2)]
log = json.load(open(os.path.join(d, 'log.json')))
def lapvar(g):
    k = ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], scale=1, offset=128)
    return ImageStat.Stat(g.filter(k)).var[0]
def px(g): return list(g.tobytes())
print('| bias | 帧时间中位数 ms | ' + ' | '.join(f'{l} 清晰度 | {l} 闪烁 | {l} 闪烁/清晰' for l, _ in crops) + ' |')
for e in log:
    b = e['bias']
    fr = [Image.open(os.path.join(d, f'b{b}_{n}.png')) for n in ('a', 't1', 't2', 't3', 'c')]
    s = fr[0].size[0] / 1100
    row = [str(b), f'{e["median"]:.0f}']
    for label, box0 in crops:
        box = tuple(int(v * s) for v in box0)
        g = [px(f.crop(box).convert('L')) for f in fr]
        n = len(g[0])
        # second difference over 4 equally spaced sub-pixel steps: linear motion cancels, aliasing doesn't
        sd = sum(abs(g[0][i] - 2 * g[1][i] + g[2][i]) + abs(g[1][i] - 2 * g[2][i] + g[3][i]) for i in range(n)) / (2 * n)
        ret = sum(abs(g[0][i] - g[4][i]) for i in range(n)) / n
        lv = lapvar(fr[0].crop(box).convert('L'))
        row += [f'{lv:.0f}', f'{sd:.2f}', f'{sd / (lv ** .5):.3f}']
        if ret > 0.5: row[-1] += f' (回位差 {ret:.2f})'
        fr[0].crop(box).resize(((box[2] - box[0]) * 3 // max(1, int(s)), (box[3] - box[1]) * 3 // max(1, int(s))), Image.NEAREST).save(os.path.join(d, f'crop_{label}_b{b}.png'))
    print('| ' + ' | '.join(row) + ' |')
