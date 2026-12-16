/* Kniha auta – sdílený kód pro všechna auta. Konfigurace je v window.CAR (index.html ve složce auta). */
(()=>{
const CAR=window.CAR;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.body.insertAdjacentHTML('afterbegin',`<header class="top">
  <img class="car" src="car.png" alt="">
  <div class="row"><h1><span class="tm">${esc(CAR.name)}</span><span class="tp" id="ttl"></span></h1><select id="year" aria-label="Období"></select></div>
  <div class="ids" id="ids"></div>
  <div class="hero">
    <div class="big num" id="net">0 Kč</div>
    <div class="sub" id="netsub" hidden></div>
    <div class="kpis">
      <div class="kpi"><span>Náklady celkem</span><b class="num" id="kCost">0 Kč</b></div>
      <div class="kpi plus"><span>Spolujízda</span><b class="num" id="kFr">0 Kč</b></div>
      <div class="kpi plus"><span>Služební cesty</span><b class="num" id="kTrip">0 Kč</b></div>
      <div class="kpi"><span>${esc(CAR.fuel.n)} / km</span><b class="num" id="kPerKm">–</b></div>
    </div>
  </div>
</header>
<main id="view"></main>
<button class="odob" id="odoBtn" aria-label="Stav tachometru" title="Zapsat stav tachometru"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 18a9 9 0 1 1 15 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.3"/></svg><span id="odoVal">km</span></button>
<button class="cam on" id="cam" aria-label="Vyfotit účtenku" title="Vyfotit účtenku"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg></button>
<input type="file" id="camFile" accept="image/*" capture="environment" hidden>
<input type="file" id="galFile" accept="image/*" hidden>
<input type="file" id="docFile" accept="image/*,application/pdf" hidden>
<button class="fab" id="fab" aria-label="Přidat záznam" title="Přidat záznam (N)"><b>+</b><span>Přidat záznam</span></button>
<nav class="tabs" id="tabs"></nav>
<div class="sheet" id="sheet"><div class="panel" id="panel" role="dialog" aria-modal="true"></div></div>
<div class="toast" id="toast"></div>
<input type="file" id="importFile" accept=".json,application/json" hidden>`);

const TYPES={
  fuel:{n:CAR.fuel.n,out:true},
  run:{n:'Provoz',out:true,cats:['Pojištění','Pneumatiky','Dálniční známka','STK / emise','Mytí a údržba','Parkování a mýto','Výbava a doplňky','Elektronika','Topení / Webasto','Nosiče a boxy','Spaní v autě','Pořízení auta','Jiné']},
  rep:{n:'Opravy',out:true,cats:['Servis','Oprava','Náhradní díly','Olej a kapaliny','Jiné']},
  acc:{n:'Doplňky',out:true,hide:true,form:false},   // staré záznamy – převádí se do Provozu
  friend:{n:'Spolujízda',out:false,grp:'nah'},
  trip:{n:'Služební cesta',out:false,grp:'nah'},
  odo:{n:'Jízdy',out:false},  // jízda / stav tachometru + podmínky (vozík…) – bez peněz
  doc:{n:'Dokumenty',s:'Doklady',out:false,form:false}
};
/* druhy dokumentů: ikona, popisek čísla, kam jde částka, zda má platnost */
const DOC_KINDS=[
  {n:'Technický průkaz',tile:1,num:'SPZ',ic:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8" cy="11" r="2.2"/><path d="M4.8 16.2c.6-1.7 1.8-2.5 3.2-2.5s2.6.8 3.2 2.5M14 9.5h5M14 12.5h5M14 15.5h3"/>'},
  {n:'Povinné ručení',tile:1,num:'Číslo smlouvy',cost:['run','Pojištění'],valid:1,ic:'<path d="M12 2.8l7.5 3v5.6c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V5.8z"/><path d="M8.6 12l2.4 2.4 4.4-4.6"/>'},
  {n:'Havarijní pojištění',tile:1,num:'Číslo smlouvy',cost:['run','Pojištění'],valid:1,ic:'<path d="M12 2.8l7.5 3v5.6c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V5.8z"/><path d="M8 14.5l.9-2.6c.2-.5.6-.9 1.2-.9h3.8c.6 0 1 .4 1.2.9l.9 2.6v1.8H8zM9.6 16.3v1M14.4 16.3v1"/>'},
  {n:'Dálniční známka',tile:1,num:'SPZ',cost:['run','Dálniční známka'],valid:1,ic:'<g stroke-width="0"><rect x=".5" y=".5" width="23" height="23" rx="3.5" fill="#00843d"/><rect x="1.7" y="1.7" width="20.6" height="20.6" rx="2.5" fill="none" stroke="#fff" stroke-width="1.1"/><path fill="#fff" d="M8.9 3.4h2.8l.4 17.2H6.2zM12.5 3.4h2.7l2.6 17.2h-5z"/><path fill="#fff" stroke="#00843d" stroke-width=".7" stroke-linejoin="round" d="M3.1 9.3h17.8v1.4h-1.5l-.8 1.6h-1.1l-.6-1.6H6.1l-.6 1.6H4.4l-.8-1.6H3.1z"/></g>'},
  {n:'STK protokol',tile:1,num:'Číslo protokolu',cost:['run','STK / emise'],valid:1,ic:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 13l2.3 2.3 4.7-4.8"/>'},
  {n:'Kupní smlouva',tile:1,num:'Číslo smlouvy',cost:['run','Pořízení auta'],ic:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8.5 16.5c1.2-1.6 2.2-1.6 2.6 0s1.6 1.4 2.6.2 1.6-.6 2.3.3"/>'},
  {n:'Servisní knížka',num:'Číslo',cost:['rep','Servis']},
  {n:'Návod / manuál',num:''},
  {n:'Jiné',num:'Číslo',cost:['run','Jiné'],valid:1}];
TYPES.doc.cats=DOC_KINDS.map(k=>k.n);
const docKind=c=>DOC_KINDS.find(k=>k.n===c)||DOC_KINDS[DOC_KINDS.length-1];
const ICONS={
  nah:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 4.1 0 1.1-1 2-2.5 2-1.2 0-2.2-.5-2.7-1.4M12 6.5V8M12 16v1.5"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  fuel:'<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M4 10h11M15 8l3 3v7a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  run:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.2V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.5 14H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.2-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.6 1.6 0 0 0 20.5 10H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  rep:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17.1a1.5 1.5 0 0 0 2.1 2.1l5.7-5.7a4 4 0 0 0 5.1-5.4l-2.5 2.5-2.1-.6-.6-2.1z"/>',
  acc:'<path d="M20 7H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1zM16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M3 13h18"/>',
  friend:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 4a3.5 3.5 0 0 1 0 7M22 20c0-3-2-5.2-5-5.8"/>',
  odo:'<path d="M4.5 18a9 9 0 1 1 15 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.3"/>',
  doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  trip:'<path d="M6 21c-1.7 0-3-1.3-3-3s1.3-3 3-3h12a3 3 0 0 0 0-6H9"/><circle cx="6" cy="6" r="3"/><path d="M18 21v-4m-2 2h4"/>'
};
const DEF={cons:CAR.cons,price:CAR.price,rate:CAR.rate};
let S={entries:[],settings:{...DEF},tab:'home',year:new Date().getFullYear()};
const $=id=>document.getElementById(id);

const kc=n=>Math.round(n).toLocaleString('cs-CZ')+' Kč';
const nf=(n,d=2)=>(+n||0).toLocaleString('cs-CZ',{maximumFractionDigits:d});
const num=v=>{const x=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isFinite(x)?x:0};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const uidGen=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const toast=(t,ms=2600)=>{const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',ms)};
const TAGS=['Vozík','Plně naložené','Střešní box','Dálnice','Město','Zima'];
const BUY='Pořízení auta';const isBuy=e=>e.type==='run'&&e.cat===BUY; // pořizovací cena se nepočítá do nákladů
const tripCalc=e=>{if(!num(e.km)&&num(e.amount))return{f:0,a:0,t:num(e.amount)};const km=num(e.km),f=km*num(e.cons)/100*num(e.price),a=km*num(e.rate);return{f,a,t:f+a}};
const val=e=>e.type==='trip'?tripCalc(e).t:num(e.amount);
/* ---------- local storage + Google Drive sync ---------- */
const DEFAULT_CLIENT_ID=CAR.clientId||'';
let L={clientId:DEFAULT_CLIENT_ID,geminiKey:'',geminiModel:'gemini-2.5-flash',token:'',tokenExp:0,fileId:'',lastSync:0};
S.dead={};
const cacheSave=()=>{try{localStorage.setItem(CAR.key,JSON.stringify({entries:S.entries,settings:S.settings,dead:S.dead}))}catch(_){}};
const localSave=()=>{try{localStorage.setItem(CAR.key+'Local',JSON.stringify(L))}catch(_){}};
try{const c=JSON.parse(localStorage.getItem(CAR.key)||'null');if(c){S.entries=c.entries||[];S.settings={...DEF,...(c.settings||{})};S.dead=c.dead||{}}}catch(_){}
const migrateBuy=()=>{let n=0;for(const e of S.entries)if(e.type==='run'&&e.cat!==BUY&&/^\s*(koup[ěe]|n[áa]kup|po[řr][íi]zen[íi])\s+auta\s*$/i.test(e.note||'')){e.cat=BUY;e.upd=Date.now();n++}if(n)cacheSave();return n};
/* Doplňky → Provoz, „Servis a opravy“ → Opravy */
const ACC_MAP={'Výbava interiéru':'Výbava a doplňky','Jiné':'Výbava a doplňky'};
const migrateSections=()=>{let n=0;const now=Date.now();
  for(const e of S.entries){
    if(e.type==='acc'){e.type='run';e.cat=ACC_MAP[e.cat]||e.cat||'Výbava a doplňky';e.upd=now;n++}
    else if(e.type==='run'&&e.cat==='Servis a opravy'){e.type='rep';e.cat='Servis';e.upd=now;n++}
    else if(e.type==='doc'&&e.cat==='Pojištění / zelená karta'){e.cat='Povinné ručení';e.upd=now;n++}}
  if(n)cacheSave();return n};
migrateBuy();migrateSections();
try{L={...L,...JSON.parse(localStorage.getItem(CAR.key+'Local')||'{}')};if(!L.clientId)L.clientId=DEFAULT_CLIENT_ID}catch(_){}
const FILE=CAR.file,API='https://www.googleapis.com',FOLDERS={folderId:CAR.name+' – účtenky',docFolderId:CAR.name+' – dokumenty'};
/* fotky účtenek čekající na nahrání: IndexedDB (klíč = id záznamu) */
const idb=(()=>{let p;const db=()=>p||(p=new Promise((ok,no)=>{const r=indexedDB.open(CAR.key+'Img',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=(m,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('img',m);const r=f(t.objectStore('img'));t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error)}));
  return{get:k=>tx('readonly',s=>s.get(k)),put:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k)),keys:()=>tx('readonly',s=>s.getAllKeys())}})();
let syncTimer=null,syncing=false,tokenClient=null;
const hasToken=()=>L.token&&Date.now()<L.tokenExp-60000;

async function persist(e){
  e.upd=Date.now();const i=S.entries.findIndex(x=>x.id===e.id);i<0?S.entries.push(e):S.entries[i]=e;
  delete S.dead[e.id];cacheSave();render();queueSync();
}
async function remove(id){
  S.entries=S.entries.filter(x=>x.id!==id);S.dead[id]=Date.now();cacheSave();render();queueSync();
}
async function saveSettings(){S.settings.upd=Date.now();cacheSave();queueSync()}
function queueSync(){clearTimeout(syncTimer);if(hasToken())syncTimer=setTimeout(()=>sync(false),1500);else setStatus()}
let statusText='';
function setStatus(msg){
  const put=t=>{statusText=t;const el=$('status');if(el)el.textContent=t};
  if(msg){put(msg);return}
  const n=S.entries.length+' záznamů';
  if(!L.clientId){put('Uloženo v tomto zařízení · '+n+' · synchronizaci zapneš tlačítkem Připojení');return}
  put((L.lastSync?'Synchronizováno s Google Diskem '+new Date(L.lastSync).toLocaleString('cs-CZ',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'Zatím nesynchronizováno')+' · '+n);
}
function merge(r){
  const dead={...(r.dead||{})};for(const[k,v]of Object.entries(S.dead))dead[k]=Math.max(dead[k]||0,v);
  const m=new Map();
  for(const e of [...(r.entries||[]),...S.entries]){if(!e||!e.id||!TYPES[e.type])continue;const o=m.get(e.id);if(!o||(e.upd||0)>=(o.upd||0))m.set(e.id,e)}
  for(const[id,t]of Object.entries(dead)){const e=m.get(id);if(e&&(e.upd||0)<=t)m.delete(id)}
  const rs=r.settings||{};S.settings=(rs.upd||0)>(S.settings.upd||0)?{...DEF,...rs}:S.settings;
  S.entries=[...m.values()];S.dead=dead;migrateBuy();migrateSections();
}
function loadGis(){return new Promise((ok,no)=>{if(window.google?.accounts?.oauth2)return ok();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=()=>no(new Error('Google přihlášení se nenačetlo'));document.head.appendChild(s)})}
async function getToken(){
  if(hasToken())return L.token;
  if(!L.clientId)throw new Error('Chybí Google Client ID (Přehled → Připojení)');
  await loadGis();
  return new Promise((ok,no)=>{
    tokenClient=google.accounts.oauth2.initTokenClient({client_id:L.clientId,scope:'https://www.googleapis.com/auth/drive.file',
      callback:r=>{if(r.error)return no(new Error(r.error));L.token=r.access_token;L.tokenExp=Date.now()+(+r.expires_in||3600)*1000;localSave();ok(L.token)},
      error_callback:e=>no(new Error(e?.type==='popup_closed'?'Přihlášení zavřeno':'Přihlášení selhalo'))});
    tokenClient.requestAccessToken({prompt:''});
  });
}
async function gapi(path,opt={}){
  const r=await fetch(API+path,{...opt,headers:{Authorization:'Bearer '+L.token,...(opt.headers||{})}});
  if(r.status===401){L.token='';L.tokenExp=0;localSave();throw new Error('Přihlášení vypršelo – ťukni na Synchronizovat')}
  if(r.status===404&&L.fileId&&path.includes(L.fileId)){L.fileId='';localSave();throw Object.assign(new Error('soubor nenalezen'),{retry:true})}
  if(r.status===404&&opt.folder&&L[opt.folder]){L[opt.folder]='';localSave();throw Object.assign(new Error('složka nenalezena'),{retry:true})}
  if(!r.ok)throw new Error('Google Disk: chyba '+r.status);return r;
}
async function sync(interactive){
  if(syncing)return;syncing=true;setStatus('Synchronizuji…');
  try{
    if(interactive)await getToken();else if(!hasToken()){setStatus();return}
    if(!L.fileId){const q=encodeURIComponent(`name='${FILE}' and trashed=false`);const j=await(await gapi(`/drive/v3/files?q=${q}&spaces=drive&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`)).json();L.fileId=j.files?.[0]?.id||''}
    if(L.fileId){const r=await(await gapi(`/drive/v3/files/${L.fileId}?alt=media`)).json().catch(()=>({}));merge(r)}
    const nUp=await uploadReceipts();
    const body=JSON.stringify({app:'kniha-auta',v:1,saved:new Date().toISOString(),settings:S.settings,entries:S.entries,dead:S.dead});
    if(L.fileId)await gapi(`/upload/drive/v3/files/${L.fileId}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body});
    else{const fd=new FormData();fd.append('metadata',new Blob([JSON.stringify({name:FILE,mimeType:'application/json'})],{type:'application/json'}));fd.append('file',new Blob([body],{type:'application/json'}));
      const j=await(await gapi('/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd})).json();L.fileId=j.id}
    L.lastSync=Date.now();localSave();cacheSave();render();setStatus();if(nUp)toast((nUp===1?'Účtenka nahrána':'Účtenky nahrány ('+nUp+')')+' na Google Disk');
  }catch(err){if(err.retry){syncing=false;return sync(interactive)}setStatus('Synchronizace se nepovedla: '+err.message);toast('Synchronizace se nepovedla')}
  finally{syncing=false}
  if(hasToken())fillLiters(false).catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&hasToken())sync(false)});

async function driveFolder(k='folderId'){
  const FOLDER=FOLDERS[k];
  if(L[k])return L[k];
  const q=encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const j=await(await gapi(`/drive/v3/files?q=${q}&spaces=drive&fields=files(id)`)).json();let id=j.files?.[0]?.id;
  if(!id)id=(await(await gapi('/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER,mimeType:'application/vnd.google-apps.folder'})})).json()).id;
  L[k]=id;localSave();return id;
}
async function uploadReceipts(){
  let keys=[];try{keys=await idb.keys()}catch(_){return 0}
  let n=0;
  for(const id of keys){
    const e=S.entries.find(x=>x.id===id);
    if(!e||!e.rc||e.rc.drive){await idb.del(id);continue}
    const blob=await idb.get(id);if(!blob)continue;
    const isDoc=e.type==='doc',fk=isDoc?'docFolderId':'folderId',folder=await driveFolder(fk);
    const mime=blob.type||'image/jpeg',ext=mime==='application/pdf'?'pdf':mime==='image/png'?'png':'jpg',clean=t=>String(t).replace(/[\\/:*?"<>|]/g,'').slice(0,60);
    const name=isDoc?`${clean(e.cat||'Dokument')}${e.note?' – '+clean(e.note):''} (${e.date||today()}).${ext}`
      :`${e.date||today()} ${TYPES[e.type].n} ${Math.round(num(e.amount))} Kč${e.note?' – '+clean(e.note).slice(0,40):''}.${ext}`;
    const fd=new FormData();fd.append('metadata',new Blob([JSON.stringify({name,parents:[folder],mimeType:mime})],{type:'application/json'}));fd.append('file',blob);
    const j=await(await gapi('/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd,folder:fk})).json();
    e.rc={drive:j.id};e.upd=Date.now();await idb.del(id);n++;
  }
  if(n)cacheSave();return n;
}

/* ---------- views ---------- */
/* období: rok, nebo posledních N měsíců (klouzavě do dneška) */
const PERS=[['m1','Poslední měsíc'],['m2','Poslední 2 měsíce'],['m6','Posledních 6 měsíců'],['m12','Posledních 12 měsíců']];
function perStart(){if(!S.per)return'';const d=new Date(today()+'T12:00');d.setMonth(d.getMonth()-(+S.per.slice(1)));d.setDate(d.getDate()+1);return d.toISOString().slice(0,10)}
const inPer=e=>{const d=e.date||'';return S.per?d>=perStart()&&d<=today():d.slice(0,4)===String(S.year)};
const perLbl=()=>S.per?PERS.find(x=>x[0]===S.per)[1].toLowerCase():String(S.year);
function yearEntries(){return S.entries.filter(inPer)}
function totals(list){
  const t={fuel:0,run:0,rep:0,acc:0,friend:0,tripPaid:0,tripWait:0,liters:0,litKc:0,litN:0,fuelN:0,kmFuel:0,buy:0};
  for(const e of list){
    if(e.type==='odo'||e.type==='doc')continue;
    if(e.type==='trip'){const v=tripCalc(e).t;e.paid?t.tripPaid+=v:t.tripWait+=v}
    else if(isBuy(e))t.buy+=num(e.amount);
    else t[e.type]+=num(e.amount);
    if(e.type==='fuel'){t.fuelN++;const l=num(e.liters);if(l>0){t.liters+=l;if(num(e.amount)>0){t.litKc+=num(e.amount);t.litPr=(t.litPr||0)+l}t.litN++}}
  }
  const odo=list.filter(e=>(e.type==='fuel'||e.type==='odo')&&num(e.odo)>0).map(e=>num(e.odo));
  t.kmFuel=odo.length>1?Math.max(...odo)-Math.min(...odo):0;
  t.cost=t.fuel+t.run+t.rep+t.acc;t.net=t.cost-t.friend-t.tripPaid;return t;
}
/* ---------- analýza jízd a spotřeby ---------- */
function analyze(){
  // tachometr se zapisuje nahodile: úsek = od jednoho zápisu km k dalšímu, mezi kterými se tankovalo (na účtence km být nemusí)
  const fuel=S.entries.filter(e=>e.type==='fuel'),rides=S.entries.filter(e=>e.type==='odo'),iv=[];
  const pr=fuel.filter(e=>num(e.liters)>0&&num(e.amount)>0),avgP=pr.length?pr.reduce((x,e)=>x+num(e.amount),0)/pr.reduce((x,e)=>x+num(e.liters),0):0;
  const lit=e=>num(e.liters)>0?num(e.liters):avgP?num(e.amount)/avgP:0; // chybějící litry: odhad z částky a průměrné ceny
  const rd=S.entries.filter(e=>(e.type==='fuel'||e.type==='odo')&&num(e.odo)>0).sort((a,b)=>num(a.odo)-num(b.odo)||(a.date||'').localeCompare(b.date||''));
  let a=rd[0];
  for(const b of rd.slice(1)){const km=num(b.odo)-num(a.odo),da=a.date||'',db=b.date||'';if(km<=0||db<da)continue;
    const fs=fuel.filter(e=>num(e.odo)>0?num(e.odo)>num(a.odo)&&num(e.odo)<=num(b.odo):(e.date||'')>da&&(e.date||'')<=db),l=fs.reduce((x,e)=>x+lit(e),0);
    if(!l||(km<300&&!(a.type==='fuel'&&b.type==='fuel')))continue; // bez tankování nebo moc krátké: spojit s dalším úsekem
    const est=fs.some(e=>!(num(e.liters)>0));
    const rs=rides.filter(r=>num(r.odo)>0?num(r.odo)>num(a.odo)&&num(r.odo)<=num(b.odo):(r.date||'')>da&&(r.date||'')<=db);
    const share={};for(const r of rs)for(const t of r.tags||[])share[t]=(share[t]||0)+(num(r.km)?num(r.km)/km:1);
    for(const t in share)share[t]=Math.min(1,share[t]);
    iv.push({a,b,km,l,est,lp:l/km*100,kc:fs.reduce((x,e)=>x+num(e.amount),0),share});a=b}
  const sum=(arr,f)=>arr.reduce((s,x)=>s+f(x),0),lp=arr=>{const k=sum(arr,x=>x.km);return k?sum(arr,x=>x.l)/k*100:0};
  const tags=[...new Set(iv.flatMap(x=>Object.keys(x.share)))];
  const byTag=tags.map(t=>{const w=iv.filter(x=>(x.share[t]||0)>=.3);return{t,lp:lp(w),n:w.length,km:sum(w,x=>x.km)}}).filter(x=>x.n);
  const base=iv.filter(x=>!Object.keys(x.share).length);
  const kmTag={};for(const r of rides)for(const t of r.tags||[])kmTag[t]=(kmTag[t]||0)+num(r.km);
  const od=S.entries.filter(e=>(e.type==='fuel'||e.type==='odo')&&num(e.odo)>0).map(e=>num(e.odo));
  const kmAll=od.length>1?Math.max(...od)-Math.min(...od):0;
  const costAll=sum(S.entries.filter(e=>TYPES[e.type]?.out&&!isBuy(e)),val),fuelAll=sum(S.entries.filter(e=>e.type==='fuel'),e=>num(e.amount));
  return{iv,avg:lp(iv),base:lp(base),baseN:base.length,byTag,kmTag,kmAll,costAll,fuelAll,rides};
}
function ridesView(){
  const A=analyze(),pct=(x,b)=>b&&x?` <span class="note">(${x>=b?'+':''}${nf((x/b-1)*100,0)} %)</span>`:'';
  const cons=A.iv.length?`<div class="bigrow"><div><div class="big2 num">${nf(A.avg,1)} l/100 km</div><div class="note">průměr z ${nf(A.iv.reduce((s,x)=>s+x.km,0),0)} km</div></div></div>
    ${A.baseN?`<div class="r"><span>Běžná jízda (bez podmínek)</span><span class="num">${nf(A.base,1)} l</span></div>`:''}
    ${A.byTag.map(x=>`<div class="r"><span>${esc(x.t)} <span class="note">· ${x.n}× · ${nf(x.km,0)} km</span></span><span class="num">${nf(x.lp,1)} l${pct(x.lp,A.baseN?A.base:A.avg)}</span></div>`).join('')}`
    :`<p class="note">Stav tachometru zapisuj, kdy chceš. Spotřeba se spočítá, jakmile budou dva zápisy km a mezi nimi aspoň jedno tankování. Čím delší úsek, tím je přesnější.</p>`;
  const kmt=Object.entries(A.kmTag).filter(([,k])=>k>0).sort((a,b)=>b[1]-a[1]);
  const km=`<div class="r"><span>Najeto celkem <span class="note">(z tachometru)</span></span><span class="num">${A.kmAll?nf(A.kmAll,0)+' km':'–'}</span></div>
    ${kmt.map(([t,k])=>`<div class="r"><span>${esc(t)}</span><span class="num">${nf(k,0)} km</span></div>`).join('')}
    <div class="r"><span>Náklady na 1 km</span><span class="num">${A.kmAll?nf(A.costAll/A.kmAll,2)+' Kč':'–'}</span></div>
    <div class="r"><span>${esc(CAR.fuel.n)} na 1 km</span><span class="num">${A.kmAll?nf(A.fuelAll/A.kmAll,2)+' Kč':'–'}</span></div>`;
  const tbl=A.iv.length?`<div class="tblw"><table class="tbl"><thead><tr><th>Do</th><th>km</th><th>l</th><th>l/100</th><th>Podmínky</th></tr></thead><tbody>${A.iv.slice().reverse().map(x=>`<tr><td>${esc(new Date(x.b.date+'T12:00:00').toLocaleDateString('cs-CZ'))}</td><td class="num">${nf(x.km,0)}</td><td class="num">${x.est?'≈ ':''}${nf(x.l,1)}</td><td class="num">${nf(x.lp,1)}</td><td>${esc(Object.keys(x.share).join(', '))}</td></tr>`).join('')}</tbody></table></div><div class="btns"><button class="btn ghost" id="expCons">Export spotřeby (CSV)</button></div>`:'';
  const list=A.rides.filter(inPer);
  return `<div class="tabview"><section class="card split"><h2>Spotřeba</h2>${cons}</section><section class="card split"><h2>Kilometry a cena za km</h2>${km}</section>${tbl?`<section class="card"><h2>Úseky mezi zápisy tachometru</h2>${tbl}</section>`:''}<section class="card"><div class="tabsum"><h2 style="margin:0">Jízdy – ${perLbl()}</h2><button class="btn ghost" id="rideBtn">+ Jízda</button></div>${listHTML(list)}</section></div>`;
}
function consCSV(){const A=analyze(),q=x=>'"'+String(x??'').replace(/"/g,'""')+'"',dn=x=>String(Math.round(x*100)/100).replace('.',',');
  const h=['Od','Do','Tachometr od','Tachometr do','Km','Litry','l/100 km','Kč','Kč/km',...new Set(A.iv.flatMap(x=>Object.keys(x.share)))];
  const tg=h.slice(9);
  return '﻿'+[h.map(q).join(';'),...A.iv.map(x=>[x.a.date,x.b.date,x.a.odo,x.b.odo,dn(x.km),dn(x.l),dn(x.lp),dn(x.kc),dn(x.kc/x.km),...tg.map(t=>x.share[t]?dn(x.share[t]*100)+' %':'')].map(q).join(';'))].join('\r\n')}
function lastOdo(){return S.entries.filter(e=>num(e.odo)>0&&(e.type==='fuel'||e.type==='odo')).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||num(b.odo)-num(a.odo))[0]}
const daysTo=iso=>Math.round((Date.parse(iso+'T12:00')-Date.parse(today()+'T12:00'))/864e5);
const expCls=iso=>{if(!iso)return'';const d=daysTo(iso);return d<0?' bad':d<=30?' warn':''};
const lastDoc=c=>S.entries.filter(e=>e.type==='doc'&&e.cat===c).sort((a,b)=>(b.to||b.date||'').localeCompare(a.to||a.date||'')||(b.ts||0)-(a.ts||0))[0];
function docsView(){
  const tiles=DOC_KINDS.filter(k=>k.tile).map(k=>{const d=lastDoc(k.n);
    const st=!d?'Přidat':d.to?(daysTo(d.to)<0?'Propadlé '+dmy(d.to):'do '+dmy(d.to)):d.num||'Uloženo';
    return `<button class="dt${d?' has':''}${d?expCls(d.to):''}" data-dk="${esc(k.n)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${k.ic}</svg><b>${esc(k.n)}</b><small>${esc(st)}</small></button>`}).join('');
  const all=S.entries.filter(e=>e.type==='doc');
  return `<div class="tabview"><section class="card"><div class="tabsum"><h2 style="margin:0">Dokumenty</h2><button class="btn ghost" id="docBtn">+ Přidat</button></div><div class="dgrid">${tiles}</div><p class="note">Ťukni na dokument – vyfoť ho, vyber z galerie nebo nahraj soubor. Částka, data a číslo se přečtou samy a platba se zapíše do nákladů. Soubory se ukládají na Google Disk do složky „${esc(FOLDERS.docFolderId)}“.</p></section><section class="card"><h2>Všechny dokumenty</h2>${all.length?'<div class="list">'+all.sort((a,b)=>(a.cat||'').localeCompare(b.cat||'','cs')||(b.date||'').localeCompare(a.date||'')).map(rowHTML).join('')+'</div>':'<div class="empty">Zatím žádné dokumenty.</div>'}</section></div>`;
}
function rowHTML(e){
  const d=new Date(e.date+'T12:00:00'),dd=isNaN(d)?'':d.getDate(),mm=isNaN(d)?'':d.toLocaleDateString('cs-CZ',{month:'short'});
  let title='',sub='';
  if(e.type==='fuel'){title=num(e.liters)?nf(e.liters)+' l '+CAR.fuel.gen:'Tankování';const pl=num(e.liters)?num(e.amount)/num(e.liters):0;sub=[pl?nf(pl)+' Kč/l':'',num(e.odo)?nf(e.odo,0)+' km':'',e.place,e.note].filter(Boolean).join(' · ')}
  else if(e.type==='doc')return `<button class="it" data-id="${esc(e.id)}"><div class="d doc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg></div><div class="t"><div>${esc(e.note||e.cat)}${e.rc?.drive?'<span class="pill">na Disku</span>':e.rc?'<span class="pill w">čeká na nahrání</span>':''}</div><div>${esc([e.note?e.cat:'',e.num,e.to?'platí do '+dmy(e.to):e.date?dmy(e.date):''].filter(Boolean).join(' · '))}</div></div><div class="a num">${num(e.amount)?'−'+esc(kc(e.amount)):''}</div></button>`;
  else if(e.type==='odo'){const tg=e.tags||[];return `<button class="it" data-id="${esc(e.id)}"><div class="d"><b>${esc(dd)}</b>${esc(mm)}</div><div class="t"><div>${tg.length?tg.map(t=>`<span class="tg">${esc(t)}</span>`).join(''):num(e.odo)?'Stav tachometru':'Jízda'}</div><div>${esc([num(e.km)?'ujeto '+nf(e.km,0)+' km':'',e.note].filter(Boolean).join(' · '))}</div></div><div class="a num km">${num(e.odo)?esc(nf(e.odo,0))+' km':''}</div></button>`}
  else if(e.type==='friend'){title=e.who||'Spolujízda';sub=e.note||''}
  else if(e.type==='trip'){const c=tripCalc(e);title=(e.note||'Služební cesta');sub=num(e.km)?nf(e.km,0)+' km · '+CAR.fuel.n.toLowerCase()+' '+kc(c.f)+' · amortizace '+kc(c.a):'celková náhrada'}
  else{title=e.note||e.cat;sub=[e.note?e.cat:'',e.place].filter(Boolean).join(' · ')}
  const pill=(e.type==='trip'?(e.paid?'<span class="pill">proplaceno</span>':'<span class="pill w">čeká</span>'):'')+(e.rc?`<span class="pill${e.rc.drive?'':' w'}" title="${e.rc.drive?'Účtenka je na Google Disku':'Účtenka čeká na nahrání na Disk'}">účtenka</span>`:'');
  const inc=!TYPES[e.type].out;
  return `<button class="it" data-id="${esc(e.id)}"><div class="d"><b>${esc(dd)}</b>${esc(mm)}</div><div class="t"><div>${esc(title)}${pill}</div><div>${esc(sub)}</div></div><div class="a num ${inc?'in':isBuy(e)?'buy':''}">${inc?'+':'−'}${esc(kc(val(e)))}</div></button>`;
}
function listHTML(list){
  if(!list.length)return '<div class="empty">Zatím tu nic není. Přidej první záznam tlačítkem +.</div>';
  return '<div class="list">'+list.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)).map(rowHTML).join('')+'</div>';
}
function render(){
  const ys=new Set([new Date().getFullYear(),...S.entries.map(e=>+(e.date||'').slice(0,4)).filter(Boolean)]);
  $('year').innerHTML=PERS.map(([k,n])=>`<option value="${k}" ${S.per===k?'selected':''}>${n}</option>`).join('')+'<option disabled>──────</option>'+[...ys].sort((a,b)=>b-a).map(y=>`<option value="${y}" ${!S.per&&y==S.year?'selected':''}>Rok ${y}</option>`).join('');
  const L=yearEntries(),t=totals(L);
  $('net').textContent=kc(t.net);$('kCost').textContent=kc(t.cost);$('kFr').textContent=kc(t.friend);$('kTrip').textContent=kc(t.tripPaid);
  $('kPerKm').textContent=t.kmFuel>0?nf(t.fuel/t.kmFuel)+' Kč':'–';
  $('netsub').hidden=!(t.tripWait>0);$('netsub').textContent=t.tripWait>0?'+ čeká na proplacení '+kc(t.tripWait):'';
  $('tabs').innerHTML='<div class="brand"><img src="icon-192.png" alt="">'+esc(CAR.name)+'</div>'+[['home','Přehled'],...Object.entries(TYPES).filter(([k,v])=>!v.hide&&(!v.grp||k==='friend')).map(([k,v])=>v.grp?['nah','Náhrady']:[k,v.s||v.n])].map(([k,n])=>`<button data-tab="${k}" aria-current="${S.tab===k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>${n}</button>`).join('')+'<div class="kbd">Klávesa N = nový záznam</div>';
  if(TYPES[S.tab]?.hide)S.tab='home';
  idsHTML();
  {const lo=lastOdo();$('odoVal').textContent=lo?nf(lo.odo,0)+' km':'Stav km'}
  $('ttl').textContent=S.tab==='home'?'Přehled':S.tab==='nah'?'Náhrady':TYPES[S.tab].n;
  const v=$('view');
  if(S.tab==='home'){
    const MN0=['led','úno','bře','dub','kvě','čvn','čvc','srp','zář','říj','lis','pro'],MF0=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
    let keys=[];if(S.per){let [y,mo]=perStart().split('-').map(Number);const [ty,tm]=today().split('-').map(Number);while(y<ty||(y===ty&&mo<=tm)){keys.push(y+'-'+String(mo).padStart(2,'0'));if(++mo>12){mo=1;y++}}}
    else keys=Array.from({length:12},(_,i)=>S.year+'-'+String(i+1).padStart(2,'0'));
    const m=keys.map(()=>0);
    for(const e of L){const i=keys.indexOf((e.date||'').slice(0,7));if(i<0||isBuy(e)||!TYPES[e.type].out)continue;m[i]+=val(e)}
    const multiY=new Set(keys.map(k=>k.slice(0,4))).size>1;
    const MN=keys.map(k=>MN0[+k.slice(5)-1]),MF=keys.map(k=>MF0[+k.slice(5)-1]+(multiY||S.per?' '+k.slice(0,4):''));
    const curM=keys.indexOf(today().slice(0,7));
    const mx0=Math.max(1000,...m),mag=10**Math.floor(Math.log10(mx0/4)),step=[1,2,2.5,5,10].map(k=>k*mag).find(k=>k*4>=mx0),mx=step*Math.ceil(mx0/step);
    const ticks=Array.from({length:Math.round(mx/step)+1},(_,i)=>i*step);
    const parts=[[CAR.fuel.n,t.fuel],['Provoz',t.run+t.acc],['Opravy',t.rep]];
    v.innerHTML=`<div class="dash"><div class="col"><section class="card c-m"><div class="chd"><h2>Výdaje${S.per?' – '+perLbl():' po měsících'}</h2><span class="num" id="chCap">${kc(t.cost)}</span></div><div class="chart"><div class="yax">${ticks.map((v,i)=>`<span style="bottom:${v/mx*100}%">${nf(v,0)}</span>`).join('')}</div><div class="plot">${ticks.map(v=>`<em style="bottom:${v/mx*100}%"></em>`).join('')}<div class="bars">${m.map((x,i)=>`<button class="bar${i===curM?' cur':''}" data-m="${i}" data-v="${MF[i]}: ${kc(x)}" aria-label="${MF[i]} ${kc(x)}"><i style="height:${x/mx*100}%"></i></button>`).join('')}</div></div><span></span><div class="mlab">${MN.map((x,i)=>`<span${i===curM?' class="cur"':''}>${x}</span>`).join('')}</div></div></section>
    <section class="card split c-s"><h2>Kam jdou peníze</h2>${parts.map(([n,x])=>`<div class="r" style="display:block"><div style="display:flex;justify-content:space-between"><span>${n}</span><span class="num">${kc(x)}</span></div><div class="meter"><i style="width:${t.cost?x/t.cost*100:0}%"></i></div></div>`).join('')}<div class="r"><span>Najeto <span class="note">(z tachometru)</span></span><span class="num">${t.kmFuel?nf(t.kmFuel,0)+' km':'–'}</span></div><div class="r"><span>Natankováno</span><span class="num">${nf(t.liters,1)} l</span></div>${t.buy?`<div class="r"><span>Pořízení auta <span class="note">(nepočítá se do nákladů)</span></span><span class="num">${kc(t.buy)}</span></div>`:''}</section>
    </div><div class="col"><section class="card c-r"><h2>Poslední záznamy</h2>${listHTML(L.filter(e=>e.type!=='doc').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)).slice(0,10))}</section></div>
    <section class="card c-y"><h2>Synchronizace a záloha</h2>
      <p class="note" id="status">${esc(statusText)}</p><p class="note">Data jsou v zařízení a synchronizují se přes Google Disk mezi telefonem a PC. Funguje i offline – synchronizace proběhne, až budeš online.</p>
      <div class="btns"><button class="btn" id="syncBtn">Synchronizovat</button><button class="btn ghost" id="connBtn">Připojení</button><button class="btn ghost" id="expJson">Záloha (JSON)</button><button class="btn ghost" id="expCsv">Export do Excelu (CSV)</button><button class="btn ghost" id="impBtn">Obnovit ze zálohy</button><button class="btn ghost" id="setBtn">Sazby služebních cest</button></div>
      <div id="dumpBox"></div></section></div>`;
  }else{
    const list=L.filter(e=>e.type===S.tab),ty=TYPES[S.tab];let sum=0;list.forEach(e=>{if(!isBuy(e))sum+=val(e)});
    let extra='';
    if(S.tab==='run'&&t.buy)extra=`<p class="note">Bez pořízení auta (${kc(t.buy)}), to se do nákladů nepočítá.</p>`;
    if(S.tab==='odo'){v.innerHTML=ridesView();return}
    if(S.tab==='doc'){v.innerHTML=docsView();return}
    if(S.tab==='nah'){const fr=L.filter(e=>e.type==='friend'),tr=L.filter(e=>e.type==='trip'),sf=fr.reduce((a,e)=>a+val(e),0);
      const by={};fr.forEach(e=>by[e.who||'?']=(by[e.who||'?']||0)+num(e.amount));
      v.innerHTML=`<div class="tabview"><section class="card"><div class="tabsum"><h2 style="margin:0">Náhrady – ${perLbl()}</h2><span class="num" style="color:var(--grn)">+${kc(sf+t.tripPaid+t.tripWait)}</span></div><div class="split"><div class="r"><span>Spolujízda</span><span class="num">${kc(sf)}</span></div><div class="r"><span>Služební cesty – proplaceno</span><span class="num">${kc(t.tripPaid)}</span></div><div class="r"><span>Služební cesty – čeká na proplacení</span><span class="num">${kc(t.tripWait)}</span></div>${Object.keys(by).length>1?Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([w,x])=>`<div class="r"><span class="note">${esc(w)}</span><span class="num note">${kc(x)}</span></div>`).join(''):''}</div><div class="btns"><button class="btn ghost" id="nahFr">+ Spolujízda</button><button class="btn ghost" id="nahTr">+ Služební cesta</button></div></section><section class="card">${listHTML([...fr,...tr])}</section></div>`;return}
    if(S.tab==='trip')extra=`<p class="note">Proplaceno ${kc(t.tripPaid)} · čeká ${kc(t.tripWait)}. Ťukni na cestu a přepni stav.</p>`;
    if(S.tab==='fuel'){const iv=analyze().iv.filter(x=>inPer(x.b)),ik=iv.reduce((a,x)=>a+x.km,0),il=iv.reduce((a,x)=>a+x.l,0),miss=t.fuelN-t.litN;
      extra=`<p class="note">${[t.liters?nf(t.liters,1)+' l':'',t.litPr?'průměr '+nf(t.litKc/t.litPr)+' Kč/l':'',t.kmFuel?'ujeto '+nf(t.kmFuel,0)+' km':'',ik?'spotřeba '+(ik<1500||iv.some(x=>x.est)?'asi ':'')+nf(il/ik*100,1)+' l/100 km (z '+nf(ik,0)+' km)':''].filter(Boolean).join(' · ')}</p>${miss?`<p class="note">Litry chybí u ${miss} z ${t.fuelN} tankování, součet litrů proto není úplný.</p>${list.some(needLit)?`<div class="btns"><button class="btn ghost" id="litBtn">Doplnit litry z účtenek</button></div>`:''}`:''}${!ik&&t.fuelN?'<p class="note">Spotřeba se ukáže, až budou dva zápisy tachometru a mezi nimi tankování.</p>':''}`}
    if(S.tab==='friend'){const by={};list.forEach(e=>by[e.who||'?']=(by[e.who||'?']||0)+num(e.amount));extra=Object.keys(by).length?'<div class="split">'+Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([w,x])=>`<div class="r"><span>${esc(w)}</span><span class="num">${kc(x)}</span></div>`).join('')+'</div>':''}
    v.innerHTML=`<div class="tabview"><section class="card"><div class="tabsum"><h2 style="margin:0">${ty.n} – ${perLbl()}</h2><span class="num" style="color:${ty.out?'var(--cor)':'var(--grn)'}">${ty.out?'−':'+'}${kc(sum)}</span></div>${extra}</section><section class="card">${listHTML(list)}</section></div>`;
    if($('litBtn'))$('litBtn').onclick=()=>fillLiters(true);
  }
}

/* ---------- form ---------- */
let formImg=null,formRcDrop=false,formUrl='';
const RC_TYPES=['fuel','run','rep','doc'],SCAN_TYPES=['fuel','run','rep'];
function openForm(type,e,lock){
  if(e&&!e.date)e={...e,date:today()};
  e=e?{...e}:{type,date:today(),cons:S.settings.cons,price:S.settings.price,rate:S.settings.rate,paid:false};
  const p=$('panel'),isNew=!e.id;
  const friends=[...new Set(S.entries.filter(x=>x.type==='friend'&&x.who).map(x=>x.who))];
  const F=(k,l,t='text',x='')=>`<label class="f"><span>${l}</span><input name="${k}" type="${t}" ${t==='number'?'inputmode="decimal" step="any"':''} value="${esc(e[k]??'')}" ${x}></label>`;
  let body='';
  const more=(x,lab)=>`<details class="more"><summary>${lab}</summary>${x}</details>`;
  const D=F('date','Datum','date','required');
  if(e.type==='doc'){const k=e.cat?docKind(e.cat):null;
    body=`<label class="f"><span>Druh dokumentu</span><select name="cat" id="docCat" required><option value="" disabled ${e.cat?'':'selected'}>Vyber druh…</option>${TYPES.doc.cats.map(c=>`<option ${c===e.cat?'selected':''}>${c}</option>`).join('')}</select></label>${F('note','Název / pojišťovna (nepovinné)')}`
    +(k?.num?F('num',k.num):'')
    +(k?.valid?`<div class="g2">${F('from','Platí od','date')}${F('to','Platí do','date')}</div>`:'')
    +(k?.cost?`<div class="g2">${F('amount','Částka (Kč)','number')}${F('date','Datum platby','date','required')}</div><p class="note">Částka se zapíše do nákladů: ${esc(TYPES[k.cost[0]].n)} → ${esc(k.cost[1])}.</p>`:F('date','Datum','date','required'))
    +(!isNew&&k?`<p class="note"><button type="button" class="lnk" id="docRenew">+ Nový ${esc(k.n.toLowerCase())} (obnova na další období)</button></p>`:'')}
  else if(e.type==='odo'){const lo=lastOdo(),tg=e.tags||[];e.tagx=tg.filter(x=>!TAGS.includes(x)).join(', ');
    body=`<div class="g2">${F('km','Ujeto km','number')}${F('odo','Stav tachometru','number')}</div>${D}<div class="f"><span>Podmínky jízdy</span><div class="tags">${TAGS.map(t=>`<label class="tag"><input type="checkbox" name="tag" value="${esc(t)}" ${tg.includes(t)?'checked':''}><span>${esc(t)}</span></label>`).join('')}</div></div>${F('tagx','Jiné podmínky (oddělit čárkou)')}`;body+=`${lo&&lo.id!==e.id?`<p class="note">Naposledy ${nf(lo.odo,0)} km (${new Date(lo.date+'T12:00:00').toLocaleDateString('cs-CZ')}) · <button type="button" class="lnk" id="odoEdit">upravit</button></p>`:''}${more(F('note','Poznámka'),'Poznámka')}`}
  else if(e.type==='fuel')body=`<div class="g2">${F('amount','Částka (Kč)','number','required')}${D}</div>${e.place?F('place','Pumpa'):''}${more(`<div class="g2">${F('liters','Litrů','number')}${F('odo','Tachometr (km)','number')}</div>${e.place?'':F('place','Pumpa')}${F('note','Poznámka')}`,e.place?'Další údaje – litry, km':'Další údaje – litry, km, pumpa')}`;
  else if(e.type==='friend')body=`<div class="g2">${F('who','Kdo','text','list="fl" required')}${F('amount','Částka (Kč)','number','required')}</div><datalist id="fl">${friends.map(f=>`<option value="${esc(f)}">`).join('')}</datalist>${D}${more(F('note','Za co'),'Poznámka')}`;
  else if(e.type==='trip')body=`<div class="g2">${F('note','Kam')}${F('km','Km celkem','number','required')}</div><div class="g2">${D}<label class="f"><span>Stav</span><select name="paid"><option value="0" ${!e.paid?'selected':''}>Čeká na proplacení</option><option value="1" ${e.paid?'selected':''}>Proplaceno</option></select></label></div><div class="calc" id="calc"></div>${more(`<div class="g2">${F('cons','Spotřeba l/100 km','number')}${F('price',CAR.fuel.n+' Kč/l','number')}</div>${F('rate','Amortizace (Kč/km)','number')}`,'Sazby')}`;
  else body=`<label class="f"><span>Kategorie</span><select name="cat" required><option value="" disabled ${e.cat?'':'selected'}>Vyber kategorii…</option>${TYPES[e.type].cats.map(c=>`<option ${c===e.cat?'selected':''}>${c}</option>`).join('')}</select></label>${F('note','Název')}<div class="g2">${F('amount','Částka (Kč)','number','required')}${D}</div>${e.place?F('place','Místo / obchod'):more(F('place','Obchod'),'Obchod')}`;
  p.innerHTML=`<h3>${e.type==='odo'?(isNew?'Jízda / stav km':'Upravit jízdu'):e.type==='doc'?(isNew?'Nový dokument':'Dokument'):isNew?'Nový záznam':'Upravit záznam'}</h3>${isNew&&e.scanned?'<p class="note">Načteno z účtenky – zkontroluj údaje a ulož.</p>':''}${isNew&&(!lock||lock==='nah'||e.scanned)?`<div class="types">${Object.entries(TYPES).filter(([,v])=>v.form!==false&&(lock!=='nah'||v.grp==='nah')).map(([k,v])=>`<button type="button" data-ty="${k}" aria-pressed="${k===e.type}">${v.n}</button>`).join('')}</div>`:''}<form id="frm" data-type="${e.type}">${RC_TYPES.includes(e.type)?'<div class="rc" id="rc"></div>':''}${body}<div class="btns"><button class="btn" type="submit">Uložit</button><button class="btn ghost" type="button" data-close>Zrušit</button>${isNew?'':'<button class="btn red" type="button" id="del">Smazat</button>'}</div></form>`;
  $('sheet').classList.add('on');
  const frm=$('frm');
  if(matchMedia('(hover:hover) and (min-width:1000px)').matches)setTimeout(()=>frm.querySelector('input,select')?.focus(),30);
  const upd=()=>{if(e.type!=='trip')return;const d=Object.fromEntries(new FormData(frm));const c=tripCalc(d);$('calc').innerHTML=`<div class="r"><span>${CAR.fuel.n} ${nf(num(d.km)*num(d.cons)/100,1)} l</span><span class="num">${kc(c.f)}</span></div><div class="r"><span>Amortizace</span><span class="num">${kc(c.a)}</span></div><div class="tot num">${kc(c.t)}</div>`};
  frm.addEventListener('input',upd);upd();
  p.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>openForm(b.dataset.ty,null,lock==='nah'?'nah':undefined));
  const rcBox=$('rc');
  const rcDraw=async()=>{if(!rcBox)return;
    if(formUrl){URL.revokeObjectURL(formUrl);formUrl=''}
    let img=formImg;if(!img&&!formRcDrop&&e.rc&&!e.rc.drive)img=await idb.get(e.id).catch(()=>null);
    const isDoc=e.type==='doc';
    const btns=isDoc?`<div class="rb rb3"><button type="button" class="btn ghost" data-ph="cam">📷 Vyfotit</button><button type="button" class="btn ghost" data-ph="gal">🖼 Z galerie</button><button type="button" class="btn ghost" data-ph="doc">📄 Nahrát soubor</button></div>`:`<div class="rb"><button type="button" class="btn ghost" data-ph="cam">📷 Vyfotit účtenku</button><button type="button" class="btn ghost" data-ph="gal">🖼 Z galerie</button></div>`;
    rcBox.blob=img||null;
    if(img){formUrl=URL.createObjectURL(img);rcBox.innerHTML=`${img.type==='application/pdf'?'<a class="pdf" href="'+formUrl+'" target="_blank" rel="noopener">PDF</a>':`<img src="${formUrl}" alt="" id="rcImg">`}<div class="t">${isDoc?'Soubor přiložen':'Účtenka přiložena'}<small>${hasToken()||!L.clientId?'Nahraje se na Google Disk při synchronizaci.':'Nahraje se na Google Disk, až synchronizuješ.'}</small></div>${isDoc?'<button type="button" class="btn" data-ph="dl">⬇ Stáhnout</button>':''}<button type="button" class="btn ghost" data-ph="del">Odebrat</button>`}
    else if(e.rc?.drive&&!formRcDrop)rcBox.innerHTML=`<div class="t">${isDoc?'Soubor je na Google Disku':'Účtenka je na Google Disku'}<small><a href="https://drive.google.com/file/d/${esc(e.rc.drive)}/view" target="_blank" rel="noopener">Otevřít na Disku</a></small></div>${isDoc?'<button type="button" class="btn" data-ph="dl">⬇ Stáhnout</button>':''}<button type="button" class="btn ghost" data-ph="del">Odebrat</button>${btns}`;
    else if(e.rc&&!formRcDrop)rcBox.innerHTML=`<div class="t">Účtenka čeká na nahrání<small>Fotka je v jiném zařízení – nahraje se, až tam synchronizuješ.</small></div>`;
    else rcBox.innerHTML=btns;
  };
  if(rcBox){rcBox.onclick=ev=>{const b=ev.target.closest('[data-ph]');
      if(ev.target.id==='rcImg'){const z=document.createElement('div');z.className='zoom';z.innerHTML=`<img src="${formUrl}" alt="">`;z.onclick=()=>z.remove();document.body.appendChild(z);return}
      if(!b)return;const k=b.dataset.ph;
      if(k==='cam')$('camFile').click();else if(k==='gal')$('galFile').click();else if(k==='doc')$('docFile').click();else if(k==='dl')saveDocFile(e,rcBox.blob);else if(k==='del'){formImg=null;formRcDrop=true;rcDraw()}};
    rcBox.redraw=rcDraw;rcDraw()}
  p.querySelector('[data-close]').onclick=close;
  if(e.type==='doc'){frm.refill=patch=>openForm('doc',{...e,...Object.fromEntries(new FormData(frm)),...patch},lock);
    $('docCat').onchange=()=>frm.refill({});
    const rn=$('docRenew');if(rn)rn.onclick=()=>{const x=lastDoc(e.cat)||e;formImg=null;openForm('doc',{type:'doc',cat:e.cat,note:x.note,num:x.num,date:today(),from:x.to?addDays(x.to,1):'',to:x.to?addYear(addDays(x.to,1)):''},true)}}
  const del=$('del');if(del)del.onclick=async()=>{if(del.dataset.c){close();try{await remove(e.id);if(e.type==='doc'&&e.costId&&S.entries.some(x=>x.id===e.costId))await remove(e.costId);toast('Smazáno')}catch(err){toast('Nepodařilo se smazat')}}else{del.dataset.c=1;del.textContent='Opravdu smazat?'}};
  frm.onsubmit=async ev=>{ev.preventDefault();if(photoBusy){await photoBusy;photoBusy=null}const d=Object.fromEntries(new FormData(frm));
    const out={...e,...d,id:e.id||uidGen(),ts:e.ts||Date.now()};delete out.scanned;
    for(const k of ['amount','liters','odo','km','cons','price','rate'])if(k in d)out[k]=num(d[k]);
    if('paid' in d)out.paid=d.paid==='1';
    if(out.type==='trip'){S.settings={...S.settings,cons:out.cons,price:out.price,rate:out.rate};saveSettings().catch(()=>{})}
    if(!out.date)out.date=today();
    if(RC_TYPES.includes(out.type)&&formImg){out.rc={pending:true};try{await idb.put(out.id,formImg)}catch(_){delete out.rc;toast('Fotku účtenky se nepodařilo uložit')}}
    else if(formRcDrop||!RC_TYPES.includes(out.type)){delete out.rc;idb.del(out.id).catch(()=>{})}
    if(out.type==='odo'){out.tags=[...frm.querySelectorAll('[name=tag]:checked')].map(x=>x.value).concat(String(d.tagx||'').split(',').map(x=>x.trim()).filter(Boolean));delete out.tag;delete out.tagx;
      if(!(out.odo>0)&&!(out.km>0)){toast('Zadej ujeté km nebo stav tachometru');return}
      if(!(out.km>0)&&out.odo>0){const pv=S.entries.filter(x=>x.id!==out.id&&(x.type==='fuel'||x.type==='odo')&&num(x.odo)>0&&num(x.odo)<out.odo).sort((a,b)=>num(b.odo)-num(a.odo))[0];if(pv)out.km=out.odo-num(pv.odo)}}
    if(out.type==='doc'){const k=docKind(out.cat),c=out.costId&&S.entries.find(x=>x.id===out.costId);
      if(!k.valid){delete out.from;delete out.to}
      if(k.cost&&out.amount>0){const ce={...(c||{}),id:c?c.id:uidGen(),ts:c?.ts||Date.now(),type:k.cost[0],cat:k.cost[1],date:out.date,amount:out.amount,note:c?.note||out.note||out.cat,docId:out.id};out.costId=ce.id;await persist(ce)}
      else{if(c)await remove(c.id);delete out.costId;if(!k.cost)delete out.amount}}
    close();if(!S.per)S.year=+out.date.slice(0,4);S.tab=TYPES[out.type].hide?'home':TYPES[out.type].grp||out.type;
    try{await persist(out);toast(out.costId?'Uloženo · částka je v nákladech ('+docKind(out.cat).cost[1]+')':out.rc?.pending&&!hasToken()?'Uloženo · soubor se nahraje na Disk po synchronizaci':'Uloženo')}catch(err){toast('Uložení selhalo: '+(err.code||'chyba'))}
  };
}
const newEntry=()=>S.tab==='nah'?openForm('friend',null,'nah'):openForm(S.tab==='home'?'fuel':S.tab,null,S.tab!=='home');
/* stažení dokladu do zařízení */
async function saveDocFile(e,blob){
  try{
    if(!blob){if(!e.rc?.drive)return;toast('Stahuji…',30000);await getToken();blob=await (await gapi('/drive/v3/files/'+encodeURIComponent(e.rc.drive)+'?alt=media')).blob()}
    const ext=blob.type==='application/pdf'?'pdf':blob.type==='image/png'?'png':'jpg';
    const name=([e.cat,e.note].filter(Boolean).join(' – ')+(e.date?' ('+e.date+')':'')).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.'+ext;
    const file=new File([blob],name,{type:blob.type||'application/octet-stream'});
    if(/iP(hone|ad|od)/.test(navigator.userAgent)&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});toast('Ulož přes „Uložit do Souborů“');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('Staženo: '+name,3500);
  }catch(err){if(err?.name==='AbortError'){toast('Zrušeno');return}toast('Stažení se nepodařilo: '+(err.message||'chyba'),4000)}
}
function camMenu(){const p=$('panel');
  p.innerHTML=`<h3>Účtenka</h3><p class="note">Údaje se z účtenky vyplní samy.</p><div class="pick"><button class="btn" data-pk="camFile">📷 Vyfotit</button><button class="btn ghost" data-pk="galFile">🖼 Vybrat z galerie</button><button class="btn ghost" data-close>Zrušit</button></div>`;
  $('sheet').classList.add('on');p.querySelector('[data-close]').onclick=close;
  p.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{close();$(b.dataset.pk).click()})}
function close(){$('sheet').classList.remove('on');formImg=null;formRcDrop=false;if(formUrl){URL.revokeObjectURL(formUrl);formUrl=''}}

/* ---------- receipt scan ---------- */
let canScan=false,scanning=false;
function initScan(){canScan=true} // Gemini, když je klíč; jinak čtení přímo v telefonu (Tesseract)
function shrink(file,max=1800){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('obrázek nejde zpracovat')),'image/jpeg',.82)};
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('obrázek nejde otevřít'))};im.src=u})}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
/* fotka z fotoaparátu/galerie: do otevřeného formuláře, jinak nový záznam */
let photoBusy=null;
async function photo(file){
  const wasOpen=$('sheet').classList.contains('on')&&!!$('rc');
  if(wasOpen&&$('frm')?.dataset.type==='doc'){
    const pr=file.type==='application/pdf'?Promise.resolve(file):shrink(file,2600);photoBusy=pr.catch(()=>null);
    try{formImg=await pr;formRcDrop=false;$('rc')?.redraw()}catch(_){toast('Soubor nejde otevřít');return}
    if(formImg.type!=='application/pdf'&&!$('del'))scanDoc(formImg);else if(formImg.type==='application/pdf')toast('PDF je přiložené – údaje vyplň ručně');
    return}
  if(file.type==='application/pdf'){toast('PDF jde přiložit jen k dokumentu');return}
  const pr=shrink(file);photoBusy=pr.catch(()=>null);
  let blob;try{blob=await pr}catch(_){toast('Fotku nejde otevřít');return}
  const open=$('sheet').classList.contains('on')&&$('rc');
  if(wasOpen&&!open)return; // formulář mezitím zavřen
  if(open){formImg=blob;formRcDrop=false;$('rc').redraw();if(canScan&&!$('del'))scan(blob,true,file);return}
  if(canScan){scan(blob,false,file);return}
  openForm(SCAN_TYPES.includes(S.tab)?S.tab:'fuel');formImg=blob;$('rc')?.redraw();
}
/* ---------- čtení dokumentů (pojistka, známka, TP, STK…) ---------- */
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const addYear=iso=>{const d=new Date(iso+'T12:00');d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return d.toISOString().slice(0,10)};
const DOC_RULES=[['Dálniční známka',/dalnicn|e-?znamk|edalnice|vignet|casov[ae] zpoplatn/],['Havarijní pojištění',/havarij|kasko/],['Povinné ručení',/povinn\w* ruc|odpovednost\w* z provozu|zelena karta|mezinarodni karta/],['STK protokol',/technick\w* prohlid|stanice technick|protokol o (technick|mereni)|\bstk\b|mereni emis/],['Technický průkaz',/technick\w* prukaz|osvedceni o registraci|registracni znack/],['Kupní smlouva',/kupni smlouv/],['Servisní knížka',/servisni knizk/]];
const INSURERS=[['Kooperativa',/kooperativ/],['Allianz',/allianz/],['Generali Česká',/generali|ceska pojist/],['ČPP',/\bcpp\b|podnikatelsk/],['ČSOB Pojišťovna',/csob/],['Direct',/direct/],['UNIQA',/uniqa/],['Slavia',/slavia/],['Pillow',/pillow/],['HVP',/hasicsk/],['Wüstenrot',/wustenrot/],['MetLife',/metlife/]];
function parseDoc(raw,cat){
  const lines=String(raw).split(/\r?\n/).map(x=>x.trim()).filter(Boolean),pl=lines.map(plain),all=pl.join('\n');
  if(!cat)cat=(DOC_RULES.find(([,r])=>r.test(all))||[''])[0];
  const k=cat?docKind(cat):{};
  const money=t=>[...t.replace(/\d{1,2}\s?\.\s?\d{1,2}\s?\.\s?\d{2,4}/g,' ').matchAll(/(\d{1,3}(?:[ .]\d{3})+|\d+)(?:\s?[,.]\s?(\d{2}|-{1,2}))?\s?(?:kc|czk|,-)/g)].map(m=>+(m[1].replace(/[ .]/g,'')+'.'+(m[2]&&/\d/.test(m[2])?m[2]:'00'))).filter(x=>x>=50&&x<2e6);
  let amount=0;const AK=/pojistn|celkem|cena|k uhrad|uhrad|zaplac|castk|rocni|platb|poplat|suma/;
  pl.forEach((t,i)=>{if(AK.test(t)&&!/dph|zaklad|sleva|limit|plneni do|spoluucast/.test(t))for(const j of [i,i+1])for(const v of money(pl[j]||''))if(v>amount)amount=v});
  if(!amount){const v=pl.filter(t=>!/limit|plneni|spoluucast/.test(t)).flatMap(money);if(v.length)amount=Math.max(...v)}
  const ds=[];pl.forEach((t,i)=>{for(const m of t.replace(/(?<=\d)o(?=\d)/g,'0').matchAll(/(?<!\d)(\d{1,2})\s?\.\s?(\d{1,2})\s?\.\s?(\d{4})(?!\d)/g)){const d=+m[1],mo=+m[2],y=+m[3];if(d>=1&&d<=31&&mo>=1&&mo<=12&&y>1990&&y<2045)ds.push({iso:`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`,t,i,at:m.index})}});
  const near=re=>{const x=ds.find(d=>re.test(d.t.slice(Math.max(0,d.at-40),d.at)));return x?x.iso:''};
  let from=near(/\bod\b|pocat|zacat|zahaj|platn\w* od|ucinn/),to=near(/\bdo\b|konec|konc|vyprs|platn\w* do|plati do/);
  if(from&&to&&to<=from)to='';
  let date=near(/datum (vystav|uzavr|sjedn|platb|prodej|nakup)|vystaven|uzavren|sjednan|zaplacen|dne\b/)||'';
  if(cat==='STK protokol'){const n=near(/pristi|platnost|plati do|dalsi/);if(n)to=n;if(!date)date=ds.find(d=>d.iso!==to)?.iso||''}
  if(k.valid&&from&&!to&&cat!=='STK protokol')to=addYear(from);
  if(!date)date=from||(ds.length?ds[0].iso:'');
  if(date>today())date=today();
  let numv='';const up=lines.join('\n').toUpperCase();
  if(k.num==='SPZ'){const m=up.match(/\b(\d[A-Z]{1,2}\d)\s?(\d{3,4})\b/);if(m)numv=m[1]+' '+m[2]}
  else if(/smlouv/i.test(k.num||'')){const m=all.match(/(?:smlouv\w*|pojistk\w*|polic\w*)\D{0,25}?(\d[\d\/-]{5,14}\d)/);if(m)numv=m[1]}
  else if(k.num){const m=all.match(/(?:cislo|c\.)\s*(?:protokolu|dokladu)?\s*:?\s*([a-z0-9\/-]{5,})/);if(m)numv=m[1].toUpperCase()}
  let note='';const ins=INSURERS.find(([,r])=>r.test(all));if(ins&&/ruceni|pojist/.test(plain(cat)))note=ins[0];
  if(cat==='Technický průkaz'){const v=up.match(/\b[A-HJ-NPR-Z0-9]{17}\b/);if(v&&/\d/.test(v[0]))note='VIN '+v[0]}
  return{cat,amount,date,from,to,num:numv,note};
}
async function scanDoc(blob){
  const frm=$('frm');if(!frm||frm.dataset.type!=='doc')return;
  const cur=Object.fromEntries(new FormData(frm));let r=null;
  toast('Čtu dokument…',60000);
  try{
    if(L.geminiKey){r=await askGemini(`Na fotce je dokument k osobnímu autu (česky). Vrať POUZE JSON {"cat":"…","amount":číslo,"date":"YYYY-MM-DD","from":"YYYY-MM-DD","to":"YYYY-MM-DD","num":"…","note":"…"}.
cat přesně jedno z: ${TYPES.doc.cats.join(', ')}. amount = zaplacená / roční částka v Kč (0 když není). date = datum platby nebo vystavení. from/to = platnost (u STK "to" = platnost do příští prohlídky). num = SPZ u technického průkazu a dálniční známky, číslo smlouvy u pojištění, číslo protokolu u STK. note = pojišťovna nebo krátký název. Prázdné hodnoty "".`,blob);r.amount=num(r.amount)}
  }catch(_){r=null}
  if(!r){try{r=parseDoc(await ocr(await prep(blob,'bin')),cur.cat)}catch(err){toast(err?.code==='ocr_load'?'Čtení se nepodařilo načíst – vyplň ručně':'Dokument se nepodařilo přečíst');return}}
  if(!$('frm')||$('frm')!==frm)return; // formulář mezitím zavřen
  const patch={};
  if(!cur.cat&&r.cat&&TYPES.doc.cats.includes(r.cat))patch.cat=r.cat;
  for(const f of ['amount','from','to','num','note'])if(r[f]&&!num(cur[f])&&!String(cur[f]||'').trim())patch[f]=r[f];
  if(r.date&&(!cur.date||cur.date===today()))patch.date=r.date;
  const got=Object.keys(patch).filter(x=>x!=='date');
  frm.refill(patch);
  toast(got.length?'Z dokumentu: '+[patch.cat,patch.amount?kc(patch.amount):'',patch.to?'do '+dmy(patch.to):''].filter(Boolean).join(' · ')+' – zkontroluj':'Údaje se nepodařilo přečíst – vyplň ručně',4000);
}
async function askGemini(prompt,blob){
  const data=await b64(blob);
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(L.geminiModel||'gemini-2.5-flash')+':generateContent?key='+encodeURIComponent(L.geminiKey),{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:'image/jpeg',data}}]}],generationConfig:{responseMimeType:'application/json',temperature:0}})});
  if(!r.ok)throw Object.assign(new Error('Gemini '+r.status),{code:r.status===429?'rate_limited':r.status===400||r.status===403?'bad_key':'x'});
  const j=await r.json();const t=j.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
  const m=t.match(/\{[\s\S]*\}/);if(!m)throw Object.assign(new Error('no json'),{code:'invalid_json'});return JSON.parse(m[0]);
}
/* čtení účtenky v zařízení: Tesseract.js (stáhne se jednou, pak je v mezipaměti prohlížeče) */
let ocrWorker=null;
function ocr(blob){
  if(!ocrWorker)ocrWorker=(async()=>{
    if(!window.Tesseract)await new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';sc.onload=ok;sc.onerror=()=>no(Object.assign(new Error('ocr load'),{code:'ocr_load'}));document.head.appendChild(sc)});
    const w=await Tesseract.createWorker('ces');
    await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'}); // účtenka = jeden sloupec řádků
    return w;
  })().catch(err=>{ocrWorker=null;throw err});
  return ocrWorker.then(w=>w.recognize(blob)).then(r=>r.data.text||'');
}
/* úprava fotky před čtením: větší rozlišení, šedá, odstranění stínů (adaptivní práh) nebo jen kontrast */
async function prep(src,mode){
  const u=URL.createObjectURL(src);
  const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}).finally(()=>URL.revokeObjectURL(u));
  // 1) najít účtenku (světlý papír na tmavším pozadí) na zmenšeném náhledu a oříznout
  let sx=0,sy=0,sw=im.naturalWidth,sh=im.naturalHeight;
  {const q=Math.min(1,500/Math.max(sw,sh)),tw=Math.round(sw*q),th=Math.round(sh*q),t=document.createElement('canvas');t.width=tw;t.height=th;
    const tx=t.getContext('2d',{willReadFrequently:true});tx.drawImage(im,0,0,tw,th);const td=tx.getImageData(0,0,tw,th).data;
    const gg=new Uint8Array(tw*th),hist=new Uint32Array(256);for(let i=0;i<tw*th;i++){gg[i]=(td[i*4]*77+td[i*4+1]*150+td[i*4+2]*29)>>8;hist[gg[i]]++}
    let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,T=128;const tot=tw*th;
    for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=i*hist[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;T=i}}
    const rows=new Float32Array(th);for(let y=0;y<th;y++){let n=0;for(let xx=0;xx<tw;xx++)n+=gg[y*tw+xx]>T;rows[y]=n/tw}
    const rmax=Math.max(...rows);let y0=rows.findIndex(v=>v>rmax*.5),y1=th-1-[...rows].reverse().findIndex(v=>v>rmax*.5);
    const cols=new Float32Array(tw);for(let xx=0;xx<tw;xx++){let n=0;for(let y=y0;y<=y1;y++)n+=gg[y*tw+xx]>T;cols[xx]=n/(y1-y0+1)}
    const cmax=Math.max(...cols);let x0=cols.findIndex(v=>v>cmax*.5),x1=tw-1-[...cols].reverse().findIndex(v=>v>cmax*.5);
    const area=(x1-x0+1)*(y1-y0+1)/(tw*th);
    if(x0>=0&&y0>=0&&area>.04&&area<.85){const pad=.03*Math.max(tw,th);sx=Math.max(0,(x0-pad)/q);sy=Math.max(0,(y0-pad)/q);sw=Math.min(im.naturalWidth-sx,(x1-x0+2*pad)/q);sh=Math.min(im.naturalHeight-sy,(y1-y0+2*pad)/q)}}
  // 2) rozlišení: užší strana ~2000 px, max ~7 Mpx
  const w=sw,h=sh,k=Math.min(2.5,2000/Math.min(w,h),Math.sqrt(7e6/(w*h)));
  const W=Math.round(w*k),H=Math.round(h*k),c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,sx,sy,sw,sh,0,0,W,H);
  const d=x.getImageData(0,0,W,H),p=d.data,n=W*H,g=new Uint8ClampedArray(n);
  for(let i=0,j=0;i<n;i++,j+=4)g[i]=(p[j]*77+p[j+1]*150+p[j+2]*29)>>8;
  if(mode==='bin'){ // Bradley: pixel tmavší než okolí o 15 % = písmo
    const I=new Uint32Array((W+1)*(H+1));
    for(let y=0;y<H;y++){let row=0;for(let xx=0;xx<W;xx++){row+=g[y*W+xx];I[(y+1)*(W+1)+xx+1]=I[y*(W+1)+xx+1]+row}}
    const r=Math.max(8,Math.round(Math.min(W,H)/24));
    for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);
      for(let xx=0;xx<W;xx++){const x0=Math.max(0,xx-r),x1=Math.min(W,xx+r+1),cnt=(y1-y0)*(x1-x0);
        const sum=I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0];
        const v=g[y*W+xx]*cnt<sum*.85?0:255,j=(y*W+xx)*4;p[j]=p[j+1]=p[j+2]=v}}
  }else{ // roztažení kontrastu 2–98 %
    const hist=new Uint32Array(256);for(let i=0;i<n;i++)hist[g[i]]++;
    let lo=0,hi=255,a=0;while(a+hist[lo]<n*.02)a+=hist[lo++];a=0;while(a+hist[hi]<n*.02)a+=hist[hi--];const sc=255/Math.max(1,hi-lo);
    for(let i=0,j=0;i<n;i++,j+=4)p[j]=p[j+1]=p[j+2]=(g[i]-lo)*sc;
  }
  x.putImageData(d,0,0);
  return new Promise(ok=>c.toBlob(ok,'image/png'));
}
async function ocrReceipt(src,quiet){
  let r1;try{r1=parseReceipt(await ocr(await prep(src,'bin')))}catch(e){if(e?.code==='ocr_load')throw e;r1=null}
  if(r1&&r1.amount&&r1.date&&(r1.type!=='fuel'||r1.liters))return r1;
  if(!quiet)toast('Čtu účtenku ještě jednou…',60000);
  const r2=parseReceipt(await ocr(await prep(src,'gray').catch(()=>src)));
  if(!r1)return r2;
  for(const k of ['amount','date','liters','place','note'])if(!r1[k]&&r2[k])r1[k]=r2[k];
  if(r2.place&&r2.place.length>(r1.place||'').length&&r2.place.startsWith(r1.place||''))r1.place=r2.place;
  if(r2.type==='fuel'&&r1.type!=='fuel'){r1.type='fuel';r1.note='';delete r1.cat}
  else if(r1.type==='run'&&r1.cat==='Jiné'&&!(r2.type==='run'&&r2.cat==='Jiné')){r1.type=r2.type;r1.cat=r2.cat;if(r2.note)r1.note=r2.note}
  return r1;
}
const plain=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const RULES=[
  ['run','Pneumatiky',/pneu|pneumatik|zimni gum|letni gum|prezu[ct]|vyvazen|\bdisky?\b|\bkola\b/],
  ['run','Dálniční známka',/dalnicni|edalnice|e-dalnice|znamk|vignet/],
  ['run','STK / emise',/\bstk\b|emis|technick[ae] kontrol|stanice technick/],
  ['run','Parkování a mýto',/parkov|parking|parkhaus|\bmyto\b|toll|garaz/],
  ['run','Pojištění',/pojist|kooperativa|allianz|generali|\bcpp\b|uniqa|direct pojis|csob poj/],
  ['run','Mytí a údržba',/myti|mycka|car ?wash|\bwash|vysav|kosmetik|ostrikov|nemrznouc|lest(e|i)nk|\bvosk|cistic|cisteni|\blak\b|lakov/],
  ['run','Topení / Webasto',/webasto|eberspacher|topeni|nezavisl/],
  ['run','Nosiče a boxy',/nosic|stresn|stresni box|\bbox\b|thule|pricnik|tazne/],
  ['run','Spaní v autě',/matrac|spaci|zaclon|polstar|\bdeka\b/],
  ['run','Výbava a doplňky',/koberc|potah|organizer|hasic|lekarn|vest[ay]|trojuheln|rohoz|lopat|skrab|tazne lano|startovac/],
  ['run','Elektronika',/nabijec|\busb\b|kabel|drzak (telef|mobil)|kamera|navigac|autoradi|led (svet|zarov|pas)|zarovk|invertor|menic/],
  ['rep','Olej a kapaliny',/\bolej|chladic(i|ich) kapal|brzdov(a|e) kapal|adblue|\bkapalin/],
  ['rep','Náhradní díly',/filtr|destick|kotou|baterie|akumul|sterac|svick|zarovk|autodil|auto ?kelly|stahlgruber|inter ?cars|nahradni dil|tlumic|rameno|ulozeni|rozvod|reman/],
  ['rep','Oprava',/oprav|vymen|porouch|odtah|klempir|lakyrn|karos/],
  ['rep','Servis',/servis|prohlid|diagnost|prace|mechanik|geometri/],
];
const FUEL_W=/nafta|diesel|d[il1]esel|eselbez|bez ?bio|natural ?9|benzin\b|\bba ?9[58]\b|\bn ?95\b|\blpg\b|\bcng\b|verva|efecta|maxx ?mot|v-?power|evo ?diesel|motorova naf/;
const BRANDS=[['Shell',/shell/],['OMV',/\bomv\b|mystation/],['ČEPRO',/[cč]epro/],['MOL',/\bmol\b/],['Benzina Orlen',/benzina|orlen/],['EuroOil',/euro ?oil/],['Robin Oil',/robin ?oil/],['Tank ONO',/tank ?ono|\bono\b/],['Globus',/globus/],['Makro',/makro/],['Tesco',/tesco/],['Kaufland',/kaufland/],['Lukoil',/lukoil/],['Prim',/\bprim\b/],['Total',/totalenergies|\btotal\b/],['Agip',/agip|\beni\b/],['Avia',/\bavia\b/]];
function parseReceipt(raw){
  const edge=/^(?:[^\p{L}\d]+|(?![lL])\p{L}[^\p{L}\d\s]*)\s+|\s+(?:[^\p{L}\d]+|(?![lL])\p{L}[^\p{L}\d\s]*)$/u; // šum z okrajů fotky
  const cleanL=x=>{x=x.trim();for(let k=0;k<4;k++){const y=x.replace(edge,'').trim();if(y===x)break;x=y}return x};
  const lines=String(raw).split(/\r?\n/).map(cleanL).filter(Boolean),pl=lines.map(plain),all=pl.join('\n');
  const money=t=>[...String(t).replace(/\d{1,2}\s?[.,\/-]\s?\d{1,2}\s?[.,\/-]\s?\d{2,4}|\d{1,2}:\d{2}(:\d{2})?/g,' ').matchAll(/(\d{1,3}(?:[ .]\d{3})+|\d+)\s?[,.]\s?(\d{2}|-{1,2})(?![\d%])/g)].map(m=>+(m[1].replace(/[ .]/g,'')+'.'+(/\d/.test(m[2])?m[2]:'00'))).filter(x=>x>0&&x<500000);
  // částka: řádky „celkem / k úhradě / zaplaceno…“, jinak největší částka
  // částka: celková suma se na účtence obvykle opakuje (položka, celkem, platba) a stojí u „celkem / k úhradě / kartou…“
  const KW=/c[e3][l1i|]k[e3][mn]|celk\.|k uhrad|uhrad|zaplac|suma|total|soucet|platb|kart[au]|kartou|hotov|placeno|k placeni|visa|mastercard|maestro|\bcard\b/;
  const NOT=/dph|zaklad|sazba|%|\bic|\bdic|vraceno|vratit|zbyva/;
  const lmo=pl.map(t=>NOT.test(t)?[]:money(t));
  const cnt={};lmo.flat().forEach(v=>cnt[v]=(cnt[v]||0)+1);
  const rep=Object.keys(cnt).filter(v=>cnt[v]>1).map(Number);
  const kw=[];pl.forEach((t,i)=>{if(KW.test(t)&&!/bez dph|zaklad/.test(t))for(const j of [i,i+1,i-1,i+2])if(lmo[j]?.length){kw.push(...lmo[j]);break}});
  let amount=Math.max(0,...rep,...kw);if(amount<10)amount=0;
  if(!amount){const v=lmo.flat();if(v.length)amount=Math.max(...v)}
  // datum – přednost mají řádky „datum / dne / vystaveno…“
  let date='';const now=Date.now(),cand=[];
  const okDate=(y,mo,d)=>{y=+y;mo=+mo;d=+d;if(y<100)y+=2000;if(d<1||d>31||mo<1||mo>12)return'';const iso=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const ts=Date.parse(iso);return ts&&ts<=now+864e5&&ts>now-3*365*864e5?iso:''};
  pl.forEach((t,i)=>{const pri=/datum|dne|vystav|uskut|prodej|cas|zdan/.test(t)?1:0;
    const u=t.replace(/(?<=\d)[o](?=\d)/g,'0');
    for(const m of u.matchAll(/(?<!\d)(\d{1,2})\s{0,2}[.,\/-]\s{0,2}(\d{1,2})\s{0,2}[.,\/-]\s{0,2}(\d{4}|\d{2}(?!\d))/g)){
      let [,d,mo,y]=m,iso=okDate(y,mo,d),p=pri;
      if(!iso){const cy=String(new Date().getFullYear());const ds=+d>31&&d.length===2?['0'+d[1]]:[d],ys=y.length===4?[y,'20'+y.slice(2),cy]:[y];
        for(const dd of ds){for(const yy of ys){iso=okDate(yy,mo,dd);if(iso)break}if(iso)break}p-=.5}
      if(iso)cand.push({iso,pri:p,i})}
    for(const m of u.matchAll(/(?<!\d)(\d{1,2})\s{1,2}(\d{1,2})\s?\.\s?(20\d{2})(?!\d)/g)){const iso=okDate(m[3],m[2],m[1]);if(iso)cand.push({iso,pri:pri-.2,i})}
    for(const m of u.matchAll(/(?<!\d)(20\d{2})[-. ](\d{1,2})[-. ](\d{1,2})(?!\d)/g)){const iso=okDate(m[1],m[2],m[3]);if(iso)cand.push({iso,pri:pri-.3,i})}});
  if(cand.length)date=cand.sort((a,b)=>b.pri-a.pri||a.i-b.i)[0].iso;
  // litry
  let liters=0;const lm=all.match(/(\d{1,3}[,.]\d{1,3})\s?(?:l|ltr|litr\w*)\b/);if(lm)liters=num(lm[1]);
  if(!liters&&amount){for(const m of all.matchAll(/(\d{3,5})\s?(?:[l1i|]\b|ltr)?\s?[x×*]\s?(\d{2}[,.]\d{1,2})/g)){const pr=num(m[2]);for(const d of [2,3]){const L=+(m[1].slice(0,-d)+'.'+m[1].slice(-d));if(L>0&&Math.abs(L*pr-amount)/amount<.03){liters=L;break}}if(liters)break}}
  if(!liters){const xm=all.match(/(\d{1,3}[,.]\d{2,3})\s?(?:[l1i|]\b|ltr)?\s?[x×*]\s?(\d{2}[,.]\d{1,2})/);if(xm&&num(xm[2])>=20&&num(xm[2])<=70)liters=num(xm[1])}
  if(liters>150)liters=0;
  // řádek „litry  cena/l  celkem“ (a × b ≈ c) – typické pro čerpací stanice
  let fuelLine=false;
  for(const t of pl){const ns=[...t.matchAll(/(?<![\d.,])(\d{1,4}[.,]\d{2,3})(?![\d])/g)].map(m=>num(m[1]));
    for(let k=0;k+2<ns.length;k++){const [a,b,c]=ns.slice(k,k+3);if(a>0&&a<150&&b>=20&&b<=70&&Math.abs(a*b-c)/c<.01){fuelLine=true;if(!liters)liters=a;if(!amount||Math.abs(amount-c)/c>.01)amount=c;break}}
    if(fuelLine)break}
  if(!liters&&amount){const dm=all.match(/(?:diesel|nafta|natural|benzin|motion)\D{0,6}?(?:\bl|\b1|ltr)\s?:\s*(\d{1,3}[,.]\d{2,3})/);if(dm){const L=num(dm[1]),pr=amount/L;if(pr>=20&&pr<=70)liters=L}}
  if(!liters&&amount){const um=all.match(/(\d{2}[,.]\d{1,2})\s?(?:kc|czk)?\s?\/\s?(?:l|ltr|litr)\b/);const pr=um?num(um[1]):0;if(pr>=20&&pr<=70&&amount/pr<150)liters=Math.round(amount/pr*100)/100}
  // kontrola částky: litry × cena/l
  if(!fuelLine&&liters){const pm=all.match(/[x×*]\s?(\d{2}[,.]\d{1,2})/);const pr=pm?num(pm[1]):0;
    if(pr>=20&&pr<=70){const exp=liters*pr;if(!amount||Math.abs(amount-exp)/exp>.01){const all$=pl.flatMap(t=>money(t));const v=all$.find(x=>Math.abs(x-exp)/exp<.01);if(v)amount=v}}}
  const brand=BRANDS.find(([,r])=>r.test(all));
  const cleanS=s=>s.replace(/[^\p{L}\d .,&\-]/gu,'').replace(/\s{2,}/g,' ').trim();
  const sane=s=>{const w=s.split(' ');return/\p{L}{4}/u.test(s)&&w.filter(x=>x.length<3).length<=w.length/3};
  const legal=lines.find(x=>/\b(s\.?\s?r\.?\s?o|a\.\s?s|spol|k\.\s?s|v\.\s?o\.\s?s)\b\.?/i.test(x));
  const legalN=legal?cleanS(legal.replace(/[,\s]*\b(s\.?\s?r\.?\s?o|a\.\s?s|spol|k\.\s?s|v\.\s?o\.\s?s)\b.*$/i,'')):'';
  const first=cleanS(lines.find(x=>/[a-zá-ž]{3}/i.test(x)&&!/\b(i[cč]o?|di[cč]|doklad|[uú][cč]tenk|faktur|tel|www|datum|pokladn)\b/i.test(x))||'');
  const shop=(brand?brand[0]:legalN&&sane(legalN)?legalN:sane(first)?first:'').slice(0,40);
  // město: řádek čerpací stanice „ČS 403 - Brno, Lesná“, jinak PSČ (bývá ale sídlo firmy)
  const UP='A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ';
  const sm=lines.join('\n').match(new RegExp(`(?:^|[\\s(])(?:[cčC(]s|omv|wv)\\.?\\s*(?:omv\\s*)?\\d{2,4}\\s*[-–,]?\\s*([${UP}]\\p{L}+(?:[ ,-]+\\p{L}+){0,3})`,'imu'))||(brand?lines.join('\n').match(new RegExp(`(?:^|\\s)\\d{2,4}\\s+([${UP}]\\p{L}{3,})\\s*,`,'mu')):null);
  let city=sm?sm[1].split(/\s*[,-]\s*/).filter(x=>x.length>2).slice(0,2).join(', '):'';
  if(!city){const cm=lines.filter(x=>!/s[ií]dlo|praha\s*\d/i.test(x)).join('\n').match(/(?<!\d)\d{3}\s?\d{2}\s+([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][\p{L}]+(?:[ -][\p{L}]+){0,2})/u);city=cm?cm[1].replace(/\s+(?:\d.*)?$/,'').trim():''}
  const place=[shop,city&&!plain(shop).includes(plain(city))?city:''].filter(Boolean).join(', ').slice(0,60);
  const isFuel=FUEL_W.test(all)||fuelLine||(brand&&liters>0&&/\b(cs|cerpaci)\b|shell|omv|\bmol\b|benzina|orlen|euro ?oil|robin|ono|lukoil|prim|total|agip|avia/.test(brand[0].toLowerCase()+' '+all));
  if(isFuel&&(liters||fuelLine||FUEL_W.test(all)))return{type:'fuel',amount,date,liters,place,note:''};
  let bi=-1,bv=-1,brule=null;
  pl.forEach((t,i)=>{const rule=RULES.find(([,,re])=>re.test(t));if(!rule)return;const v=Math.max(0,...money(t));if(v>bv){bv=v;bi=i;brule=rule}});
  if(brule){const [type,cat]=brule,i=bi;return{type,cat,amount,date,place,note:lines[i].replace(/[^\p{L}\d .,\-/]/gu,'').replace(/\s*\d{1,3}(?:[ .]\d{3})*[,.]\d{2}.*$/,'').trim().slice(0,40)}}
  for(const [type,cat,re] of RULES){let i=pl.findIndex(t=>re.test(t)&&money(t).length);if(i<0)i=pl.findIndex(t=>re.test(t));if(i>=0)return{type,cat,amount,date,place,note:lines[i].replace(/[^\p{L}\d .,\-/]/gu,'').replace(/\s*\d{1,3}(?:[ .]\d{3})*[,.]\d{2}.*$/,'').trim().slice(0,40)}}
  return{type:'run',cat:'Jiné',amount,date,place,note:''};
}
/* tankování s nahranou účtenkou, ale bez litrů: účtenku přečíst na pozadí a litry doplnit */
const LIT_V=1,needLit=e=>e.type==='fuel'&&!(num(e.liters)>0)&&!!e.rc;
let filling=false;
async function fillLiters(manual){
  if(filling){if(manual)toast('Už čtu účtenky…');return}
  if(manual&&S.entries.some(e=>needLit(e)&&e.rc.drive)&&!hasToken()){await sync(true);if(!hasToken())return;if(filling)return}
  filling=true;let ok=0,bad=0;
  try{
    const ids=S.entries.filter(e=>needLit(e)&&(manual||(L.litTry||{})[e.id]!==LIT_V)).map(e=>e.id);
    for(const [n,id] of ids.entries()){
      const e0=S.entries.find(x=>x.id===id);if(!e0||!needLit(e0))continue;
      if(manual)toast(`Čtu účtenky… ${n+1} z ${ids.length}`,60000);
      let r;
      try{let blob=await idb.get(id).catch(()=>null);
        if(!blob){if(!e0.rc.drive||!hasToken()){bad++;continue}blob=await(await gapi(`/drive/v3/files/${e0.rc.drive}?alt=media`)).blob()}
        if(L.geminiKey)r=await askGemini('Na fotce je účtenka za pohonné hmoty. Odpověz POUZE JSON: {"amount":zaplacená částka v Kč,"liters":natankované litry,"place":"čerpací stanice, město"}. Co nejde přečíst, dej null.',blob).catch(()=>null);
        if(!(num(r?.liters)>0))r=await ocrReceipt(blob,true);
      }catch(err){bad++;if(err?.code==='ocr_load'||!navigator.onLine)break;continue}
      while($('sheet').classList.contains('on'))await new Promise(k=>setTimeout(k,1000)); // nepřepisovat záznam pod otevřeným formulářem
      const e=S.entries.find(x=>x.id===id);if(!e||!needLit(e))continue;
      L.litTry={...(L.litTry||{}),[id]:LIT_V};localSave();
      // cena za litr musí vycházet rozumně vůči částce v záznamu, jinak je čtení špatně
      const l=num(r?.liters),p=l?num(e.amount)/l:0;
      if(p>=20&&p<=70){e.liters=l;if(!e.place&&r.place)e.place=String(r.place).slice(0,80);await persist(e);ok++}else bad++;
    }
  }finally{filling=false}
  if(ok)toast(`Litry doplněny z účtenek: ${ok}${bad?' · nepřečteno: '+bad:''}`,4500);
  else if(manual)toast('Litry se z účtenek nepodařilo přečíst – doplň je ručně.',4500);
}
async function scan(blob,inForm,file){
  if(!canScan||scanning)return;scanning=true;
  let r=null,err=null;
  if(L.geminiKey){toast('Čtu účtenku…',30000);
    const prompt=`Na fotce je účtenka (nejspíš česká) za něco k osobnímu autu (${CAR.model}, ${CAR.fuel.word}).
Rozhodni sekci:
- "fuel" = tankování ${CAR.fuel.gen} / PHM,
- "run" = provoz auta, výbava a doplňky, kategorie přesně jedna z: ${TYPES.run.cats.join(', ')},
- "rep" = servis a opravy auta (práce, náhradní díly, olej), kategorie přesně jedna z: ${TYPES.rep.cats.join(', ')}.
Odpověz POUZE jedním JSON objektem:
{"type":"fuel|run|rep","cat":"kategorie nebo null u fuel","amount":celková zaplacená částka v Kč jako číslo,"date":"YYYY-MM-DD","place":"obchod/čerpací stanice a město","liters":litry jako číslo nebo null,"note":"krátký popis co se koupilo, česky, max 6 slov"}
Když údaj nejde přečíst, dej null. Datum na českých účtenkách bývá DD.MM.RRRR.`;
    try{r=await askGemini(prompt,blob)}catch(e){err=e}}
  if(!r){toast(window.Tesseract?'Čtu účtenku…':'Čtu účtenku… (poprvé stahuji čtečku, chvíli to trvá)',60000);
    try{r=await ocrReceipt(file||blob);err=null}catch(e){err=err||e}}
  try{
    if(!r)throw err||new Error('x');
    const type=SCAN_TYPES.includes(r?.type)?r.type:'run';
    const cats=TYPES[type].cats;
    if(!$('sheet').classList.contains('on')&&inForm)return; // formulář mezitím zavřen
    const keep=inForm?Object.fromEntries(new FormData($('frm'))):{};
    const e={type,scanned:true,date:/^\d{4}-\d{2}-\d{2}$/.test(r?.date||'')?r.date:(keep.date||today()),
      amount:num(r?.amount)||num(keep.amount)||'',liters:num(r?.liters)||'',place:String(r?.place||keep.place||'').slice(0,80),note:String(r?.note||keep.note||'').slice(0,80),odo:keep.odo||'',
      cat:cats?(cats.includes(r?.cat)?r.cat:cats[cats.length-1]):undefined};
    close();openForm(type,e);formImg=blob;$('rc')?.redraw();
    toast(`Účtenka → ${TYPES[type].n}${e.cat?' · '+e.cat:''}${e.amount?' · '+kc(e.amount):''}. Zkontroluj a ulož.`,4500);
  }catch(err){
    if(!inForm){close();openForm(SCAN_TYPES.includes(S.tab)?S.tab:'fuel');formImg=blob;$('rc')?.redraw()}
    const m={bad_key:'Gemini klíč nefunguje – zkontroluj ho v Připojení.',rate_limited:'Moc požadavků – zkus to za chvíli.',invalid_json:'Účtenku se nepodařilo přečíst – zkus ostřejší fotku.',ocr_load:'Čtečku účtenek se nepodařilo stáhnout – jsi online?'};
    toast(m[err?.code]||(navigator.onLine?'Účtenku se nepodařilo přečíst – vyplň údaje ručně.':'Bez internetu účtenku nepřečtu.'),4000);
  }finally{scanning=false}
}

/* ---------- backup ---------- */
async function offer(filename,data){
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:filename.endsWith('.csv')?'text/csv':'application/json'}));a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);return}catch(_){}
  $('dumpBox').innerHTML='<p class="note">Stažení není v tomto zobrazení dostupné – zkopíruj text a ulož ho jako soubor:</p><textarea class="dump" readonly></textarea><button class="btn ghost" id="cp">Kopírovat</button>';
  $('dumpBox').querySelector('textarea').value=data;
  $('cp').onclick=()=>navigator.clipboard.writeText(data).then(()=>toast('Zkopírováno'),()=>toast('Označ text a zkopíruj ručně'));
}
function csv(){
  const h=['Datum','Sekce','Kategorie / kdo','Místo','Popis','Částka Kč','Litry','Tachometr km','Km (cesta / jízda)','Spotřeba l/100','Cena '+CAR.fuel.gen,'Sazba Kč/km',CAR.fuel.n+' Kč','Amortizace Kč','Proplaceno','Podmínky jízdy'];
  const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"',dn=x=>x===''||x==null?'':String(Math.round(x*100)/100).replace('.',',');
  const rows=S.entries.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(e=>{const c=e.type==='trip'?tripCalc(e):null;
    return [e.date,TYPES[e.type].n,e.cat||e.who||'',e.place||'',e.note||'',dn(val(e)),dn(e.liters),dn(e.odo),dn(e.km),dn(c&&e.cons),dn(c&&e.price),dn(c&&e.rate),dn(c&&c.f),dn(c&&c.a),e.type==='trip'?(e.paid?'ano':'ne'):'',(e.tags||[]).join(', ')].map(q).join(';')});
  return '﻿'+[h.map(q).join(';'),...rows].join('\r\n');
}
async function importJSON(file){
  try{const j=JSON.parse(await file.text());const arr=Array.isArray(j)?j:j.entries;if(!Array.isArray(arr))throw 0;
    const now=Date.now(),list=arr.filter(e=>e&&TYPES[e.type]).map(e=>({...e,id:String(e.id||uidGen()),upd:e.upd||now}));const n=list.length;
    merge({entries:list,dead:j.dead||{},settings:j.settings?{...j.settings,upd:now}:{}});cacheSave();render();queueSync();
    toast('Obnoveno '+n+' záznamů');
  }catch(_){toast('Soubor nejde načíst – je to záloha z této aplikace?')}
}
function settingsForm(){
  const p=$('panel'),s=S.settings;
  p.innerHTML=`<h3>Sazby pro služební cesty</h3><p class="note">Výchozí hodnoty pro nové cesty. Sazba amortizace 5,90 Kč/km a vyhlášková cena ${CAR.fuel.gen} ${String(CAR.price).replace('.',',')} Kč/l platí pro rok 2026. Máš-li účtenku, zadej skutečnou cenu. Spotřebu vezmi z technického průkazu (kombinovaná).</p><form id="sf"><div class="g2"><label class="f"><span>Spotřeba l/100 km</span><input name="cons" inputmode="decimal" value="${esc(s.cons)}"></label><label class="f"><span>Cena ${CAR.fuel.gen} Kč/l</span><input name="price" inputmode="decimal" value="${esc(s.price)}"></label></div><label class="f"><span>Amortizace Kč/km</span><input name="rate" inputmode="decimal" value="${esc(s.rate)}"></label><div class="btns"><button class="btn">Uložit</button><button class="btn ghost" type="button" data-close>Zavřít</button></div></form>`;
  $('sheet').classList.add('on');p.querySelector('[data-close]').onclick=close;
  $('sf').onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));S.settings={...S.settings,cons:num(d.cons),price:num(d.price),rate:num(d.rate)};close();try{await saveSettings();toast('Uloženo')}catch(_){toast('Uložení selhalo')}};
}

/* ---------- SPZ a dálniční známka ---------- */
const dmy=iso=>{const [y,m,d]=iso.split('-');return `${+d}. ${+m}. ${y}`};
function vigAuto(){const dz=S.entries.filter(e=>e.type==='doc'&&e.cat==='Dálniční známka'&&e.to).map(e=>e.to).sort().pop()||'';
  const v=S.entries.filter(e=>e.type==='run'&&e.cat==='Dálniční známka'&&e.date&&!e.docId).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const a=v?addYear(v.date):'';return a>dz?a:dz}
const vigTo=()=>{const a=vigAuto(),m=S.settings.vig||'';return a>m?a:m};
function idsHTML(){
  const spz=S.settings.spz||lastDoc('Technický průkaz')?.num||'',vt=vigTo();
  let cls='',txt='–';
  if(vt){const days=Math.round((Date.parse(vt+'T12:00')-Date.parse(today()+'T12:00'))/864e5);
    cls=days<0?' bad':days<=30?' warn':'';txt=days<0?'Propadlá '+dmy(vt):dmy(vt)}
  $('ids').innerHTML=`<button class="spz" id="spzBtn" aria-label="SPZ ${esc(spz)}" title="Upravit SPZ"><i>CZ</i><b>${esc(spz||'SPZ')}</b></button><button class="vig${cls}" id="vigBtn" title="Dálniční známka – upravit" aria-label="Dálniční známka ${txt}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x=".5" y=".5" width="23" height="23" rx="3.5" fill="#00843d"/><rect x="1.7" y="1.7" width="20.6" height="20.6" rx="2.5" fill="none" stroke="#fff" stroke-width="1.1"/><path fill="#fff" d="M8.9 3.4h2.8l.4 17.2H6.2zM12.5 3.4h2.7l2.6 17.2h-5z"/><path fill="#fff" stroke="#00843d" stroke-width=".7" stroke-linejoin="round" d="M3.1 9.3h17.8v1.4h-1.5l-.8 1.6h-1.1l-.6-1.6H6.1l-.6 1.6H4.4l-.8-1.6H3.1z"/></svg><span>${txt}</span></button>`;
}
function spzForm(){
  const p=$('panel');
  p.innerHTML=`<h3>SPZ</h3><form id="idf"><label class="f"><span>Registrační značka (SPZ)</span><input name="spz" autocomplete="off" autocapitalize="characters" maxlength="10" value="${esc(S.settings.spz||lastDoc('Technický průkaz')?.num||'')}" placeholder="např. 7B2 1234"></label>
  <div class="btns"><button class="btn">Uložit</button><button class="btn ghost" type="button" data-close>Zavřít</button></div></form>`;
  $('sheet').classList.add('on');p.querySelector('[data-close]').onclick=close;setTimeout(()=>p.querySelector('input').focus(),30);
  $('idf').onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));
    S.settings={...S.settings,spz:d.spz.trim().toUpperCase().replace(/\s+/g,' ')};close();render();try{await saveSettings();toast('Uloženo')}catch(_){toast('Uložení selhalo')}};
}
function vigForm(){
  const p=$('panel'),a=vigAuto();
  p.innerHTML=`<h3>Dálniční známka</h3><form id="idf"><label class="f"><span>Platí do</span><input name="vig" type="date" value="${esc(vigTo())}"></label>
  <p class="note">${a?`Podle uložené známky / platby platí do ${dmy(a)}. `:''}Měsíc před koncem začne známka v horním panelu blikat červeně. Fotku známky a platbu ulož v záložce Doklady → Dálniční známka.</p>
  <div class="btns"><button class="btn">Uložit</button><button class="btn ghost" type="button" data-close>Zavřít</button></div></form>`;
  $('sheet').classList.add('on');p.querySelector('[data-close]').onclick=close;
  $('idf').onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));
    S.settings={...S.settings,vig:d.vig||''};close();render();try{await saveSettings();toast('Uloženo')}catch(_){toast('Uložení selhalo')}};
}

function connForm(){
  const p=$('panel');
  p.innerHTML=`<h3>Připojení</h3>
  <p class="note">Data se ukládají v zařízení a synchronizují do souboru <b>${FILE}</b> na tvém Google Disku. Klíče níže zůstávají jen v tomto zařízení – na každém telefonu/PC je zadej jednou. Návod je v README na GitHubu.</p>
  <form id="cf"><label class="f"><span>Google OAuth Client ID</span><input name="clientId" autocomplete="off" value="${esc(L.clientId)}" placeholder="…apps.googleusercontent.com"></label>
  <label class="f"><span>Gemini API klíč (čtení účtenek, volitelné)</span><input name="geminiKey" type="password" autocomplete="off" value="${esc(L.geminiKey)}"></label>
  <label class="f"><span>Gemini model</span><input name="geminiModel" value="${esc(L.geminiModel)}"></label>
  <div class="btns"><button class="btn">Uložit</button><button class="btn ghost" type="button" id="logout">Odhlásit Google</button><button class="btn ghost" type="button" data-close>Zavřít</button></div></form>`;
  $('sheet').classList.add('on');p.querySelector('[data-close]').onclick=close;
  $('logout').onclick=()=>{try{if(L.token&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(L.token,()=>{})}catch(_){}L.token='';L.tokenExp=0;L.fileId='';localSave();close();setStatus();toast('Odhlášeno')};
  $('cf').onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));
    if(d.clientId.trim()!==L.clientId){L.token='';L.tokenExp=0;L.fileId=''}
    L.clientId=d.clientId.trim();L.geminiKey=d.geminiKey.trim();L.geminiModel=d.geminiModel.trim()||'gemini-2.5-flash';localSave();initScan();close();setStatus();toast('Uloženo')};
}

/* ---------- events ---------- */
document.addEventListener('click',ev=>{
  const tb=ev.target.closest('[data-tab]');if(tb){S.tab=tb.dataset.tab;render();scrollTo(0,0);return}
  const it=ev.target.closest('.it');if(it){const e=S.entries.find(x=>x.id===it.dataset.id);if(e)openForm(e.type,e);return}
  const id=ev.target.id;
  if(ev.target.closest('#fab'))newEntry();
  else if(ev.target.closest('#cam'))camMenu();
  else if(id==='expJson')offer(CAR.slug+'-zaloha-'+today()+'.json',JSON.stringify({app:'kniha-auta',exported:today(),settings:S.settings,entries:S.entries,dead:S.dead},null,1));
  else if(id==='expCsv')offer(CAR.slug+'-'+today()+'.csv',csv());
  else if(id==='impBtn')$('importFile').click();
  else if(id==='setBtn')settingsForm();
  else if(id==='connBtn')connForm();
  else if(ev.target.closest('#spzBtn'))spzForm();
  else if(ev.target.closest('#vigBtn'))vigForm();
  else if(ev.target.closest('.bar')){const b=ev.target.closest('.bar'),on=b.classList.contains('sel');document.querySelectorAll('.bar.sel').forEach(x=>x.classList.remove('sel'));if(!on)b.classList.add('sel');$('chCap').textContent=on?kc(totals(yearEntries()).cost):b.dataset.v}
  else if(id==='syncBtn')sync(true);
  else if(id==='rideBtn')openForm('odo',null,true);
  else if(id==='expCons')offer(CAR.slug+'-spotreba-'+today()+'.csv',consCSV());
  else if(id==='docBtn')openForm('doc',null,true);
  else if(id==='nahFr')openForm('friend',null,'nah');
  else if(id==='nahTr')openForm('trip',null,'nah');
  else if(ev.target.closest('[data-dk]')){const c=ev.target.closest('[data-dk]').dataset.dk,d=lastDoc(c);d?openForm('doc',d):openForm('doc',{type:'doc',cat:c,date:today()},true)}
  else if(ev.target.closest('#odoBtn'))openForm('odo',null,true);
  else if(id==='odoEdit'){const lo=lastOdo();if(lo)openForm(lo.type,lo)}
  else if(ev.target===$('sheet'))close();
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){close();return}
  if((ev.key==='n'||ev.key==='N')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!$('sheet').classList.contains('on')&&!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'')){ev.preventDefault();newEntry()}});
$('year').onchange=ev=>{const v=ev.target.value;if(/^m\d+$/.test(v))S.per=v;else{S.per='';S.year=+v}render()};
$('importFile').onchange=ev=>{const f=ev.target.files[0];if(f)importJSON(f);ev.target.value=''};
for(const id of ['camFile','galFile','docFile'])$(id).onchange=ev=>{const f=ev.target.files[0];ev.target.value='';if(f)photo(f)};
render();setStatus();initScan();if(hasToken())sync(false);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

})();
