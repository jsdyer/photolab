# Illusion Lab

By Jeffrey Dyer

[Plan a forced perspective photograph](https://coolcode.ca/photolab/illusionlab/) in a browser. Choose from six illustrated scenes, including a mountain on a cone, a city in a bottle and a balloon on a spoon. Choose **Your own** for plain shapes and any subject sizes within the planning limits.

<!-- coolcode:guide -->
Try the lighthouse at 75 m with an 18 cm hand 0.75 m from the lens. The tower appears as tall as the hand is long. Change the far distance to 150 m and the ratio falls to 0.5×. Select Move prop to get the original effect at 1.5 m. Switch to Side view to see where the two edges line up and save a PNG for the shoot.
<!-- /coolcode:guide -->

## Try the challenges

Choose **Try 6 challenges**. Each exercise has one adjustable measurement, a hint and a live explanation. Try to match the target before revealing the answer. Select **Use in planner** to transfer your result and print the instructions. **Back to planner** restores the measurements you had when you entered the challenges. Solved exercises are tracked in memory until you reload the tab.

Choose **Check photo** in the planner to compare a local JPEG, PNG or WebP (up to 20 MiB) with the illustration. Match the aspect ratio and lens for the closest comparison. The overlay centres the photograph in a 3:2 frame and crops excess edges. Adjust diagram opacity to inspect alignment. The photograph stays in this tab and is excluded from exported PNGs, setup links and printed shot cards. Remove it or close the comparison to release it.

## On location

1. Keep the camera level, in landscape orientation. Measure each horizontal distance from the lens and the two object dimensions parallel to the image plane. The near dimension is a horizontal length. The far dimension is the vertical height. The numbers in the example scenes are invented.
2. Enter the height of the lens above the ground under the camera. Measure the distant base relative to the same ground. A negative base is lower. Use metres and centimetres or switch to feet and inches. The near slider explores a range around the current distance. Type a distance for precise control.
3. Pick the target ratio and choose which object can move. The distance changes only after you press **Move prop** or **Move subject**. If the target cannot be reached with the prop in front, try different sizes.
4. Centre the prop under the far subject. Put the top edge of the prop at the height on the shot card. Check the alignment in the viewfinder. The angle is a sightline from the level lens. Keep the lens level for the model to apply.
5. Use **Guides** to check the two modelled lengths. Adjust the zoom or use **Fit frame**. Inspect focus on both subjects and check that the whole pose fits in the real frame. Choose a clear, permitted position away from traffic, drop-offs and other hazards.

**Copy setup link** includes the current scene, settings and units in a URL fragment. Open that link to reproduce the numbers. Selecting a scene or resetting it restores its defaults. **Save PNG** downloads the current diagram with instructions. **Print / PDF** uses the browser print dialogue. For a film choice, try [Camera Cabinet](https://coolcode.ca/cameracabinet/). For more experiments see [Science Arcade](https://coolcode.ca/sciencearcade/).

## Calculation and limits

Use a common length unit for near width W, subject height H, near distance N, subject distance F, camera height C and distant base B. Convert centimetres to metres or inches to feet first. With a level pinhole camera, a plane parallel to the sensor and focal length f in millimetres, the projected width and height in millimetres are fW/N and fH/F.

- The projected height divided by the projected width is HN/(WF). For a target T the required distances are N = TWF/H or F = HN/(TW). The program solves for one at a time.
- The edge must be at C + (B − C)N/F. At a 1.4 m lens height in the opening example the edge is 1.386 m above ground. The angle to the base is arctan((B − C)/F), or about −1.07°. Add H to B to calculate the top angle.
- For a 36 × 24 mm landscape frame, the horizontal and vertical fields are 2 arctan(18/f) and 2 arctan(12/f). The model compares the width with 36 mm and both vertical endpoints with ±12 mm. Fit frame chooses the longest whole equivalent focal length in 12–150 mm with a 5% margin on each side of the measured spans. It reports an impossible fit when even 12 mm is too tight.
- Zoom affects framing without changing the ratio. The scenery and outlines are illustrative. Only the width of the prop edge, the far height and their contact are modelled. The side diagram uses separate horizontal scales before and after the prop so labels stay legible. Read angles from the numbers. Real lenses can distort or crop the frame. The planner does not predict focus, visibility, camera tilt or obstacle clearance.

The limits in [web/model.mjs](web/model.mjs) constrain the diagram. Width is 0.1–10,000 cm, height 0.01–10,000 m, near distance 0.01–10,000 m and far distance 0.02–100,000 m. The lens is 0–100 m above the camera ground and the far base is within ±10,000 m of that ground. The target ratio is 0.1–8. The prop must stay closer than the far subject.

## Sources and privacy

The calculations and original vector scenes run locally. No camera, GPS, file upload, database, API key, saved observations or scheduled refresh is involved. Measurements stay in the current tab unless you choose to share or save them. The shared CoolCode visit counter uses the tool ID. It receives no field values from the planner.

- [Adobe on choosing forced perspective compositions](https://www.adobe.com/creativecloud/photography/discover/forced-perspective.html)
- [Carnegie Mellon, pinhole camera and perspective projection, pages 13–15 (PDF)](https://16385.courses.cs.cmu.edu/fall2021content/lectures/10_cameras2/10_cameras2_slides.pdf#page=13)
- [Edmund Optics on focal length and angular field of view](https://www.edmundoptics.com/knowledge-center/application-notes/imaging/understanding-focal-length-and-field-of-view/)

## Expand or customize

Append an object to the `scenes` array in [web/config.mjs](web/config.mjs), separating it from the previous one with a comma. Reuse the artwork key `coast`, `tree`, `hiker`, `cone`, `bottle`, `spoon` or `custom`. Give each scene a unique lowercase ID. Preserve existing IDs for links. Width uses centimetres, zoom uses equivalent millimetres, goal is dimensionless and the other numbers are metres.

```js
{id:'clock', label:'Clock', title:'Clock on a box', art:'custom',
 width:15, near:0.6, height:2, far:8, eye:1.45, base:0, zoom:42, goal:1,
 cue:'Align the bottom of the clock with the lid.'}
```

The scene selector expands automatically. Check that the new scene opens with a ratio of 1× and that `#scene=clock` selects it. Update the tests for geometry or units changes. The build is offline.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 tests/challenge_smoke.py
python3 -m http.server 8000 --directory dist
```

Open [the preview](http://localhost:8000/) to review the camera and side views, mobile controls, print and PNG. Set `CHROMIUM_PATH` to use an existing browser executable in the smoke test.

## Publication

Publish this section from the Photo Lab repository at `jsdyer/photolab`. Run the integrated build from the repository root. After the checks pass, commit source, documentation and tests with the required GitHub noreply identity. Push with `git push origin HEAD:main`. The Pages workflow builds and deploys the static site. Never commit `dist/` or `browser-checks/`. Verify the live worked example at phone and desktop widths. Follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue, guide, Worker, repository inventory and sitemap verification. This calculator has no scheduled collector or watchdog target.
