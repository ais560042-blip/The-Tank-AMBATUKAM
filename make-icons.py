# Membuat ikon launcher + logo splash dari icon.png (dijalankan otomatis oleh GitHub Actions)
import os
from PIL import Image, ImageDraw

src = Image.open('icon.png').convert('RGB')

def mask(size):
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    return m.resize((size, size), Image.LANCZOS)

dens = {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}
for d, (l, f) in dens.items():
    p = f'resources/android/mipmap-{d}'
    os.makedirs(p, exist_ok=True)
    src.resize((l, l), Image.LANCZOS).save(f'{p}/ic_launcher.png')
    r = Image.new('RGB', (l, l), (0, 0, 0)); s = int(l * .84)
    r.paste(src.resize((s, s), Image.LANCZOS), ((l - s) // 2, (l - s) // 2))
    o = Image.new('RGBA', (l, l), (0, 0, 0, 0)); o.paste(r, (0, 0), mask(l)); o.save(f'{p}/ic_launcher_round.png')
    fg = Image.new('RGB', (f, f), (0, 0, 0)); s = int(f * .56)
    fg.paste(src.resize((s, s), Image.LANCZOS), ((f - s) // 2, (f - s) // 2)); fg.save(f'{p}/ic_launcher_foreground.png')
os.makedirs('resources/android/drawable-nodpi', exist_ok=True)
src.resize((512, 512), Image.LANCZOS).save('resources/android/drawable-nodpi/splash_logo.png')
print('OK: ikon dibuat')
