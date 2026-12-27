// Pantalla de sessió. Força: llista d'exercicis amb cada sèrie per marcar. Cardio: cronòmetre que passa sol de fort a suau
// Quin pes: el que digui l'exercici. Si no diu res, un terç de marge fins al límit (4-6, en podries fer 9). Al core, sense marge
const wTx=(c,x,b)=>{const core=x.pat=='core',own=x.effort&&(x.hm||!(core&&/podries fer/.test(x.effort.ca))&&(x.secs||!x.load||!c.home||core)),r=x.dose?.ca?.match(/\d+-(\d+)(?! ?s\b)/);
  return own?L(x.effort):!x.load||x.secs?'':core?t('gCo'):c.home?t('gHome'):b?.effort?L(b.effort):r?t('gP').replace('{n}',Math.round(r[1]*1.5)):L(c.effort)};
const setsOf=x=>+(x.dose?.ca||'').match(/^(\d+)\s*[x×]/)?.[1]||1;
// Canvi d'exercici: mateix patró, de la llista permesa del jugador i que no carregui la zona que molesta. Es mantenen les sèries
const swapped=(x,w)=>{const l=LIB[w.to],n=setsOf(x),q=(l.dose.ca.match(/^(\d+)\s*[x×]\s*/)||[''])[0].length,dose={};for(const k in l.dose){const r=l.dose[k].slice(q);dose[k]=(n>1?n+' x ':'')+r+(n<2&&/^\d+(-\d+)?$/.test(r)?{ca:' repeticions',es:' repeticiones',en:' reps'}[k]:'')}const m=x.effort&&!x.secs&&!l.secs&&x.dose?.ca?.match(/\d+-\d+/)?.[0];if(m)for(const k in dose)dose[k]=dose[k].replace(/\d+(-\d+)?(?= (rep|per))/,m);return {...l,...m?{effort:x.effort}:{},warm:x.warm&&!!l.load,ex:w.to,dose,secs:l.secs||null,sides:!!l.sides,from:x}};
// Exercicis principals de la força d'abans (els que va fer) o de la propera: els canvis no n'han de repetir cap
const nearEx=w=>{const d=P.go.day,f=data.sessions.filter(s=>s.kind=='work'&&!isC(s.content)&&(w<0?s.day<d&&s.log&&s.log.status!='no':s.day>d)),s=w<0?f.at(-1):f[0];return s?[...mainEx(s.content),...(s.log?.swaps||[]).map(x=>x.to)]:[]};
const swapsFor=(x,zone)=>{const pat=LIB[x.ex]?.pat,only=data.swap_map?.[x.ex],place=data.intake?.at_day?.[P.go.day],used=goC().blocks.flatMap(b=>b.items.map(i=>i.ex)).concat(nearEx(-1)),nx=nearEx(1);const r=!pat||zone=='other'?[]:(only||data.swap_ok||[]).map(i=>LIB[i]).filter(l=>l&&(only||l.pat==pat)&&(!l.places||!place||l.places.includes(place))&&!used.includes(l.id)&&!(zone&&l.z?.includes(zone))),free=r.filter(l=>!nx.includes(l.id));return free.length?free:r};
let tick=null,lock=null,ac=null;
const wake=()=>{try{ac=ac||new (window.AudioContext||webkitAudioContext)();ac.resume()}catch{}};
const beep=soft=>{try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=soft?560:880;g.gain.value=soft?.07:.15;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+(soft?.1:.25))}catch{}if(!soft)try{navigator.vibrate?.(200)}catch{}};
const mmssc=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`,secsTo=end=>Math.max(0,Math.ceil((end-Date.now())/1000)),since=g=>Math.max(0,Math.floor((Date.now()-g.t0)/1000));
const goC=()=>{const g=P.go,c=g.x=='pv'?data.prevC:g.x?ses(g.day).extra:ses(g.day).content;return g.x||!Object.keys(g.w||{}).length?c:{...c,blocks:c.blocks.map((b,bi)=>({...b,items:b.items.map((x,ii)=>g.w[`${bi}.${ii}`]?swapped(x,g.w[`${bi}.${ii}`]):x)}))}},goKey=d=>'pf-go-'+data.alias+d;
const keep=()=>{const g=P.go;if(!g.x)store.set(goKey(g.day),JSON.stringify({t0:g.t0,s:g.s,n:g.n,w:g.w,nt:g.nt,pn:g.pn,pf:g.pf,r:g.r,nk:g.nk,z:g.z}))};
async function begin(day,x){
  const s=ses(day),c=x=='pv'?data.prevC:x?s.extra:s.content;let old=null;try{old=x?null:JSON.parse(store.get(goKey(day))||'null')}catch{}if(!old?.s||Date.now()-old.t0>4*36e5||(old.z||'')!=openZ().join())old=null;
  wake();if(isC(c))hydrate(c);
  P.go={day,x,z:openZ().join(),t0:old?.t0||Date.now(),s:old?.s||{},n:old?.n||0,w:old?.w||{},nt:old?.nt||{},pn:old?.pn,pf:old?.pf,r:old?.r||{},nk:old?.nk||{},q:null,qk:null,last:null,o:null,hurt:false,T:null,c:isC(c)?phases(c):null,left:null,end:0,ask:false};
  if(P.go.c)P.go.w={};for(const k in P.go.w)if(!LIB[P.go.w[k].to])delete P.go.w[k];
  if(P.go.c&&P.go.n<P.go.c.length&&!P.go.c[P.go.n].man)P.go.left=P.go.c[P.go.n].s;
  clearInterval(tick);tick=setInterval(pulse,200);keep();draw(true);
  try{lock=await navigator.wakeLock?.request('screen')}catch{}
}
function leave(){clearInterval(tick);try{lock?.release()}catch{}lock=null;P.go=null}
const setTxt=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!=v)e.textContent=v};
function pulse(){const g=P.go;if(!g)return clearInterval(tick);if(g.hurt)return;if(g.c&&!g.T)return pulseC(g);
  if(!g.c)setTxt('el',mmssc(since(g)));const T=g.T;if(!T)return;
  const n=secsTo(T.end);setTxt('ck',mmssc(n));const lo=T.ph[T.i].lo;if(n<T.was&&n>0&&(n<4||n==lo))beep(1);T.was=n;if(lo&&n<=lo&&n)setTxt('lo',t('gLo'));if(n)return;
  beep();if(++T.i<T.ph.length){T.end=Date.now()+T.ph[T.i].s*1000;T.was=1e9;return draw()}
  g.T=null;if(T.key&&T.key!='#')markSet(T.key,1,1);else if(['TEXTAREA','INPUT'].includes(document.activeElement?.tagName))document.querySelector('.tb:not(.qb)')?.remove();else draw()}

// --- Força
// Les sèries en l'ordre en què es fan: en un bloc amb voltes, un exercici darrere l'altre
// La mobilitat és un sol tic. Les sèries d'aproximació (w) van abans de la primera volta i no compten com a sèries
const orderOf=c=>c.blocks.flatMap((b,bi)=>b.mob||b.one?[{k:bi+'.0.0.0',b,bi,ii:0,r:0,x:{name:b.title,pat:'mob',...(b.pv?{ex:'pauta-fisio'}:{})},mob:1}]:[...b.items.flatMap((x,ii)=>x.warm&&x.load&&!x.secs&&!c.home?[1,2].map(w=>({k:`${bi}.${ii}.w.${w}`,b,bi,ii,r:-1,x,w})):[]),...[...Array(Math.max(1,+b.rounds||1)).keys()].flatMap(r=>b.items.flatMap((x,ii)=>[...Array(setsOf(x)).keys()].map(j=>({k:`${bi}.${ii}.${r}.${j}`,b,bi,ii,r,x}))))]);
// Com a Hevy: cada sèrie porta kg i repeticions. Surt gris el que tocava o el de la sèrie d'abans; el tic ho accepta
// Casella de quilos: tot el que es fa amb pes. `kg` mana sobre `load`: 1, també en porta; 0, només goma. Es demana si no hi ha l'opció de goma
const hasKg=x=>!!(x.kg??x.load)&&x.pat!='mob',askKg=x=>hasKg(x)&&!!x.gear&&!/goma/i.test(x.gear.ca||'');
const kgTx=x=>{const g=x.gear?.ca||'';return !askKg(x)?'':/multipower|premsa|hack|landmine|barra en T/i.test(g)?t('kgC'):[/barra/i.test(g)&&t('kgB'),/manuel|mancuern|kettle/i.test(g)&&t('kgM')].filter(Boolean).join(' ')};
const logs=x=>!x.secs&&x.pat&&x.pat!='mob',asksLeft=x=>['tfe','hip','push','pull','acc'].includes(x.pat);
const hint=(o,y)=>{const g=P.go,m=o.filter(z=>!z.w&&z.bi==y.bi&&z.ii==y.ii),b=m.slice(0,m.indexOf(y)).reverse().find(z=>g.s[z.k]&&g.r[z.k]),r=b&&g.r[b.k],u=lastOf(y.x.ex)?.s;return {kg:r?r.kg:u?.[0]?.[0]??null,n:r?.n??(+(y.x.dose?.ca?.match(/(?:\d+-)?(\d+)/)?.[1])||null)}};
const lastOf=ex=>{for(const s of [...data.sessions].sort((a,b)=>a.day<b.day?1:-1)){if(s.day>=P.go.day)continue;const r=(s.log?.sets?.r||[]).find(x=>x.e==ex&&x.s.some(v=>v[0]!=null||v[1]!=null));if(r)return r}return null};
const nxOf=o=>{const g=P.go,i=o.findIndex(y=>y.k==g.last);return o.slice(i+1).find(y=>!(y.k in g.s))||o.find(y=>!y.w&&!(y.k in g.s))};
function markSet(k,v,auto){const g=P.go,o=orderOf(goC()),c=o.find(y=>y.k==k);g.ask=false;g.q=g.qk=null;
  if(g.s[k]===v)delete g.s[k];else{
    if(v&&!c.w&&(logs(c.x)||hasKg(c.x))){const h=hint(o,c),r=g.r[k]||{};g.r[k]={...r,kg:r.kg===undefined?(hasKg(c.x)?h.kg:null):r.kg,n:logs(c.x)?r.n??h.n:null};if(logs(c.x)&&asksLeft(c.x))g.q=k;if(askKg(c.x)&&g.r[k].kg==null&&!g.nk[c.bi+'.'+c.ii]){g.qk=k;delete g.r[k].kg}}
    g.s[k]=v;g.T=null;g.last=k;
    const nx=nxOf(o);
    if(v&&nx&&+c.b.rest&&!c.b.one&&(setsOf(c.x)>1||!o.some(y=>y.bi==c.bi&&y.r==c.r&&!(y.k in g.s))))timer(0,L(nx.x.name),[{l:t('grest'),s:+c.b.rest}]);
  else if(auto&&nx&&nx.bi==c.bi&&!+c.b.rest&&nx.x.secs)setTimer(nx.k)}
  keep();draw();toNext(o)}
const toNext=o=>{const g=P.go,nx=nxOf(o);document.getElementById(g.qk?'kgq':nx?'s'+nx.k:'fin')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
const timer=(key,name,ph)=>{P.go.T={key,name,ph,i:0,end:Date.now()+ph[0].s*1000,was:1e9}};
const loS=x=>{const m=x.dose?.ca?.match(/(\d+)-(\d+) s\b/);return m&&+m[2]==+x.secs?+m[1]:0};
const setTimer=(k,y)=>{const x=y||orderOf(goC()).find(y=>y.k==k).x,s=+x.secs,lo=loS(x)?s-loS(x):0;timer(k,L(x.name),x.sides?[{l:t('prep'),s:5},{l:t('gside1'),s,on:1,lo},{l:t('xSide'),s:5},{l:t('gside2'),s,on:1,lo}]:[{l:t('prep'),s:5},{l:t('xGoN'),s,on:1,lo}])};
function sets(){const g=P.go;
  if(g.c){const h=g.c.map((x,i)=>x.hard?i:-1).filter(i=>i>=0),d=h.filter(i=>g.s[i]).length;const c=goC(),v=g.c.findIndex(x=>x.x?.prev);return d?{d,t:h.length,x:[],...c.hn?{m:c.mode,h:c.hn}:{},...g.s[v]?{pv:1}:{}}:null}
  const o=orderOf(goC()).filter(y=>!y.w&&(!y.b.opt||g.s[y.k])),d=o.filter(y=>g.s[y.k]).length;return d?{d,t:o.length,x:[...new Set(o.filter(y=>!g.s[y.k]).map(y=>y.x.ex))].filter(Boolean).slice(0,12),r:setsDone()}:null}
// Per desar: exercici, sèries que tocaven i les fetes
const setsDone=()=>{const g=P.go,m={};orderOf(goC()).forEach(y=>{if(y.w||!y.x.ex||y.x.pat=='mob'||y.b.opt&&!g.s[y.k])return;const e=m[y.bi+'.'+y.ii]??={e:y.x.ex,n:0,s:[]};e.n++;if(g.s[y.k]){const r=g.r[y.k]||{};e.s.push([r.kg??null,r.n??null,r.left??null])}});return Object.values(m).filter(e=>e.s.length).slice(0,24)};
const goTop=(mid,pc)=>`<header class="gt"><div class="wrap"><div class="gb"><button data-a="goexit">${t('gexit')}</button><div>${mid}</div><button data-a="gopain">${t('gpain')}</button></div><div class="gp" aria-hidden="true"><i style="width:${pc}%"></i></div></div></header>`;
// «Em fa mal»: primer diu què fer. Només acaba la sessió si ho tria
const hurtNow=()=>{const g=P.go;return g.c?null:nxOf(orderOf(goC()))};
const hurtView=()=>{const g=P.go,h=g.hurt,y=hurtNow(),[pa,pb]=pLim(y?.x),lv=h.n==null&&!h.flag?null:h.flag||h.n>=pb?2:h.n>pa?1:0;
  return `<div class="go">${goTop('',0)}<div class="mid">${y?`<p class="ct"><b>${L(y.x.name)}</b></p>`:''}<h2>${t('kT')}</h2><div class="rpe">${[...Array(11).keys()].map(n=>`<button class="o" data-a="ghn" data-v="${n}" aria-pressed="${h.n===n}">${n}</button>`).join('')}</div><div class="chips" style="margin-top:10px"><button class="o" data-a="ghf" aria-pressed="${!!h.flag}">${t('pF')}</button></div>
  ${lv==null?'':`<p class="card ${['','warn','bad'][lv]}" role="status">${painTx(lv,y?.x)||t('kNoted')}</p>${lv==1&&y?`<div class="chips">${!g.x&&LIB[(y.x.from||y.x).ex]?.pat?`<button data-a="ghsw" data-v="${y.bi}.${y.ii}">⇄ ${t('kW1')}</button>`:''}</div>`:''}`}</div><div class="two"><button class="${lv==2&&!y?'main':''}" data-a="gend">${t('kEnd')}</button>${lv==2&&y?`<button class="main" data-a="ghst" data-v="${y.bi}.${y.ii}">${t('kS1')}</button>`:`<button class="${lv==2?'':'main'}" data-a="gohok">${t('kGo')}</button>`}</div></div>`};
function tools(x,k,one){const g=P.go,p=g.o?.k==k?g.o:null,w=g.w[k],or=x.from||x;
  const list=p?.m=='sw'&&p.why&&(p.why!='hurt'||p.zone)?swapsFor(or,p.zone):null;
  return `${w?`<p class="mut sm">${t('sFor')}: ${L(or.name)}</p>`:''}<div class="xs">${!one&&!g.x&&LIB[or.ex]?.pat&&data.swap_map?.[or.ex]?.length!==0?`<button class="link" data-a="gsw" data-v="${k}" aria-expanded="${p?.m=='sw'}">⇄ ${t('sW')}</button>`:''}${(x.ex||one)&&data.physio?`<button class="link" data-a="gdb" data-v="${k}" aria-expanded="${p?.m=='db'}">? ${t('dbB')}</button>`:''}${x.ex?`<button class="link" data-a="gnt" data-v="${k}" aria-expanded="${p?.m=='nt'}">${t('sN')}${g.nt[x.ex]?' ✓':''}</button>`:''}</div>`
  +(p?.m=='db'?`<div class="swp">${toRow()}${writeBox('db',t('dbP'),'gdsend',t('dbS'),`data-v="${k}"`)}${M.ok=='db'?`<p class="mut sm">${t('dbN')}</p>`:''}</div>`:'')
  +(p?.m=='nt'?`<label class="f">${t('nQ')}<textarea class="t" id="nt" rows="2" maxlength="200" data-gn="${esc(x.ex)}">${esc(g.nt[x.ex]||'')}</textarea></label>`:'')
  +(p?.m=='sw'?`<div class="swp">${w?`<button data-a="gswoff" data-v="${k}">↩ ${t('sBack')}</button>`:''}<b>${t('sQ')}</b><div class="chips">${['gear','busy','hurt','other'].map(y=>`<button class="o" data-a="gwhy" data-v="${y}" aria-pressed="${p.why==y}">${t('s'+y)}</button>`).join('')}</div>${p.why=='hurt'?`<b>${t('sZ')}</b><div class="chips">${ZONES.map(z=>`<button class="o" data-a="gzone" data-v="${z}" aria-pressed="${p.zone==z}">${t(z)}</button>`).join('')}</div>`:''}
    ${!list?'':list.length?list.map(l=>`<div class="alt">${fig(l.fig,l.secs)}<div><b>${L(l.name)}</b><small>${L(l.goal)}${l.gear?` · ${L(l.gear)}`:''}</small></div><button data-a="gpick" data-v="${l.id}">${t('sPick')}</button></div>`).join(''):p.sent?`<p class="done" role="status">${t('sSent')}</p>`:`<p>${t('sNone')}</p>${errs()}<button data-a="gask" data-v="${k}" ${busy?'disabled':''}>${t('sAsk')}</button>`}</div>`:'')}
const extras=()=>{const g=P.go,c=ses(g.day).content,nt=Object.fromEntries(Object.entries(g.nt).filter(([,v])=>v.trim())),sw=Object.entries(g.w).map(([k,w])=>{const [b,i]=k.split('.');return {from:c.blocks[b].items[i].ex,...w}});return {...(g.pn!=null||g.pf?{pain_n:g.pn??null,pain_flag:g.pf?1:null,pain:painOf({pain_n:g.pn,pain_flag:g.pf})}:{}),notes:Object.keys(nt).length?nt:null,swaps:sw.length?sw:null}};
// Un sol toc: quantes repeticions en quedaven
const qBar=o=>{const g=P.go,y=o.find(z=>z.k==g.q);return y?`<div class="tb pr qb ${g.T?'up':''}"><div class="wrap"><p><b>${L(y.x.name)}.</b> ${t('hvQ')}</p><div class="qn">${[0,1,2,3,4,5].map(n=>`<button data-a="gleft" data-v="${n}" aria-pressed="${g.r[y.k]?.left===n}">${n==5?'5+':n}</button>`).join('')}</div></div></div>`:''};
// Sèrie amb pes marcada sense quilos: els demana allà mateix. No bloqueja: la sèrie ja compta i «No ho sé» no ho torna a preguntar en aquell exercici
const kgAsk=y=>P.go.qk!=y.k?'':`<form id="kgq" class="card"><label class="f">${t('kQ')}<input class="t" type="text" inputmode="decimal" maxlength="5" data-gr="kg" data-k="${y.k}" value="${P.go.r[y.k]?.kg??''}"></label><div class="two" style="margin-top:10px"><button type="button" data-a="gkno">${t('kN')}</button><button class="main">${t('kD')}</button></div></form>`;
const kgSave=no=>{const g=P.go;if(!g?.qk)return;if(no)g.nk[g.qk.split('.').slice(0,2).join('.')]=1;else if(g.r[g.qk]?.kg==null)return document.querySelector('#kgq input')?.focus();g.qk=null;keep();draw();toNext(orderOf(goC()))};
function sessio(){const g=P.go;if(g.hurt)return hurtView();if(g.c)return hiitView(g);
  const c=goC(),o=orderOf(c),nx=nxOf(o),seen=o.filter(y=>y.k in g.s).length,left=o.filter(y=>!y.w&&!y.b.opt&&!(y.k in g.s)).length,T=g.T;
  const row=(y,i)=>{const v=g.s[y.k],run=T?.key==y.k;if(y.w){const e=o.find(z=>!z.w&&z.bi==y.bi&&z.ii==y.ii),kg=g.r[e.k]?.kg??hint(o,e).kg,a=kg&&Math.round(kg*(y.w==1?.55:.85)/2.5)*2.5;return `<div class="row wu ${y==nx?'now':''} ${v===1?'ok':''}" id="s${y.k}"><b>~</b><span>${t('wu'+y.w)}${a?` · ≈ ${lang=='en'?a:String(a).replace('.',',')} kg`:''}</span><i></i><button class="mk si" data-a="gyes" data-v="${y.k}" aria-pressed="${v===1}" aria-label="${t('wu'+y.w)}: ${t('xOk')}">✓</button></div>`}if(logs(y.x)){const h=hint(o,y),r=g.r[y.k]||{},f=(k,p,lab)=>`<input class="t" type="text" inputmode="${k=='kg'?'decimal':'numeric'}" maxlength="${k=='kg'?5:3}" data-gr="${k}" data-k="${y.k}" value="${r[k]??''}" placeholder="${p??'–'}" aria-label="${t('hvS')} ${i+1}, ${lab}">`;
    return `<div class="row hv ${hasKg(y.x)?'':'nk'} ${y==nx?'now':''} ${v===1?'ok':v===0?'ko':''}" id="s${y.k}"><b>${i+1}</b>${hasKg(y.x)?f('kg',h.kg,'kg'):''}${f('n',h.n,t('hvR'))}${v===1&&asksLeft(y.x)?`<button class="lf" data-a="gq" data-v="${y.k}" aria-label="${t('hvQ')}">${r.left!=null?'+'+(r.left>4?'5':r.left):'+?'}</button>`:'<i></i>'}<button class="mk si" data-a="gyes" data-v="${y.k}" aria-pressed="${v===1}" aria-label="${t('xSet')} ${i+1}: ${t('xOk')}">✓</button></div>${kgAsk(y)}`}
    const tk=hasKg(y.x);return `<div class="row ${tk?'tk':''} ${y==nx?'now':''} ${v===1?'ok':v===0?'ko':''}" id="s${y.k}"><b>${i+1}</b>${y.x.secs&&v==null?`<button class="tm" data-a="gset" data-v="${y.k}" ${run?'disabled':''}>▶ ${loS(y.x)?loS(y.x)+'-':''}${+y.x.secs} s</button>`:`<span>${L(y.x.dose)}</span>`}${tk?`<input class="t" type="text" inputmode="decimal" maxlength="5" data-gr="kg" data-k="${y.k}" value="${g.r[y.k]?.kg??''}" placeholder="${hint(o,y).kg??'kg'}" aria-label="${t('hvS')} ${i+1}, kg">`:''}<button class="mk no" data-a="gno" data-v="${y.k}" aria-pressed="${v===0}" aria-label="${t('xSet')} ${i+1}: ${t('xNo')}">✕</button><button class="mk si" data-a="gyes" data-v="${y.k}" aria-pressed="${v===1}" aria-label="${t('xSet')} ${i+1}: ${t('xOk')}">✓</button></div>${kgAsk(y)}`};
  return goTop(`<span class="num" id="el" role="timer">${mmssc(since(g))}</span><small>${seen} ${t('gof')} ${o.length} ${t('xSets')}</small>`,seen/o.length*100)
  +`<main class="wrap gl">${c.blocks.map((b,bi)=>b.mob||b.one?(y=>`<section class="sec"><h2>${L(b.title)}</h2><article class="xc ${y==nx?'now':''}">${b.one?oneTx(b,bi):mobTx(b)}${b.pv&&pLim({ex:'pauta-fisio'})[0]>pLim()[0]?`<p class="mut sm">${t('isL').replace('{a}',pLim({ex:'pauta-fisio'})[0])}</p>`:''}<div class="row ${y==nx?'now':''} ${g.s[y.k]===1?'ok':''}" id="s${y.k}"><b></b><span>${t(b.one?'oneB':'moB')}</span><i></i><button class="mk si" data-a="gyes" data-v="${y.k}" aria-pressed="${g.s[y.k]===1}" aria-label="${t(b.one?'oneB':'moB')}">✓</button></div>${b.one?tools({name:b.title},bi+'.b',1):''}</article></section>`)(o.find(y=>y.bi==bi)):`<section class="sec"><h2>${L(b.title)}${b.opt?` <span class="pill y">${t('bOpt')}</span>`:''}</h2><p class="mut sm">${b.rounds>1?`${+b.rounds} ${t('rounds')}. `:''}${b.rounds>1&&b.items.length>1?t('xSeq').replace('{n}',L(mmss(+b.rest||0))):+b.rest?`${t('grest')}: ${L(mmss(+b.rest))}.`:''}</p>${b.items.map((x,ii)=>{const r=o.filter(y=>y.bi==bi&&y.ii==ii);return `<article class="xc ${nx?.bi==bi&&nx.ii==ii?'now':''}"><div class="xh">${fig(x.fig,x.secs&&!x.mv)}<div><h3>${L(x.name)}</h3><p>${L(x.dose)}</p><small>${L(x.cue)}</small>${wTx(c,x,b)?`<p class="kg">${wTx(c,x,b)}</p>`:''}${pLim(x)[0]>pLim()[0]?`<small>${t('isL').replace('{a}',pLim(x)[0])}</small>`:''}${x.none?`<p class="badc sm">${t('gNo')}</p>`:''}</div></div>${r.some(y=>y.w)?`<p class="mut sm"><b>${t('wuT')}</b></p>${r.filter(y=>y.w).map(row).join('')}`:''}${kgTx(x)?`<p class="mut sm"><b>kg:</b> ${kgTx(x)}</p>`:''}${logs(x)||hasKg(x)?(u=>u?`<p class="mut sm">${t('hvL')}: ${u.s.map(v=>setTx(v,t('hvT'))).join(' · ')}</p>`:'')(lastOf(x.ex)):''}${logs(x)?`<div class="row hv hd ${hasKg(x)?'':'nk'}" aria-hidden="true"><b>#</b>${hasKg(x)?'<span>kg</span>':''}<span>${t('hvR')}</span><span>${asksLeft(x)?'+':''}</span><i></i></div>`:''}${r.filter(y=>!y.w).map(row).join('')}${x.how||x.alt?`<details><summary>${t('howto')}</summary>${x.how?`<p>${L(x.how)}</p>`:''}${x.alt?`<p><b>${t('alt')}:</b> ${L(x.alt)}</p>`:''}${x.stop?`<p><b>${t('stopif')}:</b> ${L(x.stop)}</p>`:''}</details>`:''}${tools(x,`${bi}.${ii}`)}</article>`}).join('')}</section>`).join('')}
  <div id="fin" class="sec">${nx?'':`<h2>${t('gend')}</h2>${c.end?`<p>${L(c.end)}</p>`:''}${g.x?'':cool()}`}${g.ask?`<p class="card warn" role="alert">${t('xLeft').replace('{n}',left)}</p>`:''}<button class="${left?'':'main'} fin" data-a="goform">${t('xFin')}</button></div></main>`
  +(g.q&&!g.qk?qBar(o):'')+tBar(T);
}
const tBar=T=>T?`<div class="tb ${T.key?T.ph[T.i].on?'on':'pr':''}" role="status"><div class="wrap"><div><b>${T.ph[T.i].l}</b><small id="lo">${T.key?'':t('gthen')+': '}${T.name}</small></div><span class="num" id="ck">${mmssc(secsTo(T.end))}</span>${T.key?`<button data-a="gstop">${t('xStop')}</button>`:`<span class="tq"><button data-a="gadd" data-v="-15" aria-label="−15 s">−15</button><button data-a="gadd" data-v="15" aria-label="+15 s">+15</button><button data-a="gstop">${t('gskip')}</button></span>`}</div></div>`:'';

// --- Cardio
const phases=c=>c.blocks.flatMap(b=>[...Array(Math.max(1,+b.rounds||1)).keys()].flatMap(r=>b.items.map(x=>({l:x.name,cue:x.walk?.includes(r+1)?x.wcue:x.cue,s:+x.secs,hard:x.hard,soft:x.soft,man:x.man,x,b,r:r+1,n:+b.rounds||1}))).concat(+b.after?[{l:TX3('grest'),s:+b.after,b,rest:1}]:[]));
function step(g,n){g.n=n;const f=g.c[n],run=g.left==null&&!g.c[n-1]?.man;if(!f||f.man){g.left=null;g.end=0}else if(run)g.end=Date.now()+f.s*1000;else g.left=f.s;g.was=1e9;keep();draw()}
function pulseC(g){const f=g.c[g.n];if(!f||f.man||g.left!=null)return;const n=secsTo(g.end);setTxt('ck',n>99?mmssc(n):n);setTxt('el',mmssc(n+g.c.slice(g.n+1).reduce((a,x)=>a+x.s,0)));if(n<g.was&&n>0&&n<4)beep(1);g.was=n;if(!n){beep();if(f.hard)g.s[g.n]=1;step(g,g.n+1)}}
function hiitView(g){const f=g.c[g.n],h=g.c.map((x,i)=>({...x,i})).filter(x=>x.hard),d=h.filter(x=>g.s[x.i]).length;
  if(!f)return `<div class="go">${goTop(`<small>${d} ${t('gof')} ${h.length}</small>`,100)}<div class="mid ct"><h2>${t("gend")}</h2>${dots(g,h)}<p>${L(goC().end)}</p></div><button class="main" data-a="${g.x?'goexit':'goform'}">${t(g.x?'cont':'log')}</button></div>`;
  if(f.man)return manView(g,f,h);
  const now=g.left??secsTo(g.end),rest=now+g.c.slice(g.n+1).reduce((a,x)=>a+x.s,0),nx=g.c[g.n+1],cold=g.left!=null&&(!g.n||g.c[g.n-1].man)&&g.left==f.s;
  return `<div class="go hv ${f.hard?'hard':f.soft?'soft':''}">${goTop(`<span class="num" id="el">${mmssc(rest)}</span><small>${t('xTot')}</small>`,g.n/g.c.length*100)}<div class="mid"><h2>${L(f.l)}</h2><p class="dose">${L(f.cue)}</p><div class="clock num" id="ck" role="timer">${now>99?mmssc(now):now}</div>${f.hard||f.soft?`<p class="ct"><b>${t('xSet')} ${f.r} ${t('gof')} ${f.n}</b></p>`:''}${dots(g,h)}${nx?`<p class="ct">${t('gthen')}: <b>${L(nx.l)}</b> ${nx.man?'':` · ${L(mmss(nx.s))}`}</p>`:''}</div><div class="three3"><button data-a="gprev" ${g.n?'':'disabled'} aria-label="${t('back1')}">←</button><button class="main" data-a="gpause">${g.left!=null?t(cold?'gstart':'xGoOn'):t('xPause')}</button><button data-a="gskip">${t('gskip')}</button></div>${data.physio?`<button class="link hdb" data-a="hdb">? ${t('dbB')}</button>`:''}${g.o?.m=='db'?`<div class="swp">${toRow()}${writeBox('db',t('dbP'),'gdsend',t('dbS'),'data-v="hiit"')}${M.ok=='db'?`<p class="mut sm">${t('dbN')}</p>`:''}</div>`:''}</div>`}
// Parts sense compte enrere: mobilitat, exercicis del fisio, activació o calma per voltes, i les voltes de piscina
const manView=(g,f,h)=>{const x=f.x,c=goC(),nx=g.c[g.n+1],pv=data.prevC?.blocks[0],left=g.c.slice(g.n).reduce((a,y)=>a+(y.s||0),0);
  return `<div class="go hv ${f.hard?'hard':'man'}">${goTop(`<span class="num">${Math.max(1,Math.round(left/60))} ${t('min')}</span><small>${t('xTot')}</small>`,g.n/g.c.length*100)}<div class="mid"><h2>${L(f.l)}</h2>${f.hard?`<p class="dose">${L(f.cue)}</p><p class="ct num big1">${f.r} <small>${t('gof')} ${f.n}</small></p>${dots(g,h)}`:x.mob?`<p>${L(f.cue)}</p><p class="mut sm"><b>${t('moE')}</b></p>${mobList((c.mob.items||[]).map(x=>({...LIB[x.ex],...x})))}`:x.prev?`<p class="mut">${pv.rounds>1?`${+c.prv||+pv.rounds} ${t('rounds')}`:t('round')}</p>${mobList(pv.items,'pv')}`:`<p class="dose">${L(f.cue)}</p>`}${nx&&!f.hard?`<p class="ct">${t('gthen')}: <b>${L(nx.l)}</b></p>`:''}</div>${f.hard&&f.r<f.n?`<button class="link" data-a="gmall">${t('hAl')}</button>`:''}<div class="three3"><button data-a="gprev" ${g.n?'':'disabled'} aria-label="${t('back1')}">←</button><button class="main" data-a="gman">${t(f.hard?'hDr':'hDn')}</button><button data-a="gskip">${t('gskip')}</button></div>${data.physio?`<button class="link hdb" data-a="hdb">? ${t('dbB')}</button>`:''}${g.o?.m=='db'?`<div class="swp">${toRow()}${writeBox('db',t('dbP'),'gdsend',t('dbS'),'data-v="hiit"')}${M.ok=='db'?`<p class="mut sm">${t('dbN')}</p>`:''}</div>`:''}</div>${tBar(g.T)}`};
const dots=(g,h)=>`<div class="dts" role="img" aria-label="${h.filter(x=>g.s[x.i]).length} ${t('gof')} ${h.length}">${h.map((x,k)=>`${k&&h[k-1].b!=x.b?'<em></em>':''}<i class="${g.s[x.i]===1?'ok':g.s[x.i]===0?'ko':''} ${x.i==g.n?'now':''}"></i>`).join('')}</div>`;

async function goAct(a,v){const g=P.go;
  if(a=='goexit'){leave();return draw(true)}
  if(a=='gyes'||a=='gno'){wake();return markSet(v,a=='gyes'?1:0)}
  if(a=='gq'){g.q=g.q==v?null:v;return draw()}
  if(a=='gkno')return kgSave(1);
  if(a=='gleft'){(g.r[g.q]??={}).left=+v;g.q=null;keep();return draw()}
  if(a=='gset'){wake();setTimer(v);return draw()}
  if(a=='gstop'){g.T=null;return draw()}
  if(a=='gadd'){g.T.end=Math.max(Date.now()+1000,g.T.end+ +v*1000);g.T.was=1e9;return pulse()}
  if(a=='gpause'){wake();if(g.left!=null){g.end=Date.now()+g.left*1000;g.left=null}else g.left=Math.max(1,secsTo(g.end));g.was=1e9;return draw()}
  if(a=='gtm'){wake();const [bi,ii]=v.split('.');setTimer('#',(bi=='pv'?data.prevC.blocks[0]:goC().blocks[bi]).items[ii]);return draw()}
  if(a=='gman'){wake();g.T=null;g.s[g.n]=1;beep(1);return step(g,g.n+1)}
  if(a=='gmall'){let n=g.n;while(g.c[n]?.hard)g.s[n++]=1;return step(g,n)}
  if(a=='gskip'){if(g.c[g.n].hard||g.c[g.n].man)g.s[g.n]=0;return step(g,g.n+1)}
  if(a=='gprev')return step(g,g.n-1);
  if(a=='hdb'){if(g.left==null&&!g.c[g.n]?.man)g.left=Math.max(1,secsTo(g.end));M.ok=M.err=null;g.o=g.o?.m=='db'?null:{m:'db'};return draw()}
  if(a=='gdsend'){const [bi,ii]=v.split('.'),x=v=='hiit'?{ex:'cardio'}:ii=='b'?{name:goC().blocks[bi].title}:goC().blocks[bi].items[ii],pre=`Dubte, ${x.name?.ca||x.ex}: `;return msgSend('db',pre)}
  if(a=='gsw'||a=='gnt'||a=='gdb'){const m={gsw:'sw',gnt:'nt',gdb:'db'}[a];M.ok=M.err=null;g.o=g.o?.k==v&&g.o.m==m?null:{k:v,m};err='';draw();if(g.o&&m=='nt')document.getElementById('nt')?.focus();return}
  if(a=='gwhy'){g.o={...g.o,why:v,zone:null,sent:0};err='';return draw()}
  if(a=='gzone'){g.o={...g.o,zone:v,sent:0};err='';return draw()}
  if(a=='gpick'){g.w[g.o.k]={to:v,why:g.o.why,zone:g.o.zone||null};g.o=null;g.qk=null;g.T=null;keep();return draw()}
  if(a=='gswoff'){delete g.w[v];g.o=null;g.T=null;keep();return draw()}
  if(a=='gask'){const [bi,ii]=v.split('.'),x=(g.x?goC():ses(g.day).content).blocks[bi].items[ii],body=`${t('sMsg')} ${x.name?.ca||x.ex}. ${t('s'+g.o.why)}${g.o.zone?': '+t(g.o.zone):''}.`;
    if(await act(()=>pl('msg',{body}))){data.msgs.push({id:'n'+Date.now(),at:new Date().toISOString(),body,kind:'player',seen_player:true});g.o.sent=1;orderOf(goC()).filter(y=>y.bi==bi&&y.ii==ii&&!(y.k in g.s)).forEach(y=>g.s[y.k]=0);g.T=null;keep()}return P.go&&draw()}
  // El dolor més alt de la sessió arriba omplert al formulari del final
  const hk=()=>{const h=g.hurt,x=hurtNow()?.x,ex=x&&(x.from||x).ex;if(ex&&h.n&&h.n<=pLim(x)[0]&&h.n>pLim()[0]&&!h.flag){g.nt[ex]??=`${h.n}/10`}else if(h.n!=null)g.pn=Math.max(g.pn??0,h.n);if(h.flag)g.pf=1;g.hurt=false;keep()};
  if(a=='ghn'){g.hurt.n=+v;return draw()}
  if(a=='ghf'){g.hurt.flag=!g.hurt.flag;return draw()}
  if(a=='gohok'){hk();draw(true);document.getElementById('s'+hurtNow()?.k)?.scrollIntoView({block:'center'});return}
  if(a=='ghsw'){hk();g.o={k:v,m:'sw',why:'hurt'};draw();return document.querySelector('.swp')?.scrollIntoView({block:'center'})}
  if(a=='ghst'){const [bi,ii]=v.split('.');orderOf(goC()).filter(y=>y.bi==bi&&y.ii==ii&&!(y.k in g.s)).forEach(y=>g.s[y.k]=0);hk();draw();document.getElementById('s'+hurtNow()?.k)?.scrollIntoView({block:'center'});return}
  const m=Math.min(180,Math.max(5,Math.round(since(g)/300)*5)),z=sets(),d=g.day;
  if(a=='goform'){if(!g.c&&!g.ask&&orderOf(goC()).some(y=>!y.w&&!y.b.opt&&!(y.k in g.s))){g.ask=true;return draw()}
    if(g.x=='pv'){const n=g.pn??null;leave();return openPrev(n)}
    const e=extras();leave();openForm(d,{status:z?z.d==z.t?'done':'part':null,minutes:m,auto:1,sets:z,...e});P.fromGo=d;return draw(true)}
  if(a=='gopain'){g.hurt={n:null,flag:false};g.T=null;if(g.c&&g.left==null&&g.c[g.n]&&!g.c[g.n].man)g.left=Math.max(1,secsTo(g.end));return draw(true)}
  if(a=='gend'){hk();if(g.x=='pv'){const n=g.pn??null;leave();return openPrev(n)}const x=g.x,e=x?{}:extras();leave();openForm(d,x?{}:{status:z&&z.d==z.t?'done':'part',minutes:m,auto:1,sets:z,...e});return draw(true)}
}
