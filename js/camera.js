// Camera and video UI around the form engine. Frames are processed on the phone and never stored or sent.
import {LIFTS,FormSession,POINTS as P} from './form.js';
let model=null,run=null;
const B=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[28,30],[30,32]];
const rel=p=>new URL('../vendor/'+p,import.meta.url).href;
async function load(){
  if(model)return model;
  const {PoseLandmarker}=await import(rel('vision_bundle.mjs'));
  const files={wasmLoaderPath:rel('vision_wasm_internal.js'),wasmBinaryPath:rel('vision_wasm_internal.wasm')};
  const mk=delegate=>PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:rel('pose_landmarker_full.task'),delegate},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minTrackingConfidence:.5});
  try{model=await mk('GPU')}catch(e){console.warn('GPU pose failed, using CPU',e);model=await mk('CPU')}
  return model;
}
const say=(t,on)=>{if(!on||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.1;speechSynthesis.speak(u)}catch{}};
export function openCamera(el,key,{heightIn,voice=true,title,onDone}){
  const L=LIFTS[key];el.hidden=false;document.body.classList.add('camopen');let v=voice;
  const close=()=>{stop();el.hidden=true;el.innerHTML='';document.body.classList.remove('camopen')};
  const stop=()=>{if(!run)return;run.on=false;cancelAnimationFrame(run.raf);run.stream?.getTracks().forEach(t=>t.stop());if(run.url)URL.revokeObjectURL(run.url);run.lock?.release?.().catch(()=>{});try{speechSynthesis.cancel()}catch{}run=null};
  const intro=(err='')=>{
    el.innerHTML=`<div class="camintro"><button class="x" data-c="close" aria-label="Close">✕</button><h2>${title||L.n}</h2>
     <p class="cue">${L.setup}</p><p>What passes: ${L.good}</p>
     ${key==='deadlift'||key==='rdl'||key==='row'?'<p class="warn">The camera cannot see a rounded back. Film yourself or ask a trainer to watch that part.</p>':''}
     ${err?`<p class="warn">${err}</p>`:''}
     <button class="big" data-c="front">Start, screen facing me</button><button class="ghost" data-c="back">Start with back camera</button>
     <label class="ghost filebtn">Check a video I already have<input type="file" accept="video/*" id="camfile"></label>
     <label class="toggle"><input type="checkbox" id="camvoice" ${v?'checked':''}> Speak reps and corrections</label>
     <p class="dim">First use downloads about 23 MB, then it works offline. Video stays on this phone and is never saved.</p></div>`;
    el.querySelector('#camfile').onchange=e=>{const f=e.target.files[0];if(f)start({file:f})};
    el.querySelector('#camvoice').onchange=e=>v=e.target.checked;
  };
  el.onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;
    if(c==='close')close();if(c==='front')start({facing:'user'});if(c==='back')start({facing:'environment'});if(c==='stop')finish();if(c==='again')intro();
    if(c==='save'){const s=el._sum;close();onDone?.(s)}};
  async function start(src){
    stop();const me=run={on:true};say(' ',v);
    el.innerHTML=`<div class="stage"><video playsinline muted></video><canvas></canvas><div class="hud"><b id="cn">0</b><span id="cl">${L.hold?'seconds':L.jump?'jumps':'reps'}</span></div><div class="cambar" id="cm">Loading the form checker</div><button class="big stop" data-c="stop">End set</button><button class="x" data-c="close" aria-label="Close">✕</button></div>`;
    const vid=el.querySelector('video'),cv=el.querySelector('canvas'),g=cv.getContext('2d'),msg=el.querySelector('#cm'),num=el.querySelector('#cn');
    if(src.facing==='user')el.querySelector('.stage').classList.add('mirror');
    try{
      if(src.file){me.url=URL.createObjectURL(src.file);vid.src=me.url}
      else{
        if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'NoCam'});
        const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:src.facing,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
        if(!me.on){st.getTracks().forEach(t=>t.stop());return}me.stream=st;vid.srcObject=st;
      }
      await load();if(!me.on)return;
      if(!src.file)navigator.wakeLock?.request('screen').then(l=>{if(me.on)me.lock=l;else l.release()}).catch(()=>{});
      await vid.play();
    }catch(e){console.error(e);if(!me.on)return;stop();
      return intro(e.name==='NotAllowedError'?'Camera access is blocked. On iPhone open Settings, Apps, Safari, Camera and choose Allow. You can also check a recorded video.':e.name==='NoCam'?'Live camera is not available here. It needs the installed app on an https address. Checking a recorded video still works.':'That did not start. If this is your first time, you need a connection for the download. '+(e.message||''))}
    const s=me.s=new FormSession(key,{heightIn});let last=-1,red=0,badSet=[],lastTs=0,shown='';
    const show=(t,c)=>{const k=t+c;if(k===shown)return;shown=k;msg.textContent=t;msg.className='cambar '+(c||'')};
    show(L.setup);
    const HOT={shallow:['hip','kn'],lean:['sh','hip'],goodmorning:['sh','hip'],heels:['an','he'],cave:['kn'],elbow:['el'],sag:['hip'],pike:['hip'],swing:['sh','hip'],leanback:['sh','hip']};
    const loop=()=>{
      if(!me.on)return;
      if(src.file&&vid.ended)return finish();
      if(vid.readyState>=2&&vid.currentTime!==last&&vid.videoWidth){
        last=vid.currentTime;const now=Math.max(lastTs+1,performance.now());lastTs=now;
        const t=src.file?vid.currentTime*1000:now,w=vid.videoWidth,h=vid.videoHeight;
        if(cv.width!==w){cv.width=w;cv.height=h}
        let r;try{r=model.detectForVideo(vid,now)}catch(e){console.error(e);stop();return intro('The form checker crashed. Try again.')}
        const lm=r.landmarks[0],o=s.push(lm,w,h,t);
        g.clearRect(0,0,w,h);
        if(lm){const lw=Math.max(4,w/140);const hot=new Set();if(now<red)for(const k of badSet)for(const j of HOT[k]||[]){hot.add(P[j+'L']);hot.add(P[j+'R'])}
          g.lineCap='round';for(const[a,b]of B){if((lm[a].visibility??1)<.4||(lm[b].visibility??1)<.4)continue;g.strokeStyle=hot.has(a)&&hot.has(b)?'#ff5b3a':o.ok?'#f4efe4':'#8b908c';g.lineWidth=lw;g.beginPath();g.moveTo(lm[a].x*w,lm[a].y*h);g.lineTo(lm[b].x*w,lm[b].y*h);g.stroke()}
          for(let i=11;i<33;i++){if((lm[i].visibility??1)<.4||(i>16&&i<23))continue;g.fillStyle=hot.has(i)?'#ff5b3a':'#141615';g.strokeStyle='#f4efe4';g.lineWidth=lw/2;g.beginPath();g.arc(lm[i].x*w,lm[i].y*h,lw*1.2,0,7);g.fill();g.stroke()}}
        if(o.ready)say('Go',v);
        if(o.rep){num.textContent=o.rep.n;const extra=o.rep.inches?o.rep.inches+' inches. ':'';red=now+1600;badSet=o.rep.faults;
          show(o.cue?extra+o.cue.cue:extra+(L.jump?'Good landing.':'Clean.'),o.cue?'bad':'good');say(o.cue?extra+o.cue.cue:extra||String(o.rep.n),v);me.hold=now+1800}
        else if(L.hold){num.textContent=Math.floor(s.hold);if(o.msg)show(o.msg,o.faultNow?'bad':'');if(o.cue){say(o.cue.cue,v);red=now+1500;badSet=[o.cue.id]}}
        else if(o.msg&&now>(me.hold||0))show(o.msg,o.ok?'':'warnbar');
      }
      me.raf=requestAnimationFrame(loop)};
    loop();
  }
  function finish(){
    const s=run?.s;stop();if(!s)return intro();
    const r=el._sum={...s.summary(),key};
    el.innerHTML=`<div class="camintro"><button class="x" data-c="close" aria-label="Close">✕</button><h2>${title||L.n}</h2>
     <div class="scorebig">${L.hold?`<b>${r.hold}s</b><span>good hold</span>`:L.jump&&r.best?`<b>${r.best}"</b><span>best jump, give or take 2 inches</span>`:`<b>${r.clean}/${r.n}</b><span>clean reps, form score ${r.score}</span>`}</div>
     <p class="cue">${r.verdict}</p>${r.faults.map(f=>`<div class="fault"><b>${f.cue}</b><span>${f.count} of ${r.n}</span><p>${f.why}</p></div>`).join('')}
     ${onDone&&(r.n||r.hold)?'<button class="big" data-c="save">Put this in my set</button>':''}<button class="ghost" data-c="again">Go again</button></div>`;
  }
  intro();
}
