"""Exercise the published workbench flows at both narrow and wide viewports."""
import csv
import io
import os
import sys
import re
import json
import hashlib
import struct
import zipfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) > 1:
    url = sys.argv[1]
else:
    import atexit
    from functools import partial
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    from threading import Thread
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT / "dist")))
    Thread(target=server.serve_forever, daemon=True).start()
    atexit.register(server.shutdown)
    url = f"http://127.0.0.1:{server.server_port}/"


def png_chunks(data):
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    at, chunks = 8, []
    while at + 12 <= len(data):
        length = struct.unpack(">I", data[at:at + 4])[0]
        chunks.append(data[at + 4:at + 8])
        at += length + 12
        if chunks[-1] == b"IEND":
            break
    assert at == len(data)
    return chunks
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    for width in (390, 1200):
        page = browser.new_page(viewport={"width": width, "height": 850}, accept_downloads=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        page.locator("#camera-cabinet").click()
        expect(page.locator("body")).to_have_attribute("data-tool-id", "cameracabinet")
        expect(page.locator("#parent-tool")).to_have_attribute("href", "/photolab/")
        expect(page.locator("#wheel")).to_have_text("10")
        page.locator("#shutter").click()
        expect(page.locator("#wheel")).to_have_text("9")
        page.goto(url)
        planner = page.locator('a[href="./illusionlab/"]')
        expect(planner).to_be_visible()
        planner.click()
        expect(page.locator("body")).to_have_attribute("data-tool-id", "illusionlab")
        expect(page.locator("#ratio")).to_have_text("1×")
        page.fill("#far", "150")
        expect(page.locator("#ratio")).to_have_text("0.5×")
        page.locator('a[href="../#drop"]').click()
        expect(page.locator("body")).to_have_attribute("data-tool-id", "photolab")
        page.locator("#sample").click()
        expect(page.locator("#filename")).to_have_text(re.compile("Earthrise"))
        assert "640 × 640" in page.locator("#summary").inner_text()
        with page.context.expect_page() as cabinet:
            page.locator("#camera-cabinet").click()
        expect(cabinet.value.locator("#shutter")).to_be_visible()
        cabinet.value.close()
        expect(page.locator("#filename")).to_have_text(re.compile("Earthrise"))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        # Crops preserve the selected shape after rotation and reset cleanly.
        page.locator('[data-frame="5:4"]').click()
        expect(page.locator('#y')).to_have_value("64")
        expect(page.locator('#out-height')).to_have_value("512")
        page.locator('#portrait').check()
        expect(page.locator('#x')).to_have_value("64")
        expect(page.locator('#out-width')).to_have_value("512")
        page.locator('#rotate').select_option("90")
        expect(page.locator('#portrait')).not_to_be_checked()
        expect(page.locator('#out-width')).to_have_value("640")
        page.locator('[data-frame="16:9"]').click()
        expect(page.locator('#out-height')).to_have_value("360")
        page.locator('#rotate').select_option("0")
        page.locator('[data-frame="full"]').click()
        expect(page.locator('#height')).to_have_value("640")
        page.locator('[data-jump="privacy-title"]').click()
        expect(page.locator('#privacy-title')).to_be_focused()
        page.locator('[data-jump="filename"]').click()
        expect(page.locator('#filename')).to_be_focused()

        # Tapping the original selects a real source pixel without changing the crop.
        expect(page.locator("#art-link")).to_be_hidden()
        page.wait_for_function("document.querySelector('#original').width > 1")
        page.locator("#original").click()
        link = page.locator("#art-link")
        expect(link).to_have_attribute("href", re.compile(r"^https://coolcode.ca/arttimeline/#colour=[A-F0-9]{6}$"))
        assert page.locator("#width").input_value() == "640"
        assert page.locator("#pixel-code").inner_text() == "#" + link.get_attribute("href")[-6:]
        page.locator("#pixel-x").fill("0")
        expect(link).to_be_hidden()
        page.locator("#pixel-y").fill("0")
        page.locator("#pixel-y").press("Enter")
        expect(link).to_be_visible()
        expected = page.evaluate("""async () => {
            const photo = new Image(); photo.src = './earthrise.jpg'; await photo.decode();
            const ctx = document.createElement('canvas').getContext('2d');
            ctx.drawImage(photo, 0, 0);
            return Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3),
                x => x.toString(16).padStart(2,'0')).join('').toUpperCase();
        }""")
        assert link.get_attribute("href") == "https://coolcode.ca/arttimeline/#colour=" + expected

        page.locator("#file").set_input_files([
            ROOT / "tests/fixtures/exif.png", ROOT / "web/earthrise.jpg", ROOT / "README.md",
        ])
        expect(page.locator("#filename")).to_have_text("exif.png")
        expect(link).to_be_hidden()
        assert link.get_attribute("href") is None
        assert page.locator("#inventory tr").count() == 3
        summary = page.locator("#inventory-summary").inner_text()
        assert "2 of 3 files" in summary and "1 with EXIF coordinates" in summary
        expect(page.locator("#privacy-gps")).to_have_text("EXIF GPS fields present")
        with page.expect_download() as original_report:
            page.locator("#privacy-report").click()
        metadata = json.loads(Path(original_report.value.path()).read_text())
        assert any("GPSLatitude" in field["key"] for field in metadata["rows"])
        with page.expect_download() as clean_png:
            page.locator("#export").click()
        cleaned = Path(clean_png.value.path()).read_bytes()
        assert set(png_chunks(cleaned)) <= {b"IHDR", b"IDAT", b"IEND", b"sRGB", b"pHYs", b"gAMA", b"cHRM"}
        expect(page.locator("#comparison-status")).to_contain_text("Verified:")
        assert page.locator("#original-hash").inner_text() == hashlib.sha256((ROOT / "tests/fixtures/exif.png").read_bytes()).hexdigest()
        assert page.locator("#output-hash").inner_text() == hashlib.sha256(cleaned).hexdigest()
        assert page.locator("#original-hash").inner_text() != page.locator("#output-hash").inner_text()
        with page.expect_download() as comparison_report:
            page.locator("#comparison-report").click()
        compared = json.loads(Path(comparison_report.value.path()).read_text())
        assert compared["verification"]["passed"]
        assert compared["output"]["metadata"]["metadataContainers"] == 0
        assert any("GPSLatitude" in row["key"] and row["status"] == "Removed" for row in compared["comparison"]["rows"])

        page.locator("#bulk-clean").click()
        expect(page.locator("#bulk-download")).to_be_enabled(timeout=15000)
        assert page.locator("#bulk-results tr").count() == 3
        with page.expect_download() as bundle:
            page.locator("#bulk-download").click()
        with zipfile.ZipFile(bundle.value.path()) as archive:
            assert archive.testzip() is None
            assert set(archive.namelist()) == {"photo-001-clean.png", "photo-002-clean.jpg", "verification.json"}
            manifest = json.loads(archive.read("verification.json"))
            assert [row["status"] for row in manifest["files"]] == ["Verified", "Verified", "Failed"]
            assert "GPSLatitude" not in archive.read("verification.json").decode()
            assert "exif.png" not in archive.read("verification.json").decode()
            for row in manifest["files"][:2]:
                assert row["outputSha256"] == hashlib.sha256(archive.read(row["output"])).hexdigest()

        page.get_by_role("button", name="earthrise.jpg", exact=True).click()
        expect(page.locator("#filename")).to_have_text("earthrise.jpg")
        with page.expect_download() as download:
            page.locator("#inventory-download").click()
        rows = list(csv.DictReader(io.StringIO(Path(download.value.path()).read_text())))
        assert [row["GPS coordinates present"] for row in rows] == ["Yes", "No", ""]
        assert rows[2]["Read error"]

        page.locator("#width").fill("300")
        page.locator("#width").press("Tab")
        page.locator("#rotate").select_option("90")
        assert page.locator("#out-width").input_value() == "640"
        assert page.locator("#out-height").input_value() == "300"
        page.locator("#mirror").check()
        page.locator("#exposure").press("End")
        expect(page.locator("#exposure-value")).to_have_text("2 stops")
        page.wait_for_function("document.querySelector('#preview').width === 640")
        def preview():
            page.evaluate("() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))")
            return page.locator("#preview").evaluate("c => c.toDataURL()")
        edited = preview()
        page.locator("#compare-tones").check()
        expect(page.locator("#preview-heading")).to_contain_text("Original tones")
        assert preview() != edited
        page.locator("#compare-tones").uncheck()
        assert preview() == edited
        with page.expect_download() as download:
            page.locator("#export").click()
        assert download.value.suggested_filename == "earthrise-clean.jpg"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#clear").click()
        assert page.locator("#workbench").is_hidden() and page.locator("#collection").is_hidden() and page.locator("#privacy-desk").is_hidden()
        expect(page.locator("#stations")).to_be_hidden()
        page.locator('a[href$="stamp-tray/"]').click()
        expect(page.locator("#count")).to_have_text("6 crops")
        expect(page.locator("#lookup")).to_have_attribute("href", re.compile(r"Langley\+Prairie&date=1911-05-15#finder$"))
        expect(page.locator("#top")).to_have_text("≈ 10")
        assert abs(float(page.input_value("#angle")) + 7) < 0.4
        page.click("#next")
        expect(page.locator("#date")).to_have_value("1911-05-17")
        expect(page.locator("#left")).to_have_text("≈ 12")
        page.locator(".card summary").click()
        w, h = page.input_value("#w"), page.input_value("#h")
        page.click("#rotate")
        assert page.input_value("#w") == h and page.input_value("#h") == w
        page.click("#revert")
        assert page.input_value("#w") == w
        page.check("#checked")
        page.fill("#notes", "From shelf 2")
        page.fill("#label", "../Maple")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as saved:
            page.click("#bundle")
        with zipfile.ZipFile(saved.value.path()) as z:
            assert z.testzip() is None
            assert len(z.namelist()) == 8
            rows = list(csv.DictReader(io.StringIO(z.read("stamp-tray.csv").decode())))
            assert len(rows) == 6
            assert rows[1]["Review"] == "Checked" and rows[1]["Image"] == "002-maple.png"
            assert rows[1]["Left per 20 mm"] == "12"
            assert b"IHDR" in png_chunks(z.read(rows[1]["Image"]))
            entries = json.loads(z.read("collector-catalogue.json"))["entries"]
            assert "From shelf 2" in entries[1]["note"] and entries[1]["year"] == ""
        page.emulate_media(media="print")
        assert page.locator("#album figure").count() == 6 and not page.locator("#sheet").is_visible()
        page.emulate_media(media="screen")
        page.click("#clearScale")
        expect(page.locator("#top")).to_have_text("—")
        page.click("#ruler")
        for x in (120, 1320):
            rect = page.locator("#sheet").bounding_box()
            page.locator("#sheet").click(position={"x": rect["width"]*x/1440, "y": rect["height"]*956/1024})
        assert 11.85 < float(page.inner_text("#scale").split()[0]) < 12.15
        page.click("#add")
        for x in (.2, .5):
            rect = page.locator("#sheet").bounding_box()
            page.locator("#sheet").click(position={"x": rect["width"]*x, "y": rect["height"]*x})
        expect(page.locator("#count")).to_have_text("7 crops")
        page.once("dialog", lambda dialog: dialog.accept())
        page.click("#remove")
        expect(page.locator("#count")).to_have_text("6 crops")
        # Bring back the original illustrated page as an ordinary PNG, without its scale or labels.
        scan = page.evaluate("""async () => {
          const {drawSample}=await import('./sample.mjs');
          return drawSample().toDataURL().split(',')[1];
        }""")
        import base64
        page.once("dialog", lambda dialog: dialog.accept())
        page.set_input_files("#file", {"name":"scan.png","mimeType":"image/png","buffer":base64.b64decode(scan)})
        expect(page.locator("#status")).to_contain_text("Local scan")
        expect(page.locator("#count")).to_have_text("6 crops")
        assert not page.input_value("#label")
        assert page.locator("#lookup").is_hidden() and page.locator("#story").is_hidden()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        page.close()
print("Verified photo inventory, editor, metadata removal, hash comparisons, batch ZIP and Stamp Tray at 390px and 1200px.")
