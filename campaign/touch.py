"""Integrate phone controls with the prototype's keyboard and camera input."""
from pathlib import Path

def patch(src):
    def swap(before, after):
        nonlocal src
        assert src.count(before) == 1, before
        src = src.replace(before, after)
    swap('pw = matchMedia("(pointer: coarse)").matches;',
         'pw = matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0;')
    # Keep the camera drag independent of the thumb stick and action buttons.
    swap('    Pn = { id: t.pointerId, x: t.clientX, y: t.clientY };\n  });',
         '''    if(t.pointerType!=="mouse"){
      if(Pn)return;
      jc.setPointerCapture(t.pointerId);
    }
    Pn = { id:t.pointerId, x:t.clientX, y:t.clientY };
  });''')
    start = src.index('  addEventListener("pointercancel", () => Pn = null);')
    end = src.index('  DA("skip").onclick',start)
    src = src[:start]+'''  for(const event of ["pointercancel","lostpointercapture"])
    jc.addEventListener(event,e=>{if(Pn?.id===e.pointerId)Pn=null});
'''+src[end:]
    swap('function hr() {','function hr() { resetTouch();')
    swap('function Pw() {','function Pw() { updateTouchLabels();')
    return src

def layout(html):
    return html.replace('</style>',Path('touch.css').read_text()+'</style>')
