/* Onglet « Feux » du journal : phares, feux et balises sur une carte à part des mouillages, commune à tous les bateaux.
   Données : feux-donnees.js (window.JDB_FEUX) et feux-cote.js (window.JDB_FEUX_COTE, la terre), fabriqués par interface/feux/.
   La page fournit window.jdb : mouLeaf (Leaflet), mouPos (dernière position). */
{
const E=window.JDB_FEUX,hote=document.getElementById('feux-hote'),$=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fr=(v,d=1)=>(+v).toFixed(d).replace(/\.0+$/,'').replace('.',',');
const C={R:'#ff4238',V:'#22d877',B:'#fff7d6',J:'#ffc21a'},NOM={R:['rouge','rouges'],V:['vert','verts'],B:['blanc','blancs'],J:['jaune','jaunes']};
const LETTRE={R:'R',V:'G',B:'W',J:'Y'};
const T={N:['Cardinale nord','Passe au nord.'],E:['Cardinale est',"Passe à l'est."],S:['Cardinale sud','Passe au sud.'],O:['Cardinale ouest',"Passe à l'ouest."],
 bab:['Marque bâbord','En venant du large, laisse-la à bâbord.'],tri:['Marque tribord','En venant du large, laisse-la à tribord.'],
 ptri:['Chenal préféré à tribord','Pour le chenal principal, laisse-la à bâbord.'],pbab:['Chenal préféré à bâbord','Pour le chenal principal, laisse-la à tribord.'],
 isole:['Danger isolé',"Le danger est dessous, l'eau est saine autour."],saines:['Eaux saines','Tu peux passer des deux côtés.'],spec:['Marque spéciale','Zone particulière : regarde la carte.'],feu:['Feu à terre','']};
const ordre=e=>Math.max(0,...(e.f||[]).map(f=>f.m||1)),nom=e=>e.n[0]==='~'?(e.t==='feu'?'Feu':T[e.t][0])+', '+e.n.slice(1):e.n;

/* ---------- caractère : notation de la carte, phrase, rythme ---------- */
const memes=e=>e.f.every(f=>f.k===e.f[0].k&&f.p===e.f[0].p);
function carte(e){if(!e.f)return 'Sans feu';const l=memes(e)?[{...e.f[0],c:[...'WRGY'].filter(x=>e.f.some(f=>LETTRE[f.c]===x)).join(''),m:Math.max(...e.f.map(f=>f.m||0)),mi:Math.min(...e.f.map(f=>f.m||0))}]:e.f.map(f=>({...f,c:LETTRE[f.c],mi:f.m}));
 return l.map(f=>[f.k,f.c,f.p&&!/^V?Q$/.test(f.k)?f.p+'s':'',f.h?f.h+'m':'',f.m?f.m+(f.mi&&f.mi<f.m?'/'+f.mi:'')+'M':''].filter(Boolean).join(' ')).join(' / ')}
const nb=f=>((f.k.match(/\(([\d+]+)\)/)||[0,'1'])[1]).split('+').reduce((a,x)=>a+ +x,0);
function phrase(f,cs=[f.c]){const n=nb(f),[un,pl]=[0,1].map(i=>cs.map(c=>NOM[c][i]).join(' ou ')),per=f.p?` toutes les ${fr(f.p)} s`:'',b=f.k.replace(/\(.*?\)/,'');
 if(b==='F')return `Feu fixe ${un}`;if(b==='Mo')return `Signal morse ${f.k.slice(3,-1)} ${un}${per}`;if(b==='Iso')return `Isophase ${un} : autant de lumière que de nuit${f.p?`, cycle de ${fr(f.p)} s`:''}`;
 if(b==='Oc')return `${n>1?n+' occultations':'Une occultation'}, feu ${un}${per}`;
 if(b==='Q+LFl'||b==='VQ+LFl')return `${n} scintillements et un éclat long, ${pl}${per}`;
 if(b==='Q'||b==='VQ')return n>1?`${n} scintillements ${b==='VQ'?'rapides ':''}${pl}${f.p>1?per:', en continu'}`:`Scintillant ${b==='VQ'?'rapide ':''}${un}, en continu`;
 return n>1?`${f.k.includes('+')?f.k.replace(/.*\(|\)/g,'').replace('+',' plus '):n} éclats ${pl}${per}`:`Un éclat ${un}${per}`}
const MORSE={U:'..-',A:'.-',D:'-..',K:'-.-',B:'-...'};
function rythme(f){if(f.q)return f.q;const n=nb(f),b=f.k.replace(/\(.*?\)/,''),rep=(on,off,fin)=>{const s=[];for(let i=0;i<n;i++)s.push([1,on],[0,off]);const r=(f.p||0)-n*(on+off)-(fin?2:0);if(fin)s.push([1,2]);if(r>0)s.push([0,r]);return s};
 if(b==='F')return[[1,1]];if(b==='Iso')return[[1,(f.p||4)/2],[0,(f.p||4)/2]];if(b==='Oc'){const o=(f.p||6)-2*n+1;return[[1,Math.max(1,o)],...Array(n*2-1).fill(0).map((_,i)=>[i%2,1])]}
 if(b==='Mo'){const s=[...(MORSE[f.k.slice(3,-1)]||'-')].flatMap(c=>[[1,c==='.'?.5:1.5],[0,.5]]);s.push([0,Math.max(2,(f.p||15)-s.reduce((a,x)=>a+x[1],0))]);return s}
 {const g=(f.k.match(/\((\d+)\+(\d+)\)/)||[]).slice(1).map(Number);if(g[0]&&f.p){const u=f.p/(2*n+5),s=[];g.forEach((k,j)=>{for(let i=0;i<k;i++)s.push([1,u],[0,i===k-1&&!j?3*u:u])});s.push([0,f.p-s.reduce((a,x)=>a+x[1],0)]);return s}}
 if(b[0]==='V')return rep(.2,.3,b.includes('LFl'));if(b[0]==='Q')return rep(.4,.6,b.includes('LFl'));
 return f.p?rep(Math.min(1,f.p/(n*2+1)),Math.min(1.5,f.p/(n*2+1))):[[1,1],[0,2]]}
const duree=s=>s.reduce((a,x)=>a+x[1],0),allume=(s,t)=>{let r=t%duree(s);for(const x of s){if(r<x[1])return x[0];r-=x[1]}return 0};
function bande(f){const s=rythme(f),fen=Math.max(15,f.p||0);let t=0,h='';while(t<fen)for(const[a,d]of s){if(a&&t<fen)h+=`<rect x="${t}" width="${Math.min(d,fen-t)}" height="1" fill="${C[f.c]}"/>`;t+=d}
 return `<svg class="fx-b" viewBox="0 0 ${fen} 1" preserveAspectRatio="none" aria-hidden="true">${h}</svg><span class="hint">Sur ${fen} secondes</span>`}

/* ---------- secteurs : azimuts relevés du large, donc à retourner pour les dessiner depuis le feu ---------- */
const dansSect=(f,az)=>!f.s||((az-f.s[0]+360)%360)<((f.s[1]-f.s[0]+360)%360||360);
const pol=(c,r,az)=>{const a=(az-90)*Math.PI/180;return[(c+r*Math.cos(a)).toFixed(1),(c+r*Math.sin(a)).toFixed(1)]};
function arcs(e,c,r,ep){return e.f.map(f=>{if(!f.s)return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${C[f.c]}" stroke-width="${ep}"/>`;
 const a=f.s[0]+180,b=f.s[1]+180,o=(b-a+360)%360,[x1,y1]=pol(c,r,a),[x2,y2]=pol(c,r,b);
 return `<path d="M${c} ${c}L${x1} ${y1}M${c} ${c}L${x2} ${y2}" stroke="#9db4cf" stroke-width="1" stroke-dasharray="4 4"/><path d="M${x1} ${y1}A${r} ${r} 0 ${o>180?1:0} 1 ${x2} ${y2}" fill="none" stroke="${C[f.c]}" stroke-width="${ep}"/>`}).join('')}

/* ---------- symboles ---------- */
const N='#0b0f14',J='#ffce1f',R='#e2352b',V='#12a355';
const tri=(y,haut)=>haut?`<path d="M6 ${y+4}h8l-4-5z"/>`:`<path d="M6 ${y-1}h8l-4 5z"/>`;
const CARD={N:[[N,J],1,1],E:[[N,J,N],1,0],S:[[J,N],0,0],O:[[J,N,J],0,1]};
function marque(e){const t=e.t,b=(l,x=7,w=6)=>l.map((c,i)=>`<rect x="${x}" y="${11+i*12/l.length}" width="${w}" height="${12/l.length}" fill="${c}"/>`).join('');
 const s=CARD[t]?`<g fill="#fff">${tri(1,CARD[t][1])}${tri(6,CARD[t][2])}</g>${b(CARD[t][0])}`:t==='bab'||t==='ptri'?b(t==='bab'?[R]:[R,V,R],5,10):t==='tri'||t==='pbab'?`<path d="M10 9l6 14H4z" fill="${V}"/>${t==='pbab'?`<path d="M7.5 15h5l1.5 4H6z" fill="${R}"/>`:''}`
 :t==='isole'?`<g fill="#fff"><circle cx="10" cy="3" r="2.6"/><circle cx="10" cy="8.4" r="2.6"/></g>${b([N,R,N])}`:t==='saines'?`<circle cx="10" cy="6" r="2.6" fill="${R}"/><circle cx="10" cy="17" r="6" fill="#fff"/><path d="M10 11v12M6 13v8M14 13v8" stroke="${R}" stroke-width="2"/>`
 :t==='spec'?`<path d="M6 3l8 7M14 3l-8 7" stroke="${J}" stroke-width="2.4"/><rect x="5" y="12" width="10" height="11" fill="${J}"/>`:`<path d="M8 8h4l2 15H6z" fill="#dfe7f0"/><rect x="7" y="4" width="6" height="4" fill="#dfe7f0"/>`;
 return `<svg viewBox="0 0 20 24" width="20" height="24" aria-hidden="true"><g stroke="#e8eef6" stroke-width=".6">${s}</g></svg>`}
const coul=e=>[...new Set((e.f||[]).map(f=>f.c))];
function point(e,on){const r=(ordre(e)>=15?9:ordre(e)>=7?7:5.5)+(on?3:0),fx=x=>on?` data-fx="${clign.findIndex(f=>f.c===x)}"`:'',c=coul(e),d=26,k=2*Math.PI*r/c.length;
 return `<svg viewBox="0 0 ${d*2} ${d*2}" width="${d*2}" height="${d*2}" aria-hidden="true"><circle${fx(c[0])} cx="${d}" cy="${d}" r="${on?25:r*2}" fill="${C[c[0]]}" opacity="${on?.4:.25}"/>${c.length>1?c.map((x,i)=>`<path d="M${d} ${d}L${pol(d,r,i*360/c.length).join(' ')}A${r} ${r} 0 0 1 ${pol(d,r,(i+1)*360/c.length).join(' ')}Z"${fx(x)} fill="${C[x]}"/>`).join(''):`<circle${fx(c[0])} cx="${d}" cy="${d}" r="${r}" fill="${C[c[0]]}"/>`}<circle cx="${d}" cy="${d}" r="${r}" fill="none" stroke="#04101d" stroke-width="1.5"/>${on?`<circle cx="${d}" cy="${d}" r="${r+6}" fill="none" stroke="#f26a1b" stroke-width="3"/>`:''}</svg>`}

/* ---------- page ---------- */
const css=document.createElement('style');css.textContent=`#fx-carte{height:min(62vh,560px);border-radius:12px;background:#0a1d33;z-index:0;font:inherit;border:1px solid var(--line)}#fx-carte .leaflet-bar a{width:44px;height:44px;line-height:44px;color:#0c1a2e}
#fx-carte .fx-m{display:grid;grid-template:100%/100%;place-items:center;width:100%;height:100%}#fx-carte .fx-m svg{grid-area:1/1}
#fx-carte .fx-t{position:absolute;top:calc(50% + 11px);left:50%;transform:translateX(-50%);white-space:nowrap;text-align:center;color:#fff;font:600 12px/1.15 Barlow,system-ui,sans-serif;text-shadow:0 0 3px #04101d,0 0 3px #04101d,0 0 4px #04101d;pointer-events:none}
#fx-carte .fx-v{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#93a7bd;font:italic 600 13px/1 Barlow,system-ui,sans-serif}
.fx-b{display:block;width:100%;height:14px;border-radius:3px;background:#02060c;margin:6px 0 2px}.fx-l{padding:10px 0;border-top:1px solid var(--line)}.fx-n{display:block;width:100%;height:auto;border-radius:10px;margin:8px 0;background:#02060c}#fx-trouve button{display:block;width:100%;text-align:left;margin:6px 0 0;min-height:44px;padding:8px 12px;font-weight:600}#fx-trouve small{display:block;font-weight:400;opacity:.8}#fx-carte canvas{pointer-events:none}
#fx-fiche .fx-k{font:700 22px/1.15 "Barlow Condensed",Barlow,sans-serif;margin:2px 0 6px}#fx-fiche p{margin:4px 0}.fx-s{display:block;width:180px;margin:10px auto 4px;background:#0a1d33;border-radius:50%}`;
document.head.append(css);
hote.innerHTML=`<h2>Feux et balises</h2><p class="hint" style="margin:0 0 8px">Touche un feu : il s'anime avec son vrai rythme et sa portée se dessine sur la carte. Zoome pour voir les petites marques.</p>
<div class="seg" id="fx-zones" style="margin:0 0 8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none"></div><div id="fx-carte" role="application" aria-label="Carte des feux et balises"></div>
<p class="hint" id="fx-nb" aria-live="polite" style="margin:6px 0 0"></p>
<div class="card" id="fx-fiche"></div>
<label for="fx-cherche" style="margin-top:10px">Chercher par nom ou par caractère</label><input id="fx-cherche" type="search" autocomplete="off" placeholder="Porquerolles, ou Fl(2) 10s"><div id="fx-trouve" aria-live="polite"></div>
<p class="hint">Balisage du SHOM (data.shom.fr), relevé le 30 décembre 2026, de Cerbère à Menton et toute la Corse. Quand le SHOM ne donne pas de nom, la page indique le lieu le plus proche. Fornells vient d'OpenSeaMap, qui n'est pas officiel et ne donne pas le feu vert de la digue, seulement signalé : vérifie dans le livre des feux espagnol. Un feu peut être éteint ou changé depuis : regarde les avis aux navigateurs. Les feux d'obstacle aérien et les bouées d'amarrage ne sont pas montrés. Terre : contributeurs OpenStreetMap.</p>`;
const ZONES=[['Toute la côte',[[41.3,3.0],[43.8,9.6]]],['Roussillon',[[42.42,2.98],[42.92,3.2]]],['Narbonne à Sète',[[42.95,3.0],[43.45,3.8]]],['Sète à la Camargue',[[43.3,3.65],[43.6,4.65]]],['Fos et Berre',[[43.3,4.6],[43.56,5.2]]],['Côte Bleue',[[43.30,5.03],[43.37,5.32]]],['Rade de Marseille',[[43.195,5.22],[43.365,5.39]]],['Calanques',[[43.165,5.31],[43.225,5.56]]],['Cassis à La Ciotat',[[43.14,5.51],[43.22,5.70]]],['Bandol à Toulon',[[43.02,5.7],[43.18,6.05]]],['Hyères et îles',[[42.96,6.0],[43.15,6.52]]],['Saint-Tropez',[[43.12,6.4],[43.45,6.95]]],['Cannes à Menton',[[43.45,6.85],[43.79,7.53]]],['Corse, tout',[[41.33,8.5],[43.05,9.6]]],['Cap Corse, Bastia',[[42.55,9.2],[43.04,9.6]]],['Balagne, Calvi',[[42.33,8.52],[42.75,9.3]]],['Ajaccio, Propriano',[[41.6,8.5],[42.3,8.95]]],['Bonifacio, Porto-Vecchio',[[41.32,8.75],[41.75,9.45]]],['Fornells',[[40.04,4.075],[40.1,4.15]]]];
const VILLES=[["Perpignan",42.699,2.895,1],["Marseille",43.297,5.37,1],["Toulon",43.12,5.933,1],["Nice",43.696,7.271,1],["Bastia",42.702,9.452,1],["Ajaccio",41.919,8.739,1],["Calvi",42.568,8.757,1],["Bonifacio",41.387,9.156,1],["Porto-Vecchio",41.591,9.279,1],["Sète",43.402,3.696,1],["Saint-Tropez",43.273,6.64,1],["Cannes",43.551,7.013,1],["Banyuls-sur-Mer",42.481,3.13],["Port-Vendres",42.52,3.107],["Collioure",42.526,3.083],["Saint-Cyprien",42.617,3.004],["Canet-en-Roussillon",42.706,3.009],["Leucate",42.909,3.027],["Port-la-Nouvelle",43.02,3.042],["Gruissan",43.106,3.086],["Valras-Plage",43.247,3.295],["Agde",43.313,3.478],["Marseillan",43.356,3.527],["Mèze",43.426,3.607],["Frontignan",43.446,3.756],["Palavas-les-Flots",43.529,3.933],["La Grande-Motte",43.561,4.086],["Le Grau-du-Roi",43.534,4.138],["Saintes-Maries-de-la-Mer",43.451,4.429],["Port-Saint-Louis-du-Rhône",43.388,4.803],["Fos-sur-Mer",43.455,4.944],["Port-de-Bouc",43.405,4.986],["Martigues",43.406,5.049],["Istres",43.517,4.99],["Berre-l'Étang",43.476,5.167],["Carry-le-Rouet",43.331,5.151],["Sausset-les-Pins",43.332,5.109],["Cassis",43.214,5.54],["La Ciotat",43.174,5.605],["Bandol",43.136,5.755],["Sanary-sur-Mer",43.118,5.802],["La Seyne-sur-Mer",43.102,5.881],["Hyères",43.12,6.13],["Bormes-les-Mimosas",43.15,6.344],["Le Lavandou",43.138,6.369],["Cavalaire-sur-Mer",43.173,6.532],["Sainte-Maxime",43.31,6.641],["Fréjus",43.433,6.737],["Saint-Raphaël",43.425,6.768],["Antibes",43.581,7.128],["Menton",43.776,7.503],["Monaco",43.74,7.42],["Saint-Florent",42.682,9.305],["L'Île-Rousse",42.636,8.938],["Galéria",42.409,8.648],["Cargèse",42.135,8.595],["Porto",42.267,8.7],["Propriano",41.676,8.903],["Solenzara",41.855,9.4],["Ghisonaccia",42.017,9.404],["Aléria",42.115,9.513],["Macinaggio",42.96,9.445],["Centuri",42.965,9.354],["Piana",42.238,8.638],["L'Estaque",43.366,5.312],["Fornells",40.053,4.127,1]];
let zone=6,vuZones=false,choisi=null,map=null,pret=null,couche=null;
const plat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ');
$('fx-cherche').oninput=()=>{const m=plat($('fx-cherche').value).split(/\s+/).filter(Boolean),l=m.join('').length<2?null:E.filter(e=>{const x=plat(nom(e)+' '+carte(e));return m.every(k=>x.includes(k))}).sort((a,b)=>ordre(b)-ordre(a));
 $('fx-trouve').innerHTML=!l?'':l.length?l.slice(0,12).map(e=>`<button type="button" class="btn sec" data-id="${e.id}">${esc(nom(e))}<small>${esc(carte(e))}</small></button>`).join('')+(l.length>12?`<p class="hint">${l.length-12} autres : précise ta recherche.</p>`:''):'<p class="hint">Aucune marque ne correspond.</p>'};
$('fx-trouve').onclick=v=>{const b=v.target.closest('[data-id]');if(!b)return;choisir(E.find(e=>String(e.id)===b.dataset.id),true);zone=-1;boutons();$('fx-carte').scrollIntoView({block:'start'})};
const boutons=()=>{const x=$('fx-zones').scrollLeft;$('fx-zones').innerHTML=ZONES.map((z,i)=>`<button type="button" data-z="${i}" aria-pressed="${i===zone}" style="flex:none;padding:0 12px">${z[0]}</button>`).join('');$('fx-zones').scrollLeft=x};boutons();
$('fx-zones').onclick=e=>{const b=e.target.closest('[data-z]');if(!b)return;zone=+b.dataset.z;boutons();$('fx-zones').querySelector(`[data-z="${zone}"]`).focus({preventScroll:true});map?.fitBounds(ZONES[zone][1],{animate:false})};

const dm=(v,c)=>{const d=Math.floor(v);return d+'°'+((v-d)*60).toFixed(2).replace('.',',')+"' "+c};
function depuis(e){const p=window.jdb?.mouPos?.();if(!p)return'';const r=Math.PI/180,dy=(e.p[0]-p.lat)*60,dx=(e.p[1]-p.lon)*60*Math.cos((e.p[0]+p.lat)/2*r),d=Math.hypot(dx,dy);if(d>60)return'';
 const az=(Math.atan2(dx,dy)/r+360)%360,vu=e.f?.filter(f=>dansSect(f,az));
 return `<p>Depuis ta dernière position notée${p.heure?' à '+esc(p.heure):''} : à ${fr(d)} milles, au ${String(Math.round(az)%360).padStart(3,'0')}°.${e.f?.some(f=>f.s)?(vu.length?` Tu es dans le secteur ${vu.map(f=>NOM[f.c][0]).join(' et ')}.`:' Tu es hors de ses secteurs, il est caché.'):''}${vu?.some(f=>f.m)?(d<=Math.max(...vu.map(f=>f.m||0))?' Tu es à portée.':' Tu es au-delà de sa portée.'):''}</p>`}
let clign=[],anime=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const portee=e=>{const m=[...new Map(e.f.filter(f=>f.m).map(f=>[f.c+f.m,f])).values()];return m.length?m.map(f=>`${fr(f.m)} mille${f.m>=2?'s':''}${coul(e).length>1?' en '+NOM[f.c][0]:''}`).join(', '):''};
/* la nuit, vue du bateau : un feu par couleur ou par rythme */
function nuit(){const n=clign.length,w=320/n;return `<svg class="fx-n" viewBox="0 0 320 120" role="img" aria-label="Simulation du feu la nuit"><rect y="84" width="320" height="36" fill="#071525"/><path d="M0 84h320" stroke="#1c344f"/>${clign.map((f,i)=>{const x=w*(i+.5),R=Math.min(38,w*.45);return `<g fill="${C[f.c]}"><circle data-fx="${i}" data-o="1" cx="${x}" cy="50" r="${R}" opacity=".16"/><circle data-fx="${i}" data-o="1" cx="${x}" cy="50" r="${R*.6}" opacity=".3"/><ellipse data-fx="${i}" data-o="1" cx="${x}" cy="98" rx="5" ry="13" opacity=".35"/><circle data-fx="${i}" cx="${x}" cy="50" r="${Math.min(11,R*.4)}"/></g>`}).join('')}</svg>`}
function fiche(){const e=choisi;if(!e){$('fx-fiche').hidden=true;return}$('fx-fiche').hidden=false;
 clign=e.f?[...new Map(e.f.map(f=>[f.c+f.k+f.p,f])).values()]:[];const m=e.f&&memes(e),sect=e.f?.some(f=>f.s),h=e.f&&Math.max(...e.f.map(f=>f.h||0)),po=e.f&&portee(e);
 $('fx-fiche').innerHTML=`<h3>${esc(nom(e))}</h3>${e.f?`<p class="fx-k">${esc(carte(e))}</p>${nuit()}`:''}<p>${e.t==='feu'?'':`${e.b?'Bouée':'Balise'}, ${T[e.t][0].toLowerCase()}. ${e.d?'':T[e.t][1]}`} ${e.d?esc(e.d)+'.':''}${e.f?'':' Pas de feu : invisible la nuit.'}</p>
 ${(m?[clign[0]]:clign).map(f=>`<div class="fx-l"><b>${phrase(f,m?coul(e):[f.c])}</b>${m&&coul(e).length>1?'<br><span class="hint">La couleur dépend de ta position.</span>':''}${bande(f)}</div>`).join('')}
 ${e.f?`<p><b>${po?'Portée : '+po:'Portée non donnée par le SHOM'}</b>${h?`. Feu à ${fr(h)} m de hauteur`:''}.</p><div class="row" style="margin:8px 0">${po?'<button type="button" id="fx-voir" class="btn">Voir la portée en entier</button>':''}<button type="button" id="fx-anim" class="btn sec">${anime?'Arrêter la simulation':'Lancer la simulation'}</button></div>`:''}
 ${sect?`<svg class="fx-s" viewBox="0 0 180 180" role="img" aria-label="Secteurs du feu, nord en haut">${arcs(e,90,66,9)}<circle cx="90" cy="90" r="4" fill="#fff"/><text x="90" y="15" fill="#fff" font-size="13" text-anchor="middle">N</text></svg><ul class="m-l">${e.f.filter(f=>f.s).map(f=>`<li>${NOM[f.c][0][0].toUpperCase()+NOM[f.c][0].slice(1)} quand tu relèves le feu entre le ${String(f.s[0]).replace('.',',').padStart(3,'0')}° et le ${String(f.s[1]).replace('.',',').padStart(3,'0')}°</li>`).join('')}${e.f.reduce((a,f)=>a+(f.s?(f.s[1]-f.s[0]+360)%360:360),0)<359?'<li>Caché ailleurs</li>':''}</ul>`:''}
 ${e.av?`<p class="alerte"><b>À vérifier.</b> ${esc(e.av)}</p>`:''}
 ${depuis(e)}<p class="hint">${dm(e.p[0],'N')}, ${dm(e.p[1],'E')}${po?'. Portée par temps clair ; un feu bas disparaît plus tôt sous l’horizon':''}</p>`;
 if($('fx-voir'))$('fx-voir').onclick=()=>{if(!map)return;const d=Math.max(...e.f.map(f=>f.m||0))/60,c=d/Math.cos(e.p[0]*Math.PI/180);map.fitBounds([[e.p[0]-d,e.p[1]-c],[e.p[0]+d,e.p[1]+c]],{animate:false});$('fx-carte').scrollIntoView({block:'start'})};
 if($('fx-anim'))$('fx-anim').onclick=()=>{anime=!anime;$('fx-anim').textContent=anime?'Arrêter la simulation':'Lancer la simulation'}}
setInterval(()=>{if(!choisi||!hote.offsetParent)return;const t=performance.now()/1000,a=clign.map(f=>!anime||allume(rythme(f),t));hote.querySelectorAll('[data-fx]').forEach(c=>{const v=a[c.dataset.fx]?'':c.dataset.o||c.hasAttribute('opacity')?'0':'.15';if(c._v!==v){c._v=v;c.style.fillOpacity=v}})},50);
/* contour réel de la portée : tour complet, ou secteur (azimuts relevés du large, donc retournés) */
function zonePortee(e,f){const a=f.s?f.s[0]+180:0,o=f.s?(f.s[1]-f.s[0]+360)%360||360:360,n=Math.max(8,Math.ceil(o/3)),r=Math.PI/180,l=f.s&&o<360?[e.p]:[];for(let i=0;i<=n;i++){const z=(a+o*i/n)*r,y=e.p[0]+f.m/60*Math.cos(z);l.push([y,e.p[1]+f.m/60*Math.sin(z)/Math.cos((y+e.p[0])/2*r)])}return l}
function choisir(e,aller){if(!e)return;choisi=e;fiche();if(aller&&map)map.setView(e.p,Math.max(map.getZoom(),14),{animate:false});dessiner()}

/* ---------- carte ---------- */
function dessiner(){if(!map)return;const L=window.L,z=map.getZoom();couche.clearLayers();
 /* du plus important au moins important ; en vue large, une marque cachée par une plus importante attend le zoom */
 const rang=e=>e===choisi?99:e.f&&e.t!=='spec'?20+ordre(e):e.t==='isole'?15:'NESO'.includes(e.t)?14:e.t==='spec'?1:5,vue=map.getBounds().pad(.15),ici=E.filter(e=>vue.contains(e.p)),l=[],pts=[],mini=z<8.5?13:z<10?9:z<11?6:0;
 for(const e of[...ici].sort((a,b)=>rang(b)-rang(a))){const p=map.project(e.p);if(e!==choisi&&ordre(e)<mini||z<15&&e!==choisi&&(rang(e)<10&&z<12.5||pts.some(q=>q.distanceTo(p)<15)))continue;l.push(e);pts.push(p)}
 const pris=l.map(e=>{const p=map.project(e.p);return[p.x-9,p.y-9,p.x+9,p.y+9]}),gene=(a,k)=>pris.some((b,i)=>i!==k&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
 if(choisi?.f)for(const f of choisi.f)if(f.m)L.polygon(zonePortee(choisi,f),{interactive:false,color:C[f.c],weight:1.5,dashArray:'6 5',opacity:.9,fillColor:C[f.c],fillOpacity:.07}).addTo(couche);
 l.forEach((e,k)=>{const on=e===choisi,p=map.project(e.p),n=nom(e),t=[on||z>=11?n:ordre(e)>=10?n:'',e.f&&(on||z>=12.5||ordre(e)>=15)?carte(e):''].filter(Boolean),w=Math.max(0,...t.map(x=>x.length))*3.1+4,h=on?20:11,r=[p.x-w,p.y+h,p.x+w,p.y+h+2+14*t.length],lib=t.length&&(on||!gene(r,k));if(lib)pris.push(r);
  if(e.f?.some(f=>f.s)&&(on||z>=12)){const d=on?100:56;L.marker(e.p,{interactive:false,keyboard:false,zIndexOffset:-2000,icon:L.divIcon({className:'',html:`<svg viewBox="0 0 ${d*2} ${d*2}" width="${d*2}" height="${d*2}" style="opacity:${on?1:.7}">${arcs(e,d,d-6,on?6:4)}</svg>`,iconSize:[d*2,d*2]})}).addTo(couche)}
  L.marker(e.p,{title:n+', '+carte(e),alt:n+', '+carte(e),zIndexOffset:on?1000:ordre(e)*10,icon:L.divIcon({className:'',html:`<span class="fx-m">${e.f?point(e,on):''}${e.t==='feu'||e.f&&z<13?'':`<span style="grid-area:1/1;${e.f?'transform:translateY(-19px)':''}">${marque(e)}</span>`}${!e.f&&on?'<svg viewBox="0 0 52 52" width="52" height="52"><circle cx="26" cy="26" r="17" fill="none" stroke="#f26a1b" stroke-width="3"/></svg>':''}${lib?`<span class="fx-t"${on?' style="top:calc(50% + 20px)"':''}>${t.map(esc).join('<br>')}</span>`:''}</span>`,iconSize:[34,34]})}).on('click',()=>choisir(e)).addTo(couche)});
 for(const[n,a,o,g]of VILLES){if(!vue.contains([a,o])||z<9.5&&!g)continue;const p=map.project([a,o]),w=n.length*3.4+3,r=[p.x-w,p.y-8,p.x+w,p.y+8];if(gene(r,-1))continue;pris.push(r);L.marker([a,o],{interactive:false,keyboard:false,zIndexOffset:-3000,icon:L.divIcon({className:'',html:`<span class="fx-v">${esc(n)}</span>`,iconSize:[0,0]})}).addTo(couche)}
 const p=window.jdb?.mouPos?.();if(p)L.circleMarker([p.lat,p.lon],{radius:8,color:'#fff',weight:3,fillColor:'#f26a1b',fillOpacity:1,interactive:false}).addTo(couche);
 const c=ici.length-l.length;$('fx-nb').textContent=l.length+(l.length>1?' marques affichées':' marque affichée')+(c>0?`, ${c} de plus en zoomant`:'')+'.'}
const ouvrir=()=>pret??=(async()=>{await window.jdb.mouLeaf();const L=window.L;
 map=L.map('fx-carte',{attributionControl:false,zoomControl:false,zoomSnap:.25,minZoom:6,maxZoom:17});map.fitBounds(ZONES[zone][1],{animate:false});
 L.control.zoom({position:'topright',zoomInTitle:'Zoomer',zoomOutTitle:'Dézoomer'}).addTo(map);L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
 const toile=L.canvas({padding:.3}),lire=r=>{const l=[];let x=0,y=0;for(let i=0;i<r.length;i+=2)l.push([(y+=r[i+1])/1e5,(x+=r[i])/1e5]);return l};
 for(const g of window.JDB_FEUX_COTE)L.polygon(g.map(lire),{renderer:toile,interactive:false,color:'#6d839b',weight:1,fillColor:'#2b3a4b',fillOpacity:1}).addTo(map);
 /* au-delà de la zone dessinée : terre grossière, pour ne pas montrer de mer à la place de la France */
 for(const g of[[[43.895,2.9],[43.895,8.03],[44.0,8.2],[44.27,8.45],[44.4,8.85],[44.33,9.2],[44.05,9.8],[44.05,12],[48,12],[48,-1],[43.895,-1]],[[43.9,-1],[43.9,2.957],[41.74,2.957],[41.45,2.25],[41.1,1.2],[40.7,.8],[40.7,-1]]])L.polygon(g,{renderer:toile,interactive:false,stroke:false,fillColor:'#2b3a4b',fillOpacity:1}).addTo(map);
 couche=L.layerGroup().addTo(map);map.on('moveend',dessiner);dessiner()})().catch(e=>{console.error(e);pret=null;map?.remove();map=null;$('fx-nb').textContent='La carte n’a pas pu se charger. Utilise la recherche ci-dessous.'});
fiche();
const route=()=>{if(location.hash!=='#feux')return;if(map)map.invalidateSize();ouvrir().then(dessiner);fiche();if(!vuZones){vuZones=true;const b=$('fx-zones').querySelector('[aria-pressed=true]');$('fx-zones').scrollLeft=b.offsetLeft-$('fx-zones').offsetLeft-20}};
addEventListener('hashchange',route);route();
/* garde Leaflet sur le téléphone, pour une première ouverture de l'onglet sans réseau */
setTimeout(()=>{window.jdb.mouLeaf().catch(()=>{});},4000);
}
