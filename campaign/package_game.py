"""Split static assets from the runtime, retaining a file:// compatible PC launch."""
import re,json,hashlib,zipfile
from pathlib import Path

def emit(out,html,src,pc=False):
    directory=out.parent/'game'
    directory.mkdir(exist_ok=True)
    def bundle(name,text):
        data=text.encode()
        (directory/name).write_bytes(data)
        return f'<script defer src="./game/{name}?v={hashlib.sha256(data).hexdigest()[:12]}"></script>\n'
    if pc:
        html+='<script defer src="./game/audio.js"></script>\n'
        html+=bundle('sarvam.js','// Optional local dialogue pack. No API key belongs in this file.\n')
    # Model and texture bytes change much less often than game logic. Store
    # them once and let the browser re-use the cached file on script updates.
    assets={}
    def replace(m):
        raw=m.group()
        return f'gondeshwarAssets[{assets.setdefault(raw,len(assets))}]'
    src=re.sub(r'"(?:data:image/[\w.+-]+;base64,)?[A-Za-z0-9+/=]{2048,}"',replace,src)
    assert assets
    html+=bundle('art.js','window.gondeshwarAssets=['+','.join(assets)+'];')
    html+=bundle('runtime.js','(function(gondeshwarAssets){'+src+'\n})(window.gondeshwarAssets);\ndelete window.gondeshwarAssets;\n')
    out.write_text(html+'</body></html>\n',encoding='utf8')

def archive(folder,destination):
    root=Path(__file__).resolve().parent.parent
    with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for f in ['index.html','game/art.js','game/runtime.js','game/audio.js','game/sarvam.js']:
            z.write(folder/f,f)
        for f in ['tools/sarvam.py','campaign/lines.json','campaign/hi.json','assets/voice/ATTRIBUTION.md','assets/human/LICENSE.txt','tour/THREE-LICENSE.txt']:
            z.write(root/f,f)
        z.write(root/'README.md','Start here.txt')
        z.writestr('Optional Sarvam preview.cmd', '''@echo off\r
cd /d "%~dp0"\r
echo Optional. Requires Python 3 and uses Sarvam account credits for three recordings.\r
choice /M "Generate preview"\r
if errorlevel 2 exit /b\r
py -3 tools\\sarvam.py --preview --generate\r
pause\r
''')
    with zipfile.ZipFile(destination) as z: assert z.testzip() is None
