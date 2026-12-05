// Renderar dokumenttypen lista i Node: läser data och bilder, gör miniatyrer med Chromium (inga nya beroenden), skriver
// en HTML per vy som läser data bredvid sig, en enfilsversion per vy med allt inbäddat, kopierar data och bilder, och
// gör QA i webbläsaren: inga skriptfel, lika många kort som poster, sök och detaljvy svarar. Skärmbild per vy för ögat.
//
// Ut, för specen rum.json med vyerna intern och publik:
//   rum-intern.html, rum-publik.html           läser rum-intern.json respektive rum-publik.json och thumb/, bild/
//   rum-intern-enfil.html, rum-publik-enfil.html  allt inbäddat, för biblioteket i LIFE Hub och för att skicka
//   rum-intern-skarm.png, rum-publik-skarm.png   skärmbilder
// Utan vyer heter filerna rum.html, rum.json, rum-enfil.html, rum-skarm.png.
const fs=require('fs'),path=require('path');const L=require('./lista');const {nodresurser}=require('./build-html');
const MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',svg:'image/svg+xml'};
const THUMB=[480,480,0.8],BILD=[1400,1400,0.84],ENFIL_THUMB=[320,320,0.72],ENFIL_BILD=[800,800,0.6];
const MD=require('./md-tabell');
function lasData(doc,base){if(Array.isArray(doc.data))return L.typa(doc,doc.data);if(typeof doc.data!=='string')throw new Error('lista: data ska vara ett filnamn eller en lista');
 const f=path.resolve(base,doc.data);if(!fs.existsSync(f))throw new Error('lista: datafilen saknas: '+f);const t=fs.readFileSync(f,'utf8');
 return L.typa(doc,/\.md$/i.test(f)?MD.las(t):JSON.parse(t));}
// Originalbilden för en post: <id>.<ext> i bildmapp, första träff bland kända format.
function hittaBild(doc,base,id){if(!doc.bildmapp)return null;const m=path.resolve(base,doc.bildmapp);
 for(const ext of Object.keys(MIME)){const f=path.join(m,id+'.'+ext);if(fs.existsSync(f))return f;}return null;}
// Chromium ritar om bilden på en canvas: webbläsaren tar hand om EXIF-rotation och alla format. Ger en data-URI (jpeg).
async function krymp(page,fil,[w,h,q],tackande){const src='data:'+MIME[path.extname(fil).slice(1).toLowerCase()]+';base64,'+fs.readFileSync(fil).toString('base64');
 return page.evaluate(([src,w,h,q,t])=>new Promise((ok,nej)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');
  let sw=im.naturalWidth,sh=im.naturalHeight;if(!sw||!sh){nej(new Error('tom bild'));return;}
  if(t){const s=Math.max(w/sw,h/sh);c.width=w;c.height=h;const dw=sw*s,dh=sh*s;const x=c.getContext('2d');x.fillStyle='#f3eee4';x.fillRect(0,0,w,h);x.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);}
  else{const s=Math.min(1,w/sw,h/sh);c.width=Math.round(sw*s);c.height=Math.round(sh*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);}
  ok(c.toDataURL('image/jpeg',q));};im.onerror=()=>nej(new Error('kunde inte läsa bilden'));im.src=src;}),[src,w,h,q,!!tackande]);}
const skriv=(f,d)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,d);};
const avData=u=>Buffer.from(u.split(',')[1],'base64');
// val: {vy: bara den vyn, namn: filnamnens bas (förval specens namn), livedata: adress till källfilen relativt HTML-filen, som sidan läser live}
async function rendera({src,out,CHROME,chromium,val}){val=val||{};const base=path.dirname(path.resolve(src)),namn=val.namn||path.basename(src).replace(/\.(json|ya?ml)$/,'');
 const doc=JSON.parse(fs.readFileSync(src,'utf8'));const data=lasData(doc,base);L.prova(doc,data);const R=nodresurser(base);
 const vyer=Object.keys(doc.vyer||{});if(val.vy&&!vyer.includes(val.vy))throw new Error('lista: vyn '+val.vy+' finns inte i specen (finns: '+(vyer.join(', ')||'inga')+')');
 // Med --vy skrivs en vy utan suffix, så att mappen kan heta efter vyn (web/public/rum/index.html).
 const varianter=val.vy?[{vy:val.vy,suffix:''}]:vyer.length?vyer.map(v=>({vy:v,suffix:'-'+v})):[{vy:null,suffix:''}];
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:CHROME,args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1400,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8">');
 // Bilderna: thumb/ och bild/ som filer, och mindre inbäddade kopior för enfilsversionen.
 const idf=doc.id||'id',bilder={},enfil={},saknar=[];
 if(doc.bildmapp){for(const post of data){const id=String(post[idf]),f=hittaBild(doc,base,id);if(!f){saknar.push(id);continue;}
   const [t,s,et,es]=await Promise.all([krymp(p,f,THUMB,true),krymp(p,f,BILD,false),krymp(p,f,ENFIL_THUMB,true),krymp(p,f,ENFIL_BILD,false)]);
   skriv(path.join(out,'thumb',id+'.jpg'),avData(t));skriv(path.join(out,'bild',id+'.jpg'),avData(s));
   bilder[id]={thumb:'thumb/'+id+'.jpg',bild:'bild/'+id+'.jpg'};enfil[id]={thumb:et,bild:es};}}
 const filer=[],fel=[];
 for(const {vy,suffix} of varianter){const datafil=namn+suffix+'.json';
  skriv(path.join(out,datafil),JSON.stringify(L.skalaPoster(doc,data,vy),null,1));
  const h1=L.bygg(doc,R,{data,vy,bilder,datafil,livedata:val.livedata||null});if(val.livedata&&L.faltIVy(doc,vy).length!==doc.falt.length)console.error('Vyn '+(vy||'')+' ser inte alla fält och läser därför inte '+val.livedata+' live, utan sin egen datafil.');const f1=path.join(out,namn+suffix+'.html');skriv(f1,h1);filer.push(f1,path.join(out,datafil));
  const h2=L.bygg(doc,R,{data,vy,bilder:enfil,datafil:null});const f2=path.join(out,namn+suffix+'-enfil.html');skriv(f2,h2);filer.push(f2);
  if(Buffer.byteLength(h2)>6*1024*1024)fel.push(suffix+'-enfil: '+Math.round(Buffer.byteLength(h2)/1024/1024*10)/10+' MB, över 6 MB');
  // QA i webbläsaren på enfilsversionen (samma kod, inga filer att hämta).
  const q=await b.newPage({viewport:{width:1400,height:900}});const problem=[];q.on('pageerror',e=>problem.push('skriptfel: '+e.message));q.on('console',m=>{if(m.type()==='error')problem.push('konsol: '+m.text());});
  await q.goto('file://'+path.resolve(f2));await q.waitForTimeout(150);
  const m=await q.evaluate(()=>{const kort=document.querySelectorAll('.card').length;const flik=document.querySelector('.flik[aria-selected="true"]');
   const antal=document.getElementById('antal').textContent;return {kort,flik:flik?flik.textContent:null,antal};});
  const forvantat=doc.flikar?data.filter(x=>String(x[doc.flikar.falt])===(m.flik||'').replace(/\s*\d+$/,'').trim()).length:data.length;
  if(m.kort!==forvantat)problem.push('kort: '+m.kort+' ritade, '+forvantat+' väntade'+(m.flik?' i fliken '+m.flik:''));
  // Sök på första postens id ska ge minst ett kort, och detaljvyn ska öppnas på klick.
  const forsta=String(data[0][idf]);const traff=await q.evaluate(async id=>{const s=document.getElementById('sok');s.value=id;s.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,200));
   const n=document.querySelectorAll('.card').length;const k=document.querySelector('.card');if(k)k.click();const box=!document.getElementById('box').hidden;s.value='';s.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,200));return {n,box};},forsta);
  if(!traff.n)problem.push('sökningen på '+forsta+' gav inga kort');if(!traff.box)problem.push('detaljvyn öppnades inte');
  await q.evaluate(()=>{const s=document.getElementById('stang');if(s)s.click();});
  const png=path.join(out,namn+suffix+'-skarm.png');await q.screenshot({path:png});filer.push(png);await q.close();
  problem.forEach(x=>fel.push((suffix||'listan')+': '+x));}
 await b.close();
 if(saknar.length)console.error('Poster utan bild i '+doc.bildmapp+': '+saknar.join(', '));
 return {filer,fel};}
module.exports={rendera};
