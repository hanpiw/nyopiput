#!/usr/bin/env python3
"""Mengolah foto permukaan Poly Haven (CC0) menjadi game/foto/.
Pakai: python3 -I tools/foto.py <folder foto mentah> <folder foto daun> game/foto
Foto mentah: <id>_Diffuse_2k.jpg, <id>_nor_gl_2k.jpg, <id>_Rough_2k.jpg. Daun: island_tree_02 dan jacaranda_tree, leaves_diff dan leaves_alpha 1k.
Keluaran tiap permukaan: -s/-b (warna 512/1024) dan -ns/-nb (merah hijau = butiran, biru = kasar)."""
import sys, math, random
import numpy as np
from PIL import Image

mentah, folder_daun, keluar = sys.argv[1:4]
LUM = np.array([.2126, .7152, .0722], np.float32)
# nama: (id, rata-rata warna linear, warna yang dipertahankan 0..1, kontras)
DAFTAR = {
    'aspal': ('asphalt_04', (.105, .104, .109), .5, 1.5),
    'trotoar': ('brick_pavement_03', (.235, .195, .175), .9, 1.05),
    'rumput': ('leafy_grass', (.094, .126, .05), .7, 1.1),
    'plester': ('white_plaster_02', (.5, .5, .5), .5, 1.25),
    'genteng': ('roof_tiles_14', (.5, .5, .5), .3, .85),
    'beton': ('concrete_floor_02', (.5, .5, .5), .35, .6),
    'kulit': ('bark_brown_02', (.095, .074, .054), .45, 1.1),
}
kelin = np.where(np.arange(256) / 255 <= .04045, np.arange(256) / 255 / 12.92, ((np.arange(256) / 255 + .055) / 1.055) ** 2.4).astype(np.float32)


def srgb(x):
    x = np.clip(x, 0, 1)
    return (np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055) * 255 + .5).astype(np.uint8)


def buka(f, mode, n):
    return np.asarray(Image.open(f).convert(mode).resize((n, n), Image.BOX))


for nama, (i, rata, warna, kontras) in DAFTAR.items():
    a = kelin[buka(f'{mentah}/{i}_Diffuse_2k.jpg', 'RGB', 1024)]
    m = a.mean((0, 1)); y = (a @ LUM)[..., None] / float(m @ LUM)
    a = (y + (a / m - y) * warna) ** kontras
    a = a / a.mean((0, 1)) * np.array(rata, np.float32)
    g = Image.fromarray(srgb(a))
    n = np.dstack([buka(f'{mentah}/{i}_nor_gl_2k.jpg', 'RGB', 1024)[..., :2], buka(f'{mentah}/{i}_Rough_2k.jpg', 'L', 1024)])
    n = Image.fromarray(n)
    for akhir, u, q in (('b', 1024, 82), ('s', 512, 80)):
        g.resize((u, u), Image.BOX).save(f'{keluar}/{nama}-{akhir}.jpg', quality=q, subsampling=0)
        n.resize((u, u), Image.BOX).save(f'{keluar}/{nama}-n{akhir}.jpg', quality=q, subsampling=0)

# Gugus daun: helai daun asli ditata melingkar, dua susunan berdampingan.
random.seed(4)
buat = lambda i: (lambda c, a: Image.merge('RGBA', (*c.split(), a)))(Image.open(f'{folder_daun}/{i}_leaves_diff_1k.jpg').convert('RGB'), Image.open(f'{folder_daun}/{i}_leaves_alpha_1k.jpg').convert('L'))
lebar, sirip = buat('island_tree_02'), buat('jacaranda_tree')
HELAI = [(10, 30, 150, 410), (165, 30, 345, 400), (368, 30, 498, 372), (524, 45, 670, 372), (10, 630, 190, 1000), (210, 580, 365, 1016)]
helai = [lebar.crop(b) for b in HELAI]
PELEPAH = [(160, 10, 1010, 490)]
pelepah = [sirip.crop(b) for b in PELEPAH]


def tempel(K, im, x, y, sudut, panjang, terang):
    """Pangkal helai (tengah bawah) ditaruh di x, y, ujungnya mengarah ke sudut."""
    s = panjang / im.height; im = im.resize((max(1, int(im.width * s)), int(panjang)), Image.LANCZOS)
    P = Image.new('RGBA', (2 * im.height + 4,) * 2); P.paste(im, (P.width // 2 - im.width // 2, P.height // 2 - im.height))
    P = P.rotate(-sudut, Image.BICUBIC); r, g, b, a = P.split()
    P = Image.merge('RGBA', (r.point(lambda v: min(255, int(v * terang * .82))), g.point(lambda v: min(255, int(v * terang * 1.04))), b.point(lambda v: min(255, int(v * terang * .8))), a))
    K.alpha_composite(P, (int(x - P.width / 2), int(y - P.height / 2)))


U = 1024; atlas = Image.new('RGBA', (U * 2, U))
for k in range(2):
    K = Image.new('RGBA', (U * 2, U * 2)); c = U
    for _ in range(5):
        s = random.uniform(0, 360); tempel(K, pelepah[0].rotate(-90, expand=True), c + 60 * math.sin(math.radians(s)), c - 60 * math.cos(math.radians(s)), s, 370, .62)
    n = 74
    for j in range(n):
        d = math.sqrt(1 - j / n) * 370 - 75; s = j * 137.5 + random.uniform(-25, 25); x, y = c + d * math.sin(math.radians(s)), c - d * math.cos(math.radians(s))
        tempel(K, random.choice(helai), x, y, s + random.uniform(-45, 45), random.uniform(150, 215), .62 + .55 * j / n + random.uniform(-.08, .08))
    atlas.paste(K.crop((U // 2, U // 2, U * 3 // 2, U * 3 // 2)), (U * k, 0))
# Warna tepi ditarik ke luar supaya pinggir daun tidak menghitam saat dikecilkan.
kecil = atlas.resize((64, 32), Image.BOX); e = np.asarray(kecil).astype(np.float32); w = e[..., 3:] / 255
isi = (e[..., :3] * w).sum((0, 1)) / w.sum()
b = np.asarray(atlas); alfa = b[..., 3:].astype(np.float32) / 255; rgb = b[..., :3] * alfa + isi * (1 - alfa)
hasil = Image.fromarray(np.dstack([rgb.astype(np.uint8), b[..., 3]])).resize((1024, 512), Image.LANCZOS)
hasil.save(f'{keluar}/daun.webp', quality=84, alpha_quality=90, exact=True)
