"""Generate a hero image per plugin with Gemini, in the style of the wholesale hero.

Usage:  python -I scripts/generate-hero-images.py <slug> [<slug> ...] [--force] [--model MODEL]
Key:    GEMINI_API_KEY in the environment or in app/.env.local (git-ignored). It is only sent to Google.
Output: public/images/plugins/<slug>/hero.jpg (1100x642, like the reference). Existing heroes are kept unless --force.
These are stylised illustrations: the UI text inside is illustrative, not a real screenshot.
"""
import base64, io, json, os, re, sys, time, urllib.error, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'public/images/plugins/wholesale-for-woocommerce-pro/hero.jpg')
W, H = 1100, 642


def api_key():
    key = os.environ.get('GEMINI_API_KEY')
    if not key:
        env = open(os.path.join(ROOT, 'app/.env.local'), encoding='utf-8').read()
        key = re.search(r'^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$', env, re.M).group(1)
    return key.strip('"\'')


def clean(t):  # drop scraped "– tagline" tails and stray symbols so the model gets a short label
    t = re.split(r'\s[–—-]\s|\s�\s', t)[0]
    return re.sub(r'[^\w &/+%$.,-]', '', t).strip()


def prompt(name, d):
    rows = [clean(h['t']) for h in d['highlights'][:3]] or [clean(f['t']) for f in d['features'][:3]]
    chips = [clean(f['t']) for f in d['features'][:3]] or rows
    return (
        f'Create a 16:9 product hero illustration for the WooCommerce plugin "{name}", in exactly the same visual style '
        'as the attached reference image: deep royal-blue gradient background with a faint grid, one large white rounded '
        'UI card in the centre with a soft shadow and a bright-blue primary button, and three frosted-glass floating '
        'chips with a glowing cyan outline, each linked to the card by a glowing line ending in a dot. Crisp modern '
        'sans-serif type.\n'
        f'Change the content: the central card is a clean admin or storefront UI for this plugin, titled "{name}", with '
        f'three rows and a button that represent: {"; ".join(rows)}. The three floating chips show short, believable UI '
        f'notifications about: {"; ".join(chips)}.\n'
        'Keep every piece of on-image text short, correctly spelled and legible. Do not reuse the reference image\'s '
        'wording, numbers or icons. No logos, no people, no watermark, no extra text outside the card and chips.'
    )


def generate(key, model, text, ref_b64):
    body = {
        'contents': [{'parts': [{'text': text}, {'inline_data': {'mime_type': 'image/jpeg', 'data': ref_b64}}]}],
        'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '16:9'}},
    }
    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
        data=json.dumps(body).encode(), headers={'x-goog-api-key': key, 'Content-Type': 'application/json'})
    for attempt in range(3):
        try:
            data = json.load(urllib.request.urlopen(req, timeout=180))
            for part in data['candidates'][0]['content']['parts']:
                blob = part.get('inlineData') or part.get('inline_data')
                if blob:
                    return base64.b64decode(blob['data'])
            raise RuntimeError('no image in response: ' + json.dumps(data)[:300])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:1500].replace(key, '***')
            if e.code in (429, 500, 503) and attempt < 2:
                time.sleep(10 * (attempt + 1))
                continue
            raise RuntimeError(f'HTTP {e.code}: {msg}')


def save(raw, dest):
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    want = W / H
    w, h = im.size
    if w / h > want:  # centre-crop to the reference's aspect, then resize
        nw = round(h * want); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = round(w / want); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im.resize((W, H), Image.LANCZOS).save(dest, 'JPEG', quality=86, optimize=True)


def main(argv):
    force = '--force' in argv
    model = argv[argv.index('--model') + 1] if '--model' in argv else 'gemini-3.1-flash-image'
    slugs = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] != '--model')]
    details = {v['slug']: (k, v) for k, v in json.load(open(os.path.join(ROOT, 'app/data/product-details.json'), encoding='utf-8')).items()}
    key = api_key()
    ref = base64.b64encode(open(REF, 'rb').read()).decode()
    for s in slugs:
        dest = os.path.join(ROOT, 'public/images/plugins', s, 'hero.jpg')
        if s not in details:
            print('SKIP unknown slug', s); continue
        if not force and any(os.path.exists(dest[:-3] + e) for e in ('jpg', 'png', 'webp', 'jpeg')):
            print('SKIP exists', s); continue
        name, d = details[s]
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        try:
            save(generate(key, model, prompt(clean(name) or name, d), ref), dest)
            print('ok', s, os.path.getsize(dest) // 1024, 'KB')
        except Exception as e:
            print('FAIL', s, e)


if __name__ == '__main__':
    main(sys.argv[1:])
