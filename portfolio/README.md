# noah-scott.onrender.com

Personal portfolio for Noah Scott. The content is a plain, single-column site built for recruiters. Behind it is a rainy cyberpunk city in an HD-2D style: pixel-art sprites and textures in a lit 3D world, with bloom, tilt-shift depth of field and a wet, reflective street. It opens as a side-scroller: the netrunner walks left along Neon Street with their phone up while the street loops past (`heroLoop` in `city/world.js`, sprite `phonewalk` in `city/characters.js`), the same walk the page ends on, seen from the side. As you scroll, the camera travels through six districts, one behind each part of the page, and ends in first person: the netrunner walks down a rainy boulevard on a loop, past shops, blade signs, people and hover traffic, holding up a phone that shows the Contact card.

## Stack

- **Create React App** (`react-scripts` 5) with React 19, plain JavaScript.
- Plain CSS with design tokens in `src/styles/tokens.css`. No UI framework, no animation library.
- **three.js** (the only runtime dependency beyond React) renders the city in `src/components/city/`. It's a lazy-loaded chunk (~130 KB gzipped), fetched only when the browser has WebGL; otherwise a CSS skyline is shown.
- Self-hosted variable fonts (Oxanium for headings, Inter for body text, JetBrains Mono for labels; latin subsets, OFL) in `public/fonts`, declared and preloaded in `public/index.html`.
- No image assets for the scene: every texture is painted in code, and the pixel-art characters are drawn by small functions in code.
- Deployed on **Render as a Static Site**: build command `npm run build`, publish directory `build`. There is no backend.

## Editing content

All site copy lives in `src/data/`. Components only render what's there.

| File | What it controls |
|---|---|
| `profile.js` | Name, title, hero summary and focus chips, bio paragraphs, quick facts, portrait, meta description. The About section is drawn from it as a newspaper over the rooftops. |
| `focus.js` | Focus areas: status (`current`, `building`, `exploring`), summary, what's been done (`done`), what's being studied (`learning`) and the `district` (scene) behind each |
| `experience.js` | Work history (most recent first). On the train, each job's `wins` (or else its bullets and sub-roles) become the holograms above its car. Bullets can be strings or `{ before, link, after }` for inline links; grouped roles use `roles: []`. Also `sideQuests` (earlier roles) and `feats` (leadership & talks). |
| `projects.js` | Project cards. `featured: true` makes a full-width card; a link with `kind: "live"` gets the primary button. |
| `skills.js` | Skill groups (security and AI focused); `learning` lists things being studied. |
| `education.js`, `certifications.js` | Education & certifications section. `lecture.js` turns them (plus `feats`) into the slides the classroom teacher presents, one per scroll stop, with what the teacher says in `say`. |
| `links.js` | LinkedIn, GitHub, DeFOG repo. |
| `navigation.js` | Section ids, menu labels, and which city district sits behind each section. |
| `districts.js` | District names (shown in the corner HUD). |

## The city backdrop

- `city/world.js` builds one long street along +x with a district every 34 units (plus extra room for wide districts): Neon Street (hero), Rooftops (about), six focus scenes, the Career Line Express train (experience), Terminal Software (projects), Night Market (skills), Cyber Classroom (education) and Neon Boulevard (contact). `CAMERAS` sets the framing for each; `pan` makes a district wide, `gap` adds street before one, `lead` pushes the set piece further right of the content column, and `lift` sets how far a scene rises in the frame on portrait phones.
- `city/scenes/` holds one file per themed scene: `aiLab`, `logRefinery`, `foundry`, `arena`, `consoleLab`, `gridControl`, `train`, `shop`, `classroom`, `nightWalk`, plus the text that lives in the world: `aboutNews` (the About page as a dark holographic news feed), `focusHolos` (a hologram per focus area), `skillTree` (a neural-network skill tree over the Night Market). `common.js` has shared helpers (rooms, screens, patrolling characters, packet flows, the walking player character); `details.js` is the set-dressing kit (fire escapes, drainpipes, AC units, holo ad screens, power lines, rubbish, steam vents, lit windows with silhouettes) used along the street, in the hero block and on the night walk; `holo.js` has the canvas-text helpers (hologram panels and stacks, speech bubbles, `reading()` for where the reader is in a district).
- Each focus area is its own scroll stop (`#focus-{id}`, `data-district` from `focus.js`). In Experience and Projects every item is marked `data-car`: the train and the shop pan one car or kiosk per item, and the player character walks along with you. The train is a monorail on a viaduct `LIFT` units above the street, always moving (track, poles and buildings loop past; the car body and camera rock slightly) and carrying passengers. The streaming buildings loop inside two station towers at the ends of the line, so the loop's seam never shows, and the climb up to the track is the section's entrance. While you read a job, the netrunner walks across its car and the details pop up as holograms above it, one at a time (`hold` from `track.js`). The shop works the same way: each project is a product display with a spec-sheet hologram, and the shopkeeper walks to the one you're reading and pitches it in a speech bubble. Skills light up one group per stop in a neural-network skill tree (core, group hubs, then that group's skills as labelled nodes), and the classroom walks you in through glass doors to a teacher presenting your education slide by slide.

**Stages.** Every section's text is still in the page (`Stage` in `components/Section.js`), but on wide screens its `.stage__card` is visually hidden and the scene shows the content instead; tabbing into a card brings it up as a panel, and screen readers read it as normal. Empty `.marker` elements give the scroll stops their length. Below 1100px wide (or in portrait) the scene text would be too small to read, so the cards show instead, as frosted sheets over the live scene, and the scenes keep their text off (`view.compact` in `CityScene.js`, the `min-width: 1101px` queries in `Sections.css` and `WIDE` in `hooks/useLayoutAnchor.js` must match). The city stays the star there too: each section opens on its scene, stops leave a window of open city between cards, and every scene rides higher in the frame on portrait screens. Crossing the breakpoint (a resize or a rotation) keeps you on the same spot of the same section and crossfades the page. On very short screens (phones held sideways) the contact phone turns sideways too, a wide two-column screen. Project links stay real buttons on the page; only the product being shown has its buttons live.
- `city/textures.js` paints the pixel textures (building facades, wet asphalt, neon signs from a built-in 5×7 pixel font, LED racks, scrolling log screens, arcade screens). `city/characters.js` draws the animated pixel characters (shading, neon rim light, glowing visors and LEDs). The contact walk is `city/scenes/nightWalk.js`: the camera stays put at eye level (`walk: true` in `CAMERAS` adds the head bob and lets the pointer look around) while the street scrolls past and wraps, and the shared road and sidewalk textures slide with it. The phone is plain HTML in `Contact.js` (sticky, with pixel-art gloved hands drawn as SVG), so its links work and screen readers read it normally.
- `city/track.js` maps scroll position to the camera: it holds on a district while you read a section, drifting slowly, and glides to the next district over the last stretch. Near and far layers move at different speeds (the far skyline is a separate parallax layer).
- `city/CityScene.js` sets up the renderer, a pool of 14 point lights reassigned each frame to the nearest neon, moonlight shadows, a mirror under the road (skipped on phones and low-power devices), and post-processing: bloom, tilt-shift, colour grade, plus lightning flashes (outdoors) and raindrops on the lens during the first-person walk. Framing is a continuous function of the aspect ratio: landscape windows keep the 16:9 design's horizontal field of view, so scenes never crop at the sides, and portrait screens ease toward a wider lens. The pixel ratio adapts to the frame time.
- `city/scenes/atmosphere.js` follows the camera everywhere: low ground mist, a city-glow haze on the horizon, a cloud ceiling that lightning lights up, lanes of flying traffic far off and motes drifting in the light. Cameras marked `indoor` in `CAMERAS` (the shop, and the classroom once you're through the doors) switch off rain, mist and lightning.
- `city/textures.js`: building facades are 32px window cells with frames, mullions, sills and grime; lit rooms show curtains, blinds, people, plants or a TV. Shop windows are lit interiors with shelves and shoppers in silhouette.
- While the city builds, the backdrop shows a small "linking to city grid" readout; when it's ready the city powers on with a scanline sweep (`Background.css`). `lightBeam()` in `details.js` gives street lamps soft volumetric cones and pools of light.
- With `prefers-reduced-motion`, nothing animates: the scene redraws as a still frame when you scroll.

## Small extras

- **Corner HUD** (`Hud.js`): names the district behind the current section.
- **Anti-cheat** (`AntiCheat.js`): type the classic up-up-down-down cheat code anywhere.

## Scripts

```
npm start        # dev server on :3000
npm test         # jest + testing-library
npm run build    # production build into ./build
```

## Static assets

`public/` holds `index.html` (meta/OG tags, fonts), `404.html` (served by Render for unknown paths), `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `og-image.png` (1200×630), `robots.txt`, `sitemap.xml`, and the portrait.

## Reading on scroll

Long content is kept short up front: on phones, Experience shows the full bullets behind a native `<details>`, projects show two or three points, and skills are a tabbed loadout. `hooks/useScrollTrack.js` marks the job card being read and highlights the focus card nearest the reading line. All of it respects `prefers-reduced-motion`.
