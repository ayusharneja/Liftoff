// Form engine. Takes 33 pose landmarks per frame, counts reps, flags faults. Pure, no DOM.
const P={nose:0,earL:7,earR:8,mouthL:9,mouthR:10,shL:11,shR:12,elL:13,elR:14,wrL:15,wrR:16,hipL:23,hipR:24,knL:25,knR:26,anL:27,anR:28,heL:29,heR:30,toL:31,toR:32};
const deg=180/Math.PI,d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const ang=(a,b,c)=>{const u=Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-b.y,c.x-b.x);let v=Math.abs(u*deg);return v>180?360-v:v};
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const max=(f,k)=>Math.max(...f.map(x=>x[k])),min=(f,k)=>Math.min(...f.map(x=>x[k]));
const F=(id,pts,cue,why)=>({id,pts,cue,why});
const fx={ // cue is spoken, why is shown
  shallow:F('shallow',40,'Too high. Get deeper.','Hips never got below the knees. That is a partial squat.'),
  lean:F('lean',15,'Chest up.','You folded forward and turned it into a back exercise. Brace harder or drop weight.'),
  goodmorning:F('goodmorning',20,'Hips and chest together.','Your hips shot up before your chest. The weight is beating your legs.'),
  heels:F('heels',20,'Heels down.','Your heels came off the floor. Sit back into the whole foot.'),
  dive:F('dive',12,'Control it down.','You dropped instead of lowering. Take about two seconds.'),
  cave:F('cave',30,'Knees out.','Your knees caved in. Push them over your toes. If you cannot, the weight is too heavy.'),
  nolock:F('nolock',20,'Finish the rep.','You stopped short of lockout.'),
  squatty:F('squatty',15,'Hips back. Less knee.','You squatted the hinge. Push the hips back and keep the shins still.'),
  hipshoot:F('hipshoot',25,'Hips too fast.','Your legs straightened before the bar moved up with them, so your lower back did the lift.'),
  drift:F('drift',15,'Keep it close.','The weight drifted away from your legs.'),
  leanback:F('leanback',20,'Ribs down. Stop leaning.','You leaned back to press. That loads your lower back.'),
  halfpress:F('halfpress',25,'Lock it out.','Elbows never straightened overhead.'),
  sag:F('sag',25,'Hips up.','Your hips sagged. Squeeze your glutes and abs.'),
  pike:F('pike',15,'Hips down.','Your hips are too high. That is a shortcut.'),
  halfdown:F('halfdown',30,'Go lower.','You cut the bottom off the rep.'),
  swing:F('swing',25,'Stop swinging.','You used body English. Drop the weight and do it with the muscle.'),
  noext:F('noext',20,'Full stretch.','You never straightened your arms at the bottom.'),
  nochin:F('nochin',35,'Chin over the bar.','Your chin did not clear your hands. That is not a pull-up.'),
  elbow:F('elbow',20,'Pin your elbows.','Your elbow wandered, so other muscles took over.'),
  shortpull:F('shortpull',25,'Pull higher.','You did not finish the row. Get the elbow past your ribs.'),
  toohigh:F('toohigh',12,'Shoulder height only.','You raised past shoulder height and shrugged it.'),
  toolow:F('toolow',25,'Higher.','You did not reach shoulder height.'),
  uneven:F('uneven',15,'Even it up.','One arm is doing more than the other.'),
  shins:F('shins',15,'Fix your feet.','Your shins are not vertical at the top. Move your feet so the glutes work.'),
  stiff:F('stiff',15,'Land softer.','You landed on stiff legs. Bend and absorb it.'),
};
const ecc=f=>{const i=f.findIndex(x=>x===f.reduce((a,b)=>b.v<a.v?b:a));return i<0?9:(f[i].t-f[0].t)/1000};
const bottom=f=>f.reduce((a,b)=>b.v<a.v?b:a);
// metric: joint angle that drives the rep. rest: value at the start position. dir -1 means it shrinks during the rep.
// tried: how far it must travel to count as an attempt.
export const LIFTS={
 squat:{n:'Squat',view:'side',need:['sh','hip','kn','an'],m:'knee',dir:-1,rest:155,tried:128,setup:'Phone at hip height, 8 to 10 feet away, side-on. Whole body in frame.',good:'Hip crease below knee, chest up, heels down.',
  check(f,b){const o=[],z=bottom(f);if(z.depth<-.04)o.push(fx.shallow);if(max(f,'lean')>52)o.push(fx.lean);
   const i=f.indexOf(z),up=f.slice(i);if(up.length>4&&!o.includes(fx.lean)){const mid=up[Math.floor(up.length*.4)];if(mid.lean-z.lean>10)o.push(fx.goodmorning)}
   if(f.map(x=>x.heelUp).sort((x,y)=>x-y)[Math.floor(f.length*.7)]-b.heelUp>.09)o.push(fx.heels);if(ecc(f)<.6)o.push(fx.dive);return o}},
 squatfront:{n:'Squat (knee check)',view:'front',need:['sh','hip','kn','an'],both:true,m:'drop',dir:-1,rest:-.12,tried:-.3,setup:'Phone at hip height, 8 feet in front of you. Feet and head in frame.',good:'Knees stay over your toes the whole way.',
  check(f,b){const o=[];if(min(f,'kneeRatio')<Math.min(.82,b.kneeRatio*.8))o.push(fx.cave);return o}},
 lunge:{n:'Lunge / split squat',view:'side',need:['sh','hip','kn','an'],m:'kneeMin',dir:-1,rest:145,tried:125,setup:'Side-on, phone at knee to hip height.',good:'Front thigh parallel, front heel down, torso tall.',
  check(f){const o=[],z=bottom(f);if(z.v>105)o.push(fx.halfdown);if(max(f,'lean')>42)o.push(fx.lean);if(ecc(f)<.5)o.push(fx.dive);return o}},
 deadlift:{n:'Deadlift',view:'side',need:['sh','hip','kn','an','wr'],m:'hip',dir:-1,rest:158,tried:125,setup:'Side-on at hip height, 8 to 10 feet back. Plates can hide your ankles, so angle it slightly in front.',good:'Bar close, hips and chest rise together, stand all the way up.',
  check(f,b){const o=[],z=bottom(f),i=f.indexOf(z),up=f.slice(i);if(up.length>4){const mid=up[Math.floor(up.length*.4)];if(mid.knee-z.knee>22&&mid.hip-z.hip<10)o.push(fx.hipshoot)}
   if(Math.max(...up.map(x=>x.barOff))>.42)o.push(fx.drift);if(max(up.slice(-4),'hip')<163&&f.end<163)o.push(fx.nolock);return o}},
 rdl:{n:'Romanian deadlift',view:'side',need:['sh','hip','kn','an','wr'],m:'hip',dir:-1,rest:158,tried:130,setup:'Side-on at hip height, 8 feet back.',good:'Hips back, soft knees, weight sliding down the thighs.',
  check(f){const o=[],z=bottom(f);if(z.knee<128)o.push(fx.squatty);if(z.v>118)o.push(fx.halfdown);if(max(f,'barOff')>.42)o.push(fx.drift);if(ecc(f)<.6)o.push(fx.dive);return o}},
 pushup:{n:'Push-up',view:'side',need:['sh','el','wr','hip','an'],m:'elbow',dir:-1,rest:150,tried:125,setup:'Phone on the floor, side-on, 6 feet away.',good:'Straight line from shoulder to ankle, chest near the floor.',
  check(f){const o=[];if(bottom(f).v>100)o.push(fx.halfdown);if(med(f.map(x=>x.sag))>.06)o.push(fx.sag);else if(med(f.map(x=>x.sag))<-.13)o.push(fx.pike);return o}},
 bench:{n:'Bench press',view:'side',need:['sh','el','wr'],m:'elbow',dir:-1,rest:150,tried:125,setup:'Side-on at bench height, 6 feet away, arm nearest the phone in clear view. The rack will block some angles.',good:'Down to the chest under control, wrists over elbows, full lockout.',noView:true,
  check(f){const o=[];if(bottom(f).v>95)o.push(fx.halfdown);if(ecc(f)<.6)o.push(fx.dive);return o}},
 press:{n:'Overhead / landmine press',view:'side',need:['sh','el','wr','hip'],m:'elbow',dir:1,rest:105,tried:130,setup:'Side-on at chest height, 8 feet back.',good:'Ribs down, straight arm at the top.',
  check(f,b){const o=[];if(max(f,'elbow')<155)o.push(fx.halfpress);if(min(f,'lean')<b.lean-14&&min(f,'lean')<-10)o.push(fx.leanback);return o}},
 row:{n:'Row',view:'side',need:['sh','el','wr','hip'],m:'elbow',dir:-1,rest:145,tried:122,setup:'Side-on at hip height, working arm nearest the phone.',good:'Torso still, elbow past the ribs, full stretch.',
  check(f,b){const o=[];if(max(f,'lean')-min(f,'lean')>18)o.push(fx.swing);if(max(f,'elbowBack')<.02)o.push(fx.shortpull);return o}},
 pullup:{n:'Pull-up',view:'front',need:['sh','el','wr'],both:true,m:'elbow',dir:-1,rest:145,tried:115,setup:'Facing you or from behind, 8 feet away, bar and hips in frame.',good:'Dead hang, chin over hands, no kicking.',noView:true,
  check(f,b){const o=[];if(max(f,'chin')<0)o.push(fx.nochin);if(max(f,'hipX')-min(f,'hipX')>.45||max(f,'kneeUp')-b.kneeUp>.35)o.push(fx.swing);if(f.restMax<150)o.push(fx.noext);return o}},
 curl:{n:'Curl',view:'side',need:['sh','el','wr','hip'],m:'elbow',dir:-1,rest:140,tried:100,setup:'Side-on at waist height, 6 feet away.',good:'Elbow pinned, body still, all the way down.',
  check(f,b){const o=[];if(max(f,'lean')-min(f,'lean')>12)o.push(fx.swing);if(max(f,'armFwd')-b.armFwd>32)o.push(fx.elbow);if(f.restMax<147)o.push(fx.noext);if(bottom(f).v>75)o.push(fx.halfdown);return o}},
 pushdown:{n:'Triceps pushdown',view:'side',need:['sh','el','wr','hip'],m:'elbow',dir:1,rest:100,tried:125,setup:'Side-on at waist height, 6 feet away.',good:'Elbows pinned, arm fully straight.',
  check(f,b){const o=[];if(max(f,'elbow')<155)o.push(fx.nolock);if(max(f,'armFwd')-min(f,'armFwd')>28)o.push(fx.elbow);if(max(f,'lean')-min(f,'lean')>14)o.push(fx.swing);return o}},
 lateral:{n:'Lateral raise',view:'front',need:['sh','el','wr','hip'],both:true,m:'abd',dir:1,rest:32,tried:50,setup:'Face the phone at chest height, 7 feet away. Arms must fit in frame.',good:'Elbows to shoulder height, both sides level, no heave.',
  check(f){const o=[];const t=max(f,'abd');if(t<72)o.push(fx.toolow);if(t>112)o.push(fx.toohigh);const z=f.reduce((a,b)=>b.abd>a.abd?b:a);if(z.abdDiff>18)o.push(fx.uneven);return o}},
 hipthrust:{n:'Hip thrust',view:'side',need:['sh','hip','kn','an'],m:'hip',dir:1,rest:135,tried:148,setup:'Side-on at bench height, 7 feet away.',good:'Hips fully open, shins vertical at the top.',
  check(f){const o=[],z=f.reduce((a,b)=>b.hip>a.hip?b:a);if(z.hip<163)o.push(fx.nolock);if(z.shin>20)o.push(fx.shins);return o}},
 plank:{n:'Plank',view:'side',need:['sh','hip','an'],hold:true,setup:'Phone on the floor, side-on, 6 feet away.',good:'Straight line, no sag.',live(x){return x.sag>.07?fx.sag:x.sag<-.15?fx.pike:null}},
 jump:{n:'Vertical jump test',view:'front',need:['sh','hip','kn','an'],both:true,jump:true,m:'rise',setup:'Face the phone at hip height, 10 feet back, with 3 feet of space above your head. Stand still for two seconds first.',good:'Biggest jump you have, quiet landing, knees over toes.'},
};
// which camera check fits a library exercise
export function liftFor(ex){
  const n=ex.n;
  if(ex.k==='cardio'||ex.cat==='stretching'||ex.eq==='foam roller')return null;
  if(/vertical jump/i.test(n))return 'jump';
  if(/jump|throw|toss|slam|jerk|snatch|clean|sled|carry|walk|bound|get-up|sprint|pistol|kneeling squat|jefferson|one leg|high box|pass through/i.test(n))return null;
  if(/split squat|lunge|step-up/i.test(n)&&!/lateral|side/i.test(n))return 'lunge';
  if(/romanian|stiff.?leg|good morning/i.test(n))return 'rdl';
  if(/deadlift/i.test(n)&&!/one-arm|one-leg|car dead/i.test(n))return 'deadlift';
  if(/leg press|calf|sissy|squat to press/i.test(n))return null;
  if(/squat/i.test(n)&&!/cossack|overhead|side|lying/i.test(n))return 'squat';
  if(/hip thrust|glute bridge/i.test(n)&&!/single/i.test(n))return 'hipthrust';
  if(/push-?up/i.test(n)&&!/plyo|pike|scap|plank|handstand|depth/i.test(n))return 'pushup';
  if(/(pull|chin)-?up/i.test(n)&&!/scap|one arm|muscle/i.test(n))return 'pullup';
  if(/^(weighted )?plank$/i.test(n))return 'plank';
  if(/bench press|chest press|larsen/i.test(n))return 'bench';
  if(/(shoulder|military|arnold|landmine).*press|push press/i.test(n)&&!/to press|punch/i.test(n))return 'press';
  if(/lateral raise/i.test(n)&&!/lying|incline|rear|seated bent/i.test(n))return 'lateral';
  if(/pushdown/i.test(n)&&!/incline/i.test(n))return 'pushdown';
  if(/\brow\b|rows\b/i.test(n)&&!/upright|renegade|inverted|suspended|to press|high|rear/i.test(n))return 'row';
  if(/curl/i.test(n)&&!/wrist|leg|ham|finger|nordic|lying|preacher|concentration|spider|overhead|high|lower back|over|plate/i.test(n))return 'curl';
  return null;
}
export function features(p,side,base){
  const S=k=>p[P[k+side]],sh=S('sh'),el=S('el'),wr=S('wr'),hip=S('hip'),kn=S('kn'),an=S('an'),he=S('he'),to=S('to');
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const L=Math.max(20,d(sh,hip)),TL=base?.L||L;
  const face=Math.sign(to.x-he.x)||1;
  const hL=p[P.hipL],hR=p[P.hipR],sL=p[P.shL],sR=p[P.shR],hm=mid(hL,hR),sm=mid(sL,sR);
  const kL=ang(hL,p[P.knL],p[P.anL]),kR=ang(hR,p[P.knR],p[P.anR]);
  const aL=ang(hL,sL,p[P.elL]),aR=ang(hR,sR,p[P.elR]);
  const lineY=sh.y+(an.y-sh.y)*((hip.x-sh.x)/((an.x-sh.x)||1e-6));
  const mouth=mid(p[P.mouthL],p[P.mouthR]),wm=mid(p[P.wrL],p[P.wrR]);
  const body=d(sh,an)||1;
  const signed=Math.atan2((el.x-sh.x)*face,el.y-sh.y)-Math.atan2((hip.x-sh.x)*face,hip.y-sh.y);
  return {L,knee:ang(hip,kn,an),kneeMin:Math.min(kL,kR),hip:ang(sh,hip,kn),elbow:ang(sh,el,wr),
   lean:Math.atan2((sh.x-hip.x)*face,hip.y-sh.y)*deg,depth:(hip.y-kn.y)/TL,heelUp:(to.y-he.y)/TL,
   shin:Math.abs(Math.atan2(kn.x-an.x,an.y-kn.y)*deg),barOff:(wr.x-mid(an,to).x)*face/TL,
   sag:(hip.y-lineY)/body,elbowBack:-face*((el.x-sh.x)*(hip.y-sh.y)-(el.y-sh.y)*(hip.x-sh.x))/L/TL,
   armFwd:signed*deg,abd:(aL+aR)/2,abdDiff:Math.abs(aL-aR),
   kneeRatio:Math.abs(p[P.knL].x-p[P.knR].x)/Math.max(8,Math.abs(p[P.anL].x-p[P.anR].x)),
   drop:base?-(hm.y-base.hipY)/TL:0,rise:base?(base.hipY-hm.y):0,hipY:hm.y,
   chin:(wm.y-mouth.y)/TL,hipX:hm.x/TL,kneeUp:-(mid(p[P.knL],p[P.knR]).y-hm.y)/TL,
   shW:Math.abs(sL.x-sR.x)/Math.max(20,d(sm,hm)),tall:mid(p[P.anL],p[P.anR]).y-p[P.nose].y,ankY:mid(p[P.anL],p[P.anR]).y};
}
export class FormSession{
  constructor(key,opt={}){this.key=key;this.lift=LIFTS[key];this.heightIn=opt.heightIn||68;this.reset()}
  reset(){this.pts=null;this.reps=[];this.base=null;this.baseBuf=[];this.state='setup';this.frames=[];this.restMax=0;this.hold=0;this.badHold=0;this.last=null;this.side=null;this.sideN=0;this.cueAt=0;this.lostAt=0}
  push(lm,w,h,t){
    const L=this.lift,out={rep:null,cue:null,msg:'',ok:false,faultNow:null};
    if(!lm){out.msg='I cannot see you.';this.lost(t);return out}
    const vis=k=>Math.min(1,lm[P[k]].visibility??1),mean=s=>L.need.reduce((a,k)=>a+vis(k+s),0)/L.need.length;
    if(this.state!=='rep'){const s=mean('L')>=mean('R')?'L':'R';if(!this.side)this.side=s;else if(s!==this.side&&Math.abs(mean('L')-mean('R'))>.15&&++this.sideN>8){this.side=s;this.sideN=0}}
    const NAME={sh:'shoulders',hip:'hips',kn:'knees',an:'ankles',el:'elbows',wr:'wrists'};
    const inF=k=>{const q=lm[P[k]];return vis(k)>.45&&q.x>-.02&&q.x<1.02&&q.y>-.02&&q.y<1.02};
    const miss=L.need.find(k=>!(L.both?inF(k+'L')&&inF(k+'R'):inF(k+this.side)));
    const raw=lm.map(q=>({x:q.x*w,y:q.y*h})),dt=this.last?Math.min(.5,(t-this.last)/1000):.033;this.last=t;
    const a=1-Math.exp(-dt/(L.jump?.02:.06));
    this.pts=this.pts?this.pts.map((q,i)=>({x:q.x+(raw[i].x-q.x)*a,y:q.y+(raw[i].y-q.y)*a})):raw;
    if(miss){out.msg=`I cannot see your ${NAME[miss]}. Move the phone or step back.`;this.lost(t);return out}
    this.lostAt=0;
    let f=features(this.pts,this.side,this.base);f.t=t;out.ok=true;out.f=f;
    if(!L.noView&&!L.hold&&this.state!=='rep'){
      if(L.view==='side'&&f.shW>.62&&f.lean<35){out.msg='Turn side-on to the phone.';if(this.state==='setup')return out}
      if(L.view==='front'&&f.shW<.38){out.msg='Face the phone.';if(this.state==='setup')return out}
    }
    if(L.hold){
      const bad=L.live(f);const flat=Math.abs(this.pts[P['sh'+this.side]].y-this.pts[P['an'+this.side]].y)<Math.abs(this.pts[P['sh'+this.side]].x-this.pts[P['an'+this.side]].x)*.7;
      if(!flat){out.msg='Get into a plank.';return out}
      if(bad){this.badHold+=dt;out.faultNow=bad;if(t-this.cueAt>2500&&this.badHold>.6){out.cue=bad;this.cueAt=t}}else this.hold+=dt;
      out.msg=bad?bad.cue:'Holding.';return out;
    }
    const rel=L.m==='drop'||L.jump;
    if(this.state==='setup'){
      // need a short still moment in the start position to learn this body's baseline
      const okRest=rel?f.kneeMin>150:(L.dir<0?f[L.m]>=L.rest:f[L.m]<=L.rest);
      if(!okRest){this.baseBuf=[];out.msg=L.dir>0?'Get to the bottom position and hold still.':'Get into the start position and hold still.';return out}
      this.baseBuf.push(f);const b0=this.baseBuf[0];
      if(Math.abs(f.hipY-b0.hipY)>f.L*.08){this.baseBuf=[f]}
      if(t-this.baseBuf[0].t<500||this.baseBuf.length<5){out.msg='Hold still.';return out}
      this.base={};for(const k in f)this.base[k]=med(this.baseBuf.map(x=>x[k]));
      this.state='rest';this.restMax=0;out.msg='Go.';out.ready=true;return out;
    }
    if(L.jump)return this.jump(f,t,out);
    const v=L.dir<0?f[L.m]:-f[L.m],R=L.dir<0?L.rest:-L.rest,T=L.dir<0?L.tried:-L.tried,hys=Math.abs(R-T)*.18;f.v=v;
    if(this.state==='rest'){
      this.restMax=Math.max(this.restMax,f[L.m]);
      if(v<R-hys){this.state='rep';this.frames=[f]}
    }else{
      this.frames.push(f);if(this.frames.length>1200)this.frames.shift();
      if(v>=R){ // back at start
        this.pend=this.pend||t;
        if(t-this.pend>90||v>R+hys){
          const fr=this.frames;this.frames=[];this.state='rest';this.pend=0;
          if(Math.min(...fr.map(x=>x.v))<=T&&fr[fr.length-1].t-fr[0].t>250){fr.end=f[L.m];fr.restMax=this.restMax;this.done(L.check(fr,this.base),fr,out,t)}
          this.restMax=f[L.m];
        }
      }else this.pend=0;
    }
    return out;
  }
  jump(f,t,out){
    const inch=this.heightIn*.88/this.base.tall,up=f.rise*inch;out.live=up;
    if(this.state==='rest'){if(up>4&&this.base.ankY-f.ankY>this.base.L*.03){this.state='rep';this.frames=[f]}}
    else{this.frames.push(f);if(up<1){this.landT=this.landT||t;if(t-this.landT>350){const fr=this.frames,pk=max(fr,'rise')*inch,land=fr.slice(fr.findIndex(x=>x.rise===max(fr,'rise')));
      this.frames=[];this.state='rest';this.landT=0;const o=[];if(min(land,'kneeRatio')<Math.min(.8,this.base.kneeRatio*.75))o.push(fx.cave);if(max(land.map(x=>({z:-x.rise*inch})),'z')<3)o.push(fx.stiff);
      this.done(o,fr,out,t);out.rep.inches=Math.round(pk*2)/2}}else this.landT=0}
    return out;
  }
  done(faults,fr,out,t){const pts=Math.max(0,100-faults.reduce((a,x)=>a+x.pts,0));const rep={n:this.reps.length+1,score:pts,clean:!faults.length,faults:faults.map(x=>x.id),sec:(fr[fr.length-1].t-fr[0].t)/1000};this.reps.push(rep);out.rep=rep;faults.sort((a,b)=>b.pts-a.pts);out.cue=faults[0]||null}
  lost(t){this.lostAt=this.lostAt||t;if(t-this.lostAt>1500&&this.state==='rep'){this.state='rest';this.frames=[]}}
  summary(){
    const n=this.reps.length,clean=this.reps.filter(r=>r.clean).length,c={};this.reps.forEach(r=>r.faults.forEach(k=>c[k]=(c[k]||0)+1));
    const faults=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,x])=>({...fx[k],count:x}));
    const score=n?Math.round(this.reps.reduce((a,r)=>a+r.score,0)/n):0;
    let verdict;
    if(this.lift.hold){const tot=this.hold+this.badHold;verdict=tot<1?'No hold recorded.':this.badHold>tot*.2?`${Math.round(this.badHold)} of your ${Math.round(tot)} seconds were out of position. They do not count.`:'Solid line. Add time.'}
    else if(!n)verdict='No full reps seen. Check the camera angle before you blame the app.';
    else if(clean===n)verdict='Every rep passed. Add weight next time if the reps were there.';
    else if(clean/n>=.7)verdict=`${n-clean} of ${n} reps were sloppy. Close, but close is how bad habits start.`;
    else if(clean/n>=.35)verdict=`Only ${clean} of ${n} reps were clean. Same weight again until that flips.`;
    else verdict=`${clean} clean out of ${n}. Drop the weight 10 to 20% and do it properly.`;
    return {n,clean,score,faults,verdict,hold:Math.round(this.hold),badHold:Math.round(this.badHold),best:Math.max(0,...this.reps.map(r=>r.inches||0))};
  }
}
export const POINTS=P;
