# Makes 560px-wide WebP previews for the gallery grid. Originals in app/assets/art are never modified.
import json, os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
c = json.load(open(os.path.join(root, 'src/catalog.json')))
os.makedirs(os.path.join(root, 'assets/thumbs'), exist_ok=True)
for d in c['designs']:
    for k in ('shaded_image', 'stencil_image'):
        p = d.get(k)
        if not p: continue
        out = os.path.join(root, 'assets/thumbs', os.path.splitext(os.path.basename(p))[0] + '.webp')
        if os.path.exists(out): continue
        im = Image.open(os.path.join(root, 'assets/art', os.path.basename(p)))
        im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
        h = round(im.height * 560 / im.width)
        im.resize((560, h), Image.LANCZOS).save(out, 'WEBP', quality=86)
        print('preview', out)
