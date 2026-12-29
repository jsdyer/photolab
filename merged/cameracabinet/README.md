**[This section now runs in Photo Lab](https://coolcode.ca/photolab/cameracabinet/).** Run the commands below from `merged/cameracabinet/`. Publish through the [host build](../../README.md). The original address remains a permanent shortcut.

# Camera Cabinet

[Find film for an instant camera](https://coolcode.ca/photolab/cameracabinet/) · By Jeffrey Dyer

Read the marking on an instant camera before buying supplies. Search by model name or number, select a film you already have to see compatible cameras, or put two models side by side. Print the results and a used-camera buying checklist on one sheet.

<!-- coolcode:guide -->
Take eight virtual photos with a Polaroid Sun 660 and guess how many shots remain. Choose the cartridge that powers the camera. Drop one print from a $24 pack to see the cost rise from $3 to $3.43 per keeper.
<!-- /coolcode:guide -->

## Take the coast-to-coast challenge

[Play with a vintage counter](https://coolcode.ca/photolab/cameracabinet/#counter=play) using **Take a photo** or press Enter on the shutter for each exposure. Choose **Jump to 8** for a shortcut. The [answer](https://coolcode.ca/photolab/cameracabinet/#counter=answer) explains the mismatch between an older ten-shot dial and a modern pack. **Pick a new pack** tests which cartridge supplies both the battery and the right film speed.

Tap any print after the reveal to drop or restore it. **Edit costs** copies the Sun 660 and your missed shots into the first side of the calculator, leaving the second camera alone. Changing the Sun 660 pack price there also reprices the trip. These original illustrations require no camera access. Game links open a fresh pack or the answer without sharing your selections or prices.

## How to use the finder

1. Match the whole name, including any number or suffix. Results include aliases and ignore spaces, punctuation and capitalization. The first match is a suggestion. Verify the model on the camera.
2. Check the required film, power source and manufacturer links. The film filter lists direct fits, including alternatives such as SX-70 film on a [Polaroid I-2](https://coolcode.ca/photolab/cameracabinet/#i-2). Set the I-2 film type before loading. A modified camera can have different requirements.
3. In **Cost per keeper**, choose a second model and enter your own single-cartridge prices in CAD. For cameras accepting multiple films, select the actual stock. Changing a model or stock restores example values for that side.
4. Inspect the printed comparison with the seller. Camera comparison links include only model IDs. For example, [compare a mini 99 with an SQ6](https://coolcode.ca/photolab/cameracabinet/#mini-99/sq-6). A link opens the standard example for those cameras. Use print or save as PDF to keep a particular set of prices.

The comparison uses an illustrative price per cartridge. Divide that price by the number of sheets for the cost per shot, or by sheets minus missed shots for the cost per kept photo. A missed shot uses film. If you keep no prints, the per-keeper cost is undefined. The difference is calculated before rounding to cents and may differ by a cent from subtracting the displayed values. The tool excludes the camera, power and other expenses. Prices can range from $0 to $99,999.99 with cent precision. Set the price to zero for a free cartridge.

## Sources and limits

The manually reviewed index on December 18, 2026 covers 36 model entries across seven instant film formats. These are selected examples of unmodified cameras. No stock, seller, resale value or current price data is included. The date identifies our review of the linked sources. A rebuild alone does not change it. No scheduled import, key or external camera service is needed.

- [Polaroid film compatibility](https://support.polaroid.com/hc/en-us/articles/115012394347-What-film-do-I-use-with-Polaroid-cameras), [600 family](https://support.polaroid.com/hc/en-us/articles/115012463128-Polaroid-600-series-cameras), [SX-70 family](https://support.polaroid.com/hc/en-us/articles/115012463268-Polaroid-SX-70-series-cameras) and [discontinued formats](https://support.polaroid.com/hc/en-us/articles/115012563988-Unsupported-Polaroid-cameras-and-film-formats). Original SX-70 cameras need an appropriate neutral density filter to use faster 600 film, so that combination is excluded from direct fits.
- [Polaroid image dimensions](https://support.polaroid.com/hc/en-us/articles/115012363647-What-are-Polaroid-photo-dimensions) and [eight-shot cartridges](https://support.polaroid.com/hc/en-us/articles/115012554988-Why-are-there-only-8-photos-in-a-Polaroid-film-pack). The counter on an older ten-shot body can show two when the pack is empty. A Go twin pack contains two cartridges.
- [Fujifilm Canada film guide](https://www.fujifilm.com/ca/en/consumer/instax/film), [mini 12 specifications](https://www.instax.com/mini_12/en/spec/) and the model-specific manufacturer pages and manuals linked in [the index](web/catalogue.mjs). Look for the film, photo picture size and power supply entries on the specification pages. Where practical, PDF links point directly to the manual page.
- The illustration compares the image areas of standard rectangular prints in millimetres rounded to the nearest millimetre. The borders are decorative. Round-frame and other special-edition openings can differ. The seascape and camera are original illustrations.

The model search, calculator and checklist use tab memory only. Supplies and prices are never submitted to the manufacturer, saved as preferences, or included in the site's visit count. The site-wide CoolCode search is separate. Links to external guides open the publisher's site.

## Expand or customize

Edit [web/catalogue.mjs](web/catalogue.mjs) directly. For a new model, first add a unique manufacturer source under **sources** with a short label and HTTPS URL. Add a camera under **cameras** with a permanent, lowercase hyphenated ID. Include the brand, model, optional aliases, battery text, one or more directly compatible film keys in preferred order, a practical tip and the relevant reference keys. For example, the mini 12 uses the shared mini defaults and its own source.

~~~js
{ ...fuji, id: "mini-12", name: "instax mini 12", refs: ["mini12"] }
~~~

A new film under **films** needs a name, image size as width and height in millimetres, shots per cartridge, an editable example price in CAD and evidence keys. The search, selectors, count, cost and comparison chart read these values directly. Keep existing IDs stable so shared links keep working. Change the default camera IDs or example missed count under **settings**. Update **settings.reviewed** after checking all manufacturer links and specifications, then update the coverage statement and guide above if needed. Check example shortcuts in [web/index.html](web/index.html) if a model is removed.

The **trip** entry in the catalogue pairs the Sun 660 with its ten-shot dial and film key. Set the cartridge choices in **options** and add a manufacturer-backed explanation for each in **notes**. For a new scene, add a 100 × 100 symbol in [web/road-trip.svg](web/road-trip.svg) and put its ID and short caption in **stops**. The game reads pack capacity from **films** and uses the first matching number of scenes. Keep at least that many scenes available. Check the prompt, answers, source links and tests when changing the camera or film.

## Test, preview and publish

The site builds offline with standard Python and browser JavaScript. Playwright is used only by the browser checks. From the repository root, use Python 3.12 and Node 24.

~~~sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
~~~

Open [the local preview](http://localhost:8000/). To check the project subpath and responsive behaviour, run the following inside a Python virtual environment.

~~~sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
~~~

You can point CAMERA_CHROMIUM at an installed Chromium executable. Local previews may lack the shared navigation and aggregate visitor script served by the CoolCode hub. The build retains the shared navigation pass and app search metadata. Source data and controls do not depend on that script.

Commit source, tests and documentation, excluding dist and browser-checks. Push the tested commit to Photo Lab’s main branch to publish the whole workbench. A manual workflow run can republish the same source. Confirm the live model search and print comparison on desktop and mobile. Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for registration and guide changes. This curated reference has no scheduled workflow, watchdog task or freshness probe.

### Browsing by cartridge

Choose **Browse** on a model to find other listed cameras that accept the selected film. The arrows step through the filtered list and retain price and missed shots on the same film. Switching stock resets that side’s example. The small prints show shots kept and missed, and the two bars compare unrounded costs per keeper on a common scale. No prices or search terms are stored or included in camera links.
