# गोंदेश्वर मंदिर · A walk through Gondeshwar

Open the tour's `index.html` in a recent desktop browser with WebGL 2 and graphics acceleration. The scene, textures and narration are embedded in this file. Only the optional source links require internet access. The reconstruction is demanding on older graphics hardware.

## Take the walk

Start on the southern approach. Use the map to choose from 20 stops or walk freely. Going through the south porch brings you into the assembly hall. Turn west to face the bell and the sanctum. On the outside, follow the north wall to the water spout.

| Control | What it does |
| --- | --- |
| Drag, wheel | Look around, zoom |
| WASD, arrows, on-screen stick | Walk. Hold Shift for a faster pace |
| Q and E | Turn left and right |
| Tap the path | Walk towards a nearby point until blocked |
| V or walking icon | Show the visitor. The camera returns to eye level in tight spaces |
| C or ruler icon | Compare the visitor with the south elevation. C or Escape returns to the walk |
| M or map | See your position and jump to a stop |
| [ and ] | Previous and next stop |
| R and L | Read or play and pause Marathi narration |
| EN / म | Switch the written guide between English and Marathi |

The nearest stop changes while you walk. A change of stop ends the current recording. Each recording is an original, synthetic Marathi reading of the corresponding Marathi text. Use the read panel for the English adaptation and the historical reference.

## Human scale

The scene uses metres. The ruler switches to an orthographic projection, so a person standing closer to the viewer does not appear larger. It isolates the main building by hiding the foreground corner shrines and cutting across the common platform.

| Reference | Value | Basis |
| --- | --- | --- |
| Standing visitor | 1.70 m | Chosen comparison height, measured from the posed mesh including shoes and hair |
| First-person eye | 1.58 m | Approximate standing eye level |
| Main building length | 78 ft, about 23.8 m | Cousens, p. 36, used to check the overall model footprint |
| Central shafts | 9 ft 6 in, about 2.90 m | Cousens, p. 38 and plate LI |
| Ceiling apex above the hall | About 6.1 m | Cousens, p. 38 and section XLIX |
| Common platform above the approach | About 1.8 m | Estimate from the approach and visitors at the steps |
| Hall above the common platform | About 1.52 m | Estimate from the south elevation and stair flights |
| Stone tower above the common platform | About 15.1 m, or 8.9 visitor heights | Estimate using the scale bar on plate XLVIII. Excludes the pole, flag and the separate crown drawing |

On the scanned elevation, the rise from the platform line to the flat stone top spans about 550 pixels, with roughly 110 pixels per ten feet. The adjacent section supports a rise of about 15 metres. The decimal values describe model settings. They should not be used as present-day conservation measurements. Perspective, lens distortion, different ground levels and unknown visitor heights prevent a precise measurement from a single video frame.

## Evidence and interpretation

- [Henry Cousens, *Mediaeval Temples of the Dakhan* (1931)](https://archive.org/details/in.ernet.dli.2015.33309), printed pp. 36–39. The plan on plate XLVII locates the five shrines, east-facing main axis, Nandi pavilion and three hall entrances. XLVIII shows the south elevation. Use the right-hand section on XLIX for Gondeshwar. The adjacent ceiling drawing depicts a different temple. Plate LI informed the recessed shafts, capitals and carved bands.
- [*Gazetteer of the Bombay Presidency*, vol. XVI, Nasik (1883)](https://archive.org/details/wbsl.19223), p. 648. The early accounts differ on the corner shrines. The tour illustrates Cousens' suggested identifications and describes the uncertainty.
- Five supplied recordings were sampled visually. The long Marathi walkthrough shows the approach and gateway at 0m54s–2m34s, sanctum around 24m40s, elephants around 26m40s and spire around 27m40s. Other useful frames include [west elevation and hall](https://youtu.be/JA-y9weA-Gs?t=34), [south approach](https://youtu.be/Sh4tSyVb2eY?t=7), [visitor beside a column](https://youtu.be/hg2I5SlNR64?t=334), [people on both levels](https://youtu.be/XEgQikOsCgU?t=210) and [Nandi](https://youtu.be/XEgQikOsCgU?t=410). No frames or soundtrack are included.
- The eastern entrance uses the supplied photographs of the lake gate. The open circular roof, its concentric mouldings, pillared side bays and the exterior panels are modelled from those views. Walk east past Nandi and look up inside the gate.
- Photograph references include [the complex](https://www.flickr.com/photos/amarmainkar/54387769398/), [southern elevation](https://www.flickr.com/photos/8156370@N02/488069233/) and [stonework](https://www.flickr.com/photos/8156370@N02/488069237/).
- This is an artistic reconstruction. Positions, stairs, the gateway, crown, missing or restored portions, iconography, stone reliefs, ritual fittings, lighting and surroundings remain approximate. The close-ups use repeated sculptural motifs. There was no on-site survey or photogrammetric capture. The route does not establish physical access or current ritual practices.

## Build from the repository root

Install dependencies with `npm ci`, then run `npm run tour`. The separate game build is unchanged at the root. For a developer test with Python Playwright and Chromium installed, run the following commands in a POSIX shell.

```sh
INSPECT=1 npm run tour
python tools/tour_smoke.py
npm run tour
```

The test checks walkable connections, visitor height and visibility, map navigation, a reading panel, playback and a rendered frame. The final command removes inspection hooks.

The Blender source for the column is in `tools/blender/column.py`. To regenerate the column mesh with Blender 4.3, run `blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/blender/column.py`. Run `python tools/voices.py /path/to/models --tour` to regenerate narration after editing the Marathi guide. The script expects the male ONNX export, token list, Python dependencies and FFmpeg described in the repository's voice attribution. Rebuild the tour afterward.

## Credits

Three.js (MIT), Blender, MakeHuman base mesh and skeleton (CC0), Poly Haven [Rock Face 03](https://polyhaven.com/a/rock_face_03) and [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) (CC0). The sky and fine rock texture supply lighting and surface detail, and were recorded elsewhere. Marathi speech uses [SYSPIN, SPIRE Lab, IISc Bengaluru](https://huggingface.co/SYSPIN/vits_Marathi_Male) via the bolo ONNX export. See the included voice credits.
