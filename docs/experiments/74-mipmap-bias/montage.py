import sys
from PIL import Image, ImageDraw
d, label, out = sys.argv[1], sys.argv[2], sys.argv[3]
bs = sys.argv[4].split(',')
ims = [Image.open(f'{d}/crop_{label}_b{b}.png') for b in bs]
w, h = ims[0].size
m = Image.new('RGB', (w, (h + 18) * len(ims)), 'white'); dr = ImageDraw.Draw(m)
for i, (b, im) in enumerate(zip(bs, ims)):
    m.paste(im, (0, i * (h + 18) + 18)); dr.text((4, i * (h + 18) + 3), f'bias {b}', fill='black')
m.save(out)
