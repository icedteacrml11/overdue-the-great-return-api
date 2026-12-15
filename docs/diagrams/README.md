Put the six diagrams of YOUR build here, as PNG, JPG or SVG, with exactly these names:

use-case.png  class.png  sequence.png  activity.png  erd.png  architecture.png

Draw them as built: what your migrations and code really do, updated from your group's Week 3 to 7 design.

## How these diagrams are made

`architecture.png`, `class.png`, `activity.png` and `sequence.png` are rendered from the HTML sources in `src/` (redrawn for v1.0.1: `RUNNING`-only status, the new scoring rule, and the race that ends on the 10th book). Edit the source, then render it again with headless Microsoft Edge, from the repository root:

```
powershell -ExecutionPolicy Bypass -File docs/diagrams/src/render.ps1 architecture class activity sequence
```

`erd.png` and `use-case.png` still match the build and were kept from v1.0.0.
