const SAMPLE = `On Tuesday I took my sketchbook to the campus garden. The art club had asked us to draw the same place three times in one day. I chose a bench under a pear tree and sat across the path from it.
At nine the bench was empty. Light came through the branches in small patches, and I spent most of the first hour trying to get the shapes of the shadows right.
At noon two students shared a bag of oranges on the bench. One of them peeled an orange in a single long strip. I drew the curl of the peel before I drew either face.
I came back just before sunset. The gardeners had moved the bench to the other side of the path. There were four small squares in the grass where its feet had been.
I drew those squares. They were enough to tell me where the bench belonged.`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let z=t;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return((z^z>>>14)>>>0)/4294967296}}
const norm=r=>(r()+r()+r()+r()-2)*1.73;
const DEFAULT={width:1086,height:1448,size:23.5,line:68,margin:49,indent:45,slant:.14,variation:.75,pen:2.9,seed:42,paper:"notebook",scale:2,revisions:[],revisionStyle:"single"};
function paperSettings(options){return {...DEFAULT,...options}}
function normalizeRevisions(rs,source){
 const out=[];for(const r of Array.isArray(rs)?rs:[]){
  const a=clamp(Math.floor(Number(r.start)||0),0,source.length),b=clamp(Math.floor(Number(r.end)||0),0,source.length);
  if(a<b)out.push({start:a,end:b});
 }
 out.sort((a,b)=>a.start-b.start||a.end-b.end);
 return out.reduce((acc,r)=>{const last=acc.at(-1);if(last&&r.start<=last.end)last.end=Math.max(last.end,r.end);else acc.push(r);return acc},[]);
}
function graphemes(text){return typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter("en",{granularity:"grapheme"}).segment(text),s=>s.segment):Array.from(text)}
const measureCtx=document.createElement("canvas").getContext("2d");
const ACCENTS={"\u0301":".26 -1.21 .54 -1.48","\u0300":".28 -1.48 .53 -1.22","\u0302":".14 -1.20 .38 -1.47 .61 -1.20","\u0308":".21 -1.34 .22 -1.35|.51 -1.34 .52 -1.35","\u0303":".10 -1.28 .24 -1.46 .45 -1.25 .64 -1.37","\u0304":".13 -1.34 .65 -1.35","\u030a":".39 -1.29 .24 -1.38 .3 -1.54 .45 -1.53 .52 -1.39 .39 -1.29","\u0327":".4 -.04 .32 .15 .49 .25 .36 .44 .17 .4"};
function accentGlyph(ch){
 const a=Array.from(ch.normalize("NFD"));if(a.length<2||!shape(a[0])||!a.slice(1).every(c=>ACCENTS[c]))return null;
 const base=shape(a[0]), upper=/[A-Z]/.test(a[0]);let str=(a[0]==="i"||a[0]==="j")?base[1].split("|")[0]:base[1];
 for(const ac of a.slice(1)){let ap=ACCENTS[ac];if(upper&&ac!=="\u0327"){ap=ap.split("|").map(p=>{const v=p.split(" ").map(Number);return v.map((x,i)=>i%2?x-.43:x).join(" ")}).join("|")}str+="|"+ap;}
 return [base[0],str]
}
function glyphInfo(ch){
 if(ch===" "||ch==="\u00a0")return [null,.65,false];
 if(ch==="\t")return [null,2.60,false];
 if(/^\s+$/u.test(ch))return [null,.65,false];
 if(shape(ch))return [shape(ch),shape(ch)[0],false];
 const accented=accentGlyph(ch);if(accented)return [accented,accented[0],false];
 measureCtx.font='italic 1px Georgia, serif';
 const width=Math.max(.42,measureCtx.measureText(ch).width*1.7);
 return [null,width,true];
}
function layout(source,opt={}){
 const o=paperSettings(opt), r=rng(o.seed), pages=[],fallback=new Set();
 o.revisions=normalizeRevisions(o.revisions,source);let sourceOffset=0,revIndex=0;
 let page,ln,x,base,paragraph=true,wordPhase=0,wordW=0,wordH=0,wordY=0,wordSlant=0,total=0;
 const left=o.paper==="notebook"?Math.max(66,o.margin):o.margin,right=o.width-o.margin-12, firstBaseline=90,last=o.height-72;
 if(!(o.size>0&&o.line>o.size&&right-left>o.size*2&&last>firstBaseline))throw Error("页面或字号设置过小。");
 function addPage(){page={lines:[],raw:"",glyphs:0};pages.push(page);base=firstBaseline;ln=null;}
 function addLine(first){if(!page||base>last)addPage();ln={y:base,raw:"",items:[],start:left+(first?o.indent:0),phase:r()*6.283,tone:clamp(norm(r),-2,2)};page.lines.push(ln);x=ln.start;base+=o.line;}
 function ensureLine(){if(!ln)addLine(paragraph);paragraph=false}
 function appendRaw(s){ensureLine(); ln.raw+=s;page.raw+=s}
 function make(ch){
   const start=sourceOffset,end=start+ch.length;sourceOffset=end;
   while(revIndex<o.revisions.length&&o.revisions[revIndex].end<=start)revIndex++;
   const rev=revIndex<o.revisions.length&&o.revisions[revIndex].start<end;
   const [def,adv,fb]=glyphInfo(ch),v=o.variation;
   const h=clamp(1+v*(wordH+.029*norm(r)),.89,1.11);
   const w=clamp(1+v*(wordW+.052*norm(r)),.88,1.12);
   const tracking=def||fb ? .145+v*.028*norm(r):v*.045*norm(r);
   return {ch,def,fb,advance:Math.max(.18,(adv*w+tracking))*o.size,h,w,off:v*(wordY+.03*norm(r)),slant:o.slant+v*(wordSlant+.042*norm(r)),rev,start,end,seed:Math.floor(r()*4294967296),phase:wordPhase};
 }
 function push(g){ensureLine();g.x=x;ln.items.push(g);appendRaw(g.ch);x+=g.advance;wordPhase+=.9; if(g.def||g.fb){total++;page.glyphs++}if(g.fb)fallback.add(g.ch)}
 addPage();
 // Keep every raw source grapheme incl. CRLF / spaces exactly; soft wrap adds no source symbols.
 const tokens=source.match(/\r\n|\r|\n|[^\S\r\n]+|[^\s]+/gu)||[];
 const mistakes=rng(o.seed+1823);
 let remaining=3+Math.floor(mistakes()*5);
 for(const token of tokens){
   if(token==="\r\n"||token==="\r"||token==="\n"){appendRaw(token);sourceOffset+=token.length;ln=null;paragraph=true;continue}
   wordW=.035*norm(r); wordH=.03*norm(r);wordY=.035*norm(r);wordSlant=.035*norm(r);wordPhase=r()*6.283;
   const gs=graphemes(token).map(make), width=gs.reduce((sum,g)=>sum+g.advance,0), spaces=/^\s+$/u.test(token);
   ensureLine();
   if(!spaces&&x>ln.start+.2&&x+width>right){addLine(false)}
   // Reserve a crossed-out false start before its intact source word.
   if(o.autoCorrections&&/^[a-zA-Z]{4,}/.test(token)&&!gs.some(g=>g.rev)&&--remaining<=0){
    const letters=token.match(/^[a-zA-Z]+/)[0].length;
    const complete=letters<=7&&mistakes()<.08;
    const count=complete?letters:Math.min(letters-1,2+Math.floor(mistakes()*3));
    const fragment=gs.slice(0,count);
    if(complete){
     [fragment[count-2],fragment[count-1]]=[fragment[count-1],fragment[count-2]];
     if(fragment.at(-1).ch===fragment.at(-2).ch)fragment.pop();
    }else{
     // Skip ahead one letter, then stop the pen partway through the error.
     const last=gs[count].ch===gs[count-1].ch?gs[count-1]:gs[count];
     const fraction=mistakes()<.70?.35+.32*mistakes():1;
     fragment[count-1]={...last,penFraction:fraction};
    }
    const gap=o.size*.68,span=fragment.reduce((sum,g)=>sum+g.advance,0);
    if(x+span+gap+width<=right){
     const at=gs[0].start,begin=x;
     for(const glyph of fragment){
      ln.items.push({...glyph,synthetic:true,rev:false,x,seed:Math.floor(mistakes()*4294967296),start:at,end:at});
      x+=glyph.advance;
     }
     (ln.corrections??=[]).push({start:begin,end:x,offset:at,lastLetterFraction:fragment.at(-1).penFraction??1,text:fragment.map(g=>g.ch).join("")});
     x+=gap;
     remaining=24+Math.floor(mistakes()*19);
    }
   }
   for(const g of gs){
     if(x>ln.start+.2&&x+g.advance>right){
       // trailing spaces are retained in raw page data; never force a new line for them.
       if(spaces){appendRaw(g.ch);continue}addLine(false)
     }
     push(g);
   }
 }
 if(!page.lines.length&&pages.length===1)addLine(true);
 if(sourceOffset!==source.length||pages.map(p=>p.raw).join("")!==source)throw Error("文本完整性检查失败。");
 const rendered=pages.flatMap(p=>p.lines.flatMap(l=>l.items.filter(g=>!g.synthetic&&(g.def||g.fb)).map(g=>g.ch))).join("");
 const expected=source.replace(/\s/gu,"");if(rendered.replace(/\s/gu,"")!==expected)throw Error("笔轨序列与原文不一致。");
 return {pages,total,fallback:[...fallback],options:o,source,rendered}
}
const pathCache=new Map();
function parsePaths(s){if(!pathCache.has(s))pathCache.set(s,s.split("|").map(p=>{const a=p.trim().split(/\s+/).map(Number),b=[];for(let i=0;i<a.length;i+=2)b.push([a[i],a[i+1]]);return b}));return pathCache.get(s)}
function dense(points){
 let pts=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  let n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*26));
  // Cardinal spline, with modest tension and no overshoot at sharp corners.
  function tangent(a,b,c){const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1];const dot=(x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v)||1);const f=dot<.15?.13:.43;return [(c[0]-a[0])*f,(c[1]-a[1])*f]}
  const t0=i===0?[(c[0]-b[0])*.65,(c[1]-b[1])*.65]:tangent(a,b,c),t1=i===points.length-2?[(c[0]-b[0])*.65,(c[1]-b[1])*.65]:tangent(b,c,d);
  for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;pts.push([ (2*t3-3*t2+1)*b[0]+(t3-2*t2+t)*t0[0]+(-2*t3+3*t2)*c[0]+(t3-t2)*t1[0],(2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*t0[1]+(-2*t3+3*t2)*c[1]+(t3-t2)*t1[1] ])}
 }
 pts.push(points.at(-1));return pts
}
function inkStroke(ctx,pts,width,v,phase,camera=false){
 if(pts.length<2)return;
 const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const total=L.at(-1);
 if(total<1){ctx.beginPath();ctx.arc(pts[0][0],pts[0][1],width*.60,0,Math.PI*2);ctx.fill();return}
 const A=[],B=[],rad=[];
 for(let i=0;i<pts.length;i++){
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],x=pts[i][0],y=pts[i][1];
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,t=L[i]/total;
  const load=camera?1+.16*dy/len+.065*Math.sin(phase+L[i]*.31)-.23*Math.exp(-Math.min(L[i],total-L[i])/3):1;
  const radius=load*width*.5*(1+.06*v*Math.sin(phase+t*4))*(.87+.13*Math.sin(Math.PI*t));
  rad.push(radius);A.push([x-dy/len*radius,y+dx/len*radius]);B.push([x+dy/len*radius,y-dx/len*radius]);
 }
 ctx.beginPath();ctx.moveTo(...A[0]);for(let i=1;i<A.length;i++)ctx.lineTo(...A[i]);for(let i=B.length-1;i>=0;i--)ctx.lineTo(...B[i]);ctx.closePath();ctx.fill();
 for(const i of [0,pts.length-1]){ctx.beginPath();ctx.arc(pts[i][0],pts[i][1],rad[i],0,Math.PI*2);ctx.fill()}
}
function gutterX(y,o){return 43-18*y/o.height+1.5*Math.sin(y/o.height*Math.PI)}
function pageWarpY(x,y,o){
 if(o.baseline)return o.baseline(x);
 if(o.paper!=="notebook")return 0;
 const mid=(y/o.height-.5),u=clamp((x-gutterX(y,o))/(o.width-gutterX(y,o)),0,1);
 return 10*Math.exp(-u*14)+3.5*Math.sin(Math.PI*u)+5*mid*(u-.5);
}
function drawRevisions(ctx,line,o){
 // One uninterrupted pass. The wrist turns gradually, with an off-centre apex.
 function strike(start,end,center,r,reverse=false){
  const len=end-start,reach=Math.min(o.size,len*.32);
  const x0=start-reach*(.09+r()*.15),x1=end+reach*(.06+r()*.16);
  const rise=reach*(r()-.68)*.56,bow=reach*(.13+.09*r())*(r()<.55?1:-1);
  const skew=(r()-.5)*1.15,release=reach*(r()-.58)*.24;
  const pts=[],n=Math.max(8,Math.ceil((x1-x0)/1.5));
  for(let i=0;i<=n;i++){
   const u=reverse?1-i/n:i/n,x=x0+(x1-x0)*u;
   const arc=4*u*(1-u)*(1+skew*(u-.5));
   const y=center+rise*(u-.5)+bow*(arc-.55)+release*u**5;
   pts.push([x,y+pageWarpY(x,y,o)]);
  }
  inkStroke(ctx,pts,Math.max(1.5,o.pen*(.80+.14*r())),1.1,r()*6.28,true);
 }
 for(const mark of line.corrections||[]){
  ctx.fillStyle=o.camera?"#152443":"#302d29";
  strike(mark.start,mark.end,line.y-.51*o.size,rng(o.seed+mark.offset*739));
 }
 let start=null,end=null;
 function emit(){
  if(start===null)return;
  const x0=start+.9,x1=Math.max(x0+1,end-1.1);
  start=null;end=null;
  const r=rng((o.seed+Math.round(x0*379)+Math.round(line.y*831))>>>0);
  const strokes=o.revisionStyle==="double"?2:1,center=line.y-o.size*.49;
  ctx.fillStyle="#76514b";
  for(let pass=0;pass<strokes;pass++){
   const offset=strokes===1?0:(pass===0?-2.4:2.4);
   strike(x0,x1,center+offset,r,pass===1);
  }
 }
 for(const g of line.items){if(g.rev){if(start===null)start=g.x;end=g.x+g.advance}else emit()}emit();
}
function writeGlyph(ctx,g,line,o){
 if(!g.def&&!g.fb)return;
 const r=rng(g.seed),v=o.variation,sz=o.size;
 // Anchor each letter to the same ruled baseline. Only the paper curves.
 const y0=line.y-3;
 if(g.fb){ctx.save();ctx.translate(g.x,y0+pageWarpY(g.x,y0,o));ctx.font='italic '+(sz*1.7)+'px Georgia, serif';ctx.fillStyle="#292723";ctx.fillText(g.ch,0,0);ctx.restore();return}
 const alt=ALTERNATES[aliases[g.ch]||g.ch];
 const quick=QUICK_FORMS[g.ch];
 const def=quick&&r()<Math.min(.85,.82*v)?quick:alt&&r()<.37*v?alt[0]:g.def[1];
 const ink=clamp(43+line.tone*2.5+norm(r)*4,29,65);
 const color=o.paper==="white"?`rgb(${ink},${ink},${ink})`:`rgb(${ink+2},${ink},${ink-3})`;
 const pressure=clamp(1+norm(r)*.075*v,.84,1.16);
 const phase=r()*6.283, bend=.023*v*norm(r), bulge=.018*v*norm(r), lean=g.slant+v*.081*clamp(norm(r),-1.6,1.6);
 const squeeze=1+v*.11*clamp(norm(r),-1.7,1.2);
 const cap=1+v*.087*clamp(norm(r),-1.6,1.6);
 ctx.fillStyle=o.camera?`rgb(${ink-21},${ink-8},${ink+26})`:color;ctx.strokeStyle=color;ctx.lineCap="round";ctx.lineJoin="round";
 const strokes=parsePaths(def).map(path=>{
   // Change the control polygon before interpolation. Pin the foot of
   // each stroke, and share the same deformation at repeated coordinates.
   const pts=dense(path.map(([x,y])=>{
     const anchor=Math.min(1,Math.abs(y)/.45);
     // A single descending l follows the shared writing slant, keeping ll parallel.
     const dx=g.ch==="l"
       ? x*g.w-(o.slant+.14*(lean-o.slant))*y+.012*v*Math.sin(3*y+phase)
       : x*g.w*squeeze-lean*y+bend*Math.sin(y*3+x*4+phase)
         +.039*v*Math.sin(5*x-4*y+phase);
     const dy=y*g.h*cap+anchor*(bulge*Math.sin(x*4+y*2+phase)
        +.055*v*Math.sin(5*x+3*y+phase));
     const px=g.x+dx*sz,py=y0+dy*sz;
     return [px,py];
   })).map(([px,py])=>{
     return [px,py+pageWarpY(px,py,o)];
   });
   return pts;
 });
 // Measure actual drawn distance, excluding pen lifts between strokes.
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let budget=Infinity;
 if(g.penFraction<1){
   let length=0;
   for(const pts of strokes)for(let i=1;i<pts.length;i++)length+=distance(pts[i-1],pts[i]);
   budget=length*g.penFraction;
 }
 for(const pts of strokes){
   if(budget<=0)break;
   if(Number.isFinite(budget))for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i],d=distance(a,b);
     if(d>budget){
       const t=budget/d;
       pts[i]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
       pts.length=i+1;budget=0;break;
     }
     budget-=d;
   }
   inkStroke(ctx,pts,o.pen*pressure*(o.camera?.86:1),v,phase,o.camera);

 }
}
function drawPaper(ctx,o,pageIndex){
 const w=o.width,h=o.height,r=rng(o.seed+pageIndex*1543+31),book=o.paper==="notebook";
 const palette={notebook:[237,232,220],boundRight:[237,231,217],boundLeft:[237,231,217],warm:[240,235,224],white:[251,250,246],gray:[232,230,225],plain:[255,255,255]};
 const bg=palette[o.paper]||palette.warm;
 ctx.fillStyle=`rgb(${bg.join(",")})`;ctx.fillRect(0,0,w,h);
 if(o.paper==="plain")return;
 const texture=document.createElement("canvas");texture.width=w;texture.height=h;const tc=texture.getContext("2d");
 const pixels=tc.createImageData(w,h),d=pixels.data;
 // Multi-scale low-amplitude fiber structure: fine grain + smooth mottling, without a harsh pixel noise carpet.
 const grid=(cell)=>{const nx=Math.ceil(w/cell)+2,ny=Math.ceil(h/cell)+2,a=new Float32Array(nx*ny);for(let i=0;i<a.length;i++)a[i]=r()*2-1;return{x:cell,nx,a}};
 const large=grid(33),small=grid(5);
 function smooth(g,x,y){const fx=x/g.x,fy=y/g.x,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,uu=u*u*(3-2*u),vv=v*v*(3-2*v),k=j*g.nx+i;
   return (1-vv)*((1-uu)*g.a[k]+uu*g.a[k+1])+vv*((1-uu)*g.a[k+g.nx]+uu*g.a[k+g.nx+1]);}
 for(let y=0;y<h;y++){
   const gx=gutterX(y,o),gy=y/h;
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4,dd=x-gx,u=x/w;
    const bound=o.paper==="boundRight"||o.paper==="boundLeft";
    const grain=(r()+r()-1)*(bound?3.6:2.8)+(bound?2.9:2.05)*smooth(small,x,y)+(bound?1.9:1.25)*smooth(large,x,y);
    const light=4.2*Math.sin(Math.PI*u)-3.5*gy +1.5*Math.sin(.006*y+.002*x);
    const edge=book?(dd<0?-10*Math.exp(dd/11)-2:-12*Math.exp(-dd/25)-5*Math.exp(-dd*dd/8)):0;
    const binding=book?-19*Math.exp(-dd*dd/5):0;
    const v=grain+light+edge+binding;d[i]=bg[0]+v;d[i+1]=bg[1]+v;d[i+2]=bg[2]+v;d[i+3]=255;
   }
 }
 tc.putImageData(pixels,0,0);ctx.drawImage(texture,0,0);
 ctx.strokeStyle=book?"rgba(112,107,97,.31)":"rgba(80,84,87,.25)";ctx.lineWidth=.9;
 for(let y=90;y<h-22;y+=o.line){
  const start=book?gutterX(y,o)+10:o.paper==="boundRight"?55:0;
  const stop=o.paper==="boundLeft"?w-68:w-16;
  ctx.beginPath();ctx.moveTo(start,y+pageWarpY(start,y,o));
  for(let x=start+6;x<stop;x+=6)ctx.lineTo(x,y+pageWarpY(x,y,o));
  ctx.lineTo(stop,y+pageWarpY(stop,y,o));ctx.stroke()
 }
}
function renderPage(canvas,doc,index,scale=doc.options.scale){
 const o=doc.options,p=doc.pages[index];
 canvas.width=Math.round(o.width*scale);canvas.height=Math.round(o.height*scale);
 const ctx=canvas.getContext("2d",{alpha:false});ctx.scale(scale,scale);
 drawPaper(ctx,o,index);
 for(const line of p.lines){for(const g of line.items)writeGlyph(ctx,g,line,o);drawRevisions(ctx,line,o);}
 return canvas
}
// Labeled digital mockup: separate from the full-resolution document export.
function renderShowcase(canvas,doc,index,scale=1){
 const o=doc.options,paper=document.createElement("canvas");renderPage(paper,doc,index,1);
 const W=o.width+150,H=o.height+180;canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
 const ctx=canvas.getContext("2d",{alpha:false});ctx.scale(scale,scale);
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#cdc5b4");bg.addColorStop(.48,"#e2dacb");bg.addColorStop(1,"#b7ac99");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // The explicit label is outside the document, distinguishing the presentation from the source PNG.
 ctx.fillStyle="#49463e";ctx.font="600 26px system-ui, sans-serif";ctx.fillText("InkNotes · SYNTHETIC PREVIEW",42,45);
 ctx.font="19px system-ui, sans-serif";ctx.fillText("Digital notebook mockup  |  "+(index+1)+" / "+doc.pages.length,42,73);
 ctx.save();ctx.translate(74,109);ctx.transform(1,.012,-.010,1,0,0);
 ctx.shadowColor="rgba(48,36,21,.32)";ctx.shadowBlur=29;ctx.shadowOffsetX=12;ctx.shadowOffsetY=16;
 ctx.fillStyle="#d2c3a8";ctx.fillRect(8,8,o.width,o.height);ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;
 ctx.drawImage(paper,0,0,o.width,o.height);
 const shade=ctx.createLinearGradient(0,0,o.width,o.height);shade.addColorStop(0,"rgba(255,251,235,.20)");shade.addColorStop(.42,"rgba(255,249,234,.04)");shade.addColorStop(1,"rgba(75,61,42,.09)");ctx.fillStyle=shade;ctx.fillRect(0,0,o.width,o.height);
 ctx.restore();paper.width=1;paper.height=1;return canvas;
}
// Original camera coordinates after a quarter turn. Each column samples
// printed baselines at 80 px intervals, from x=350 through x=1070.
const ruledRows=[
 [79,147,213,283,352,422,492,562,632,702,770,839,907],
 [78,146,213,283,352,422,493,563,633,702,771,839,907],
 [76,145,212,282,352,423,493,563,633,703,772,841,908],
 [76,144,212,282,353,423,493,563,633,703,772,841,908],
 [77,146,213,284,354,424,494,563,633,702,771,838,905],
 [77,146,214,284,354,424,494,563,632,701,769,836,902],
 [80,149,216,286,356,425,494,562,631,698,766,832,898],
 [83,151,218,287,356,425,494,562,630,698,764,831,896],
 [83,151,218,288,357,426,495,563,631,698,765,832,897],
 [79,148,216,287,357,426,495,564,633,701,768,835,901]
];
// A separate stream per physical page keeps navigation and export order irrelevant.
function pageCamera(seed,index){
 const r=rng((seed^Math.imul(index+1,0x9e3779b1))>>>0),signed=()=>2*r()-1;
 const angle=signed()*.018, tiltX=signed()*.006,tiltY=signed()*.009;
 const lift=signed()*5,zoom=1.026+r()*.027;
 // Reserve enough paper beyond the viewport for the rotated corners.
 const safeZoom=Math.max(zoom,(1+Math.abs(angle)*1300/950)/
    (1-Math.abs(tiltX)-Math.abs(tiltY)-.002),
    (1+Math.abs(angle)*950/1300)/(1-Math.abs(tiltX)-Math.abs(tiltY)-.012));
 return {angle,tiltX,tiltY,lift,zoom:safeZoom,
   left:Math.round(257-415*(safeZoom-1)+signed()*9),
   exposure:1+.038*signed(),gradient:.045*signed(),bow:5*signed(),curl:4*signed()};
}
// Inverse camera projection samples paper, rules, handwriting and edits together.
function projectPhoto(c,w,h,cam){
 const source=c.getImageData(0,0,w,h).data,frame=c.createImageData(w,h),out=frame.data;
 const cx=(w-1)*.5,cy=(h-1)*.5,co=Math.cos(cam.angle),si=Math.sin(cam.angle);
 for(let j=0;j<h;j++){
  const y=j-cy,v=y/cy;
  for(let i=0;i<w;i++){
   const x=i-cx,u=x/cx,k=1/(cam.zoom*(1+cam.tiltX*u+cam.tiltY*v));
   const sx=clamp(cx+(x*co+y*si)*k,0,w-1.001);
   const sy=clamp(cy+(y*co-x*si)*k+cam.lift*h/1300,0,h-1.001);
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
   const a=(iy*w+ix)*4,b=a+w*4,d=(j*w+i)*4;
   const light=cam.exposure*(1+cam.gradient*(.65*u-.35*v));
   for(let ch=0;ch<3;ch++){
    const top=source[a+ch]*(1-fx)+source[a+4+ch]*fx;
    const bottom=source[b+ch]*(1-fx)+source[b+4+ch]*fx;
    out[d+ch]=(top*(1-fy)+bottom*fy)*light;
   }
   out[d+3]=255;
  }
 }
 c.putImageData(frame,0,0);
}
function ruledPhoto(canvas,doc,index,plate,scale){
 const cam=doc.options.varyCamera===false?null:pageCamera(doc.options.seed,index);
 const W=950,H=1300,left=cam?cam.left:260;
 canvas.width=W*scale;canvas.height=H*scale;
 const c=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
 let curve;
 if(plate){
 const top=17;
 const bg=document.createElement("canvas");bg.width=W;bg.height=944;
 const b=bg.getContext("2d",{willReadFrequently:true});
 b.save();b.translate(-left,961-top);b.rotate(-Math.PI/2);
 // Keep the photographed spine and facing leaf at native focus.
 b.drawImage(plate,0,0);b.restore();
 // Sample light between printed rules. Interpolating the lighting independently
 // keeps the photograph's binding and lets new rules follow the requested pitch.
 const pixels=b.getImageData(0,0,W,944),data=pixels.data,original=data.slice();
 curve=(x,row)=>{
  const u=clamp((x-350)/80,0,9),i=Math.min(8,Math.floor(u));
  return ruledRows[i][row]+(u-i)*(ruledRows[i+1][row]-ruledRows[i][row]);
 };
 for(let x=0;x<W;x++){
  const X=x+left;
  // Follow the seam while sampling unprinted paper. The median removes
  // the original ruling without mixing the two sides of the binding.
  if(X<331)for(let y=0;y<944&&X<331-y*.026;y++){
   const k=4*(y*W+x),samples=[];
   for(let dy=-18;dy<=18;dy+=2){
    const yy=y+dy;
    if(yy<0||yy>=944)continue;
    const xx=Math.max(0,Math.round(x-dy*.026));
    samples.push(4*(yy*W+xx));
   }
   samples.sort((a,b)=>original[a+1]-original[b+1]);
   const mid=Math.floor(samples.length/2);
   for(let ch=0;ch<3;ch++){
    let total=0;
    for(let n=mid-3;n<=mid+3;n++)total+=original[samples[n]+ch];
    data[k+ch]=total/7;
   }
  }
  if(X<295)continue;
  const samples=[];
  for(let row=0;row<=13;row++){
   const y=row===0?27:row===13?923:Math.round((curve(X,row-1)+curve(X,row))*.5-top);
   const k=4*(y*W+x);
   const sample=[0,0,0];
   const radius=Math.min(15,Math.max(0,X-327),W-1-x);
   const n=Math.max(0,radius);
   // Estimate right-page illumination only, away from the printed rules.
   for(let dy=-7;dy<=7;dy++)for(let dx=-n;dx<=n;dx++)
    for(let ch=0;ch<3;ch++)sample[ch]+=original[k+4*(dx+dy*W)+ch];
   for(let ch=0;ch<3;ch++)sample[ch]/=15*(2*n+1);
   samples.push(sample);
  }
  for(let y=0;y<944;y++){
   if(X<331-y*.026)continue;
   const u=clamp((y-27)/69,0,13),i=Math.min(12,Math.floor(u)),a=samples[i],d=samples[i+1];
   for(let ch=0;ch<3;ch++)data[4*(y*W+x)+ch]=a[ch]+(d[ch]-a[ch])*(u-i);
  }
 }
 b.putImageData(pixels,0,0);
 c.scale(scale,scale);c.drawImage(bg,0,0,W,939,0,0,W,H);
 }else{
 // Both leaves share a printed pitch. The binding casts a narrow shadow.
 c.scale(scale,scale);
 const paper=c.createLinearGradient(0,0,W,H);
 paper.addColorStop(0,"#e1d8c5");paper.addColorStop(.44,"#eee7d8");paper.addColorStop(1,"#d7d2c7");
 c.fillStyle=paper;c.fillRect(0,0,W,H);
 c.save();c.transform(1,0,-.026*939/H,1,325-left,0);
 const fold=c.createLinearGradient(-110,0,108,0);
 for(const [t,color] of [[0,"#e7e3da"],[.35,"#d2cfc7"],[.49,"#ada99f"],[.50,"#918d84"],
   [.505,"#c0b6a4"],[.56,"rgba(151,132,98,.32)"],[1,"rgba(180,152,112,0)"]])fold.addColorStop(t,color);
 c.fillStyle=fold;c.fillRect(-110,0,218,H);c.restore();
 }
 const layer=document.createElement("canvas");layer.width=W*2;layer.height=H*2;
 const pen=layer.getContext("2d",{willReadFrequently:true}),o={...doc.options,camera:true,paper:"plain"};
 const ratio=842/o.width;
 pen.scale(2*ratio,2*ratio);pen.translate((320-left)/ratio,0);
 const baseline=(x,y)=>{
  if(plate){
  const t=clamp((y-90)/(o.height-162),0,1)*12,j=Math.min(11,Math.floor(t));
  const X=320+x*ratio;
  const observed=curve(X,j)+(curve(X,j+1)-curve(X,j))*(t-j);
  const u=x/o.width;
  const flex=cam?cam.bow*Math.sin(Math.PI*u)+cam.curl*(1-t/6)*Math.exp(-u*9):0;
  const bend=observed-(79+69*t)+flex;
  return (y*H/o.height+bend)/ratio-y;
  }
  const u=x/o.width,v=y/o.height;
  const curl=cam?cam.curl:0,bow=cam?cam.bow:0;
  const bend=(bow+3*(v-.5))*Math.sin(Math.PI*u)+(6+curl)*(1-2*v)*Math.exp(-u*9);
  return (y*H/o.height+bend)/ratio-y;
 };
 if(doc.options.paper!=="plain"){
  pen.lineWidth=1.45;pen.strokeStyle="rgba(52,49,44,.70)";pen.beginPath();
  for(let y=90;y<=o.height-72;y+=o.line){
   const anchor=(y+baseline(27,y))*ratio;
   const seam=325-left-.026*anchor*939/H;
   // Same printed line on both leaves, with foreshortening at the fold.
   for(let d=5;d<=seam+2;d+=1){
    const px=(seam-d+left-320)/ratio;
    const py=(anchor+(anchor/H-.5)*24*(1-Math.exp(-(d-5)/32)))/ratio;
    if(d===5)pen.moveTo(px,py);else pen.lineTo(px,py);
   }
   for(let x=27;x<=o.width-22;x+=4){
    const py=y+baseline(x,y);
    if(x===27)pen.moveTo(x,py);else pen.lineTo(x,py);
   }
  }
  pen.stroke();
 }
 for(const line of doc.pages[index].lines){
  o.baseline=x=>baseline(x,line.y);
  for(const g of line.items)writeGlyph(pen,g,line,o);
  drawRevisions(pen,line,o);
 }
 c.save();c.globalCompositeOperation="multiply";c.filter="blur("+(.57*scale)+"px)";
 c.globalAlpha=.91;c.drawImage(layer,0,0,W,H);c.restore();
 layer.width=1;layer.height=1;
 if(cam)projectPhoto(c,canvas.width,canvas.height,cam);
 return canvas;
}
// Project a continuous ink layer into the stitched notebook's camera view.
// Coordinates are measured on paper-angle.jpg at its native 1086 x 1448.
function windowPhoto(canvas,doc,index,plate,scale){
 const W=1086,H=1448,w=W*scale,h=H*scale;
 const o={...doc.options,paper:"plain",camera:true};
 const sheet=document.createElement("canvas"),s=2;
 sheet.width=o.width*s;sheet.height=o.height*s;
 const pen=sheet.getContext("2d",{willReadFrequently:true});
 pen.scale(s,s);
 if(doc.options.paper!=="plain"){
  pen.strokeStyle="rgba(68,95,117,.31)";pen.lineWidth=.86;
  pen.beginPath();
  for(let y=90;y<o.height-22;y+=o.line){pen.moveTo(30,y);pen.lineTo(o.width-26,y)}
  pen.stroke();
 }
 for(const line of doc.pages[index].lines){
  for(const g of line.items)writeGlyph(pen,g,line,o);
  drawRevisions(pen,line,o);
 }
 const sw=sheet.width,sh=sheet.height,ink=pen.getImageData(0,0,sw,sh).data;
 sheet.width=1;sheet.height=1;
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
 c.drawImage(plate,0,0,w,h);
 const frame=c.getImageData(0,0,w,h),rgb=frame.data;
 const fiber=rng(o.seed+index*1543+1);
 // Distance from a soft window-frame shadow. Skylight fills the shaded part.
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 for(let j=0;j<h;j++){
  const y=(j+.5)/scale,t=(y-63)/1304;
  for(let i=0;i<w;i++){
   const x=(i+.5)/scale,k=4*(j*w+i);
   let u=(x-76+59*t)/(894+135*t);
   const fold=Math.exp(-Math.max(0,u)*22);
   const z=(y-64+28*u-(19-11*t)*fold+3*Math.sin(u*3.14))/(1305-5*u);
   u=(x-76+59*z)/(894+135*z);
   // Perspective division from the top/bottom width ratio.
   const v=z*1029/(894+135*z);
   const X=u*sw-.5,Y=v*sh-.5;
   if(X>=0&&X<sw-1&&Y>=0&&Y<sh-1){
    const a=Math.floor(X),b=Math.floor(Y),fx=X-a,fy=Y-b;
    const m=4*(a+b*sw)+3,n=m+sw*4;
    const coverage=((ink[m]*(1-fx)+ink[m+4]*fx)*(1-fy)+(ink[n]*(1-fx)+ink[n+4]*fx)*fy)/255;
    if(coverage){
     const density=coverage*(.96+.08*fiber());
     for(let ch=0;ch<3;ch++){
      const color=ink[(ink[m]?m:ink[n]?n:ink[m+4]?m+4:n+4)-3+ch];
      rgb[k+ch]*=1-density*(1-color/255);
     }
    }
   }
   const d=y+.47*x,shade=.15*smooth((d-1170)/370)+.105*(1-smooth((d-240)/212));
   const edge=((x-540)/760)**2+((y-730)/1000)**2;
   const light=1.022-.085*edge-shade;
   rgb[k]*=light-.13*shade;rgb[k+1]*=light+.008;rgb[k+2]*=light+.035+.28*shade;
  }
 }
 c.putImageData(frame,0,0);
 // Apply optical spread across the entire scene.
 const lens=document.createElement("canvas");lens.width=w;lens.height=h;
 const l=lens.getContext("2d",{willReadFrequently:true});
 if(scale>1)l.filter="blur("+(.50*scale)+"px)";l.drawImage(canvas,0,0);
 const shot=l.getImageData(0,0,w,h),pixels=shot.data;
 for(let k=0;k<pixels.length;k+=4){

  for(let ch=0;ch<3;ch++){
   const a=k+ch;
   // Subpixel canvas blur can round to zero on Chromium at native scale.
   if(scale===1&&k>=4*w&&k<pixels.length-4*w&&k%(4*w)>0&&k%(4*w)<4*w-4)
    pixels[a]=.56*rgb[a]+.11*(rgb[a-4]+rgb[a+4]+rgb[a-4*w]+rgb[a+4*w]);

  }
  pixels[k+3]=255;
 }
 c.putImageData(shot,0,0);lens.width=1;lens.height=1;
 return canvas;
}

function renderPhotoMockup(canvas,doc,index,plate,scale=1,angle="front"){
 if(angle==="paper")return ruledPhoto(canvas,doc,index,null,scale);
 if(angle==="real")return ruledPhoto(canvas,doc,index,plate,scale);
 if(angle==="window")return windowPhoto(canvas,doc,index,plate,scale);
 if(angle==="close"){
   const full=document.createElement("canvas");renderPhotoMockup(full,doc,index,plate,scale,"closeframe");
   const crop={x:0,y:56,w:1024,h:1244};
   canvas.width=Math.round(crop.w*scale);canvas.height=Math.round(crop.h*scale);
   const c=canvas.getContext("2d",{alpha:false});c.scale(scale,scale);
   c.drawImage(full,crop.x*scale,crop.y*scale,crop.w*scale,crop.h*scale,0,0,crop.w,crop.h);
   full.width=1;full.height=1;return canvas;
 }

 const o={...doc.options,paper:"notebook"},p=doc.pages[index];
 const ink=document.createElement("canvas");ink.width=o.width;ink.height=o.height;
 const ic=ink.getContext("2d",{alpha:false});ic.fillStyle="#fff";ic.fillRect(0,0,o.width,o.height);
 ic.strokeStyle="rgba(120,115,109,.34)";ic.lineWidth=.85;
 for(let y=90;y<o.height-22;y+=o.line){
  const a=24,b=o.width-20;ic.beginPath();ic.moveTo(a,y+pageWarpY(a,y,o));
  for(let x=a+6;x<b;x+=6)ic.lineTo(x,y+pageWarpY(x,y,o));
  ic.lineTo(b,y+pageWarpY(b,y,o));ic.stroke();
 }
 for(const l of p.lines){for(const g of l.items)writeGlyph(ic,g,l,o);drawRevisions(ic,l,o)}
 const W=1086,H=1448;canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
 const c=canvas.getContext("2d",{alpha:false});c.scale(scale,scale);
 c.drawImage(plate,0,0,1086,1448);
 c.save();c.globalCompositeOperation="multiply";
 if(angle==="angled"){
   // Map the artwork onto the photographed-style page quadrilateral, not onto a flat screen rectangle.
   const mapped=document.createElement("canvas");mapped.width=1086;mapped.height=1448;const m=mapped.getContext("2d",{alpha:false});
   m.fillStyle="#fff";m.fillRect(0,0,1086,1448);
   const A=[81,82],B=[949,57],C=[30,1355],D=[1028,1326],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   for(let j=0;j<ink.height;j+=4){
     const n=Math.min(4,ink.height-j),u=j/ink.height,v=(j+n)/ink.height,a=lerp(A,C,u),b=lerp(B,D,u),p=lerp(A,C,v);
     m.save();m.transform((b[0]-a[0])/ink.width,(b[1]-a[1])/ink.width,(p[0]-a[0])/n,(p[1]-a[1])/n,a[0],a[1]);
     m.drawImage(ink,0,j,ink.width,n,0,0,ink.width,n+.6);m.restore();
   }
   c.drawImage(mapped,0,0);mapped.width=1;mapped.height=1;
 }else if(angle==="closeframe")c.drawImage(ink,65,62,982,1238);else c.drawImage(ink,65,38,982,1288);
 c.restore();
 ink.width=1;ink.height=1;return canvas;
}
// Geometry-based notebook DESIGN preview.
// A cylindrical-like paper surface is projected with a pinhole camera.
// The same surface maps the printed text, writing, rules and paper material.
function renderCurvedBook(canvas,doc,index,scale=1,depth=.9){
 const W=1120,H=1480;
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
 const ctx=canvas.getContext("2d",{alpha:false});ctx.scale(scale,scale);
 ctx.fillStyle="#e8e1d1";ctx.fillRect(0,0,W,H);
 // Flat texture: this is mapped onto the virtual paper surface below.
 const tex=document.createElement("canvas");
 const flat={...doc,options:{...doc.options,paper:"boundRight"}};
 renderPage(tex,flat,index,Math.max(1,scale));
 const pw=955,ph=1312,distance=2050;
 // Independently curved leaves: the facing leaf stands above the binding and overlaps the right leaf.
 function z(u,side){
   const a=Math.abs(u);
   if(side==="left")return 36+depth*34*(1-Math.exp(-a/.085))*Math.exp(-a/.8);
   return depth*(52*(1-Math.exp(-a/.075))*Math.exp(-a/1.9)+5*Math.sin(Math.PI*clamp(a,0,1)));
 }
 function project(u,v,side){
   const h=z(u,side),X=pw*u+(side==="left"?15:0),Y=(v-.5)*ph,p=distance/(distance-h),xx=(X-500)*p,yy=Y*p;
   return [600+xx+.25*h-.012*yy,742+yy-.36*h+.012*xx];
 }
 function brightness(u,side){
   const e=.00015,grad=(z(u+e,side)-z(u-e,side))/(2*e*pw);
   const ndotl=clamp((-.42*grad+.86)/Math.sqrt(1+grad*grad),0,1);
   const occlusion=side==="right"?.25*Math.exp(-Math.max(0,u)*23):.04*Math.exp(-Math.abs(u)*36);
   return clamp(.77+.23*(ndotl/.86)-occlusion,.65,1.035);
 }
 // Facing page is actual blank ruled paper with a separate bound-edge margin.
 const left=document.createElement("canvas"),blank=layout("",{...flat.options,paper:"boundLeft",revisions:[]});
 renderPage(left,blank,0,Math.max(1,scale));
 function shadeTexture(t,offset,side){
  const tc=t.getContext("2d"),shade=tc.createLinearGradient(0,0,t.width,0);
 for(let j=0;j<=100;j++){
   const u=j/100+offset,f=brightness(u,side),n=Math.round(255*Math.min(1,f));
   shade.addColorStop(j/100,`rgb(${n},${Math.round(n*.997)},${Math.round(n*.988)})`);
  }
  tc.save();tc.globalCompositeOperation="multiply";tc.fillStyle=shade;tc.fillRect(0,0,t.width,t.height);tc.restore();
 }
 shadeTexture(left,-1,"left");shadeTexture(tex,0,"right");
 function drawSurface(t,offset,start,side){
  const tw=t.width,th=t.height,step=Math.max(2,Math.round(3*scale));
  for(let j=Math.floor(tw*start);j<tw;j+=step){
   const n=Math.min(step,tw-j),u=j/tw+offset,v=(j+n)/tw+offset,a=project(u,0,side),b=project(v,0,side),d=project(u,1,side);
   ctx.save();ctx.transform((b[0]-a[0])/n,(b[1]-a[1])/n,(d[0]-a[0])/th,(d[1]-a[1])/th,a[0],a[1]);
   ctx.drawImage(t,j,0,n,th,0,0,n+.55,th);ctx.restore();
  }
 }
 // Right page first, then the exposed lifted paper edge and overlapping left leaf.
 drawSurface(tex,0,0,"right");
 const top=project(0,0,"left"),bottom=project(0,1,"left"),underTop=[top[0]+2,top[1]+3],underBottom=[bottom[0]+2,bottom[1]+3];
 ctx.fillStyle="#b8ae98";ctx.beginPath();ctx.moveTo(...top);ctx.lineTo(...underTop);ctx.lineTo(...underBottom);ctx.lineTo(...bottom);ctx.closePath();ctx.fill();
 drawSurface(left,-1,.80,"left");
 left.width=1;left.height=1;
 // Visible edge of the raised leaf, not an artificial line through both pages.
 ctx.strokeStyle="rgba(115,101,79,.30)";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(...top);ctx.lineTo(...bottom);ctx.stroke();
 tex.width=1;tex.height=1;return canvas;
}

window.InkNotes={layout,renderPage,renderShowcase,renderPhotoMockup,renderCurvedBook,DEFAULT,SAMPLE,GLYPHS,normalizeRevisions};
