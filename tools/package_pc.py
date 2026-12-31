"""Create a portable PC game with no runtime server or installer."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys,os
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'campaign'))
from package_game import archive
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'Gondeshwar-PC.zip'
with TemporaryDirectory() as tmp:
    folder=Path(tmp)
    subprocess.run([sys.executable,str(root/'campaign/build.py'),str(folder/'index.html')],
                   env={**os.environ,'PC':'1','OFFLINE':'1','INSPECT':''},check=True)
    archive(folder,out)
print(out,out.stat().st_size)
