# Wuyang Li

[Personal research homepage](https://wymancv.github.io/wuyang.github.io/) on GitHub Pages. Serve this directory with
`python3 -m http.server 8261 --bind 127.0.0.1` and open
[the preview](http://127.0.0.1:8261/). No build step is required.

## Updating the site

- Edit the profile, news, honors and publications in `index.html`. Keep the title in the metadata and downloadable CV in sync.
- Add papers in reverse chronological order as `<details class="paper">` entries. Each needs a unique `paper-…` ID, year and space-separated topics matching the filter buttons. Search and deep links use these entries.
- The research overview at `#research` connects a falling apple, a thrown ball and changing tides to the law of universal gravitation. The aircraft illustrates designing for lift against weight. Move the pointer across the equation to vary the distance between the two masses. The length of each force arrow varies with the inverse square of the distance. On touchscreens the diagram animates automatically when motion is enabled.
- Open `#omni-stability` for the model view with object tracks, flight predictions and a feedback path. The equation uses native MathML in `index.html`. Edit the first set of captions there and the second in `overview.js`, which draws all three scenes locally.
- `research.js` defines the AI Stability chapters, project summaries and SVI video choices. Each project ID corresponds to a paper. The showcase reads venue, honors and links directly from the archive. Open a chapter via `#perception`, `#understanding` or `#generation`, or link directly to a demo via `#demo-everanimate`.
- The Stable Video Infinity gallery uses silent clips from the author's presentation materials. The lead clip is the 832 × 464 source sequence that corresponds to the original `images/ironman.gif`. It also plays when `#paper-svi` opens with motion enabled. The other examples show elephants, a river and a sea turtle. The other generation demos use existing project media. The overview, perception and understanding scenes are illustrations. See the linked papers for experimental figures.
- The portrait displays `images/me.webp` inside a circular frame and links to `images/me.png`. The WebP matches the original dimensions. No subject mask is required.
- `script.js` coordinates navigation, the archive, the animation clock and motion preferences. `scene.js` draws the hero and lower sections. `spatial.js` draws the research illustrations. The global pause control covers automatic playback and motion.

## Verification

Check mobile and desktop layouts. Try keyboard navigation between chapters, sample selection and seeking, project deep links, the reduced-motion preference, filtering and expanding papers, and the original photo and CV links. Video previews load only for the selected project when in view. The surgical simulation requires a separate play action.

## Credits

The original academic website template was adapted from [Jon Barron](https://jonbarron.info/).
DM Sans and Space Grotesk are distributed under the SIL Open Font License. See `fonts/` for license files.
