// Waktu nyata Bogor (WIB), posisi matahari, dan perkiraan keramaian jalan.
const JAM = 3600e3, rad = Math.PI / 180;
export const clock = {
  geser: 0, // hanya dipakai saat pengujian
  read() { const ms = Date.now() + this.geser, d = new Date(ms + 7 * JAM); return { ms, min: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, date: d.toISOString().slice(0, 10), dow: d.getUTCDay(), day: (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1 }; },
  atur(min) { this.geser += (min - this.read().min) * 60e3; },
};
// Arah matahari: x timur, y atas, z selatan.
export function sun({ min, day }) {
  const B = (day - 81) * 360 / 365 * rad, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.45 * Math.sin(B) * rad, lat = -6.6 * rad, H = ((min + (106.8 - 105) * 4 + eot) / 4 - 180) * rad;
  const x = -Math.cos(dec) * Math.sin(H), north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat), y = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H); return { x, y, z: -north, el: Math.asin(y) / rad };
}
// Keramaian per jam (0 sepi .. 1 macet). Perkiraan pola kota, bukan data langsung. Bogor justru ramai di akhir pekan.
const KERJA = [.05, .04, .03, .04, .08, .22, .6, .97, .82, .5, .45, .55, .66, .5, .45, .6, .85, 1, .58, .31, .22, .17, .12, .07], LIBUR = [.07, .05, .04, .04, .08, .25, .4, .48, .58, .72, .82, .86, .8, .68, .74, .9, 1, .9, .55, .33, .26, .19, .13, .09];
export const TINGKAT = [[.16, 'Sepi'], [.34, 'Sedikit'], [.52, 'Agak ramai'], [.74, 'Ramai'], [.91, 'Padat'], [9, 'Macet']];
export function ramai({ min, dow, day }) { const T = dow === 0 || dow === 6 ? LIBUR : KERJA, h = Math.floor(min / 60) % 24, f = min / 60 % 1, base = T[h] * (1 - f) + T[(h + 1) % 24] * f, v = Math.max(.03, Math.min(1, base * (1 + .1 * Math.sin(day * 7.3 + h * 2.1)))); return { v, nama: TINGKAT.find(t => v < t[0])[1] }; }
// Bagian pelari di antara pejalan kaki: subuh sampai pagi dan sore.
export function lari({ min, dow }) { const h = min / 60, w = dow === 0 || dow === 6 ? 1.5 : 1, b = (c, l) => Math.max(0, 1 - Math.abs(h - c) / l); return Math.min(.75, .04 + w * (.5 * b(6.5, 2.2) + .4 * b(17, 1.8))); }
// Basahnya jalan, 0 kering sampai 1. Bogor kota hujan: selalu ada sisa genangan, dan banyak sore yang baru diguyur. Perkiraan, bukan data cuaca.
export function basah({ min, day }) { const r = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); }, h = min / 60, hujan = r(day) < .7 ? 14 + r(day + .3) * 4 : 99, lewat = h - hujan; return lewat > 0 ? Math.max(.5, .95 - lewat * .07) : Math.max(.36, .62 - h * .03); }
