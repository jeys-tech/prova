// Entrada, dibuix i clics
function login(){document.documentElement.lang=lang;
  app.innerHTML=`<header class="top">${COURT}<div class="wrap"><div class="bar"><span>PF</span>${langs()}</div><h1>${t('codeT')}</h1><p style="margin-top:8px">${t('codeP')}</p></div></header><main class="wrap"><form id="login"><input class="t code" id="code" aria-label="${t('codeT')}" autocomplete="off" autocapitalize="characters" spellcheck="false">${errs()}<button class="main">${t('go')}</button></form><button class="simb sec" data-a="door">${polo()}<span><b>Staff</b></span>→</button></main>`}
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
  if(d.error){store.set('pf-code',null);phone.clear();code='';data=null;err=t('badcode');return login()}
  if(d.role=='player')phone.save(d);else phone.clear();
  [...(d.players||[d]),...(d.sim?[d.sim]:[])].forEach(p=>(p.sessions||[]).forEach(s=>{hydrate(s.content);if(s.extra)hydrate(s.extra)}));
  data=d;home();store.set('pf-code',code);if(d.role=='player')lang=plLang();else{lang='ca';if(d.role=='coach')coachInit();else staffInit()}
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
app.addEventListener('submit',e=>{e.preventDefault();if(e.target.id=='pin')return doorIn();if(e.target.id=='gate')return gateIn();code=document.getElementById('code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');openApp()});
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||busy||b.disabled)return;const {a,v}=b.dataset;
  if(data?.sim===true&&(a=='out'||a=='reload'))return simOff();
  if(data?.trial&&a=='out')return trialOff();
  if(['door','dwho','dlist','dout'].includes(a))return doorAct(a,v);
  if(a=='reload')return openApp();
  if(a=='theme')return themeFlip();
  if(a=='lang'){if(!LANGS[v])return;lang=v;store.set(data?'pf-lang-'+data.alias:'pf-lang',lang);err='';return data?draw():login()}
  if(a=='out'){if(data&&data.role!='player')rpc('pf2_door',{p_action:'out',p:{}}).catch(()=>{});store.set('pf-code',null);phone.clear();code='';data=null;err='';tab='today';history.replaceState(null,'',location.pathname);return login()}
  return ({coach:coachAct,player:playerAct}[data.role]||staffAct)(a,v,b);
});
app.addEventListener('change',e=>{if(data?.role=='coach')coachChange(e.target)});
const boot=()=>{code=(location.hash.slice(1)||store.get('pf-code')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');tab='today';openApp()};
addEventListener('hashchange',boot);
// En tornar a l'app un altre dia, torna a demanar les dades si no hi ha res a mitges
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data&&!busy&&data.today!=iso(new Date())&&!P.go&&!P.form&&!P.ache&&!P.well&&!P.test&&!(typeof C!='undefined'&&C.ed))openApp(true)});
boot();
