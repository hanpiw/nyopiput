"""Mengambil potongan Overture Maps (jalan dari OpenStreetMap) untuk satu kotak wilayah. ambil.py S W N E folder"""
import os, sys, json, concurrent.futures as cf, pyarrow as pa, pyarrow.fs as fs, pyarrow.parquet as pq
S, W, N, E = map(float, sys.argv[1:5]); out = sys.argv[5]; REL = '2026-12-16.0'; os.makedirs(out, exist_ok=True)
f = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'), tls_ca_file_path=os.environ.get('SSL_CERT_FILE'))
def groups(path):
    m = pq.ParquetFile(f.open_input_file(path)).metadata; ix = {m.schema.column(i).path: i for i in range(m.num_columns)}; hit = []
    for g in range(m.num_row_groups):
        r = m.row_group(g); s = {k: r.column(ix['bbox.' + k]).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax')}
        if any(v is None or not v.has_min_max for v in s.values()) or (s['xmin'].min <= E and s['xmax'].max >= W and s['ymin'].min <= N and s['ymax'].max >= S): hit.append(g)
    return path, hit
def read(a):
    path, g = a; t = pq.ParquetFile(f.open_input_file(path), pre_buffer=True).read_row_group(g); b = t['bbox'].combine_chunks(); import pyarrow.compute as pc
    F = lambda k: pc.struct_field(b, k); return t.filter(pc.and_(pc.and_(pc.less_equal(F('xmin'), E), pc.greater_equal(F('xmax'), W)), pc.and_(pc.less_equal(F('ymin'), N), pc.greater_equal(F('ymax'), S))))
for th, ty in [x.split('/') for x in sys.argv[6:]]:
    L = [i.path for i in f.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{REL}/theme={th}/type={ty}')) if i.size]
    with cf.ThreadPoolExecutor(24) as ex:
        jobs = [(p, g) for p, h in ex.map(groups, L) for g in h]
    with cf.ThreadPoolExecutor(4) as ex: T = list(ex.map(read, jobs))
    t = pa.concat_tables(T, promote_options='default') if T else None; print(ty, len(jobs), 'potongan', t.num_rows if t else 0, 'baris', flush=True)
    if t: pq.write_table(t, f'{out}/{ty}.parquet')
