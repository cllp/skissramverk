// Spec (JSON/YAML-objekt) till en HTML-sträng, i Node. Kärnan står i lib/bygg.js och är samma kod som körs i webbläsaren (dist/skiss-webb.js).
// Här finns bara det som läser filer: ikonerna ur lucide-static, bilderna ur specens mapp, typsnitten, stilarna och skripten.
const fs=require('fs'),path=require('path');const {bygg}=require('./bygg');
const ROOT=path.join(__dirname,'..');
// Ikonerna hittas via require.resolve, så att det fungerar även med npx där beroendena ligger utanför paketet.
const ICONS=path.join(path.dirname(require.resolve('lucide-static/package.json')),'icons');
function nodresurser(base){const BASE=base||process.cwd();return {
 ikon:n=>{const f=path.join(ICONS,n+'.svg');if(!fs.existsSync(f))throw new Error('Ikon saknas i lucide-static: '+n);return fs.readFileSync(f,'utf8');},
 // Sökvägen räknas från specens mapp.
 bild:(s,MIME)=>{const f=path.resolve(BASE,s);if(!fs.existsSync(f))throw new Error('Bild saknas: '+f);const m=MIME[path.extname(f).slice(1).toLowerCase()];if(!m)throw new Error('Okänt bildformat: '+f);
  return 'data:'+m+';base64,'+fs.readFileSync(f).toString('base64');},
 typsnitt:(pkg,fil)=>fs.readFileSync(path.join(path.dirname(require.resolve(pkg+'/package.json')),'files',fil)).toString('base64'),
 css:f=>fs.readFileSync(path.join(ROOT,f),'utf8'),
 skript:f=>fs.readFileSync(path.join(ROOT,f),'utf8'),
};}
module.exports=function build(doc,base){return bygg(doc,nodresurser(base));};
module.exports.nodresurser=nodresurser;
