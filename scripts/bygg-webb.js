#!/usr/bin/env node
// Bygger dist/skiss-webb.js: ritarens kärna (lib/bygg.js) med stilarna, typsnitten och skripten i samma fil, så att en webbsida kan rita
// en spec utan server och utan nät (cllp/lifehub.app#989). `node scripts/bygg-webb.js` skriver filen, `--prova` säger bara om den är aktuell.
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const {FILER}=require('../lib/bygg');const {nodresurser}=require('../lib/build-html');
const r=nodresurser(ROOT);
const C=Object.fromEntries(FILER.css.map(f=>[f,r.css(f)])),S=Object.fromEntries(FILER.skript.map(f=>[f,r.skript(f)]));
const T=Object.fromEntries(FILER.typsnitt.map(([pkg,fil])=>[pkg+'/'+fil,r.typsnitt(pkg,fil)]));
const version=require('../package.json').version;
// ⛔ </script> får inte stå ordagrant i paketet: en sida som lägger paketet i en <script>-tagg hade fått taggen stängd mitt i.
const js=v=>JSON.stringify(v).replace(/<\//g,'<\\/');
const ut=`/* GENERERAD av scripts/bygg-webb.js ur lib/bygg.js, stilarna, typsnitten och skripten. Ändra aldrig här: kör npm run webb. */
(function(g){"use strict";
// Kärnan ser varken module eller det globala self: den lämnar sig själv i ett lokalt self och läcker inget globalt namn.
const K=(function(module){var self={};
${fs.readFileSync(path.join(ROOT,'lib/bygg.js'),'utf8').replace(/<\/script/g,'<\\/script')}
return self.SkissBygg;})();
const C=${js(C)},S=${js(S)},T=${js(T)};
// Ikoner och bilder ger värden: paketet bär inte alla ikoner. Utan källa är en ikon eller en bild ett fel, aldrig en tom ruta.
function resurser(o){o=o||{};return {
 ikon:n=>{const s=o.ikon?o.ikon(n):null;if(s)return s;throw new Error('Ikon saknas: '+n+' (i webbläsaren ger värden ikonerna med ikon(namn))');},
 bild:(s,MIME)=>{if(o.bild)return o.bild(s,MIME);throw new Error('Bild saknas: '+s+' (i webbläsaren ska bilden vara en data- eller https-adress, eller ges med bild(src))');},
 typsnitt:(pkg,fil)=>T[pkg+'/'+fil],css:f=>C[f],skript:f=>S[f]};}
// Samma HTML som renderaren gör i Node.
function html(spec,o){return K.bygg(spec,resurser(o));}
// Ritar specen i en iframe och kör mätningen, accenterna och QA:n där, som renderaren gör före PNG och PDF. Svarar med QA-rapporten.
function rita(iframe,spec,o){o=o||{};return new Promise((ok,nej)=>{let h;try{h=html(spec,o);}catch(e){nej(e);return;}
 iframe.onload=async()=>{try{const w=iframe.contentWindow;await w.document.fonts.ready;const rapport=w.skissRender(o.seed==null?7:o.seed);
  ok({rapport,sidor:w.document.querySelectorAll('.page').length,fel:rapport.reduce((n,x)=>n+x.errors.length,0)});}catch(e){nej(e);}};
 iframe.srcdoc=h;});}
g.Skiss={html,rita,profiler:K.PROFILER,version:${js(version)}};
})(typeof self!=='undefined'?self:this);
`;
const fil=path.join(ROOT,'dist/skiss-webb.js');
if(process.argv.includes('--prova')){const nu=fs.existsSync(fil)?fs.readFileSync(fil,'utf8'):'';if(nu!==ut){console.error('dist/skiss-webb.js är inte aktuell: kör npm run webb');process.exit(1);}console.log('dist/skiss-webb.js är aktuell');}
else{fs.mkdirSync(path.dirname(fil),{recursive:true});fs.writeFileSync(fil,ut);console.log(fil+' ('+Math.round(ut.length/1024)+' kB)');}
