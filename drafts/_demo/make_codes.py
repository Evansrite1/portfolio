#!/usr/bin/env python3
"""Gives every concept site in s/<slug>/ a 6 digit code and writes the code page at /view/.

python drafts/_demo/make_codes.py   -> drafts/_demo/codes.json (slug -> code, kept stable) and view/index.html
A business types its code on /view/ and lands on the site built for it. Used when a link cannot be sent.
"""
import hashlib, html, json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CODES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "codes.json")


def names():
    out = {}
    for sl in sorted(os.listdir(os.path.join(ROOT, "s"))):
        p = os.path.join(ROOT, "s", sl, "index.html")
        if sl.startswith("_") or not os.path.exists(p):
            continue
        t = open(p, encoding="utf-8").read(600)
        i = t.find("<title>")
        out[sl] = html.unescape(t[i + 7:t.find(" |", i)]) if i >= 0 else sl
    return out


def main():
    codes = json.load(open(CODES)) if os.path.exists(CODES) else {}
    used = set(codes.values())
    nm = names()
    for sl in nm:
        if sl in codes:
            continue
        rnd = random.Random(int(hashlib.sha256(sl.encode()).hexdigest(), 16))
        c = str(rnd.randint(100000, 999999))
        while c in used:
            c = str(rnd.randint(100000, 999999))
        codes[sl] = c
        used.add(c)
    json.dump(codes, open(CODES, "w"), indent=0, sort_keys=True)
    table = {c: sl for sl, c in codes.items() if sl in nm}
    page = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>See your site | Evans Ademilua</title><meta name="robots" content="noindex"><meta name="description" content="Type the code from your message to see the website concept made for your business.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%}
body{font:400 16px/1.6 Inter,system-ui,sans-serif;background:#0d0f12;color:#f3f1ec;display:grid;place-items:center;overflow:hidden}
.bg{position:fixed;inset:-20%;background:radial-gradient(40% 40% at 25% 30%,#ff5b5233,transparent 70%),radial-gradient(35% 35% at 75% 70%,#5fd3a033,transparent 70%);filter:blur(30px);animation:drift 18s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate(4%,-3%) rotate(6deg)}}
main{position:relative;width:min(560px,100% - 40px);text-align:center}
.k{font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:.6}
h1{font:600 clamp(36px,7vw,64px)/1.02 Fraunces,serif;letter-spacing:-.02em;margin:14px 0 14px}
p{opacity:.72;max-width:440px;margin:0 auto}
form{margin:34px 0 14px}
.code input{width:min(360px,100%);padding:16px 10px 16px 28px;border-radius:18px;border:1.5px solid #ffffff2e;background:#ffffff0d;color:#fff;font:600 clamp(34px,9vw,52px) Fraunces,serif;letter-spacing:.45em;text-align:center;outline:none;transition:border-color .2s}
.code input:focus{border-color:#ff5b52}.code input::placeholder{color:#ffffff26}
.boxes input{width:clamp(42px,12vw,62px);height:clamp(54px,15vw,76px);border-radius:14px;border:1.5px solid #ffffff2e;background:#ffffff0d;color:#fff;font:600 clamp(24px,6vw,34px) Fraunces,serif;text-align:center;outline:none;transition:border-color .2s,transform .2s}
.boxes input:focus{border-color:#ff5b52;transform:translateY(-3px)}
button{margin-top:22px;padding:15px 30px;border-radius:99px;border:0;background:#ff5b52;color:#fff;font:600 15px Inter,sans-serif;cursor:pointer}
.msg{min-height:24px;margin-top:14px;font-size:14px}.bad{color:#ff8f88}.ok{color:#7fe0b2}
.shake{animation:sh .4s}@keyframes sh{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.back{position:fixed;left:20px;top:18px;color:#f3f1ec;opacity:.7;text-decoration:none;font-size:14px}
</style></head><body><div class="bg" aria-hidden="true"></div><a class="back" href="/">Evans Ademilua</a>
<main><span class="k">Your website concept</span><h1>Type your code</h1>
<p>The 6 digit code is in the message I sent you. It opens the site I designed for your business.</p>
<form id="f" autocomplete="off"><label class="code"><input id="c" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="000000" aria-label="Your 6 digit code"></label>
<button type="submit">Open my site</button><div class="msg" id="m" role="status"></div></form></main>
<script>
const T=""" + json.dumps(table, separators=(",", ":")) + """;
const c=document.getElementById('c'),m=document.getElementById('m'),f=document.getElementById('f');
c.focus();
c.addEventListener('input',()=>{c.value=c.value.replace(/[^0-9]/g,'').slice(0,6);m.textContent='';if(c.value.length===6)go()});
function go(){const v=c.value;const s=T[v];if(s){m.className='msg ok';m.textContent='Opening your site';location.href='/s/'+s+'/'}else{m.className='msg bad';m.textContent=v.length<6?'Type all 6 digits':'That code does not match. Check the message and try again.';f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}}
f.addEventListener('submit',e=>{e.preventDefault();go()});
const q=new URLSearchParams(location.search).get('c');if(q){c.value=q.replace(/[^0-9]/g,'').slice(0,6);go()}
</script></body></html>"""
    os.makedirs(os.path.join(ROOT, "view"), exist_ok=True)
    open(os.path.join(ROOT, "view", "index.html"), "w", encoding="utf-8").write(page)
    print(len(table), "codes on /view/")


if __name__ == "__main__":
    main()
