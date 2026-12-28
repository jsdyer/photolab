"""Exercise real controls, geometry, sharing and downloads under the Pages path."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, url, screenshots, width):
    page = browser.new_page(viewport={"width": width, "height": 880})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/assets/tool-metrics.js', lambda route: route.fulfill(body='', content_type='text/javascript'))
    page.goto(url)
    page.wait_for_selector('#ratio')
    assert page.locator('#ratio').inner_text() == '1×'
    assert page.locator('#edge').inner_text() == '1.386 m'
    assert page.locator('#angle').inner_text() == '-1.07°'
    assert page.locator('#photo').bounding_box()['y'] < 650
    assert page.locator('#move').bounding_box()['y'] < 850
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.screenshot(path=str(screenshots / f'camera-{width}.png'), full_page=True)
    page.check('#guides')
    assert page.get_attribute('#marks', 'visibility') == 'visible'
    page.fill('#far', '150')
    assert page.inner_text('#ratio') == '0.5×'
    page.click('#match-near')
    assert page.input_value('#near') == '1.5'
    assert page.inner_text('#ratio') == '1×'
    page.click('#side')
    assert page.locator('#diagram').is_visible()
    assert page.text_content('#side-near') == '1.5 m'
    page.click('[data-preset="mug"]')
    assert page.inner_text('#shot-title') == 'Hiker in a mug'
    assert page.inner_text('#ratio') == '1.5×'
    assert page.locator('#photo').is_visible()
    page.locator('#move').press('ArrowRight')
    assert float(page.input_value('#near')) > .6
    page.click('#reset')
    page.click('#units')
    assert abs(float(page.input_value('#height')) * .3048 - 1.8) < 1e-7
    page.click('#units')
    page.fill('#goal','1')
    page.click('#match-far')
    assert page.input_value('#far') == '12'
    page.fill('#near','12')
    assert 'beyond' in page.inner_text('#error')
    assert page.locator('#save').is_disabled()
    assert page.locator('#instructions').is_hidden()
    page.fill('#near','')
    assert 'Near distance' in page.inner_text('#error')
    page.click('#reset')
    page.locator('#zoom').press('End')
    assert 'cropped' in page.inner_text('#framing')
    page.click('#fit')
    assert 'fit.' in page.inner_text('#framing')
    page.click('[data-preset="tree"]')
    page.fill('#height','10.5')
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {value: undefined})")
    page.click('#copy')
    link = page.locator('#manual-url').input_value()
    assert link.startswith(url + '#scene=tree&')
    assert 'height=10.5' in link
    page.goto(url+'#scene=custom')
    page.wait_for_function("document.getElementById('height').value === '3'")
    page.goto(link)
    page.wait_for_function("document.getElementById('height').value === '10.5'")
    page.click('#side')
    page.screenshot(path=str(screenshots / f'plan-{width}.png'), full_page=True)
    for tab in ('side','camera'):
        page.click('#'+tab)
        with page.expect_download(timeout=8000) as pending:
            page.click('#save')
        image=pending.value
        assert image.suggested_filename == 'illusion-lab-tree.png'
        png=image.path().read_bytes()
        assert png[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(png[16:20],'big')==1080
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.goto(url+'#scene=coast&near=bad')
    page.wait_for_selector('#error')
    assert 'invalid' in page.inner_text('#error')
    assert not errors, errors
    page.close()


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "illusionlab")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                for width in (360,1280):
                    exercise(browser,f'http://127.0.0.1:{server.server_port}/illusionlab/',screenshots,width)
                browser.close()
            print('Passed phone and desktop projection, controls, setup links and downloads.')
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
