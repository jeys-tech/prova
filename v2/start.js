// Entrada, dibuix i clics
// Vestidor: la primera pantalla. Amb l'enllaç personal obert, el jugador toca la seva samarreta i entra. Sense, li cal el PIN que s'hagi posat
const V={list:null,me:null,who:null,e:''};
async function login(){
  data=null;V.who=null;V.e=err;err='';document.documentElement.lang=lang=myLang();
  if(!V.list)app.innerHTML=`<main class="wrap"><p>${t('loading')}</p></main>`;
  let r;try{r=await rpc('pf2_door',{p_action:'list',p:{}})}catch{}
  if(!r?.players){if(code&&phone.load())return openApp();app.innerHTML=`<main class="wrap"><p class="err" role="alert">${t('netopen')}</p><button class="main" data-a="reload">${t('retry')}</button></main>`;return}
  V.list=r.players;V.me=r.me??null;
  if(r.direct)return openApp();
  if(code&&V.me==null){V.e=t('badcode');code='';store.set('pf2-code',null);phone.clear()}else if(code)store.set('pf2-code',code);
  if(location.hash)history.replaceState(null,'',location.pathname);
  hall()}
function hall(){const w=V.list.find(p=>p.id==V.who),e=V.e?`<p class="err" role="alert">${esc(V.e)}</p>`:'';document.documentElement.lang=lang;
  app.innerHTML=`<header class="top">${COURT}<div class="wrap vest"><div class="bar" style="align-items:start">${brand('')}<div class="vl">${kitSw()}${langs()}</div></div><h1>${w?esc(w.alias):t('vT')}</h1>${w?'':`<p style="font-weight:600;margin-top:6px">${t('vP')}</p>`}</div></header><main class="wrap">${w?`<button class="link" data-a="hback">← ${t('vT')}</button><form id="hpin">${jersey(w)}<label class="f">${t('vPin')}<input class="t code" id="hpinv" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label>${e}<button class="main" ${busy?'disabled':''}>${t('vIn')}</button></form><p class="card">${t('vNo')}</p>`:`${e}<div class="sq">${[...V.list].sort(byNum).map(p=>`<button data-a="hwho" data-v="${p.id}" ${p.id==V.me?'class="meu"':''}>${jersey(p)}<b>${esc(p.alias)}</b>${p.id==V.me?`<small>${t('vMe')}</small>`:''}</button>`).join('')}</div><button class="simb sec" data-a="door">${polo()}<span><b>Staff</b></span>→</button>`}</main>`;
  if(w)document.getElementById('hpinv').focus();else scrollTo(0,0)}
async function hallIn(){if(busy)return;const pin=document.getElementById('hpinv').value.trim();if(!/^\d{6}$/.test(pin)){V.e=t('vBad');return hall()}busy=true;let r;try{r=await rpc('pf2_door',{p_action:'pin',p:{id:V.who,pin}})}catch{}busy=false;
  if(r?.code){phone.clear();code=r.code;tab='today';V.e='';return openApp()}
  V.e=r?.error=='locked'?t('vLock').replace('{n}',+r.min):r?.error=='pin'?t('vBad'):t('net');hall()}
// Bloc preventiu: el mateix nom per a tothom, amb el nom que ve del servidor. «pvx»: numerats, amb el dibuix en moviment, els segons i les voltes, sense text. «short»: una o dues paraules
const PV=/^(Exercicis preventius|Exercicis de fisioteràpia|Isomètrics)$/,all3=f=>Object.fromEntries(Object.keys(LANGS).map(l=>[l,f(D[l],l)]));
const home=()=>{if(data.role!='player')return;if(queue().length)data.aches=[...(data.aches||[]).filter(a=>!a.q),...queue().map(a=>({...a,q:1}))];if(data.now&&data.skew==null)data.skew=Date.now()-Date.parse(data.now);let pe=[];data.sessions.forEach(s=>{const f=s.kind=='work'&&!isC(s.content);atHome(s,data.intake,pe);easeS(s);if(!isC(s.content))deco(s.content);if(f)pe=mainEx(s.content)});data.prevC=data.prev?deco(hydrate({blocks:[cp(data.prev)]})):null;if(data.prevC&&openZ().length&&!easeB(data.prevC,openZ()))data.prevC=null;cardioDays()};
const deco=c=>{const lk=data.look||[];let n=0;(c.blocks||[]).forEach(b=>{if(b.mob)return;
  const pv=PV.test(b.title?.ca||'')||b.items.length&&b.items.every(x=>x.ex=='pauta-fisio'),nm=data.physio&&all3(d=>d.heB.replace('{h}',data.physio));if(pv){b.pv=1;if(nm)b.title=nm}
  b.items.forEach(x=>{if(x.ex=='pauta-fisio'&&nm)x.name=nm;if(lk.includes('short')){if(x.nick)x.name=x.nick;if(x.dose)x.dose=Object.fromEntries(Object.entries(x.dose).map(([l,v])=>[l,(v||'').replace(/ ?\b(repeticions|repeticiones|reps)\b/,'')]));x.cue=x.key||'';if(/no et faci mal/.test(x.effort?.ca||''))x.effort={ca:'Sense mal',es:'Sin dolor',en:'No pain'};else if(!x.secs&&x.effort&&!x.hm)x.effort=null}if(pv&&lk.includes('pvx')&&x.ex!='pauta-fisio'){n++;const k=n;x.name=all3(d=>d.pvN.replace('{n}',k));x.cue=x.how=x.alt='';if(!x.pvd){x.mv=x.pvd=1;if(x.dose&&b.rounds>1)x.dose=all3((d,l)=>`${x.dose[l]||x.dose.ca} · ${+b.rounds} ${d.rounds}`)}}})});return c};
async function openApp(keep){
  err='';if(!code)return login();
  if(!keep)app.innerHTML=`<main class="wrap"><p>${t('loading')}</p></main>`;
  if(location.protocol=='https:'||location.hostname=='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
  let d;const kept=()=>{const x=phone.load();if(!x)return false;x.sessions.forEach(s=>{hydrate(s.content);if(s.extra)hydrate(s.extra)});data=x;home();draw(true);return true};
  try{const lib=loadLib();try{d=await rpc('pf2_open',{})}finally{await lib}}catch{if(kept())return;app.innerHTML=`<main class="wrap"><p class="err" role="alert">${t('netopen')}</p><button class="main" data-a="reload">${t('retry')}</button></main>`;return}
  if(d.error){store.set('pf2-code',null);phone.clear();code='';data=null;err=t('badcode');return login()}
  if(d.role=='player')phone.save(d);else phone.clear();
  [...(d.players||[d]),...(d.sim?[d.sim]:[])].forEach(p=>(p.sessions||[]).forEach(s=>{hydrate(s.content);if(s.extra)hydrate(s.extra)}));
  data=d;home();store.set('pf2-code',code);if(d.role=='player')lang=plLang();else{lang='ca';if(d.role=='coach')coachInit();else staffInit()}
  if(d.role=='player')acheFlush();
  if(!keep&&d.role=='player'&&testDue())return openTest();
  draw(!keep);
}
// Torna a demanar les dades sense canviar de pantalla. Si falla, es queda amb les que té
async function resync(){try{const d=await rpc('pf2_open',{});if(d.error||d.role!=data.role)return;(d.players||[d]).forEach(p=>(p.sessions||[]).forEach(s=>{hydrate(s.content);if(s.extra)hydrate(s.extra)}));if(d.role=='player')phone.save(d);data=d;home()}catch{}}
// Enrere del mòbil: a cada pantalla de dins fa el mateix que el botó «Torna», i no surt de l'app
const yNow=()=>scrollY,BK=['gohok','goexit','tprev','tlater','back','fback','prevoff','edoff','whooff','dout','okdone','simoff'],bkBtn=()=>BK.map(k=>app.querySelector(`[data-a="${k}"]`)).find(Boolean);
let deep=false;function deepOn(){if(deep||!data||!bkBtn()&&tab=='today')return;try{history.pushState({d:1},'');deep=true}catch{}}
addEventListener('popstate',()=>{if(!deep)return;deep=false;const b=bkBtn();if(b)b.click();else if(data&&tab!='today'){(({coach:coachAct,player:playerAct})[data.role]||staffAct)('tab','today')}deepOn()});
function draw(topOf){if(!data)return;document.documentElement.lang=lang;const y=yNow();app.innerHTML={coach,player}[data.role]?.()??staffView();scrollTo(0,typeof topOf=='number'?topOf:topOf?0:y);deepOn()}
async function act(fn){busy=true;err='';msg='';draw();let r;try{r=await fn();if(r?.error)err=ERR[r.error]||t(['early','late','taken','num','text','many','soon'].includes(r.error)?r.error:'net')}catch{err=t('net')}busy=false;return !err}
const ERR={weak4:'El PIN ha de tenir de 4 a 6 números i no pot ser tan fàcil, com 1234 o 1111.',cwait:'El cardio encara està pendent. Tria si l\'OK és amb cardio o sense.',win:'Revisa les dates: l\'últim dia ha de ser abans que torni l\'equip, i com a molt 2 setmanes.',weak:'El PIN ha de tenir 6 números i no pot ser tan fàcil, com 123456 o 111111.',gone:'Aquesta proposta ja no està oberta. Actualitza les dades.',hold:'Aquest jugador està bloquejat. Desbloqueja\'l a la seva fitxa.',gone2:'Aquesta rutina ja no espera cap OK. Actualitza les dades.',empty:'No es pot publicar: falta alguna dosi o algun exercici.',logged:'El jugador ja ha registrat aquesta sessió. No es pot canviar.'};
app.addEventListener('submit',e=>{e.preventDefault();if(e.target.id=='pin')return doorIn();if(e.target.id=='gate')return gateIn();if(e.target.id=='kgq')return kgSave();if(e.target.id=='hpin')return hallIn();if(e.target.id=='mypin')return pinSave()});
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||busy||b.disabled)return;const {a,v}=b.dataset;
  if(data?.sim===true&&(a=='out'||a=='reload'))return simOff();
  if(data?.trial&&a=='out')return trialOff();
  if(['door','dwho','dlist','dout'].includes(a))return doorAct(a,v);
  if(a=='hwho'){if(v==V.me)return openApp();V.who=v;V.e='';return hall()}
  if(a=='hback'){V.who=null;V.e='';return hall()}
  if(a=='reload')return data||V.me!=null&&code?openApp():login();
  if(a=='theme')return themeFlip();
  if(a=='lang'){if(!LANGS[v])return;lang=v;store.set(data?'pf-lang-'+data.alias:'pf-lang',lang);err='';return data?draw():hall()}
  if(a=='out'){if(data)rpc('pf2_door',{p_action:'out',p:{}}).catch(()=>{});store.set('pf2-code',null);phone.clear();code='';data=null;err='';tab='today';history.replaceState(null,'',location.pathname);return login()}
  return ({coach:coachAct,player:playerAct}[data.role]||staffAct)(a,v,b);
});
app.addEventListener('change',e=>{if(data?.role=='coach')coachChange(e.target)});
const boot=()=>{code=(location.hash.slice(1)||store.get('pf2-code')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');tab='today';login()};
addEventListener('hashchange',boot);
// En tornar a l'app un altre dia, torna a demanar les dades si no hi ha res a mitges
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data&&!busy&&data.today!=iso(new Date())&&!P.go&&!P.form&&!P.ache&&!P.well&&!P.test&&!(typeof C!='undefined'&&C.ed))openApp(true)});
boot();
