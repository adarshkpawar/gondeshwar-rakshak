"""Bake the dialogue with local SYSPIN VITS Marathi and Kokoro 1.0 English models."""
import os,json,subprocess,re,sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
folder=Path(sys.argv[1]).resolve()
os.chdir(Path(__file__).parent)
opts=ort.SessionOptions()
opts.intra_op_num_threads=1
opts.inter_op_num_threads=1
cast=dict(a='am_michael',g='bf_emma',j='bm_george',t='am_onyx',l='af_heart',k='bm_lewis',u='bm_daniel',D='bf_isabella',m='af_sarah',y='af_bella',n='bm_fable',V='am_fenrir',b='bm_daniel',v='am_echo',p='am_eric',r='am_onyx',H='am_fenrir',f='bm_george')
pitch=dict(g=.88,j=.87,t=.76,u=.93,k=.96,a=1.025,p=1.08,y=1.19,b=.9,V=.91,H=.86,f=.83)
out=Path('voice')
out.mkdir(exist_ok=True)
lines=json.load(open('lines.json'))
for lang in (sys.argv[2:] or ['mr','en']):
 if lang in ('en','hi'):
  from kokoro_onnx import Kokoro
  model=Kokoro.from_session(ort.InferenceSession(str(folder/'kokoro.onnx'),opts,providers=['CPUExecutionProvider']),str(folder/'voices.bin'))
  hindi=json.load(open('hi.json'))
 else:
  models={sex:(ort.InferenceSession(str(folder/(sex+'model.onnx')),opts,providers=['CPUExecutionProvider']),dict(line.rsplit(' ',1) for line in (folder/(sex+'tokens.txt')).read_text().splitlines())) for sex in ('male','female')}
 for id,(role,m,e) in lines.items():
  if os.getenv("VOICE_ONLY") and not re.match(os.environ["VOICE_ONLY"],id):continue
  path=out/(lang+'-'+id+'.mp3')
  if role=='c' or path.exists():continue
  if lang=='mr':
   rate=22050
   session,tokens=models['female' if role in 'glDmy' else 'male']
   b=int(tokens['<BLNK>'])
   text=re.sub('[“”‘’]','',m).replace('…',',').replace(' —',',')
   parts=[]
   for sentence in re.split(r'(?<=[.?!]) +',text):
    seq=[b]
    for c in sentence:
     if c in tokens:seq.extend([int(tokens[c]),b])
    if len(seq)<4:continue
    wave=session.run(None,{'input':np.array([seq],dtype=np.int64),'input_lengths':np.array([len(seq)],dtype=np.int64),'scales':np.array([.45,1.025,.45],dtype=np.float32)})[0].flatten()
    if parts:parts.append(np.zeros(2900,dtype=np.float32))
    parts.append(wave)
   samples=np.concatenate(parts)
  elif lang=='hi':
   voice='hf_alpha' if role in 'gDm' else 'hf_beta' if role in 'yl' else 'hm_psi' if role in 'aVpvH' else 'hm_omega'
   samples,rate=model.create(hindi[id].replace('।','.'),voice=voice,speed=.98,lang='hi')
  else:
   text=e.replace('Aajoba','Ahjoba').replace('Aaji','Ahjee').replace('Sinnar','Sin nar').replace('Adarsh','Aadarsh').replace('Chiku','Cheekoo').replace('Tamasur','Tama soor').replace('kalash','kalush')
   samples,rate=model.create(text,voice=cast[role],speed=.97,lang='en-gb' if cast[role][0]=='b' else 'en-us')
  p=pitch.get(role,1.)**(1 if lang=='mr' else .5)
  effects=f'highpass=f=75,asetrate={round(rate*p)},aresample=24000,atempo={1/p}'
  if role in 'tbVHDjf':effects+=',aecho=0.85:0.9:78|136:0.22|0.09'
  effects+=',loudnorm=I=-16:TP=-2:LRA=8'
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-i','-','-af',effects,'-ar','24000','-b:a','56k',str(path)],input=samples.astype(np.float32).tobytes(),check=True)
  print(path,round(len(samples)/rate,1),flush=True)
