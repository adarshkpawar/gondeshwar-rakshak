"""Run from the project root with a folder containing the SYSPIN ONNX exports."""
import json
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
import onnxruntime as ort

folder = Path(sys.argv[1])
tour = '--tour' in sys.argv
out = Path('tour/voice' if tour else 'assets/voice')
out.mkdir(exist_ok=True)
script = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {stops} from './tour/stops.js'; console.log(JSON.stringify(stops.map(s=>({speaker:'i',text:s.body,id:s.id}))))" if tour else
    "import {script} from './src/dialogue.js'; console.log(JSON.stringify(script()))"
]))
# Model, speaking length, pitch ratio. The shadow and Deepak share a voice.
cast = {
    'n': ('male', 1.04, 0.93), 'i': ('male', 1.02, 0.93),
    'a': ('female', 1.06, 0.89), 'h': ('male', 0.97, 1.065),
    'meera': ('female', 0.97, 1.03), 'c': ('female', 0.93, 1.35),
    'd': ('male', 1.07, 1), 't': ('male', 1.05, 0.78),
}
manifest = {}
opts = ort.SessionOptions()
opts.intra_op_num_threads = 2
for gender in ('male', 'female'):
    if tour and gender == 'female':
        continue
    session = ort.InferenceSession(str(folder / (gender+'model.onnx')), opts,
                                   providers=['CPUExecutionProvider'])
    tokens = dict(line.rsplit(' ', 1) for line in (folder / (gender+'tokens.txt')).read_text().splitlines())
    blank = int(tokens['<BLNK>'])
    for line in script:
        role, text = line['speaker'], line['text']
        model, length, pitch = cast[role]
        if model != gender:
            continue
        parts = []
        cleaned = re.sub('[“”‘’]', '', text).replace('…', ',').replace(' —', ',')
        for sentence in re.split(r'(?<=[.?!]) +', cleaned):
            seq = [blank]
            for c in sentence:
                seq.extend([int(tokens[c]), blank])
            wave = session.run(None, {
                'input': np.array([seq], dtype=np.int64),
                'input_lengths': np.array([len(seq)], dtype=np.int64),
                'scales': np.array([0.48, length, 0.48], dtype=np.float32)
            })[0].flatten()
            if parts:
                parts.append(np.zeros(3000, dtype=np.float32))
            parts.append(wave)
        audio = np.concatenate(parts)
        effects = f'highpass=f=75,asetrate={round(22050*pitch)},aresample=24000,atempo={1/pitch}'
        if role == 't':
            effects += ',aecho=0.85:0.9:82|142:0.28|0.13'
        effects += ',loudnorm=I=-17:TP=-2:LRA=8'
        path = out / (line['id']+'.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '22050',
                        '-i', '-', '-af', effects, '-ar', '24000', '-b:a', '48k', str(path)],
                       input=audio.tobytes(), check=True)
        print(path, round(len(audio)/22050, 1), text, flush=True)
        manifest[line['id']] = [role, text]
(out/'script.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n')
