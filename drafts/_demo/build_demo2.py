#!/usr/bin/env python3
"""Animated working samples (v2): the same working booking/order/coaching flows as v1, wrapped in a motion-led site.

python drafts/_demo/build_demo2.py <plan.json> [handle ...]   -> s/<slug>/index.html, using photos in s/<slug>/img/ if present
Motion: Lenis smooth scroll, GSAP ScrollTrigger reveals, split headline, curtain image reveals, parallax,
a pinned sideways photo gallery, scroll-lit statement text, magnetic buttons, a cursor that grows over photos.
Three layout variants and per-niche type and colour, so no two samples look the same. Respects reduced motion.
"""
import hashlib, html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_demo import THEMES, MODES, JS as APPJS, CSS as APPCSS, theme_for, services_from, display_name, slug  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
e = html.escape

CSS = """
html.lenis{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}
html,body{overflow-x:clip}
::selection{background:var(--acc);color:#fff}
.top{position:fixed;inset:0 0 auto 0;z-index:40;display:flex;justify-content:space-between;align-items:center;padding:18px clamp(18px,4vw,48px);mix-blend-mode:difference;color:#fff}
.top b{font-family:var(--disp);font-size:20px;font-weight:600;letter-spacing:-.01em}
.top nav{display:flex;gap:26px;padding:0}.top nav a{color:#fff;text-decoration:none;font-size:14px;opacity:.85;margin:0}
.notice{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:41;background:var(--ink);color:var(--bg);font-size:12px;padding:8px 14px;border-radius:99px;opacity:.88;white-space:nowrap}
.hero2{position:relative;min-height:100svh;display:grid;align-items:end;padding:120px clamp(18px,4vw,48px) 56px;overflow:hidden}
.hero2 .media{position:absolute;inset:0;z-index:0}
.hero2 .media img,.hero2 .media .art{width:100%;height:118%;object-fit:cover;will-change:transform}
.hero2 .media::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.62))}
.hero2 .copy{position:relative;z-index:2;color:#fff;max-width:1100px}
.kick{display:inline-block;font-size:12.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;margin-bottom:18px;opacity:.9}
.big{font-family:var(--disp);font-weight:600;font-size:clamp(46px,9vw,132px);line-height:.95;letter-spacing:-.03em}
.big .w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em}.big .w>span{display:inline-block;will-change:transform}
.hero2 p{font-size:clamp(16px,1.6vw,19px);max-width:560px;margin:22px 0 30px;opacity:.9}
.v-split .hero2{grid-template-columns:1.05fr .95fr;align-items:center;gap:48px;color:var(--ink)}
.v-split .hero2 .media{position:relative;inset:auto;height:78svh;border-radius:28px;overflow:hidden;order:2}
.v-split .hero2 .media::after{background:none}.v-split .hero2 .copy{color:var(--ink)}
.v-split .top{mix-blend-mode:normal;color:var(--ink);background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}.v-split .top nav a{color:var(--ink)}
.v-editorial .hero2{align-items:center;text-align:center;justify-items:center}
.v-editorial .hero2 .copy{display:flex;flex-direction:column;align-items:center}
.v-editorial .hero2 p{margin-left:auto;margin-right:auto}
.mag{display:inline-flex;align-items:center;gap:10px;padding:16px 28px;border-radius:999px;background:var(--acc);color:#fff;text-decoration:none;font:600 15px var(--body);border:0;cursor:pointer;will-change:transform;transition:background .3s}
.mag.ghost{background:transparent;color:inherit;border:1.5px solid currentColor}
.wrap2{width:min(1240px,100% - 40px);margin:0 auto}
.sec{padding:clamp(80px,12vw,150px) 0;border:0}
.sec h2{font-family:var(--disp);font-size:clamp(34px,5vw,72px);line-height:1;letter-spacing:-.025em;margin-bottom:22px}
.lead{font-size:clamp(17px,1.5vw,20px);opacity:.75;max-width:620px}
.booking{display:grid;grid-template-columns:1fr minmax(320px,460px);gap:clamp(28px,5vw,72px);align-items:start}
.booking .stick{position:sticky;top:96px}
.reveal-img{position:relative;overflow:hidden;border-radius:22px;clip-path:inset(100% 0 0 0)}
.reveal-img img,.reveal-img .art{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.25);transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.reveal-img:hover img{transform:scale(1.06)!important}
.svc{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:46px}
.svc .c{position:relative;padding:30px 26px 28px;border-radius:22px;background:var(--soft);overflow:hidden;isolation:isolate;transition:transform .4s cubic-bezier(.2,.7,.2,1)}
.svc .c::before{content:"";position:absolute;inset:0;background:var(--acc);transform:translateY(101%);transition:transform .5s cubic-bezier(.7,0,.2,1);z-index:-1}
.svc .c:hover{transform:translateY(-6px);color:#fff}.svc .c:hover::before{transform:none}
.svc .n{font-family:var(--disp);font-size:15px;opacity:.6}.svc h3{font-family:var(--disp);font-size:26px;margin:40px 0 8px}
.hz{height:100svh;overflow:hidden;display:flex;align-items:center}
.hz .track{display:flex;gap:22px;padding-left:clamp(18px,6vw,90px);will-change:transform}
.hz .ph{flex:0 0 auto;width:clamp(240px,30vw,420px);aspect-ratio:4/5;border-radius:22px;overflow:hidden;position:relative}
.hz .ph img,.hz .ph .art{width:100%;height:100%;object-fit:cover;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.hz .ph:hover img{transform:scale(1.07)}
.hz .intro{flex:0 0 auto;width:clamp(260px,32vw,460px);padding-right:30px}
.statement{font-family:var(--disp);font-size:clamp(28px,4.2vw,58px);line-height:1.12;letter-spacing:-.02em;max-width:1100px}
.statement span{opacity:.16;transition:opacity .2s}
.why2{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:56px}
.why2 div{border-top:1.5px solid color-mix(in srgb,var(--ink) 18%,transparent);padding-top:18px}
.why2 b{display:block;font-family:var(--disp);font-size:22px;margin-bottom:6px}
.end{padding:clamp(90px,14vw,180px) 0 120px;text-align:center}
.end .big{font-size:min(clamp(52px,12vw,190px),calc(88vw / (var(--L,8) * .6)));overflow-wrap:anywhere}
.cursor{position:fixed;left:0;top:0;width:12px;height:12px;border-radius:50%;background:var(--acc);pointer-events:none;z-index:60;transform:translate(-50%,-50%);transition:width .3s,height .3s,opacity .3s;mix-blend-mode:multiply;opacity:0}
.cursor.big{width:86px;height:86px;opacity:.35}
.art{background:radial-gradient(120% 80% at 20% 10%,var(--acc),transparent 60%),radial-gradient(90% 70% at 90% 90%,var(--soft),transparent 60%),var(--ink)}
@media(max-width:900px){.booking,.v-split .hero2{grid-template-columns:1fr}.booking .stick{position:static}.svc,.why2{grid-template-columns:1fr 1fr}.top nav{display:none}.v-split .hero2 .media{height:52svh;order:0}.notice{white-space:normal;width:calc(100% - 32px);text-align:center}}
@media(max-width:560px){.svc,.why2{grid-template-columns:1fr}}
@media(hover:none){.cursor{display:none}}
@media(prefers-reduced-motion:reduce){.reveal-img{clip-path:none}.reveal-img img{transform:none}.statement span{opacity:1}}
"""

MOTION = r"""
(()=>{const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const words=document.querySelectorAll('[data-split]');words.forEach(el=>{el.innerHTML=el.textContent.trim().split(/\s+/).map(w=>'<span class="w"><span>'+w+'</span></span>').join(' ')});
const st=document.querySelector('.statement');if(st){st.innerHTML=st.textContent.trim().split(/\s+/).map(w=>'<span>'+w+' </span>').join('')}
if(reduce||!window.gsap){document.querySelectorAll('.reveal-img').forEach(x=>x.style.clipPath='none');return}
gsap.registerPlugin(ScrollTrigger);
const lenis=new Lenis({lerp:.09});window.__lenis=lenis;lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',ev=>{const t=document.querySelector(a.getAttribute('href'));if(t){ev.preventDefault();lenis.scrollTo(t,{offset:-70})}}));
gsap.from('.hero2 .big .w>span',{yPercent:110,duration:1.1,ease:'expo.out',stagger:.06,delay:.15});
gsap.from('.hero2 .kick, .hero2 p, .hero2 .mag',{y:24,opacity:0,duration:.9,ease:'power3.out',stagger:.08,delay:.55});
const hm=document.querySelector('.hero2 .media img, .hero2 .media .art');if(hm){gsap.fromTo(hm,{scale:1.18},{scale:1,duration:1.8,ease:'expo.out'});gsap.to(hm,{yPercent:12,ease:'none',scrollTrigger:{trigger:'.hero2',start:'top top',end:'bottom top',scrub:true}})}
document.querySelectorAll('.sec h2[data-split]').forEach(h=>gsap.from(h.querySelectorAll('.w>span'),{yPercent:110,duration:1,ease:'expo.out',stagger:.05,scrollTrigger:{trigger:h,start:'top 85%'}}));
document.querySelectorAll('.reveal-img').forEach(b=>{gsap.to(b,{clipPath:'inset(0% 0 0 0)',duration:1.3,ease:'expo.inOut',scrollTrigger:{trigger:b,start:'top 80%'}});const i=b.querySelector('img,.art');if(i)gsap.to(i,{scale:1,duration:1.6,ease:'expo.out',scrollTrigger:{trigger:b,start:'top 80%'}})});
gsap.from('.svc .c',{y:60,opacity:0,duration:1,ease:'power3.out',stagger:.1,scrollTrigger:{trigger:'.svc',start:'top 80%'}});
gsap.from('.why2 div',{y:40,opacity:0,duration:.9,ease:'power3.out',stagger:.08,scrollTrigger:{trigger:'.why2',start:'top 85%'}});
const tr=document.querySelector('.hz .track');if(tr&&innerWidth>700){gsap.to(tr,{x:()=>-(tr.scrollWidth-innerWidth+60),ease:'none',scrollTrigger:{trigger:'.hz',start:'top top',end:()=>'+='+(tr.scrollWidth-innerWidth),pin:true,scrub:1,invalidateOnRefresh:true}})}
if(st){gsap.to(st.querySelectorAll('span'),{opacity:1,stagger:.05,ease:'none',scrollTrigger:{trigger:st,start:'top 80%',end:'bottom 45%',scrub:true}})}
gsap.from('.end .big .w>span',{yPercent:110,duration:1.2,ease:'expo.out',stagger:.07,scrollTrigger:{trigger:'.end',start:'top 75%'}});
document.querySelectorAll('.mag').forEach(m=>{m.addEventListener('mousemove',ev=>{const r=m.getBoundingClientRect();gsap.to(m,{x:(ev.clientX-r.left-r.width/2)*.3,y:(ev.clientY-r.top-r.height/2)*.4,duration:.4,ease:'power3.out'})});m.addEventListener('mouseleave',()=>gsap.to(m,{x:0,y:0,duration:.6,ease:'elastic.out(1,.4)'}))});
const c=document.querySelector('.cursor');if(c&&matchMedia('(hover:hover)').matches){c.style.opacity=1;const xs=gsap.quickTo(c,'x',{duration:.35,ease:'power3'}),ys=gsap.quickTo(c,'y',{duration:.35,ease:'power3'});addEventListener('mousemove',ev=>{xs(ev.clientX);ys(ev.clientY)});document.querySelectorAll('.reveal-img,.hz .ph,.hero2 .media').forEach(el=>{el.addEventListener('mouseenter',()=>c.classList.add('big'));el.addEventListener('mouseleave',()=>c.classList.remove('big'))})}
})();
"""


def pick(seed, opts):
    return opts[int(hashlib.md5(seed.encode()).hexdigest(), 16) % len(opts)]


def photos(sl):
    d = os.path.join(ROOT, "s", sl, "img")
    if not os.path.isdir(d):
        return []
    return sorted(f for f in os.listdir(d) if f.lower().endswith(".jpg"))


def media(srcs, i, alt):
    if srcs:
        return f'<img src="img/{srcs[i % len(srcs)]}" alt="{e(alt)}" loading="{"eager" if i == 0 else "lazy"}">'
    return '<div class="art" role="img" aria-label="' + e(alt) + '"></div>'


def page(lead):
    sl = slug(lead["handle"])
    mode = MODES.get(lead["solution"], "booking")
    niche = theme_for(lead.get("about", "")) if theme_for(lead.get("about", "")) != "default" else theme_for(lead.get("bio", ""))
    disp, body, bg, ink, acc, soft = THEMES[niche]
    name = display_name(lead)
    svcs = services_from(lead.get("bio", ""), niche)
    imgs = photos(sl)
    variant = pick(lead["handle"] + "v", ["v-full", "v-split", "v-editorial"])
    about = (lead.get("about", "").split(",")[0] or name).strip()
    head = pick(lead["handle"] + "h", {
        "booking": ["Book in under a minute.", "Your next appointment, sorted.", "See it, love it, book it."],
        "travel": ["We come to you.", "Wherever you are, booked in a minute."],
        "waitlist": ["Be first when the books open.", "Never miss a release again."],
        "order": ["Order your cake, no back and forth.", "Made to order, ordered in minutes."],
        "coaching": ["Coaching that fits your life.", "Train smarter, with a plan that is yours."],
        "classes": ["Learn it properly.", "Reserve your seat in the next class."]}[mode])
    sub = {"booking": "Pick the service, choose a time that suits you and hold it with a small deposit. A reminder arrives before your visit.",
           "travel": "Tell us where you are, see the travel fee straight away, pick a time and hold it with a deposit.",
           "waitlist": "Join the list and get a text the moment new dates are released. Cancellations go to the list first.",
           "order": "Choose the cake, size and flavour, pick your date, see the price and pay the deposit. Confirmed on the spot.",
           "coaching": "Apply in two minutes, choose your package, then get your plan, check-ins and progress in one place.",
           "classes": "See the dates and seats left, pay online and get your course material straight after."}[mode]
    statement = lead["problem"].replace('"', "") + " This page fixes that."
    gal = "".join(f'<figure class="ph">{media(imgs, i + 1, name + " work")}</figure>' for i in range(max(5, min(len(imgs), 8))))
    fonts = f"{disp.replace(' ', '+')}:wght@500;600&family={body.replace(' ', '+')}:wght@400;600;700"
    hero_dark = variant != "v-split"
    data = dict(mode=mode, services=svcs, name=name)
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(name)} | Working sample</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={fonts}&display=swap" rel="stylesheet">
<style>:root{{--bg:{bg};--ink:{ink};--acc:{acc};--soft:{soft};--disp:'{disp}';--body:'{body}'}}{APPCSS}{CSS}</style></head>
<body class="{variant}"><div class="cursor" aria-hidden="true"></div>
<header class="top"><b>{e(name)}</b><nav><a href="#services">Services</a><a href="#work">Work</a><a href="#book">Book</a></nav></header>
<section class="hero2"><div class="media">{media(imgs, 0, name)}</div><div class="copy"><span class="kick">{e(about)}</span>
<h1 class="big" data-split>{e(head)}</h1><p>{e(sub)}</p><a class="mag" href="#book">Try it now</a></div></section>
<section class="sec" id="book"><div class="wrap2 booking"><div><h2 data-split>{e(pick(lead['handle'] + 'b', ['Try it right here.', 'It already works.', 'Go on, try it.']))}</h2>
<p class="lead">This is the working version. Click through it the way your client would. Prices and times are sample values until you send yours.</p>
<div class="reveal-img" style="margin-top:36px;aspect-ratio:16/10">{media(imgs, 1, name + ' work')}</div></div>
<div class="stick"><div class="app"><div id="appRoot"></div></div></div></div></section>
<section class="sec" id="services"><div class="wrap2"><h2 data-split>What you can book</h2><p class="lead">Taken from your own page. You can add, rename or remove anything.</p>
<div class="svc">{''.join(f'<div class="c"><span class="n">0{i + 1}</span><h3>{e(s)}</h3><p>Description, length and price set by you.</p></div>' for i, s in enumerate(svcs[:3]))}</div></div></section>
<section class="hz" id="work"><div class="track"><div class="intro"><h2 class="big" style="font-size:clamp(40px,5vw,78px)">The work speaks.</h2><p class="lead" style="margin-top:16px">Your best pieces, big and front and centre, the first thing a new client sees.</p></div>{gal}</div></section>
<section class="sec"><div class="wrap2"><p class="statement">{e(statement)}</p>
<div class="why2"><div><b>Fewer messages</b>Clients see everything and book without a chat.</div><div><b>Deposits up front</b>No-shows cost less, and no more chasing payments.</div><div><b>Reminders</b>Automatic messages before every appointment.</div><div><b>One link</b>It lives in your bio and does the whole job.</div></div></div></section>
<section class="end"><div class="wrap2"><h2 class="big" data-split style="--L:{max(len(w) for w in name.split())}">{e(name)}</h2><p class="lead" style="margin:18px auto 30px">A working sample made for @{e(lead['handle'])} by Evans Ademilua. Nothing here is live or takes real payments.</p><a class="mag" href="#book">Book a slot</a></div></section>
<div class="notice">Working sample made for @{e(lead['handle'])}. Sample prices and times.</div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script>const D={json.dumps(data)};{APPJS}{MOTION}</script></body></html>"""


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
    print(n, "animated samples written")


if __name__ == "__main__":
    main()
