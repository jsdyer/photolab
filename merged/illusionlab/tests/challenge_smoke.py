"""Run against a local web build with Playwright. No external network required."""
from browser_smoke import QuietHandler, ROOT
from playwright.sync_api import sync_playwright
from functools import partial
from http.server import ThreadingHTTPServer
import os,threading

def check(b,url):
    p=b.new_page(viewport={'width':1270,'height':930})
    errs=[]
    captures=ROOT/'browser-checks'
    captures.mkdir(exist_ok=True)
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.set_default_timeout(3600)
    p.route('**/assets/tool-metrics.js',lambda r:r.fulfill(content_type='text/javascript',body=''))
    p.goto(url,wait_until='networkidle')
    p.wait_for_selector('#ratio')
    p.locator('#far').fill('104')
    p.click('#challenges')
    assert p.locator('#ratio').inner_text()=='0.5×'
    p.click('#puzzle-hint')
    assert p.locator('#clue').is_visible()
    p.screenshot(path=str(captures/'challenge.png'))
    actions=[('coast',1.5),('mug',12),('tree',43),('cone',90),('bottle',1.35),('spoon',6)]
    for i,(scene,arg) in enumerate(actions):
        assert p.locator('[data-preset][aria-pressed=true]').get_attribute('data-preset')==scene
        assert p.locator('#solution').is_hidden()
        p.locator('#attempt').fill(str(arg))
        assert p.locator('#solution').is_visible(),scene
        if i<5:p.click('#next')
    assert 'All six solved' in p.locator('#progress').text_content()
    p.click('#challenges')
    assert p.locator('#far').input_value()=='104'
    for scene,_ in actions:
        p.click(f'[data-preset="{scene}"]')
        p.locator('#photo').screenshot(path=str(captures/(scene+'.png')))
    p.click('#align')
    external=[]
    p.on('request',lambda req:external.append(req.url) if req.url.startswith('http') else None)
    p.locator('#photo-file').set_input_files(str(captures/'tree.png'))
    p.wait_for_selector('#reference')
    assert p.locator('#preview').evaluate('e=>e.classList.contains("with-reference")')
    p.locator('#opacity').fill('20')
    assert p.locator('#photo').evaluate('e=>getComputedStyle(e).opacity')=='0.2'
    p.screenshot(path=str(captures/'reference.png'))
    p.emulate_media(media='print')
    assert p.locator('#reference').is_hidden()
    assert p.locator('#photo').evaluate('e=>getComputedStyle(e).opacity')=='1'
    p.emulate_media(media='screen')
    with p.expect_download() as pending:
        p.click('#save')
    private=pending.value.path().read_bytes()
    p.click('#remove-photo')
    with p.expect_download() as pending:
        p.click('#save')
    assert private==pending.value.path().read_bytes()
    assert p.locator('#reference').is_hidden()
    p.click('#challenges')
    p.click('#reveal')
    assert 'Answer shown' in p.locator('#signal').text_content()
    p.click('#take')
    assert p.locator('#width').input_value()=='6'
    for width in [320,360,390,750,820,1000,1024,1250]:
        p.set_viewport_size({'width':width,'height':850})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        p.click('#challenges')
        if width==360:p.screenshot(path=str(captures/'mobile-challenge.png'),full_page=True)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        p.click('#challenges')
    assert not errs and not external,(errs,external)
    p.close()

if __name__=='__main__':
    service=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=ROOT/'dist'))
    threading.Thread(target=service.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as w:
            b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
            check(b,f'http://127.0.0.1:{service.server_port}/')
            b.close()
    finally:
        service.shutdown()
    print('All challenges, reference photo privacy and responsive checks passed.')
