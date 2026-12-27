const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const p=__dirname;
const context=vm.createContext({document:{createElement:()=>createCanvas(1,1)},window:{},Intl,Math,console});
vm.runInContext(fs.readFileSync(path.join(p,'glyphs.js'),'utf8')+'\n'+fs.readFileSync(path.join(p,'engine.js'),'utf8'),context);
const {layout,renderPage,SAMPLE,GLYPHS}=context.window.InkNotes;
const doc=layout(SAMPLE,{scale:1});
console.log(doc.pages.map(p=>p.lines.map(l=>l.raw)));
for(let i=0;i<doc.pages.length;i++){const canvas=createCanvas(1,1);renderPage(canvas,doc,i,1);fs.writeFileSync(path.join(p,'round1-'+i+'.png'),canvas.toBuffer('image/png'));}
const ascii=Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).join('');
const long='First paragraph.\r\n\r\n'+(SAMPLE+'\n').repeat(22)+'\tEnd: '+ascii+'\nLongword: '+'a'.repeat(300)+'\n“Quote” — café';
for(const t of [SAMPLE,ascii,long,'','\r\n','  \t\n'+ascii,'Hello\rWorld']){
  const d=layout(t); if(d.pages.map(p=>p.raw).join('')!==t)throw Error('source mismatch');
  console.log('TEST',t.length,'chars',d.pages.length,'pages','fallback',d.fallback);
}
let all=layout(ascii,{scale:1});let c=createCanvas(1,1);renderPage(c,all,0,1);fs.writeFileSync(path.join(p,'glyph-test.png'),c.toBuffer('image/png'));
