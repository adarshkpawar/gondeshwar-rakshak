# गोंदेश्वर रक्षक · The Curse of Sinnar

[Play on GitHub Pages](https://adarshkpawar.github.io/gondeshwar-rakshak/) · [Visit the temple tour](https://adarshkpawar.github.io/gondeshwar-rakshak/tour/) · [Architecture and references](tour/README.md)

Tamasur has taken Gondeshwar’s kalash. Walk the roads of Sinnar with Adarsh, uncover the story of the fallen guardian, and restore four shrine crowns before bringing the intact kalash home.

This is a playable historical fantasy. The shrine at Vishnu Hill, story, village roads and underground passages are fictional. The game uses an enlarged 5.3 × 5 m gabhara for player movement. The heritage tour keeps its own dimensions and recorded stops.

## Start playing

A recent desktop browser with WebGL 2 and hardware acceleration is recommended. Choose Marathi, Hindi or English from the title screen. Start a **New journey**, or use **Select mission** to try a particular chapter. Starting a selected mission replaces your campaign checkpoint. **Continue** restores the last stage. **Saves** keeps a checkpoint per chapter in IndexedDB when available. Clearing site data removes those saves. The game stores progress locally in the current browser. This campaign has a separate save from the previous version.

**Performance** Start with Automatic in Settings. For a fixed lighter workload, select Low. If walking between areas feels uneven, enable Show FPS in Settings. The readout shows frames per second, the longest frame interval over the latest sample and the internal render resolution. A high maximum can reveal a hitch even when the average looks fine. The readout stays on your device.

**Horse calls** work on village roads from the early chapters and in the akhada before training. The horse needs a clear approach. Leave temple grounds and deep water first. During the shrine mission you can ride to the marker, then dismount and approach the small Maruti shrine on foot to bow.

**Fullscreen** starts on the first tap or click in supported browsers. Use the expand icon on the title screen or the Fullscreen button in the pause menu to switch back after exiting. For a direct fullscreen launch, install the game from your browser and open the home-screen icon. Some phones use a standalone window with a status bar. The installed game still needs an internet connection.

**On a phone** turn sideways for more room. Drag the left stick to move and swipe on the scene with a second finger to look around. Tap **E** to interact, mount or dismount. Hold **Guard** to block. **Run** and **Duck** toggle on and off. On a guided horse trail, push up to gallop or resume, down to stop and sideways to steer.

| Action | Controls |
| --- | --- |
| Move and look | WASD and mouse. Click the scene for mouse look. Hold Shift to run. |
| Interact, climb or talk | E. Use Space to jump, C to crouch. |
| Call, mount or dismount | Press H or tap Horse to call. Once the horse arrives, use E or the same control to mount and dismount. At a guided ride, approach the marked horse first. |
| Guided horse trail | A and D steer, S stops, W resumes or gallops. Adarsh dismounts at the end. |
| Battle | J or left click for a light strike, K or right click for heavy, Q to guard, tap Shift to evade, R to lock on, E to finish staggered enemies. |
| Unlocked weapons | Z cycles weapons. 1 gada, 2 blade, 3 spear. Hold and release X for the bow. T activates the protective ward. |
| Chiku | F commands, G shoulder, V control after the ledger. On a marked route press W to climb, E at the gap and item, S to return. |
| Climb a low ledge | Face the edge and use Jump or Space. Only reachable surfaces with room to land work. |
| Namaste | Stand still and press U or tap the folded hands. Move to release. |
| Training | Z cycles a practice mace and blade in the village. After Vishnu Hill, chain Strike into Heavy for a sweep. After the akhada, chain Dodge into Strike for a lunging counter. |
| Navigation | M map, B journal. A map marker points out a route. Travel there in person. |
| Settings and scenes | Escape or P pauses. N mutes. Space advances a line. Skip advances the scene. |

**M02 · Vishnu Hill** begins in the village. Help the gatekeeper, move the cart with E, then mount at the gate. On the climb use W on the holds, D on the ledge and Space to pull up. Release the rope with Space on the far swing. Follow the stream stones, crouch through the arch and finish the three trials.

**M11 · Vishnu crown** starts at the previous shrine. Follow the markers to the east gate and ghat, swim through the arch, drain the ruins and return to the Vishnu shrine.

**Explore Sinnar** has optional encounters near the east gate, Aaji’s courtyard and the stables. Look for small brass rings.

## Portable PC package

Extract the full zip and open index.html in a recent WebGL 2 browser. Keep the game folder beside the launcher. This build includes the voices and score. It runs locally without a server. Browser storage support on file URLs varies. The installed GitHub Pages edition needs internet access.

## Build and test

Use Node.js, npm and Python 3. Deploy index.html together with game/art.js, game/runtime.js, the manifest, icons and campaign audio. The web build loads music and speech on demand. Deploy the repository from the root of main with GitHub Pages. The self-contained build embeds all media.

```sh
npm ci
npm run build
npm run package:pc
python3 -m http.server 8000
```

```sh
OFFLINE=1 python3 campaign/build.py "$PWD/Gondeshwar.html"
python3 -m pip install playwright
python3 -m playwright install chromium
npm test
npm run test:mobile
```

The renderer shares repeated carvings across the hall and bakes smaller index buffers with meshoptimizer at build time. High keeps the original sculptures up close. Automatic limits the initial pixel count, reduces resolution during sustained slow play and requires several fast samples to raise it again. Six local light slots plus a moving fill keep the shader light count stable as different buildings come into view.

### Measuring rendering work

With the same Chromium and Python Playwright installation, use a separate inspection build.

```sh
INSPECT=1 python3 campaign/build.py "$PWD/probe.html"
python3 tools/render_probe.py probe.html draws.json
python3 tools/render_probe.py probe.html --gpu
```

The first probe intercepts draws in seven seeded Low views and counts approximate submitted triangles including instanced grass. A full shadow refresh is forced for each view. The second runs actual WebGL draws with software rendering and a synchronous pixel readback at three positions. Its wall times include software rasterization and synchronization. Use the in-game meter to measure actual device frame pacing.

| Work across seven views | Before (0239b06) | Optimized |
| --- | ---: | ---: |
| Main scene draws | 4,502 | 3,900 |
| Main scene triangles | 11.57 million | 7.60 million |
| Shadow triangles | 7.69 million | 4.90 million |
| Active point lights per sample | 10–14 | 7 |

The mobile test uses Chromium touch emulation in portrait and landscape. It checks the joystick, simultaneous camera and action input, riding, combat, cancellation and pause.

The campaign test generates a temporary instrumented page. It drives the Vishnu Hill route using movement and action inputs, skips dialogue, and uses test-only positioning and combat shortcuts to check other story transitions. It does not measure production frame rates. The public build has no inspection object.

## Source and credits

- The supplied game prototype is formatted in `campaign/prototype.js`. The build applies the Python integration hooks and JavaScript modules in `campaign/build.py`. The original `src/` game remains available with `npm run classic`, which writes `classic.html`. The heritage tour builds separately with `npm run tour`.
- `campaign/lines.json` contains Marathi and English dialogue. Hindi is keyed by line ID in campaign/hi.json. The campaign uses 324 creator-supplied [Sarvam Bulbul v3 recordings](assets/voice/ATTRIBUTION.md) for Marathi and English and [Kokoro 1.0](https://huggingface.co/hexgrad/Kokoro-82M) for Hindi. These are synthetic performances. Some gameplay hints in the Hindi edition are in English. Chiku chirps instead of speaking. No service key or model download is needed to play.
- The six background tracks came from the game creator. They are Beyond the Lotus Gate, Where the Demon Waits, Beneath the Tangled Boughs, The Citadel’s Dawn, The Weight of Morning and Where the Bells Fell Silent. The game crossfades between normalized copies.
- Some travel sequences follow guided paths. Enemies share base rigs and the late campaign uses shorter encounters than the full design outline. Visual quality and performance depend on the GPU. Use Auto or Low if necessary.

## संदर्भ
मंदिराचे स्थळचित्रण (व्हिडिओ, @kiran_harak) आणि सार्वजनिक माहिती: १२५×९५ फूट जगती, पंचायतन रचना (शिव + गणेश, विष्णू, सूर्य, पार्वती), भूमिज शिखर, समोर नंदी मंडप. 3D मॉडेल ही **कलात्मक पुनर्रचना** आहे, मोजमापावर आधारित survey नाही. उपमंदिरांची नेमकी देवता-स्थाने खेळासाठी ठरवलेली आहेत. Google Maps वरील स्थळ-छायाचित्रे फक्त पाहण्यासाठी संदर्भ म्हणून वापरली. संदर्भ व्हिडिओ किंवा छायाचित्रे या repository मध्ये नाहीत. गाभाऱ्याची रचना व मूर्ती पारंपरिक मूर्तिशास्त्रावर आधारित आहेत; खऱ्या गाभाऱ्याशी पडताळलेल्या नाहीत.

### या आवृत्तीसाठी पाहिलेले संदर्भ

- [Henry Cousens, Mediaeval Temples of the Dakhan, पाने ३६–३९](https://archive.org/details/in.ernet.dli.2015.33309) यामधील वर्णनानुसार खडकाचा पोत, गजथर, चौकटीतील फुलांचे नक्षीकाम आणि उत्तरेकडचे मकरमुखी पन्हाळे बदलले.
- [Gazetteer of the Bombay Presidency, Nasik, Sinnar, पान ६४८](https://archive.org/details/wbsl.19223) आणि Cousens यांच्या वर्णनांत उपमंदिरांच्या देवतांविषयी फरक आहेत. खेळातील मूळ मांडणी कायम ठेवली आहे.
- [मंदिरसमूह](https://www.flickr.com/photos/amarmainkar/54387769398/), [दक्षिण बाजू](https://www.flickr.com/photos/8156370@N02/488069233/), [कोरीव काम](https://www.flickr.com/photos/8156370@N02/488069237/) आणि [संध्याकाळचा प्रकाश](https://www.flickr.com/photos/8497556@N05/2312728068/) या छायाचित्रांचा अभ्यास केला. बेलाची झाडे, दिवे आणि रंगांच्या वाट्या खेळासाठी ठेवलेल्या आहेत.

3D engine: [three.js](https://threejs.org) (MIT).

## पात्रांचे 3D model

मानवी mesh, सांगाडा आणि weights [MakeHuman](http://www.makehumancommunity.org) च्या CC0 assets वरून `tools/make_human.py` ने तयार केले आहेत (`assets/human/`).
