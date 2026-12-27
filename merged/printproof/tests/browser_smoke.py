"""Check the complete workflow in Chromium at an independent Pages subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import base64
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def download(page, selector):
    with page.expect_download() as event:
        page.click(selector)
    return event.value.path().read_bytes()


def inspect(page, contents):
    assert contents[:4] == b'\xff\xd8\xff\xe0'
    assert contents[13:18] == bytes([1, 1, 44, 1, 44])
    return page.evaluate("""async encoded => {
       const image = new Image();
       image.src = 'data:image/jpeg;base64,'+encoded;
       await image.decode();
       const c = document.createElement('canvas');
       c.width = image.width;
       c.height = image.height;
       const g = c.getContext('2d');
       g.drawImage(image,0,0);
       const at = (x,y) => Array.from(g.getImageData(x,y,1,1).data);
       return {w:c.width,h:c.height,edge:at(5,5),centre:at(900,600),bar:at(900,64),gap:at(900,54)};
    }""", base64.b64encode(contents).decode())


def exercise(page, url, screenshots):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    assert "1800 × 1200" in page.inner_text("#spec")
    page.screenshot(path=screenshots / "desktop.png", full_page=True)
    target = download(page, "#chart")
    layout = inspect(page, target)
    assert (layout['w'], layout['h']) == (1800, 1200)
    assert max(layout['bar'][:3]) < 20 and min(layout['gap'][:3]) > 225
    page.select_option("#size", "custom")
    page.fill("#short", "4.25")
    page.select_option("#orientation", "Portrait")
    assert "1275 × 1800" in page.inner_text("#spec")
    page.fill("#short", "1")
    assert page.is_disabled("#chart")
    page.select_option("#size", "4x6")
    page.select_option("#orientation", "Landscape")
    page.click("#try")
    assert "6.6%" in page.inner_text("#result")
    page.click("[data-step=measure]")
    page.fill("#top", "4")
    page.fill("#right", "20")
    assert page.is_disabled("#next")
    page.fill("#right", "2")
    page.click("#manage")
    page.fill("#name", "Shop <img> gloss")
    page.click("#save")
    assert "Saved" in page.inner_text("#feedback")
    page.reload()
    page.click("#manage")
    assert page.locator("#saved option").count() == 1
    assert page.locator("#labs img").count() == 0
    page.click("#load")
    assert "4 top" in page.inner_text("#summary")
    assert page.input_value("#right") == "2"
    page.click("#enlarge")
    assert page.is_visible("#detail")
    page.keyboard.press("Escape")
    first = {"name": "sample.jpg", "mimeType": "image/jpeg", "buffer": target}
    png = page.evaluate("""() => {
        const c=document.createElement('canvas');
        c.width=160; c.height=160;
        const g=c.getContext('2d');
        g.fillStyle='#136fd3'; g.fillRect(0,0,160,160);
        return c.toDataURL('image/png').split(',')[1];
    }""")
    second = {"name": "<bad>.png", "mimeType": "image/png", "buffer":base64.b64decode(png)}
    page.set_input_files("#files", [first, second])
    page.select_option("#photos", index=1)
    page.wait_for_selector('#batch:enabled')
    assert "Enlarging" in page.inner_text("#quality")
    assert page.locator("#queue bad").count() == 0
    page.click("[data-view=fill]")
    assert "Red" in page.inner_text("#key")
    single = inspect(page, download(page, "#single"))
    assert min(single['edge'][:3]) > 240 and single['centre'][0] < 30
    with ZipFile(BytesIO(download(page, "#batch"))) as archive:
        assert len(archive.namelist()) == 2
        assert archive.testzip() is None
        assert all('bad' not in name for name in archive.namelist())
        assert inspect(page, archive.read(archive.namelist()[1])) == single
    for width in [390, 320]:
        page.set_viewport_size({"width":width, "height":844})
        for name in ("test", "measure", "pad"):
            page.click(f"[data-step={name}]")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if width == 390:
                page.screenshot(path=screenshots / f"mobile-{name}.png", full_page=True)
    page.click("#clear")
    assert "Sample" in page.text_content("#type")
    page.set_input_files("#files", dict(first,buffer=b'broken'))
    page.wait_for_selector("#status.error")
    assert page.is_disabled("#single")
    page.click("#clear")
    assert page.is_enabled("#single")
    page.click("#manage")
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#remove")
    assert page.is_disabled("#load")
    assert not errors, errors


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "printproof")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
                page = browser.new_page(viewport={"width":1280, "height":1000}, accept_downloads=True)
                exercise(page, f"http://127.0.0.1:{server.server_port}/printproof/", screenshots)
                browser.close()
            print("Passed chart, image, batch, preset, error and mobile checks")
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
