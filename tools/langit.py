#!/usr/bin/env python3
"""Mengolah foto langit HDR Poly Haven (CC0) menjadi game/foto/langit-*.jpg dan langit.json.
Pakai: python3 -I tools/langit.py <folder .hdr 4k> game/foto
Gambar: separuh atas langit, dikodekan akar(1.02 x/(1+x)). JSON: peta cahaya 128x32 (RGBE, baris pertama = kaki langit), matahari dipotong karena sudah ada cahaya mataharinya sendiri."""
import sys, json, base64
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

masuk, keluar = sys.argv[1:3]
# nama, id foto, tinggi matahari di game saat foto ini dipakai penuh, terang rata-rata yang dituju
KUNCI = [('malam', 'qwantani_night_puresky', -14, .028), ('senja', 'qwantani_dusk_2_puresky', -5, .075), ('terbenam', 'belfast_sunset_puresky', 1, .24), ('emas', 'wasteland_clouds_puresky', 9, .4), ('pagi', 'kloofendal_38d_partly_cloudy_puresky', 32, .5), ('siang', 'kloofendal_48d_partly_cloudy_puresky', 55, .5)]
LUM = np.array([.2126, .7152, .0722], np.float32)


def baca(f):
    """Pembaca .hdr (RLE)."""
    b = open(f, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); d = b[i:j].split(); H, W = int(d[1]), int(d[3]); p = j + 1; o = np.empty((H // 2, W, 4), np.uint8); a = np.frombuffer(b, np.uint8)
    for y in range(H // 2):
        p += 4
        for c in range(4):
            x = 0; r = o[y, :, c]
            while x < W:
                n = b[p]
                if n > 128: r[x:x + n - 128] = b[p + 1]; x += n - 128; p += 2
                else: r[x:x + n] = a[p + 1:p + 1 + n]; x += n; p += 1 + n
    return o


def satu(k):
    nama, i, el, tuju = k; o = baca(f'{masuk}/{i}_hdri_4k.hdr'); H, W, _ = o.shape
    L = o[..., :3].astype(np.float32) * np.exp2(o[..., 3:].astype(np.float32) - 136)
    k = L.reshape(H // 16, 16, W // 16, 16, 3).mean((1, 3)); Y = k @ LUM; h = H // 16
    berat = np.cos((1 - (np.arange(h) + .5) / h) * np.pi / 2)[:, None] * np.ones((1, W // 16)); puncak = np.unravel_index(np.argmax(Y), Y.shape)
    sinar = Y > np.percentile(Y, 99.2); rata = float((Y * berat)[~sinar].sum() / berat[~sinar].sum()); skala = .35 / rata
    a = L * skala; g = Image.fromarray((np.sqrt(np.clip(1.02 * a / (1 + a), 0, 1)) * 255 + .5).astype(np.uint8))
    g.save(f'{keluar}/langit-{nama}-b.jpg', quality=86, subsampling=0); g.resize((2048, 512), Image.BOX).save(f'{keluar}/langit-{nama}-s.jpg', quality=82, subsampling=0)
    m = (L * skala).reshape(32, H // 32, 128, W // 128, 3)
    y = m @ LUM; m = (m * np.minimum(1, 3.5 / np.maximum(y, 1e-6))[..., None]).mean((1, 3))[::-1]
    mx = np.maximum(m.max(-1), 1e-6); e = np.ceil(np.log2(mx * 256 / 255)); px = np.dstack([np.clip(m / np.exp2(e)[..., None] * 256, 0, 255), e + 128]).astype(np.uint8)
    kaki = np.median(a[int(H * .93):int(H * .985)], axis=(0, 1))
    return dict(nama=nama, el=el, foto=round(90 - (puncak[0] + .5) / h * 90, 1), az=round((puncak[1] + .5) / (W // 16), 4), gain=round(tuju / .35, 4), kaki=[round(float(v), 4) for v in kaki], hdr=base64.b64encode(px.tobytes()).decode())


if __name__ == '__main__':
    R = list(ProcessPoolExecutor(3).map(satu, KUNCI)); json.dump(R, open(f'{keluar}/langit.json', 'w'), separators=(',', ':'))
    for r in R: print({q: v for q, v in r.items() if q != 'hdr'})
