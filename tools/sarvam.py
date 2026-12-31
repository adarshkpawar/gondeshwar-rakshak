"""Make an optional local story pack. Only the official speech endpoint sees the key."""
import argparse,base64,http.client,json,os,re,sys,time,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUTPUT=ROOT/'game'/'sarvam.js'
CACHE=ROOT/'.voice-cache'
# Persona names from https://docs.sarvam.ai/api-reference/text-to-speech/convert
CAST={
 'mr':('mukul_mr_stories','nilesh_mr_conversation','rupali_mr_stories','soham_mr_narration','ishita_mr_conversational','mrunal_mr_narration','neha_mr_narration'),
 'hi':('shubh_hi_stories_mixed','aditya_hi_conversational','roopa_hi_narration','mukul_hi_suspense','kavya_hi_conversational','girish_hi_devotional','ishita_hi_devotional'),
 'en':('shubh_en_narration','dev_en_conversational','aditi_en_stories','rustom_en_suspense','simran_en_conversation','girish_en_devotional','chandrika_en_stories')
}
def payload(lang,who,text):
    role={'n':0,'a':1,'g':2,'t':3,'f':3,'r':3,'m':4,'y':4,'l':6,'D':6,'H':5,'V':5,'b':5,'j':5}.get(who,0)
    return dict(model='bulbul:v4-flash',speaker=CAST[lang][role],text=text,language_code=lang+'-IN',
                speech_sample_rate=24000,output_audio_codec='mp3',pace=.93 if who in 'jbtVHD' else 1.0)
def credential(path):
    key=os.getenv('SARVAM_API_KEY') or os.getenv('SARVAM_SUBSCRIPTION_KEY')
    if key:return key.strip()
    if not path:
        from tkinter import Tk,filedialog
        picker=Tk()
        picker.withdraw()
        path=filedialog.askopenfilename(title='Choose the Sarvam .env, JSON or key text file')
        picker.destroy()
    if not path:sys.exit('No file selected.')
    raw=Path(path).read_text(encoding='utf-8-sig').strip()
    match=re.search(r'''(?im)^\s*(?:export\s+)?["']?(?:sarvam(?:_ai)?_(?:api|subscription)_key|api[_-]key|api-subscription-key)["']?\s*[:=]\s*['"]?([\w.\-]+)''',raw.strip('{}'))
    if match:return match[1]
    if re.fullmatch(r'[\w.\-]{12,}',raw):return raw
    sys.exit('Expected a Sarvam key file or SARVAM_API_KEY entry. No request sent.')
def synth(key,request):
    conn=http.client.HTTPSConnection('api.sarvam.ai',timeout=90)
    try:
        conn.request('POST','/text-to-speech',body=json.dumps(request).encode(),
            headers={'Content-Type':'application/json','api-subscription-key':key})
        response=conn.getresponse()
        if response.status!=200:sys.exit(f'Sarvam returned HTTP {response.status}. Completed lines are cached. No automatic retries.')
        sound=base64.b64decode(json.load(response)['audios'][0],validate=True)
        if len(sound)<800 or not (sound.startswith(b'ID3') or sound[0]==255):sys.exit('Invalid audio response')
        return sound
    finally:conn.close()
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--key-file',type=Path,help='Path only. Never pass the key on the command line.')
    parser.add_argument('--languages',nargs='+',choices=list(CAST),default=list(CAST))
    parser.add_argument('--preview',action='store_true',help='Just the opening narrator in each language')
    parser.add_argument('--generate',action='store_true',help='Send dialogue to Sarvam and use account credits')
    args=parser.parse_args()
    rows=json.loads((ROOT/'campaign/lines.json').read_text(encoding='utf8'))
    hi=json.loads((ROOT/'campaign/hi.json').read_text(encoding='utf8'))
    tasks={}
    for lang in args.languages:
        for k,(role,mr,en) in rows.items():
            if role=='c' or (args.preview and k!='open'):continue
            tasks[lang+'-'+k]=payload(lang,role,{'mr':mr,'hi':hi[k],'en':en}[lang])
    todo={name:req for name,req in tasks.items() if not (CACHE/(name+'.mp3')).is_file()}
    print(len(todo),'new recordings,',sum(len(t['text']) for t in todo.values()),'characters')
    if not args.generate:
        print('Estimate only. Use --generate to spend Sarvam credits.')
        return
    key=credential(args.key_file) if todo else None
    CACHE.mkdir(exist_ok=True)
    for name,request in todo.items():
        sound=synth(key,request)
        temp=CACHE/(name+'.part')
        temp.write_bytes(sound)
        temp.replace(CACHE/(name+'.mp3'))
        print('Saved',name,flush=True)
        time.sleep(.25)
    OUTPUT.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(ROOT/'Story recordings.zip','w',zipfile.ZIP_STORED) as archive:
        pack={}
        for f in sorted(CACHE.glob('*.mp3')):
            if not any(f.stem==lang+'-'+k for lang in CAST for k in rows):continue
            archive.write(f,f.name)
            pack['voice/'+f.name]='data:audio/mpeg;base64,'+base64.b64encode(f.read_bytes()).decode()
    temp=OUTPUT.with_suffix('.tmp')
    temp.write_text('window.storyRecordings='+json.dumps(pack)+';\n',encoding='utf8')
    temp.replace(OUTPUT)
    print('Recordings installed. Reopen index.html. Share only Story recordings.zip.')
if __name__=='__main__':main()
