"""File Share browser checks (Playwright, Microsoft Edge).

  python test/browser_check.py            (from desktop/send-app)

1. The download page /tools/send-app/ at 1280x720, 1366x768, 1920x1080 and a 390 px phone:
   no sideways scrolling, the How to install section is there.
2. The phone page that File Share serves (lib/web), on an iPhone sized screen with an iPhone browser name:
   pair with the 6 digit code, see the shared file, download it, send a file to the computer, no sideways scrolling.
3. The desktop window's screen (renderer/index.html) with a stand-in for the app, at the three laptop sizes.
A static server is started from the repository root on a free port.
"""
import json, os, socket, subprocess, sys, threading, time, functools, http.server, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parents[1]
SIZES = [(1280, 720), (1366, 768), (1920, 1080), (390, 844)]
IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
fails = []

def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

def static_server():
    port = free_port()
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port

OVERFLOW_JS = """() => { const d = document.documentElement; const wide = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map(e => e.tagName + '#' + e.id + '.' + e.className); return { sw: d.scrollWidth, w: innerWidth, wide }; }"""

def no_sideways(page, label):
    r = page.evaluate(OVERFLOW_JS)
    ok(r['sw'] <= r['w'], f"{label}: no sideways scrolling (page {r['sw']} px, window {r['w']} px) {r['wide'] if r['sw'] > r['w'] else ''}")

API_STUB = """window.platform = 'win32'; window.api = new Proxy({}, { get: (t, k) => k === 'on' ? () => () => {} : k === 'pathsFor' ? () => [] :
  k === 'info' ? async () => ({ id: 'x', name: 'Test laptop', version: '1.3.0', platform: 'win32', dest: 'C:/Users/test/Downloads/File Share', files: [], active: false, wifiSettings: true }) :
  k === 'netQuick' ? async () => ({ network: { ok: true, name: 'Wi-Fi', ip: '192.168.1.20' } }) :
  k === 'netCheck' ? async () => ({ items: [{ id: 'network', ok: true }, { id: 'firewall', ok: true, title: 'ok', detail: '' }] }) :
  k === 'startShare' ? async () => ({ code: '123456', port: 41874, expiresAt: Date.now() + 7200000, links: [{ ip: '192.168.1.20', name: 'Wi-Fi', url: 'http://192.168.1.20:41874/?t=' + '0'.repeat(32), address: 'http://192.168.1.20:41874' }], files: [], uploads: true, dest: 'C:/Users/test/Downloads/File Share' }) :
  async () => ({}) });"""

def main():
    srv, port = static_server()
    base = f'http://127.0.0.1:{port}'
    proc = subprocess.Popen(['node', str(APP / 'test' / 'phone-server.js')], stdout=subprocess.PIPE, stdin=subprocess.PIPE, text=True)
    info = json.loads(proc.stdout.readline())
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel='msedge', args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
            # 1. download page
            for w, h in SIZES:
                ctx = b.new_context(viewport={'width': w, 'height': h}, user_agent=IPHONE_UA if w < 500 else None)
                pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto(base + '/tools/send-app/'); pg.wait_for_selector('#fs-install')
                no_sideways(pg, f'download page {w}x{h}')
                ok(pg.locator('#fs-install h3').count() >= 4, f'download page {w}x{h}: How to install has Windows, Mac, iPhone and iPad, Android')
                if w < 500: ok(pg.locator('#fs-phone-note').is_visible(), 'download page on a phone explains that phones install nothing')
                ok(not errs, f'download page {w}x{h}: no script errors {errs}')
                ctx.close()
            # 2. the phone page served by File Share
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, user_agent=IPHONE_UA, has_touch=True, is_mobile=True, accept_downloads=True)
            pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            url = f"http://127.0.0.1:{info['port']}/"
            pg.goto(url)
            ok(pg.locator('#v-pair').is_visible(), 'phone page asks for the code')
            no_sideways(pg, 'phone page (pair) 390 px')
            pg.fill('#code', '000000' if info['code'] != '000000' else '111111'); pg.click('#pair-go'); pg.wait_for_timeout(500)
            ok(pg.locator('#alert').is_visible(), 'a wrong code is refused')
            pg.fill('#code', info['code']); pg.click('#pair-go')
            pg.wait_for_selector('#get-list li')
            ok('holiday photo.jpg' in pg.inner_text('#get-list'), 'the shared file is listed on the phone')
            ok('Test laptop' in pg.inner_text('#who'), 'the phone shows which computer it is connected to')
            no_sideways(pg, 'phone page (files) 390 px')
            with pg.expect_download() as dl:
                pg.click('#get-list a')
            path = dl.value.path()
            want = hashlib.sha256((Path(info['dir']) / 'holiday photo.jpg').read_bytes()).hexdigest()
            ok(hashlib.sha256(Path(path).read_bytes()).hexdigest() == want, 'the phone downloads the exact file')
            pg.click('#t-send')
            data = os.urandom(3 * 1024 * 1024)
            pg.set_input_files('#pick', files=[{'name': 'IMG_0001.MOV', 'mimeType': 'video/quicktime', 'buffer': data}, {'name': 'note.txt', 'mimeType': 'text/plain', 'buffer': b'hello'}])
            for _ in range(300):
                if pg.inner_text('#up-status').startswith(('Done', '0 files')): break
                pg.wait_for_timeout(100)
            print('     phone upload status: ' + pg.inner_text('#up-status'))
            got = Path(info['dest']) / 'IMG_0001.MOV'
            ok(got.exists() and got.read_bytes() == data, 'a 3 MB video sent from the phone arrives complete on the computer')
            ok((Path(info['dest']) / 'note.txt').read_bytes() == b'hello', 'a small file sent from the phone arrives')
            no_sideways(pg, 'phone page (send) 390 px')
            ok(pg.evaluate("!!document.querySelector('link[rel=manifest]') && !!document.querySelector('link[rel=apple-touch-icon]')"), 'phone page can be added to the Home Screen (manifest and icon)')
            ok(pg.request.get(f"http://127.0.0.1:{info['port']}/icon-180.png").status == 200, 'Home Screen icon is served')
            ok(not errs, f'phone page: no script errors {errs}')
            pg.screenshot(path=str(APP / 'test' / 'shots-phone.png'))
            ctx.close()
            # 3. the desktop window
            for w, h in SIZES[:3]:
                ctx = b.new_context(viewport={'width': w, 'height': h})
                pg = ctx.new_page(); pg.add_init_script(API_STUB); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto(base + '/desktop/send-app/renderer/index.html'); pg.wait_for_timeout(300)
                no_sideways(pg, f'desktop home {w}x{h}')
                pg.click('#go-phone'); pg.wait_for_timeout(2600)
                pg.evaluate("window.__fileShare.go('phone')"); pg.wait_for_timeout(500)
                ok(pg.locator('#p-phone').is_visible() and pg.inner_text('#phone-code') == '123 456', f'desktop {w}x{h}: phone screen shows the code and QR')
                no_sideways(pg, f'desktop phone screen {w}x{h}')
                ok(not errs, f'desktop {w}x{h}: no script errors {errs}')
                if w == 1366: pg.screenshot(path=str(APP / 'test' / 'shots-desktop-phone.png'))
                ctx.close()
            b.close()
    finally:
        proc.stdin.close(); proc.terminate(); srv.shutdown()
    print('\n' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

main()
