/* Journal hors ligne : remplace, sur le téléphone, la base et les services que Claude donne à la page.
   Chargé avant le script du journal. Les données restent dans IndexedDB :
   - « serveur » : dernier état reçu du journal ;  - « ops » : changements faits ici, gardés tant que le journal ne les a pas intégrés. */
{
const MAN=window.JDB_FICHIERS||{},CACHE='jdb-fichiers';
const idb=new Promise((ok,ko)=>{const q=indexedDB.open('jdb-hors-ligne',1);
 q.onupgradeneeded=()=>{q.result.createObjectStore('kv');q.result.createObjectStore('ops',{keyPath:'n',autoIncrement:true})};
 q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});
/* attend la fin de la transaction : « Enregistré » ne s'affiche que si c'est vraiment écrit */
const tx=async(s,m,f)=>{const b=await idb;return new Promise((ok,ko)=>{const t=b.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>ko(t.error||new Error('mémoire du téléphone indisponible'))})};
const kv=k=>tx('kv','readonly',s=>s.get(k)),kvSet=(k,v)=>tx('kv','readwrite',s=>s.put(v,k));

const estObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const fusion=(a,b)=>{const o={...(a||{})};for(const[k,v]of Object.entries(b||{}))o[k]=estObj(v)&&estObj(o[k])?fusion(o[k],v):v;return o};
const gel=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);Object.values(o).forEach(gel)}return o};
let docs=new Map(),ops=[],etat=null,conf={},erreur='',enCours=false,cartes={n:0,total:0,err:false};
const ecoutes=new Set(),err=(code,message)=>Object.assign(new Error(message),{code});
function poser(o){if(o.k==='delete')docs.delete(o.path);else docs.set(o.path,gel(structuredClone(o.k==='set'?o.data:fusion(docs.get(o.path),o.data))))}
function refaire(){docs=new Map(Object.entries(etat?.docs||{}).map(([p,d])=>[p,gel(d)]));ops.forEach(poser)}
const parent=p=>p.slice(0,p.lastIndexOf('/')),meta={fromCache:false,hasPendingWrites:false};
const snap=p=>({id:p.split('/').pop(),exists:docs.has(p),data:()=>docs.get(p),metadata:meta});
const snapCol=c=>{const l=[...docs.keys()].filter(p=>parent(p)===c).sort().map(snap);return{docs:l,size:l.length,empty:!l.length,docChanges:()=>[],metadata:meta}};
const prevenir=p=>{for(const e of[...ecoutes])if(!p||e.p===p||e.p===parent(p))queueMicrotask(()=>{if(ecoutes.has(e))e.f()})};
const pret=(async()=>{[etat,conf,ops]=[await kv('etat'),await kv('conf')||{},await tx('ops','readonly',s=>s.getAll())];refaire();navigator.storage?.persist?.().catch(()=>{})})();
let suite=Promise.resolve();
const ecrire=(k,path,data)=>{const f=async()=>{await pret;if(k==='update'&&!docs.has(path))throw err('invalid_argument','document absent');
  const o={k,path,data:data==null?null:JSON.parse(JSON.stringify(data)),t:Date.now()};o.n=await tx('ops','readwrite',s=>s.add(o));ops.push(o);poser(o);prevenir(path);dire();clearTimeout(ecrire.t);ecrire.t=setTimeout(echanger,4000)};
 const p=suite.then(f);suite=p.catch(()=>{});return p};
const ecoute=(p,lire,cb,ko)=>{const e={p,f:()=>cb(lire(p))};ecoutes.add(e);pret.then(()=>{if(ecoutes.has(e))e.f()}).catch(x=>ko?.(err('unavailable',x?.message||'mémoire du téléphone indisponible')));return()=>ecoutes.delete(e)};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const doc=p=>({id:p.split('/').pop(),path:p,get:async()=>{await pret;return snap(p)},set:d=>ecrire('set',p,d),update:d=>ecrire('update',p,d),delete:()=>ecrire('delete',p),onSnapshot:(f,k)=>ecoute(p,snap,f,k),collection:c=>collection(p+'/'+c)});
const collection=c=>({path:c,get:async()=>{await pret;return snapCol(c)},onSnapshot:(f,k)=>ecoute(c,snapCol,f,k),doc:i=>doc(c+'/'+(i||nid())),add:async d=>{const r=doc(c+'/'+nid());await r.set(d);return r}});
window.claude={use:async n=>{if(n!=='db')return null;await pret;return{doc,collection}}};

/* ---------- échange avec le journal, par le script Google du skipper ---------- */
async function echanger(){if(enCours||!conf.url||navigator.onLine===false)return dire();enCours=true;
 try{await suite;
  /* le numéro du lot est gardé avant l'envoi : un envoi répété après une coupure ne crée pas de doublon */
  let l=ops.filter(o=>!o.envoye);const deja=l.find(o=>o.lot)?.lot;
  if(l.length){if(deja)l=l.filter(o=>o.lot===deja);else{const id=new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+nid();for(const o of l){o.lot=id;await tx('ops','readwrite',s=>s.put(o))}}}
  const lot=l.length?{v:1,id:l[0].lot,ops:l.map(({k,path,data,t})=>({k,path,data,t}))}:null;
  const c=new AbortController(),mn=setTimeout(()=>c.abort(),60000);let j;
  try{const r=await fetch(conf.url,{method:'POST',body:JSON.stringify({cle:conf.cle,lot,depuis:etat?.id||null}),signal:c.signal});j=await r.json()}finally{clearTimeout(mn)}
  if(!j?.ok)throw new Error(j?.erreur||'réponse inattendue');
  if(lot){if(j.recu!==lot.id)throw new Error('envoi non confirmé');for(const o of l){o.envoye=Date.now();await tx('ops','readwrite',s=>s.put(o))}}
  if(j.etat?.docs&&j.etat.id!==etat?.id&&(!etat||j.etat.le>=etat.le)){await suite;await kvSet('etat',j.etat);etat=j.etat;
   const faits=new Set(etat.faits||[]);for(const o of ops.filter(o=>faits.has(o.lot)))await tx('ops','readwrite',s=>s.delete(o.n));ops=ops.filter(o=>!faits.has(o.lot));refaire();prevenir()}
  conf.vu=Date.now();await kvSet('conf',conf);erreur='';if(ops.some(o=>!o.envoye))setTimeout(echanger,500)}
 catch(e){console.warn(e);erreur=e?.name==='AbortError'?'pas de réponse':e instanceof TypeError?'réseau trop faible ou adresse fausse':e?.message||'erreur'}
 finally{enCours=false;dire()}}
addEventListener('online',()=>{dire();setTimeout(echanger,1500)});addEventListener('offline',()=>dire());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)echanger()});
setInterval(()=>{if(!document.hidden&&(ops.some(o=>!o.envoye)||Date.now()-(conf.vu||0)>600000))echanger()},60000);

/* ---------- fichiers gardés : le programme par sw.js à l'installation, les cartes ici, une par une ---------- */
async function garderCartes(){if(garderCartes.on||!('caches'in window))return;garderCartes.on=true;cartes.err=false;
 try{const c=await caches.open(CACHE),l=Object.entries(MAN);cartes.total=l.length;cartes.n=0;
  for(const[p,h]of l){const u=new URL(p+'?h='+h,location.href).href;
   if(!await c.match(u)){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error(p+' '+r.status);const b=await r.arrayBuffer();
    const x=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('').slice(0,16);if(x!==h)throw new Error(p+' : version différente');
    await c.put(u,new Response(b,{headers:{'content-type':r.headers.get('content-type')||''}}))}
   cartes.n++;dire()}}
 catch(e){console.warn(e);cartes.err=true}finally{garderCartes.on=false;dire()}}
const complet=()=>cartes.total>0&&cartes.n===cartes.total&&!!navigator.serviceWorker?.controller;
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(garderCartes).catch(e=>{console.warn(e);garderCartes()});navigator.serviceWorker.addEventListener('controllerchange',()=>dire())}
addEventListener('online',()=>{if(cartes.n<cartes.total||!cartes.total)garderCartes()});

/* ---------- état affiché ---------- */
let el=null,elt=null;const heure=t=>new Date(t).toLocaleString('fr-FR',{weekday:'short',hour:'2-digit',minute:'2-digit'});
const attente=()=>ops.filter(o=>!o.envoye).length,sansReseau=()=>navigator.onLine===false;
function dire(){const n=attente();if(el){el.className='st '+(complet()&&!n&&!erreur&&!sansReseau()?'live':'wait');
  elt.textContent=n?`${n} à envoyer`:garderCartes.on&&!complet()?`Cartes ${cartes.n}/${cartes.total}`:sansReseau()?'Hors ligne':!conf.url?'À relier':erreur?'Échange à refaire':'À jour'}
 if(!$('hl-boite')?.open)return;
 $('hl-cartes').textContent=complet()?`Tout est gardé sur le téléphone (${cartes.total} fichiers) : l’application s’ouvre sans réseau.`:cartes.err?`${cartes.n} fichiers sur ${cartes.total} gardés. Le reste viendra avec le réseau.`:`Copie en cours : ${cartes.n} sur ${cartes.total}. Garde l’application ouverte.`;
 const m=ops.length-n;$('hl-ops').textContent=(n?`${n} changement${n>1?'s':''} à envoyer.`:'Aucun changement à envoyer.')+(m?` ${m} envoyé${m>1?'s':''}, en attente : ouvre le journal dans Claude pour les y ranger.`:'');
 $('hl-vu').textContent=!conf.url?'Pas encore relié au journal.':(etat?`Journal reçu, état de ${heure(etat.le)}.`:'Journal pas encore reçu : ouvre-le une fois dans Claude.')+(conf.vu?` Dernier échange ${heure(conf.vu)}.`:'')+(erreur?` Dernier essai manqué : ${erreur}.`:'')}
const $=i=>document.getElementById(i);
function boite(){let d=$('hl-boite');if(!d){d=document.createElement('dialog');d.id='hl-boite';d.innerHTML=`<h3>Journal sur ce téléphone</h3><p id="hl-cartes"></p><p id="hl-ops"></p><p id="hl-vu"></p>
 <button type="button" class="btn" id="hl-go">Échanger maintenant</button>
 <details id="hl-lien"><summary>Relier au journal</summary><label for="hl-url">Adresse du script Google</label><input id="hl-url" type="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"><label for="hl-cle">Clé</label><input id="hl-cle" type="password" autocomplete="off"><button type="button" class="btn" id="hl-ok">Relier</button><p id="hl-msg" role="status"></p></details>
 <button type="button" class="btn" id="hl-x">Fermer</button>`;document.body.append(d);
  $('hl-x').onclick=()=>d.close();$('hl-go').onclick=()=>{echanger();garderCartes()};
  $('hl-ok').onclick=async()=>{const u=$('hl-url').value.trim(),c=$('hl-cle').value.trim();if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)||!c){$('hl-msg').textContent='Il faut l’adresse qui finit par /exec, et la clé.';return}
   conf={...conf,url:u,cle:c};await kvSet('conf',conf);$('hl-msg').textContent='Essai…';await echanger();$('hl-msg').textContent=erreur?'Ça n’a pas marché : '+erreur+'.':'Relié.'}}
 $('hl-url').value=conf.url||'';$('hl-cle').value=conf.cle||'';$('hl-lien').open=!conf.url;d.showModal();dire()}
window.jdbLocal={etat(s,t){if(!el){el=s;elt=t;s.setAttribute('role','button');s.tabIndex=0;s.style.cursor='pointer';s.onclick=boite;s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();boite()}}}dire()},
 cartes:()=>complet()?'Toutes les cartes sont gardées dans l’application, même fermée.':`Cartes gardées dans l’application : ${cartes.n} sur ${cartes.total||'…'}.`,
 /* jour ancien : seul le résumé est sur le téléphone */
 /* fichiers chiffrés sur le site public (« JDB1 ») : lus avec la clé de liaison */
 async clair(b){const u=new Uint8Array(b);if(String.fromCharCode(...u.subarray(0,4))!=='JDB1')return b;await pret;if(!conf.cle)throw new Error('application pas encore reliée');
  const k=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(conf.cle)),'AES-GCM',false,['decrypt']);return crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(4,16)},k,u.subarray(16))},
 partiel:d=>!!etat?.detail_depuis&&d<etat.detail_depuis&&!!etat.docs,echanger};
pret.then(()=>{dire();echanger()}).catch(e=>{console.error(e);erreur='mémoire du téléphone indisponible';dire()});
}
