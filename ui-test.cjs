// Runs the actual bundled HTML scripts against a small DOM shim, using native Skia canvas.
// For a real browser use InkNotes.html directly; this test does not simulate browser permissions.
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const {createCanvas,Image}=require("@napi-rs/canvas");
const html=fs.readFileSync(path.join(__dirname,"InkNotes.html"),"utf8"), elements={}, downloads=[], urls=new Map();
function canvas(){const c=createCanvas(1,1);c.toBlob=(cb)=>cb(new Blob([c.toBuffer("image/png")],{type:"image/png"}));return c}
for(const m of html.matchAll(/<([\w]+)([^>]*\bid="([^"]+)"[^>]*)>/g)){
 const [,tag,attrs,id]=m;const e=tag==="canvas"?canvas():{};e.value=attrs.match(/\bvalue="([^"]+)"/)?.[1]||"";e.checked=/\bchecked\b/.test(attrs);e.listeners={};e.addEventListener=(name,f)=>e.listeners[name]=f;e.textContent="";elements[id]=e;
}
// Flat preview comparisons below are synchronous. Camera assets load asynchronously.
elements.photoPreview.checked=false;elements.photoangle.value="close";elements.revisionStyle.value="single";elements.paper.value="notebook";elements.scale.value="2";
const document={getElementById:id=>elements[id],createElement:tag=>tag==="canvas"?canvas():{click(){downloads.push({name:this.download,blob:urls.get(this.href)})}}};
const ctx=vm.createContext({document,Image,window:{},console,Intl,Math,TextEncoder,Blob,URL:{createObjectURL:b=>{const u="blob:"+urls.size;urls.set(u,b);return u},revokeObjectURL:u=>urls.delete(u)},setTimeout:(f,n)=>n>1000?0:setTimeout(f,n)});
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
(async()=>{
 const api=ctx.window.InkNotes, st=api.state;
 assert.equal(st.doc.pages.length,1);
 assert.equal(elements.pageinfo.textContent,"1 / 1 页");
 assert.equal(st.doc.source,api.SAMPLE);
 elements.input.selectionStart=3;elements.input.selectionEnd=7;elements.strike.onclick();
 assert.equal(st.doc.options.revisions.length,1);
 assert.equal(st.doc.pages.flatMap(p=>p.lines.flatMap(l=>l.items)).filter(g=>g.rev).map(g=>g.ch).join(""),api.SAMPLE.slice(3,7));
 const single=elements.preview.toBuffer("image/png");fs.writeFileSync(path.join(__dirname,"revision-preview.png"),single);
 elements.revisionStyle.value="double";elements.revisionStyle.listeners.change();elements.generate.onclick();
 assert.equal(st.doc.options.revisionStyle,"double");assert.equal(st.doc.source,api.SAMPLE);const double=elements.preview.toBuffer("image/png");assert(!single.equals(double));fs.writeFileSync(path.join(__dirname,"double-preview.png"),double);
 elements.clearrev.onclick();assert.equal(st.doc.options.revisions.length,0);
 fs.writeFileSync(path.join(__dirname,"final-preview.png"),elements.preview.toBuffer("image/png"));
 await elements.download.onclick();assert.equal(downloads.length,1);
 let b=Buffer.from(await downloads[0].blob.arrayBuffer());fs.writeFileSync(path.join(__dirname,"sample.png"),b);
 assert.equal(b.readUInt32BE(16),2172);assert.equal(b.readUInt32BE(20),2896);
 // Changed text must immediately regenerate on export, not send a stale page.
 const exact=api.SAMPLE+"\n\n"+api.SAMPLE+"\nNumbers 0123456789; “quotes”, café, naïve.\n";
 elements.input.value=exact;elements.input.listeners.input();elements.scale.value="1";elements.scale.listeners.change();await elements.all.onclick();
 assert.equal(st.doc.source,exact);
 assert.equal(st.doc.pages.map(p=>p.raw).join(""),exact);
 assert.equal(st.doc.rendered,exact.replace(/\s/gu,""));
 assert.equal(downloads.length,2);
 assert.equal(downloads[1].name,"inknotes.zip");
 fs.writeFileSync(path.join(__dirname,"export-test.zip"),Buffer.from(await downloads[1].blob.arrayBuffer()));
 const before=st.index;elements.next.onclick();assert.equal(st.index,before+1);elements.prev.onclick();assert.equal(st.index,before);
 // Replay produces identical pixels for same seed.
 const c=canvas(),d=canvas();api.renderPage(c,st.doc,0,1);api.renderPage(d,st.doc,0,1);assert(c.toBuffer("image/png").equals(d.toBuffer("image/png")));
 const diff=api.layout(exact,{...st.doc.options,seed:43});api.renderPage(d,diff,0,1);assert(!c.toBuffer("image/png").equals(d.toBuffer("image/png")));
 await elements.photomockup.onclick();assert.equal(downloads.length,3);assert(downloads[2].name.startsWith("inknotes-photo-mockup-"));let pic=Buffer.from(await downloads[2].blob.arrayBuffer());assert.equal(pic.readUInt32BE(16),1024);assert.equal(pic.readUInt32BE(20),1244);fs.writeFileSync(path.join(__dirname,"photo-export-test.png"),pic);
 await elements.curvedbook.onclick();assert.equal(downloads.length,4);assert(downloads[3].name.startsWith("inknotes-3d-design-"));const curve=Buffer.from(await downloads[3].blob.arrayBuffer());assert.equal(curve.readUInt32BE(16),1120);assert.equal(curve.readUInt32BE(20),1480);assert.equal(st.doc.source,exact);fs.writeFileSync(path.join(__dirname,"curve-export-test.png"),curve);
 console.log("3D book and photo mockup download passed; bundle UI logic, page navigation, source integrity, single PNG, ZIP export, seed reproducibility passed; PNG",b.length,"bytes; ZIP",downloads[1].blob.size,"bytes; pages",st.doc.pages.length);
})().catch(e=>{console.error(e);process.exitCode=1});
