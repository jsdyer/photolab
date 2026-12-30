# Photo Lab

[Open Photo Lab](https://coolcode.ca/photolab/) to inventory, inspect, edit and sanitize photos on your device. The editor works locally. The separate That One activity offers optional live sharing. You select a photo there and invite a second person before any picture is sent.

<!-- coolcode:guide -->
Open JPEG or PNG photos to inspect EXIF, GPS, text and other metadata in the Privacy desk. Edit a selected photo, then export a copy. Photo Lab re-inspects the actual output and compares its SHA-256 and metadata with the original. For a group of photos, prepare a verified ZIP with neutral filenames. HEIC is identified but cannot be edited or sanitized here.
Tap the original photo to sample a colour. Open the Art Timeline link to find three public-domain paintings from different decades. Only the six hex digits travel in the link.
In Stamp Tray, open the two Langley Prairie cancellations in Postmark Places. The name moved to a different office between May 15 and May 17, 1911. Scan your own stamps with a ruler or print an inventory of the six illustrations.
Try the 5 × 7 frame and choose Check print borders. The crop and colours carry into Print Proof. Enter the measured trim from your lab or load a saved lab preset.
Open Illusion Lab and line up a distant lighthouse with your hand. Double the distance to the lighthouse, then use Move prop to restore the effect. After the shoot, open the photo in the editor.
In Camera Cabinet, try the Polaroid Sun 660 shutter. See why the film counter can show two when the pack is empty. Look up your camera to check the film, battery and cost per print.
In That One, pick two jars on the practice shelf and try Sold out. Save the marked picture locally or invite someone to pick from your own photo. Only a live session sends a reduced photo and choices through a relay.
<!-- /coolcode:guide -->

## Illusion Lab

[Plan a forced perspective photo](https://coolcode.ca/photolab/illusionlab/) before opening an image. Try the [lighthouse at twice its original distance](https://coolcode.ca/photolab/illusionlab/#scene=coast&far=150), try the six challenges or save a shot card as a PNG. Use Open it in Photo Lab on the card to return to the file chooser. The planner does not read or transfer a photo.

Keep scenes in `merged/illusionlab/web/config.mjs`. Follow the [section guide](merged/illusionlab/README.md) to add examples. From the repository root run `python3 scripts/build.py`, `node --test tests/*.test.mjs` and `python3 tests/browser_smoke.py`. In `merged/illusionlab` run the Python and Node tests and both browser checks. Push reviewed changes to Photo Lab main. The existing Pages workflow publishes the combined build. Verify the saved link above and the return to the editor on a phone. This section has no collector and retains the `illusionlab` counter.

## Stamp Tray

[Open Stamp Tray](https://coolcode.ca/photolab/stamp-tray/). The six original illustrations represent a scan with a 100 mm ruler. Each has a fictional cancellation. The first two show Langley Prairie on either side of May 16, 1911, when the name changed offices. Choose **Match in Postmark Places** on each crop, or enter just 1911-05 to see both offices. The [documented transition](https://coolcode.ca/postmarkplaces/records/names/langley-prairie/) comes from Postmark Places. Check the date on the Meat Cove example against [its recorded history](https://coolcode.ca/postmarkplaces/?name=Meat+Cove&date=1964-01-30#finder) as well. These stamps are invented teaching aids. The illustrations do not reproduce any postal issue.

1. Lay loose, separated stamps on a contrasting matte backing alongside a ruler and scan to JPEG or PNG. Open or drop one file. A straight-on scan at high resolution works best. To test a light background or change contrast, use **Detection settings**. Detecting again discards the current crops.
2. Choose **Mark ruler** and mark two ticks, then enter their real distance. The default distance field is 100 mm. User scans have no scale until you mark the ruler. Without a scale only pixels are shown. Under **Enter coordinates** you can specify two points for the ruler or a custom rectangle using source pixels.
3. Choose each numbered crop. Correct its centre, width, height and angle in source coordinates. Positive angles describe clockwise rotation of the stamp in the scan. **Turn 90°** changes the orientation of the output. **Crop checked** records your review. Editing the geometry clears the check. Add a missing rectangle or remove a stray object. Review every export, including draft crops.
4. Type your own label, cancellation and notes. The optional finder link includes the place and date as query parameters, which may appear in browser history and site requests. It opens only on request. The finder accepts dates from 1700 through 1981. Other dates stay on your inventory and the link carries the place alone. A cancellation date does not establish a stamp's date of issue.
5. Print the illustrated inventory or save the ZIP before closing the tab. The ZIP includes numbered, straightened PNGs, the CSV and a version 1 JSON backup for [Collector Catalogue](https://coolcode.ca/collectorcatalogue/). Unzip and merge that JSON there. Each crop becomes a Stamp with quantity one and no price or issue year. The notes preserve the filename, postmark and measurements. Keep the PNGs separately. Use the same JSON if repeating a merge, since a fresh scan can generate fresh IDs. The files are personal and may include visible addresses or notes. No scan or crop is sent to an external image service.

### Method and limits

The detector works on a preview up to 1,400 pixels on its longest side. It separates paper from the backing by brightness, fills enclosed dark islands, labels connected shapes and estimates the smallest enclosing tilted rectangle from the top and bottom of each occupied column. It ignores very small or long narrow objects such as rulers and keeps up to 120 of the largest candidates. Labels on the starter tray use known locations. No OCR is performed. Touching or damaged stamps, busy backgrounds and skewed photos can confuse the detector.

The gauge uses the average distance between the first and last complete holes on the top and left edges, counting the intervals between holes. Each estimate equals 20 times pixels per millimetre divided by pixel spacing. The outer few percent are left out. At least seven complete recesses, a pitch of seven analysis pixels or more, and regular spacing within 18% of the mean are required. Cyan markers let you check which holes were counted. A missing value means the estimate was withheld. Test with a physical gauge before relying on readings. The software tests use synthetic patterns at two resolutions. These readings cannot determine identity, condition, value or authenticity.

Edit [web/stamp-tray/model.mjs](web/stamp-tray/model.mjs) for detection settings and output limits and [web/stamp-tray/sample.mjs](web/stamp-tray/sample.mjs) for sample art and label data. Update the physical layout and ruler coordinates with any sample dimensions. Source images use Photo Lab's 48 MiB, 52 MP and 16,000-pixel side limits. PNG crops are capped at 24 MP and 8,192 pixels per side. A ZIP is limited to 128 MiB of encoded images. Crop exports use fresh canvas pixels without overlay marks. Use Photo Lab's Privacy desk for a separate metadata check.

Run the build and Node tests below, then `CHROMIUM_PATH=/path/to/chromium python3 tests/browser_smoke.py` with Playwright installed. The browser tests include correcting a crop, verifying both rulers, adding and removing a seventh stamp, reopening a PNG and checking the archive. Publishing to main runs the existing Pages workflow. Verify the project and direct Stamp Tray page, then follow [the catalogue release procedure](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md). This page has no collector or service key. Recheck the two example links and JSON merge after changes to the host tools.

## Frame a print

Open a local photo or choose **Open Earthrise** to try the sample. Use **4 × 6**, **5 × 7**, **8 × 10**, **Square** or **16:9** to centre the largest whole-pixel crop in those proportions. Check **Portrait** for a tall export. These are shapes only. Check the export dimensions before printing.

Choosing a shape resets the export dimensions within the image limits and locks the aspect ratio. Drag on the original or edit the crop coordinates for a custom frame. **Full photo** restores the complete image. The original file stays untouched.

Use the toolbar to go straight to the privacy desk, adjustments or export settings. With multiple files you can also jump to the inventory or batch ZIP.

## Match a colour in Art Timeline

Choose **Open Earthrise** or a local image. Tap the original, or enter zero-based column and row numbers and press **Read pixel**. Dragging still crops. Sampling reads the browser-decoded, orientation-corrected original at full resolution and ignores editor effects. It skips fully transparent pixels and uses the RGB values of partially transparent ones.

The link opens a new tab at [Art Timeline](https://coolcode.ca/arttimeline/#colour=487189). Its fragment contains only the six-digit sRGB colour. Photo Lab sends no photo, coordinates or metadata. Clearing the selection or changing files removes the link. Art Timeline compares the colour locally and loads public-domain images from the Art Institute of Chicago.


## Inspect and compare

The existing photo inventory and editor remain available: camera/time/GPS summaries, numeric and drag crop, resize, exposure, contrast, saturation, warmth, rotation, flip, histograms and matched original-tone preview. Switching photos resets editor adjustments. The inventory CSV omits exact GPS coordinates.

The Privacy desk adds a bounded container and field inspector:

- JPEG: EXIF/TIFF directories, GPS, common EXIF names and unknown numeric tags, XMP packets, Photoshop/IPTC resources, comments, APP containers and trailing data. MakerNote and unknown blocks are identified as bounded raw bytes; their proprietary fields are not interpreted.
- PNG: chunk offsets and CRCs, EXIF, text, compressed text, international text, XMP, timestamps and unknown chunks. Oversized compressed text and malformed structures are reported as incomplete inspections.
- Content Credentials: PNG `caBX` and JPEG APP11 JUMBF/C2PA label presence is reported. **Signatures, trust chains, assertions, remote manifests and authenticity are not validated.** Missing embedded evidence does not prove that an image never had credentials.
- HEIC/HEIF: identifies a recognized container brand and explains that inspection, decoding and sanitization are unsupported. Convert with a trusted image editor, then inspect the JPEG/PNG copy here.

Search the field table, expand the container list, or compare another file. Exporting from the editor automatically displays original/output hashes and added, removed, changed and unchanged field values. A changed SHA-256 establishes different file bytes, not the reason for the change.

Metadata and comparison JSON reports can contain exact coordinates, names, serial numbers and other original identifying data. These reports are separate from the sanitized image and should be treated accordingly. All data stays in the current tab until explicitly downloaded.

## Verified image exports

Photo Lab renders pixels into a fresh JPEG or PNG, removes metadata containers added by the browser encoder (including opaque ICC profiles), then scans the final encoded bytes before offering the download. Image coding segments and compressed pixel data are retained unchanged during this second pass. Verification requires a complete container scan with no EXIF, GPS, XMP, IPTC, comments/text, C2PA or unknown metadata containers. A failed or incomplete output check prevents the sanitized download. Image structure and colour/rendering parameters can remain.

This is a scoped metadata check, not forensic certification. Visible identifying information, filenames, steganography and browser decoder behavior are outside the check. Re-encoding can change colour, compression and dimensions. Content Credentials are removed, and JPEG fills transparent pixels with white. Review the image itself before sharing.

The batch workflow processes whole images sequentially; it does not apply the current editor crop or adjustments. It offers a ZIP only after processing completes. Individual failed files are excluded and explained in the verification manifest. Animated PNG is excluded from batch export to avoid silently discarding frames. The individual editor produces a still image.

Neutral batch filenames are enabled by default. `verification.json` records input positions, output filenames, dimensions, original/output SHA-256, removed-container counts and verification results. It omits original metadata values and, when neutral names are enabled, original filenames. Downloaded images and reports are not retained by a server.

## Change limits

Edit [`web/config.json`](web/config.json), then rebuild/publish. It controls inventory size, privacy inspection limits, batch count and byte budget, decoded-text bounds, batch export dimensions and JPEG quality. Defaults are 100 inventory files, 20 batch files, 192 MiB combined input/output budget, 2,000 metadata rows and 1 MiB per inflated text chunk. Configuration values are bounded in `normalizeConfig` to prevent accidental unlimited allocations.

The existing decoder keeps a hard safety ceiling of 48 MiB, 52 megapixels and 16,000 pixels per side. Lower `maxFileMiB` further restricts it. Existing individual edited exports stay capped at 24 megapixels / 8,192 pixels per side; batch limits are configurable separately through `maxExportPixels` and `maxExportSide`. Long values and proprietary structures are bounded and explicitly noted rather than silently presented as a complete semantic decode.

## Included photograph

*Earthrise*, frame AS08-14-2383, was photographed by Bill Anders aboard Apollo 8 on 24 December 1968. The included 640-pixel JPEG comes from NASA's public image library. The date and credit come from the archive record. Photo Lab leaves the file's embedded metadata as published. [NASA image record](https://science.nasa.gov/resource/apollo-8s-iconic-earthrise/) · [NASA JPEG](https://images-assets.nasa.gov/image/as08-14-2383/as08-14-2383~small.jpg)

## Build and verification

Run `python3 scripts/build.py` and `node --test tests/*.test.mjs`. The static build is copied to `dist`. No runtime dependencies or API keys are required. SHA-256 requires HTTPS or localhost.

The model tests cover real EXIF/GPS fixtures, PNG text/XMP/decompression/CRCs, JPEG metadata before and after image scan data, malformed inputs, HEIC limits, duplicate metadata fields, SHA-256 and ZIP structure. GitHub Actions additionally checks actual browser-encoded output, GPS removal, downloaded hashes, mixed-file batch ZIPs and the existing editing workflow at 390px and 1200px before GitHub Pages publication.

Format references: [PNG specification](https://www.w3.org/TR/png/) · [C2PA technical specification](https://spec.c2pa.org/specifications/specifications/2.3/specs/C2PA_Specification).

## Print Proof

[Open the calibration sheet](https://coolcode.ca/photolab/printproof/) or send a copy from the editor. The embedded view reads a rendered canvas in the same tab. Closing it releases the copy and leaves the current edit open. Private photos, filenames and metadata never enter a link. The existing preset storage key remains unchanged. Generate a numbered test JPEG, measure all four edges and export a padded copy or ZIP.

The [print workflow](merged/printproof/README.md) builds locally with the editor. Run `python3 scripts/build.py` and `python3 tests/print_workflow.py` in addition to the editor checks. The publishing workflow runs both suites.

## Camera Cabinet section

[Open Camera Cabinet](https://coolcode.ca/photolab/cameracabinet/) · [Source, inputs and refresh instructions](merged/cameracabinet/README.md) · [Original revision](https://github.com/jsdyer/cameracabinet/tree/079f35aa6549a8d9d8108b055f028bd5ec6544ea)

Maintain this section in `merged/cameracabinet/`. The host publishes this section alongside its other pages. Existing URLs under `/cameracabinet/` redirect to the same relative paths in the section. Keep its original counter ID, saved settings and data filenames so Photo Lab can report sections separately and together. The archived repository holds earlier commits. This section has no scheduled collector.

```sh
(cd merged/cameracabinet && node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 scripts/build.py && python3 tests/browser_smoke.py)
python3 scripts/build.py
```

## That One

[Open That One](https://coolcode.ca/photolab/thatone/) · [Source, inputs and refresh instructions](merged/thatone/README.md) · [Original revision](https://github.com/jsdyer/thatone/tree/0a0801132b4faceff38a0a0a0f8b0636acd0ecb8)

Maintain this section in `merged/thatone/`. A push to the parent repository’s main branch publishes this section alongside the other tools. Old URLs under `/thatone/` redirect to their matching paths under `/photolab/thatone/`. The section keeps its original measurement ID, which rolls into Photo Lab totals.

```sh
(cd merged/thatone && node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 scripts/build.py && python3 tests/browser_smoke.py)
python3 scripts/build.py
python3 -m unittest discover -s tests -p test_thatone_section.py
```

The editor does not hand a selected image to That One. Choose a picture again in the marking tool. The [optional relay](merged/thatone/relay/) uses the same origin and protocol. Deploy it separately only for a relay change. The static build never deploys the relay.
