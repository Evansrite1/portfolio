#!/usr/bin/env python3
"""Downloads each lead's own Instagram post images for their sample site.

python drafts/_demo/get_photos.py codes.txt      (lines: handle<TAB>p:CODE,reel:CODE,...)
Saves up to 6 images per lead to s/<slug>/img/01.jpg ... resized to 1400px wide, JPEG quality 80.
Uses Instagram's public post image address (/p/<code>/media/?size=l), one request at a time with a pause.
"""
import io, os, re, sys, time, urllib.error, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"


def slug(h):
    return re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-")


def main():
    for line in open(sys.argv[1], encoding="utf-8"):
        if "\t" not in line:
            continue
        handle, codes = line.strip().split("\t", 1)
        if codes == "NONE":
            continue
        out = os.path.join(ROOT, "s", slug(handle), "img")
        os.makedirs(out, exist_ok=True)
        have = len([f for f in os.listdir(out) if f.endswith(".jpg")])
        if have >= 5:
            continue
        # photos first, then reel covers
        items = sorted(codes.split(","), key=lambda c: not c.startswith("p:"))
        n = 0
        for it in items:
            code = it.split(":")[-1]
            try:
                req = urllib.request.Request(f"https://www.instagram.com/p/{code}/media/?size=l", headers={"User-Agent": UA})
                for attempt in range(5):  # the connection drops now and then: wait and try again
                    try:
                        data = urllib.request.urlopen(req, timeout=30).read()
                        break
                    except urllib.error.URLError as ex:
                        if "getaddrinfo" not in str(ex) or attempt == 4:
                            raise
                        time.sleep(8)
                im = Image.open(io.BytesIO(data)).convert("RGB")
                if im.width > 1400:
                    im = im.resize((1400, int(im.height * 1400 / im.width)))
                n += 1
                im.save(os.path.join(out, f"{n:02d}.jpg"), "JPEG", quality=80, optimize=True)
            except Exception as ex:  # noqa
                print(handle, code, "skip", str(ex)[:60])
            time.sleep(0.6)
            if n >= 6:
                break
        print(handle, n, "photos")


if __name__ == "__main__":
    main()
