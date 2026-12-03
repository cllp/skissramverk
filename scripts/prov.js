#!/usr/bin/env node
// Proven för att samma kod ritar i Node och i webbläsaren (cllp/lifehub.app#989).
// 1. dist/skiss-webb.js är byggd ur nuvarande källor.
// 2. Paketet ger byte för byte samma HTML som renderaren i Node, för varje exempel.
// 3. I en riktig webbläsare ritar paketet ett exempel i en iframe, och QA säger inga fel.
const fs=require('fs'),path=require('path'),vm=require('vm'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..');const build=require('../lib/build-html');
let fel=0;const prov=(namn,ok,mer)=>{console.log((ok?'ok   ':'FEL  ')+namn+(mer?' ('+mer+')':''));if(!ok)fel++;};
try{execFileSync(process.execPath,[path.join(__dirname,'bygg-webb.js'),'--prova'],{stdio:'pipe'});prov('dist/skiss-webb.js är aktuell',true);}
catch(e){prov('dist/skiss-webb.js är aktuell',false,'kör npm run webb');}
const paket=fs.readFileSync(path.join(ROOT,'dist/skiss-webb.js'),'utf8');
prov('paketet går att lägga i en <script>-tagg (ingen </script> i texten)',!/<\/script/i.test(paket));
const ctx={self:{}};vm.runInNewContext(paket,ctx);const Skiss=ctx.self.Skiss;
const ex=fs.readdirSync(path.join(ROOT,'examples')).filter(f=>f.endsWith('.json'));
for(const f of ex){const spec=JSON.parse(fs.readFileSync(path.join(ROOT,'examples',f),'utf8'));if(!Array.isArray(spec.pages))continue;/* listor och datafiler prövas för sig nedan */const nod=build(spec,path.join(ROOT,'examples'));
 const r=build.nodresurser(path.join(ROOT,'examples'));const webb=Skiss.html(spec,{ikon:r.ikon,bild:r.bild});
 prov('samma HTML i Node och i paketet: '+f,webb===nod);}
// Dokumenttypen lista: exemplet renderas med QA i webbläsaren, och den publika vyn bär inte de interna fälten.
try{const ut=execFileSync(process.execPath,[path.join(ROOT,'render.js'),path.join(ROOT,'examples/exempel-lista.json'),path.join(ROOT,'out-prov-lista')],{stdio:'pipe'}).toString();
 prov('lista: exempel-lista renderas med QA: inga fel',/QA: inga fel/.test(ut));
 const pub=fs.readFileSync(path.join(ROOT,'out-prov-lista/exempel-lista-publik-enfil.html'),'utf8');prov('lista: den publika vyn bär inte fältet hyresgast',!/hyresgast/.test(pub));
 fs.rmSync(path.join(ROOT,'out-prov-lista'),{recursive:true,force:true});}
catch(e){prov('lista: exempel-lista renderas',false,String(e.stdout||e.message).slice(-200));}
// md-tabellen: tal typas, anteckningar under tabellen hamnar på rätt post, fel kolumnantal är ett fel, och --vy/--namn/--livedata gör det de ska.
{const MD=require('../lib/md-tabell');const L=require('../lib/lista');
 const spec=JSON.parse(fs.readFileSync(path.join(ROOT,'examples/exempel-lista.json'),'utf8'));const rader=MD.las(fs.readFileSync(path.join(ROOT,'examples/exempel-lista-data.md'),'utf8'));
 const typade=L.typa(spec,rader);prov('md: yta blir ett tal',typade[0].yta===32.5,String(typade[0].yta));prov('md: anteckningen under tabellen når posten',/slipades/.test(typade[0].not));
 let fel='';try{MD.las('| a | b |\n|---|---|\n| 1 |\n');}catch(e){fel=e.message;}prov('md: fel antal kolumner är ett fel',/kolumner/.test(fel),fel);
 try{const ut=path.join(ROOT,'out-prov-md');execFileSync(process.execPath,[path.join(ROOT,'render.js'),path.join(ROOT,'examples/exempel-lista.json'),ut,'--vy','intern','--namn','index','--livedata','../exempel-lista-data.md'],{stdio:'pipe'});
  const h=fs.readFileSync(path.join(ut,'index.html'),'utf8');prov('md: --vy intern --namn index ger index.html som läser källfilen live',/"datafil":"\.\.\/exempel-lista-data\.md"/.test(h));
  const ut2=path.join(ROOT,'out-prov-md2');execFileSync(process.execPath,[path.join(ROOT,'render.js'),path.join(ROOT,'examples/exempel-lista.json'),ut2,'--vy','publik','--namn','index','--livedata','../exempel-lista-data.md'],{stdio:'pipe'});
  const h2=fs.readFileSync(path.join(ut2,'index.html'),'utf8');prov('md: den publika vyn läser aldrig källfilen live',!/exempel-lista-data\.md/.test(h2)&&/"datafil":"index\.json"/.test(h2));
  fs.rmSync(ut,{recursive:true,force:true});fs.rmSync(ut2,{recursive:true,force:true});}
 catch(e){prov('md: rendering med flaggor',false,String(e.stderr||e.message).slice(-300));}}
let kastade=false;try{Skiss.html({profil:'lifehub',pages:[{title:'x',blocks:[{type:'cards',items:[{title:'a',icon:'house'}]}]}]});}catch(e){kastade=/Ikon saknas: house/.test(e.message);}
prov('en ikon utan källa är ett fel, inte en tom ruta',kastade);
(async()=>{
 const CHROME=process.env.CHROME_PATH||['/usr/bin/google-chrome','/opt/pw-browsers/chromium','/usr/bin/chromium','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync);
 if(!CHROME){prov('ritar i webbläsaren',false,'ingen Chrome hittad, ange CHROME_PATH');}
 else{const {chromium}=require('playwright-core');const b=await chromium.launch({executablePath:CHROME,args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1700,height:1200}});
  await p.setContent('<!doctype html><meta charset="utf-8"><iframe id="f" style="width:1620px;height:1200px;border:0"></iframe>');
  await p.addScriptTag({content:paket});
  const spec=JSON.parse(fs.readFileSync(path.join(ROOT,'examples/exempel-lifehub.json'),'utf8'));
  const svar=await p.evaluate(async s=>{return Skiss.rita(document.getElementById('f'),s,{ikon:n=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>'}).then(x=>({sidor:x.sidor,fel:x.fel,detaljer:x.rapport.flatMap(r=>r.errors)}));},spec);
  prov('ritar exempel-lifehub i en iframe i webbläsaren',svar.sidor===spec.pages.length,svar.sidor+' sidor');
  prov('QA i webbläsaren: inga fel',svar.fel===0,svar.detaljer.slice(0,3).join('; '));
  await b.close();}
 console.log(fel?fel+' prov föll':'Alla prov gick igenom');process.exit(fel?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
