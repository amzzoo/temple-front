"""远景人物图集的半解析度版（amzzoo/temple#481 第 1 项后半）。

从 public/models/ 里两张完整的图集（96 像素一格；原来的人物 3072×3552、V4.1 3072×2784）做出一半解析度的版本
（48 像素一格，宽高各一半），给前台画质选项"远景人物图集：一半"用，首访少下载。

- 每一格单独缩小（Pillow LANCZOS；RGBA 照预乘透明度缩），格子之间不会互相渗色。
- 存成有损 WebP：quality 90、method 6；透明度无损（alpha_quality 100），
  不用 exact：透明的地方让编码器整理（看得到的像素误差一样，exact 多 6–7 万字节）。
- 同样的输入、同样的 Pillow / libwebp 版本，输出逐字节相同。

执行（Windows，Python 3.12 + Pillow）：
  python -I -X utf8 scripts/half-atlas.py   （-I 会忽略 PYTHONUTF8，所以用 -X utf8）
"""
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'models'
CELL = 96
FILES = ['monk-impostor-atlas.webp', 'monk2-impostor-atlas.webp']


def half(src: pathlib.Path, dst: pathlib.Path) -> None:
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    if w % CELL or h % CELL:
        sys.exit(f'{src.name}: {w}×{h} 不是 {CELL} 像素一格')
    small = CELL // 2
    out = Image.new('RGBA', (w // 2, h // 2), (0, 0, 0, 0))
    for y in range(0, h, CELL):
        for x in range(0, w, CELL):
            cell = im.crop((x, y, x + CELL, y + CELL))
            out.paste(cell.resize((small, small), Image.LANCZOS), (x // 2, y // 2))
    out.save(dst, 'WEBP', quality=90, method=6, alpha_quality=100)
    print(f'{dst.name}: {out.size[0]}×{out.size[1]}, {src.stat().st_size:,} → {dst.stat().st_size:,} 字节')


if __name__ == '__main__':
    for name in FILES:
        half(ROOT / name, ROOT / name.replace('.webp', '-half.webp'))
