# Marathi dialogue

These MP3 files contain original dialogue synthesized locally using the
[SYSPIN Marathi male](https://huggingface.co/SYSPIN/vits_Marathi_Male)
and [Marathi female](https://huggingface.co/SYSPIN/vits_Marathi_Female)
VITS models by the SYSPIN project, SPIRE Lab, Indian Institute of Science
(IISc), Bengaluru. The model weights are published under MIT and the
SYSPIN text-to-speech corpus is licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
No model weights or corpus files are distributed with this game.

The [bolo project](https://github.com/cb-Sigma/bolo) converted the
[male](https://huggingface.co/codebucketsolutions/bolo-syspin-marathi-male)
and [female](https://huggingface.co/codebucketsolutions/bolo-syspin-marathi-female)
models to ONNX. The original model revisions were
`b5cd73b8b9c180d3bdda6dac15301acad8d0c007` and
`a4c1f0b5dcdc0d9c614d183388f048f478b6ea82` respectively.
The game varies pitch and pacing per role, adds an echo for Tamasur
and normalizes the clips. Chiku's parenthetical translations are captions.

## Regenerating after dialogue changes

The regular build needs only the checked-in audio. For synthesis install
FFmpeg, NumPy and ONNX Runtime for Python. Save each ONNX export's
`model.onnx` and `tokens.txt` outside the repository, prefixing both files
with `male` or `female` (for example `malemodel.onnx` and `maletokens.txt`).
From the repository root run the following commands.

```sh
python3 tools/voices.py /path/to/exports
npm run build
```

The build checks every speaker and line against `script.json` so an edited
line can fall back to subtitles until its recording has been refreshed.

## Campaign audio

The game creator supplied 162 Marathi and 162 English Sarvam Bulbul v3
recordings in Gondeshwar-Rakshak-Sarvam-MR-EN.zip. Their line timings are in
campaign/sarvam-durations.json. The Hindi campaign uses Kokoro 1.0.
The dialogue scripts are in campaign/lines.json and campaign/hi.json.
