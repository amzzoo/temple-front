"""把人际鞠躬（历史 11 号「合掌鞠躬 和尚那样的.001」）加进 V4.1 人物（monk2-*）的 VAT 和远景图集（amzzoo/temple#168）。

维护者 2026-12-03 20:54 UTC 决定：两款人物的人际鞠躬都用 11 号合掌鞠躬。原来的人物 VAT 第 40–73 帧本来就是 11 号
（交接包 monk-bake-config.json 的 bow；前端以前叫它 worship），所以那边只改名字。V4.1 没有这段，它自己的 worship
是合掌、只低头约 20°（头部下降 0.08 个身高；11 号是 0.46，弯腰约 90°）。V4.1 的 GLB、骨架和烘焙程序也不在 GitHub 上
（见 public/models/README.md），没法照它自己的骨架重定向，所以这里是这样做的：

- 身体（髋、脊椎、颈、头、腿）：用原来人物的骨架和 11 号动作。V4.1 的起始姿势（第 49 帧，双手垂在两侧，walk / worship /
  incense 都从这里开始）按包围盒对齐到 11 号第 0 帧。每个顶点取最近 8 个原来人物顶点的蒙皮权重（手指并进手掌），
  再把每根骨头相对第 0 帧的世界旋转，套在对齐后的 V4.1 关节位置上（FK：只转不缩放，所以不会被拉歪），做线性蒙皮。
- 手臂：用 V4.1 自己 worship 里的合掌（它自己的骨架烘出来、维护者验收过 V4.1），换成相对胸口的坐标，
  再放到上面算出来的胸口位置（胸口 = 11 号的 Spine2）。两段都是 5 秒，合掌的时间段也对得上。
  哪些顶点算手臂只看 V4.1 自己的动作：相对胸口会动、在世界里也动超过 8 公分的才算（腿、躯干、头颈不算），边界平滑过渡。
- 49 帧、5 秒、首帧 = V4.1 起始姿势（和其他 V4.1 动作一样）；图集每个角度 8 格，取样在 s/7（含首尾，和其他 V4.1 动作一样），
  投影、光照、2 倍超采样都照交接包 bake_monk.py（用 V4.1 现有的 worship / rise 格子比过，逐格最小误差 0.01–0.04）。

只追加，不改原有的任何一帧、任何一格：
1. 检查输入的杂凑：交接包 GLB、现在发布的 V4.1 VAT 前 1,324 行、图集前 2,784 行的像素；
2. 算 49 帧，写回 monk2-vat.bin（+196 行）和 monk2-impostor-atlas.webp（无损 WebP，exact、quality 100、method 6；+4 行）；
3. 更新 monk2-manifest.json 和 public/scene3d/monk-variants.js 的 MONK2；
之后跑 scripts/half-atlas.py 产生一半解析度的那张。

交接包：私有仓库 amzzoo/temple 的固定提交 4bffca60 `experiments/temple-prototype/monk-handoff-v6.7.28`
（git archive 出来；用到 tools/bake_monk.py 和 assets/monk-1000mesh.glb）。

执行（Windows，Python 3.12 + numpy + scipy + numba + Pillow）：
  python -I -X utf8 scripts/v41-bow-assets.py <monk-handoff-v6.7.28 的目录>
  python -I -X utf8 scripts/half-atlas.py
"""
import argparse
import hashlib
import json
import math
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODELS = ROOT / 'public' / 'models'
SRC = '合掌鞠躬 和尚那样的.001'
WIDTH, RPF, VERTS, OLD_ROWS, OLD_HEIGHT, CELL, COLS = 1024, 4, 1580, 1324, 2784, 96, 32
REST, OWN, FRAMES, SECONDS, ATLAS_FRAMES = 49, 49, 49, 5.0, 8  # V4.1 起始姿势 = worship 第一帧；worship 49–97
SHA = {
    'glb': 'c15aa662c1b43271c216da162b6527a5748fb5de20a9c27750e3e805e136e784',
    'vat': '97af55a46399f2770d5477a835942ece5c168b18a3b7dfc04ad522ee00287d00',  # 发布的 V4.1 VAT（amzzoo/temple#354）
    'atlas_pixels': 'ea25ab90f3c868108e5c660e3a8bc06e5f4bcb7f2b5d4e5de83dc678b8d161fd',  # 图集前 2,784 行解开后的 RGBA
}
sha = lambda b: hashlib.sha256(b).hexdigest()
smooth = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))


def kabsch(a, b, keep=.6):
    """a → b 的刚体变换；用对得最好的 60% 再算三次（胸口靠近手臂的袍子会跟着手臂动）。"""
    def fit(a, b):
        ca, cb = a.mean(0), b.mean(0)
        u, _, vt = np.linalg.svd((a - ca).T @ (b - cb))
        r = vt.T @ np.diag([1, 1, np.sign(np.linalg.det(vt.T @ u.T))]) @ u.T
        return r, cb - r @ ca
    r, t = fit(a, b)
    for _ in range(3):
        e = np.linalg.norm(a @ r.T + t - b, axis=1)
        sel = e <= np.quantile(e, keep)
        r, t = fit(a[sel], b[sel])
    return r, t


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('handoff', type=pathlib.Path)
    a = ap.parse_args()
    glb = a.handoff / 'assets' / 'monk-1000mesh.glb'
    assert sha(glb.read_bytes()) == SHA['glb'], '交接包 GLB'
    sys.path.insert(0, str(a.handoff / 'tools'))
    from bake_monk import Model, raster

    vat_bytes = (MODELS / 'monk2-vat.bin').read_bytes()
    old_bytes = vat_bytes[:OLD_ROWS * WIDTH * 8]
    assert sha(old_bytes) == SHA['vat'], 'V4.1 VAT 前 1,324 行'
    atlas_old = Image.open(MODELS / 'monk2-impostor-atlas.webp').convert('RGBA').crop((0, 0, COLS * CELL, OLD_HEIGHT))
    assert sha(atlas_old.tobytes()) == SHA['atlas_pixels'], 'V4.1 图集前 2,784 行'
    raw2 = np.frombuffer(old_bytes, dtype='<f2').reshape(OLD_ROWS, WIDTH, 4)

    def v41(f):
        r = raw2[f * RPF:(f + 1) * RPF].reshape(-1, 4)[:2 * VERTS]
        return r[0::2, :3].astype(np.float64), r[1::2, :3].astype(np.float64)

    # ---- 原来人物的骨架、11 号动作
    m = Model(str(glb))
    names = [m.g['nodes'][i]['name'].split(':')[-1] for i in m.joints]

    def world(t):
        d = {k: v.copy() for k, v in m.defaults.items()}
        for i, k, typ, ts, vs in m.channels[SRC]:
            j = max(0, min(int(np.searchsorted(ts, t, side='right') - 1), len(ts) - 1))
            v = vs[j].astype(float)
            if typ == 'LINEAR' and j + 1 < len(ts):
                f = float(np.clip((t - ts[j]) / (ts[j + 1] - ts[j]), 0, 1))
                b = vs[j + 1].astype(float)
                if k == 'rotation':
                    dot = np.dot(v, b)
                    if dot < 0: b, dot = -b, -dot
                    if dot < .9995:
                        th = np.arccos(min(1, dot)); v = (np.sin((1 - f) * th) * v + np.sin(f * th) * b) / np.sin(th)
                    else: v = (1 - f) * v + f * b
                else: v = (1 - f) * v + f * b
            d[k][i] = v
        local = np.tile(np.eye(4), (len(m.parents), 1, 1))
        local[:, :3, :3] = Rotation.from_quat(d['rotation']).as_matrix() * d['scale'][:, None, :]
        local[:, :3, 3] = d['translation']
        w = {}
        def get(i):
            if i not in w: w[i] = local[i] if m.parents[i] == -1 else get(m.parents[i]) @ local[i]
            return w[i]
        return np.stack([get(i) for i in m.joints])

    fold = np.array([names.index('LeftHand' if n.startswith('Left') else 'RightHand') if 'Hand' in n and n not in ('LeftHand', 'RightHand') else k
                     for k, n in enumerate(names)])
    jpar = []
    for i in m.joints:
        p = m.parents[i]
        while p != -1 and p not in m.joints: p = m.parents[p]
        jpar.append(m.joints.index(p) if p != -1 else -1)
    W0 = world(0.0)
    B0 = np.sum((W0 @ m.ibm)[m.j] * m.w[:, :, None, None], axis=1)
    p0 = np.einsum('nij,nj->ni', B0[:, :3, :3], m.pos) + B0[:, :3, 3]
    n0 = np.einsum('nij,nj->ni', B0[:, :3, :3], m.norm); n0 /= np.linalg.norm(n0, axis=1, keepdims=True)
    J1 = W0[:, :3, 3]
    w1 = np.zeros((len(m.pos), len(names)))
    for c in range(m.j.shape[1]): np.add.at(w1, (np.arange(len(m.pos)), fold[m.j[:, c]]), m.w[:, c])

    # ---- 对齐、转移权重
    q0, qn0 = v41(REST)
    lo1, hi1, lo2, hi2 = p0.min(0), p0.max(0), q0.min(0), q0.max(0)
    s = (hi2 - lo2) / (hi1 - lo1)
    def align(x):
        y = (x - (lo1 + hi1) / 2) * s + (lo2 + hi2) / 2
        y[..., 1] = (x[..., 1] - lo1[1]) * s[1] + lo2[1]  # 脚底对齐地面
        return y
    na = n0 / s; na /= np.linalg.norm(na, axis=1, keepdims=True)
    dist, nb = cKDTree(align(p0)).query(q0, 8)
    ok = np.einsum('nkc,nc->nk', na[nb], qn0) > -0.2  # 法线相反的（手臂内侧对躯干）不取
    wt = np.where(ok, 1 / np.maximum(dist, 1e-4) ** 2, 0); wt[~ok.any(1), 0] = 1
    w2 = np.einsum('nk,nkj->nj', wt / wt.sum(1, keepdims=True), w1[nb])
    J4, uniform = align(J1), float(np.cbrt(np.prod(s)))
    ch, sp1, nk, hd = (names.index(n) for n in ('Spine2', 'Spine1', 'Neck', 'Head'))
    arm = [k for k, n in enumerate(names) if any(x in n for x in ('Shoulder', 'Arm', 'Hand'))]
    wb = w2.copy(); wb[:, ch] += wb[:, arm].sum(1); wb[:, arm] = 0  # 身体这条路：手臂先跟胸口一起动

    def body(t):
        wt_ = world(t)
        d = np.einsum('jab,jbc->jac', wt_[:, :3, :3], np.linalg.inv(W0[:, :3, :3]))
        p = np.zeros_like(J4)
        for k in range(len(names)):
            pk = jpar[k]
            p[k] = J4[k] + uniform * (wt_[k, :3, 3] - J1[k]) if pk < 0 else p[pk] + d[pk] @ (J4[k] - J4[pk])
        v = np.einsum('nj,nja->na', wb, np.einsum('jab,njb->nja', d, q0[:, None, :] - J4[None]) + p[None])
        n = np.einsum('nj,nja->na', wb, np.einsum('jab,nb->nja', d, qn0))
        return v, n, d[ch], p[ch] - d[ch] @ J4[ch]

    # ---- V4.1 自己的合掌（worship）：胸口的刚体变换、哪些顶点是手臂
    own = [v41(OWN + f) for f in range(FRAMES)]
    chest = np.where(np.isin(w2.argmax(1), [ch, sp1, nk]))[0]
    cf = [kabsch(q0[chest], own[f][0][chest]) for f in range(FRAMES)]
    rel = np.max([np.linalg.norm((own[f][0] - cf[f][1]) @ cf[f][0] - q0, axis=1) for f in range(FRAMES)], axis=0)
    moved = np.max([np.linalg.norm(own[f][0] - q0, axis=1) for f in range(FRAMES)], axis=0)
    alpha = (smooth(rel, .004, .02) * smooth(moved, .08, .15) * (1 - smooth(w2[:, [nk, hd]].sum(1), .3, .6)))[:, None]

    def bow(t):
        vb, nbody, rb, tb = body(t)
        f = (FRAMES - 1) * t / SECONDS; i = int(f); j = min(i + 1, FRAMES - 1); u = f - i
        qf = (1 - u) * own[i][0] + u * own[j][0]; nf = (1 - u) * own[i][1] + u * own[j][1]
        rc, tc = kabsch(q0[chest], qf[chest])
        v = (1 - alpha) * vb + alpha * (((qf - tc) @ rc) @ rb.T + tb)
        n = (1 - alpha) * nbody + alpha * ((nf @ rc) @ rb.T)
        return v, n / np.linalg.norm(n, axis=1, keepdims=True)

    frames = [bow(SECONDS * f / (FRAMES - 1)) for f in range(FRAMES)]
    pos = np.array([p for p, _ in frames])
    feet = q0[:, 1] < lo2[1] + .03 * (hi2 - lo2)[1]
    head0 = q0[:, 1] > hi2[1] - .12 * (hi2 - lo2)[1]
    drop = (q0[head0, 1].mean() - pos[:, head0, 1].mean(1)).max() / (hi2 - lo2)[1]
    print(f'手臂顶点 {int((alpha > .5).sum())}、过渡 {int(((alpha > .02) & (alpha < .98)).sum())}；脚底最大位移 {np.abs(pos[:, feet] - q0[feet]).max():.4f}；'
          f'最低 y {pos[..., 1].min():.4f}；头部最低下降 {drop:.3f} 个身高；末帧离起始姿势 {np.abs(pos[-1] - q0).max():.4f}')

    # ---- VAT：每帧 4 行，第 2i 格位置、第 2i+1 格法线（w = 0）
    new = np.zeros((FRAMES, RPF * WIDTH, 4), dtype='<f2')
    for f, (p, n) in enumerate(frames):
        new[f, 0:2 * VERTS:2, :3] = p; new[f, 1:2 * VERTS:2, :3] = n
    (MODELS / 'monk2-vat.bin').write_bytes(old_bytes + new.tobytes())

    # ---- 图集：第 928 格起（第 29 行起 4 行），每个角度 8 格，取样 s/7
    uv = np.frombuffer((MODELS / 'monk2-uv.bin').read_bytes(), dtype='<f4').reshape(-1, 2).astype(np.float64)
    idx = np.frombuffer((MODELS / 'monk2-index.bin').read_bytes(), dtype='<u2').astype(np.int64)
    tex = np.array(Image.open(MODELS / 'monk2-color.jpg').convert('RGB'))
    manifest = json.loads((MODELS / 'monk2-manifest.json').read_text(encoding='utf8'))
    clips = [c for c in manifest['vat']['clips'] if c['name'] != 'bow']
    offset = clips[-1]['offset'] + 16 * clips[-1]['atlasFrames']
    start = sum(c['frames'] for c in clips)
    assert offset == OLD_HEIGHT // CELL * COLS and start == OLD_ROWS // RPF
    rows = (offset + 16 * ATLAS_FRAMES) // COLS
    atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0)); atlas.paste(atlas_old, (0, 0))
    clipped = 0
    for sample in range(ATLAS_FRAMES):
        f = (FRAMES - 1) * sample / (ATLAS_FRAMES - 1); i = int(f); j = min(i + 1, FRAMES - 1); u = f - i
        p = (1 - u) * frames[i][0] + u * frames[j][0]
        n = (1 - u) * frames[i][1] + u * frames[j][1]; n /= np.linalg.norm(n, axis=1, keepdims=True)
        for ei, deg in enumerate((10, 40)):
            phi = math.radians(deg)
            for ai in range(8):
                theta = math.pi * ai / 4
                right = np.array([math.cos(theta), 0, -math.sin(theta)])
                up = np.array([-math.sin(theta) * math.sin(phi), math.cos(phi), -math.cos(theta) * math.sin(phi)])
                xy = np.column_stack((48 + 75 * (p @ right), 84 - 75 * (p @ up)))
                clipped += int(xy.min() < 0 or xy.max() > 96)
                im = Image.fromarray(raster(xy * 2, p @ np.cross(right, up), uv, n, idx, tex, 192), 'RGBA').resize((96, 96), Image.Resampling.BOX)
                k = offset + (ei * 8 + ai) * ATLAS_FRAMES + sample
                atlas.paste(im, (k % COLS * CELL, k // COLS * CELL))
    out = MODELS / 'monk2-impostor-atlas.webp'
    atlas.save(out, 'WEBP', lossless=True, exact=True, quality=100, method=6)
    assert Image.open(out).convert('RGBA').tobytes() == atlas.tobytes(), 'WebP 解回来逐像素相同'
    print('图集超出格子的格数：', clipped)

    # ---- manifest、MONK2
    clips.append({'name': 'bow', 'start': start, 'frames': FRAMES, 'ms': int(SECONDS * 1000), 'atlasFrames': ATLAS_FRAMES,
                  'oneShot': True, 'legacy': False, 'offset': offset})
    manifest['vat']['clips'] = clips
    manifest['vat']['rows'] = RPF * sum(c['frames'] for c in clips)
    manifest['atlas'].update(height=rows * CELL, rows=rows)
    manifest['clipped_atlas_cells'] = manifest.get('clipped_atlas_cells', 0) + clipped
    for name in ('monk2-vat.bin', 'monk2-impostor-atlas.webp'):
        b = (MODELS / name).read_bytes()
        manifest['files'][name] = {'bytes': len(b), 'sha256': sha(b)}
        print(name, f'{len(b):,} 字节', sha(b))
    (MODELS / 'monk2-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    js = ROOT / 'public' / 'scene3d' / 'monk-variants.js'
    lines = js.read_text(encoding='utf8').split('\n')
    assert lines[1].startswith('export const MONK2 = Object.freeze(')
    lines[1] = 'export const MONK2 = Object.freeze(' + json.dumps({'vat': manifest['vat'], 'atlas': manifest['atlas'], 'prefix': 'monk2'}, separators=(',', ':')) + ');'
    js.write_text('\n'.join(lines), encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
