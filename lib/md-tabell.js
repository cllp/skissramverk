// Läser den första tabellen i en Markdown-fil till en lista av poster, med kolumnrubrikerna som nycklar. Samma kod i Node
// (renderaren) och i webbläsaren (listans klient), så att sidan kan läsa källfilen live. Rader under tabellen med formen
// "## <id>" följt av text blir fältet "not" för den posten, så att längre anteckningar slipper trängas i en cell.
// Tal skrivs med punkt eller komma; typningen görs av den som vet fältens typer (lista.js), här är allt text.
(function(g,f){if(typeof module==='object'&&module.exports)module.exports=f();else g.SkissMdTabell=f();})(typeof self!=='undefined'?self:this,function(){
function cell(s){return s.trim().replace(/\\\|/g,'|');}
function delaRad(r){r=r.trim();if(r.startsWith('|'))r=r.slice(1);if(r.endsWith('|')&&!r.endsWith('\\|'))r=r.slice(0,-1);
 const ut=[];let nu='';for(let i=0;i<r.length;i++){const c=r[i];if(c==='\\'&&r[i+1]==='|'){nu+='|';i++;}else if(c==='|'){ut.push(nu);nu='';}else nu+=c;}ut.push(nu);return ut.map(x=>x.trim());}
const arSkiljerad=r=>/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(r);
function las(text){const rader=String(text).replace(/\r\n?/g,'\n').split('\n');let i=0;
 while(i<rader.length&&!(rader[i].includes('|')&&i+1<rader.length&&arSkiljerad(rader[i+1])))i++;
 if(i>=rader.length)throw new Error('md-tabell: ingen tabell hittades (en rubrikrad med | följd av en rad med ---)');
 const huvud=delaRad(rader[i]).map(h=>h.trim());if(huvud.some(h=>!h))throw new Error('md-tabell: en kolumn saknar rubrik');
 const dubbla=huvud.filter((h,k)=>huvud.indexOf(h)!==k);if(dubbla.length)throw new Error('md-tabell: kolumnen '+dubbla[0]+' finns två gånger');
 const poster=[];i+=2;
 for(;i<rader.length;i++){const r=rader[i];if(!r.trim())break;if(!r.includes('|'))break;const c=delaRad(r);
  if(c.length!==huvud.length)throw new Error('md-tabell: rad '+(i+1)+' har '+c.length+' kolumner, tabellen har '+huvud.length);
  const p={};huvud.forEach((h,k)=>{p[h]=c[k];});poster.push(p);}
 // Anteckningar under tabellen: "## <id>" och stycket efter, tills nästa rubrik.
 const idn=huvud[0];let aktiv=null,stycke=[];const spara=()=>{if(aktiv){const p=poster.find(x=>x[idn]===aktiv);if(!p)throw new Error("md-tabell: anteckningen \"## "+aktiv+"\" pekar på ett id som inte finns i tabellen");const t=stycke.join('\n').trim();if(t)p.not=(p.not?p.not+' ':'')+t;}aktiv=null;stycke=[];};
 for(;i<rader.length;i++){const r=rader[i];const m=/^##\s+(.+?)\s*$/.exec(r);if(m){spara();aktiv=m[1];continue;}if(/^#\s/.test(r)){spara();continue;}if(aktiv)stycke.push(r);}
 spara();return poster;}
// Skriver en tabell, för den som vill gå från JSON till md en gång (flytten). Lodstreck i celler skyddas.
function skriv(poster,kolumner){const rad=c=>'| '+c.map(x=>String(x==null?'':x).replace(/\|/g,'\\|').replace(/\r?\n/g,' ')).join(' | ')+' |';
 return [rad(kolumner),'|'+kolumner.map(()=>'---').join('|')+'|',...poster.map(p=>rad(kolumner.map(k=>p[k])))].join('\n')+'\n';}
return {las,skriv};
});
