#!/usr/bin/env python3
"""Builds concept draft sites for outreach. One config per business, one shared motion engine.
Run: python drafts/_gen/build.py            (all)
     python drafts/_gen/build.py lesa-property
Facts come from each business's own public site. Nothing is invented: a field left empty is not rendered.
"""
import html, json, os, sys
from sites import SITES

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
e = html.escape

CSS = r"""
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:auto}
html.lenis,html.lenis body{height:auto}
.lenis.lenis-smooth{scroll-behavior:auto!important}
body{background:var(--bg);color:var(--fg);font-family:var(--body);font-size:17px;line-height:1.6;overflow-x:hidden;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
h1,h2,h3{color:var(--head,inherit);font-family:var(--display);font-weight:var(--dw,600);line-height:1.04;letter-spacing:var(--ls,-.02em)}
.wrap{width:min(1240px,100% - 48px);margin:0 auto}
.eyebrow{font-size:12.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);font-weight:600;margin-bottom:18px}
.dark h2,.dark h3,.dark .step h3{color:var(--headdark,var(--ondark,var(--bg)))}
.dark .eyebrow{color:var(--accent2)}
.notice{background:var(--ink);color:var(--bg);font-size:12.5px;text-align:center;padding:8px 16px;letter-spacing:.02em}
nav.top{position:fixed;left:0;right:0;top:34px;z-index:50;transition:background .4s,top .4s,padding .4s;padding:18px 0}
nav.top.stuck{background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px);top:0;padding:12px 0}
nav.top.onimg:not(.stuck){color:#fff}
nav.top.onimg:not(.stuck) .brand img.pill{background:#fff;padding:6px 12px;border-radius:12px}
nav.top .in{display:flex;align-items:center;justify-content:space-between;gap:24px}
nav.top .brand{display:flex;align-items:center;gap:12px;font-family:var(--display);font-weight:700;font-size:20px}
nav.top .brand img{height:38px;width:auto}
nav.top ul{display:flex;gap:30px;list-style:none;font-size:14.5px}
nav.top ul a{opacity:.82;transition:opacity .2s}
nav.top ul a:hover{opacity:1}
.btn{display:inline-flex;align-items:center;gap:10px;padding:15px 28px;border-radius:999px;font-weight:600;font-size:15px;background:var(--accent);color:#fff;border:0;cursor:pointer;transition:transform .25s,background .25s;will-change:transform}
.btn.ghost{background:transparent;color:inherit;border:1.5px solid currentColor}
.btn:hover{transform:translateY(-2px)}
.hero{position:relative;min-height:100vh;display:flex;align-items:flex-end;overflow:hidden;color:#fff;background:#0a0a0a}
.hero.dark{background:#0a0a0a;color:#fff}
.hero .bg{position:absolute;inset:-6% 0;background-size:cover;background-position:center;will-change:transform}
.hero .shade{position:absolute;inset:0;background:var(--shade)}
.hero .content{position:relative;padding:150px 0 90px;width:100%}
.hero h1{color:#fff;font-size:clamp(44px,8.4vw,128px);max-width:14ch}
.hero .line{display:block;overflow:hidden;padding-bottom:.08em}
.hero .line span{display:block;transform:translateY(105%)}
.hero p.sub{max-width:560px;margin:26px 0 34px;font-size:clamp(17px,1.5vw,21px);opacity:0;color:rgba(255,255,255,.88)}
.hero .cta{display:flex;gap:14px;flex-wrap:wrap;opacity:0}
.split-hero{position:relative;min-height:100vh;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:40px;padding:150px 0 70px;overflow:hidden}
.split-hero h1{font-size:clamp(42px,6.6vw,104px)}
.split-hero .line{display:block;overflow:hidden;padding-bottom:.08em}
.split-hero .line span{display:block;transform:translateY(105%)}
.split-hero p.sub{max-width:520px;margin:26px 0 34px;font-size:clamp(17px,1.4vw,20px);opacity:0}
.split-hero .cta{display:flex;gap:14px;flex-wrap:wrap;opacity:0}
.split-hero .art{position:relative;height:min(78vh,720px)}
.split-hero .art .frame{position:absolute;inset:0;border-radius:var(--r,28px);overflow:hidden;clip-path:inset(100% 0 0 0)}
.split-hero .art img{width:100%;height:100%;object-fit:cover}
.split-hero .art.contain .frame{background:var(--card);display:grid;place-items:center}
.split-hero .art.contain img{object-fit:contain;padding:6%}
.blob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.5;pointer-events:none}
section.block{padding:clamp(80px,11vw,170px) 0;position:relative}
.dark{background:var(--ink);color:var(--ondark,var(--bg))}
.dark .card{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.12)}
h2.big{font-size:clamp(34px,5.2vw,78px);max-width:18ch}
.lead{max-width:640px;font-size:clamp(17px,1.35vw,20px);opacity:.82;margin-top:22px}
.grid{display:grid;gap:22px;margin-top:56px}
.grid.c3{grid-template-columns:repeat(3,1fr)}
.grid.c2{grid-template-columns:repeat(2,1fr)}
.card{background:var(--card);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);border-radius:var(--r,24px);padding:36px;transition:transform .35s,box-shadow .35s;position:relative;overflow:hidden}
.card:hover{transform:translateY(-6px);box-shadow:0 26px 50px -26px color-mix(in srgb,var(--ink) 40%,transparent)}
.card .n{font-family:var(--display);font-size:15px;color:var(--accent);margin-bottom:34px;display:block}
.card h3{font-size:clamp(22px,2vw,30px);margin-bottom:12px}
.card p{opacity:.78;font-size:16px}
.reveal{opacity:0;transform:translateY(40px)}
.story{display:grid;grid-template-columns:.9fr 1.1fr;gap:clamp(30px,6vw,100px);align-items:center}
.story .pic{border-radius:var(--r,28px);overflow:hidden;aspect-ratio:4/5;position:relative}
.story .pic img{position:absolute;inset:-8% 0;width:100%;height:116%;object-fit:cover}
.story p{margin-top:20px;opacity:.85;max-width:560px}
.steps{display:grid;grid-template-columns:.8fr 1.2fr;gap:60px}
.steps .stick{position:sticky;top:140px;align-self:start}
.step{display:grid;grid-template-columns:70px 1fr;gap:18px;padding:34px 0;border-bottom:1px solid color-mix(in srgb,currentColor 16%,transparent)}
.step b{font-family:var(--display);font-size:34px;color:var(--accent2)}
.step h3{font-size:clamp(22px,2.2vw,32px);margin-bottom:8px}
.step p{opacity:.78}
.hz{overflow:hidden}
.hz .rail{display:flex;gap:26px;padding:0 24px;will-change:transform}
.hz .tile{flex:0 0 min(520px,78vw);border-radius:var(--r,26px);overflow:hidden;position:relative;aspect-ratio:4/3;background:var(--card)}
.hz .tile img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
.hz .tile:hover img{transform:scale(1.06)}
.hz .tile .cap{position:absolute;left:0;right:0;bottom:0;padding:26px;background:linear-gradient(transparent,rgba(0,0,0,.72));color:#fff;font-family:var(--display);font-size:22px}
.hz .tile.text{display:grid;place-items:end start;padding:30px;background:var(--accent);color:#fff}
.hz .tile.text .cap{position:static;background:none;padding:0}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:50px}
.stat{padding:8px 0}
.stat .v{font-family:var(--display);font-size:clamp(44px,6vw,92px);line-height:1;color:var(--accent)}
.dark .stat .v{color:var(--accent2)}
.stat .l{opacity:.75;margin-top:10px;font-size:15px}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:34px}
.chip{padding:11px 20px;border-radius:999px;border:1.5px solid color-mix(in srgb,currentColor 24%,transparent);font-size:15px;transition:all .25s;cursor:default}
.chip:hover,.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.search{display:grid;grid-template-columns:repeat(4,1fr) auto;gap:12px;background:var(--card);border-radius:22px;padding:14px;margin-top:-52px;position:relative;z-index:3;box-shadow:0 30px 60px -30px rgba(0,0,0,.35)}
.search label{display:block;padding:8px 14px}
.search small{display:block;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;opacity:.6}
.search select{width:100%;border:0;background:transparent;font:inherit;font-weight:600;padding:4px 0;outline:0;color:var(--ink)}
.sub-box{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.sub-box .panel{background:var(--card);border-radius:var(--r,28px);padding:34px;border:1px solid color-mix(in srgb,var(--ink) 10%,transparent)}
.sub-box .row{margin-bottom:22px}
.sub-box .row small{display:block;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.6;margin-bottom:10px}
.sub-box .sum{padding:18px;border-radius:16px;background:color-mix(in srgb,var(--accent) 10%,transparent);font-weight:600;margin-top:6px}
.products{display:grid;grid-template-columns:repeat(var(--pcols,2),1fr);gap:22px;margin-top:50px}
.product{border-radius:var(--r,32px);padding:30px;position:relative;overflow:hidden;min-height:520px;display:flex;flex-direction:column;justify-content:flex-end}
.product img{position:absolute;left:50%;top:6%;width:min(360px,70%);max-height:66%;object-fit:contain;transform:translateX(-50%);filter:drop-shadow(0 30px 40px rgba(0,0,0,.18))}
.product h3{position:relative;font-size:clamp(26px,2.6vw,38px)}
.product p{position:relative;opacity:.8}
.contact{display:grid;grid-template-columns:1.1fr .9fr;gap:60px;align-items:start}
.contact h2{font-size:clamp(40px,6.4vw,104px)}
.contact ul{list-style:none;margin-top:10px}
.contact li{padding:18px 0;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}
.contact li small{display:block;opacity:.6;font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.contact li a:hover{color:var(--accent2)}
footer{padding:36px 0;font-size:13.5px;opacity:.72}
footer .in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}
#cur{position:fixed;left:0;top:0;width:14px;height:14px;border-radius:50%;background:var(--accent);pointer-events:none;z-index:99;mix-blend-mode:normal;opacity:0;transition:opacity .3s,width .25s,height .25s}
#loader{position:fixed;inset:0;background:var(--ink);color:var(--bg);display:grid;place-items:center;z-index:200;font-family:var(--display);font-size:clamp(28px,5vw,60px)}
@media(max-width:900px){
 nav.top ul{display:none}
 .split-hero{grid-template-columns:1fr;padding-top:130px}
 .split-hero .art{height:56vh}
 .grid.c3,.grid.c2,.story,.steps,.contact,.sub-box,.products{grid-template-columns:1fr}
 .stats{grid-template-columns:repeat(2,1fr)}
 .search{grid-template-columns:1fr 1fr;margin-top:-30px}
 .steps .stick{position:static}
 #cur{display:none}
}
@media(prefers-reduced-motion:reduce){.reveal{opacity:1;transform:none}.hero .line span,.split-hero .line span{transform:none}.hero p.sub,.hero .cta,.split-hero p.sub,.split-hero .cta{opacity:1}.split-hero .art .frame{clip-path:none}#loader{display:none}}
"""

JS = r"""
(function(){
var reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
var lenis=null;
if(!reduce && window.Lenis){
  lenis=new Lenis({duration:1.15,smoothWheel:true});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(function(t){lenis.raf(t*1000)});
  gsap.ticker.lagSmoothing(0);
}
var nav=document.querySelector('nav.top');
ScrollTrigger.create({start:80,onUpdate:function(s){nav.classList.toggle('stuck',s.scroll()>80)}});
document.querySelectorAll('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(ev){var t=document.querySelector(a.getAttribute('href'));if(!t)return;ev.preventDefault();lenis?lenis.scrollTo(t,{offset:-70}):t.scrollIntoView({behavior:'smooth'})})});
function intro(){
  var tl=gsap.timeline({defaults:{ease:'power4.out'}});
  tl.to('#loader',{yPercent:-100,duration:1,ease:'power4.inOut',delay:.5});
  tl.to('.hero .line span,.split-hero .line span',{y:0,duration:1.3,stagger:.12},'-=.35');
  tl.to('.hero p.sub,.split-hero p.sub',{opacity:1,y:0,duration:1},'-=.9');
  tl.to('.hero .cta,.split-hero .cta',{opacity:1,duration:1},'-=.8');
  tl.to('.split-hero .art .frame',{clipPath:'inset(0% 0 0 0)',duration:1.5,ease:'power4.inOut'},'-=1.6');
}
if(reduce){document.getElementById('loader').remove()}else{intro()}
if(!reduce){
  gsap.utils.toArray('.reveal').forEach(function(el){gsap.to(el,{opacity:1,y:0,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%'}})});
  gsap.utils.toArray('.card').forEach(function(el,i){gsap.fromTo(el,{opacity:0,y:60},{opacity:1,y:0,duration:1,ease:'power3.out',delay:(i%3)*.08,scrollTrigger:{trigger:el,start:'top 92%'}})});
  var hb=document.querySelector('.hero .bg');
  if(hb)gsap.to(hb,{yPercent:12,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.utils.toArray('.story .pic img').forEach(function(im){gsap.to(im,{yPercent:-7,ease:'none',scrollTrigger:{trigger:im.parentNode,scrub:true}})});
  gsap.utils.toArray('.blob').forEach(function(b,i){gsap.to(b,{y:(i%2?-1:1)*120,x:(i%2?1:-1)*60,scrollTrigger:{trigger:b.parentNode,scrub:1.2}})});
  var rail=document.querySelector('.hz .rail');
  if(rail){gsap.to(rail,{x:function(){return -(rail.scrollWidth-innerWidth+48)},ease:'none',scrollTrigger:{trigger:'.hz',start:'top 12%',end:function(){return '+='+(rail.scrollWidth-innerWidth)},pin:true,scrub:.8,invalidateOnRefresh:true}})}
  document.querySelectorAll('[data-count]').forEach(function(el){var end=parseFloat(el.dataset.count);var o={v:0};gsap.to(o,{v:end,duration:1.8,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 90%'},onUpdate:function(){el.textContent=Math.round(o.v)+(el.dataset.suffix||'')}})});
  document.querySelectorAll('.step').forEach(function(s){gsap.from(s,{opacity:.15,x:30,scrollTrigger:{trigger:s,start:'top 85%',end:'top 50%',scrub:true}})});
  document.querySelectorAll('.btn').forEach(function(b){b.addEventListener('mousemove',function(ev){var r=b.getBoundingClientRect();gsap.to(b,{x:(ev.clientX-r.left-r.width/2)*.25,y:(ev.clientY-r.top-r.height/2)*.35,duration:.3})});b.addEventListener('mouseleave',function(){gsap.to(b,{x:0,y:0,duration:.5,ease:'elastic.out(1,.5)'})})});
  var cur=document.getElementById('cur');
  if(cur&&matchMedia('(hover:hover)').matches){document.addEventListener('mousemove',function(ev){cur.style.opacity=1;gsap.to(cur,{x:ev.clientX-7,y:ev.clientY-7,duration:.2})});document.querySelectorAll('a,.btn,.chip,.card').forEach(function(x){x.addEventListener('mouseenter',function(){gsap.to(cur,{width:46,height:46,x:'-=16',y:'-=16',opacity:.35,duration:.25})});x.addEventListener('mouseleave',function(){gsap.to(cur,{width:14,height:14,opacity:1,duration:.25})})})}
}
// small UI bits
document.querySelectorAll('[data-pick]').forEach(function(g){var b=g.querySelectorAll('.chip');b.forEach(function(c){c.addEventListener('click',function(){b.forEach(function(x){x.classList.remove('on')});c.classList.add('on');upd()})})});
function upd(){var s=document.getElementById('sumtext');if(!s)return;var f=document.querySelector('[data-pick=flavor] .on'),q=document.querySelector('[data-pick=every] .on');s.textContent=(f?f.textContent:'')+', delivered '+(q?q.textContent.toLowerCase():'')+'. Pause or change any time.'}
upd();
})();
"""


def lines(text):
    return "".join('<span class="line"><span>%s</span></span>' % e(t) for t in text)


def nav(c):
    brand = ('<img class="%s" src="%s" alt="%s">' % ("pill" if c.get("logo_pill") else "", c["logo"], e(c["name"]))) if c.get("logo") and not c.get("wordmark") else e(c["name"])
    links = "".join('<li><a href="#%s">%s</a></li>' % (i, e(t)) for t, i in c["nav"])
    return ('<nav class="top%s"><div class="wrap in"><a class="brand" href="#top">%s</a><ul>%s</ul>'
            '<a class="btn" href="%s">%s</a></div></nav>') % (" onimg" if c["hero"]["type"] == "full" else "", brand, links, c["cta_href"], e(c["cta"]))


def hero(c):
    h = c["hero"]
    if h["type"] == "full":
        return ('<header class="hero dark" id="top"><div class="bg" style="background-image:url(%s)"></div><div class="shade"></div>'
                '<div class="wrap content"><div class="eyebrow">%s</div><h1>%s</h1><p class="sub">%s</p>'
                '<div class="cta"><a class="btn" href="%s">%s</a><a class="btn ghost" href="%s">%s</a></div></div></header>') % (
            h["img"], e(h["eyebrow"]), lines(h["lines"]), e(h["sub"]), c["cta_href"], e(c["cta"]), h["second"][1], e(h["second"][0]))
    art = '<div class="blob" style="width:380px;height:380px;background:var(--accent2);right:-80px;top:10%"></div>'
    cls = "art contain" if h.get("contain") else "art"
    return ('<header class="wrap split-hero" id="top"><div>%s<div class="eyebrow">%s</div><h1>%s</h1><p class="sub">%s</p>'
            '<div class="cta"><a class="btn" href="%s">%s</a><a class="btn ghost" href="%s">%s</a></div></div>'
            '<div class="%s"><div class="frame"><img src="%s" alt="%s"></div></div></header>') % (
        art, e(h["eyebrow"]), lines(h["lines"]), e(h["sub"]), c["cta_href"], e(c["cta"]), h["second"][1], e(h["second"][0]),
        cls, h["img"], e(h.get("alt", c["name"])))


def services(s):
    cards = "".join('<article class="card"><span class="n">%02d</span><h3>%s</h3><p>%s</p></article>' % (i + 1, e(n), e(t)) for i, (n, t) in enumerate(s["items"]))
    cols = "c3" if len(s["items"]) % 3 == 0 or len(s["items"]) > 4 else "c2"
    return ('<section class="block%s" id="%s"><div class="wrap"><div class="eyebrow reveal">%s</div><h2 class="big reveal">%s</h2>%s'
            '<div class="grid %s">%s</div></div></section>') % (
        " dark" if s.get("dark") else "", s["id"], e(s["eyebrow"]), e(s["title"]),
        ('<p class="lead reveal">%s</p>' % e(s["lead"])) if s.get("lead") else "", cols, cards)


def story(s):
    paras = "".join('<p class="reveal">%s</p>' % e(p) for p in s["paras"])
    chips = ('<div class="chips reveal">%s</div>' % "".join('<span class="chip">%s</span>' % e(x) for x in s["chips"])) if s.get("chips") else ""
    return ('<section class="block%s" id="%s"><div class="wrap story"><div class="pic reveal"><img src="%s" alt="%s"></div>'
            '<div><div class="eyebrow reveal">%s</div><h2 class="big reveal">%s</h2>%s%s</div></div></section>') % (
        " dark" if s.get("dark") else "", s["id"], s["img"], e(s["title"]), e(s["eyebrow"]), e(s["title"]), paras, chips)


def steps(s):
    rows = "".join('<div class="step"><b>%d</b><div><h3>%s</h3><p>%s</p></div></div>' % (i + 1, e(n), e(t)) for i, (n, t) in enumerate(s["items"]))
    return ('<section class="block%s" id="%s"><div class="wrap steps"><div class="stick"><div class="eyebrow">%s</div>'
            '<h2 class="big">%s</h2></div><div>%s</div></div></section>') % (" dark" if s.get("dark") else "", s["id"], e(s["eyebrow"]), e(s["title"]), rows)


def gallery(s):
    tiles = ""
    for it in s["items"]:
        if it.get("img"):
            tiles += '<div class="tile"><img src="%s" alt="%s" loading="lazy"><div class="cap">%s</div></div>' % (it["img"], e(it["title"]), e(it["title"]))
        else:
            tiles += '<div class="tile text"><div class="cap">%s</div></div>' % e(it["title"])
    return ('<section class="block%s" id="%s"><div class="wrap"><div class="eyebrow">%s</div><h2 class="big">%s</h2></div>'
            '<div class="hz" style="margin-top:50px"><div class="rail">%s</div></div></section>') % (
        " dark" if s.get("dark") else "", s["id"], e(s["eyebrow"]), e(s["title"]), tiles)


def stats(s):
    items = "".join('<div class="stat"><div class="v" data-count="%s" data-suffix="%s">0</div><div class="l">%s</div></div>' % (v, suf, e(l)) for v, suf, l in s["items"])
    return '<section class="block%s" id="%s"><div class="wrap"><div class="eyebrow">%s</div><h2 class="big">%s</h2><div class="stats">%s</div></div></section>' % (
        " dark" if s.get("dark") else "", s["id"], e(s["eyebrow"]), e(s["title"]), items)


def chips(s):
    cs = "".join('<span class="chip">%s</span>' % e(x) for x in s["items"])
    return '<section class="block" id="%s"><div class="wrap"><div class="eyebrow">%s</div><h2 class="big">%s</h2><div class="chips">%s</div></div></section>' % (
        s["id"], e(s["eyebrow"]), e(s["title"]), cs)


def search(s):
    sel = "".join('<label><small>%s</small><select>%s</select></label>' % (e(n), "".join("<option>%s</option>" % e(o) for o in opts)) for n, opts in s["fields"])
    return '<div class="wrap"><form class="search" onsubmit="return false">%s<button class="btn" type="button">%s</button></form></div>' % (sel, e(s["button"]))


def products(s):
    cards = ""
    for p in s["items"]:
        cards += ('<article class="product reveal" style="background:%s;color:%s"><img src="%s" alt="%s"><h3>%s</h3><p>%s</p></article>') % (
            p["bg"], p["fg"], p["img"], e(p["name"]), e(p["name"]), e(p["text"]))
    return '<section class="block" id="%s"><div class="wrap"><div class="eyebrow reveal">%s</div><h2 class="big reveal">%s</h2><div class="products">%s</div></div></section>' % (
        s["id"], e(s["eyebrow"]), e(s["title"]), cards)


def subscribe(s):
    fl = "".join('<span class="chip%s">%s</span>' % (" on" if i == 0 else "", e(x)) for i, x in enumerate(s["flavors"]))
    ev = "".join('<span class="chip%s">%s</span>' % (" on" if i == 1 else "", e(x)) for i, x in enumerate(s["every"]))
    return ('<section class="block dark" id="%s"><div class="wrap sub-box"><div><div class="eyebrow">%s</div><h2 class="big">%s</h2><p class="lead">%s</p></div>'
            '<div class="panel" style="color:var(--ink)"><div class="row"><small>Flavor</small><div class="chips" data-pick="flavor" style="margin:0">%s</div></div>'
            '<div class="row"><small>Delivery</small><div class="chips" data-pick="every" style="margin:0">%s</div></div>'
            '<div class="sum" id="sumtext"></div><p style="font-size:13px;opacity:.6;margin-top:14px">%s</p></div></div></section>') % (
        s["id"], e(s["eyebrow"]), e(s["title"]), e(s["lead"]), fl, ev, e(s["note"]))


def contact(c):
    ct = c["contact"]
    items = "".join('<li><small>%s</small>%s</li>' % (e(k), ('<a href="%s">%s</a>' % (h, e(v))) if h else e(v)) for k, v, h in ct["items"])
    return ('<section class="block dark" id="contact"><div class="wrap contact"><div><div class="eyebrow">%s</div><h2>%s</h2>'
            '<p class="lead">%s</p><p style="margin-top:34px"><a class="btn" href="%s">%s</a></p></div><ul>%s</ul></div></section>') % (
        e(ct["eyebrow"]), e(ct["title"]), e(ct["lead"]), c["cta_href"], e(c["cta"]), items)


BUILD = dict(services=services, story=story, steps=steps, gallery=gallery, stats=stats, chips=chips,
             search=search, products=products, subscribe=subscribe)


def page(slug, c):
    pal = dict(c["pal"]); pal.setdefault("fg", pal["ink"]); pal.setdefault("ondark", pal["bg"])
    root = ";".join("--%s:%s" % (k, v) for k, v in pal.items())
    fonts = "&".join("family=" + f for f in c["fonts"])
    body = nav(c) + hero(c) + "".join(BUILD[s["kind"]](s) for s in c["sections"]) + contact(c)
    foot = ('<footer><div class="wrap in"><span>Concept draft for %s. Content and images come from your current public site and are placeholders for the real thing.</span>'
            '<span>Draft by Evans Ademilua, Large Technologies</span></div></footer>') % e(c["name"])
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>%s | Concept draft</title><meta name="description" content="%s"><meta name="robots" content="noindex">'
            '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link href="https://fonts.googleapis.com/css2?%s&display=swap" rel="stylesheet">'
            '<style>:root{%s}%s</style></head><body>'
            '<div id="loader">%s</div><div id="cur"></div><div class="notice">Concept draft prepared for %s by Large Technologies</div>%s%s'
            '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>'
            '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>'
            '<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.9/dist/lenis.min.js"></script>'
            '<script>%s</script></body></html>') % (
        e(c["name"]), e(c["desc"]), fonts, root, CSS, e(c["name"]), e(c["name"]), body, foot, JS)


if __name__ == "__main__":
    only = set(sys.argv[1:])
    for slug, cfg in SITES.items():
        if only and slug not in only:
            continue
        out = os.path.join(ROOT, slug)
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
            f.write(page(slug, cfg))
        print("built", slug)
