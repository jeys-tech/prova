// Test d'entrada: dies, temps, lloc, material, cardio i pista. Els dies es reparteixen sols al servidor
const TK={gear:['band','dumb','kettle','bar','ball'],get cardio(){const s=data?.styles;return ['run','bike','swim','court'].filter(k=>!s?.length||s.includes(k))},grp:['ct','pals']},TL=k=>t(MODE[k]||k);
const win=()=>data.config?.win_from&&data.today<=data.config.win_to?data.config:null;
const testDue=()=>!data.offline&&win()&&!(data.intake&&data.intake.win_from==win().win_from);
const range=(a,b)=>{const r=[];for(let d=a;d<=b;d=add(d,1))r.push(d);return r};
const lastWork=()=>data.sessions.filter(s=>s.kind=='work'&&!isC(s.content)&&s.day<=data.today&&(s.log?s.log.status!='no':s.day==data.today&&s.day<win().win_from)).at(-1)?.day;
const preF=()=>{const l=lastWork();return !!l&&l>=win().win_from&&!data.sessions.some(s=>isC(s.content)&&s.log&&s.log.status!='no'&&s.day>l)};
const busyDay=d=>!!ses(d)?.log;
function openTest(one){const i=data.intake,w=win();P.test={n:0,one,days:(i?.days||[]).filter(d=>d>=w.win_from&&d<=w.win_to),minutes:i?.minutes??null,at:{...i?.at_day},gear:i?.gear||[],none:!!i?.gear&&!i.gear.length,cardio:(i?.cardio||[]).filter(k=>TK.cardio.includes(k)),nocar:!!i&&!i.cardio?.length,why:'',grp:(i?.grp||[]).slice(-1),none2:!!i?.grp&&!i.grp.length,few:false,ache:{v:null,zone:null,n:null,note:''}};err='';draw(true)}
// Sense cardio: els dies de força queden igual de separats, i els de cardio queden lliures
const noCar=()=>P.test?.nocar||data.left.f+data.left.df>0&&!data.left.c&&!data.left.dc,dropC=(r,no)=>{if(no)for(const d in r)if(r[d]=='c')delete r[d];return r};
const fitOf=days=>{const l=data.left,b=days.filter(d=>d>=data.today&&!busyDay(d));const no=noCar();return dropC(planDays(b,l.df,l.dc,l.f||4,no?Math.max(0,2-l.dc):l.f?l.c:2,preF(),win().win_off||[]),no)};
// El festiu només es pot marcar si, amb ell, no passa de 5 sessions
const offFull=(q,d)=>data.left.df+data.left.dc+q.days.filter(x=>x!=d&&!(win().win_off||[]).includes(x)).length>=5;
const enough=q=>q.days.length+data.left.df+data.left.dc>=2;
// On entrena cada dia marcat. El primer que tria omple els altres, i els pot canviar d'un en un
const placed=q=>q.days.every(d=>q.at[d]);
const placeBox=q=>q.days.length?`<h2 class="sec">${t('atQ')}</h2>${[...q.days].sort().map(d=>`<div class="at"><b>${esc(wd(d))} ${dt(d).getDate()}</b>${[['home','aH'],['gym','aG']].map(([v,k])=>`<button class="o" data-a="tat" data-k="${d}" data-v="${v}" aria-pressed="${q.at[d]==v}">${t(k)}</button>`).join('')}</div>`).join('')}`:'';
function calendar(){
  const w=win(),q=P.test,a=monday(w.win_from),b=add(monday(w.win_back),6),fit=fitOf(q.days),v=Object.values(fit),f=v.filter(x=>x=='f').length,c=v.length-f,fs=Object.keys(fit).filter(d=>fit[d]=='f').sort(),off=w.win_off||[];
  return `<div class="cal"><div class="cw" aria-hidden="true">${range(a,add(a,6)).map(d=>`<span>${esc(wd(d))}</span>`).join('')}</div><div class="cd">${range(a,b).map(d=>{const on=d>=w.win_from&&d<=w.win_to&&d>=data.today&&!busyDay(d),k=q.days.includes(d)?fit[d]:'';
    return d==w.win_back?`<div class="x back"><span class="num">${dt(d).getDate()}</span></div>`:on?`<button data-a="tday2" data-v="${d}" aria-pressed="${q.days.includes(d)}" ${off.includes(d)?`class="off" ${offFull(q,d)?'disabled':''}`:''} aria-label="${esc(fmt(d))}${off.includes(d)?', '+t('kF'):''}${k?': '+t(k=='f'?'kS':'kE'):''}"><span class="num">${dt(d).getDate()}</span>${mark(k)||(q.days.includes(d)?`<small>${t('kR')}</small>`:off.includes(d)?`<small>${t('kF')}</small>`:'')}</button>`:`<div class="x"><span class="num">${dt(d).getDate()}</span></div>`}).join('')}</div></div>
  <div class="ckey"><span>${mark('f')}${t('kS')}</span><span>${mark('c')}${t('kE')}</span><span><b class="bk"></b>${t('kB')}</span></div>
  <p class="card ${enough(q)?'':'warn'}" role="status">${!enough(q)?`<b>${t(q.days.length?'fit1':'fit0')}</b>`:`<b>${f} ${t('fitS')}${c?` + ${c} ${t('fitC')}`:''}</b><br>${f==2&&!c&&!data.left.dc&&!noCar()?t('fitO')+' ':''}${fs.some((d,i)=>i&&gap(d,fs[i-1])<2)?t('fitA'):f>1?t('fitR'):''}`}</p>${off.filter(d=>d>=data.today&&(q.days.includes(d)||offFull(q,d))).map(d=>`<p class="card ${fit[d]?'warn':''}">${t(fit[d]?'fitH':'fitH0').replace('{n}',dt(d).getDate())}</p>`).join('')}${placeBox(q)}`;
}
const pick=(k,v,label,on)=>`<button class="o" data-a="tset" data-k="${k}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
// Quines preguntes toquen: el material, només si algun dia entrena a casa; la pista, només si pot fer cardio
const atH=q=>q.days.some(d=>q.at[d]=='home');
const stepsOf=q=>q.one?['days',...(atH(q)&&!data.intake?.gear?['gear']:[])]:['days','min',...(atH(q)?['gear']:[]),'cardio',...(q.nocar?[]:['grp']),'ache'];
function testPage(){
  const q=P.test,many=(k)=>`<div class="big">${TK[k].map(v=>pick(k,v,TL(v),q[k].includes(v))).join('')}${k=='gear'?pick('none','1',t('none1'),q.none):k=='cardio'?pick('nocar','1',t('a7N'),q.nocar):k=='grp'?pick('none2','1',t('none2'),q.none2):''}</div>`;
  const S=stepsOf(q).map(k=>({days:[t('a1'),t('a1P'),()=>calendar(),(enough(q)||q.few)&&placed(q)],min:[t('a2'),t('a2P'),()=>`<div class="big">${MINS.map(v=>pick('minutes',v,minTx(v)+(v==90?` <span class="pill y">${t('a2R')}</span>`:''),q.minutes==v)).join('')}</div>${q.minutes==20&&q.days.length&&q.days.length<4?`<div class="card warn" role="status"><p>${t('a2M')}</p><button data-a="tdays" style="margin-top:10px">${t('dC')}</button></div>`:''}`,q.minutes],gear:[t('a4'),t('a4P'),()=>many('gear')+((q.none||q.gear.length)&&!q.gear.includes('band')&&Object.values(data.home_map||{}).some(h=>h?.no_band?.skip)?`<p class="card warn" role="status">${t('a4B')}</p>`:''),q.none||q.gear.length],cardio:[t('a7'),t('a7P'),()=>many('cardio')+(q.nocar?`<div class="card"><p>${t('a7W')}</p><label class="f">${t('a7Q')}<textarea class="t" rows="3" maxlength="500" data-tw="1">${esc(q.why)}</textarea></label></div>`:''),q.nocar||q.cardio.length],grp:[t('a8'),data.court_ok?t('a8P'):'',()=>many('grp'),q.none2||q.grp.length],ache:[t('acH'),t('acHP'),()=>acheAsk(q.ache,'tache'),acheOk(q.ache)]})[k]);
  if(!data.consent)return (data.trial?trialBar():'')+header('',t('aT'),`<p>${t('aP')}</p>`)+`<main class="wrap">${consent()}<p class="mut sm">${t('cN')}</p><button class="link" data-a="out">${t('aL')}</button></main>`;
  const [h,p,body,ok]=S[q.n],end=q.n>=S.length-1;
  return header(q.one?'':`${q.n+1}/${S.length}`,h,q.one?'':`<div class="segs" aria-hidden="true">${S.map((_,i)=>`<i style="flex:1;background:${i<=q.n?'var(--sun)':'rgb(255 255 255/.3)'}"></i>`).join('')}</div>`)+`<main class="wrap">${p?`<p>${p}</p>`:''}${body()}${!q.n&&!enough(q)?`<button class="link" data-a="tfew" ${placed(q)?'':'disabled'}>${t('min2')}</button>`:''}${errs()}<button class="main" data-a="${end?'tsave':'tnext'}" ${ok&&!busy?'':'disabled'}>${busy?t('saving'):end?q.one?t('save'):t('aE'):t('aN')}</button><button class="link" data-a="${q.n?'tprev':testDue()?'out':'tlater'}">${!q.n&&testDue()?t('aL'):'← '+t('back1')}</button></main>`;
}
// Mentre no hi ha l'OK, el jugador veu els dies i el tipus de feina, però no la rutina
const planRows=()=>(data.plan||[]).map(s=>`<p class="tl">${mark(s.k)}<b>${esc(fmt(s.day))}</b> <span>${t(s.k=='c'?'kE':'kS')} · ${+s.minutes} ${t('min')}</span></p>`).join('');
const waitBox=()=>data.ask?`<section class="card warn" id="wait"><h3>${t('wT')}</h3><p>${t('wP')}</p><p class="mut sm">${t('wS').replace('{a}',esc(ago(data.ask.since)))}</p>${planRows()}${data.physio&&data.consent&&!data.offline?`<button data-a="msgs" style="margin-top:10px">${t('wM')}</button>`:''}</section>`:'';
const testOk=()=>{if(data.ask)return `<div class="go"><div class="mid" role="status"><h2 style="text-align:center">${t('wT')}</h2><p style="text-align:center">${t('wP')}</p><div style="width:100%">${planRows()}</div></div><button class="main" data-a="okdone">${t('cont')}</button></div>`;const x=data.sessions.filter(s=>s.day>=data.today&&s.kind=='work'&&!s.log);return `<div class="go"><div class="mid" role="status"><h2 style="text-align:center">${t('aOk')}</h2><p style="text-align:center">${t(x.length?'aOkP':'aOkW')}</p>${x.length?`<div style="width:100%">${x.map(s=>`<p class="tl">${mark(isC(s.content)?'c':'f')}<b>${esc(fmt(s.day))}</b> <span>${t(isC(s.content)?'kE':'kS')} · ${+s.content.minutes} ${t('min')}</span></p>`).join('')}</div>`:`<p style="text-align:center"><b>${(data.intake?.days||[]).map(d=>esc(dm(d))).join(', ')||'–'}</b></p>`}</div><button class="main" data-a="okdone">${t('cont')}</button></div>`};
const daysBox=()=>!data.offline&&win()?`<section class="sec"><h2>${t('dT')}</h2>${data.intake?`<div class="chips" style="margin:10px 0">${data.intake.days.map(d=>`<span class="pill y">${esc(wd(d))} ${dt(d).getDate()}</span>`).join('')||'–'}</div><p class="mut sm">${t('dP')}</p>`:`<p>${t('dNo')}</p>`}<div class="chips" style="margin-top:12px">${data.intake?`<button data-a="topen" data-v="1">${t('dC')}</button>`:''}<button data-a="topen">${data.intake?t('dA'):t('aNeed')}</button></div></section>`:'';
async function testAct(a,v,b){
  const q=P.test;
  if(a=='topen')return openTest(!!v);
  if(a=='tlater'){P.test=null;P.later=true;err='';return draw(true)}
  if(a=='tnext'){q.n++;return draw(true)}
  if(a=='tdays'){q.n=0;return draw(true)}
  if(a=='tprev'){q.n--;err='';return draw(true)}
  if(a=='tache'){const k=b.dataset.k;acheSet(q.ache,k,v);draw();return app.querySelector(`[data-a=tache][data-k="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true})}
  if(a=='tfew'){q.few=true;if(q.n>=stepsOf(q).length-1)return testAct('tsave');q.n++;return draw(true)}
  const foc=s=>app.querySelector(s)?.focus({preventScroll:true});
  if(a=='tday2'){q.few=false;q.days=q.days.includes(v)?q.days.filter(d=>d!=v):[...q.days,v];(win().win_off||[]).forEach(d=>{if(offFull(q,d)){q.days=q.days.filter(x=>x!=d);delete q.at[d]}});const pl0=Object.values(q.at);if(!q.at[v]&&pl0.length&&pl0.every(x=>x==pl0[0]))q.at[v]=pl0[0];draw();return foc(`[data-a=tday2][data-v="${v}"]`)}
  if(a=='tat'){const k=b.dataset.k;q.days.forEach(d=>{if(d==k||!q.at[d])q.at[d]=v});draw();return foc(`[data-a=tat][data-k="${k}"][data-v="${v}"]`)}
  if(a=='tset'){const k=b.dataset.k;
    if(k=='none'){q.none=!q.none;if(q.none)q.gear=[]}
    else if(k=='nocar'){q.nocar=!q.nocar;if(q.nocar)q.cardio=[]}
    else if(k=='none2'){q.none2=!q.none2;if(q.none2)q.grp=[]}
    else if(TK[k]){q[k]=q[k].includes(v)?q[k].filter(x=>x!=v):[...(k=='grp'?[]:q[k]),v];if(k=='gear')q.none=false;if(k=='cardio')q.nocar=false;if(k=='grp')q.none2=false}
    else q[k]=+v;
    draw();return foc(`[data-k="${k}"][data-v="${v}"]`)}
  if(a=='tsave'){const x={days:[...q.days].sort(),minutes:q.minutes,at_day:Object.fromEntries(q.days.map(d=>[d,q.at[d]])),fit:null,gear:q.none||q.gear.length?q.gear:null,cardio:q.cardio,grp:q.nocar?null:q.grp};
    if(await act(async()=>{const r=await pl('intake',x),w=q.why.trim();if(!r.error&&q.nocar&&w&&!q.sentW){const body=t('a7B')+w,m=await pl('msg',{body,to:'both'});if(!m.error){q.sentW=1;data.msgs?.push({id:'n'+Date.now(),at:new Date().toISOString(),body,kind:'player',dest:'both',seen_player:true})}else return m}return r})){data.intake={...x,win_from:win().win_from};if(!q.one&&q.ache.v!=null)await acheSend(q.ache,'test');else if(!data.sim)await resync();P.test=null;P.ok='test'}return draw(true)}
}
