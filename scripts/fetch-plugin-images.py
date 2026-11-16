"""Downloads the images listed under "images" in app/data/product-details.json into public/images/plugins/<slug>/
as hero.<ext>, section-N.<ext> (N = highlight number, 1-based) and shot-N.<ext>. Existing files are never overwritten.

Usage:  python -I scripts/fetch-plugin-images.py app/data/product-details.json public/images/plugins
Run scripts/scrape-products.py first. Images are store assets (wpexperts.s3.amazonaws.com), saved as-is.
"""
import json, os, re, sys, time, urllib.request

MAX_SHOTS = 6  # matches MAX_SHOTS in app/products/[slug]/page.js
MAX_BYTES = 1_500_000  # skip huge animated gifs


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')  # same rule as pluginIcon() in app/lib/pluginImages.js


def save_icon(base, title, src):
    stem = os.path.join(base, 'icons', slug(title))
    if any(os.path.exists(f'{stem}.{e}') for e in ('svg', 'png', 'webp')):
        return 0
    dest = stem + '.svg'
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if src.startswith('inline:'):
        vb, paths = src[7:].split('|', 1)
        open(dest, 'w', encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="#102154">{paths}</svg>')
        return 1
    req = urllib.request.Request(src, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36'})
    with urllib.request.urlopen(req, timeout=40) as r:
        body = r.read()
    # the store sometimes serves png/webp under an .svg url; a browser won't draw those as svg, so name them by content
    if body[:4] == b'\x89PNG':
        dest = stem + '.png'
    elif body[:4] == b'RIFF' and body[8:12] == b'WEBP':
        dest = stem + '.webp'
    open(dest, 'wb').write(body)
    time.sleep(0.05)
    return 1


def get(url, dest_base):
    ext = url.split('?')[0].rsplit('.', 1)[-1].lower()
    dest = f'{dest_base}.{ext}'
    if any(os.path.exists(f'{dest_base}.{e}') for e in ('jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg')):
        return 'kept'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36'})
    with urllib.request.urlopen(req, timeout=40) as r:
        body = r.read()
        if len(body) > MAX_BYTES:
            return 'big'
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'wb').write(body)
    time.sleep(0.1)
    return 'new'


def main(data_path, out_root):
    data = json.load(open(data_path, encoding='utf-8'))
    n = 0
    for name, d in data.items():
        im, base = d.get('images') or {}, os.path.join(out_root, d['slug'])
        jobs = [('hero', im['hero'])] if im.get('hero') else []
        jobs += [(f'section-{int(i) + 1}', u) for i, u in im.get('sections', {}).items()]
        jobs += [(f'shot-{k + 1}', u) for k, u in enumerate(im.get('shots', [])[:MAX_SHOTS])]
        for stem, url in jobs:
            try:
                n += get(url, os.path.join(base, stem)) == 'new'
            except Exception as e:
                print('SKIP', d['slug'], stem, e)
        for title, src in (d.get('icons') or {}).items():
            try:
                n += save_icon(base, title, src)
            except Exception as e:
                print('SKIP icon', d['slug'], title, e)
    print('downloaded', n, 'files')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
