"""Smoke test the built page. Optionally exercise live pairing with a local relay."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading,tempfile
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
os.chdir(root)
out=root/'browser-checks'
out.mkdir(exist_ok=True)
relay=os.getenv('TEST_RELAY')
server=ThreadingHTTPServer(('127.0.0.1',8711 if relay else 0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
 errors=[]
 def browser(width):
  page=b.new_page(viewport=dict(width=width,height=900))
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda e:print(e.text[:140]) if e.type=='error' else None)
  if relay:
   page.route('**/config.mjs',lambda route:route.fulfill(content_type='text/javascript',body=(root/'dist/config.mjs').read_text().replace('wss://coolcode-thatone.jeffdyer.workers.dev',relay)))
  return page
 for w in [1280,375]:
  page=browser(w)
  page.goto('http://127.0.0.1:%s/dist/'%server.server_port)
  expect(page.locator('#status')).to_contain_text('A × 2')
  page.screenshot(path=str(out/f'{w}.png'),full_page=True)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.click('#clear');page.click('#shelf',position={'x':85,'y':74})
  page.click('#plus');page.click('#backup');page.click('#shelf',position={'x':121,'y':132});page.click('#sold')
  expect(page.locator('#status')).to_contain_text('Look for B')
  page.fill('#note','<b>Only this one</b>')
  with page.expect_download() as result:page.click('#save')
  f=Path(temp)/'example.jpg'
  result.value.save_as(f)
  assert f.read_bytes().startswith(b'\xff\xd8')
  page.set_input_files('#file',f)
  expect(page.locator('#caption')).to_have_text('Your photo')
  page.locator('#shelf').focus()
  page.keyboard.press('ArrowDown');page.keyboard.press('Enter')
  expect(page.locator('#status')).to_contain_text('A × 1')
 if relay:
  page.click('#create')
  expect(page.locator('#link')).to_be_visible(timeout=10000)
  guest=browser(1000)
  guest.goto(page.input_value('#link'))
  guest.click('#join')
  expect(guest.locator('#caption')).to_have_text('Shared photo',timeout=10000)
  guest.click('#plus');guest.click('#backup');guest.click('#shelf',position={'x':230,'y':104})
  expect(page.locator('#status')).to_contain_text('B is the backup')
  assert page.input_value('#qty')=='2'
  page.click('#sold')
  expect(guest.locator('#status')).to_contain_text('Look for B')
  page.click('#end')
  expect(guest.locator('#net')).to_contain_text('Session ended')
  print('Two-browser round trip passed')
 b.close()
 assert not errors,errors
server.shutdown()
