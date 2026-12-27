// Pantalles del jugador
const P={off:0,open:null,form:null,formDay:null,well:null,teamDay:null,ok:null,test:null,later:false,wellGo:null,sure:false,go:null};
const ZONES=['ankle','calf','knee','quad','hamstring','groin','back','shoulder','other'],WELL=['sleep','energy','muscle','stress','mood'];
const ses=d=>data.sessions.find(s=>s.day==d);
const missing=()=>data.sessions.filter(s=>s.kind=='work'&&!s.none&&!s.log&&s.day<data.today&&gap(data.today,s.day)<=7).reverse();
const painHold=()=>{if(data.offline)return data.hurt;const l=data.sessions.filter(s=>s.log).at(-1)?.log;return l&&l.pain==2&&!l.reviewed_at};
// Com arriba: just abans de començar, un cop al dia
// Molèstia nova: es pregunta al test i abans de cada sessió, i no es pot saltar. La del test val per a una sessió que comenci en les 3 hores següents
const acheDue=()=>!(data.aches||[]).some(a=>a.day==data.today&&(a.src=='pre'||Date.now()-new Date(a.at)<108e5));
const acheLn=a=>`${a.zone=='other'&&a.note?esc(a.note):t(a.zone)}, ${+a.n}/10`;
const acheCard=s=>{const x=openA();if(s?.why)return `<div class="card warn"><p>${t(s.why)}</p></div>`;return x.length?`<div class="card warn" id="ache"><h3>${t('acK')}</h3><p><b>${x.map(acheLn).join(' · ')}</b></p><p>${t(s?.none?'acN':x.every(a=>a.zone=='other')?'acO':'acF')}</p>${data.physio&&!data.offline?`<button class="link" data-a="msgs">${t('wM')}</button>`:''}</div>`:''};
// Zona, de l'1 al 10, i on si és un altre lloc. Serveix per al test i per abans de la sessió
const acheAsk=(f,a)=>`<div class="opt" style="margin-top:14px">${[[0,'acNo'],[1,'acYes']].map(([v,k])=>`<button class="o" data-a="${a}" data-k="v" data-v="${v}" aria-pressed="${f.v===v}" ${busy?'disabled':''}>${t(k)}</button>`).join('')}</div>${f.v?`<fieldset><legend>${t('q5')}</legend><div class="chips">${ZONES.map(z=>`<button class="o" data-a="${a}" data-k="zone" data-v="${z}" aria-pressed="${f.zone==z}">${t(z)}</button>`).join('')}</div></fieldset>${f.zone=='other'?`<label class="f">${t('acW')}<input class="t" maxlength="60" data-ac="1" value="${esc(f.note||'')}"></label>`:''}<fieldset><legend>${t('acQ')}</legend><div class="rpe">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="o" data-a="${a}" data-k="n" data-v="${n}" aria-pressed="${f.n===n}">${n}</button>`).join('')}</div><div class="ends"><span>1</span><span>${t('pn10')}</span></div></fieldset>${f.n>=(data.pain_stop??5)?`<p class="card bad" role="alert">${t('acB')}</p>`:''}`:''}`;
const acheOk=f=>f.v===0||f.v===1&&f.zone&&f.n&&(f.zone!='other'||(f.note||'').trim()),acheSet=(f,k,v)=>{f[k]=k=='zone'?v:+v;if(k=='v'&&!f.v)f.zone=f.n=null};
const achePage=()=>{const f=P.ache,x=openA();if(f.ok)return `<div class="go"><div class="mid" role="status"><h2 style="text-align:center">${t('acT')}</h2><p style="text-align:center">${t(f.net?'acX':'acP')}</p><p style="text-align:center"><b>${t(f.none?'acN':f.zone=='other'?'acO':'acF')}</b></p></div><button class="main" data-a="${f.none?'okdone':'acgo'}">${t('cont')}</button></div>`;
  return page('',t('acH'),`<p>${t('acHP')}</p>${x.length?`<p class="card">${t('acK')} <b>${x.map(acheLn).join(' · ')}</b></p>`:''}${acheAsk(f,'acset')}${errs()}${f.v?`<button class="main" data-a="acsave" ${acheOk(f)&&!busy?'':'disabled'}>${busy?t('saving'):t('acS')}</button>`:''}`)};
app.addEventListener('input',e=>{if(!e.target.dataset?.ac)return;const f=P.ache||P.test;if(P.ache)f.note=e.target.value;else P.test.ache.note=e.target.value;const b=app.querySelector('[data-a=acsave],[data-a=tsave],[data-a=tnext]');if(b)b.disabled=!acheOk(P.ache||P.test.ache)});
// Si no hi ha connexió, es guarda al mòbil, s'aplica igual i s'envia quan torni
const qK=()=>'pf-ache-'+data.alias,queue=()=>{try{return JSON.parse(store.get(qK())||'[]')}catch{return []}};
async function acheSend(f,src){const x={zone:f.v?f.zone:null,n:f.v?f.n:null,note:f.v&&f.zone=='other'?f.note.trim():null,src,day:data.today,at:new Date().toISOString()};let ok=false;try{ok=!(await pl('ache',x)).error}catch{}
  if(!ok)store.set(qK(),JSON.stringify([...queue(),x]));data.aches=[...(data.aches||[]),{...x,...ok?{}:{q:1}}];if(ok&&!data.sim)await resync();else easeAll();return ok}
async function acheFlush(){const q=queue();if(!q.length||data.offline||data.sim)return;const l=[];for(const x of q)try{if((await pl('ache',x)).error=='late')continue}catch{l.push(x)}store.set(qK(),l.length?JSON.stringify(l):null);if(l.length<q.length)await resync()}
const afterAche=d=>{if(wellDue()){P.well={};P.wellGo=d;err='';return draw(true)}return begin(d)};
const wellDue=()=>data.config.wellness&&!data.offline&&!data.wellness.some(w=>w.day==data.today);
const teamDue=()=>data.config.team_load?data.team.filter(x=>!x.answered&&x.day<data.today&&gap(data.today,x.day)<=3).reverse():[];
// Joc: compta respostes, mai càrrega ni com de bé està. Els descansos del pla sumen sols.
const STEPS=[0,6,20,45,80,120];
function game(){
  const T=data.today,ok=s=>s.kind=='rest'||s.none?s.day<=T:!!s.log; // un dia suau sense resposta no trenca la ratxa
  const b=data.sessions.filter(ok).length+data.wellness.length+data.team.filter(x=>x.answered).length+Object.values((data.free||[]).reduce((a,f)=>{const m=monday(f.day);a[m]=Math.min(2,(a[m]||0)+1);return a},{})).reduce((a,n)=>a+n,0); // bàsquet pel seu compte: com a molt 2 per setmana, sense mirar els minuts
  let lv=0;while(lv<5&&b>=STEPS[lv+1])lv++;
  let st=0,w=monday(T);
  for(let i=0;i<30;i++,w=add(w,-7)){const x=data.sessions.filter(s=>s.day>=w&&s.day<=add(w,6));if(!x.length)continue;
    const bad=x.filter(s=>s.kind=='work'&&!ok(s)).length;if(i==0){if(!bad)st++;continue}if(bad<=1)st++;else break}
  return {b,lv,st,next:STEPS[lv+1]};
}
const balls=w=>`<div class="week">${[0,1,2,3,4,5,6].map(i=>{const d=add(w,i),s=ses(d),full=s&&(s.kind=='rest'||s.none?d<=data.today:s.log);return `<div><span>${esc(wd(d))}</span>${ball(`${full?'full':''} ${s?'':'none'} ${d==data.today?'now':''}`)}</div>`}).join('')}</div>`;
const header=(over,title,extra='')=>`<header class="top">${COURT}<div class="wrap"><div class="bar">${brand(esc(data.alias))}${langs()}</div>${over?`<p style="font-weight:600">${over}</p>`:''}<h1>${title}</h1>${extra}</div></header>`;
const facts=c=>`<div class="facts"><span>${isC(c)?cName(c):t('kS')}</span><span>${+c.minutes} ${t('min')}</span>${c.target?`<span>${t('effort')}: ${c.target.map(Number).join('-')}/10</span>`:''}</div>`;
const ICON={today:'<path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3 2"/>',week:'<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',me:'<path d="M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4 21c1-5 4-7 8-7s7 2 8 7"/>'};
const ptabs=()=>`<nav class="tabs">${['today','week','me'].map(k=>`<button data-a="tab" data-v="${k}" ${tab==k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t(k)}</button>`).join('')}</nav>`;
function player(){
  if(P.msg)return msgPage();
  if(P.go)return sessio();
  if(P.ok)return P.ok=='test'?testOk():done();
  if(P.test)return testPage();
  if(P.formDay)return logPage();
  if(P.ache)return achePage();
  if(P.well)return wellPage();
  if(P.teamDay)return teamPage();
  if(P.free)return freePage();
  if(P.pv)return prevPage();
  if(P.open)return detail();
  return (data.sim?`<div class="demo sim">${t('simB')}<button data-a="simoff">${t('simX')}</button></div>`:data.trial?trialBar():data.demo?`<div class="demo">${t('demo')}</div>`:'')+({today:pToday,week:pWeek,me:pMe}[tab]||pToday)()+ptabs();
}
const okNew=()=>!data.offline&&!data.ask&&!data.sim&&data.intake?.ok_at&&store.get('pf-okseen')!=data.intake.ok_at;
function todo(){
  const m=missing(),tm=teamDue();
  if(data.offline)return `<div class="card warn" role="status"><p>${t('off')}</p><button data-a="reload" style="margin-top:10px">${t('retry')}</button></div>`;
  return (okNew()?`<button class="need hot" data-a="okseen"><div>${t('wO')}<span>${t('wOP')}</span></div>→</button>`:'')+(unread()?`<button class="need hot" data-a="msgs"><div>${data.msgs.filter(m=>m.kind!='player'&&!m.seen_player).every(m=>m.kind=='pf')?esc(data.pf||'PF'):esc(data.physio)} ${t('mN')}<span>${t('mNP')}</span></div>→</button>`:'')+(data.pick&&data.dorsal==null?`<button class="need" data-a="tab" data-v="me"><div>${t('nN')}<span>${t('nNP')}</span></div>→</button>`:'')+(testDue()?`<button class="need hot" data-a="topen"><div>${t('aNeed')}<span>${t('aNeedP')}</span></div>→</button>`:'')
  +tm.map(x=>`<button class="need" data-a="team" data-v="${x.day}"><div>${x.kind=='match'?t('teamM'):t('team')}<span>${esc(fmt(x.day))}</span></div>→</button>`).join('')
  +m.map(s=>`<button class="need" data-a="form" data-v="${s.day}"><div>${t('miss')}: ${esc(lang=='en'?when(s.day):when(s.day).toLowerCase())}<span>${t('missP')}</span></div>→</button>`).join('');
}
const intro=()=>store.get('pf-intro')||data.sessions.some(s=>s.log)?'':`<div class="card"><h3>${t('iT')}</h3><ol>${[1,2,3].map(i=>`<li>${t('i'+i)}</li>`).join('')}</ol><button data-a="intro">${t('iB')}</button></div>`;
// L'endemà d'una sessió: com ha respost el cos. Un sol toc
const nextBox=()=>{const s=ses(add(data.today,-1)),l=s?.log;if(!l||l.status=='no'||data.offline||l.next_n!=null&&!P.nd)return '';const n=l.next_n,[a,b]=pLim();
  return `<section class="card" id="nd"><h3>${t('ndT')}</h3><p class="mut sm">${t('ndP')}</p><div class="rpe">${[...Array(11).keys()].map(i=>`<button class="o" data-a="next" data-v="${i}" aria-pressed="${n===i}" ${busy?'disabled':''}>${i}</button>`).join('')}</div>${n!=null?`<p class="${n>=b?'badc':'done'}" role="status">${t(n>=b?'nd2':n>a?'nd1':'nd0').replace('{a}',a)}${n>=b?` <button class="link" data-a="msgs">${t('wM')}</button>`:''}</p>`:''}${errs()}</section>`};
const painCard=()=>painHold()?`<div class="card bad"><h3>${t('painB')}</h3><p style="margin-top:4px">${t('painBP')}</p></div>`:'';
// Duresa: es demana 30 minuts després d'acabar. Sense avisos al mòbil, queda pendent i surt cada cop que torna a entrar
const rpeAt=l=>l.ended_at?Date.parse(l.ended_at)+(data.skew||0)+18e5:0,rpeNow=s=>s.day<data.today||!!s.log&&s.log.status!='no'&&Date.now()>=rpeAt(s.log),rpeDue=()=>data.offline||data.sim?[]:data.sessions.filter(s=>s.log&&s.log.status!='no'&&s.log.rpe==null&&gap(data.today,s.day)<=7);
const rpeLeft=s=>mmssc(Math.max(0,Math.ceil((rpeAt(s.log)-Date.now())/1000)));
const rpeBox=()=>rpeDue().map(s=>rpeNow(s)?`<section class="card hotc" id="rq"><h3>${s.day==data.today?t('rqT'):t('rqT2').replace('{d}',esc(fmt(s.day)))}</h3><p class="mut sm">${esc(sName(s))}</p><div class="rpe">${[...Array(11).keys()].map(n=>`<button class="o" data-a="rpe" data-d="${s.day}" data-v="${n}" ${busy?'disabled':''}>${n}</button>`).join('')}</div><div class="ends"><span>${t('e0')}</span><span>${t('e10')}</span></div>${errs()}</section>`:`<section class="card" id="rq"><h3>${t('rqT')}</h3><p>${t('rqW')} <b class="num" id="rqc" data-d="${s.day}" role="timer">${rpeLeft(s)}</b></p><p class="mut sm">${t('rqP')}</p>${data.trial?`<button class="link" data-a="rqskip" data-v="${s.day}">${t('rqK')}</button>`:''}</section>`).join('');
setInterval(()=>{const e=document.getElementById('rqc');if(!e||document.hidden)return;const s=ses(e.dataset.d);if(!s?.log)return;if(rpeNow(s)){if(!busy)draw()}else setTxt('rqc',rpeLeft(s))},1000);
function pToday(){
  const s=ses(data.today),nx=data.sessions.find(x=>x.day>data.today&&x.kind!='rest');
  const nxt=nx?`<section class="sec"><h2>${t('next')}</h2>${dayRow(nx)}</section>`:'';
  if(!s)return header(esc(fmt(data.today)),t('none'))+`<main class="wrap">${painCard()}${rpeBox()}${acheCard(s)}${waitBox()}${intro()}${nextBox()}${todo()}${prevBox()}${nxt||`<p>${t('noneP')}</p>`}${freeBox()}${pinAsk()}</main>`;
  const c=s.content;
  if(s.kind=='rest')return header(esc(fmt(data.today)),t('restT'))+`<main class="wrap"><p>${c.note?L(c.note):t('restP')}</p>${painCard()}${rpeBox()}${waitBox()}${nextBox()}${todo()}${prevBox()}${nxt}${freeBox()}${pinAsk()}</main>`;
  const prog=store.get('pf-go-'+data.alias+s.day);
  return header(esc(fmt(data.today)),esc(sName(s)),facts(c)+(s.log||s.sent?`<p style="margin-top:16px;font-weight:600">✓ ${t('logged')}</p>`:s.none?'':`<button class="main" data-a="go" data-v="${s.day}">${prog?t('resume'):t('start')}</button>`))
  +`<main class="wrap">${painCard()}${rpeBox()}${acheCard(s)}${waitBox()}${intro()}${nextBox()}${s.log?summary(s):''}${todo()}<div class="sec"></div>${s.lite?`<p class="card warn">${t('lite')}</p>`:''}${s.none?'':briefC(c)+body(c)}${extra(s)}<p class="card">${t('stop')}</p>${data.physio&&data.consent&&!data.offline?`<button class="link" data-a="msgs">? ${t('dbB')}</button>`:''}${s.log||data.offline?'':`<button class="main" data-a="form" data-v="${s.day}">${t('log')}</button>`}${prevBox()}${nxt}${freeBox()}${pinAsk()}</main>`;
}
const summary=s=>{const l=s.log;return `<div class="card"><b>${t(l.status)}</b>${l.sets?` · ${+l.sets.d} ${t('gof')} ${+l.sets.t} ${t('xSets')}`:''}${l.status=='no'?'':` · ${l.rpe!=null?`${t('q2').split(' ')[0]} ${+l.rpe}`:t('rqS')} · ${+l.minutes} ${t('min')}`} · ${l.pain?`<span class="badc">${t('p'+l.pain)}${l.pain_n!=null?` ${+l.pain_n}/10`:''}: ${t(l.zone)}</span>`:t('q4').replace(/[¿?]/g,'')+': '+t('p0').toLowerCase()}<br>${l.sets?.r?.length?`<details><summary>${t('hvD')}</summary>${setList(l.sets.r,t('hvT'))}</details>`:''}${gap(data.today,s.day)<=7?`<button class="link" data-a="form" data-v="${s.day}">${t('edit')}</button>`:''}</div>`};
const dayRow=s=>{const st=s.kind=='rest'?'':s.log?`<span class="okc">✓ ${t('logged')}</span>`:s.day<data.today?`<span class="mut">${t('miss')}</span>`:'';
  return `<button class="day" data-a="open" data-v="${s.day}"><i class="k-${isC(s.content)?'cardio':esc(s.kind)}"></i><span><span class="num">${dt(s.day).getDate()}</span><br><span class="mut sm">${esc(wd(s.day))}</span></span><span><b>${esc(sName(s))}</b><span class="mut sm">${s.kind=='rest'?'':`${sName(s)==kindOf(s)?'':kindOf(s)+' · '}${+s.content.minutes} ${t('min')}`}</span></span><span class="sm">${st}</span></button>`};
function pWeek(){
  const w=add(monday(data.today),7*P.off),x=data.sessions.filter(s=>s.day>=w&&s.day<=add(w,6));
  const tm=data.team.filter(d=>d.day>=w&&d.day<=add(w,6)),pn=(data.plan||[]).filter(s=>s.day>=w&&s.day<=add(w,6)&&!x.some(y=>y.day==s.day));
  return header('',P.off==0?t('week'):P.off<0?t('hist'):t('nextw'),`<p style="font-weight:600">${esc(dm(w))} – ${esc(dm(add(w,6)))}</p>${balls(w)}`)
  +`<main class="wrap"><div class="nav"><button data-a="off" data-v="-1" aria-label="${t('hist')}" ${w<=APP0?'disabled':''}>←</button><button data-a="off" data-v="1" aria-label="${t('nextw')}" ${P.off>=1?'disabled':''}>→</button></div>${[...x.map(s=>[s.day,dayRow(s)]),...pn.map(s=>[s.day,`<div class="day"><i class="k-${s.k=='c'?'cardio':'work'}"></i><span><span class="num">${dt(s.day).getDate()}</span><br><span class="mut sm">${esc(wd(s.day))}</span></span><span><b>${t(s.k=='c'?'kE':'kS')}</b><span class="mut sm">${+s.minutes} ${t('min')}</span></span><span class="sm mut">${t('wL')}</span></div>`])].sort((a,b)=>a[0]<b[0]?-1:1).map(y=>y[1]).join('')||`<p>${t('noneP')}</p>`}${data.config.team_load&&tm.length?`<section class="sec"><h2>${t('training')}</h2>${tm.map(d=>`<div class="sw"><span>${esc(fmt(d.day))}${d.kind=='match'?' · '+t('match'):''}</span><span>${d.answered?`${t('q2').split(' ')[0]} ${+d.rpe}`:''}</span></div>`).join('')}</section>`:''}</main>`;
}
// Tria de l'activitat del cardio, i el cardio opcional dels dies de força
const modes=c=>{const ks=c.ks||Object.keys(c.by||{});return isC(c)&&ks.length>1?`<div class="card"><b>${t('hM')}</b><div class="chips" style="margin-top:10px">${ks.map(k=>`<button class="o" data-a="mode" data-v="${k}" aria-pressed="${c.mode==k}">${t(MODE[k])}</button>`).join('')}</div></div>`:''};
// Resum del cardio: abans, la part forta i després
const hiit=c=>{const p=c.p||c.plan,y=c.by[c.mode];if(!y)return `<p class="card warn">Falta decidir quina activitat pot fer.</p>`;const m=k=>L(mmss(k)),line=x=>`<li><b>${L(x.name)}</b>${L(x.dose)?` · ${L(x.dose)}`:''}${L(x.cue)&&!x.prev?`<br><span class="mut sm">${L(x.cue)}</span>`:''}</li>`,k=c.blocks.findIndex(b=>b.items.some(x=>x.hard)),e=c.blocks.map((b,i)=>b.items.some(x=>x.hard)?i:-1).filter(i=>i>=0).at(-1),a=c.blocks.slice(0,k).flatMap(b=>b.items),z=c.blocks.slice(e+1).flatMap(b=>b.items),d=D[lang],tot=p.hard?p.reps*(p.hard+p.easy):0;
  if(c.hwait)return `<p class="card">${t('hq0')}</p>`;const wk=p.walk&&y.walk?p.walk.filter(n=>n<=p.reps):[],jg=wk.length?[...Array(+p.reps).keys()].map(n=>n+1).filter(n=>!wk.includes(n)):[],rs=(l,x)=>l.length?`<p><b>${t('hWr').replace('{l}',l.join(', '))}:</b> ${L(x)}</p>`:'';
  return `${c.hwhy?`<p class="card">${t(c.hwhy).replace('{r}',+c.hr)}</p>`:''}${c.hn?`<section class="sec"><h2>${t('hA')}</h2><p class="mut sm">${t('hBe')}</p><ol class="hl">${a.map(line).join('')}</ol></section>`:''}<div class="hi"><div><span class="num">${+c.minutes}</span>${t('min')} ${t('hT').toLowerCase()}</div><p>${p.tx?`<b>${t('hLt').replace('{r}',+p.reps)}</b> ${L(p.tx)}`:p.hard?t('hPt').replace('{r}',+p.reps).replace('{t}',poolN(d,p.hard+p.easy)).replace('{x}',L(poolT(p))).replace('{n}',poolN(d,tot)):`${p.sets>1?`<b>${+p.sets} ${t('hX')}</b><br>`:''}${t('hR').replace('{n}',+p.reps).replace('{a}',m(p.on)).replace('{b}',m(p.off))}`}</p></div>${p.tx?'':`<p><b>${t('hF')}</b> ${L(y.on)}</p>${wk.length?rs(jg,y.off)+rs(wk,y.walk):`<p><b>${t('hS')}:</b> ${L(y.off)}</p>`}`}${c.hn?`<section class="sec"><h2>${t('hC')}</h2><ol class="hl">${z.map(line).join('')}</ol></section>`:''}`};
const body=c=>isC(c)?modes(c)+hiit(c)+'':blocks(c);
const extra=s=>s.extra?`<details class="card"><summary><b>${t('hO')} · ${+s.extra.minutes} ${t('min')}</b></summary><p style="margin:8px 0">${t('hOp')}</p>${modes(s.extra)}${hiit(s.extra)}${s.day==data.today&&!data.offline?`<button data-a="gox" data-v="${s.day}">${t('start')}</button>`:''}</details>`:'';
function detail(){
  const s=ses(P.open),c=s.content;
  return header(esc(when(s.day)),esc(sName(s)),s.kind=='rest'?'':facts(c))+`<main class="wrap"><button class="link" data-a="back">← ${t('back1')}</button>${s.log?summary(s):''}${s.kind=='rest'?`<p>${c.note?L(c.note):t('restP')}</p>`:(s.lite?`<p class="card warn">${t('lite')}</p>`:'')+(s.none?acheCard(s):briefC(c)+body(c))+extra(s)+`<p class="card">${t('stop')}</p>${data.physio&&data.consent&&!data.offline?`<button class="link" data-a="msgs">? ${t('dbB')}</button>`:''}`+(s.log?'':s.day>data.today?`<p class="sec">${t('early')}</p>`:gap(data.today,s.day)>7?`<p class="sec">${t('late')}</p>`:`<button class="main" data-a="form" data-v="${s.day}">${t('log')}</button>`)}</main>`;
}
// Què treballa: surt de les etiquetes dels exercicis del seu pla d'aquests 7 dies
const FOCUS={ca:{legs:'Cames',post:'Isquios i gluti',hip:'Gluti i maluc',add:'Adductors',core:'Core',ankle:'Turmell i bessó',foot:'Peu',shoulder:'Espatlla',upper:'Tren superior',mob:'Mobilitat',power:'Potència'},es:{legs:'Piernas',post:'Isquios y glúteo',hip:'Glúteo y cadera',add:'Aductores',core:'Core',ankle:'Tobillo y gemelo',foot:'Pie',shoulder:'Hombro',upper:'Tren superior',mob:'Movilidad',power:'Potencia'},en:{legs:'Legs',post:'Hamstrings and glutes',hip:'Glutes and hips',add:'Adductors',core:'Core',ankle:'Ankle and calf',foot:'Foot',shoulder:'Shoulder',upper:'Upper body',mob:'Mobility',power:'Power'}};
const TAG={quad:'legs',strength:'legs',knee:'legs',posterior:'post',hip:'hip',glute:'hip',adductor:'add',core:'core',ankle:'ankle',calf:'ankle',foot:'foot',shoulder:'shoulder',upper:'upper',mobility:'mob',power:'power'};
// Una zona per exercici: la primera etiqueta que diu una part del cos
function focusOf(list){const n={};list.forEach(s=>(s.content.blocks||[]).forEach(b=>b.items.forEach(x=>{const k=TAG[(x.tags||[]).find(g=>TAG[g]&&g!='strength')||(x.tags||[]).find(g=>TAG[g])];if(k)n[k]=(n[k]||0)+Math.max(1,+b.rounds||1)})));return Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,4)}
function focusBox(){const f=focusOf(data.sessions.filter(s=>s.day>=data.today&&gap(s.day,data.today)<7));if(!f.length)return '';
  return `<section class="sec"><h2>${t('focus')}</h2><p class="mut sm">${t('focusP')}</p>${f.map(([k,n])=>`<div class="fo"><b>${FOCUS[lang][k]}</b><div><i style="width:${n/f[0][1]*100}%"></i></div></div>`).join('')}</section>`}
const meName=()=>`<span class="meh">${esc(data.alias)}${jersey({dorsal:P.num??data.dorsal})}</span>`;
// Només per a qui encara no té el dorsal fix: el tria i el pot canviar
const numBox=()=>data.pick&&!data.offline?`<section class="sec" id="num"><h2>${t('nT')}</h2><p>${t('nP')}</p>${data.taken?.length?`<p class="mut sm" style="margin-top:4px">${t('nX')}: ${data.taken.map(Number).join(', ')}</p>`:''}<div class="num2"><input class="t" id="dorsal" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${t('nT')}" value="${esc(P.num??data.dorsal??'')}"><button class="main" data-a="num" ${busy?'disabled':''}>${t('nS')}</button></div>${P.numErr?`<p class="err" role="alert">${esc(P.numErr)}</p>`:P.numOk?`<p class="done" role="status">${t('upd')}</p>`:''}</section>`:'';
app.addEventListener('input',e=>{if(e.target.id!='dorsal')return;e.target.value=e.target.value.replace(/\D/g,'');P.num=e.target.value;P.numOk=false;const n=app.querySelector('.meh .n');if(n)n.textContent=P.num==''?'':+P.num});
app.addEventListener('keydown',e=>{if(e.target.id=='dorsal'&&e.key=='Enter')app.querySelector('[data-a=num]').click()});
// Conversa amb fisioteràpia
const unread=()=>data.offline?0:(data.msgs||[]).filter(m=>m.kind!='player'&&!m.seen_player).length;
// A qui va el missatge: a tots dos, o només a un. Qui no el rep no el pot veure
const TO=['both','physio','pf'],toOf=()=>TO.includes(M.to)?M.to:'both',toName=k=>k=='both'?`${data.physio} ${t('mAnd')} ${data.pf}`:data[k];
const toRow=()=>data.pf?`<div class="chips to" role="group" aria-label="${t('mTo')}">${TO.map(k=>`<button class="o" data-a="mto" data-v="${k}" aria-pressed="${toOf()==k}">${k=='both'?'':t('mOnly')+' '}${esc(toName(k))}</button>`).join('')}</div><p class="mut sm">${toOf()=='both'?t('mP'):t('mP1').replace('{n}',esc(toName(toOf())))}</p>`:`<p class="mut sm">${t('mP')}</p>`;
const msgSend=(k,pre='')=>sendBox(k,()=>pl('msg',{body:(pre+(M[k]||'').trim()).slice(0,600),to:toOf()}),{body:(pre+(M[k]||'').trim()).slice(0,600),kind:'player',dest:toOf()});
const msgBox=h=>data.physio&&!data.offline?`<section class="sec" id="msg">${h===0?'':`<h2>${t('wM')}</h2>`}${thread(data.msgs||[],m=>m.kind=='player',m=>m.kind=='player'?t('me1')+(TO.indexOf(m.dest)>0&&data[m.dest]?` · ${t('mOnly').toLowerCase()} ${data[m.dest]}`:''):m.kind=='pf'?data.pf||'PF':data.physio)}${data.consent?`<b class="f">${t('mTo')}</b>${toRow()}${writeBox('p',t('mH'),'msg',t('mS'))}`:''}</section>`:'';
const msgPage=()=>header('',t('wM'))+`<main class="wrap"><button class="link" data-a="back">← ${t('back1')}</button>${msgBox(0)}</main>`;
async function readMsgs(){if(!unread())return;const x=data.msgs.filter(m=>m.kind!='player'&&!m.seen_player);try{if((await pl('seen'))?.ok)x.forEach(m=>m.seen_player=true)}catch{}}
// PIN propi: per entrar des del vestidor sense l'enllaç
const pinCan=()=>data.consent&&!data.trial&&!data.demo&&!data.sim&&!data.offline&&data.pin!=null;
const pinBox=()=>pinCan()?`<section class="sec" id="mypins"><h2>${t('pT')}</h2><p>${t('pP')}</p>${data.pin?`<p class="mut sm">${t('pHas')}</p>`:''}<form id="mypin"><label class="f">${t('vPin')}<input class="t code" id="mypinv" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label>${M.pin?`<p class="${M.pin=='ok'?'done':'err'}" role="status">${M.pin=='ok'?t('pOk'):esc(M.pin)}</p>`:''}<button class="main" ${busy?'disabled':''}>${t('pS')}</button></form></section>`:'';
const pinAsk=()=>pinCan()&&data.intake&&!data.pin?`<button class="simb sec" data-a="pingo"><span>${ball()}</span><span><b>${t('pC')}</b><small>${t('pCP')}</small></span>→</button>`:'';
async function pinSave(){if(busy)return;const pin=document.getElementById('mypinv').value.trim();M.pin=null;let r;if(!/^\d{6}$/.test(pin)){M.pin=t('pW');return draw()}busy=true;try{r=await pl('pin',{pin})}catch{}busy=false;if(r?.ok){data.pin=true;phone.save(data)}M.pin=r?.ok?'ok':r?.error=='weak'?t('pW'):t('net');draw()}
function pMe(){
  const g=game(),pc=g.next?Math.round((g.b-STEPS[g.lv])/(g.next-STEPS[g.lv])*100):100,tw=data.teamweek;
  return (data.config.game&&!data.offline?header('',meName(),`<div class="lvl sb" style="margin-top:12px"><span class="num">${g.b}</span><div><b>${D[lang].L[g.lv]} · ${t('baskets')}</b><div class="track"><i style="width:${pc}%"></i></div>${g.next?`${g.next-g.b} ${t('toNext')} ${D[lang].L2[g.lv+1]}`:''}</div></div>${balls(monday(data.today))}`):header('',meName()))
  +`<main class="wrap">${data.offline?todo():''}${data.config.game&&!data.offline?`<div class="three"><div><span class="num">${g.st}</span>${t('streak')}</div>${tw?`<div style="grid-column:span 2"><span class="num">${+tw.done}/${+tw.total}</span>${t('teamG')}</div>`:''}</div>${tw?`<p class="mut sm" style="margin-top:8px">${+tw.done}/${+tw.total} ${t('teamGP')}</p>`:''}`:''}
  ${numBox()}${daysBox()}${pinBox()}${msgBox()}${focusBox()}${data.config.game&&!data.offline?`<details class="sec"><summary><b>${t('game')}</b></summary><ul>${[1,2,3,4,5].map(i=>`<li>${t('g'+i)}</li>`).join('')}</ul></details>`:''}
  ${data.wellness.length?`<section class="sec"><h2>${t('mywell')}</h2><table><tr><th></th>${WELL.map(k=>`<th>${t(k)}</th>`).join('')}</tr>${data.wellness.slice(-6).reverse().map(w=>`<tr><td>${esc(dm(w.day))}</td>${WELL.map(k=>`<td>${+w[k]}</td>`).join('')}</tr>`).join('')}</table></section>`:''}
  <section class="sec thr"><div><h2>${t('thT')}</h2><p class="mut sm">${t('thP')}</p></div>${kitSw()}</section>
  <section class="sec"><h2>${t('homeT')}</h2><p>${t('homeP')}</p></section>
  <section class="sec"><h2>${t('data')}</h2>${data.consent?`<ul>${[1,2,3,4].map(i=>`<li>${t('c'+i)}</li>`).join('')}</ul>${errs()}<button class="link" data-a="erase" ${busy?'disabled':''}>${t(P.sure?'del2':'del')}</button><br>`:consent()}<button class="link" data-a="out">${t('out')}</button></section></main>`;
}
const consent=()=>`<div class="card"><p>${t('cS')}</p><p><b>${t('cS2')}</b></p>${errs()}<button class="main" data-a="yes" ${busy?'disabled':''}>${t('cY')}</button><details><summary>${t('cM')}</summary><ul>${[1,2,3,4].map(i=>`<li>${t('c'+i)}</li>`).join('')}</ul></details></div>`;
const page=(over,title,body)=>header(over,title)+`<main class="wrap"><button class="link" data-a="back">← ${t('back1')}</button>${data.consent?body:consent()}</main>`;
const o=(f,k,v,label)=>`<button class="o" data-a="set" data-f="${f}" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String((f=='w'?P.well:P.form)[k])===String(v)}">${label}</button>`;
const rpeRow=f=>`<div class="rpe">${[...Array(11).keys()].map(v=>o(f,'rpe',v,v)).join('')}</div><div class="ends"><span>${t('e0')}</span><span>${t('e10')}</span></div>`;
const saveBtn=(a,on)=>`${errs()}<button class="main" data-a="${a}" ${on&&!busy?'':'disabled'}>${busy?t('saving'):t('save')}</button>`;
const rpeIn=()=>!!data.sim||rpeNow(ses(P.formDay)),ready=f=>f.status&&f.pain!=null&&(f.status=='no'||f.rpe!=null||!rpeIn())&&(!f.pain||f.zone);
function logPage(){
  const s=ses(P.formDay),f=P.form;
  return page(esc(when(s.day)),t('how'),`${f.sets?`<p class="card"><b>${+f.sets.d} ${t('gof')} ${+f.sets.t} ${t('xSets')}</b></p>${f.sets.r?.length?`<details><summary>${t('hvD')}</summary>${setList(f.sets.r,t('hvT'))}</details>`:''}`:''}
  <fieldset><legend>${t('q1')}</legend><div class="opt">${['done','part','no'].map(v=>o('l','status',v,t(v))).join('')}</div></fieldset>
  ${f.status&&f.status!='no'?`${rpeIn()?`<fieldset><legend>${t('q2')}</legend>${rpeRow('l')}</fieldset>`:`<p class="card">${t('rqL')}</p>`}
  ${f.auto?`<p class="card">${t('q3')}: <b>${+f.minutes}</b> <span class="mut sm">${t('q3C')}</span> <button class="link" data-a="minfix">${t('q3F')}</button></p>`:`<fieldset><legend>${t('q3')}</legend><div class="step"><button class="o" data-a="min" data-v="-5" aria-label="-5">−</button><output>${+f.minutes} ${t('min')}</output><button class="o" data-a="min" data-v="5" aria-label="+5">+</button></div></fieldset>`}`:''}
  <fieldset><legend>${t('q4')}</legend><div class="rpe">${[...Array(11).keys()].map(v=>o('l','pain_n',v,v)).join('')}</div><div class="ends"><span>${t('pn0')}</span><span>${t('pn10')}</span></div></fieldset>
  ${f.pain?`<fieldset><legend>${t('q5')}</legend><div class="chips">${ZONES.map(v=>o('l','zone',v,t(v))).join('')}</div></fieldset><div class="card ${f.pain==2?'bad':f.pain_n>pLim()[0]?'warn':''}" role="alert">${f.pain==2?`<b>${t('painT')}</b> ${t('painP')}`:f.pain_n>pLim()[0]?painTx(1):t('kNoted')}</div>`:''}
  ${f.status&&f.status!='no'&&!isC(s.content)?`<fieldset><legend>${t('q6')}</legend><p class="mut sm" style="margin:-6px 0 8px">${t('opt')}</p><div class="chips">${[...new Map(s.content.blocks.filter(b=>!b.mob&&!b.one).flatMap(b=>b.items).filter(x=>x.pat!='mob').map(x=>[x.ex||x.name.ca,x])).entries()].map(([k,x])=>o('l','hardest',k,L(x.name))).join('')}</div></fieldset>`:''}
  <label class="f">${t('qN')} <span class="mut sm">${t('opt').split('.')[0]}</span><textarea class="t" rows="3" maxlength="500" data-fn="1">${esc(f.note||'')}</textarea></label>
  ${saveBtn('save',ready(f))}`);
}
const wellPage=()=>page('',t('well'),`<p>${t('wellP')}</p>${WELL.map(k=>`<fieldset><legend>${t(k)}</legend><div class="opt">${[1,2,3,4].map(v=>o('w',k,v,v)).join('')}</div><div class="ends"><span>${t(k+1)}</span><span>${t(k+4)}</span></div></fieldset>`).join('')}${saveBtn('savewell',WELL.every(k=>P.well[k]))}`)+`<div class="wrap"><button class="link" data-a="wellskip">${t('wellS')}</button></div>`;
// Bàsquet pel seu compte: compta com a cardio extensiu, a part del pla. Només si l'staff li ha obert la pista
const mainEx=c=>(c?.blocks||[]).filter(b=>!b.mob&&!b.one).flatMap(b=>b.items.map(x=>x.ex));
// A casa: cada exercici de gimnàs passa al seu recanvi de casa, o al primer permès que no surti avui ni a la força anterior (prev). Mai omple un forat repetint-ne un: si no en queda cap, ho diu
const atHome=(s,i,prev=[])=>{const pl=i?.at_day?.[s.day],c=s.content;if(pl!='home'||!c?.blocks||isC(c))return;
  const hOf=x=>{const h0=data.home_map?.[x.ex];return h0&&!i.gear?.includes('band')&&h0.no_band||h0},stay=x=>!hOf(x)?.skip&&!(hOf(x)&&LIB[hOf(x).ex])&&(!x.places||x.places.includes(pl)),uA=c.blocks.filter(b=>b.one).flatMap(b=>b.items.filter(stay).map(x=>x.ex)),uM=c.blocks.filter(b=>!b.one&&!b.mob).flatMap(b=>b.items.filter(stay).map(x=>x.ex));
  c.blocks.forEach(b=>{const used=b.one?uA:uM;if(b.variants)b.variants=b.variants.filter(k=>(!LIB[k]?.places||LIB[k].places.includes(pl))&&(i.gear?.includes('band')||!/^Goma(?! o el pes)/.test(LIB[k]?.gear?.ca||'')));if(b.one&&b.choose!==false&&!i.gear?.includes('band')){const y=b.items.filter(x=>hOf(x)||!/^Goma(?! o el pes)/.test((x.gear||LIB[x.ex]?.gear)?.ca||''));if(y.length>1)b.items=y}b.items=b.items.map(x=>{if(stay(x))return x;const hm=hOf(x);c.home=true;if(hm?.skip)return null;
    const op=(data.swap_map?.[x.ex]||[]).filter(k=>LIB[k]&&(!LIB[k].places||LIB[k].places.includes(pl))&&!used.includes(k)),nw=op.find(k=>!prev.includes(k));
    if(hm&&LIB[hm.ex]&&!used.includes(hm.ex)&&(b.one||!prev.includes(hm.ex)||!nw)){used.push(hm.ex);return holdTx({...LIB[hm.ex],...hm,secs:hm.secs??null,sides:!!hm.sides,effort:hm.effort||null,hm:1,mv:/^iso-|^planxa$|^planxa-costat$|^hollow|^farmer/.test(hm.ex)?undefined:1})}
    if(!nw)return {...x,none:true};used.push(nw);const {from,...y}=swapped(x,{to:nw});return y}).filter(x=>x&&!(b.one&&x.none))});c.blocks=c.blocks.filter(b=>b.mob||b.items.length)};
const briefC=c=>{if(isC(c))return '';const gear=[...new Set(c.blocks.flatMap(b=>b.opt?[]:b.items.filter(x=>x.gear&&!x.none).map(x=>L(x.gear))))],w=c.home?t('gHome'):c.blocks.some(b=>b.items.some(x=>x.load&&!x.secs&&x.pat!='core'))?t('gWe'):'';
  return `<section class="bri"><h2>${t('gB')}</h2><ol>${c.blocks.map(b=>`<li><b>${L(b.title)}</b><span>${b.rounds>1?`${+b.rounds} ${t('rounds')}`:''}${b.opt?` ${t('bOpt')}`:''}</span></li>`).join('')}</ol>${c.home?`<p>${t('gAt')}</p>`:''}${gear.length?`<p><b>${t('gG')}:</b> ${gear.join(' · ')}</p>`:''}${w?`<h3>${t('gW')}</h3><p><b>${w}</b>${c.home?'':' '+t('gW2')}</p>`:''}</section>`};
// Preventius com a extra, qualsevol dia. Compten els dies: els de les sessions fetes i els fets a part
const hasPv=s=>isC(s.content)?!!s.log?.sets?.pv:(s.content.blocks||[]).some(b=>b.pv);
const prevBox=()=>{if(!data.prevC||data.offline||painHold())return '';const T=data.today,w=monday(T),mine=data.prevs||[],ds=new Set([...mine.map(x=>x.day),...data.sessions.filter(s=>s.log&&s.log.status!='no'&&hasPv(s)).map(s=>s.day)].filter(d=>d>=w)),s=ses(T),done=ds.has(T),inS=!done&&s&&!s.log&&hasPv(s);
  return `<section class="sec pvb"><h2>${L(data.prevC.blocks[0].title)}</h2><p>${t('pvP')}</p><p class="sm"><b>${t('pvW').replace('{n}',ds.size)}</b></p>${done?`<p class="okc">✓ ${t('pvD')}</p>`:inS?`<p class="mut">${t('pvS')}</p>`:`<button data-a="gopv">${t('pvB')}</button>`}</section>`};
const openPrev=n=>{P.pv=data.today;P.form={pain_n:n,pain:n==null?null:painOf({pain_n:n})};err='';return draw(true)};
const prevPage=()=>{const f=P.form;return page('',L(data.prevC.blocks[0].title),`<fieldset><legend>${t('pvQ')}</legend><div class="rpe">${[...Array(11).keys()].map(v=>o('l','pain_n',v,v)).join('')}</div><div class="ends"><span>${t('pn0')}</span><span>${t('pn10')}</span></div></fieldset>${f.pain_n!=null?`<p class="card ${f.pain==2?'bad':''}" role="status">${painTx(f.pain_n>=pLim(PVX)[1]?2:f.pain_n>pLim(PVX)[0]?1:0,PVX)}</p>`:''}${saveBtn('saveprev',f.pain_n!=null)}`)},PVX={ex:'pauta-fisio'};
const freeOn=()=>data.court_ok&&!data.offline&&!painHold(),freeOf=d=>(data.free||[]).find(f=>f.day==d);
const freeBox=()=>{if(!freeOn())return '';const w=monday(data.today),x=(data.free||[]).filter(f=>f.day>=w);return `<section class="sec pist"><h2>${t('frT')}</h2><p>${t('frP')}</p>${x.map(f=>`<button class="day" data-a="free" data-v="${f.day}"><i class="k-cardio"></i><span><span class="num">${dt(f.day).getDate()}</span><br><span class="mut sm">${esc(wd(f.day))}</span></span><span><b>${t(f.who=='solo'?'frS':'frG')}</b><span class="mut sm">${+f.minutes} ${t('min')}</span></span><span class="sm">${t('edit')}</span></button>`).join('')}<button data-a="free" data-v="${data.today}">${t('frB')}</button></section>`};
const freePage=()=>{const f=P.form;return page('',t('frT'),`<p>${t('frP2')}</p><fieldset><legend>${t('frD')}</legend><div class="chips">${[0,1,2,3,4,5,6,7].map(i=>{const d=add(data.today,-i);return `<button class="o" data-a="free" data-v="${d}" aria-pressed="${P.free==d}">${i<2?esc(when(d)):esc(wd(d))+' '+dt(d).getDate()}</button>`}).join('')}</div></fieldset>
  <fieldset><legend>${t('frW')}</legend><div class="opt two">${o('l','who','solo',t('frS1'))}${o('l','who','group',t('frG1'))}</div></fieldset>
  <fieldset><legend>${t('q3')}</legend><div class="step"><button class="o" data-a="min" data-v="-5" aria-label="-5">−</button><output>${+f.minutes} ${t('min')}</output><button class="o" data-a="min" data-v="5" aria-label="+5">+</button></div></fieldset>
  <fieldset><legend>${t('q2')}</legend>${rpeRow('l')}</fieldset>${saveBtn('savefree',f.who&&f.rpe!=null)}${freeOf(P.free)?`<button class="link" data-a="delfree" ${busy?'disabled':''}>${t('frX')}</button>`:''}`)};
const teamPage=()=>{const x=data.team.find(x=>x.day==P.teamDay);return page(esc(fmt(x.day)),x.kind=='match'?t('teamM'):t('team'),`<fieldset><legend>${t('teamP')}</legend>${rpeRow('t')}</fieldset>${saveBtn('saveteam',P.form.rpe!=null)}`)};
const done=()=>`<div class="go"><div class="mid" role="status">${P.ok=='pain'?'':`<svg class="shot" viewBox="0 0 180 170" aria-hidden="true"><path d="M150 10V95H158M150 40H172V88"/><circle class="b" cx="122" cy="60" r="14"/><path d="M98 82H148M102 82L110 116H136L144 82M110 116L128 82M136 116L116 82"/></svg>`}<h2 style="text-align:center">${P.ok=='pain'?t('painT'):P.ok=='upd'?t('logged'):t('okT')}</h2><p style="text-align:center">${t({free:'okFree',pain:'okPain',no:'okNo',upd:'upd',rq:'okR'}[P.ok]||'okP')}</p>${(n=>n?`<div class="card" style="width:100%"><p class="mut sm">${t('next')}</p><b>${esc(fmt(n.day))}</b><br>${esc(sName(n))}${sName(n)==kindOf(n)?'':' · '+kindOf(n)} · ${+n.content.minutes} ${t('min')}</div>`:'')(data.sessions.find(x=>x.day>data.today&&x.kind!='rest'&&!x.log))}</div><button class="main" data-a="okdone">${t('cont')}</button></div>`;

const blank=s=>({status:null,rpe:null,minutes:s.content.minutes,pain:null,pain_n:null,zone:null,hardest:null,sets:null,pain_flag:null,note:'',notes:null,swaps:null});
const openForm=(day,pre)=>{const s=ses(day);P.formDay=day;let d={};try{d=JSON.parse(store.get('pf-draft-'+day))||{}}catch{}P.form={...(s.log||blank(s)),...(s.log?{}:d),...pre};P.form.pain_flag=P.form.pain_flag?1:null;err=''};
const closeAll=()=>{P.num=null;P.numErr='';P.numOk=false;P.open=P.formDay=P.form=P.ache=P.well=P.wellGo=P.test=P.teamDay=P.free=P.fromGo=P.pv=null;P.msg=false;err='';P.sure=false};
// A la demo de l'staff no s'envia ni es desa res
const pl=(action,p={})=>data.sim?Promise.resolve({ok:true}):rpc('pf2_player',{p_action:action,p});
async function playerAct(a,v,b){
  if(a!='erase')P.sure=false;
  if(a=='intro'){store.set('pf-intro','1');return draw()}
  if(a=='pingo'){tab='me';closeAll();M.pin=null;draw(true);document.getElementById('mypins')?.scrollIntoView();return}
  if(a=='tab'){tab=v;closeAll();P.off=0;M.ok=M.err=M.pin=null;draw(true);if(v=='me')readMsgs();return}
  if(a=='off'){P.off+=+v;return draw()}
  if(a=='open'){P.open=v;return draw(true)}
  if(a=='back'){if(P.msg){P.msg=false;M.ok=M.err=null;return draw(P.msgY||0)}if(P.formDay&&P.fromGo==P.formDay){const d=P.fromGo;closeAll();return begin(d)}if(P.formDay&&P.open){P.formDay=P.form=null;err=''}else closeAll();return draw(true)}
  if(a=='form'){openForm(v);return draw(true)}
  if(a=='wellskip'){const d=P.wellGo;closeAll();return begin(d)}
  if(a=='team'){P.teamDay=v;P.form={rpe:null};err='';return draw(true)}
  if(a=='simoff')return simOff();
  if(['trok','trnext','trend'].includes(a))return trialAct(a);
  if(a=='msgs'){P.msgY=yNow();P.msg=true;M.ok=M.err=null;draw(true);return readMsgs()}
  if(a=='mto'){M.to=v;draw();return app.querySelector(`[data-a=mto][data-v=${v}]`)?.focus({preventScroll:true})}
  if(a=='msg')return msgSend('p');
  if(a=='num'){const n=String(P.num??data.dorsal??'');P.numOk=false;P.numErr='';if(!/^\d{1,2}$/.test(n))P.numErr=t('num');else if(data.taken?.includes(+n))P.numErr=t('taken');else if(await act(()=>pl('dorsal',{n:+n}))){data.dorsal=+n;P.num=null;P.numOk=true;phone.save(data)}else{P.numErr=err;err=''}return draw()}
  if(a=='set'){const f=b.dataset.f=='w'?P.well:P.form,k=b.dataset.k,n=/^\d+$/.test(v)?+v:v;f[k]=(k=='hardest'||k=='pain_flag')&&f[k]===n?null:n;if(k=='pain_n'||k=='pain_flag'){f.pain=painOf(f);if(!f.pain)f.zone=null}err='';draw();return app.querySelector(`[data-k="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true})}
  if(a=='minfix'){P.form.auto=0;return draw()}
  if(a=='min'){P.form.minutes=Math.min(180,Math.max(5,+P.form.minutes+ +v));return draw()}
  if(a=='yes'){if(await act(()=>pl('consent')))data.consent=true;return draw()}
  if(a=='save'){const s=ses(P.formDay),f=P.form,was=!!s.log,no=f.status=='no',x={status:f.status,rpe:no?null:f.rpe??null,minutes:no?null:f.minutes,pain:f.pain,pain_n:f.pain_n??null,zone:f.pain?f.zone:null,hardest:no?null:f.hardest,sets:no?null:f.sets||null,pain_flag:f.pain_flag?1:null,note:(f.note||'').trim()||null,notes:f.notes||null,swaps:f.swaps||null};
    if(await act(()=>pl('log',{day:s.day,...x}))){s.log={day:s.day,...x,reviewed_at:null,ended_at:was&&s.log.status!='no'?s.log.ended_at:s.day==data.today?new Date(Date.now()-(data.skew||0)).toISOString():null};store.set('pf-go-'+data.alias+s.day,null);closeAll();store.set('pf-draft-'+s.day,null);phone.save(data);if(!data.sim)await resync();P.ok=x.pain==2?'pain':was?'upd':x.status=='no'?'no':x.rpe==null?'rq':'ok'}else if(err==t('net')){store.set('pf-draft-'+s.day,JSON.stringify(x));err+=' '+t('draft')}return draw(true)}
  if(a=='savewell'){const w={...P.well};if(await act(()=>pl('wellness',w))){data.wellness.push({day:data.today,...w});const d=P.wellGo;closeAll();return begin(d)}return draw(true)}
  if(a=='free'){const f=freeOf(v),keepF=P.free&&!f&&!freeOf(P.free)?P.form:null;P.free=v;P.form=keepF||{who:null,rpe:null,minutes:45,...f};err='';return draw(!keepF&&!f)}
  if(a=='savefree'||a=='delfree'){const d=P.free,x=a=='savefree'?{minutes:P.form.minutes,rpe:P.form.rpe,who:P.form.who}:{minutes:null};if(await act(()=>pl('free',{day:d,...x}))){data.free=[...(data.free||[]).filter(f=>f.day!=d),...(x.minutes?[{day:d,...x}]:[])].sort((a,b)=>a.day<b.day?-1:1);closeAll();if(x.minutes)P.ok='free'}return draw(true)}
  if(a=='saveteam'){const x=data.team.find(x=>x.day==P.teamDay),r=P.form.rpe;if(await act(()=>pl('team',{day:x.day,rpe:r}))){x.answered=true;x.rpe=r;closeAll();P.ok='ok'}return draw(true)}
  if(a=='okdone'){P.ok=P.ache=null;tab='today';return draw(true)}
  if(a=='erase'){if(!P.sure){P.sure=true;return draw()}P.sure=false;if(await act(()=>pl('erase'))){phone.clear();data.consent=false;data.wellness=[];data.sessions.forEach(s=>s.log=null);data.msgs=[];data.intake=null;data.team.forEach(x=>{x.answered=false;x.rpe=null})}return draw()}
  if(a=='go'||a=='gox'){wake();const x=a=='gox';if(!x&&store.get('pf-go-'+data.alias+v))return begin(v);if(acheDue()){P.ache={go:v,x,v:null,zone:null,n:null,note:''};err='';return draw(true)}return x?begin(v,1):afterAche(v)}
  if(a=='acset'){const f=P.ache,k=b.dataset.k;acheSet(f,k,v);if(k=='v'&&!f.v){busy=true;draw();await acheSend(f,'pre');busy=false;return playerAct('acgo')}draw();return app.querySelector(`[data-a=acset][data-k="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true})}
  if(a=='acsave'){const f=P.ache;busy=true;draw();f.net=!await acheSend(f,'pre');busy=false;f.ok=1;const s=ses(f.go);f.none=f.x?!s?.extra:!!s?.none;return draw(true)}
  if(a=='acgo'){const {go:d,x}=P.ache;closeAll();return ses(d)?.none&&!x||x&&!ses(d)?.extra?draw(true):x?begin(d,1):afterAche(d)}
  if(['topen','tlater','tnext','tprev','tday2','tset','tsave','tfew','tat','tdays','tache'].includes(a))return testAct(a,v,b);
  if(a=='okseen'){store.set('pf-okseen',data.intake.ok_at);tab='week';closeAll();const n=data.sessions.find(s=>s.day>=data.today&&s.kind=='work'&&!s.log);P.off=n&&n.day>add(monday(data.today),6)?1:0;return draw(true)}
  if(a=='rpe'){const d=b.dataset.d,s=ses(d);if(await act(()=>pl('rpe',{day:d,rpe:+v}))){s.log.rpe=+v;if(!data.sim)await resync()}return draw()}
  if(a=='rqskip'){ses(v).log.ended_at=new Date(Date.now()-36e5).toISOString();return draw()}
  if(a=='next'){const d=add(data.today,-1),n=+v;if(await act(()=>pl('next',{day:d,n}))){ses(d).log.next_n=n;P.nd=1}return draw()}
  if(a=='mode'){store.set('pf-mode-'+data.alias+(P.day||data.today),v);cardioDays();return draw()}
  if(a=='gopv')return begin(data.today,'pv');
  if(a=='saveprev'){const x={day:data.today,n:P.form.pain_n},hi=P.form.pain==2;if(await act(()=>pl('prev',{n:x.n}))){data.prevs=[...(data.prevs||[]).filter(y=>y.day!=x.day),x];closeAll();P.ok=hi?'pain':'ok'}return draw(true)}
  if(P.go)return goAct(a,v);
}
app.addEventListener('input',e=>{const d=e.target.dataset||{};if(d.tw&&P.test)P.test.why=e.target.value;if(d.gr&&P.go){const x=e.target.value.replace(',','.').replace(/[^\d.]/g,''),n=x===''||isNaN(+x)?undefined:Math.min(d.gr=='kg'?500:100,d.gr=='kg'?Math.round(+x*4)/4:Math.round(+x));(P.go.r[d.k]??={})[d.gr]=n;keep()}if(d.fn&&P.form)P.form.note=e.target.value;if(d.gn&&P.go){P.go.nt[d.gn]=e.target.value;keep()}});
