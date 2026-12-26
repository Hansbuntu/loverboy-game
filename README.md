# Loverboy O'Clock: the game

A promo companion game for TD's *Loverboy O'Clock*. You run and jump through seven levels, one per track.
Clear a level to unlock its song; clear all seven to reach the early-access signup.

Plain static HTML, CSS and JavaScript. **No build step, no dependencies.** Upload the folder anywhere (GitHub Pages, Netlify, ...).

## Run it

```bash
npm start          # http://localhost:5174  (a tiny zero-dependency dev server)
```

Any static server works. Browsers block ES modules on `file://`, so opening `index.html` by double-click won't run it.

## Publish on GitHub Pages

Push the folder, then Settings, Pages, deploy from the branch root. Nothing else to configure.

## Sharing and installation

Finish the seven levels and select **Share MiniDisc**. The game makes a 1080 × 1920 PNG on the device.
The sum of hearts earned on cleared levels selects the sleeve in `CONFIG.miniDiscs`.

| Hearts | MiniDisc | Title |
|---|---|---|
| 0–6 | Ice blue | The Free Spirit |
| 7–13 | Iridescent violet | The Dreamer |
| 14–20 | Raspberry pink | The Romantic |
| 21 | Champagne gold | The Heart Collector |

Each WebP in `assets/share/` includes the album lettering, player title and divider. The artwork stops at
row 1472 of the original 941 × 1672 design, leaving all scores to be rendered from the current save.

Save it or use the system share sheet on a compatible browser. Only the title, game artwork, player title and
run results are on the card. Attempts include retries and restarts. Run time excludes pauses, intros, previews
and the ending. Saves from before this update show only the known track and heart totals.
Play again clears the run statistics along with the unlocks.

On a phone, the download icon in the header offers installation or instructions. On iPhone, open the game
in Safari and choose Share → Add to Home Screen. Installation and offline caching need HTTPS or localhost.
Give the first online visit time to load the files. After that the game and result cards can run offline.
The signup form needs internet access. Default preview files are cached after playback and beat analysis,
so a preview you have never played will use the level theme offline.

The manifest and worker use paths relative to the game. Keep the file list in `sw.js` in sync with any
renamed or new assets and bump the cache version when changing the list. Requests outside that list,
including the email form, bypass the cache.

## What to edit

Everything you will want to change is in **one file: `js/config.js`**.

| Setting | What it does |
|---|---|
| `album` | artist, title, tagline and the three how-to-play lines on the start screen |
| `album.ending` | closing lines, sunrise landscape, rear-view walk sheet and closing artwork. Replace `artwork` with the official square cover when ready. |
| `levels[].story` | first-person opening line and scarf colour |
| `email.endpoint` | your Formspree URL. The game POSTs `{"email": "..."}` to it |
| `previewMs` | how long the unlock card plays the song (10 s by default; capped to the real clip length) |
| `levels[]` | per track: `track` title, `colors` palette, `goal`, `difficulty`, `bg` image, `tile` icon, `world` look |
| `levels[].world` | the level's look: `floor` (stone, ember, wet, grass, mirror, marble, gold), `weather` (snow, embers, rain, petals, shimmer, seeds, rays), `props` (the parallax row: fence, deadtree, rock, torch, lamp, tree, grass, flowers, reeds, cypress, lantern, bush, banner), `mist`, and `sun` / `rays` (where the painting's light is, and how many rays it casts) |

### The audio

Drop the song clips in `audio/`, named `track-01.mp3` to `track-07.mp3` (about 10 seconds each). Missing files are fine:
the unlock card labels and plays a short synthesized level theme instead. For replay to restore song positions, serve the clips with HTTP byte range support (included in the dev server). Set a level's `audio` in the config to use a different path.

The preview clips are public files, so only put in what you're happy for anyone to download.

### The art

The title screen uses centered pixel lettering and CSS stars. The tracklist pulls its square covers from the level backgrounds. All images are in `assets/` (see `assets/README.md` for names and sizes). Replace any PNG with your own of the same name and nothing else needs to change. If an image is missing, the game falls back to plain colours and shapes.

```bash
npm run prep -- sheet.png   # slice an AI-generated asset sheet into the runner, obstacles and icons
npm run prep-extras -- sheet.webp   # per-level obstacle art and the extra poses (idle, victory, whoa)
npm run prep-bg -- --sheet sheet.png --favicon   # all 7 backgrounds (+ favicon) drawn on one AI image
npm run prep-bg -- 1.png 2.png ...   # or from separate AI images, one per level
npm run prep-favicon -- heart.png    # make the three favicon files from one image
npm run art                 # draw placeholder art for anything that is missing (never overwrites)
npm run share               # the link-preview image (assets/share/og-image.png)
```

All the art now comes from AI images, run through the `prep` tools: the runner, obstacles and unlock icons from one sheet (`npm run prep`),
and the seven level backgrounds plus the favicon from another (`npm run prep-bg -- --sheet ... --favicon`).
`npm run art` only draws placeholder art for anything that is missing.

## Story and ending

The first text-only chapter intro advances after 2.8 seconds or a tap. Later chapters wait for a tap. Retries go directly back to the course. Each level changes the scarf and running posture. Collecting three hearts lights a special aura for that run, without changing the physics.

After the seventh unlock, a skippable 10.6-second epilogue leads to the signup. Replay it from the end screen, including after reloading a finished save. Reduced motion uses still poses. The epilogue uses the existing track or level theme. The walk sheet is eight 128 × 256 frames in a single row.

## How the game plays

- Tap, click, Space or Up to jump. **Hold to leap higher.** The runner moves on its own. Esc or P (or the pause button) pauses; resuming counts down 3-2-1.
- Expand the game with the corner icon. Escape returns to the album layout. Expanding during a run pauses it.
- Clearing obstacles lights up a heart-shaped clock in the sky. The clock resets on retries and respects reduced motion.
- Use **Replay** on earned tracks between levels or after a fail. At the ending, select any of the seven tiles to listen again. Replay preserves progress and the signup draft.
- Each level has a `goal`: how many obstacles to get past. It grows level by level.
- Difficulty comes from what appears, not just how much: pits from level 3, floating platforms from level 4, and from
  level 4 some obstacles slide sideways at random moments from the halfway point.
- Fail: screen shake, a fail sound, a buzz, and a death animation, then "Tap to retry". The same level restarts.
- Clear: an unlock card plays the song. That song then plays quietly under the next level, pauses when you fail, and
  resumes when you retry.
- Three bonus hearts float over each level, where a good jump passes. They are never needed to clear a level; the best
  count per level shows on the unlock card, the tracklist and the end screen.
- Progress, hearts and the sound/vibration settings are saved in the browser (`localStorage`), so a reload keeps them.
- After level 7: the end screen with the early-access form.

## The feel

- **The runner** wears headphones and a scarf that streams in the wind (a verlet rope), stretches on takeoff and squashes
  on landing, leaves an afterimage trail once a level is half done and glows in the last quarter. Music notes pop out of
  the headphones on each jump. Dying freezes the frame for an instant, flashes, knocks the headphones off and breaks a
  heart; clearing a level plays a spin jump, a burst of hearts, a fist pump, then heart hands as a heart-shaped iris closes on the runner. On the start and level screens the runner nods along to the beat; a near miss gets a "whoa".
- **The camera** shakes by "trauma", zooms on big moments, lifts a little with the jump, and slows time on the final
  obstacle of every level (slow motion only changes how many 1/60 s physics steps run per second, so it stays fair).
- **The worlds**: the painted background drifts, a parallax row of props passes between it and the floor, each level has
  its own weather, light rays from the painting's sun, a floor material (the mirror, wet, marble and gold floors reflect
  the runner and obstacles), soft colour grading and a vignette. Sliding obstacles show arrows while they can still move.
- **The sound**: each obstacle you pass plays the next note of the level's scale (minor while guarded, major once the
  story opens up), so a clean run plays a tune. Levels with no song playing get a generated score that builds as you go
  (pad, then kick, hats, and an arpeggio). Failing stops the song like a tape; retrying rewinds it. Visuals pulse to the
  beat: a song's beats are found by reading the clip once (playback itself is never re-routed, so iPhones still play
  songs with the silent switch on).
- It respects "reduce motion": no shake, zoom, slow motion or rewind effect.

All sound effects are synthesized with Web Audio: there are no sound files. Phones get haptics (Android vibration;
iPhone via the hidden-switch trick, iOS 17.4+).

## Email signup

The form checks the address, then POSTs JSON to `email.endpoint`. It shows success only if the request works. Nothing
secret is in the page: a Formspree form id is public by design. Clear the endpoint to save addresses in the browser only.

## Tests

```bash
npm test
```

Built-in Node test runner, nothing to install. Covers the physics, the saved progress, the email handling, the runner's run cycle, and the levels:
a bot **plays every level** (with sliding obstacles in their worst positions, at desktop and phone sizes) and the test
fails if any level can't be finished. Run it after changing a level's difficulty in `config.js`.

## Layout

| Path | What |
|---|---|
| `index.html`, `css/style.css` | the page |
| `js/config.js` | all content and tuning |
| `js/app.js` | the flow: start, play, fail, unlock, finale |
| `js/runner.js` | the game: state, drawing, particles |
| `js/course.js`, `js/physics.js`, `js/player.js`, `js/collisions.js` | level building and movement (no DOM) |
| `js/hero.js`, `js/world.js`, `js/particles.js`, `js/art.js`, `js/confetti.js` | the look: the runner's extras, the worlds, effects |
| `js/audio.js`, `js/haptics.js`, `js/progress.js`, `js/settings.js`, `js/email.js`, `js/input.js`, `js/loop.js`, `js/sprites.js` | supporting pieces |
| `assets/`, `audio/` | images, fonts, songs |
| `tools/` | the art generator (development only) |
| `tests/` | the tests (development only) |

Fonts are self-hosted and OFL-licensed (`assets/fonts/README.md`).
