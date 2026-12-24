"""The icon: a bell curve over a dotted price line, with the version number written small. Makes the Android and Windows sizes."""
import subprocess, sys, os, io
from PIL import Image
V = sys.argv[1]; R = os.path.dirname(os.path.abspath(__file__)); short = '.'.join(V.split('.')[:2]) if V.endswith('.0') else V
def art(s=1.0, dx=0, dy=0, ver=True):
    return f'''<g transform="translate({dx} {dy}) scale({s})"><path d="M74 318c62 0 72-206 182-206s120 206 182 206" fill="none" stroke="#F57D2A" stroke-width="38" stroke-linecap="round"/><path d="M74 318h364" stroke="#8FA3B8" stroke-width="17" stroke-linecap="round" stroke-dasharray="1 45.400"/><circle cx="256" cy="112" r="38" fill="#fff"/>{f'<text x="256" y="414" font-family="Roboto Flex,Roboto,DejaVu Sans,sans-serif" font-weight="700" font-size="64" text-anchor="middle" fill="#DCE5EF">{short}</text>' if ver else ''}</g>'''
def png(svg, px):
    p = subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px)], input=svg.encode(), capture_output=True, check=True).stdout; return Image.open(io.BytesIO(p)).convert('RGBA')
full = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#16212E"/>{art()}</svg>'
fg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{art(0.6, 102, 104)}</svg>'
for d, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    o = f'{R}/android/res/mipmap-{d}'; os.makedirs(o, exist_ok=True); png(full, int(48*k)).save(f'{o}/icon.png'); png(fg, int(108*k)).save(f'{o}/icon_fg.png')
os.makedirs(f'{R}/win', exist_ok=True); big = png(full, 256); big.save(f'{R}/win/icon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)], append_images=[png(full, s) for s in (16, 24, 32, 48, 64, 128)]); png(full, 512).save(f'{R}/win/icon.png')
