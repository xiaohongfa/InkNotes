from pathlib import Path
import base64
p=Path(__file__).parent
t=(p/'index.template.html').read_text(encoding='utf-8')
for tag,name in [('GLYPHS','glyphs.js'),('ENGINE','engine.js')]:
    t=t.replace('/*__'+tag+'__*/',(p/name).read_text(encoding='utf-8'))
t=t.replace('/*__PAPER_PLATE__*/','data:image/jpeg;base64,'+base64.b64encode((p/'paper-plate.jpg').read_bytes()).decode('ascii'))
t=t.replace('/*__PAPER_ANGLE__*/','data:image/jpeg;base64,'+base64.b64encode((p/'paper-angle.jpg').read_bytes()).decode('ascii'))
t=t.replace('/*__PAPER_REAL__*/','data:image/jpeg;base64,'+base64.b64encode((p/'paper-real.jpg').read_bytes()).decode('ascii'))
(p/'InkNotes.html').write_bytes(t.encode('utf-8'))
