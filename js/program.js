// Default program, load suggestions and the build analysis. Pure functions, no DOM.
import {e1rm,thresholds,rankSet,standard} from './ranks.js';
const s=(ids,sets,lo,hi,rest,role,note)=>({ids,sets,lo,hi,rest,role,note:note||''});
export function defaultPlan(startISO){
  return {start:startISO,season:'off',week:['legsA','push',null,'legsB','pull','jog',null], // Monday first
  templates:{
    legsA:{name:'Legs: strength',slots:[
      s(['Front_Box_Jump','x_trap_bar_jump','x_kneeling_jump'],4,3,3,60,'power','Full effort. Stop the set if you slow down.'),
      s(['Barbell_Squat'],4,4,6,150,'main','Hip crease below the knee or the rep does not count.'),
      s(['x_pendulum_squat','Leg_Press','Hack_Squat'],3,8,12,90,'acc'),
      s(['Seated_Leg_Curl','x_nordic_hamstring_curl','Lying_Leg_Curls'],3,8,12,60,'acc','Hamstrings pull when you sprint to first. Train them.'),
      s(['Standing_Calf_Raises','x_pogo_hops','Seated_Calf_Raise'],2,12,15,45,'acc'),
      s(['x_incline_treadmill_walk'],1,12,12,0,'cardio','Hands off the rails.')]},
    push:{name:'Push',slots:[
      s(['x_med_ball_shot_put_throw','Medicine_Ball_Chest_Pass','x_plyo_push_up'],4,4,4,60,'power','Throw it like you mean it. 8 to 12 lb.'),
      s(['Barbell_Bench_Press_-_Medium_Grip'],4,4,6,150,'main','Use safeties or a spotter.'),
      s(['x_half_kneeling_landmine_press','x_landmine_rotational_punch_press'],3,6,8,75,'acc','Easier on a throwing shoulder than heavy overhead pressing.'),
      s(['x_hammer_strength_incline_press','Incline_Dumbbell_Press','x_hammer_strength_chest_press'],3,8,12,75,'acc'),
      s(['x_cable_lateral_raise','x_machine_lateral_raise'],2,12,15,45,'acc'),
      s(['Triceps_Pushdown_-_Rope_Attachment','Triceps_Overhead_Extension_with_Rope','Dip_Machine'],2,10,12,45,'acc'),
      s(['x_bike_sprint_intervals'],1,12,12,0,'cardio','8 rounds: 15 seconds all out, 45 easy.')]},
    legsB:{name:'Legs: explosive',slots:[
      s(['x_broad_jump','Lateral_Bound','x_single_leg_broad_jump'],4,3,3,60,'power','Stick every landing for two seconds.'),
      s(['Trap_Bar_Deadlift'],4,3,5,150,'main','Push the floor away. Fast up, controlled down.'),
      s(['x_dumbbell_bulgarian_split_squat','x_landmine_reverse_lunge','x_dumbbell_lateral_lunge'],3,6,8,75,'acc','Per leg.'),
      s(['x_heavy_sled_push','x_sled_sprint','x_reverse_sled_drag'],4,20,20,75,'acc','20 yards per set.'),
      s(['x_copenhagen_plank','x_cossack_squat'],2,15,25,45,'acc','Groin insurance for hard cuts. Per side.'),
      s(['x_stair_climber_intervals'],1,10,10,0,'cardio','Stay off the handles.')]},
    pull:{name:'Pull and rotation',slots:[
      s(['x_med_ball_rotational_scoop_toss','x_med_ball_step_behind_throw','x_med_ball_side_slam'],4,4,4,60,'power','Per side. Hips first, hands last. This is bat speed work.'),
      s(['Weighted_Pull_Ups'],4,5,8,120,'main','Dead hang at the bottom, chin over the bar.'),
      s(['x_chest_supported_row_machine','x_meadows_row','Seated_Cable_Rows'],3,8,12,75,'acc'),
      s(['Dumbbell_Bench_Press','x_single_arm_dumbbell_bench_press'],3,6,10,75,'weak','Second pressing dose of the week.'),
      s(['x_cable_external_rotation_at_90_degrees','Face_Pull'],2,12,15,45,'acc','Arm care. Light and strict.'),
      s(['Hammer_Curls','Incline_Dumbbell_Curl','Zottman_Curl'],2,8,12,45,'acc'),
      s(['Bicycling_Stationary'],1,8,8,0,'cardio','Easy spin to finish.')]},
    jog:{name:'Mid-distance jog',optional:true,slots:[
      s(['x_mid_distance_jog','x_tempo_run','x_400m_repeats'],1,22,22,0,'cardio','Skip it if you had practice or your legs are cooked.')]},
  }};
}
// The slot that attacks whatever lags most
const WEAK={
  bench:{ids:['Dumbbell_Bench_Press','x_single_arm_dumbbell_bench_press'],lo:6,hi:10,note:'Your press is behind, so it gets a second dose.'},
  squat:{ids:['x_belt_squat','x_front_foot_elevated_split_squat'],lo:8,hi:10,note:'Your squat is behind, so your quads get a second dose.'},
  dead:{ids:['Romanian_Deadlift','x_hip_thrust_machine'],lo:6,hi:10,note:'Your hinge is behind, so it gets a second dose.'},
  pull:{ids:['x_iso_lateral_lat_pulldown','x_single_arm_half_kneeling_pulldown'],lo:8,hi:12,note:'Your pull is behind, so it gets extra volume.'},
};
export const BIG={squat:'Barbell_Squat',bench:'Barbell_Bench_Press_-_Medium_Grip',dead:'Barbell_Deadlift',pull:'Pullups'};
export const BIGNAME={squat:'Squat',bench:'Bench',dead:'Deadlift',pull:'Pull-ups'};
export function weakest(big){ // big:{squat:{score}..}
  const e=Object.entries(big).filter(([,r])=>r);if(e.length<2)return null;
  return e.sort((a,b)=>a[1].score-b[1].score)[0][0];
}
export const weekNo=(start,now)=>Math.max(0,Math.floor((new Date(now+'T12:00')-new Date(start+'T12:00'))/6048e5));
export const blockNo=(start,now)=>Math.floor(weekNo(start,now)/4);
export function resolve(tpl,plan,now,weak){
  const b=blockNo(plan.start,now),deload=weekNo(plan.start,now)%4===3,inS=plan.season==='in';
  return tpl.slots.map((sl,i)=>{
    let x={...sl};
    if(sl.role==='weak'&&weak&&WEAK[weak])x={...x,...WEAK[weak]};
    const id=x.ids[(b+(sl.swap||0))%x.ids.length];
    let sets=x.sets;
    if(x.role!=='cardio'){if(deload)sets=Math.max(1,Math.ceil(sets*.6));else if(inS)sets=Math.max(2,sets-1)}
    return {...x,slot:i,id,sets,deload};
  });
}
export function estMinutes(slots){
  let t=6;for(const x of slots)t+=x.role==='cardio'?x.hi:(x.sets*(x.role==='power'?20:38)+Math.max(0,x.sets-1)*x.rest+100)/60;
  return Math.round(t);
}
const r5=v=>Math.max(5,Math.round(v/5)*5);
const LOWER=/quad|ham|glute|lower back|calves/;
// history: newest first [{d,sets:[{w,r,done}]}]
export function suggest(ex,lo,hi,history,bw,deload,anchors){
  const h=history.find(x=>!x.baseline&&x.sets.some(k=>k.r));
  const out=(w,why)=>({w:deload&&w>0?Math.floor(w*.85/5)*5:w,r:hi,why:deload?'Deload week: about 15% lighter and fewer sets. Leave fresh.':why});
  if(ex.k!=='weight'&&ex.k!=='bw')return {w:null,r:hi,why:''};
  if(h){
    const top=Math.max(...h.sets.map(k=>+k.w||0)),work=h.sets.filter(k=>(+k.w||0)===top&&k.r);
    const step=ex.eq==='dumbbell'?5:LOWER.test(ex.pm[0])&&ex.mc==='compound'?10:5;
    const worst=Math.min(...work.map(k=>+k.r));
    if(work.length>=Math.min(2,h.sets.length)&&worst>=hi)return {...out(top+step,`You hit ${hi} on every set at ${top}. Add ${step} lb.`),r:deload?hi:lo};
    if(worst<lo){
      const h2=history.filter(x=>!x.baseline&&x.sets.some(k=>k.r))[1];
      const miss2=h2&&Math.max(...h2.sets.map(k=>+k.w||0))>=top&&Math.min(...h2.sets.filter(k=>k.r).map(k=>+k.r))<lo;
      if(miss2&&top>0)return {...out(ex.k==='bw'&&top<=5?0:r5(top*.9),`Missed ${lo} reps twice at ${top}. Drop 10% and earn it back.`),r:hi};
      return {...out(top,`Last time you got ${worst}. The minimum is ${lo}. Same weight until you own it.`),r:lo};
    }
    return {...out(top,`Beat last time: ${work.map(k=>k.r).join(', ')} at ${top}.`),r:Math.min(hi,worst+1)};
  }
  const base=history.find(x=>x.baseline),std=standard(ex);
  if(base&&std){
    const b=base.sets[0];
    if(std.type==='total'){const one=e1rm(bw+(+b.w||0),+b.r),w=one/(1+(hi+2)/30)-bw;return {...out(w>=5?Math.floor(w/5)*5:0,'Set from your starting numbers, with two reps in reserve.'),r:lo}}
    if(std.type==='load')return {...out(r5(e1rm(+b.w,+b.r)/(1+(hi+2)/30)),'Set from your starting numbers, with two reps in reserve.'),r:lo};
  }
  // no history: read across from the closest big lift at the same rank, then take 15% off
  if(std&&anchors){
    const g=/chest|shoulders|triceps/.test(ex.pm[0])?'bench':/lats|back|biceps|traps/.test(ex.pm[0])?'pull':/ham|glute|lower/.test(ex.pm[0])?'dead':'squat';
    const a=anchors[ex.n.includes('Deadlift')?'dead':g];
    if(a&&std.type!=='reps'&&ex.pm[0]!=='abdominals'){
      const v=thresholds(ex,bw).vals,i=Math.min(6,a.i),one=i===0?v[0]*a.frac:v[i-1]+(v[i]-v[i-1])*a.frac;
      if(std.type==='total'){const w=one/(1+(hi+2)/30)-bw;return {...out(w>=5?Math.floor(w/5)*5:0,'First time here. Estimated from your other lifts.'),r:lo}}
      return {...out(r5(one/(1+hi/30)*.85),'First time here. This is an estimate from your other lifts, so adjust it on set one.'),r:lo};
    }
  }
  return {w:ex.k==='bw'?0:null,r:lo,why:ex.k==='bw'?'Bodyweight first. Add load when it gets easy.':`Pick a weight that leaves you two reps short of failure at ${hi}.`};
}
// Blunt read on the build. Every line comes from the numbers entered.
export function analyse(p,big,bw){
  const out=[],add=(t,b,a,tag)=>out.push({t,b,a,tag});
  const lean=p.bf?Math.round(bw*(1-p.bf/100)):null,fat=lean?bw-lean:null,kg=bw/2.2046;
  const young=p.age&&p.age<18;
  if(p.bf){
    if(p.bf>=17&&p.bf<25)add(`About ${fat} lb of you is fat and ${lean} lb is not`,
      `At ${p.bf}% you are carrying weight that does not help you accelerate, cut or jump. It also hides muscle you already built. Body fat guesses are easily off by 4 points, so treat this as a rough number.`,
      young?`Do not crash diet. You are still growing, and starving that costs you strength, height and speed. Keep your weight about level, train hard, fix food quality and let height and muscle change the ratio.`
           :`Hold weight steady or lose half a pound a week while your lifts climb. If lifts drop, you are cutting too hard.`,'body');
    else if(p.bf>=25)add(`Conditioning and body fat are holding you back`,`At about ${p.bf}% you move a lot of weight that produces no force.`,young?'Talk to a parent and your doctor about food before you change how much you eat. Your job here is four sessions and daily movement.':'Aim to lose about half a pound to one pound a week while keeping every lift moving.','body');
    else if(p.bf<10)add('You are lean enough',`At about ${p.bf}% there is nothing to cut.`,'Eat more. Muscle and speed need fuel.','body');
    else add('Body fat is not your problem',`About ${p.bf}% is a good place to train from.`,'Put your attention on the bar.','body');
  }
  if(p.build==='stocky')add('A thick build is good for force and bad for excuses','You put on size easily, so more bodybuilding volume is the lazy choice. What you lack is speed per pound.','Jump, throw and sprint first while fresh, lift heavy second, chase a pump last. Keep the conditioning in every session.','body');
  else if(p.build==='lean')add('You do not gain easily','That usually means you eat less than you think.','Eat a real meal within two hours of every session and put compound lifts first.','body');
  const lv=[];
  if(p.legs==='long')lv.push('Long legs make you fold forward in a squat. Raise your heels or use the safety bar and pendulum.');
  else if(p.legs==='short')lv.push('Short legs suit an upright squat. Yours should be strong, with no excuses about depth.');
  if(p.arms==='long')lv.push('Long arms help your deadlift and hurt your bench. Expect a longer press and build triceps.');
  else if(p.arms==='short')lv.push('Short arms help your bench and make conventional deadlifts harder. Pull with the trap bar.');
  if(p.legs==='average'&&p.arms==='average')add('Your proportions give you no excuse','Average arms and legs mean no lift is off the table and none gets a free pass. A weak lift is a training problem.','Squat to full depth, bench to the chest, pull with the trap bar.','levers');
  else if(lv.length)add('How your levers change your lifts',lv.join(' '),'Pick the variation that fits and then get strong at it.','levers');
  const have=Object.entries(big).filter(([,r])=>r).sort((a,b)=>a[1].score-b[1].score);
  if(have.length>1){
    const w=have[0],b=have[have.length-1],gap=b[1].score-w[1].score;
    add(`${BIGNAME[w[0]]} ${w[0]==='pull'?'are':'is'} your weakest big lift: ${w[1].full}`,
      gap>=.6?`Your best is ${BIGNAME[b[0]].toLowerCase()} at ${b[1].full}. That gap is big. The weak one has not been trained as hard or as well as the strong one.`:`Your best is ${BIGNAME[b[0]].toLowerCase()} at ${b[1].full}. The gap is small, so you are balanced. You are also not outstanding at anything yet.`,
      {bench:'You press twice a week: heavy barbell on push day, dumbbells on pull day.',squat:'Squat heavy once and do single-leg work on the second leg day. Full depth only.',dead:'Trap bar every week plus hamstring work. Stop skipping hinges.',pull:'Do your pull-ups first and add weight only when every rep starts from a dead hang.'}[w[0]],'strength');
  }
  if(big.squat&&big.dead&&big.squat.v/big.dead.v<.75)add('Your squat trails your deadlift',`You squat ${Math.round(big.squat.v/big.dead.v*100)}% of what you pull. Around 80 to 85% is a common balance.`,'Extra quad volume on both leg days.','strength');
  if(p.years>=2&&have.length){const avg=have.reduce((a,[,r])=>a+r.score,0)/have.length;if(avg<4.5)add(`${p.years} years in and your big lifts average ${['Wood','Bronze','Silver','Gold','Diamond'][Math.min(4,Math.floor(avg))]}`,
    `${avg<3?'That is behind what steady training should have given you.':'That is decent. It is not special.'} These standards are for grown men and I am not grading you on a curve.`,'Log every set. Add weight when the app says to and at no other time.','strength');}
  if(p.sport==='baseball')add('Baseball wants rotation, legs and a healthy arm','A big bench does not raise bat speed by itself. Force from the ground, turned through the hips, does.','Med ball throws, trap bar, single-leg work and sled. Arm care every week. Heavy barbell overhead pressing is left out on purpose because you throw.','sport');
  add('What happens outside the gym',`Aim for ${Math.round(kg*1.4/5)*5} to ${Math.round(kg*2/5)*5} g of protein a day and ${young?'8 to 10':'7 to 9'} hours of sleep.`,'If you sleep six hours, no program will save you.','recovery');
  if(young)add('No max attempts alone','The app estimates your max from sets of three or more, so you never need a true single to rank up.','Bench and squat inside safeties or with a spotter. Sharp or lasting joint pain means stop and tell a parent or trainer.','safety');
  return out;
}
export const PRIORITY=[
  ['Trap_Bar_Deadlift','Most force into the ground for the least technique cost. Carries to sprinting and jumping.'],
  ['Barbell_Squat','Main driver of leg size and strength.'],
  ['x_dumbbell_bulgarian_split_squat','You run, throw and swing off one leg at a time.'],
  ['Barbell_Bench_Press_-_Medium_Grip','Chest and triceps mass you can measure.'],
  ['Weighted_Pull_Ups','Builds the lats that slow your arm down after a throw.'],
  ['x_half_kneeling_landmine_press','Presses overhead at an angle that suits a throwing shoulder.'],
  ['x_med_ball_rotational_scoop_toss','Closest thing in the gym to a swing.'],
  ['x_heavy_sled_push','First-step power and conditioning with almost no soreness.'],
  ['x_nordic_hamstring_curl','Protects hamstrings when you sprint.'],
];
