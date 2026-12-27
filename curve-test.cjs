const fs=require('fs'),vm=require('vm'),{createCanvas}=require('@napi-rs/canvas'),assert=require('assert/strict'),path=require('path');
const ctx=vm.createContext({document:{createElement:()=>createCanvas(1,1)},window:{},Intl,Math});
vm.runInContext(fs.readFileSync(path.join(__dirname,'glyphs.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'engine.js'),'utf8'),ctx);
const {layout,renderCurvedBook,SAMPLE}=ctx.window.InkNotes,doc=layout(SAMPLE),c=createCanvas(1,1);
assert.equal(doc.pages.map(p=>p.raw).join(''),SAMPLE);
for(const depth of [.7,1,1.35]){renderCurvedBook(c,doc,0,1,depth);fs.writeFileSync(path.join(__dirname,'curve-'+depth+'.png'),c.toBuffer('image/png'))}
console.log('3D modes rendered with exact source');
