import {bwReps,RANKS,COLORS,rankSet,thresholds,standard,markInfo,value,rankName} from './ranks.js';
import {defaultPlan,resolve,estMinutes,suggest,analyse,PRIORITY,BIG,BIGNAME,weakest,weekNo,blockNo} from './program.js';
import {LIFTS,liftFor} from './form.js';
import {openCamera} from './camera.js';
import {bodySVG,MUSCLES} from './body.js';
const $=q=>document.querySelector(q),KEY='dugout.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const noon=s=>new Date(s+'T12:00'),nice=s=>noon(s).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],dow=(d=new Date())=>(d.getDay()+6)%7;
const num=v=>v===''||v==null||isNaN(+v)?null:+v,cap=s=>s[0].toUpperCase()+s.slice(1);
const fresh=()=>({v:1,profile:null,bws:[],logs:[],active:null,plan:defaultPlan(iso()),custom:[],voice:true});
let S,EX=[],by={},tab='today',lib={q:'',m:'',e:'',n:40},pick=null,saveBad=false;
try{S={...fresh(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{S=fresh()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveBad=false}catch{if(!saveBad)toast('Your phone refused to save. Export a backup in Me now.');saveBad=true}};
const toast=t=>{const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',3200)};
const bw=()=>S.bws.at(-1)?.lb||S.profile?.lb||165;
const index=()=>{by=Object.fromEntries(EX.map(e=>[e.id,e]));for(const e of S.custom)by[e.id]=e};
const all=()=>[...S.custom,...EX];

// ---------- numbers ----------
const done=s=>s.done!==false;
function bests(logs=S.logs){ // exercise id -> best set
  const b={};
  for(const l of logs)for(const it of l.items){const ex=by[it.ex];if(!ex)continue;
    for(const s of it.sets){if(!done(s))continue;const r=rankSet(ex,s,bw()),v=r?r.score:rawVal(ex,s);if(!v&&!r)continue;const c=b[it.ex];if(!c||v>c.k)b[it.ex]={k:v,r,s,d:l.d,ex}}}
  return b;
}
const rawVal=(ex,s)=>ex.k==='cardio'?(+s.mi||0)*1000+(+s.min||0):(+s.w||0)*1000+(+s.r||+s.s||+s.y||0);
const BIGIDS={squat:['Barbell_Squat','Barbell_Full_Squat'],bench:[BIG.bench,'Bench_Press_-_Powerlifting'],dead:['Barbell_Deadlift','Trap_Bar_Deadlift','Sumo_Deadlift'],pull:['Pullups','Weighted_Pull_Ups','Chin-Up']};
function big(b=bests()){const o={};for(const k in BIGIDS){const c=BIGIDS[k].map(i=>b[i]?.r).filter(Boolean).sort((x,y)=>y.score-x.score)[0];if(c)o[k]=c}return o}
function muscles(b=bests()){const m={};for(const x of Object.values(b))if(x.r)for(const p of x.ex.pm)(m[p]??=[]).push(x);
  const o={};for(const k in m){m[k].sort((a,b)=>b.r.score-a.r.score);const t=m[k].slice(0,2);o[k]={score:t.reduce((a,x)=>a+x.r.score,0)/t.length,list:m[k]}}return o}
function overall(b){const g=Object.values(big(b));return g.length?g.reduce((a,r)=>a+r.score,0)/g.length:null}
const ALIAS={Weighted_Pull_Ups:'Pullups',Trap_Bar_Deadlift:null};
function history(id,skip){const h=[];for(let i=S.logs.length-1;i>=0;i--){const l=S.logs[i];if(l.id===skip)continue;for(const it of l.items)if(it.ex===id||(l.baseline&&ALIAS[id]===it.ex))h.push({d:l.d,id:l.id,baseline:l.baseline,sets:it.sets.filter(done)})}return h.sort((a,b)=>b.d.localeCompare(a.d))}
function setsByMuscle(days=7){const since=new Date();since.setDate(since.getDate()-days+1);const from=iso(since),m={};
  for(const l of S.logs)if(!l.baseline&&l.d>=from)for(const it of l.items){const e=by[it.ex];if(!e||e.k==='cardio'||e.cat==='stretching')continue;const n=it.sets.filter(done).length;e.pm.forEach(p=>m[p]=(m[p]||0)+n);e.sm.forEach(p=>m[p]=(m[p]||0)+n/2)}return m}
function attendance(){let plan=0,did=0;const days=new Set(S.logs.filter(l=>!l.baseline).map(l=>l.d));const d=new Date();
  for(let i=1;i<=28;i++){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()-i),k=iso(x);if(k<S.plan.start)break;const t=S.plan.templates[S.plan.week[dow(x)]];if(t&&!t.optional)plan++;if(days.has(k))did++}
  if(days.has(iso())){did++;const t=S.plan.templates[S.plan.week[dow()]];if(t&&!t.optional)plan++}return {plan,did}}
const fields=ex=>{const m=markInfo(ex);if(m)return [['mark',m.label],['r','Reps']];
  return {weight:[['w',ex.eq==='dumbbell'?'Lb each':'Lb'],['r','Reps']],bw:[['w','Added lb'],['r','Reps']],time:[['s','Seconds']],carry:[['w',/farmer/i.test(ex.n)?'Lb each':'Lb'],['y','Yards']],power:ex.eq==='bodyweight'||ex.eq==='other'?[['r','Reps']]:[['w','Lb'],['r','Reps']],cardio:[['min','Minutes'],['mi','Miles']]}[ex.k]};
const need=ex=>markInfo(ex)?['mark']:{weight:['w','r'],bw:['r'],time:['s'],carry:['y'],power:['r'],cardio:['min']}[ex.k];
const setText=(ex,s)=>markInfo(ex)?`${s.mark} ${markInfo(ex).unit}`:ex.k==='cardio'?[s.min&&`${s.min} min`,s.mi&&`${s.mi} mi`].filter(Boolean).join(', '):ex.k==='time'?`${s.s}s`:ex.k==='carry'?`${s.w||0} lb x ${s.y||0} yd`:ex.k==='bw'?`${+s.w?'+'+s.w+' x ':''}${s.r}`:s.w?`${s.w} x ${s.r}`:`${s.r}`;
const fmt=v=>v>=100?Math.round(v):Math.round(v*10)/10;

// ---------- bits ----------
const badge=(i,size=44)=>{const c=i<0?'#3a3f3c':COLORS[i];return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true"><path d="M5 5H39V25L22 40L5 25Z" fill="${c}"/><path d="M10 10H34V23L22 33.5L10 23Z" fill="none" stroke="#141615" stroke-width="2.5"/>${i<0?'':[...Array(Math.min(4,i%4+1))].map((_,k,a)=>`<path d="M${22-(a.length-1)*2.75+k*5.5} 14v8" stroke="#141615" stroke-width="3"/>`).join('')}${i>3?'<path d="M16 26h12" stroke="#141615" stroke-width="3"/>':''}</svg>`};
const bar=(f,i)=>`<i class="bar"><i style="width:${Math.round(f*100)}%;background:${COLORS[i]}"></i></i>`;
const rankLine=r=>r?`${badge(r.i,30)}<span>${r.full}${r.est?' <small>est.</small>':''}</span>`:'';
function chart(pts,unit,lower){ // [{d,v}]
  if(pts.length<2)return '<p class="dim">Two logged sessions and you get a chart.</p>';
  const W=340,H=150,l=38,b=22,vs=pts.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs),pad=(hi-lo)*.15||hi*.05||1,y=v=>10+(H-b-10)*(lower?(v-lo+pad):(hi+pad-v))/(hi-lo+2*pad),t0=+noon(pts[0].d),t1=+noon(pts.at(-1).d),x=(p,i)=>l+(W-l-14)*(t1>t0?(noon(p.d)-t0)/(t1-t0):i/(pts.length-1));
  const c=pts.map((p,i)=>[x(p,i),y(p.v)]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" data-pts='${esc(JSON.stringify(pts.map((p,i)=>[+c[i][0].toFixed(1),+c[i][1].toFixed(1),nice(p.d),fmt(p.v)+' '+unit])))}'>${[lo,hi].map(v=>`<path d="M${l} ${y(v)}H${W-8}" class="grid"/><text x="${l-6}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('')}<path d="M${c.map(q=>q.join(' ')).join('L')}" class="line"/>${c.map((q,i)=>i===c.length-1||pts.length<15?`<circle cx="${q[0]}" cy="${q[1]}" r="4"/>`:'').join('')}<text x="${l}" y="${H-4}">${nice(pts[0].d).slice(5)}</text><text x="${W-8}" y="${H-4}" text-anchor="end">${nice(pts.at(-1).d).slice(5)}</text><g class="tip" hidden><path d="M0 8V${H-b}"/><text y="10" text-anchor="middle"></text></g></svg>`;
}
document.addEventListener('pointermove',e=>chartTip(e));document.addEventListener('pointerdown',e=>chartTip(e));
function chartTip(e){const s=e.target.closest?.('.chart');if(!s)return;const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340,p=JSON.parse(s.dataset.pts).reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a),g=s.querySelector('.tip');g.removeAttribute('hidden');g.querySelector('path').setAttribute('transform',`translate(${p[0]} 0)`);const t=g.querySelector('text');t.setAttribute('x',Math.max(95,Math.min(265,p[0])));t.textContent=p[2]+': '+p[3]}

// ---------- views ----------
const V={};
function render(top){const y=scrollY;$('#nav').hidden=!S.profile;
  $('#nav').innerHTML=[['today','Today'],['plan','Plan'],['lifts','Lifts'],['form','Form'],['me','Me']].map(([k,n])=>`<button data-a="tab" data-t="${k}" ${tab===k?'aria-current="page"':''}>${ICON[k]}<span>${n}</span></button>`).join('');
  $('#view').innerHTML=S.profile?V[tab]():setup();scrollTo(0,top?0:y)}
const ic=d=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON={today:ic('M2 12h2M20 12h2M7 6v12M17 6v12M4 9v6M20 9v6M7 12h10'),plan:ic('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'),lifts:ic('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21'),form:ic('M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'),me:ic('M4 4h16v10l-8 7-8-7z')};
const sel=(id,o,v)=>`<select id="${id}">${o.map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('')}</select>`;
const inp=(id,l,v,x='')=>`<label>${l}<input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(v??'')}" ${x}></label>`;
function setup(p={}){
  const lim=[['short','Short'],['average','Average'],['long','Long']];
  return `<form class="setup" data-f="setup"><h1>${S.profile?'Your build':'Liftoff'}</h1><p class="lead">${S.profile?'Change what changed.':'Put in real numbers. The app is only as honest as you are.'}</p>
  <div class="two">${inp('p_age','Age',p.age)}${inp('p_lb','Bodyweight (lb)',p.lb)}${inp('p_ft','Height (ft)',p.inch?Math.floor(p.inch/12):'')}${inp('p_in','Height (in)',p.inch?p.inch%12:'')}${inp('p_bf','Body fat % (guess)',p.bf)}${inp('p_years','Years lifting',p.years)}</div>
  <label>Build${sel('p_build',[['stocky','Bulky, gain easily'],['medium','In between'],['lean','Naturally skinny']],p.build)}</label>
  <div class="two"><label>Arms for your height${sel('p_arms',lim,p.arms||'average')}</label><label>Legs for your height${sel('p_legs',lim,p.legs||'average')}</label></div>
  <p class="dim">Arms: hang them straight. Fingertips around mid-thigh is average.</p>
  <label>Training for${sel('p_sport',[['baseball','Baseball and explosiveness'],['general','General strength and speed']],p.sport)}</label>
  <label>Injuries or movements to avoid (leave blank if none)<input id="p_inj" value="${esc(p.inj||'')}"></label>
  ${S.profile?'':`<h2>Your best lifts</h2><p class="dim">One-rep bests in lb. Strict reps only. Leave blank if you have never done it.</p><div class="two">${inp('b_squat','Back squat')}${inp('b_bench','Bench press')}${inp('b_dead','Deadlift')}${inp('b_pull','Pull-ups in a row')}</div>`}
  <p id="err" class="warn" hidden></p><button class="big">${S.profile?'Save':'Show me where I stand'}</button></form>`;
}
function slotsFor(tid){const t=S.plan.templates[tid];return t?resolve(t,S.plan,iso(),weakest(big())).filter(s=>by[s.id]):[]}
const last=id=>{const h=history(id).find(x=>!x.baseline);return h?`Last time (${nice(h.d)}): ${h.sets.map(s=>setText(by[id],s)).join(', ')}`:''};
const sug=x=>suggest(by[x.id],x.lo,x.hi,history(x.id,S.active?.id),bw(),x.deload,big());
const target=x=>{const e=by[x.id];if(e.k==='cardio')return `${x.hi} min`;const f=e.k==='time'?'sec':e.k==='carry'?'yd':'';return `${x.sets} x ${x.lo===x.hi?x.lo:x.lo+' to '+x.hi}${f?' '+f:''}`};
V.today=()=>{
  if(S.active)return active();
  const tid=S.plan.week[dow()],t=S.plan.templates[tid],did=S.logs.find(l=>l.d===iso()&&!l.baseline),wk=weekNo(S.plan.start,iso());
  const others=Object.entries(S.plan.templates).filter(([k])=>k!==tid);
  const head=`<header><p>${nice(iso())}. Week ${wk+1}${wk%4===3?', deload':''}</p><h1>${did?'Done for today':t?esc(t.name):'Rest day'}</h1></header>`;
  let body='';
  if(did)body=`<p class="lead">${esc(did.name)} is logged. Eat, sleep, come back.</p>`;
  else if(!t){const a=attendance();body=`<p class="lead">${a.plan>a.did?`You have missed ${a.plan-a.did} planned session${a.plan-a.did>1?'s':''} lately. Today is a good day to pay one back.`:'Nothing scheduled. Growth happens now, so sleep.'}</p>`}
  else{const sl=slotsFor(tid);body=`<p class="lead">About ${estMinutes(sl)} minutes with warm-up.${t.optional?' Optional.':''}${S.profile.inj?` Remember: ${esc(S.profile.inj)}.`:''}</p>
   <button class="big" data-a="start" data-t="${tid}">Start workout</button>
   <ol class="list">${sl.map(x=>{const g=sug(x);return `<li data-a="ex" data-id="${esc(x.id)}"><div><b>${esc(by[x.id].n)}</b><small>${esc(x.note)}</small></div><span class="tgt">${target(x)}${g.w>0?`<small>${g.w} lb</small>`:''}</span></li>`}).join('')}</ol>`}
  return head+body+`<h2>Do something else</h2><div class="chips">${others.map(([k,o])=>`<button data-a="start" data-t="${k}">${esc(o.name)}</button>`).join('')}<button data-a="start" data-t="">Empty workout</button></div>`;
};
const newItem=x=>{const e=by[x.id],g=sug(x),n=e.k==='cardio'?1:x.sets;return {ex:x.id,lo:x.lo,hi:x.hi,rest:x.rest,note:x.note||'',alts:x.ids||[x.id],why:g.why,sets:[...Array(n)].map(()=>blank(e,x,g))}};
const blank=(e,x,g={})=>{const s={done:false};for(const[k]of fields(e))s[k]=k==='w'?g.w??null:k==='r'?(e.k==='weight'||e.k==='bw'?g.r:x.hi):k==='min'||k==='s'||k==='y'?x.hi:null;return s};
function active(){
  const A=S.active;let tot=0,ok=0;A.items.forEach(i=>i.sets.forEach(s=>{tot++;if(s.done)ok++}));
  return `<header class="live"><p id="clock">${clock()}</p><h1>${esc(A.name)}</h1><i class="bar"><i style="width:${tot?ok/tot*100:0}%"></i></i></header>
  ${ok?'':'<p class="warmup">Warm up first: 3 minutes on the bike, 10 leg swings a side, 10 band pull-aparts, then lighter sets of your first heavy lift.</p>'}
  ${A.items.map((it,i)=>{const e=by[it.ex],f=fields(e),lf=liftFor(e),all=it.sets.every(s=>s.done);return `<section class="card ${all?'alldone':''}"><div class="ch"><h2 data-a="ex" data-id="${esc(it.ex)}">${esc(e.n)}</h2><button class="sm" data-a="swap" data-i="${i}">Swap</button></div>
   ${it.note?`<p>${esc(it.note)}</p>`:''}<p class="dim">${esc(last(it.ex))}${it.why?`${last(it.ex)?'<br>':''}${esc(it.why)}`:''}</p>
   <div class="sets f${f.length}"><span>Set</span>${f.map(([,l])=>`<span>${l}</span>`).join('')}<span></span>
   ${it.sets.map((s,j)=>`<button class="sn" data-a="setmenu" data-i="${i}" data-j="${j}" aria-label="Set ${j+1} options">${j+1}</button>${f.map(([k,l])=>`<input id="s_${i}_${j}_${k}" inputmode="decimal" autocomplete="off" aria-label="Set ${j+1} ${l}" data-set="${i},${j},${k}" value="${s[k]??''}" ${s.done?'class="ok"':''}>`).join('')}<button class="chk ${s.done?'on':''}" data-a="check" data-i="${i}" data-j="${j}" aria-label="Set ${j+1} done" aria-pressed="${!!s.done}">${ic('M5 13l4 4L19 7')}</button>${s.form?`<em class="fs">Form: ${s.form.clean} of ${s.form.n} clean</em>`:''}`).join('')}</div>
   <div class="chips"><button data-a="addset" data-i="${i}">Add set</button>${lf?`<button data-a="formset" data-i="${i}">Check form</button>`:''}</div></section>`}).join('')}
  <button class="ghost" data-a="additem">Add exercise</button><button class="big" data-a="finish">Finish workout</button><button class="quiet" data-a="discard">Discard workout</button>`;
}
const clock=()=>{const s=Math.max(0,Math.floor((Date.now()-S.active.start)/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
V.plan=()=>{const P=S.plan,wk=weekNo(P.start,iso()),b=blockNo(P.start,iso()),o=Object.entries(P.templates);
  return `<header><h1>The week</h1></header><p class="lead">Block ${b+1}, week ${wk%4+1} of 4.${wk%4===3?' Deload week: lighter on purpose.':''} Accessory lifts change every block so it does not go stale. The main lifts stay so you can measure progress.</p>
  <div class="week">${DAYS.map((d,i)=>`<label class="${i===dow()?'now':''}"><b>${d}</b>${sel('wk_'+i,[['','Rest'],...o.map(([k,t])=>[k,esc(t.name)])],P.week[i]||'')}</label>`).join('')}</div>
  <label class="toggle"><input type="checkbox" id="season" ${P.season==='in'?'checked':''}> In season (one less set per lift so your legs and arm are fresh for games)</label>
  <h2>Workouts</h2>${o.map(([k,t])=>`<div class="row" data-a="tpl" data-t="${k}"><div><b>${esc(t.name)}</b><small>${slotsFor(k).map(s=>esc(by[s.id].n)).join(', ')||'Empty'}</small></div><span>${estMinutes(slotsFor(k))} min</span></div>`).join('')}
  <button class="ghost" data-a="newtpl">New workout</button>`};
const MUS=()=>[...new Set(EX.flatMap(e=>e.pm))].sort(),EQ=()=>[...new Set(EX.map(e=>e.eq))].sort();
function libList(){const w=lib.q.toLowerCase().split(/\s+/).filter(Boolean),b=bests();
  const r=all().filter(e=>(!lib.m||e.pm.includes(lib.m))&&(!lib.e||e.eq===lib.e)&&w.every(q=>(e.n+' '+e.eq+' '+e.pm.join(' ')).toLowerCase().includes(q)));
  if(!lib.q&&!lib.m&&!lib.e)r.sort((x,y)=>(b[y.id]?1:0)-(b[x.id]?1:0));
  return `<p class="dim">${r.length} exercises</p>`+r.slice(0,lib.n).map(e=>`<div class="row" data-a="${pick?'picked':'ex'}" data-id="${esc(e.id)}"><div><b>${esc(e.n)}</b><small>${cap(e.pm.join(', '))}. ${cap(e.eq)}</small></div>${b[e.id]?.r?`<span class="rk">${badge(b[e.id].r.i,28)}</span>`:''}</div>`).join('')+(r.length>lib.n?'<button class="ghost" data-a="more">Show more</button>':'')+(r.length<4?'<button class="ghost" data-a="newex">Add your own exercise</button>':'')}
const libHead=()=>`<input id="q" type="search" placeholder="Search exercises" value="${esc(lib.q)}" autocomplete="off"><div class="two">${sel('fm',[['','Any muscle'],...MUS().map(m=>[m,cap(m)])],lib.m)}${sel('fe',[['','Any equipment'],...EQ().map(m=>[m,cap(m)])],lib.e)}</div>`;
V.lifts=()=>`<header><h1>Every lift</h1></header>${libHead()}<div id="ll">${libList()}</div><button class="quiet" data-a="newex">Add your own exercise</button>`;
V.form=()=>`<header><h1>Form check</h1></header><p class="lead">Prop your phone up, pick the lift, do your set. It counts reps, calls out faults and rejects bad ones.</p>
  <div class="grid">${Object.entries(LIFTS).map(([k,l])=>`<button class="tile" data-a="cam" data-k="${k}"><b>${l.n}</b><small>${l.view==='side'?'Film from the side':'Film from the front'}</small></button>`).join('')}</div>
  <p class="dim">One camera sees a flat picture. It judges depth, angles, tempo and swing. It cannot see your spine rounding, your grip or how your joints feel. Practice with light weight first so you know it reads you correctly.</p>`;
V.me=()=>{
  const b=bests(),B=big(b),m=muscles(b),ov=overall(b),a=analyse(S.profile,B,bw()),at=attendance(),vol=setsByMuscle(),oi=ov==null?-1:Math.min(7,Math.floor(ov));
  const ms=Object.entries(m).filter(([k])=>MUSCLES.includes(k)).sort((x,y)=>y[1].score-x[1].score),un=MUSCLES.filter(k=>!m[k]);
  const TV=['chest','lats','middle back','shoulders','quadriceps','hamstrings','glutes','biceps','triceps','calves','abdominals'];
  return `<section class="hero">${badge(oi,112)}<div><h1>${ov==null?'Unranked':rankName(ov)}</h1><p>Average of your big lifts at ${bw()} lb. Graded against grown men, no curve.</p></div></section>
  <div class="ladder">${RANKS.map((r,i)=>`<span class="${i===oi?'on':''}" style="--c:${COLORS[i]}"><i></i>${r}</span>`).join('')}</div>
  ${Object.keys(BIG).map(k=>{const r=B[k];return `<div class="row rl" data-a="ex" data-id="${esc(BIG[k])}">${badge(r?r.i:-1,38)}<div><b>${BIGNAME[k]}</b>${r?`<small>${r.full}. ${r.next?r.type==='total'?`${bwReps(r.next,r.bw)} in a row for ${RANKS[r.i+1]}, you are at ${bwReps(r.v,r.bw)}`:`${fmt(r.next)} ${r.unit} for ${RANKS[r.i+1]}, you are at ${fmt(r.v)}`:'Top rank'}</small>${bar(r.frac,r.i)}`:'<small>No proof yet</small>'}</div></div>`}).join('')}
  <h2>Muscle map</h2>${bodySVG(k=>m[k]?COLORS[Math.min(7,Math.floor(m[k].score))]:'#353a37',k=>cap(k)+': '+(m[k]?rankName(m[k].score):'unproven'))}
  <p>${ms.length>1?`Strongest: ${ms[0][0]} (${rankName(ms[0][1].score)}). Weakest: ${ms.at(-1)[0]} (${rankName(ms.at(-1)[1].score)}).`:''}${un.length?` Unproven: ${un.join(', ')}. Grey means you have logged nothing for it.`:''}</p>
  <h2>The honest read</h2>${a.map(x=>`<details class="read" ${['body','strength'].includes(x.tag)?'open':''}><summary>${esc(x.t)}</summary><p>${esc(x.b)}</p><p class="do">${esc(x.a)}</p></details>`).join('')}
  <h2>Lifts to put first</h2>${PRIORITY.map(([id,w])=>`<div class="row" data-a="ex" data-id="${esc(id)}"><div><b>${esc(by[id].n)}</b><small>${w}</small></div>${b[id]?.r?badge(b[id].r.i,28):''}</div>`).join('')}
  <h2>Attendance</h2><p class="lead">${at.plan?`${at.did} of ${at.plan} planned sessions in the last four weeks. ${at.did/at.plan>=.9?'That is how it is done.':at.did/at.plan>=.7?'Decent. Decent does not make a varsity roster.':'You will not outgrow missed sessions.'}`:'No sessions due yet. No excuses built up yet either.'}</p>
  <h2>Sets per muscle, last 7 days</h2><div class="vol">${TV.map(k=>{const v=vol[k]||0;return `<span>${cap(k)}</span><i class="bar"><i style="width:${Math.min(100,v/20*100)}%"></i><u></u></i><b>${fmt(v)}</b>`}).join('')}</div><p class="dim">The line marks 10 sets, a solid minimum for growth. Helper muscles count as half a set.</p>
  <h2>Bodyweight</h2>${chart(S.bws.map(x=>({d:x.d,v:x.lb})),'lb')}<div class="inline"><input id="bwin" inputmode="decimal" placeholder="Today's weight" aria-label="Today's weight in lb"><button class="sm" data-a="bw">Log</button></div>
  <h2>History</h2>${S.logs.filter(l=>!l.baseline).slice(-12).reverse().map(logRow).join('')||'<p class="dim">Nothing logged yet.</p>'}${S.logs.length>13?'<button class="ghost" data-a="allhist">All workouts</button>':''}
  <h2>Settings</h2><button class="ghost" data-a="profile">Edit my build</button><button class="ghost" data-a="export">Back up my data</button><label class="ghost filebtn">Restore a backup<input type="file" id="import" accept=".json,application/json"></label><button class="quiet" data-a="erase">Erase everything</button>
  <p class="dim">Everything is stored only on this phone. If you delete the app, it is gone, so back up now and then. Standards are this app's own, set from common adult male strength levels. Anything marked est. depends on the machine.</p>`;
};
const logRow=l=>`<div class="row" data-a="log" data-id="${l.id}"><div><b>${esc(l.name)}</b><small>${nice(l.d)}, ${l.items.reduce((n,i)=>n+i.sets.length,0)} sets${l.end?`, ${Math.max(1,Math.round((l.end-l.start)/6e4))} min`:''}</small></div></div>`;

// ---------- sheets ----------
let stack=[];
const sheet=(html,push)=>{const e=$('#sheet');if(push)stack.push(push);e.innerHTML=`<div class="scrim" data-a="close"></div><div class="panel" role="dialog" aria-modal="true"><button class="x" data-a="close" aria-label="Close">✕</button>${html}</div>`;e.hidden=false;document.body.classList.add('lock')};
const closeSheet=()=>{$('#sheet').hidden=true;$('#sheet').innerHTML='';document.body.classList.remove('lock');pick=null;editing=null};
const ask=(t,b,yes,fn)=>{sheet(`<h2>${t}</h2><p>${b}</p><button class="big" id="yes">${yes}</button><button class="ghost" data-a="close">Cancel</button>`);$('#yes').onclick=()=>{closeSheet();fn()}};
function exSheet(id){const e=by[id];if(!e)return;const b=bests()[id],t=thresholds(e,bw()),h=history(id).filter(x=>!x.baseline).reverse(),lf=liftFor(e),st=standard(e);
  const pts=h.map(x=>({d:x.d,v:x.sets.reduce((a,s)=>{const v=st?value(e,s,bw()):e.k==='cardio'?+s.min||0:+s.w||+s.r||+s.s||0;return !v?a:!a?v:t?.lower?Math.min(a,v):Math.max(a,v)},0)})).filter(p=>p.v);
  const show=v=>st.type==='total'?(/weighted/i.test(e.n)&&v-bw()>=2.5?`+${Math.ceil(v-bw())} lb`:`${bwReps(v,bw())} rep${bwReps(v,bw())>1?'s':''}`):st.type==='pace'?`${Math.floor(v)}:${String(Math.round(v%1*60)).padStart(2,'0')}`:fmt(v)+(t.unit==='reps'?'':' '+t.unit);
  sheet(`<h2>${esc(e.n)}</h2><p class="dim">${cap(e.pm.join(', '))}${e.sm.length?`, with ${esc(e.sm.join(', '))}`:''}. ${cap(e.eq)}.</p>
  ${b?`<div class="best">${b.r?badge(b.r.i,56):''}<div><b>${b.r?b.r.full:'Best'}</b><small>${esc(setText(e,b.s))} on ${nice(b.d)}</small></div></div>`:''}
  <div class="chips">${S.active?`<button data-a="addthis" data-id="${esc(id)}">Add to workout</button>`:`<button data-a="logthis" data-id="${esc(id)}">Log it now</button>`}${lf?`<button data-a="cam" data-k="${lf}">Check form</button>`:''}<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n+' exercise form')}" target="_blank" rel="noopener">Watch a demo</a></div>
  ${e.ins.length?`<h3>How to do it</h3><ol>${e.ins.map(i=>`<li>${esc(i)}</li>`).join('')}</ol>`:''}
  ${t?`<h3>${st.type==='total'?(/weighted/i.test(e.n)?'Added weight for one rep to reach each rank':'Strict reps in a row to reach each rank'):st.type==='load'?`One-rep max to reach each rank at ${bw()} lb`:st.type==='pace'?'Mile pace for each rank':'To reach each rank'}</h3><div class="std">${t.vals.map((v,i)=>`<span class="${b?.r&&b.r.i>=i+1?'got':''}">${badge(i+1,26)}${RANKS[i+1]}</span><b>${show(v)}</b>`).join('')}</div>${st.est?'<p class="dim">Estimated standard. Machines, cables and angles differ between gyms.</p>':''}`:'<p class="dim">Not ranked. This one is about quality, so chasing a number would miss the point.</p>'}
  <h3>Progress</h3>${chart(st?.type==='total'?pts.map(p=>({...p,v:bwReps(p.v,bw())})):pts,st?.type==='total'?'reps at bodyweight':st?.type==='load'?'lb est. max':t?.unit||'',t?.lower)}${h.slice(-6).reverse().map(x=>`<p class="hist"><span>${nice(x.d)}</span>${esc(x.sets.map(s=>setText(e,s)).join(', '))}</p>`).join('')}
  ${e.custom?`<button class="quiet" data-a="delex" data-id="${esc(id)}">Delete this exercise</button>`:''}`)}
function picker(title,fn){sheet(`<h2>${title}</h2>${libHead()}<div id="ll"></div>`);pick=fn;lib.n=40;$('#ll').innerHTML=libList()}
let editing=null;
function tplSheet(k){const t=S.plan.templates[k];sheet(`<label>Name<input id="tn" value="${esc(t.name)}"></label><label class="toggle"><input type="checkbox" id="topt" ${t.optional?'checked':''}> Optional day</label>
  ${t.slots.map((s,i)=>{const id=s.ids[(blockNo(S.plan.start,iso())+(s.swap||0))%s.ids.length],e=by[id]||{n:'Deleted exercise'};return `<div class="slot"><b>${esc(s.role==='weak'?'Weak point: '+e.n:e.n)}</b>${s.ids.length>1?`<small>Rotates with ${esc(s.ids.filter(x=>x!==id&&by[x]).map(x=>by[x].n).join(', '))}</small>`:''}<div class="four">${[['sets','Sets'],['lo','Min'],['hi','Max'],['rest','Rest s']].map(([f,l])=>`<label>${l}<input inputmode="numeric" id="t_${i}_${f}" data-slot="${i},${f}" value="${s[f]}"></label>`).join('')}</div><div class="chips"><button data-a="up" data-i="${i}">Up</button><button data-a="down" data-i="${i}">Down</button><button data-a="rmslot" data-i="${i}">Remove</button></div></div>`}).join('')}
  <button class="ghost" data-a="addslot">Add exercise</button><button class="big" data-a="close">Done</button><button class="quiet" data-a="rmtpl">Delete workout</button>`);editing=k}
function logSheet(id){const l=S.logs.find(x=>x.id===id);sheet(`<h2>${esc(l.name)}</h2><p class="dim">${nice(l.d)}</p>${l.items.map(i=>`<p class="hist"><b>${esc(by[i.ex]?.n||'Deleted exercise')}</b>${by[i.ex]?esc(i.sets.map(s=>setText(by[i.ex],s)).join(', ')):''}</p>`).join('')}<button class="ghost" data-a="editlog" data-id="${id}">Edit</button><button class="quiet" data-a="dellog" data-id="${id}">Delete workout</button>`)}

// ---------- rest timer ----------
let AC,tick;
const beep=()=>{try{for(const t of[0,.25,.5]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,AC.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+t+.18);o.connect(g).connect(AC.destination);o.start(AC.currentTime+t);o.stop(AC.currentTime+t+.2)}}catch{}navigator.vibrate?.([200,80,200])};
function tickRest(){const e=$('#rest'),c=$('#clock');if(c&&S.active)c.textContent=clock();const r=S.active?.restEnd;if(!r){e.hidden=true;return}
  const s=Math.ceil((r-Date.now())/1000);if(s<=0){if(s>-5)beep();S.active.restEnd=0;save();e.hidden=true;toast('Rest is over. Move.');return}
  e.hidden=false;const txt=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(!e.firstChild)e.innerHTML='<button data-a="rest" data-n="-15">-15</button><b></b><button data-a="rest" data-n="15">+15</button><button data-a="rest" data-n="0">Skip</button>';e.querySelector('b').textContent=txt}
setInterval(tickRest,500);
let wl;const wake=()=>{if(S.active&&document.visibilityState==='visible')navigator.wakeLock?.request('screen').then(l=>wl=l).catch(()=>{});else wl?.release?.().catch(()=>{})};
document.addEventListener('visibilitychange',()=>{wake();tickRest()});

// ---------- actions ----------
const A={
  tab:d=>{tab=d.t;lib.n=40;render(1)},close:()=>{const e=editing;closeSheet();if(e)render()},more:()=>{lib.n+=60;$('#ll').innerHTML=libList()},
  ex:d=>exSheet(d.id),
  start:d=>{const t=S.plan.templates[d.t];const items=t?slotsFor(d.t).map(newItem):[];S.active={id:uid(),name:t?t.name:'Open workout',start:Date.now(),d:iso(),tpl:d.t||null,items};save();tab='today';wake();render(1);if(!t)A.additem()},
  check:d=>{const it=S.active.items[d.i],s=it.sets[d.j],e=by[it.ex];
    if(s.done){s.done=false;save();return render()}
    const bad=need(e).find(k=>s[k]==null||s[k]===''||(k!=='w'&&!(s[k]>0)));if(bad)return toast(`Enter ${fields(e).find(f=>f[0]===bad)[1].toLowerCase()} first.`);
    s.done=true;s.bw=bw();const nx=it.sets[+d.j+1];if(nx&&!nx.done&&s.w!=null&&(e.k==='weight'||e.k==='bw'||e.k==='power'||e.k==='carry'))nx.w=s.w;
    if(it.rest>0)S.active.restEnd=Date.now()+it.rest*1000;save();render();tickRest();
    const r=rankSet(e,s,bw()),b=bests()[it.ex],cur=r?r.score:rawVal(e,s);const sess=S.active.items.flatMap(x=>x.ex===it.ex?x.sets.filter(q=>q.done&&q!==s):[]).map(q=>rankSet(e,q,bw())?.score??rawVal(e,q));
    if(b&&cur>Math.max(b.k,...sess)+1e-6)toast(r&&b.r&&r.i>b.r.i?`Rank up: ${r.full}.`:'New best.');
    else if((e.k==='weight'||e.k==='bw')&&s.r<it.lo)toast(`Under ${it.lo} reps. Rest longer or drop the weight.`)},
  addset:d=>{const it=S.active.items[d.i],l=it.sets.at(-1);it.sets.push(l?{...l,done:false,form:undefined}:blank(by[it.ex],it));save();render()},
  setmenu:d=>{sheet(`<h2>Set ${+d.j+1}</h2><button class="ghost" id="rm">Remove this set</button>`);$('#rm').onclick=()=>{const it=S.active.items[d.i];it.sets.splice(d.j,1);if(!it.sets.length)S.active.items.splice(d.i,1);save();closeSheet();render()}},
  swap:d=>{const it=S.active.items[d.i],e=by[it.ex],alts=it.alts.filter(i=>i!==it.ex&&by[i]);
    const same=EX.filter(x=>x.id!==it.ex&&x.k===e.k&&x.pm[0]===e.pm[0]&&!alts.includes(x.id)&&x.lv!=='expert'&&x.cat===e.cat).sort(()=>Math.random()-.5).slice(0,8).map(x=>x.id);
    sheet(`<h2>Swap ${esc(e.n)}</h2>${it.sets.some(s=>s.done)?'<p class="warn">Sets you finished stay logged. The rest move to the new lift.</p>':''}${[...alts,...same].map(i=>`<div class="row" data-a="doswap" data-i="${d.i}" data-id="${esc(i)}"><div><b>${esc(by[i].n)}</b><small>${cap(by[i].eq)}</small></div></div>`).join('')}<button class="ghost" id="br">Browse everything</button><button class="quiet" id="rmx">Remove from workout</button>`);
    $('#br').onclick=()=>picker('Swap for',id=>A.doswap({i:d.i,id}));$('#rmx').onclick=()=>{S.active.items.splice(d.i,1);save();closeSheet();render()}},
  doswap:d=>{const it=S.active.items[d.i],e=by[d.id],o=by[it.ex],keep=it.sets.filter(s=>s.done),left=it.sets.length-keep.length||1,sameK=e.k===o.k;
    const rg=sameK?{lo:it.lo,hi:it.hi}:defRange(e);const n=newItem({id:d.id,ids:[...new Set([...it.alts,d.id])],...rg,sets:left,rest:it.rest,role:'acc'});
    if(keep.length){it.sets=keep;S.active.items.splice(+d.i+1,0,n)}else S.active.items[d.i]=n;save();closeSheet();render()},
  additem:()=>picker('Add exercise',id=>A.addthis({id})),
  addthis:d=>{S.active.items.push(newItem({id:d.id,sets:3,rest:75,role:'acc',...defRange(by[d.id])}));save();closeSheet();tab='today';render();scrollTo(0,1e6)},
  logthis:d=>{S.active={id:uid(),name:by[d.id].n,start:Date.now(),d:iso(),tpl:null,items:[]};A.addthis(d)},
  picked:d=>pick?.(d.id),
  cam:d=>{closeSheet();openCamera($('#cam'),d.k,{heightIn:S.profile.inch,voice:S.voice})},
  formset:d=>{const it=S.active.items[d.i],e=by[it.ex],j=it.sets.findIndex(s=>!s.done);S.active.restEnd=0;
    openCamera($('#cam'),liftFor(e),{heightIn:S.profile.inch,voice:S.voice,title:esc(e.n),onDone:r=>{let s=it.sets[j];if(!s){A.addset(d);s=it.sets.at(-1)}
      if(r.key==='plank')s.s=r.hold;else if(r.best&&markInfo(e)){s.mark=r.best;s.r=r.n}else{s.r=r.n;s.form={clean:r.clean,n:r.n,score:r.score}}save();render();toast('Filled in. Check the weight, then tick it off.')}})},
  rest:d=>{if(+d.n)S.active.restEnd+=d.n*1000;else S.active.restEnd=0;save();tickRest()},
  finish:()=>{const A0=S.active,tot=A0.items.reduce((n,i)=>n+i.sets.length,0),items=A0.items.map(i=>({ex:i.ex,lo:i.lo,hi:i.hi,sets:i.sets.filter(s=>s.done)})).filter(i=>i.sets.length),n=items.reduce((a,i)=>a+i.sets.length,0);
    if(!n)return toast('You have not finished a single set.');
    const go=()=>{const was=S.logs.filter(l=>l.id!==A0.id),b0=bests(was),ov0=overall(b0);
      const log={id:A0.id,d:A0.d,name:A0.name,tpl:A0.tpl,start:A0.start,end:A0.end||Date.now(),items};S.logs=[...was,log].sort((a,b)=>(a.baseline?0:1)-(b.baseline?0:1)||a.d.localeCompare(b.d)||(a.start||0)-(b.start||0));S.active=null;save();wake();
      const b1=bests(),ups=[];for(const i of new Set(items.map(x=>x.ex))){const x=b1[i],y=b0[i];if(x&&(!y||x.k>y.k+1e-6))ups.push({e:by[i],x,y})}
      const ov1=overall(b1),miss=items.filter(i=>['weight','bw'].includes(by[i.ex].k)&&i.lo&&i.sets.some(s=>+s.r<i.lo)),formBad=items.filter(i=>i.sets.some(s=>s.form&&s.form.clean/s.form.n<.7));
      const prs=ups.filter(u=>u.y),pct=n/tot;
      sheet(`<h1>${pct>=.95?'Full session':pct>=.7?'Mostly done':'Cut short'}</h1><p class="lead">${n} of ${tot} sets in ${Math.max(1,Math.round((log.end-log.start)/6e4))} min. ${pct>=.95?(prs.length?'That one counted.':'All the work, no new bests. Add a rep somewhere next time.'):pct>=.7?'You left sets on the table.':'If you were hurt or sick, fine. If you were bored, that is on you.'}</p>
      ${ov0!=null&&Math.floor(ov1)>Math.floor(ov0)?`<div class="best">${badge(Math.floor(ov1),72)}<div><b>Overall rank up: ${rankName(ov1)}</b></div></div>`:''}
      ${prs.length?`<h3>New bests</h3>${prs.map(u=>`<div class="row">${u.x.r?badge(u.x.r.i,34):''}<div><b>${esc(u.e.n)}</b><small>${esc(setText(u.e,u.x.s))}${u.x.r?', '+u.x.r.full:''}${u.x.r&&u.y.r&&u.x.r.i>u.y.r.i?', up from '+u.y.r.name:''}</small></div></div>`).join('')}`:''}
      ${ups.length>prs.length?`<h3>First marks set</h3><p>${ups.filter(u=>!u.y).map(u=>esc(u.e.n)+(u.x.r?` (${u.x.r.full})`:'')).join(', ')}</p>`:''}
      ${miss.length?`<h3>Fell short</h3><p>${miss.map(i=>esc(by[i.ex].n)).join(', ')}: some sets were under the minimum reps. The weight stays or drops until you hit them.</p>`:''}
      ${formBad.length?`<h3>Fix your form</h3><p>${formBad.map(i=>esc(by[i.ex].n)).join(', ')}: too many reps failed the camera check.</p>`:''}<button class="big" data-a="close">Done</button>`);render(1)};
    if(n<tot)ask('Quit with sets left?',`You finished ${n} of ${tot}. Unticked sets are not saved.`,'Finish anyway',go);else go()},
  discard:()=>ask('Discard this workout?','Nothing from it will be saved.','Discard',()=>{S.active=null;save();render(1)}),
  tpl:d=>tplSheet(d.t),
  newtpl:()=>{const k='t'+uid();S.plan.templates[k]={name:'New workout',slots:[]};save();render();tplSheet(k)},
  addslot:()=>{const k=editing;picker('Add to workout',id=>{const e=by[id],r=defRange(e);S.plan.templates[k].slots.push({ids:[id],sets:e.k==='cardio'?1:3,...r,rest:e.k==='cardio'?0:75,role:e.k==='cardio'?'cardio':e.k==='power'?'power':'acc',note:''});save();pick=null;tplSheet(k)})},
  up:d=>move(+d.i,-1),down:d=>move(+d.i,1),rmslot:d=>{const k=editing;S.plan.templates[k].slots.splice(d.i,1);save();tplSheet(k)},
  rmtpl:()=>{const k=editing;ask('Delete this workout?','It comes off your week too. Past logs stay.','Delete',()=>{delete S.plan.templates[k];S.plan.week=S.plan.week.map(x=>x===k?null:x);save();render()})},
  newex:()=>sheet(`<form data-f="newex"><h2>Your own exercise</h2><label>Name<input id="n_n" required maxlength="60" value="${esc(lib.q)}"></label><label>Main muscle${sel('n_m',MUS().map(m=>[m,cap(m)]))}</label><label>Equipment${sel('n_e',EQ().map(m=>[m,cap(m)]))}</label><label>Track by${sel('n_k',[['weight','Weight and reps'],['bw','Bodyweight reps'],['time','Seconds'],['carry','Weight and yards'],['power','Explosive reps'],['cardio','Minutes and miles']])}</label><button class="big">Add it</button></form>`),
  delex:d=>ask('Delete this exercise?','Its logged sets will stop counting.','Delete',()=>{S.custom=S.custom.filter(e=>e.id!==d.id);if(S.active)S.active.items=S.active.items.filter(i=>i.ex!==d.id);index();save();render()}),
  muscle:d=>{const m=muscles()[d.m];sheet(`<h2>${cap(d.m)}</h2>${m?`<div class="best">${badge(Math.min(7,Math.floor(m.score)),56)}<div><b>${rankName(m.score)}</b><small>Average of your two best lifts for it</small></div></div>${m.list.slice(0,8).map(x=>`<div class="row" data-a="ex" data-id="${esc(x.ex.id)}">${badge(x.r.i,30)}<div><b>${esc(x.ex.n)}</b><small>${x.r.full}, ${esc(setText(x.ex,x.s))}</small></div></div>`).join('')}`:'<p>Nothing logged. You cannot claim what you have not measured.</p>'}<button class="ghost" data-a="find" data-m="${d.m}">Find ${d.m} exercises</button>`)},
  find:d=>{closeSheet();lib={q:'',m:d.m,e:'',n:40};tab='lifts';render(1)},
  bw:()=>{const v=num($('#bwin').value);if(!(v>60&&v<500))return toast('Enter a real bodyweight in lb.');S.bws=S.bws.filter(x=>x.d!==iso());S.bws.push({d:iso(),lb:v});S.profile.lb=v;save();render()},
  log:d=>logSheet(d.id),allhist:()=>sheet(`<h2>All workouts</h2>${S.logs.filter(l=>!l.baseline).reverse().map(logRow).join('')}`),
  dellog:d=>ask('Delete this workout?','Ranks and history will be recalculated.','Delete',()=>{S.logs=S.logs.filter(l=>l.id!==d.id);save();render()}),
  editlog:d=>{if(S.active)return toast('Finish or discard the workout you have open first.');const l=S.logs.find(x=>x.id===d.id);S.active={id:l.id,name:l.name,start:l.start,end:l.end,d:l.d,tpl:l.tpl,items:l.items.filter(i=>by[i.ex]).map(i=>({lo:0,hi:0,...i,rest:0,note:'',alts:[i.ex],why:'',sets:i.sets.map(s=>({...s,done:true}))}))};save();closeSheet();tab='today';render(1)},
  profile:()=>{sheet(setup({...S.profile,lb:bw()}))},
  export:async()=>{const txt=JSON.stringify(S),f=new File([txt],`liftoff-backup-${iso()}.json`,{type:'application/json'});
    try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
    sheet(`<h2>Back up my data</h2><p>Save the file, or copy the text and keep it in Notes.</p><a class="big" download="${f.name}" href="${URL.createObjectURL(f)}">Save file</a><button class="ghost" id="cp">Copy text</button><textarea readonly rows="5">${esc(txt)}</textarea>`);$('#cp').onclick=()=>navigator.clipboard.writeText(txt).then(()=>toast('Copied.'),()=>toast('Copy failed. Select the text yourself.'))},
  erase:()=>ask('Erase everything?','Every workout, rank and setting on this phone goes. There is no undo.','Erase it all',()=>{S=fresh();index();save();tab='today';render(1)}),
};
const defRange=e=>({weight:{lo:8,hi:12},bw:{lo:6,hi:12},time:{lo:20,hi:40},carry:{lo:20,hi:20},power:{lo:4,hi:4},cardio:{lo:15,hi:15}}[e.k]);
const move=(i,n)=>{const k=editing,s=S.plan.templates[k].slots;if(!s[i+n])return;[s[i],s[i+n]]=[s[i+n],s[i]];save();tplSheet(k)};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!AC)try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch{}AC?.resume?.();if(t&&!t.closest('#cam')){e.preventDefault();A[t.dataset.a]?.(t.dataset)}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.set){const[i,j,k]=t.dataset.set.split(',');S.active.items[i].sets[j][k]=num(t.value.replace(',','.'));save()}
  if(t.dataset.slot&&editing){const[i,f]=t.dataset.slot.split(','),v=Math.round(num(t.value)??-1);if(v>=(f==='rest'?0:1)&&v<=600){S.plan.templates[editing].slots[i][f]=f==='sets'?Math.min(10,v):v;save()}}
  if(t.id==='tn'&&editing){S.plan.templates[editing].name=t.value||'Workout';save()}
  if(t.id==='q'){lib.q=t.value;lib.n=40;$('#ll').innerHTML=libList()}});
document.addEventListener('focusin',e=>{if(e.target.dataset?.set)e.target.select?.()});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='fm'||t.id==='fe'){lib[t.id==='fm'?'m':'e']=t.value;lib.n=40;$('#ll').innerHTML=libList()}
  if(t.id==='topt'&&editing){S.plan.templates[editing].optional=t.checked;save()}
  if(t.id.startsWith('wk_')){S.plan.week[+t.id.slice(3)]=t.value||null;save()}
  if(t.id==='season'){S.plan.season=t.checked?'in':'off';save();render()}
  if(t.id==='camvoice'){S.voice=t.checked;save()}
  if(t.id==='import'){const f=t.files[0];t.value='';try{const d=JSON.parse(await f.text());if(d.v!==1||!Array.isArray(d.logs)||!d.plan?.templates||!d.profile||!Array.isArray(d.custom)||!Array.isArray(d.bws))throw 0;ask('Restore this backup?',`It has ${d.logs.filter(l=>!l.baseline).length} workouts and replaces what is on this phone.`,'Restore',()=>{S={...fresh(),...d};index();save();render(1)})}catch{toast('That file is not a Liftoff backup.')}}});
document.addEventListener('submit',e=>{e.preventDefault();const g=i=>document.getElementById(i)?.value;
  if(e.target.dataset.f==='newex'){const x={id:'c_'+uid(),n:g('n_n').trim(),eq:g('n_e'),lv:'intermediate',mc:'compound',cat:g('n_k')==='cardio'?'cardio':'strength',k:g('n_k'),pm:[g('n_m')],sm:[],ins:[],custom:true};if(!x.n)return;S.custom.push(x);index();save();closeSheet();render();return exSheet(x.id)}
  const n=k=>num(g(k)),p={age:n('p_age'),lb:n('p_lb'),inch:(n('p_ft')||0)*12+(n('p_in')||0),bf:n('p_bf'),years:n('p_years'),build:g('p_build'),arms:g('p_arms'),legs:g('p_legs'),sport:g('p_sport'),inj:g('p_inj').trim()};
  const bad=!(p.age>=10&&p.age<=100)?'Enter your age.':!(p.lb>=60&&p.lb<=500)?'Enter your bodyweight in lb.':!(p.inch>=48&&p.inch<=90)?'Enter your height in feet and inches.':p.bf!=null&&!(p.bf>=3&&p.bf<=60)?'Body fat should be between 3 and 60, or blank.':'';
  if(bad){const q=$('#err');q.textContent=bad;q.hidden=false;return}
  const first=!S.profile,changed=first||p.lb!==bw();S.profile=p;if(changed){S.bws=S.bws.filter(x=>x.d!==iso());S.bws.push({d:iso(),lb:p.lb})}
  if(first){S.plan=defaultPlan(iso());const items=[];for(const k in BIG){const v=n('b_'+k);if(v>0)items.push({ex:BIG[k],sets:[k==='pull'?{w:0,r:v,bw:p.lb}:{w:v,r:1,bw:p.lb}]})}if(items.length)S.logs.push({id:uid(),d:iso(),name:'Starting numbers',baseline:true,items});tab='me';navigator.storage?.persist?.().catch(()=>{})}
  save();closeSheet();render(1)});
// ---------- boot ----------
try{EX=await (await fetch(new URL('../data/exercises.json',import.meta.url))).json();index();if(S.active)S.active.items=S.active.items.filter(i=>by[i.ex]);render(1);wake()}
catch(e){console.error(e);$('#view').innerHTML='<p class="boot">Could not load. Check your connection and reopen the app.</p>'}
try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch{}
