// Klienten för dokumenttypen lista: sök, filter, flikar och detaljvy. Körs i webbläsaren utan beroenden.
// Läser window.LISTA_SPEC (fälten och hur de visas), window.LISTA_DATA (inbäddad kopia av posterna) och
// window.LISTA_BILDER ({id: {thumb, bild}}). Finns spec.datafil hämtas posterna därifrån först, så att en
// uppdaterad datafil bredvid HTML-filen slår igenom utan att sidan byggs om; går det inte används kopian.
(function(){
'use strict';
var S=window.LISTA_SPEC,B=window.LISTA_BILDER||{},alla=window.LISTA_DATA||[];
var $=function(id){return document.getElementById(id);};
var falt={};S.falt.forEach(function(f){falt[f.nyckel]=f;});
var sokbara=S.falt.filter(function(f){return f.sok;}).map(function(f){return f.nyckel;});
if(!sokbara.length)sokbara=S.falt.map(function(f){return f.nyckel;});
var filterfalt=S.falt.filter(function(f){return f.filter;});
var fmt={
 tal:function(v,f){if(v==null||v==='')return '';var n=Number(v);var s=isNaN(n)?String(v):n.toLocaleString('sv-SE');return f.enhet?s+' '+f.enhet:s;},
 datum:function(v){if(!v)return '';var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v));if(!m)return String(v);var M=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];return 'den '+Number(m[3])+' '+M[Number(m[2])-1]+' '+m[1];},
 status:function(v){return v==null?'':String(v);},
 lang:function(v){return v==null?'':String(v);},
 text:function(v,f){if(v==null||v==='')return '';return f.enhet?String(v)+' '+f.enhet:String(v);}
};
function visa(p,n){var f=falt[n];if(!f)return '';return (fmt[f.typ||'text']||fmt.text)(p[n],f);}
var tillstand={sok:'',flik:null,filter:{},ordning:[],aktiv:[]};
try{var sp=new URLSearchParams(location.search);if(sp.get('q'))tillstand.sok=sp.get('q');}catch(e){}
function norm(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
// När något är skrivet i sökrutan söks alla flikar, inte bara den aktiva (CP 2026-11-24 om inventarierna: "EN bra sök"). Kortet visar då gruppen.
function soker(){return !!tillstand.sok;}
function matchar(p){
 if(!soker()&&S.flikar&&tillstand.flik!=null&&String(p[S.flikar.falt])!==tillstand.flik)return false;
 for(var k in tillstand.filter){if(tillstand.filter[k]&&String(p[k])!==tillstand.filter[k])return false;}
 if(!tillstand.sok)return true;
 var ord=norm(tillstand.sok).split(/\s+/).filter(Boolean),text=norm(sokbara.map(function(n){return p[n];}).join(' '));
 return ord.every(function(o){return text.indexOf(o)>=0;});}
function sortera(l){var k=S.sortering;return l.slice().sort(function(a,b){var x=a[k],y=b[k];var nx=Number(x),ny=Number(y);if(!isNaN(nx)&&!isNaN(ny)&&x!==''&&y!=='')return nx-ny;return String(x==null?'':x).localeCompare(String(y==null?'':y),'sv');});}
function kort(p){var id=p[S.id],b=B[id]||{},k=S.kort;var el=document.createElement('article');el.className='card';el.tabIndex=0;el.setAttribute('data-id',id);
 var h='';
 if(S.bilder){h+=b.thumb?'<img class="bild" loading="lazy" src="'+b.thumb+'" alt="">':'<div class="bild saknas"><span>Bild saknas</span></div>';}
 h+='<div class="inner">';
 var over=k.over?visa(p,k.over):'';if(soker()&&S.flikar)over=(over?over+' · ':'')+String(p[S.flikar.falt]);
 if(over)h+='<div class="over">'+esc(over)+'</div>';
 h+='<h3 class="titel">'+esc(k.rubrik?visa(p,k.rubrik):String(id))+'</h3>';
 if(k.under&&k.under.length)h+='<p class="besk">'+k.under.map(function(n){return esc(visa(p,n));}).filter(Boolean).join(' · ')+'</p>';
 if(k.rad)h+='<div class="radfalt '+(falt[k.rad].typ==='status'?'status-'+norm(p[k.rad]).replace(/[^a-z0-9]+/g,'-'):'')+'">'+esc(visa(p,k.rad))+'</div>';
 h+='</div>';el.innerHTML=h;return el;}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function rita(){
 var l=sortera(alla.filter(matchar));tillstand.aktiv=l;
 var g=$('lista');g.innerHTML='';var frag=document.createDocumentFragment();l.forEach(function(p){frag.appendChild(kort(p));});g.appendChild(frag);
 $('tomt').hidden=l.length>0;$('antal').textContent=l.length+' av '+alla.filter(function(p){return soker()||!S.flikar||tillstand.flik==null||String(p[S.flikar.falt])===tillstand.flik;}).length+(soker()&&S.flikar?', alla flikar':'');
 ritaFilter();}
function knapp(text,antal,tryckt,fn){var b=document.createElement('button');b.type='button';b.className='chip';b.setAttribute('aria-pressed',tryckt?'true':'false');b.innerHTML=esc(text)+(antal!=null?' <small>'+antal+'</small>':'');b.addEventListener('click',fn);return b;}
function ritaFlikar(){var w=$('flikar');w.innerHTML='';if(!S.flikar){w.hidden=true;return;}
 var varden={};alla.forEach(function(p){var v=String(p[S.flikar.falt]);varden[v]=(varden[v]||0)+1;});
 var ordning=(S.flikar.ordning||[]).filter(function(v){return varden[v];}).concat(Object.keys(varden).filter(function(v){return (S.flikar.ordning||[]).indexOf(v)<0;}).sort());
 if(tillstand.flik==null)tillstand.flik=ordning[0];
 ordning.forEach(function(v){var b=knapp(v,varden[v],tillstand.flik===v,function(){tillstand.flik=v;tillstand.filter={};rita();ritaFlikar();});b.className='flik';b.setAttribute('role','tab');b.setAttribute('aria-selected',tillstand.flik===v?'true':'false');w.appendChild(b);});}
function ritaFilter(){var w=$('filter');w.innerHTML='';if(!filterfalt.length){w.hidden=true;return;}
 var bas=alla.filter(function(p){return !S.flikar||tillstand.flik==null||String(p[S.flikar.falt])===tillstand.flik;});
 filterfalt.forEach(function(f){var varden={};bas.forEach(function(p){var v=p[f.nyckel];if(v==null||v==='')return;v=String(v);varden[v]=(varden[v]||0)+1;});
  var nycklar=Object.keys(varden);if(nycklar.length<2)return;
  var grupp=document.createElement('div');grupp.className='chips';var r=document.createElement('span');r.className='chips-r';r.textContent=f.rubrik;grupp.appendChild(r);
  grupp.appendChild(knapp('Alla',null,!tillstand.filter[f.nyckel],function(){delete tillstand.filter[f.nyckel];rita();}));
  nycklar.sort(function(a,b){return a.localeCompare(b,'sv',{numeric:true});}).forEach(function(v){grupp.appendChild(knapp(v,varden[v],tillstand.filter[f.nyckel]===v,function(){tillstand.filter[f.nyckel]=v;rita();}));});
  w.appendChild(grupp);});}
// Detaljvyn: bild stor och alla fält i detalj, eller alla fält i vyn.
var oppenIx=-1;
function oppna(id){var ix=-1;tillstand.aktiv.forEach(function(p,i){if(String(p[S.id])===String(id))ix=i;});if(ix<0)return;oppenIx=ix;var p=tillstand.aktiv[ix],b=B[p[S.id]]||{};
 var img=$('boxbild');if(S.bilder&&(b.bild||b.thumb)){img.src=b.bild||b.thumb;img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}
 $('boxover').textContent=S.kort.over?visa(p,S.kort.over):'';$('boxrubrik').textContent=S.kort.rubrik?visa(p,S.kort.rubrik):String(p[S.id]);
 var namn=(S.detalj&&S.detalj.falt)||S.falt.map(function(f){return f.nyckel;});var dl=$('boxfalt');dl.innerHTML='';
 namn.forEach(function(n){if(!falt[n])return;var v=visa(p,n);if(!v)return;var dt=document.createElement('dt');dt.textContent=falt[n].rubrik||n;var dd=document.createElement('dd');dd.textContent=v;dl.appendChild(dt);dl.appendChild(dd);});
 var box=$('box');box.hidden=false;document.body.classList.add('box-oppen');$('stang').focus();
 try{history.replaceState(null,'','#'+encodeURIComponent(p[S.id]));}catch(e){}}
function stang(){$('box').hidden=true;document.body.classList.remove('box-oppen');oppenIx=-1;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
function stega(d){if(oppenIx<0)return;var n=(oppenIx+d+tillstand.aktiv.length)%tillstand.aktiv.length;oppna(tillstand.aktiv[n][S.id]);}
$('lista').addEventListener('click',function(e){var k=e.target.closest('.card');if(k)oppna(k.getAttribute('data-id'));});
$('lista').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){var k=e.target.closest('.card');if(k){e.preventDefault();oppna(k.getAttribute('data-id'));}}});
$('stang').addEventListener('click',stang);$('forra').addEventListener('click',function(){stega(-1);});$('nasta').addEventListener('click',function(){stega(1);});
$('box').addEventListener('click',function(e){if(e.target===$('box'))stang();});
document.addEventListener('keydown',function(e){if($('box').hidden)return;if(e.key==='Escape')stang();else if(e.key==='ArrowLeft')stega(-1);else if(e.key==='ArrowRight')stega(1);});
var sok=$('sok');sok.value=tillstand.sok;var t;sok.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){tillstand.sok=sok.value.trim();rita();},80);});
$('rensa').addEventListener('click',function(){sok.value='';tillstand.sok='';tillstand.filter={};rita();sok.focus();});
function start(){ritaFlikar();rita();var h=decodeURIComponent((location.hash||'').slice(1));if(h){tillstand.flik=null;var p=alla.filter(function(x){return String(x[S.id])===h;})[0];if(p&&S.flikar){tillstand.flik=String(p[S.flikar.falt]);ritaFlikar();rita();}if(p)oppna(h);}}
// Datafilen bredvid sidan vinner över den inbäddade kopian, när den går att läsa.
function typa(d){var typ={};S.falt.forEach(function(f){typ[f.nyckel]=f.typ||'text';});return d.map(function(p){var q={};Object.keys(p).forEach(function(k){var v=p[k];if(typ[k]==='tal'&&typeof v==='string'){var t=v.trim().replace(/\s/g,'').replace(',','.');if(t==='')v='';else if(/^-?\d+(\.\d+)?$/.test(t))v=Number(t);}q[k]=v;});return q;});}
if(S.datafil&&typeof fetch==='function'&&location.protocol!=='file:'){fetch(S.datafil,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return /\.md$/i.test(S.datafil)?r.text().then(function(t){return window.SkissMdTabell.las(t);}):r.json();}).then(function(d){if(Array.isArray(d)&&d.length){alla=typa(d);}start();}).catch(function(){start();});}
else start();
})();
