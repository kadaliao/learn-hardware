"""从源码里收集用到的字，把朱雀仿宋裁剪成网页字体。用法：uv run --with fonttools --with brotli scripts/font.py <朱雀仿宋.ttf>"""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
chars = set(chr(c) for c in range(32, 127))
for p in root.glob('src/**/*'):
    if p.suffix in ('.ts', '.tsx', '.css', '.json'): chars |= {c for c in p.read_text() if ord(c) > 126}
out = root / 'src/assets/zhuque.woff2'
txt = root / 'node_modules/.zhuque-chars.txt'; txt.write_text(''.join(sorted(chars)))
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text-file={txt}', '--flavor=woff2', f'--output-file={out}', '--layout-features=*', '--no-hinting'], check=True)
print(len(chars), '字', out.stat().st_size // 1024, 'KB')
