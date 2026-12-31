// Strength standards and the wood-to-olympian ladder. Pure functions, no DOM.
export const RANKS=['Wood','Bronze','Silver','Gold','Diamond','Platinum','Obsidian','Olympian'];
export const COLORS=['#8f6242','#c98147','#aab3b8','#e6b92f','#63c7e8','#e9efe9','#8d6bd1','#ff5b3a'];
const REF_BW=165;
// Load as a multiple of bodyweight needed for Bronze..Olympian, at 165 lb.
const CURVE={
  press:[.5,.75,1,1.25,1.5,1.75,2.1],
  squat:[.75,1.1,1.4,1.75,2.1,2.5,2.9],
  dead:[1,1.35,1.75,2.1,2.5,2.9,3.3],
  pull:[1,1.17,1.33,1.5,1.67,1.85,2.1],   // bodyweight + added load
  dip:[1.03,1.2,1.4,1.6,1.8,2.05,2.35],
};
// [name pattern, factor on the curve, curve]. First match wins. Dumbbells are lb per hand.
const T=[
 [/farmer/i,.5,'press'],[/yoke/i,1,'squat'],[/suitcase/i,.45,'press'],
 [/clean and jerk|clean & jerk/i,.95,'press'],[/snatch.*(pull|deadlift|shrug|balance)/i,1.1,'press'],[/snatch/i,.68,'press'],[/clean (pull|deadlift|shrug)/i,1.35,'press'],[/\bclean\b/i,.9,'press'],[/push press|jerk/i,.85,'press'],
 [/trap bar jump/i,.45,'press'],[/trap bar deadlift/i,1.05,'dead'],
 [/romanian|stiff.?leg/i,.75,'dead'],[/sumo deadlift|conventional deadlift|barbell deadlift|axle deadlift/i,1,'dead'],[/deficit deadlift/i,.92,'dead'],[/rack pull|rickshaw/i,1.2,'dead'],[/deadlift/i,.85,'dead'],
 [/good morning/i,.75,'press'],[/hip thrust|glute bridge/i,1.2,'squat'],[/pull through/i,.75,'press'],
 [/single-leg press/i,1.3,'press'],[/leg press/i,2,'squat'],[/calf press/i,1.9,'squat'],[/seated calf|seated.*calf/i,.9,'press'],[/calf/i,1.15,'squat'],
 [/pendulum|belt squat/i,1.1,'squat'],[/hack squat/i,1.2,'squat'],[/front squat|safety bar|zercher/i,.82,'squat'],[/overhead squat/i,.6,'squat'],[/pause squat/i,.88,'squat'],[/speed box|speed squat/i,.75,'squat'],
 [/landmine squat/i,.6,'press'],[/split squat|lunge|step.?up/i,.75,'press'],[/pistol|sissy/i,.35,'press'],[/jump squat/i,.6,'press'],
 [/leg extension|leg-extension/i,.95,'press'],[/leg curl/i,.75,'press'],[/adduct|abduct|adductor|thigh/i,.95,'press'],[/kickback.*(glute|leg)|glute kick/i,.4,'press'],[/squat/i,1,'squat'],
 [/jm press/i,.6,'press'],[/close-grip.*bench|reverse triceps bench/i,.87,'press'],[/decline.*bench/i,1.04,'press'],[/incline.*bench/i,.82,'press'],[/pause bench|larsen/i,.93,'press'],[/guillotine/i,.8,'press'],[/floor press/i,.9,'press'],[/bench press/i,1,'press'],[/hammer strength incline/i,.9,'press'],[/chest press/i,1,'press'],
 [/butterfly|pec deck/i,.95,'press'],[/crossover|cable.*fly/i,.3,'press'],[/fly|flye/i,.4,'press'],[/pullover/i,.45,'press'],
 [/landmine.*(press|punch|jammer)/i,.42,'press'],[/upright row/i,.55,'press'],[/shrug/i,1.4,'press'],
 [/lateral raise|side raise/i,.36,'press'],[/front.*raise/i,.36,'press'],[/rear delt|rear lateral/i,.34,'press'],[/reverse (pec|fly|machine)/i,.55,'press'],[/face pull/i,.45,'press'],
 [/external rotation|internal rotation/i,.14,'press'],[/(shoulder|military|overhead|arnold).*press|press.*(shoulder)|bradford/i,.65,'press'],
 [/pulldown/i,1,'press'],[/pendlay|bent over.*row|bent-over.*row/i,.88,'press'],[/meadows|long bar|t-bar/i,.8,'press'],[/row/i,.95,'press'],
 [/wrist curl|finger curl/i,.45,'press'],[/hammer curl|zottman|cross body/i,.6,'press'],[/preacher|spider|concentration|drag|reverse.*curl/i,.4,'press'],[/curl/i,.58,'press'],
 [/pushdown/i,.5,'press'],[/kickback/i,.22,'press'],[/triceps|skull|french/i,.42,'press'],
 [/crunch|sit-up/i,.65,'press'],[/chop|pallof|twist|rotation|lift/i,.4,'press'],[/swing/i,.4,'press'],
];
const ONEHAND=/one.?arm|single.?arm|half-kneeling landmine|landmine rot|meadows/i;
export function isPull(ex){return /pull-?up|chin-?up/i.test(ex.n)&&!/band|scap/i.test(ex.n)}
export function isDip(ex){return /\bdips?\b/i.test(ex.n)&&!/bench dip|machine/i.test(ex.n)}
export function standard(ex){
  if(MARK[ex.id])return {type:'mark',...MARK[ex.id]};
  if(ex.k==='cardio')return RUN.test(ex.n)?{type:'pace',th:[11,9.5,8.25,7.25,6.5,5.75,5],lower:true,unit:'min/mile'}:null;
  if(ex.cat==='stretching'||ex.eq==='foam roller')return null;
  if(ex.k==='bw'){
    if(isPull(ex)&&!/one arm|muscle/i.test(ex.n))return {type:'total',curve:CURVE.pull};
    if(isDip(ex))return {type:'total',curve:CURVE.dip};
    if(/push-?up/i.test(ex.n)&&ex.lv!=='expert'&&!/scap/i.test(ex.n))return {type:'reps',th:[10,20,32,45,60,80,100],unit:'reps'};
    if(ex.eq==='band'||/y-t-w|scap|dead bug|bird dog/i.test(ex.n))return null;
    return {type:'reps',th:ex.lv==='expert'||/pistol|nordic|muscle|toes-to|towel/i.test(ex.n)?[1,3,6,9,13,18,25]:[8,16,26,38,52,70,100],unit:'reps',est:true};
  }
  if(ex.k==='time')return {type:'time',th:/l-sit|copenhagen/i.test(ex.n)?[5,12,22,35,50,70,100]:[20,45,75,120,180,240,360],unit:'sec',est:true};
  if(ex.k==='power'||(ex.k==='carry'&&!/farmer|suitcase|yoke/i.test(ex.n)))return null;
  const m=T.find(([r])=>r.test(ex.n));
  let f,c,est=false;
  if(m){f=m[1];c=CURVE[m[2]]}
  else{est=true;c=CURVE.press;const big=/quad|ham|glute|back|chest|lats/.test(ex.pm[0]);f=ex.mc==='compound'?(big?.85:.55):(big?.45:.3)}
  if(ex.eq==='dumbbell'&&!/goblet|suitcase/i.test(ex.n))f*=m&&/farmer/.test(String(m[0]))?1:/shoulder press|arnold|military/i.test(ex.n)?.5:.41;
  else if(ex.eq==='kettlebell'){f*=.42;est=true}
  else if(ex.eq==='cable'&&/one-arm|single-arm|lateral|crossover/i.test(ex.n))f*=.42;
  else if(/machine lateral raise/i.test(ex.n))f*=1.45;
  else if(/barbell|EZ/.test(ex.eq)&&ONEHAND.test(ex.n)&&!m)f*=.5;
  if(ex.eq==='machine'||ex.eq==='cable'||ex.eq==='landmine')est=true;
  return {type:'load',curve:c.map(v=>v*f),est};
}
const RUN=/jog|running_|running,|^running|outdoor running|treadmill.*run|tempo run/i;
const MARK={
  x_broad_jump:{th:[60,72,84,94,104,114,124],unit:'in',label:'Best jump (in)'},
  x_vertical_jump:{th:[14,18,22,26,30,34,40],unit:'in',label:'Best jump (in)'},
  x_60_yard_dash:{th:[8.6,8.1,7.6,7.2,6.9,6.7,6.4],unit:'sec',lower:true,label:'Best time (sec)'},
};
export const markInfo=ex=>MARK[ex.id]||null;
export const e1rm=(w,r,cap=20)=>r<=0||w<=0?0:r===1?w:w*(1+Math.min(r,cap)/30);
// strict bodyweight reps needed to match a total load (inverse of e1rm at bodyweight)
export const bwReps=(total,bw)=>total<=bw*(1+1e-9)?1:Math.max(2,Math.ceil((total/bw-1)*30-1e-6));
const scale=bw=>Math.pow(bw,2/3)*Math.pow(REF_BW,1/3);
// thresholds in the units you'd see in the gym, for this bodyweight
export function thresholds(ex,bw){
  const s=standard(ex);if(!s)return null;
  if(s.type==='load')return {...s,vals:s.curve.map(c=>c*scale(bw)),unit:'lb'};
  if(s.type==='total')return {...s,vals:s.curve.map(c=>c*scale(bw)),unit:'lb total'};
  return {...s,vals:s.th};
}
export function value(ex,set,bw){
  const s=standard(ex);if(!s)return 0;
  if(s.type==='mark')return +set.mark||0;
  if(s.type==='pace')return set.mi>=1&&set.min>0?set.min/Math.pow(set.mi,1.06):0; // Riegel mile equivalent
  if(s.type==='time')return +set.s||0;
  if(s.type==='reps')return +set.r||0;
  if(s.type==='total')return e1rm((set.bw||bw)+(+set.w||0),+set.r||0,60); // high-rep sets must be able to reach every rank
  if(ex.k==='carry')return +set.w||0;
  return e1rm(+set.w||0,+set.r||0);
}
export function rankOf(v,vals,lower){
  if(!v)return null;
  const x=lower?-v:v,t=lower?vals.map(n=>-n):vals;
  let i=0;while(i<7&&x>=t[i]-1e-9)i++;
  let frac;
  if(i===0)frac=lower?Math.max(0,Math.min(.99,1-(v-vals[0])/vals[0])):Math.max(0,Math.min(.99,v/vals[0]));
  else if(i===7)frac=Math.min(.99,Math.abs(v-vals[6])/(Math.abs(vals[6]-vals[5])||1));
  else frac=(x-t[i-1])/(t[i]-t[i-1]);
  const div=['III','II','I'][Math.min(2,Math.floor(frac*3))];
  return {i,frac,score:i+frac,name:RANKS[i],full:i===7?'Olympian':RANKS[i]+' '+div,next:i<7?vals[i]:null};
}
export function rankSet(ex,set,bw){
  const b=set.bw||bw,t=thresholds(ex,b);if(!t)return null;
  const v=value(ex,set,b);const r=rankOf(v,t.vals,t.lower);
  return r&&{...r,v,bw:b,type:t.type,unit:t.unit,est:!!t.est,lower:!!t.lower};
}
export const rankName=score=>{const i=Math.max(0,Math.min(7,Math.floor(score)));return i===7?'Olympian':RANKS[i]+' '+['III','II','I'][Math.min(2,Math.floor((score-i)*3))]};
