# Modern tropical luxury residence, 8 x 15 m

Preliminary design of a two-storey, four-bedroom house, with an interactive viewer, drawings and path-traced stills.
Everything is generated from one file, `src/design/plan.ts`.

| Path | What it does |
| --- | --- |
| `src/design/plan.ts` | Rooms, walls, openings, stair, lift, columns, shafts, furniture |
| `src/design/checks.ts` | Layout checks: overlaps, door swings, stair comfort, 0.70 m walking routes |
| `src/model/` | Builds the 3D geometry (shell, stair and lift core, furniture, garden) and the lightmap atlas |
| `src/drawings/Plan.tsx` | Dimensioned floor plans and section (SVG) |
| `src/viewer/` | React Three Fiber viewer: orbit, walk, section, day and night |
| `tools/` | Textures, light baking and Cycles stills (Python with `bpy`) |

## Run

    npm install
    npm run dev        # viewer
    npm run check      # layout checks
    npm run build      # static site in dist/

## After changing the plan

The viewer uses baked light, so geometry changes need a new bake. In a Python 3.13 environment with `bpy numpy pillow pyoidn`:

    npm run export                                   # writes .cache/scene
    python tools/bake.py .cache/scene .cache/bake day lm 48     # also: day vert, night lm, night vert
    python tools/pack.py .cache/scene .cache/bake public/baked
    python tools/render.py .cache/scene .cache/renders --samples 64
    python tools/webp.py .cache/renders public/renders

Not a construction document. Structure, setbacks, lift and services need local professional review.
