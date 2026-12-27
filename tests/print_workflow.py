"""Carry an edit to a locally rendered print without navigating away from it."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

base = Path(__file__).resolve().parents[1] / 'dist'
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(base))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        for width in (360, 1260):
            page = browser.new_page(viewport={'width':width, 'height':870}, accept_downloads=True)
            page.set_default_timeout(10000)
            errors, requests = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('request', lambda r: requests.append((r.method, r.url)))
            page.goto(f'http://127.0.0.1:{server.server_port}/')
            page.click('#sample')
            page.click('[data-frame="7:5"]')
            if width == 360:
                page.check('#portrait')
            crop = page.input_value('#out-width'), page.input_value('#out-height')
            page.click('#proof')
            proof = page.frame_locator('#proof-body iframe')
            expect(proof.locator('#type')).to_have_text('Photo Lab edit')
            expect(proof.locator('#size')).to_have_value('5x7')
            expect(proof.locator('#orientation')).to_have_value('Portrait' if width == 360 else 'Landscape')
            assert proof.locator('html').evaluate('e=>e.scrollWidth<=innerWidth+1')
            proof.locator('[data-step="measure"]').click()
            proof.locator('#top').fill('2')
            proof.locator('#next').click()
            expect(proof.locator('#summary')).to_contain_text('2 top')
            with page.expect_download() as event:
                proof.locator('#single').click()
            data = event.value.path().read_bytes()
            assert data[:4] == b'\xff\xd8\xff\xe0' and data[13:18] == bytes([1,1,44,1,44])
            assert event.value.suggested_filename.endswith('-edit.jpg')
            page.click('#proof-desk button')
            expect(page.locator('#proof-body iframe')).to_have_count(0)
            assert crop == (page.input_value('#out-width'),page.input_value('#out-height'))
            assert not errors, errors
            assert all(method == 'GET' and url.startswith(('http://127.0.0.1:', 'blob:')) for method,url in requests)
            page.close()
        browser.close()
    server.shutdown()
