# Print Proof

Part of [Photo Lab](../../README.md). Paths below are relative to `merged/printproof`. Photo Lab publishes this directory from the [imported edition](https://github.com/jsdyer/printproof/tree/80591eff97b7d03aec2987b48a23e721dd6e1cc9).

By Jeffrey Dyer

[Open Print Proof](https://coolcode.ca/photolab/printproof/) to check how a photo lab crops a file and prepare new JPEGs with room around all four edges. This is an estimate based on your test order. Paper feeds, cutters, printers and processing settings can vary between copies.

<!-- coolcode:guide -->
Order the test JPEG with your usual print settings. If the first whole bar at the top is 3, enter 3 mm there. Try the sample trim on a 4 × 6 print. Centred fill could lose 6.6% of the sample picture. Switch to Padded to preview the full frame with an extra millimetre of room on each side.
<!-- /coolcode:guide -->

## Make and read a test print

1. Match the paper size and orientation you plan to order. For custom dimensions choose the short and long sides in inches. Changing size or orientation resets the four readings. Download the test JPEG. Send that file to your photo lab and use the same print product, finish and crop setting you will use later. Leave the image centred and avoid manually zooming it.
2. Hold the returned print with the lighthouse upright. In **Measure**, record the lowest number with an entire black bar on each edge. For example, if bars 0 and 1 disappeared, 2 is sliced and 3 is whole, use 3. A fully intact 0 means no visible trim at that position. The bars measure millimetres in the original file at nominal print size. Their stair-step pattern can reveal a cut that clips one end before the other.
3. If every bar is cut on an edge, this chart cannot measure the loss. Check your order settings and ask the lab about its crop. A white border already added by the lab can also change the result. Repeating the test helps reveal variation. Keep the largest reading per edge as a cautious starting point.
4. Choose **Lab presets** to store a named size, orientation, four readings, colour and extra inset in this browser. Include the shop and print setting in the name. Open the same menu to load a preset or delete one. Switching sizes, finishes or orientation may require a fresh test.

## Prepare photos

**Pad photos** opens with an original coastal illustration. Choose one or more JPEG, PNG or WebP images from your device. Select each filename to inspect the result. Keep all images in one batch on the same paper size and orientation. A portrait picture on landscape paper will have wide side borders. Run a separate batch with portrait settings if needed.

- **Fill paper** models a centred, edge-to-edge print. The image might lose part of its frame to fit the paper shape before any lab trim occurs.
- **Padded** fits the complete photo inside the measured area. Adjust the border colour and optional additional inset. The red overlay shows where the lab may trim the print.
- **Saved JPEG** previews the new file without coloured guides. All downloads use this padded version even if you have selected a different preview. The displayed border widths estimate what remains after the lab crop.

Download the selected copy or all copies as a ZIP. Neutral, numbered names follow the order shown in the menu. Unpack the ZIP before ordering. Send the padded files to the same lab with the tested settings. For a special print, verify one new copy before placing a larger order.

### Worked example

A 6-inch wide, 4-inch tall landscape image at 300 pixels per inch is 1,800 × 1,200 pixels. The sample trim uses 2 mm at the top, 3 right, 2 bottom and 1 left. Each distance converts to pixels by multiplying by 300 and dividing by 25.4, rounding up. This leaves a visible area of 1,752 × 1,152 pixels. For the 3:2 sample the fraction lost to fill is 1 − (1,752 × 1,152) / (1,800 × 1,200), or 6.6%.

Adding 1 mm to each original reading before conversion leaves 1,728 × 1,128 pixels. The largest centred 3:2 picture that fits is 1,692 × 1,128 pixels. Expect about 2.5 mm of border at each side and 1 mm above and below in the source file after trim. Actual paper measurements can differ when a lab enlarges the image. For other aspect ratios the loss calculation divides the visible area by the area of the whole scaled photo before the paper crop.

### Quality and privacy

The browser re-encodes the displayed pixels into new JPEG files, leaving the originals untouched. Transparent pixels take the border colour. The output has a 300 ppi JFIF density entry. Check the chosen paper size when ordering as a lab may ignore that entry. Enlarging a low-resolution source cannot restore detail. Browser colour conversion, compression and lab processing may affect the result. Convert RAW and HEIC files first.

The tool uses your own measurements and local files. The chart and demo art are original code. No external data, accounts or API keys are required. There is no scheduled refresh. The application sends no photos, filenames, presets or measurements off your device. Images are held in the active tab. Clear photos or reload to release the selection. Explicitly saved presets use local storage under `coolcode:printproof:presets-v1` on the current origin. The hosted CoolCode page includes shared site navigation and visit measurement. The public [commitments](https://coolcode.ca/about/#our-commitments) explain site operations.

## Run locally or self-host

Use Python 3.12+ and Node 24+ for development. There is no npm install. Run these commands from the repository root.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local page](http://127.0.0.1:8000/). An unmodified preview can have a harmless missing request for the host’s shared site script. To make an independent deployment, set the owner to your own GitHub account in a separate working copy. This suppresses CoolCode-only scripts and canonical URLs. Replace `your-account` in the command and use your repository slug if different.

```sh
python3 scripts/init.py printproof --owner your-account --title "Print Proof" --description "Measure print trim and prepare padded photos."
python3 scripts/build.py
```

Serve only `dist/` over HTTP(S), with JavaScript MIME types for `.mjs`. All local asset references are relative to the page. The application needs a modern browser with Canvas and createImageBitmap. A browser may run out of memory before reaching the configured limits. Try a smaller print or fewer files.

### Browser tests

Build first. In a development environment, run the following commands.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

Set `CHROMIUM` to an existing Chromium executable to use that browser. The smoke test checks the chart’s dimensions, JFIF density, bar location, sample calculation, presets, malformed files, individual JPEGs, ZIP integrity and narrow layouts. Local screenshots are written to the ignored `browser-checks/` directory. Real paper feed and trim variation require physical tests.

## Expand or customize

Edit `web/config.mjs` to change the offered paper sizes, example readings, default inset, density, JPEG quality and batch limits. Add a pair such as `[4.5, 6]` to `sizes` with the short side first, then rebuild. Visitors can also type a custom size without editing the list. Each preset stores the physical dimensions directly so a removed menu item can still open as a custom size within the allowed range. The default range is 3–12 inches per side. If changing the chart range, check the smallest chart for readable bar spacing and update the physical examples and tests.

The default input limits are 20 photos per selection, 35 MB and 50 megapixels per image, and 96 MB of encoded JPEG payload per batch. Images are decoded sequentially for ZIP export. The bounds are intended to limit memory use on mobile. Repeat the automated checks after edits, inspect a desktop and mobile preview and order a fresh test after any chart geometry change.

## Publish

Select GitHub Actions as the repository’s Pages source. The existing Pages workflow checks pull requests and deploys successful builds of the matching repository on `main`. Run it manually to republish the current default branch. Keep the final navigation pass in `scripts/build.py` after page generation. Never commit `dist/`. For changes to the hosted tool, follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md), verify the published page, and synchronize the catalogue entry and marked guide with the hub.
