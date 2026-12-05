// Dokumenttypen lista: en sökbar lista med filter, flikar och detaljvy i webbläsaren, i skissramverkets stil.
// Samma tanke som sidorna (lib/bygg.js): specen säger vad en post är och hur den visas, ramverket gör HTML.
// Kärnan är utan filsystem: resurserna R ger css(fil), skript(fil) och typsnitt(paket, fil), som i bygg.js.
// Bilder och data kommer färdiga i opts: opts.data är posterna, opts.bilder är {id: {thumb, bild}} med adresser
// eller data-URI:er. Så kan samma kärna ge en sida som läser filer bredvid sig och en enfilsversion med allt inbäddat.
//
// Spec (fälten som börjar med stor bokstav i kommentaren är obligatoriska):
//   typ: "lista"            Typen. Utan den är dokumentet sidor.
//   profil                  redaktionell (förval) eller lifehub.
//   title, eyebrow, rubrik, mark, lede, footer, meta   Som på en sida. rubrik är den synliga rubriken, title HTML-titeln.
//   Data                    Filnamn relativt specen: JSON med en lista av poster, eller en Markdown-fil vars första tabell är posterna
//                           (lib/md-tabell.js). Eller själva listan.
//   id                      Nyckeln som är postens id (förval "id"). Bilden heter <id>.<ext> i bildmapp.
//   bildmapp                Mapp med originalbilder, relativt specen. Utan bildmapp visas inga bilder.
//   Falt                    [{nyckel, rubrik, typ: text|tal|datum|status|lang, enhet, sok, filter, vyer:[...]}]
//                           sok: fältet söks i. filter: fältet blir filterknappar. vyer: bara i dessa vyer (utan: alla).
//   kort                    {rubrik: nyckel, over: nyckel, under: [nycklar], rad: nyckel}  Vad som står på kortet.
//   detalj                  {falt: [nycklar]}  Vad som står i detaljvyn. Utan detalj visas alla fält.
//   flikar                  {falt: nyckel, ordning: [värden]}  Delar listan i flikar efter ett fält.
//   vyer                    {namn: {rubrik, lede}}  Vyer. En vy visar bara fält som har vyn i sin lista, eller ingen lista.
//   sortering               Nyckel att sortera på (förval id).
(function(g,f){if(typeof module==='object'&&module.exports)module.exports=f();else g.SkissLista=f();})(typeof self!=='undefined'?self:this,function(){
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const TYPER=['text','tal','datum','status','lang'];
const PROFILER={redaktionell:{typsnitt:false,ytor:null},lifehub:{typsnitt:true,ytor:['mork','ljus']}};
const FONTER=[['Jost','@fontsource-variable/jost','jost-latin-wght-normal.woff2','300 600'],['Inter','@fontsource/inter','inter-latin-400-normal.woff2','400'],['Inter','@fontsource/inter','inter-latin-600-normal.woff2','600']];
// Specen prövas en gång, med tydliga fel. Ett fält som inte finns i posterna är ett fel, inte en tom kolumn.
function prova(doc,data){
 if(doc.typ!=='lista')throw new Error('lista: typ ska vara "lista"');
 if(!Array.isArray(doc.falt)||!doc.falt.length)throw new Error('lista: falt saknas');
 const idf=doc.id||'id';const nycklar=new Set();
 doc.falt.forEach(f=>{if(!f.nyckel)throw new Error('lista: ett fält saknar nyckel');if(nycklar.has(f.nyckel))throw new Error('lista: fältet '+f.nyckel+' finns två gånger');nycklar.add(f.nyckel);
  if(f.typ&&!TYPER.includes(f.typ))throw new Error('lista: okänd typ '+f.typ+' på fältet '+f.nyckel+' (finns: '+TYPER.join(', ')+')');});
 if(!nycklar.has(idf))throw new Error('lista: id-fältet '+idf+' finns inte bland falt');
 if(!Array.isArray(data))throw new Error('lista: data ska vara en lista av poster');
 const sedda=new Set();data.forEach((p,i)=>{const id=p[idf];if(id==null||id==='')throw new Error('lista: posten på rad '+(i+1)+' saknar '+idf);if(sedda.has(id))throw new Error('lista: id '+id+' finns två gånger');sedda.add(id);});
 const k=doc.kort||{};[k.rubrik,k.over,k.rad,...(k.under||[])].filter(Boolean).forEach(n=>{if(!nycklar.has(n))throw new Error('lista: kort pekar på okänt fält '+n);});
 (doc.detalj&&doc.detalj.falt||[]).forEach(n=>{if(!nycklar.has(n))throw new Error('lista: detalj pekar på okänt fält '+n);});
 if(doc.flikar&&!nycklar.has(doc.flikar.falt))throw new Error('lista: flikar pekar på okänt fält '+doc.flikar.falt);
 const vyer=Object.keys(doc.vyer||{});doc.falt.forEach(f=>(f.vyer||[]).forEach(v=>{if(!vyer.includes(v))throw new Error('lista: fältet '+f.nyckel+' nämner vyn '+v+' som inte finns i vyer');}));
 return idf;}
// En vy ser bara sina fält. Posterna skalas av innan de hamnar i HTML eller i den publika datafilen, så att inget följer med dolt.
// Poster ur en md-tabell är text. Här får de sina typer efter falt: tal blir tal (komma eller punkt), tomt blir tomt.
function typa(doc,data){const typ={};doc.falt.forEach(f=>{typ[f.nyckel]=f.typ||'text';});
 return data.map(p=>{const q={};Object.keys(p).forEach(k=>{let v=p[k];if(typ[k]==='tal'&&typeof v==='string'){const t=v.trim().replace(/\s/g,'').replace(',','.');if(t==='')v='';else if(/^-?\d+(\.\d+)?$/.test(t))v=Number(t);}q[k]=v;});return q;});}
function faltIVy(doc,vy){return doc.falt.filter(f=>!vy||!f.vyer||f.vyer.includes(vy));}
function skalaPoster(doc,data,vy){const beh=new Set(faltIVy(doc,vy).map(f=>f.nyckel));return data.map(p=>Object.fromEntries(Object.entries(p).filter(([k])=>beh.has(k))));}
function profilen(doc){const namn=doc.profil??'redaktionell',pr=PROFILER[namn];if(!pr)throw new Error('Okänd profil: '+namn+' (finns: '+Object.keys(PROFILER).join(', ')+')');return {namn,...pr};}
const fontfaces=R=>FONTER.map(([fam,pkg,fil,vikt])=>`@font-face{font-family:'${fam}';font-weight:${vikt};font-style:normal;src:url(data:font/woff2;base64,${R.typsnitt(pkg,fil)}) format('woff2')}`).join('\n');
// Rubriken med understrykning av mark, som på sidorna.
function rubrik(doc){let t=esc(doc.rubrik||doc.title||'');if(doc.mark){const m=esc(doc.mark);if(!t.includes(m))throw new Error('mark finns inte i rubrik: '+doc.mark);t=t.replace(m,`<span class="mark">${m}</span>`);}return t;}
// opts: {data, vy, bilder, datafil, enfil}. datafil är adressen sidan läser posterna från vid visning (relativt HTML-filen); utan datafil
// används bara den inbäddade kopian. Den inbäddade kopian finns alltid, så att sidan fungerar som enda fil.
function bygg(doc,R,opts){opts=opts||{};const idf=prova(doc,opts.data||[]);const pr=profilen(doc);const vy=opts.vy||null;
 const falt=faltIVy(doc,vy),poster=skalaPoster(doc,opts.data||[],vy);
 const vyn=vy&&doc.vyer&&doc.vyer[vy]||{};
 const beh=new Set(falt.map(f=>f.nyckel));
 // livedata: adressen till källfilen (md eller json) som sidan läser vid varje visning. Bara för en vy som ser alla fält: annars hade
 // den publika sidan hämtat hela källan, med de interna fälten i, och skalningen hade varit en kuliss.
 const allaFalt=falt.length===doc.falt.length;const livedata=opts.livedata&&allaFalt?opts.livedata:null;
 const spec={id:idf,falt,kort:doc.kort||{},detalj:doc.detalj?{falt:(doc.detalj.falt||[]).filter(n=>beh.has(n))}:null,flikar:doc.flikar||null,sortering:doc.sortering||idf,vy,bilder:!!doc.bildmapp,tomt:doc.tomt||'Inget matchar sökningen.',datafil:livedata||opts.datafil||null};
 const bilder=opts.bilder||{};
 const yta=pr.ytor?(doc.yta||pr.ytor[0]):null;
 // lifehub bäddar in sina typsnitt; färgerna och formerna för listan står i lista.css under body[data-profil], så profilens sid-CSS behövs inte här.
 const css=(pr.typsnitt?[fontfaces(R)]:[]).concat(['tokens.css','lista.css'].map(f=>R.css(f))).join('\n');
 const js=v=>JSON.stringify(v).replace(/<\//g,'<\\/');
 return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(vyn.title||doc.title||doc.rubrik||'')}</title>
<style>${css}</style></head>
<body data-profil="${pr.namn}"${yta?` class="yta-${yta}"`:''}>
<main class="wrap">
<div class="topp"><div class="eyebrow">${esc(doc.eyebrow||'')}</div>${doc.meta?`<div class="meta">${esc(doc.meta)}</div>`:''}</div>
<h1>${vyn.rubrik?esc(vyn.rubrik):rubrik(doc)}</h1>
${(vyn.lede||doc.lede)?`<p class="lede">${esc(vyn.lede||doc.lede)}</p>`:''}
<div class="verktyg" role="search"><label class="sok"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="sok" type="search" placeholder="Sök" autocomplete="off" aria-label="Sök"></label><button class="knapp" id="rensa" type="button">Rensa</button></div>
<div id="flikar" class="flikar" role="tablist"></div>
<div id="filter" class="filter"></div>
<div class="rad-status"><span id="antal"></span></div>
<section id="lista" class="grid" aria-live="polite"></section>
<p id="tomt" class="tom" hidden>${esc(spec.tomt)}</p>
${doc.footer?`<footer class="fot">${esc(doc.footer)}</footer>`:''}
</main>
<div id="box" class="box" hidden role="dialog" aria-modal="true"><button class="stang" id="stang" type="button" aria-label="Stäng">×</button><button class="boxnav v" id="forra" type="button" aria-label="Föregående">‹</button><div class="boxinner"><img id="boxbild" alt="" hidden><div class="boxtext"><div class="eyebrow" id="boxover"></div><h2 id="boxrubrik"></h2><dl id="boxfalt"></dl></div></div><button class="boxnav h" id="nasta" type="button" aria-label="Nästa">›</button></div>
<script>window.LISTA_SPEC=${js(spec)};window.LISTA_DATA=${js(poster)};window.LISTA_BILDER=${js(bilder)};</script>
<script>${R.skript('lib/md-tabell.js')}</script>
<script>${R.skript('lib/lista-klient.js')}</script>
</body></html>`;}
return {bygg,prova,typa,faltIVy,skalaPoster,PROFILER:Object.keys(PROFILER),FILER:{css:['tokens.css','lista.css'],skript:['lib/md-tabell.js','lib/lista-klient.js']}};
});
