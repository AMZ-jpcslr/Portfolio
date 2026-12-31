# Turns the baked float maps into the WebP files the page loads, and paints the detail tile.
# Plain Python 3 with numpy and Pillow (not Blender):  python3 pack.py [detail] [light] [ao]
import os
import sys

import numpy as np
from PIL import Image

WORK = os.environ.get('TOWN_WORK', '/mnt/project-files/near-future/blender/')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../site/workshop/model/')
RANGE = 2.0  # lightmaps hold light / RANGE, sRGB encoded; keep in step with src/town.js


def oetf(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def save(arr, name, quality, size=None):
    im = Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8))
    if size and size != im.size[0]:
        im = im.resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT, name)
    im.save(path, 'WEBP', quality=quality, method=6)
    print(f'  {name:22s} {os.path.getsize(path) / 1024:7.1f} KB')


def noise(n, sx, sy, seed):
    """Tileable Gaussian noise with correlation lengths sx, sy (pixels), unit variance."""
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None, :]
    f *= np.exp(-2 * np.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2))
    out = np.real(np.fft.ifft2(f))
    return out / out.std()


def detail(n=1024):
    """R: wood grain along u.  G: brushed metal along u.  B: plaster / felt fibre / patina mottling."""
    v = (np.arange(n) / n)[:, None] * np.ones((1, n))
    k = n / 512
    warp = noise(n, 150 * k, 22 * k, 1) * 0.055 + noise(n, 46 * k, 7 * k, 2) * 0.016
    ph = (v * 9 + warp * 9) % 1.0
    ring = np.exp(-((ph - 0.5) / 0.16) ** 2)                    # darker latewood lines
    ring2 = np.exp(-((((v * 23 + warp * 23 + 0.3) % 1.0) - 0.5) / 0.2) ** 2)
    pores = noise(n, 26 * k, 0.75 * k, 3)
    streak = noise(n, 320 * k, 2.2 * k, 4)
    wood = 0.56 - 0.2 * ring - 0.07 * ring2 + 0.055 * pores + 0.075 * streak + 0.03 * noise(n, 60 * k, 60 * k, 5)
    brush = 0.5 + 0.11 * noise(n, 240 * k, 0.6 * k, 6) + 0.07 * noise(n, 60 * k, 0.45 * k, 7) + 0.045 * noise(n, 20 * k, 20 * k, 8)
    scratch = noise(n, 90 * k, 0.5 * k, 9)
    brush -= 0.12 * np.clip(scratch - 2.2, 0, 1)
    fib = sum(noise(n, a * k, b * k, 10 + i) for i, (a, b) in enumerate(((5, 0.6), (0.6, 5), (3.5, 0.8), (0.8, 3.5)))) / 2.0
    mott = 0.5 + 0.13 * noise(n, 34 * k, 34 * k, 20) + 0.08 * noise(n, 9 * k, 9 * k, 21) + 0.075 * fib + 0.05 * noise(n, 0.7 * k, 0.7 * k, 22)
    return np.stack([wood, brush, mott], -1)


def dilate(a, mask, rounds=6):
    """Spread baked texels into the empty gutters so filtering never pulls in black."""
    a = a.copy(); m = mask.copy()
    for _ in range(rounds):
        acc = np.zeros_like(a); cnt = np.zeros(m.shape, 'f')
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            acc += np.roll(a * m[..., None], (dy, dx), (0, 1)); cnt += np.roll(m, (dy, dx), (0, 1))
        fill = (~m.astype(bool)) & (cnt > 0)
        a[fill] = acc[fill] / cnt[fill][:, None]
        m = np.where(fill, 1.0, m).astype('f')
    return a


def blur(a, s):
    r = int(s * 3 + 1); k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        a = sum(w * np.roll(a, i - r, ax) for i, w in enumerate(k))
    return a


def load(name):
    """Baked map (rows flipped to image order): colour with the gutters filled from the charts."""
    a = np.load(os.path.join(WORK, name)).astype('f')[::-1]
    return dilate(a[..., :-1], (a[..., -1] > 0.5).astype('f'), 12), a[..., -1] > 0.5


def light():
    day, mask = load('lm-day.npy')
    lum = day @ np.array([0.2126, 0.7152, 0.0722], 'f')
    k = 1.0 / np.percentile(lum[mask & (lum > 0.02)], 88)   # an open, lit, level board reads as 1
    print('  day scale', round(float(k), 4))
    for name in ('day', 'night'):
        if not os.path.exists(os.path.join(WORK, f'lm-{name}.npy')):
            continue
        a = load(f'lm-{name}.npy')[0] * k
        if name == 'night':
            # lamp light is soft: clip the fireflies, then one half-size map serves every screen
            a = np.minimum(a, 2.2 * blur(a, 2.0) + 0.02)
            save(oetf(blur(a, 0.8) / RANGE), 'light-night-1024.webp', 80, a.shape[0] // 2)
            continue
        for size, q in ((a.shape[0], 70), (a.shape[0] // 2, 76)):
            save(oetf(a / RANGE), f'light-{name}-{size}.webp', q, size)


def ao():
    a, mask = load('ao.npy')
    a = np.clip(a[..., 0] / np.percentile(a[..., 0][mask], 97), 0, 1)
    save(np.stack([oetf(a)] * 3, -1), 'ao.webp', 80)


def yoma():
    """The author's drawing for the cut-out: cropped, with its colours bled under the soft edge
    so that blending never shows a dark or white fringe."""
    im = Image.open(os.path.join(OUT, '../../assets/workshop/looking-up.webp')).convert('RGBA')
    a = np.asarray(im).astype('f') / 255
    ys, xs = np.where(a[..., 3] > 0.02)
    a = a[max(ys.min() - 4, 0):ys.max() + 5, max(xs.min() - 4, 0):xs.max() + 5]
    rgb = dilate(a[..., :3], (a[..., 3] > 0.6).astype('f'), 24)
    out = np.concatenate([rgb, a[..., 3:]], -1)
    im = Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')
    path = os.path.join(OUT, 'yoma.webp')
    im.save(path, 'WEBP', quality=88, method=6, exact=True)
    print(f'  yoma.webp {im.size} {os.path.getsize(path) / 1024:7.1f} KB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    what = sys.argv[1:] or ['detail', 'light', 'ao', 'yoma']
    if 'detail' in what:
        d = detail(1024)
        save(d, 'detail-1024.webp', 78)
        save(d, 'detail-512.webp', 78, 512)
    if 'light' in what:
        light()
    if 'ao' in what:
        ao()
    if 'yoma' in what:
        yoma()
