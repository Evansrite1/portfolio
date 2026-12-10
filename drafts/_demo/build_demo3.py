#!/usr/bin/env python3
"""Concept sites (v3): every lead gets its own design, built from its own Instagram photos.

python drafts/_demo/build_demo3.py <plan.json> [handle ...]   -> s/<slug>/index.html (shared code in s/_lib/)

What differs per site, chosen so no two sites share a design:
  colours   taken from the business's own photos (dominant + most vivid colour), in one of 4 moods
  type      one of 24 display faces x 10 body faces, matched to the niche
  hero      14 kinds, 6 of them 3D (photo ring, photo cube, liquid photo, card fan, photo tunnel, 3D product)
  sections  services, gallery, statement, about, steps, 3D showcase, enquiry, each in 2 to 5 layouts, in a different order
  nav, cursor, text motion, image reveal, corner radius, alignment
No prices anywhere: every call to action opens the business's own Instagram DMs.
"""
import colorsys, hashlib, html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_demo import MODES, theme_for, services_from, display_name, slug  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
e = html.escape


def H(*parts):
    return int(hashlib.md5("|".join(map(str, parts)).encode()).hexdigest(), 16)


def pick(seed, opts):
    return opts[H(seed) % len(opts)]


# ---------------------------------------------------------------- colour
def hex_(rgb):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(c * 255))) for c in rgb)


def hsl(h, s, l):
    return colorsys.hls_to_rgb(h % 1, l, s)


def lum(rgb):
    def ch(c):
        return c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in rgb)
    return .2126 * r + .7152 * g + .0722 * b


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + .05) / (lb + .05)


def photo_colours(imgdir, files):
    from PIL import Image
    seen = []
    for f in files:
        try:
            im = Image.open(os.path.join(imgdir, f)).convert("RGB").resize((40, 50))
        except Exception:
            continue
        q = im.quantize(6, method=Image.Quantize.MEDIANCUT)
        pal = q.getpalette()
        for cnt, idx in q.getcolors():
            r, g, b = (pal[idx * 3 + k] / 255 for k in range(3))
            h, l, s = colorsys.rgb_to_hls(r, g, b)
            seen.append((cnt, h, s, l))
    return seen


NICHE_HUE = {"nail": .95, "lash": .88, "brow": .07, "hair": .07, "braid": .08, "makeup": .02, "tattoo": .1, "barber": .09,
             "photo": .1, "cake": .03, "coach": .42, "event": .12, "skin": .38, "massage": .33, "detail": .57, "default": .08}


def palette(seed, niche, cols, mood):
    vivid = [c for c in cols if c[2] > .22 and .22 < c[3] < .82]
    if vivid:
        best = max(vivid, key=lambda c: c[2] * (c[0] ** .35) * (1 - abs(c[3] - .5)))
        h, s0 = best[1], best[2]
    else:
        h, s0 = NICHE_HUE[niche], .45
    big = max(cols, key=lambda c: c[0]) if cols else (1, h, .3, .5)
    h2 = big[1] if big[2] > .12 else (h + .5) % 1
    j = (H(seed, "j") % 1000) / 1000
    h = (h + (j - .5) * .03) % 1
    s = min(.85, max(.35, s0))
    if mood == "light":
        bg, ink, soft = hsl(h2, .18 + .2 * j, .965), hsl(h, .3, .1), hsl(h2, .25 + .15 * j, .9)
    elif mood == "dark":
        bg, ink, soft = hsl(h2, .12 + .15 * j, .06 + .03 * j), hsl(h, .2, .93), hsl(h2, .14, .13)
    elif mood == "tint":
        bg, ink, soft = hsl(h2, .3 + .25 * j, .87), hsl(h2, .45, .11), hsl(h2, .35, .79)
    else:  # bold
        bg, ink, soft = hsl(h, .45 + .2 * j, .24 + .06 * j), hsl(h, .25, .96), hsl(h, .45, .18)
    # accent: the photo colour, pushed until it stands out on the background
    acc_h = h if mood != "bold" else (h2 if abs(h2 - h) > .08 else h + .45)
    acc = None
    for L in ([.5, .42, .58, .34, .66, .28, .74] if mood in ("light", "tint") else [.62, .7, .55, .78, .48]):
        c = hsl(acc_h, s, L)
        if contrast(c, bg) >= 3.2:
            acc = c
            break
    acc = acc or (hsl(acc_h, s, .3) if mood in ("light", "tint") else hsl(acc_h, s, .75))
    on = (1, 1, 1) if contrast((1, 1, 1), acc) >= contrast((0, 0, 0), acc) else (0.06, .06, .06)
    return dict(bg=hex_(bg), ink=hex_(ink), acc=hex_(acc), on=hex_(on), soft=hex_(soft), h=round(h * 360))


# ---------------------------------------------------------------- type
DISPLAY = [  # family, weights, feel, uppercase headings
    ("Fraunces", "400;600", "serif", 0), ("Playfair Display", "500;700", "serif", 0), ("Cormorant Garamond", "500;600", "serif", 0),
    ("DM Serif Display", "400", "serif", 0), ("Bodoni Moda", "500;700", "serif", 0), ("Instrument Serif", "400", "serif", 0),
    ("Gloock", "400", "serif", 0), ("Young Serif", "400", "serif", 0), ("Prata", "400", "serif", 0), ("Yeseva One", "400", "serif", 0),
    ("Italiana", "400", "fine", 1), ("Marcellus", "400", "fine", 1), ("Cinzel", "500;700", "fine", 1), ("Tenor Sans", "400", "fine", 1),
    ("Syne", "600;800", "grotesk", 0), ("Space Grotesk", "500;700", "grotesk", 0), ("Archivo", "600;800", "grotesk", 0),
    ("Bricolage Grotesque", "600;800", "grotesk", 0), ("Unbounded", "500;700", "grotesk", 0), ("Sora", "600;700", "grotesk", 0),
    ("Anton", "400", "condensed", 1), ("Bebas Neue", "400", "condensed", 1), ("Big Shoulders Display", "700;900", "condensed", 1),
    ("Oswald", "500;700", "condensed", 1),
]
BODY = ["Inter", "Manrope", "DM Sans", "Outfit", "Karla", "Work Sans", "Figtree", "Jost", "Plus Jakarta Sans", "Nunito Sans"]
FEEL = {"tattoo": ["grotesk", "condensed", "fine"], "barber": ["condensed", "grotesk"], "detail": ["condensed", "grotesk"],
        "coach": ["condensed", "grotesk"], "photo": ["serif", "fine", "grotesk"], "event": ["serif", "fine"],
        "cake": ["serif", "grotesk"], "default": ["serif", "grotesk", "fine"]}

# ---------------------------------------------------------------- building blocks
HEROES_3D = ["ring", "cube", "wave", "cards", "tunnel", "product"]
HEROES_2D = ["full", "split", "mask", "collage", "zoom", "columns", "stack", "circle"]
NAVS = ["bar", "pill", "side", "corner"]
CURSORS = ["dot", "ring", "label", "none"]
TXT = ["rise", "chars", "blur", "clip"]
REV = ["up", "center", "left", "circle"]
MOODS = ["light", "dark", "tint", "bold"]
RADII = ["0px", "6px", "18px", "34px"]
SVC = ["cards", "rows", "tabs", "accordion", "big"]
GAL = ["hz", "masonry", "stack", "grid", "film"]
ENQ = ["card", "wide", "dark"]
END = ["giant", "circle", "split"]
ABOUT = ["quote", "facts"]


def product_for(lead, niche):
    t = (lead.get("about", "") + " " + lead.get("bio", "")).lower()
    for k, rx in [("vinyl", r"\bdj\b|music|event production"), ("balloons", r"balloon"), ("vase", r"floral|florist|flower"),
                  ("cone", r"henna"), ("spray", r"cleaning"), ("gift", r"planner|coordinat")]:
        if re.search(rx, t):
            return k
    return {"cake": "cake", "nail": "polish", "lash": "serum", "brow": "serum", "skin": "serum", "makeup": "lipstick",
            "tattoo": "ink", "barber": "pole", "photo": "lens", "coach": "kettlebell", "detail": "panel", "event": "gift",
            "massage": "serum", "hair": "jar", "braid": "jar"}.get(niche, "jar")


PRODUCT_WORD = {"cake": "the cake", "polish": "the polish", "serum": "the bottle", "lipstick": "the lipstick", "ink": "the ink",
                "pole": "the pole", "lens": "the lens", "kettlebell": "the kettlebell", "panel": "the finish", "gift": "the day",
                "jar": "the jar", "vinyl": "the record", "balloons": "the balloons", "vase": "the vase", "cone": "the cone",
                "spray": "the bottle"}

HEADS = {
    "booking": ["Book your next appointment the easy way.", "Your next look starts here.", "See the work. Pick your time.",
                "Made for people who love good work.", "From scroll to seat in one message.", "Booked, not chased."],
    "travel": ["We come to you.", "The studio, at your door.", "Wherever you are, we are on the way.", "Your place, our craft."],
    "waitlist": ["Be first when the books open.", "Get on the list before it fills.", "Never miss the next release.", "First in line, every time."],
    "order": ["Cakes made to be remembered.", "The centrepiece of the party.", "Baked for your big day.", "Sweet, made to order."],
    "coaching": ["Train with a plan that is yours.", "Stronger, one week at a time.", "Coaching that fits your life.", "Show up. We do the plan."],
    "classes": ["Learn it properly.", "Take your seat in the next class.", "Skills that pay you back.", "From first try to fully booked."],
}
SUBS = {
    "booking": "Look through the work, choose what you want, and send one message with everything in it. No back and forth.",
    "travel": "Pick the service, tell us where you are and when suits you. One message and you are on the calendar.",
    "waitlist": "Choose what you are after and send your details. When new dates open, the list hears first.",
    "order": "Pick the style, the size and the date, then send it in one message. The design is worked out together.",
    "coaching": "Tell us your goal and how you like to train, and start the conversation in one message.",
    "classes": "Choose the class, tell us your level and send it over. Dates and seats are confirmed by message.",
}
Q2 = {
    "booking": ("Is this your first visit?", ["First time", "Been before", "Gift for someone"]),
    "travel": ("Where should we come?", ["Home", "Hotel", "Venue", "Office"]),
    "waitlist": ("How soon?", ["Next opening", "Within a month", "Just keep me posted"]),
    "order": ("How many guests?", ["Up to 15", "15 to 40", "40 to 100", "100+"]),
    "coaching": ("Your main goal", ["Get stronger", "Lose fat", "Feel better", "Train for an event"]),
    "classes": ("Your level", ["Complete beginner", "Some experience", "Already working"]),
}
H2 = {
    "svc": ["What you can book", "The menu", "Services", "Pick your service", "What we do best", "Choose your look"],
    "gal": ["The work", "Recent work", "Straight from the chair", "Fresh from the feed", "Look closer", "Proof"],
    "enq": ["Ask in one message", "Start your booking", "Send your request", "Let's get you in", "Ready when you are"],
    "steps": ["How it works", "Three steps", "Booking, simplified", "From hello to done"],
    "about": ["Who you are trusting", "About", "Behind the work", "The person behind the page"],
    "show": ["Turn it around", "Every angle", "Up close", "Made to be shown off"],
}


def clean(t):
    t = re.sub(r"[^\x20-\x7E]", " ", t)
    t = re.sub(r"\S+\.(com|me|co|net|site|link|bio)\S*", "", t)
    t = re.sub(r"@\w+", "", t)
    return re.sub(r"\s*\|\s*", " . ", re.sub(r"\s+", " ", t)).strip(" .|")


def photos(sl):
    d = os.path.join(ROOT, "s", sl, "img")
    return sorted(f for f in os.listdir(d) if f.lower().endswith(".jpg")) if os.path.isdir(d) else []


class Site:
    def __init__(self, lead, picks):
        self.l, self.p = lead, picks
        self.sl = slug(lead["handle"])
        self.handle = lead["handle"]
        self.mode = MODES.get(lead["solution"], "booking")
        n1 = theme_for(lead.get("about", ""))
        self.niche = n1 if n1 != "default" else theme_for(lead.get("bio", ""))
        self.name = display_name(lead)
        self.svcs = services_from(lead.get("bio", ""), self.niche)
        self.imgs = photos(self.sl)
        self.about = (lead.get("about", "").split(",")[0] or self.name).strip()
        self.dm = f"https://ig.me/m/{self.handle}"
        self.ig = f"https://www.instagram.com/{self.handle}/"

    # photos -------------------------------------------------------
    def m(self, i, cls="", eager=False):
        if self.imgs:
            return f'<img class="{cls}" src="img/{self.imgs[i % len(self.imgs)]}" alt="Work by {e(self.name)}" loading="{"eager" if eager else "lazy"}" decoding="async">'
        return f'<div class="art {cls}" style="--a:{(i * 47) % 360}deg" role="img" aria-label="{e(self.name)}"></div>'

    def h(self, key):
        return e(pick(self.handle + key, H2[key]))

    def btn(self, label, ghost=False):
        return f'<a class="mag{" ghost" if ghost else ""}" href="{self.dm}" target="_blank" rel="noopener">{e(label)}</a>'

    # hero -----------------------------------------------------------
    def hero(self):
        k = self.p["hero"]
        head = e(pick(self.handle + "head", HEADS[self.mode]))
        sub = e(SUBS[self.mode])
        kick = f'<span class="kick">{e(self.about)}</span>'
        cta = self.btn(pick(self.handle + "cta", ["Message to book", "Book on Instagram", "Send a message", "Ask for a date"])) + \
            f'<a class="mag ghost" href="#work">See the work</a>'
        copy = f'<div class="copy">{kick}<h1 class="big" data-split>{head}</h1><p>{sub}</p><div class="ctas">{cta}</div></div>'
        if k in HEROES_3D:
            fallback = self.m(0, "fb", True)
            if k == "tunnel":
                return f'<section class="hero h3d h-tunnel" data-hero="tunnel"><div class="tun"><div class="stage" data-3d="tunnel">{fallback}</div></div>{copy}</section>'
            return f'<section class="hero h3d h-{k}" data-hero="{k}"><div class="stage" data-3d="{k}" data-product="{self.p["product"]}">{fallback}</div>{copy}</section>'
        if k == "full":
            return f'<section class="hero h-full"><div class="media">{self.m(0, "", True)}</div>{copy}</section>'
        if k == "split":
            return f'<section class="hero h-split"><div class="media rv">{self.m(0, "", True)}</div>{copy}</section>'
        if k == "mask":
            bgimg = f"url(img/{self.imgs[0]})" if self.imgs else "linear-gradient(120deg,var(--acc),var(--ink))"
            word = max(self.name.split(), key=len)
            return (f'<section class="hero h-mask"><div class="maskword" style="background-image:{bgimg};--L:{len(word)}">{e(word)}</div>'
                    f'<div class="row">{copy}<div class="thumb rv">{self.m(1)}</div></div></section>')
        if k == "collage":
            ph = "".join(f'<div class="cl cl{i}" data-depth="{(i % 3 + 1) * .6}">{self.m(i, "", i < 2)}</div>' for i in range(5))
            return f'<section class="hero h-collage">{ph}{copy}</section>'
        if k == "zoom":
            return f'<section class="hero h-zoom"><div class="pin">{copy}<div class="zbox">{self.m(0, "", True)}</div></div></section>'
        if k == "columns":
            cols = "".join('<div class="col">' + "".join(self.m(c * 3 + r, "", c == 0) for r in range(4)) + "</div>" for c in range(3))
            return f'<section class="hero h-columns"><div class="cols">{cols}</div>{copy}</section>'
        if k == "stack":
            st = "".join(f'<div class="sc">{self.m(i, "", i < 2)}</div>' for i in range(min(5, max(3, len(self.imgs)))))
            return f'<section class="hero h-stack">{copy}<div class="stackwrap" title="Click to shuffle">{st}</div></section>'
        if k == "circle":
            return f'<section class="hero h-circle"><div class="pin"><div class="cbox">{self.m(0, "", True)}</div>{copy}</div></section>'

    # sections ---------------------------------------------------------
    def svc(self):
        v = self.p["svc"]
        items = self.svcs[:4]
        desc = ["Tell us what you have in mind and we will tailor it.", "Ask for availability and details in one message.",
                "A favourite for good reason.", "Popular for events and special days."]
        if v == "cards":
            body = '<div class="svc-cards">' + "".join(
                f'<a class="c" href="#enquire" data-svc="{e(s)}"><span class="n">{i + 1:02d}</span><h3>{e(s)}</h3><p>{desc[i % 4]}</p><span class="go">Ask about this</span></a>'
                for i, s in enumerate(items)) + "</div>"
        elif v == "rows":
            body = '<div class="svc-rows">' + "".join(
                f'<a class="r" href="#enquire" data-svc="{e(s)}" data-img="{i + 1}"><span class="n">{i + 1:02d}</span><h3>{e(s)}</h3><span class="go">Ask</span></a>'
                for i, s in enumerate(items)) + f'</div><div class="follow" aria-hidden="true">{"".join(self.m(i + 1) for i in range(len(items)))}</div>'
        elif v == "tabs":
            body = ('<div class="svc-tabs"><div class="tl">' + "".join(
                f'<button class="t{" on" if i == 0 else ""}" data-i="{i}">{e(s)}</button>' for i, s in enumerate(items)) +
                '</div><div class="tp">' + "".join(
                f'<div class="pane{" on" if i == 0 else ""}">{self.m(i + 2)}<div><h3>{e(s)}</h3><p>{desc[i % 4]}</p><a class="lnk" href="#enquire" data-svc="{e(s)}">Ask about {e(s.lower())}</a></div></div>'
                for i, s in enumerate(items)) + "</div></div>")
        elif v == "accordion":
            body = '<div class="svc-acc">' + "".join(
                f'<details{" open" if i == 0 else ""}><summary><span class="n">{i + 1:02d}</span>{e(s)}</summary><div class="in">{self.m(i + 1)}<p>{desc[i % 4]}</p><a class="lnk" href="#enquire" data-svc="{e(s)}">Ask about this</a></div></details>'
                for i, s in enumerate(items)) + "</div>"
        else:  # big
            body = '<div class="svc-big">' + "".join(
                f'<a href="#enquire" data-svc="{e(s)}"><span>{e(s)}</span><i>{self.m(i + 2)}</i></a>' for i, s in enumerate(items)) + "</div>"
        return f'<section class="sec s-svc v-{v}" id="services"><div class="wrap"><h2 data-split>{self.h("svc")}</h2><p class="lead">Taken from your own page. Tap one to start a message about it.</p>{body}</div></section>'

    def gal(self):
        v = self.p["gal"]
        n = max(6, len(self.imgs))
        figs = [f'<figure class="ph">{self.m(i)}</figure>' for i in range(n)]
        intro = f'<h2 data-split>{self.h("gal")}</h2><p class="lead">Every photo here is from @{e(self.handle)}.</p>'
        if v == "hz":
            return f'<section class="g-hz" id="work"><div class="track"><div class="intro">{intro}</div>{"".join(figs)}</div></section>'
        if v == "masonry":
            cols = ["".join(figs[c::3]) for c in range(3)]
            return f'<section class="sec g-masonry" id="work"><div class="wrap">{intro}<div class="mcols">' + "".join(f'<div class="mc" data-speed="{s}">{c}</div>' for c, s in zip(cols, (-.12, .1, -.06))) + "</div></div></section>"
        if v == "stack":
            cards = "".join(f'<div class="sk" style="--i:{i}">{self.m(i)}<span>{i + 1:02d} / {n:02d}</span></div>' for i in range(min(n, 6)))
            return f'<section class="sec g-stack" id="work"><div class="wrap">{intro}<div class="sks">{cards}</div></div></section>'
        if v == "grid":
            return f'<section class="sec g-grid" id="work"><div class="wrap">{intro}<div class="gg">{"".join(figs[:6])}</div></div></section>'
        return (f'<section class="sec g-film" id="work"><div class="wrap">{intro}</div><div class="film" tabindex="0" aria-label="Drag to look through the work">'
                + "".join(figs) + '</div><div class="wrap filmnav"><button class="fp" aria-label="Previous">&larr;</button><button class="fn" aria-label="Next">&rarr;</button></div></section>')

    def statement(self):
        what = self.about.split(" and ")[0]
        lines = [f"Every great {what} starts with one clear message. Pick what you want, choose your day, and leave the rest to us.",
                 f"No endless back and forth. You see the work, you choose the service, and your request lands in our inbox ready to confirm.",
                 f"Good work deserves a proper home. Everything you need to book {self.name} is right here, in one place.",
                 f"We keep it simple: real work, honest answers, and a time that suits you. One message is all it takes."]
        return f'<section class="sec s-statement"><div class="wrap"><p class="statement">{e(pick(self.handle + "st", lines))}</p></div></section>'

    def about_(self):
        v = self.p["about"]
        bio = clean(self.l.get("bio", ""))
        fol = self.l.get("followers", 0)
        if v == "quote" and len(bio) > 20:
            return f'<section class="sec s-about a-quote"><div class="wrap two"><div class="rv tall">{self.m(3)}</div><div><h2 data-split>{self.h("about")}</h2><blockquote>{e(bio)}</blockquote><a class="lnk" href="{self.ig}" target="_blank" rel="noopener">@{e(self.handle)} on Instagram</a></div></div></section>'
        facts = [(f"{fol:,}", "people follow the work")] if fol >= 500 else []
        facts += [(e(self.about.split(" ")[0].title()), "what we are known for"), ("1", "message to book")]
        f = "".join(f'<div><b data-count="{x[0]}">{x[0]}</b><span>{x[1]}</span></div>' for x in facts)
        return f'<section class="sec s-about a-facts"><div class="wrap"><h2 data-split>{self.h("about")}</h2><p class="lead">{e(bio or self.about)}</p><div class="facts">{f}</div></div></section>'

    def steps(self):
        st = [("Choose", "Pick the service and the day that suits you."), ("Send", "Your request goes to our Instagram in one message."),
              ("Confirmed", "We reply with the time and anything you need to know.")]
        return f'<section class="sec s-steps"><div class="wrap"><h2 data-split>{self.h("steps")}</h2><ol class="steps">' + "".join(
            f'<li><span>{i + 1}</span><b>{a}</b><p>{b}</p></li>' for i, (a, b) in enumerate(st)) + "</ol></div></section>"

    def show(self):
        k = self.p["show"]
        word = PRODUCT_WORD.get(self.p["product"], "the work") if k == "product" else "the work"
        return (f'<section class="sec s-show"><div class="wrap two"><div><h2 data-split>{self.h("show")}</h2><p class="lead">Drag or move your cursor to turn {e(word)}. '
                f'Built in 3D from your own photos, so the page feels as finished as the work.</p></div>'
                f'<div class="stage" data-3d="{k}" data-product="{self.p["product"]}">{self.m(2, "fb")}</div></div></section>')

    def enq(self):
        v = self.p["enq"]
        q2l, _ = Q2[self.mode]
        return (f'<section class="sec s-enq e-{v}" id="enquire"><div class="wrap two"><div><h2 data-split>{self.h("enq")}</h2>'
                f'<p class="lead">Choose below and your message is written for you. It opens in Instagram, ready to send to @{e(self.handle)}.</p>'
                f'<div class="rv enqimg">{self.m(4)}</div></div><div class="enq" id="enqRoot" aria-live="polite"></div></div></section>')

    def end(self):
        v = self.p["end"]
        word = max(self.name.split(), key=len)
        if v == "circle":
            ring = "Message us on Instagram . Message us on Instagram . "
            return (f'<section class="end e-circle"><div class="wrap"><h2 class="big" data-split style="--L:{len(word)}">{e(self.name)}</h2>'
                    f'<a class="spin" href="{self.dm}" target="_blank" rel="noopener" aria-label="Message on Instagram"><svg viewBox="0 0 200 200"><defs><path id="cp" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs><text><textPath href="#cp">{ring}</textPath></text></svg><b>&rarr;</b></a></div></section>')
        if v == "split":
            return (f'<section class="end e-split"><div class="wrap two"><div class="rv">{self.m(5)}</div><div><h2 class="big" data-split style="--L:{len(word)}">{e(self.name)}</h2>'
                    f'<p class="lead">Questions, dates, ideas. It all starts with one message.</p>{self.btn("Message on Instagram")}</div></div></section>')
        return (f'<section class="end e-giant"><div class="wrap"><p class="lead">Ready when you are</p><h2 class="big" data-split style="--L:{len(word)}">{e(self.name)}</h2>'
                f'{self.btn("Message on Instagram")}</div></section>')

    def nav(self):
        v = self.p["nav"]
        links = '<a href="#services">Services</a><a href="#work">Work</a><a href="#enquire">Book</a>'
        if v == "corner":
            return (f'<header class="nav n-corner"><b>{e(self.name)}</b><button class="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i></button></header>'
                    f'<div class="overlay"><nav>{links}<a href="{self.ig}" target="_blank" rel="noopener">Instagram</a></nav></div>')
        if v == "side":
            return f'<header class="nav n-side"><b>{e(self.name)}</b><nav>{links}</nav></header>'
        if v == "pill":
            return f'<header class="nav n-pill"><b>{e(self.name)}</b><nav>{links}</nav></header>'
        return f'<header class="nav n-bar"><b>{e(self.name)}</b><nav>{links}</nav><a class="navcta" href="{self.dm}" target="_blank" rel="noopener">Message</a></header>'

    def page(self):
        p = self.p
        d = next(x for x in DISPLAY if x[0] == p["disp"])
        fonts = f"family={d[0].replace(' ', '+')}:wght@{d[1]}&family={p['body'].replace(' ', '+')}:wght@400;500;600;700"
        dw = d[1].split(";")[-1]
        c = p["pal"]
        blocks = {"svc": self.svc, "gal": self.gal, "statement": self.statement, "about": self.about_, "steps": self.steps,
                  "show": self.show, "enq": self.enq}
        body = "".join(blocks[b]() for b in p["order"])
        cfg = dict(handle=self.handle, name=self.name, mode=self.mode, svcs=self.svcs, q2=Q2[self.mode],
                   imgs=[f"img/{x}" for x in self.imgs], product=p["product"], hue=c["h"])
        cls = f'nav-{p["nav"]} cur-{p["cursor"]} txt-{p["txt"]} rev-{p["rev"]} mood-{p["mood"]} al-{p["align"]} feel-{d[2]}{" up" if d[3] else ""}'
        three = any(x in HEROES_3D for x in [p["hero"]]) or "show" in p["order"]
        return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(self.name)} | Concept site</title><meta name="robots" content="noindex"><meta name="description" content="A concept website for @{e(self.handle)}, made by Evans Ademilua with photos from their Instagram.">
<meta name="theme-color" content="{c['bg']}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../_lib/site.css">
<style>:root{{--bg:{c['bg']};--ink:{c['ink']};--acc:{c['acc']};--on:{c['on']};--soft:{c['soft']};--disp:'{d[0]}';--body:'{p['body']}';--dw:{dw};--r:{p['radius']};--hs:{p['hs']}}}</style></head>
<body class="{cls}"><div class="cursor" aria-hidden="true"><span>View</span></div>
{self.nav()}
<main>{self.hero()}{body}{self.end()}</main>
<footer class="foot"><div class="wrap"><span>Concept site made for <a href="{self.ig}" target="_blank" rel="noopener">@{e(self.handle)}</a> by Evans Ademilua. Photos from their Instagram.</span><span>Not live. Every button opens Instagram.</span></div></footer>
<script>window.CFG={json.dumps(cfg)}</script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="../_lib/site.js"></script>
{'<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script><script type="module" src="../_lib/scene.js"></script>' if three else ''}
</body></html>"""


# ---------------------------------------------------------------- assignment
def assign(rows):
    """Spread every design choice so it is used evenly, and refuse any repeat of the full combination."""
    use = {}
    sigs, out = set(), {}

    def take(key, opts, seed, avoid=()):
        cnt = use.setdefault(key, {o: 0 for o in opts})
        cand = [o for o in opts if o not in avoid] or list(opts)
        lo = min(cnt[o] for o in cand)
        best = [o for o in cand if cnt[o] == lo]
        ch = best[H(seed, key) % len(best)]
        cnt[ch] += 1
        return ch

    order = sorted(rows, key=lambda r: H(r["handle"], "order"))
    for lead in order:
        h = lead["handle"]
        n1 = theme_for(lead.get("about", ""))
        niche = n1 if n1 != "default" else theme_for(lead.get("bio", ""))
        for salt in range(50):
            s = f"{h}#{salt}"
            hero = take("hero", HEROES_3D + HEROES_2D, s)
            mood = take("mood", MOODS, s, avoid=("light",) if niche in ("tattoo", "barber", "detail") and H(s, "dk") % 3 else ())
            feels = FEEL.get(niche, FEEL["default"])
            disp = take("disp:" + ",".join(feels), [d[0] for d in DISPLAY if d[2] in feels], s)
            body = take("body", BODY, s)
            nav = take("nav", NAVS, s)
            cur = take("cur", CURSORS, s)
            txt = take("txt", TXT, s)
            rev = take("rev", REV, s)
            rad = take("rad", RADII, s)
            svc = take("svc", SVC, s)
            gal = take("gal", GAL, s)
            enq = take("enq", ENQ, s)
            end = take("end", END, s)
            ab = take("about", ABOUT, s)
            align = take("align", ["left", "center", "right"], s, avoid=("center",) if hero in ("split", "stack", "product") else ())
            mids = ["svc", "gal", "statement", "about", "steps"]
            k = 3 + H(s, "k") % 3
            mids = sorted(mids, key=lambda x: H(s, x))[:k]
            if "svc" not in mids:
                mids[0] = "svc"
            if "gal" not in mids:
                mids[-1] = "gal"
            if hero not in HEROES_3D:
                mids.insert(1 + H(s, "si") % (len(mids)), "show")
            pos = len(mids) - H(s, "ep") % 2
            mids.insert(pos, "enq")
            show = take("show", ["product", "ring", "cube", "cards", "wave"], s) if "show" in mids else ""
            sig = (hero, mood, disp, nav, svc, gal, tuple(mids))
            if sig not in sigs:
                sigs.add(sig)
                break
        out[h] = dict(hero=hero, mood=mood, disp=disp, body=body, nav=nav, cursor=cur, txt=txt, rev=rev, radius=rad, svc=svc, gal=gal,
                      enq=enq, end=end, about=ab, align=align, order=mids, show=show, product=product_for(lead, niche),
                      hs=round(.86 + (H(s, "hs") % 30) / 100, 2))
    return out


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    rows = plan["used"] if isinstance(plan, dict) else plan
    want = set(sys.argv[2:])
    picks = assign(rows)
    n, report = 0, []
    for lead in rows:
        p = picks[lead["handle"]]
        site = Site(lead, p)
        p["pal"] = palette(lead["handle"], site.niche, photo_colours(os.path.join(ROOT, "s", site.sl, "img"), site.imgs), p["mood"])
        report.append(dict(handle=lead["handle"], slug=site.sl, **{k: v for k, v in p.items()}))
        if want and lead["handle"] not in want:
            continue
        out = os.path.join(ROOT, "s", site.sl)
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(site.page())
        n += 1
    json.dump(report, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "designs.json"), "w"), indent=1)
    print(n, "concept sites written")


if __name__ == "__main__":
    main()
