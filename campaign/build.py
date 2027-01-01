"""Rebuild from the unpacked, formatted user prototype and campaign modules."""
import sys,os,runpy,json,subprocess,base64
from pathlib import Path
here=Path(__file__).resolve().parent
os.chdir(here)
out=Path(sys.argv[1] if len(sys.argv)>1 else '../index.html').resolve()
if os.getenv('PC'):os.environ['PC_DIR']=str(out.parent)
src=Path('prototype.js').read_text()
html=Path('layout.html').read_text()
links = '<link rel="icon" href="data:,">' if os.getenv('OFFLINE') else (
    '<link rel="manifest" href="./game.webmanifest">\n'
    '<link rel="apple-touch-icon" href="./assets/crest-192.png">\n'
    '<link rel="icon" href="./assets/crest-192.png">')
html=html.replace('<!-- app-links -->',links)
for mod in os.getenv('MODULES','travel temple chiku pilgrimage saddle main menus touch rig terrain action language performance checkpoints props').split():
    if Path(mod+'.py').exists():
        parts=runpy.run_path(mod+'.py')
        src=parts['patch'](src)
        if 'layout' in parts:html=parts['layout'](html)
    if Path(mod+'.js').exists():
        code=Path(mod+'.js').read_text()
        src=src.replace('\n  Gm();\n','\n'+code+'\n  Gm();\n')
if os.getenv('INSPECT'):
    src=src.replace('\n  Gm();\n','\n  window.engine={cn,frameMeter,er,la,H4,Sf,campaign,arsenal,passageWorld,travel,journeyAudio,templeDoor,templeSlab,Rt,Hc,Ke,P,hero:$,yn,ft,vm,at,Qe,vx,Cx,Be,km,ze,On,Oe,yw,Jm,va,DA,Xt,qt,get stage(){return Po},get goal(){return Km()},get yaw(){return zt},get time(){return Kt}};\n  Gm();\n')
src=subprocess.check_output(['../node_modules/.bin/esbuild','--minify','--charset=utf8'],input=src.encode()).decode()
html+='<script>'+Path('fullscreen.js').read_text()+'</script>\n'
if os.getenv('INSPECT') or (os.getenv('OFFLINE') and not os.getenv('PC')):
    out.write_text(html+'<script>'+src.replace('</script','<\\/script')+'</script>\n</body></html>\n')
else:
    from package_game import emit
    emit(out,html,src,pc=bool(os.getenv('PC')))
print(out,out.stat().st_size)
