"""Make app/front.png: the part of Krishna (chakra arm, raised hand, body edge) that sits IN FRONT
of the clock. Idea from couch-tv's "clock behind the skyline" (github.com/Seagey/couch-tv, MIT).

The cut-out is drawn above #shade/#pool, so the darkening those layers give the wallpaper (and the
average of the breathing glow under them) is baked into its pixels here. Run again whenever the
wallpaper, #shade, #pool or the clock position changes.

  swiftc -O scripts/fgmask.swift -o /tmp/fgmask && /tmp/fgmask app/wallpaper.jpg /tmp/fgmask.png
  ~/.venvs/still-to-film/bin/python -I scripts/make-front.py /tmp/fgmask.png
"""
import sys, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..", "app")
mask_path = sys.argv[1]

wall = np.asarray(Image.open(os.path.join(APP, "wallpaper.jpg")).convert("RGB")).astype(np.float32) / 255
H, W = wall.shape[:2]                       # 2560 x 1440, shown at 1920 x 1080 (x .75)
K = 1920 / W
mask = np.asarray(Image.open(mask_path).convert("L").resize((W, H))).astype(np.float32) / 255

# lyr (1920x1080) coordinates of every image pixel
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
lx, ly = (xs + .5) * K, (ys + .5) * K

def over(base, rgb, a):
    return base * (1 - a[..., None]) + rgb * a[..., None]

# average breathing glow (opacity .12-.62 -> ~.37) and ripple (~.18 at scale ~1.05)
g = np.asarray(Image.open(os.path.join(APP, "glow.png")).convert("RGBA").resize((1920, 1080), Image.BILINEAR)).astype(np.float32) / 255
def sample(img, x, y):
    xi = np.clip(x.astype(int), 0, img.shape[1] - 1); yi = np.clip(y.astype(int), 0, img.shape[0] - 1)
    return img[yi, xi]
s = sample(g, lx, ly); px = over(wall, s[..., :3], s[..., 3] * .37)
rx, ry = 960 + (lx - 960) / 1.05, 518.4 + (ly - 518.4) / 1.05
s = sample(g, rx, ry); px = over(px, s[..., :3], s[..., 3] * .18)

# where those pixels land on the stage: #kb mid state (scale 1.10, translate -5,4; origin 50% 32%)
sx = 960 + 1.10 * (lx - 960 - 5)
sy = 345.6 + 1.10 * (ly - 345.6 + 4)

def ramp(t, stops):
    return np.interp(t, [p for p, _ in stops], [v for _, v in stops])
a1 = ramp(sx / 1920, [(0, .86), (.26, .62), (.46, .16), (.56, 0), (.72, .42), (1, .6)])
a2 = ramp((1080 - sy) / 1080, [(0, .78), (.34, 0), (1, 0)])
a3 = ramp(sy / 1080, [(0, .62), (.2, 0), (1, 0)])
r = np.sqrt(((sx - 490) / 750) ** 2 + ((sy - 530) / 380) ** 2)
a4 = ramp(r, [(0, .62), (.55, .34), (1, 0), (99, 0)])
dark = np.array([6, 5, 4], np.float32) / 255
for a in (a3, a2, a1, a4):                  # shade layers bottom-up, then #pool
    px = over(px, dark, a)

# keep only the part that can cover the clock: stage x 430..690, y 410..600 (the chakra and fist only: right of ~680 the breathing glow is too strong to bake), feathered 40 px
def feather(v, lo, hi, f=40):
    return np.clip((v - lo) / f, 0, 1) * np.clip((hi - v) / f, 0, 1)
alpha = mask * feather(sx, 430, 690, 50) * feather(sy, 410, 600)

ys_, xs_ = np.nonzero(alpha > 0.003)
x0, x1, y0, y1 = xs_.min(), xs_.max() + 1, ys_.min(), ys_.max() + 1
out = np.dstack([px, alpha])[y0:y1, x0:x1]
Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save(os.path.join(APP, "front.png"), optimize=True)
print("front.png  left %.2fpx top %.2fpx width %.2fpx height %.2fpx (lyr coords)" % (x0 * K, y0 * K, (x1 - x0) * K, (y1 - y0) * K))
