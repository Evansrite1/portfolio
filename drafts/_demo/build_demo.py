#!/usr/bin/env python3
"""Working sample generator: one interactive demo per lead, built around the solution in their plan.

python drafts/_demo/build_demo.py <plan.json> [handle ...]   -> s/<slug>/index.html in the portfolio root
Every fact on a page comes from the lead's own bio. Prices and times are clearly marked as sample values.
Nothing is sent anywhere: the demos run in the browser only.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
e = html.escape

THEMES = {  # niche -> (display font, body font, background, ink, accent, soft)
    "nail": ("Fraunces", "Manrope", "#fbf6f3", "#2a1f22", "#b0526d", "#f3e2e6"),
    "lash": ("Fraunces", "Manrope", "#f8f5f2", "#231b1f", "#8d5a7b", "#efe3ea"),
    "brow": ("Fraunces", "Manrope", "#f8f4ef", "#241d18", "#9a6a4a", "#efe4da"),
    "hair": ("Playfair Display", "Inter", "#f7f3ee", "#1f1a17", "#8a5a3b", "#ede2d6"),
    "braid": ("Playfair Display", "Inter", "#f6f1ea", "#1e1813", "#a0612e", "#efe0cf"),
    "makeup": ("Cormorant Garamond", "Inter", "#faf6f3", "#221a1a", "#a85f5f", "#f1e3e1"),
    "tattoo": ("Space Grotesk", "Inter", "#111111", "#f2f0ec", "#c8a46a", "#1d1d1d"),
    "barber": ("Archivo", "Inter", "#101418", "#eef1f4", "#d29b4a", "#1a2028"),
    "photo": ("Cormorant Garamond", "Inter", "#f6f4f0", "#1b1b1b", "#6b6255", "#e9e4dc"),
    "cake": ("Fraunces", "Nunito Sans", "#fff8f3", "#2b1d18", "#c46a52", "#f8e4da"),
    "coach": ("Archivo", "Inter", "#0f1412", "#eef3f0", "#5fbf8f", "#18201c"),
    "event": ("Cormorant Garamond", "Inter", "#f8f5f0", "#1e1b18", "#9b7b4f", "#ede5d8"),
    "skin": ("Fraunces", "Manrope", "#f6f5f1", "#1c201d", "#5f7d6a", "#e3ebe5"),
    "massage": ("Fraunces", "Manrope", "#f4f2ee", "#1f2220", "#6b7f6e", "#e3e8e2"),
    "detail": ("Archivo", "Inter", "#0e1116", "#eef1f5", "#4aa3df", "#171c24"),
    "default": ("Fraunces", "Inter", "#f7f5f1", "#1d1c1a", "#6c5a45", "#ebe5dc"),
}
KEYS = [("tattoo", r"tattoo|ink|fine ?line|blackwork|realism"), ("nail", r"nail|gel-?x|manicure|acrylic"), ("lash", r"lash"), ("brow", r"brow|pmu|microblad"), ("braid", r"braid|loc"),
        ("hair", r"hair|stylist|silk|wig|colorist"), ("makeup", r"makeup|mua|glam"), ("barber", r"barber|fade|cut"),
        ("photo", r"photo|film|video"), ("cake", r"cake|bak|cookie|dessert|chef|cater"), ("coach", r"coach|trainer|fitness|pilates"),
        ("event", r"wedding|event|planner|florist|flower|dj|balloon|decor"), ("skin", r"skin|facial|esthetic|spa"),
        ("massage", r"massage"), ("detail", r"detail|ceramic|groom")]


def theme_for(text):
    t = text.lower()
    for k, rx in KEYS:
        if re.search(rx, t):
            return k
    return "default"


def services_from(bio, niche):
    parts = [p.strip(" .!") for p in re.split(r"[|•,]| \+ ", bio) if p.strip()]
    keep = []
    vocab = re.compile(r"cake|cookie|cupcake|treat|gel|acrylic|pedi|mani|lash|brow|lamination|lift|braid|knotless|loc|silk|wig|install|colou?r|"
                       r"cut|fade|taper|beard|shave|facial|massage|detail|ceramic|coating|glam|bridal|makeup|portrait|session|wedding|newborn|"
                       r"family|training|coaching|program|nutrition|realism|fine line|flash|custom|balloon|backdrop|floral|bouquet|henna|"
                       r"groom|microblad|ombre|lip|blush|retwist|extension|unit|sew|press|headshot|senior|maternity|pilates|barre", re.I)
    for p in parts:
        p = re.sub(r"^(specializ\w+ in|specialist in)\s+", "", re.sub(r"[^\x20-\x7E]", "", p), flags=re.I).strip()
        low = p.lower()
        if re.search(r"service|specialist|planner|coordinator|team|artist|inquire|location|pigmentation|gracefully|los angeles|atlanta|houston|dallas|miami", low):
            continue
        if not vocab.search(p) or re.search(r"\b(but|make|your|you|we|our|for the|in the)\b", low):
            continue
        if len(p) < 3 or len(p) > 34 or re.search(r"\d{3}|@|\.com|\.me|book|dm|link|text|call|open|located|based|license|experience|years|deposit|welcome|policy|policies|accepting|appointment|private|studio|suite|tx|ga|fl|il|az|tn|nc|nv|ny|ca\b", low):
            continue
        keep.append(p.title() if p.isupper() else p[:1].upper() + p[1:])
    defaults = {"nail": ["Gel-X full set", "Structured manicure", "Pedicure"], "lash": ["Classic set", "Hybrid set", "Lash fill"],
                "brow": ["Brow shaping", "Brow lamination", "Touch up"], "braid": ["Knotless braids", "Boho braids", "Stitch braids"],
                "hair": ["Silk press", "Colour", "Cut and style"], "makeup": ["Soft glam", "Bridal makeup", "Event makeup"],
                "tattoo": ["Small piece", "Half day session", "Full day session"], "barber": ["Haircut", "Cut and beard", "House call"],
                "photo": ["Portrait session", "Family session", "Wedding coverage"], "cake": ["Custom cake", "Cupcakes", "Cookies"],
                "coach": ["1 on 1 training", "Online coaching", "Program design"], "event": ["Consultation", "Full planning", "Day-of coordination"],
                "skin": ["Signature facial", "Acne facial", "Lash lift"], "massage": ["60 min massage", "90 min massage", "Mobile session"],
                "detail": ["Interior detail", "Exterior detail", "Ceramic coating"], "default": ["Consultation", "Standard service", "Premium service"]}
    seen, out = set(), []
    for s in keep + defaults[niche]:
        k = s.lower()
        if k not in seen:
            seen.add(k)
            out.append(s)
    return out[:4]


NAMES = {'jamiecorso': 'Jamie Corso', 'themiamifacialist': 'The Miami Facialist', 'kslskin': 'KSL Skin', 'chicnailsatd': 'Chic Nails ATD', 'keiananguyen': 'Keiana Nguyen', 'getfitwithfaryn': 'Get Fit With Faryn', 'cinthiasbeautyy': "Cinthia's Beauty", 'joelmelchor': 'Joel Melchor', 'leswanbakery': 'Leswan Bakery', 'memorialbakeryhtx': 'Memorial Bakery HTX', 'phillyblackdabarber': 'Philly Black Da Barber', 'amairanymua': 'Amairany MUA', 'bpaynee': 'B. Paynee', 'alyonaveklenko': 'Alyona Veklenko', 'maciecrumb': 'Macie Crumb', 'flamedongphoto': 'Flamedong Photo', 'juliahitzphotography': 'Julia Hitz Photography', 'carmelcakery': 'Carmel Cakery', 'grandmasbakerydfw': "Grandma's Bakery DFW", 'irrrresistablenails': 'Irresistable Nails', 'adimiztattoo': 'Adimiz Tattoo', 'lyndseyphotoandfilm': 'Lyndsey Photo and Film', 'minaliakhud': 'Mina Liakhud', 'fluffnbuffatx': 'Fluff n Buff ATX', 'mgdetailing': 'MG Detailing', 'dottiedosmobilegrooming': "Dottie Do's Mobile Grooming", 'epicdjsent': 'Epic DJs Ent', 'bossaflor': 'Bossa Flor', 'djaboutbusinessatl': 'DJ About Business ATL', 'davesflowersla': "Dave's Flowers LA", 'nailsbyyosary': 'Nails by Yosary', 'tadollstudios': 'Ta Doll Studios', 'linkaodomphotography': 'Linka Odom Photography', 'iamaudibeatz': 'I Am Audi Beatz', 'dewybydej': 'Dewy by Dej', 'amiraclebraidsllc': 'A Miracle Braids', 'illestbeauty': 'Illest Beauty', 'loveslashbar': 'Loves Lash Bar', 'outnailedd': 'Out Nailed', 'lashedbyjas1': 'Lashed by Jas', 'msmakeupartistry': 'MS Makeup Artistry', 'natalyadidit': 'Natalya Did It', 'nickstcmua': 'Nick STC MUA', 'beetchabraids': 'Beetcha Braids', 'crownedbykrys': 'Crowned by Krys', 'steffxink': 'Steff x Ink', 'sarahbnails': 'Sarah B Nails', 'fabsnailbar': "Fab's Nail Bar", 'slayedbyzeyy': 'Slayed by Zeyy', 'orgnailsbyming': 'Nails by Ming', 'wsignaturetouch': 'W Signature Touch', 'hannahairsd': 'Hanna Hair SD', 'lashesxs0highly': 'Lashes So Highly', 'idovideographyatlanta': 'I Do Videography Atlanta', 'opalnaillabvb': 'Opal Nail Lab VB', 'garagebarbershopsac': 'Garage Barbershop SAC', 'naildbyshorty': 'Naild by Shorty', 'browdphx': 'Browd PHX', 'lashexcluzive': 'Lash Excluzive', 'blendsnailstudio': 'Blends Nail Studio', 'acrylicsbyallyse': 'Acrylics by Allyse', 'finelinesbykayla': 'Fine Lines by Kayla', 'nailsbyle': 'Nails by Le', 'sprayberrystudios': 'Sprayberry Studios', 'southfieldsalon': 'Southfield Salon', 'braidedbymo': 'Braided by Mo', 'lavenderwlashes': 'Lavender Wink Lashes', 'newyorkthenailguy': 'New York the Nail Guy', 'theartant': 'The Art Ant', 'enchantingchair': 'Enchanting Chair', 'timalooks': 'Tima Looks', 'nailsxmai': 'Nails x Mai'}


def display_name(lead):
    k = re.sub(r"[^a-z0-9]", "", lead["handle"].lower())
    if k in NAMES:
        return NAMES[k]
    try:
        import wordninja
        parts = wordninja.split(re.sub(r"[^a-z]", "", lead["handle"].lower()))
        ok = {"by", "of", "the", "and", "my", "on", "in", "co", "la", "atl", "tx", "htx", "nyc"}
        merged = []
        for w in parts:  # "beautyy" -> beauty + y: fold a repeated letter back in
            if len(w) == 1 and merged and merged[-1].endswith(w):
                merged[-1] += w
            else:
                merged.append(w)
        parts = merged
        short = [w for w in parts if len(w) < 3 and w not in ok]
        if parts and len(parts) <= 5 and (not short or (len(short) == 1 and parts[-1] in short and len(parts) > 1)):
            return " ".join(w.upper() if w in ("atl", "tx", "htx", "nyc", "la") or (len(w) < 3 and w not in ok) else (w if w in ("by", "of", "the", "and", "on", "in") and i else w.title()) for i, w in enumerate(parts))
    except ImportError:
        pass
    return re.sub(r"[_.]+", " ", lead["handle"]).strip().title()
    bio = lead.get("bio", "")
    m = re.match(r"\s*([A-Z][\w'&.]+(?: [A-Z][\w'&.]+){0,3})\s*\|", bio)
    name = m.group(1) if m and not re.search(r"Artist|Service|Studio$|Salon$|Shop$|Care|Business|Bakery|Florist|Photographer|Trainer|Coach|Planner|Groomer|Entrepreneur|Product", m.group(1)) else ""
    return name or lead["handle"].replace("_", " ").replace(".", " ").strip().title()


MODES = {
    "Booking and deposit system": "booking", "Own website with booking built in": "booking", "Website with booking": "booking",
    "Booking with travel pricing": "travel", "Waitlist and booking-release system": "waitlist", "Online cake ordering system": "order",
    "Coaching platform": "coaching", "Course and class booking": "classes", "One page that converts": "booking",
    "Website fix that brings enquiries": "booking",
}

CSS = """
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--ink);font:16px/1.6 var(--body),system-ui,sans-serif;-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--disp),Georgia,serif;font-weight:600;letter-spacing:-.015em;line-height:1.08}
.wrap{width:min(1120px,100% - 40px);margin:0 auto}
.bar{background:var(--ink);color:var(--bg);font-size:12.5px;text-align:center;padding:8px 14px}
nav{display:flex;justify-content:space-between;align-items:center;padding:22px 0}
nav b{font-family:var(--disp);font-size:21px}nav a{color:inherit;text-decoration:none;font-size:14.5px;margin-left:22px;opacity:.75}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:14px 24px;border-radius:999px;border:0;background:var(--acc);color:#fff;font:600 15px var(--body);cursor:pointer;text-decoration:none;transition:transform .2s,opacity .2s}
.btn:hover{transform:translateY(-2px)}.btn.ghost{background:transparent;color:var(--ink);border:1.5px solid var(--ink)}.btn:disabled{opacity:.4;cursor:not-allowed;transform:none}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center;padding:56px 0 72px}
.eyebrow{font-size:12.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--acc);font-weight:700;margin-bottom:16px}
.hero h1{font-size:clamp(40px,6vw,74px)}.hero p{font-size:18px;opacity:.78;margin:20px 0 28px;max-width:520px}
.card{background:var(--soft);border-radius:22px;padding:26px}
.app{background:var(--bg);border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);border-radius:22px;padding:24px;box-shadow:0 30px 70px -40px color-mix(in srgb,var(--ink) 60%,transparent)}
.steps{display:flex;gap:6px;margin-bottom:18px}.steps i{flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,var(--ink) 12%,transparent)}.steps i.on{background:var(--acc)}
.opt{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;padding:14px 16px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--ink) 14%,transparent);background:transparent;color:inherit;font:15px var(--body);cursor:pointer;margin-bottom:10px;transition:border-color .2s,background .2s}
.opt.sel,.opt:hover{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,transparent)}
.opt small{opacity:.65}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:8px 0 14px}.days button,.times button{padding:10px 0;border-radius:10px;border:1.5px solid color-mix(in srgb,var(--ink) 12%,transparent);background:transparent;color:inherit;font:13px var(--body);cursor:pointer}
.days button.sel,.times button.sel{background:var(--acc);border-color:var(--acc);color:#fff}.days button:disabled{opacity:.3;cursor:not-allowed}
.times{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
label{display:block;font-size:13px;font-weight:600;margin:10px 0 6px}input,select,textarea{width:100%;padding:12px 14px;border-radius:12px;border:1.5px solid color-mix(in srgb,var(--ink) 14%,transparent);background:transparent;color:inherit;font:15px var(--body)}
.sum{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed color-mix(in srgb,var(--ink) 18%,transparent);font-size:15px}
.done{text-align:center;padding:24px 6px}.done h3{font-size:30px;margin:10px 0}
.note{font-size:12.5px;opacity:.6;margin-top:12px}
section{padding:72px 0;border-top:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}section h2{font-size:clamp(30px,4vw,46px);margin-bottom:12px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:28px}.grid3 .card h3{font-size:22px;margin-bottom:6px}
.why{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
.why ul{list-style:none}.why li{padding:14px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}
footer{padding:40px 0 60px;font-size:13.5px;opacity:.7}
.dash{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.dash div{background:var(--soft);border-radius:14px;padding:14px}.dash b{display:block;font-size:24px;font-family:var(--disp)}
@media(max-width:860px){.hero,.why{grid-template-columns:1fr}.grid3{grid-template-columns:1fr}nav a{display:none}}
"""


def page(lead):
    mode = MODES.get(lead["solution"], "booking")
    niche = theme_for(lead.get("about", "")) if theme_for(lead.get("about", "")) != "default" else theme_for(lead.get("bio", ""))
    disp, body, bg, ink, acc, soft = THEMES[niche]
    name = display_name(lead)
    svcs = services_from(lead.get("bio", ""), niche)
    city = ""
    m = re.search(r"(Atlanta|Houston|Dallas|Chicago|Miami|Phoenix|Orlando|Los Angeles|Detroit|Memphis|Charlotte|Nashville|Philadelphia|Austin|Denver|Las Vegas|Tampa|Brooklyn|Plano|San Antonio|Scottsdale|Marietta|Fayetteville|Henderson|Duncanville|Carrollton|Katy|Pearland|Raleigh|St Pete)", lead.get("bio", "") + " " + lead.get("about", ""), re.I)
    if m:
        city = m.group(1).title()
    headline = {"booking": "Book your spot in under a minute.", "travel": "We come to you. Book it in a minute.",
                "waitlist": "Never miss when the books open.", "order": "Order your cake, no back and forth.",
                "coaching": "Coaching that fits your life.", "classes": "Learn it properly. Reserve your seat."}[mode]
    sub = {"booking": "Pick the service, choose a time that suits you, pay a small deposit to hold it. You get a reminder before your visit.",
           "travel": "Tell us where you are, see the travel fee straight away, pick a time and hold it with a deposit.",
           "waitlist": "Join the list and get a message the moment new dates are released. Cancellations are offered to the list first.",
           "order": "Choose the cake, size and flavour, pick your date, see the price and pay the deposit. Your order is confirmed on the spot.",
           "coaching": "Apply in two minutes, choose your package and get your plan, check-ins and progress in one place.",
           "classes": "See the dates and seats left, pay online and get your course material straight after."}[mode]
    data = dict(mode=mode, services=svcs, name=name)
    fonts = f"{disp.replace(' ', '+')}:wght@500;600&family={body.replace(' ', '+')}:wght@400;600;700"
    where = f" in {e(city)}" if city and city.lower() not in lead.get("about", "").lower() else ""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(name)} | Working sample</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={fonts}&display=swap" rel="stylesheet">
<style>:root{{--bg:{bg};--ink:{ink};--acc:{acc};--soft:{soft};--disp:'{disp}';--body:'{body}'}}{CSS}</style></head><body>
<div class="bar">Working sample made for @{e(lead['handle'])} by Evans Ademilua. Prices and times are sample values until you send yours.</div>
<div class="wrap"><nav><b>{e(name)}</b><div><a href="#services">Services</a><a href="#how">How it works</a><a href="#book">Book</a></div></nav>
<header class="hero"><div><p class="eyebrow">{e(lead.get('about','').split(',')[0] or name)}{where}</p><h1>{headline}</h1><p>{sub}</p>
<a class="btn" href="#book">Try it now</a></div><div class="app" id="book"><div id="appRoot"></div></div></header>
<section id="services"><h2>What you can book</h2><p style="opacity:.75">Taken from your own page. You can add, rename or remove anything.</p>
<div class="grid3">{''.join(f'<div class="card"><h3>{e(s)}</h3><p style="opacity:.7">Short description, length and price set by you.</p></div>' for s in svcs[:3])}</div></section>
<section id="how" class="why"><div><h2>Why this pays for itself</h2><p style="opacity:.75">{e(lead['problem'])}</p></div>
<ul><li><b>Fewer messages.</b> Clients see everything and book without a chat.</li><li><b>Deposits up front.</b> No-shows cost you less, and you stop chasing payments.</li>
<li><b>Reminders.</b> Automatic messages before every appointment.</li><li><b>Works from your bio.</b> One link does the whole job.</li></ul></section>
<footer>Working sample by Evans Ademilua (Large Technologies). Nothing on this page is live or takes real payments.</footer></div>
<script>const D={json.dumps(data)};{JS}</script></body></html>"""


JS = r"""
const R=document.getElementById('appRoot');const st={step:0,svc:null,day:null,time:null,extra:{}};
const fmt=n=>'$'+n.toFixed(0);const price=i=>[65,85,120,150][i%4];
function steps(n,t){return '<div class="steps">'+Array.from({length:t},(_,i)=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')+'</div>'}
function days(){const out=[];const d=new Date();for(let i=1;i<=14;i++){const x=new Date(d);x.setDate(d.getDate()+i);out.push(x)}return out}
function svcStep(title){return steps(0,3)+'<h3 style="font-size:24px;margin-bottom:12px">'+title+'</h3>'+D.services.map((s,i)=>'<button class="opt '+(st.svc===i?'sel':'')+'" data-s="'+i+'"><span>'+s+'</span><small>from '+fmt(price(i))+'</small></button>').join('')+'<button class="btn" style="width:100%;margin-top:6px" '+(st.svc===null?'disabled':'')+' data-next>Continue</button>'}
function timeStep(extra){const ds=days();return steps(1,3)+'<h3 style="font-size:24px">Pick a day and time</h3><div class="days">'+ds.map((d,i)=>'<button data-d="'+i+'" class="'+(st.day===i?'sel':'')+'" '+(d.getDay()===0?'disabled':'')+'>'+d.toLocaleDateString('en-US',{weekday:'short'}).slice(0,2)+'<br>'+d.getDate()+'</button>').join('')+'</div><div class="times">'+['10:00','11:30','1:00','2:30','4:00','5:30'].map(t=>'<button data-t="'+t+'" class="'+(st.time===t?'sel':'')+'">'+t+'</button>').join('')+'</div>'+(extra||'')+'<button class="btn" style="width:100%" '+(st.day===null||!st.time?'disabled':'')+' data-next>Continue</button>'}
function payStep(lines){const tot=lines.reduce((a,l)=>a+l[1],0);const dep=Math.round(tot*0.3);return steps(2,3)+'<h3 style="font-size:24px;margin-bottom:10px">Hold it with a deposit</h3>'+lines.map(l=>'<div class="sum"><span>'+l[0]+'</span><b>'+fmt(l[1])+'</b></div>').join('')+'<div class="sum"><span>Deposit today (30%)</span><b>'+fmt(dep)+'</b></div><label>Your name</label><input placeholder="Full name"><label>Phone for reminders</label><input placeholder="(555) 000 0000"><button class="btn" style="width:100%;margin-top:14px" data-next>Pay '+fmt(dep)+' deposit</button><p class="note">Sample only. In the real version this takes card or Apple Pay.</p>'}
function done(msg){return '<div class="done"><p class="eyebrow">Confirmed</p><h3>'+msg+'</h3><p style="opacity:.7">'+(D.mode==='waitlist'?'You would get a text the moment new dates open.':'A confirmation and a reminder the day before would go out automatically.')+'</p><button class="btn ghost" style="margin-top:16px" data-reset>Try again</button></div>'}
function render(){const m=D.mode;let h='';const ds=days();
 if(m==='booking'||m==='travel'){if(st.step===0)h=svcStep('Choose a service');else if(st.step===1)h=timeStep(m==='travel'?'<label>Your address or zip code</label><input data-zip placeholder="e.g. 77057" value="'+(st.extra.zip||'')+'"><p class="note">Travel fee: '+(st.extra.zip?fmt(15+(parseInt(st.extra.zip.slice(-2))||0)%25):'enter a zip code')+'</p>':'');else if(st.step===2){const l=[[D.services[st.svc],price(st.svc)]];if(m==='travel')l.push(['Travel fee',15+(parseInt((st.extra.zip||'0').slice(-2))||0)%25]);h=payStep(l)}else h=done(D.services[st.svc]+', '+ds[st.day].toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})+' at '+st.time)}
 else if(m==='waitlist'){if(st.step===0)h=steps(0,2)+'<h3 style="font-size:24px">Books are closed right now</h3><p style="opacity:.75;margin:8px 0 14px">Join the list and get a text the moment the next dates open. Cancellations go to the list first.</p>'+D.services.map((s,i)=>'<button class="opt '+(st.svc===i?'sel':'')+'" data-s="'+i+'"><span>'+s+'</span></button>').join('')+'<label>Phone</label><input placeholder="(555) 000 0000"><button class="btn" style="width:100%;margin-top:14px" '+(st.svc===null?'disabled':'')+' data-next>Join the waitlist</button>';else h=done('You are on the list for '+D.services[st.svc])}
 else if(m==='order'){const sizes=[['6 inch, serves 10',0],['8 inch, serves 20',35],['2 tier, serves 40',95]];const fl=['Vanilla','Chocolate','Red velvet','Lemon'];if(st.step===0)h=svcStep('What would you like?');else if(st.step===1)h=steps(1,3)+'<h3 style="font-size:24px">Size and flavour</h3>'+sizes.map((s,i)=>'<button class="opt '+(st.extra.size===i?'sel':'')+'" data-size="'+i+'"><span>'+s[0]+'</span><small>+'+fmt(s[1])+'</small></button>').join('')+'<label>Flavour</label><select data-fl>'+fl.map(f=>'<option>'+f+'</option>').join('')+'</select><label>Date needed (at least 14 days away)</label><input type="date" data-date value="'+(st.extra.date||'')+'"><label>Pickup or delivery</label><select data-pick><option>Pickup</option><option>Delivery</option></select><button class="btn" style="width:100%;margin-top:14px" '+(st.extra.size===undefined||!st.extra.date?'disabled':'')+' data-next>Continue</button>';else if(st.step===2)h=payStep([[D.services[st.svc],price(st.svc)],[sizes[st.extra.size][0],sizes[st.extra.size][1]]]);else h=done('Order placed for '+st.extra.date)}
 else if(m==='coaching'){const pk=[['Monthly online coaching',149],['3 month transformation',399],['1 on 1 in person, 8 sessions',520]];if(st.step===0)h=steps(0,3)+'<h3 style="font-size:24px">Quick application</h3><label>Your main goal</label><select data-goal><option>Lose fat</option><option>Build strength</option><option>Feel better day to day</option></select><label>Training experience</label><select><option>New to training</option><option>Some experience</option><option>Experienced</option></select><label>Days a week you can train</label><select><option>2</option><option>3</option><option>4+</option></select><button class="btn" style="width:100%;margin-top:14px" data-next>See my options</button>';else if(st.step===1)h=steps(1,3)+'<h3 style="font-size:24px">Choose your package</h3>'+pk.map((p,i)=>'<button class="opt '+(st.svc===i?'sel':'')+'" data-s="'+i+'"><span>'+p[0]+'</span><small>'+fmt(p[1])+'</small></button>').join('')+'<button class="btn" style="width:100%" '+(st.svc===null?'disabled':'')+' data-next>Continue</button>';else if(st.step===2)h=payStep([[pk[st.svc][0],pk[st.svc][1]]]).replace('Hold it with a deposit','Secure your spot');else h='<div><p class="eyebrow">Client area preview</p><h3 style="font-size:26px;margin-bottom:6px">Welcome in. Here is week 1.</h3><div class="dash"><div><b>3</b>workouts this week</div><div><b>Fri</b>next check-in</div><div><b>0%</b>to your goal</div></div><button class="opt"><span>Day 1: Full body strength</span><small>45 min</small></button><button class="opt"><span>Day 2: Walk and mobility</span><small>30 min</small></button><button class="opt"><span>Weekly check-in form</span><small>Friday</small></button><button class="btn ghost" data-reset>Start again</button></div>'}
 else if(m==='classes'){const cl=[['Beginner class',3,249],['Advanced class',5,349],['Private 1 on 1',1,450]];if(st.step===0)h=steps(0,3)+'<h3 style="font-size:24px;margin-bottom:12px">Upcoming classes</h3>'+cl.map((c,i)=>'<button class="opt '+(st.svc===i?'sel':'')+'" data-s="'+i+'"><span>'+c[0]+'<br><small>'+ds[3+i*5].toLocaleDateString('en-US',{month:'short',day:'numeric'})+' · '+c[1]+' seats left</small></span><small>'+fmt(c[2])+'</small></button>').join('')+'<button class="btn" style="width:100%" '+(st.svc===null?'disabled':'')+' data-next>Reserve a seat</button>';else if(st.step===1){st.step=2;return render()}else if(st.step===2)h=payStep([[cl[st.svc][0],cl[st.svc][2]]]);else h=done('Seat reserved. Your course material unlocks now.')}
 R.innerHTML=h}
R.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.s!==undefined)st.svc=+b.dataset.s;if(b.dataset.d!==undefined)st.day=+b.dataset.d;if(b.dataset.t)st.time=b.dataset.t;if(b.dataset.size!==undefined)st.extra.size=+b.dataset.size;if(b.hasAttribute('data-next'))st.step++;if(b.hasAttribute('data-reset')){st.step=0;st.svc=null;st.day=null;st.time=null;st.extra={}}render()});
R.addEventListener('input',ev=>{if(ev.target.dataset.zip!==undefined){st.extra.zip=ev.target.value;const p=R.querySelector('.note');if(p)p.textContent='Travel fee: '+(st.extra.zip?'$'+(15+(parseInt(st.extra.zip.slice(-2))||0)%25):'enter a zip code')}if(ev.target.dataset.date!==undefined){st.extra.date=ev.target.value;render()}});
render();
"""


def slug(h):
    return re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-")


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    rows = plan["used"] if isinstance(plan, dict) else plan
    want = set(sys.argv[2:])
    n = 0
    for lead in rows:
        if want and lead["handle"] not in want:
            continue
        out = os.path.join(ROOT, "s", slug(lead["handle"]))
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(page(lead))
        n += 1
    print(n, "samples written to", os.path.join(ROOT, "s"))


if __name__ == "__main__":
    main()
