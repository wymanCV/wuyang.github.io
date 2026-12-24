# Wuyang Li

[Personal research homepage](https://wymancv.github.io/wuyang.github.io/) on GitHub Pages. No build step is required.
For a local preview, use a static server that supports HTTP byte ranges so the video players can seek before a download finishes.
With Node.js, run `npx http-server . -a 127.0.0.1 -p 8261 -c-1` and open [the preview](http://127.0.0.1:8261/).

## Updating the site

- Edit the profile, news, honors and publications in `index.html`. Keep the title in the metadata and downloadable CV in sync.
- The opening screen holds the profile and both notes. Its minimum height leaves the AI Stability overview below the fold. Short screens can scroll without clipping the bio. The SVI star count is a rounded milestone linked to [the repository](https://github.com/vita-epfl/Stable-Video-Infinity).
- Add papers in reverse chronological order as `<details class="paper">` entries. Each needs a unique `paper-…` ID, year and space-separated topics matching the filter buttons. Search and deep links use these entries.
- The Spotlight link opens `#spotlight` and filters the archive to conference presentations. Its count comes from the papers with an `.honor` beginning with Oral, Spotlight or Highlight. Keep the visible number in the HTML fallback in sync. The `#scholago` link opens the entrepreneurship entry.
- The research overview at `#research` connects a falling apple, a thrown ball and changing tides to the law of universal gravitation. The aircraft illustrates designing for lift against weight. Move the pointer across the equation to vary the distance between the two masses. The length of each force arrow varies with the inverse square of the distance. On touchscreens the diagram animates automatically when motion is enabled.
- Open `#omni-stability` for the model view with object tracks, flight predictions and a feedback path. The equation uses native MathML in `index.html`. Edit the first set of captions there and the second in `overview.js`, which draws all three scenes locally.
- `research.js` defines the AI Stability chapters, project summaries and SVI video choices. Each project ID corresponds to a paper. The showcase reads venue, honors and links directly from the archive. Open a chapter via `#perception`, `#understanding` or `#generation`, or link directly to a demo via `#demo-everanimate`.
- The Stable Video Infinity gallery uses silent clips from the author's presentation materials. The lead clip is the 832 × 464 source sequence that corresponds to the original `images/ironman.gif`. It also plays when `#paper-svi` opens with motion enabled. The other examples show elephants, a river and a sea turtle. The other generation demos use existing project media. The overview, perception and understanding scenes are illustrations. See the linked papers for experimental figures.
- The [TTT2Reel demo](https://anon-submission-01.github.io/ttt2reel-demo/) at `#demo-ttt2reel` shows the full two-minute clownfish sequence. The [RDM comparisons](https://alan-lanfeng.github.io/rdm/) at `#demo-rdm` use matching teacher and student images. Keep both images for each prompt together when updating `images/rdm/`.
- The [SIGMA](https://github.com/CUHK-AIM-Group/SIGMA) graph matching animation is a concept illustration. The paper figure and award are in `#paper-sigma`. The previous `#demo-cliff` bookmark opens SIGMA. The CLIFF paper remains at `#paper-cliff`.
- The Product section at `#product` shows the full 66-second phone recording from the [Glimmer](https://glimmer-antgroup.github.io/glimmer/) supplementary materials. The original 592 × 1280 video stream is stored in `video/glimmer/mobile-demo.mp4` without audio. The poster comes from the recording, and the Ant Group wordmark comes from the project page. Playback, seeking and the on-demand project viewer are in `product.js`.
- The opening portrait uses a blue point pattern by default. Photo and Point cloud switch between two CSS treatments of `images/me.webp`. The portrait links to the original `images/me.png`.
- The profile's [View map](https://wymancv.github.io/wuyang.github.io/#experience) link opens Experience & education. Keep the five articles in `#city-details` in chronological order and update the full timeline alongside them. The Hong Kong stop groups CityU, CUHK and ScholaGO. Years on the interactive timeline come from each article's start date. The city drawings are in `images/journey-cities.svg`.
- The two local maps use Natural Earth's [land outlines](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) and [city coordinates](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/). Both use 1000 × 500 SVG units. The world view uses Natural Earth I fitted to (6, 4) through (994, 496). The regional Mercator view is centered on 118° E, 31° N with scale 940 and translation (507, 244). Edit the route endpoints in `index.html` and `journey.js` together. The pins follow those endpoints. Move labels independently in `placeCities`.
- `script.js` coordinates navigation, the archive, the animation clock and motion preferences. Active scenes use the browser's animation frame cadence, with movement based on elapsed time. The clock stops when the tab is hidden or no canvas or map is in view. The global pause control covers automatic playback and motion. Videos retain their source frame rates. Progress controls use presented video frames where supported.
- `scene.js` draws the opening ribbon immediately in Canvas 2D. Once the hero is visible and running, `ribbon.js` compiles the WebGL 2 shaders and switches to two GPU draw calls per frame. The 2D renderer handles unavailable or lost contexts. Both paths share the same animated surface, including pointer movement. The lower point fields are in `scene.js` and the driving illustrations are in `spatial.js`.

## Verification

Check mobile and desktop layouts. Try keyboard navigation between chapters, sample selection and seeking, project deep links, the reduced-motion preference, filtering and expanding papers, and the original photo and CV links. Video previews load only for the selected project when in view. The surgical simulation requires a separate play action.

Check motion on a normal load, with WebGL disabled, and with reduced motion. Compare ribbon and Glimmer draws to `requestAnimationFrame` callbacks while stationary and while moving the pointer. Pause, switch tabs and scroll away to check that offscreen work stops. Follow a direct link to Product and use the header logo to return to the top.

Follow both ICLR 2027 News links and search for `ICLR 2027` in Publications. Follow Spotlight from the profile, check the count, then clear the filter. In Product, seek while paused, resume, enlarge the recording, open Glimmer, and close it with Escape. Check that the viewer releases its frame and returns focus to the launch link.

Open View map and check that Hangzhou is selected. The two small maps load with low priority. Automatic video playback waits for scrolling to settle so a jump to the map can skip the intervening demos. Play route starts in East Asia, switches to the world at Hong Kong and ends in Hangzhou. Try Pause and Resume, select a city by name or year, and try the arrow keys, Home and End. Check Next stop with motion disabled and Full timeline with JavaScript disabled.

## Credits

The original academic website template was adapted from [Jon Barron](https://jonbarron.info/).
DM Sans and Space Grotesk are distributed under the SIL Open Font License. See `fonts/` for license files.
