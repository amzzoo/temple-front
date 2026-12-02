"""把 V34 礼拜（一拜 6 秒、48 帧）放进原来人物的 VAT 和远景图集（amzzoo/temple#246、#168）。

来源（都在私有仓库 amzzoo/temple 的 git 里，可以重跑）：
- 采样：experiment/168-worship-v34-handoff 的固定提交 5fa6009 `experiments/temple-prototype/worship_v34_handoff.py`
  （依赖 9a3ed64 的 actions_v33_handoff.py、4bffca60 交接包的 bake_monk.py 和 monk-1000mesh.glb）。
  原预览的 48 帧位置（float16）SHA-256 26c263e5…；首末帧相同。
- 烘焙：#246 分支（feat/168-worship-v34，提交 fa945d2）的 `scripts/bake-v33-actions.py --worship-v34`，
  产出 monk-vat.bin（c600a798…）和 monk-impostor-atlas.png（6cf6370e…）。前 183 帧、图集前 29 行和这里已经发布的逐字节 / 逐像素相同，
  新的 8 行从第 29 行起、脚底锚点第 80 像素（monk-lod.js MONK_ATLAS.lowOrigin）。

这个脚本只做检查和转档，不改任何一帧、任何一格：
1. 两个输入的 SHA-256 对得上；VAT 前 183 帧就是现在发布的那份，183–230 帧的位置杂凑是原预览的 26c263e5…、首末帧相同；
2. 图集前 2784 行和现在发布的图集逐像素相同；
3. （给了 --samples 时）自己重跑采样器得到的 npz 和 VAT 里的帧数值相同（±0 当作相同，见下）；
4. 写出 monk-vat.bin 和无损 WebP（exact，quality 100、method 6），解回来和 PNG 逐像素比过。
之后跑 scripts/half-atlas.py 产生一半解析度的那张。

Windows 上本机重跑采样器（numpy 2.2.6、scipy 1.18.1）：数值和原预览一样，只有 6 个 y = 0 的位置是 +0 而不是 −0，
所以采样器自己的杂凑断言不过（8a4fd522…）。这里用原预览那份（#246 的 VAT），不用本机那份。

执行（Windows，Python 3.12 + numpy + Pillow）：
  python -I -X utf8 scripts/v34-worship-assets.py <#246 的 monk-vat.bin> <#246 的 monk-impostor-atlas.png> [--samples worship-v34.npz]
  python -I -X utf8 scripts/half-atlas.py
"""
import argparse
import hashlib
import io
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'models'
VERTS, WIDTH, OLD_FRAMES, START, FRAMES, OLD_HEIGHT = 1189, 1024, 183, 183, 48, 2784
FRAME_BYTES = 3 * WIDTH * 8
SHA = {
    'vat246': 'c600a798283431c50641a7c3c49410fd7559858c51b9efca68e91b93c38aa541',
    'atlas246': '6cf6370eb4bf619e241272b085123abef93cbc91ffe360b50dc2a4974391ce42',
    'vat183': '644847a4535e5dc88e3b82fd14a8088cd80b1b48534495acf964974352eafb9b',
    'preview': '26c263e5afe752d89a9620448906562888d052c74f5870defc4ddd70c6a3bce9',
}


def sha(b):
    return hashlib.sha256(b).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('vat', type=pathlib.Path)
    ap.add_argument('atlas', type=pathlib.Path)
    ap.add_argument('--samples', type=pathlib.Path)
    a = ap.parse_args()
    vat_bytes, png = a.vat.read_bytes(), a.atlas.read_bytes()
    assert sha(vat_bytes) == SHA['vat246'] and sha(png) == SHA['atlas246']
    assert len(vat_bytes) == (START + FRAMES) * FRAME_BYTES
    published = (ROOT / 'monk-vat.bin').read_bytes()[:OLD_FRAMES * FRAME_BYTES]
    assert sha(published) == SHA['vat183'] == sha(vat_bytes[:OLD_FRAMES * FRAME_BYTES]), '前 183 帧'
    vat = np.frombuffer(vat_bytes, dtype='<f2').reshape(-1, 3 * WIDTH, 4)
    pos = np.ascontiguousarray(vat[START:START + FRAMES, :2 * VERTS:2, :3])
    nrm = np.ascontiguousarray(vat[START:START + FRAMES, 1:2 * VERTS:2, :3])
    assert sha(pos.tobytes()) == SHA['preview'], '原预览的 48 帧'
    assert np.array_equal(vat[START], vat[START + FRAMES - 1]), '首末帧相同'
    print('V34 最低 y：', float(pos[:, :, 1].min()))
    if a.samples:
        with np.load(a.samples) as s:
            p, n = s['worship_p'].astype('<f2'), s['worship_n'].astype('<f2')
        assert np.array_equal(p, pos) and np.array_equal(n, nrm), '本机重跑的采样数值不同'
        print('本机采样：数值相同；位元不同的', int((p.view('<u2') != pos.view('<u2')).sum()), '个是 ±0')

    atlas = Image.open(io.BytesIO(png)).convert('RGBA')
    old = Image.open(ROOT / 'monk-impostor-atlas.webp').convert('RGBA')
    assert atlas.size == (3072, 3552)
    assert old.crop((0, 0, 3072, OLD_HEIGHT)).tobytes() == atlas.crop((0, 0, 3072, OLD_HEIGHT)).tobytes(), '前 29 行'

    (ROOT / 'monk-vat.bin').write_bytes(vat_bytes)
    out = ROOT / 'monk-impostor-atlas.webp'
    atlas.save(out, 'WEBP', lossless=True, exact=True, quality=100, method=6)
    assert Image.open(out).convert('RGBA').tobytes() == atlas.tobytes(), 'WebP 解回来逐像素相同'
    for f in ('monk-vat.bin', 'monk-impostor-atlas.webp'):
        b = (ROOT / f).read_bytes()
        print(f, f'{len(b):,} 字节', sha(b))


if __name__ == '__main__':
    main()
