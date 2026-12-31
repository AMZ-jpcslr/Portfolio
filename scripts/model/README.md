# The clockwork town model

The home page's 3D town is modelled and lit in Blender, from the Python sources in this folder.

    sh scripts/model/all.sh [samples]

rebuilds everything in `site/workshop/model/` (about 12 minutes on 4 cores; samples default 96).

Needs Blender as a Python module (`BLENDER_PYTHON`, default `/opt/blender-venv/bin/python`,
Blender 5.x with Cycles), system `python3` with numpy and Pillow, and `npm install` done in the
repository (gltf-transform and meshoptimizer are devDependencies).

| file | what it does |
| --- | --- |
| `lib.py` | modelling helpers: bevelled boxes, prisms, lathes, tubes, ribbons; each lays out its own lightmap chart; the atlas packer |
| `town.py` | the town itself, part by part, in the page's coordinates |
| `build.py` | `model` builds the scene and lights, `bake day|night` and `ao` bake with Cycles, `export` writes the raw GLB, `preview` renders a check image |
| `pack.py` | detail tile, lightmaps and occlusion map to WebP, the author's cut-out |
| `compress.mjs` | quantises and meshopt-compresses the GLB |

Working files (`town.blend`, baked `.npy`, `town-raw.glb`) go to `TOWN_WORK`
(default `/mnt/project-files/near-future/blender/`) and are not committed.

The page side is `site/workshop/src/town.js`; rebuild it with `npm run build:stage`.
After changing the model, re-render the two posters in `site/workshop/shots/`.
