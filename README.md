# Ostinato

A music box you play by scrolling. The page is one turn of a pinned cylinder: 48 beats of Erik Satie's first Gymnopédie (1888, public domain).

- `site/` is the page: Vite, Three.js, GSAP, Lenis, Web Audio. `npm ci && npm run dev`, `npm run build`.
- `blender/` makes the model: `mktune.py` (tune to pins), `build.py` (geometry), `export.py` (ambient occlusion bake and GLB). Run with Python 3.13 and `pip install bpy`.
- `flow.py`, `regress.py`, `sizes.py`, `sand.py` are the browser tests. They need Playwright and a fresh `site/dist`.

`site/src/model.js` is generated from `site/src/box.glb` and `site/src/ao.webp`.

- `film/` holds the Higgsfield harbour clip; `pack.py` turns it into `site/public/film-*.js`.
- `filmshots.py` and `glow.py` test the film cut and the glow.

## Library sources
| MotionSites design | What was taken | What changed |
|---|---|---|
| Toka | Hero composition: giant wordmark behind the subject, copy in two flanks, readout bottom right | Subject is live 3D, all type, colour and copy |
| Mint Tin | Colour-field wipe (a circle of the next colour opening from the object) | Scrubbed by scroll and reversible |

Fonts: Anybody and Familjen Grotesk, SIL Open Font License.
