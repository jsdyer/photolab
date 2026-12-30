# That One

This source is maintained inside [Photo Lab](../../README.md). Run the commands below from this directory for isolated checks, then use the parent build and Pages workflow for publication.
By Jeffrey Dyer · [Choose an item together](https://coolcode.ca/photolab/thatone/)

<!-- coolcode:guide -->
Tap First pick and choose a jar on the practice shelf. Set the quantity, select a backup and try Sold out. Save the marked picture or open a photo and invite someone to pick with you.
<!-- /coolcode:guide -->

## One picture, two people

Choose a JPEG, PNG or WebP under 32 MB before starting a session. Move the first and second markers by selecting the appropriate button and tapping the image. Arrow keys move the keyboard cursor and Enter places the marker. Use Shift for larger steps. A guest can add a quantity and short note. Saved copies are rendered JPEGs with the marks and note included. The app does not change your original. Most recent edits win, so take turns.

Choosing a photo stays local. Starting an invitation connects to a separate Cloudflare WebSocket relay and creates a random room and key. Copy the invitation privately. Keep the first tab open. The first guest to join receives a reduced JPEG and the choices. The relay forwards browser-encrypted messages between two sockets. The key travels in the link fragment, so anyone receiving the link can join an available session. Do not use this for confidential material. The relay sees network metadata, room ID, message sizes and timings. It sets an expiry alarm, limits traffic and does not write photo or selection data to a database. Room access ends after 15 minutes or a disconnect. The session cannot erase copies saved by the other person or the link from a messaging service. CoolCode records aggregate opens, without picture or marker details.

## Expand or customize

Edit web/config.mjs to change the illustrated shelf labels and colours, the maximum rendered edge, JPEG budget or relay origin. The shelf has six slots. Keep the JPEG budget below the relay packet cap. The editor accepts other local photos without a product database. Set relay to an empty string for local-only use. There is no data refresh or scheduled collector.

## Build, test and publish

Use Node 24 and Python 3.12. Run node --test tests/*.test.mjs, python3 -m unittest discover -s tests -v and python3 scripts/build.py. Preview with python3 -m http.server 8000 --directory dist. Install tests/browser-requirements.txt with pip and run python3 -m playwright install chromium before python3 tests/browser_smoke.py. Publish through the parent Pages workflow. Forks should update tool.json and use their own relay or disable it.

## Optional self-hosted relay

The static site works without a backend for local annotation and JPEG export. To run live sessions on your own account, review relay/wrangler.jsonc, change the Worker name and set vars.APP_ORIGIN to the exact website origin (scheme and host, no slash). Deploy from relay with npx wrangler deploy. Set the resulting wss origin in web/config.mjs and rebuild. GET /health reports the service name and protocol. The Durable Object class uses hibernating WebSockets and a timed alarm. A room accepts one host and one guest with limits of 240 messages per endpoint, 1.6 MB per direction and 740 KB per host packet. No other CoolCode credentials are required.

For local integration tests run npx wrangler dev --port 8712 --var APP_ORIGIN:http://127.0.0.1:8711 from relay. In another shell run TEST_RELAY=ws://127.0.0.1:8712 python3 tests/browser_smoke.py from the repository root. This switches the test browser only. It checks the photo handoff, both directions of updates, the backup and disconnect with two browser contexts.
