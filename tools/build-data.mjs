// Builds data/exercises.json from free-exercise-db (Unlicense data) plus the extra lifts below.
// usage: node tools/build-data.mjs path/to/exercises.json
import fs from 'fs';
const src=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const rename={Bicycling_Stationary:'Stationary Bike',Trap_Bar_Deadlift:'Trap Bar Deadlift',Barbell_Squat:'Barbell Back Squat',
'Barbell_Bench_Press_-_Medium_Grip':'Barbell Bench Press','Barbell_Incline_Bench_Press_-_Medium_Grip':'Incline Barbell Bench Press',Barbell_Deadlift:'Conventional Deadlift',Pullups:'Pull-Up'};
const eqm={'body only':'bodyweight',other:'other',null:'other','foam roll':'foam roller','kettlebells':'kettlebell','e-z curl bar':'EZ bar','medicine ball':'med ball',bands:'band'};
const kindOf=x=>{
 if(x.category==='cardio')return 'cardio';
 if(x.category==='stretching'||x.equipment==='foam roll')return 'time';
 if(/farmer|yoke|carry/i.test(x.name))return 'carry';
 if(/plank|\bhold\b|isometric|vacuum/i.test(x.name))return 'time';
 if(/weighted pull|parallel bar dip|dips? - |ring dips|^chin-up|pullups/i.test(x.name))return 'bw';
 if(x.category==='plyometrics'||x.equipment==='medicine ball')return 'power';
 if(/sled|prowler/i.test(x.name))return 'carry';
 if(x.equipment==='body only'||x.equipment==='bands')return 'bw';
 return 'weight';};
const out=src.map(x=>({id:x.id,n:rename[x.id]||x.name,eq:eqm[x.equipment]||x.equipment,lv:x.level,mc:x.mechanic,cat:x.category,k:kindOf(x),pm:x.primaryMuscles,sm:x.secondaryMuscles||[],ins:x.instructions}));
const X=(n,eq,k,cat,mc,pm,sm,ins,lv='intermediate')=>out.push({id:'x_'+n.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/_$/,''),n,eq,lv,mc,cat,k,pm:pm.split(','),sm:sm?sm.split(','):[],ins:ins.split('|')});
const S='strength',P='plyometrics',C='compound',I='isolation',W='weight';
// landmine
X('Half-Kneeling Landmine Press','landmine',W,S,C,'shoulders','chest,triceps,abdominals','Kneel with the knee on the pressing side down and the bar end at your shoulder.|Squeeze the glute of the down knee and keep your ribs down.|Press up and forward, letting the shoulder blade reach at the top.|Lower to the shoulder under control. Do every rep on one side, then switch.');
X('Landmine Rotational Punch Press','landmine',W,S,C,'shoulders','abdominals,glutes,triceps','Stand side-on to the anchor with the bar end at your back shoulder.|Load the back hip, then drive the back foot and turn the hips first.|Finish with the arm punching the bar out as the hips face it.|Reset fully each rep. If it is slow, it is too heavy.');
X('Landmine Squat To Press','landmine',W,S,C,'quadriceps','shoulders,glutes,triceps','Hold the bar end at your chest with both hands.|Squat with elbows inside the knees.|Drive up fast and let leg speed carry the press.');
X('Landmine Romanian Deadlift','landmine',W,S,C,'hamstrings','glutes,lower back','Straddle or stand behind the bar end holding it with both hands.|Push hips straight back with soft knees until the hamstrings stop you.|Drive the hips through to stand.');
X('Landmine Reverse Lunge','landmine',W,S,C,'quadriceps','glutes,shoulders','Hold the bar end at the shoulder of the working leg.|Step back, drop the back knee close to the floor.|Push through the whole front foot to stand.');
X('Meadows Row','landmine',W,S,C,'middle back','lats,biceps','Stand side-on to the bar end in a staggered stance and grip the sleeve overhand.|Brace the free forearm on the front thigh.|Row the elbow high and back, pause, lower all the way to a stretch.');
// med ball
X('Med Ball Rotational Scoop Toss','med ball','power',P,C,'abdominals','glutes,shoulders','Stand side-on to a solid wall with the ball at your back hip.|Shift into the back leg, then stride and let the hips turn before the arms.|Throw as hard as you can. Reset completely between reps.|Use a 6 to 10 lb ball. When speed drops, the set is over.');
X('Med Ball Shot Put Throw','med ball','power',P,C,'chest','abdominals,shoulders,triceps','Stand side-on to a wall with the ball at your back shoulder, elbow up.|Load the back hip, turn, and punch the ball into the wall.|Keep the front side firm so the energy goes into the ball.');
X('Med Ball Step-Behind Throw','med ball','power',P,C,'abdominals','glutes,shoulders','Start side-on to the wall. Step the back foot behind the front.|Stride toward the wall and throw from the hip.|Hips lead, hands follow.');
X('Med Ball Side Slam','med ball','power',P,C,'abdominals','lats,shoulders','Lift the ball overhead.|Rotate and slam it outside one foot as hard as possible.|Alternate sides. Use a ball that does not bounce into your face.');
X('Half-Kneeling Med Ball Side Toss','med ball','power',P,C,'abdominals','glutes','Kneel side-on to a wall with the inside knee up.|Turn from the hips and throw across your body without falling forward.');
// jumps and sprint work
X('Broad Jump','bodyweight','power',P,C,'quadriceps','glutes,hamstrings,calves','Swing the arms back, load the hips, and jump forward as far as you can.|Land quietly on the whole foot with knees over toes.|Stick each landing for two seconds.');
X('Single-Leg Broad Jump','bodyweight','power',P,C,'glutes','quadriceps,calves','Jump forward off one leg and land on two at first.|Progress to a one-leg landing only when you can hold it still.');
X('Vertical Jump','bodyweight','power',P,C,'quadriceps','glutes,calves','Dip fast, swing the arms, and jump straight up.|Land with bent knees tracking over your toes.|Rest 45 seconds or more between hard reps.');
X('Trap Bar Jump','barbell','power',P,C,'quadriceps','glutes,hamstrings,calves','Load 20 to 30% of your trap bar deadlift.|Start from a quarter dip and jump as high as you can with long arms.|Land soft and reset each rep.');
X('Pogo Hops','bodyweight','power',P,I,'calves','quadriceps','Bounce on the balls of your feet with nearly straight knees.|Spend as little time on the floor as possible.');
X('Depth Drop','bodyweight','power',P,C,'quadriceps','glutes,calves','Step off a 12 to 18 inch box.|Land on both feet and freeze. No noise, no knee cave.');
X('Kneeling Jump','bodyweight','power',P,C,'glutes','quadriceps','Kneel tall, swing the arms, and snap the hips to land on your feet in a squat.');
X('Plyo Push-Up','bodyweight','power',P,C,'chest','triceps,shoulders','Lower under control, then push hard enough for your hands to leave the floor.|Catch with bent elbows. Use a raised surface if you grind the reps.');
X('Flying 10-Yard Sprint','bodyweight','power',P,C,'hamstrings','glutes,quadriceps,calves','Build up over 20 yards, then sprint flat out for 10.|Walk back and rest at least 90 seconds. This is speed work, so being tired ruins it.');
X('60-Yard Dash','bodyweight','power',P,C,'hamstrings','glutes,quadriceps,calves','Warm up fully with skips and build-ups.|Sprint 60 yards. Rest 3 minutes or more.');
X('Lateral Shuffle To Sprint','bodyweight','power',P,C,'glutes','quadriceps,calves','Take a base-stealing lead.|Shuffle twice, then cross over and sprint 10 yards.');
// lower body
X('Dumbbell Bulgarian Split Squat','dumbbell',W,S,C,'quadriceps','glutes,hamstrings','Rear foot on a bench, front foot far enough out that the heel stays down.|Drop straight down until the front thigh is at least parallel.|Drive through the whole front foot. Finish one leg, then switch.');
X('Front-Foot-Elevated Split Squat','dumbbell',W,S,C,'quadriceps','glutes','Front foot on a 2 to 4 inch plate.|Lower until the hamstring covers the calf.|Keep the torso tall and drive up.');
X('Belt Squat','machine',W,S,C,'quadriceps','glutes','Clip in, stand tall, release the safety.|Sit down between your hips as deep as you can with heels flat.|Stand hard without locking out sloppily.','beginner');
X('Pendulum Squat','machine',W,S,C,'quadriceps','glutes','Back flat on the pad, feet mid-platform.|Lower for three seconds to full depth.|Drive up without bouncing.');
X('Safety Bar Squat','barbell',W,S,C,'quadriceps','glutes,middle back','Set the pads on your upper back and hold the handles.|Brace and squat to parallel or lower.|Fight to stay upright as you drive out.');
X('Pause Squat','barbell',W,S,C,'quadriceps','glutes','Squat to depth and hold for two full seconds while tight.|Drive up without rocking. Use about 80% of your normal squat weight.');
X('Speed Box Squat','barbell',W,S,C,'quadriceps','glutes,hamstrings','Sit back to a parallel box, pause without relaxing.|Explode up. Use 50 to 60% of your best and move it fast.');
X('Single-Leg Press','machine',W,S,C,'quadriceps','glutes','One foot mid-platform.|Lower until the knee is near your chest with the hips staying down.|Press through the whole foot.','beginner');
X('Hip Thrust Machine','machine',W,S,C,'glutes','hamstrings','Upper back on the pad, belt across the hips, shins vertical at the top.|Drive the hips up and pause for one second.|Keep the ribs down so the movement comes from the hips.','beginner');
X('Single-Leg Hip Thrust','bodyweight','bw',S,C,'glutes','hamstrings','Upper back on a bench, one foot planted.|Drive up until the hips are level, pause, lower.');
X('Dumbbell Single-Leg Romanian Deadlift','dumbbell',W,S,C,'hamstrings','glutes','Stand on one leg with the weight in the opposite hand.|Push the free heel back and hinge until the hamstring stops you.|Keep the hips square and stand up without wobbling.');
X('B-Stance Romanian Deadlift','dumbbell',W,S,C,'hamstrings','glutes','Slide one foot back so only its toes touch.|Hinge over the front leg and keep 80% of the load there.|Drive the front hip through.');
X('Nordic Hamstring Curl','bodyweight','bw',S,I,'hamstrings','glutes','Kneel with the ankles locked down.|Lower as slowly as you can with straight hips.|Catch yourself and push back up. These prevent pulled hamstrings, so stop skipping them.','expert');
X('Copenhagen Plank','bodyweight','time',S,I,'adductors','abdominals','Side plank with the top leg on a bench.|Lift the hips and hold them level. Start with the knee on the bench.');
X('Cossack Squat','bodyweight','bw',S,C,'adductors','quadriceps,glutes','Wide stance. Sit into one hip with that heel down and the other leg straight.|Push back to the middle and switch.');
X('Dumbbell Lateral Lunge','dumbbell',W,S,C,'adductors','quadriceps,glutes','Step wide and sit into the hip with the foot flat.|Push off hard to return. This is your first step to the ball.');
X('Tibialis Raise','bodyweight','bw',S,I,'calves','','Back against a wall, feet a foot in front.|Pull the toes up as high as they go and lower slowly.','beginner');
X('Pistol Squat','bodyweight','bw',S,C,'quadriceps','glutes','Stand on one leg with the other out front.|Sit all the way down with the heel flat and stand without momentum.','expert');
X('Wall Sit','bodyweight','time',S,C,'quadriceps','glutes','Back flat on a wall, thighs parallel, shins vertical. Hold.','beginner');
// sled
X('Heavy Sled Push','sled','carry',S,C,'quadriceps','glutes,calves','Arms locked, body at about 45 degrees.|Drive the knees and push the floor away with short, hard steps.|20 yards counts as one set.');
X('Reverse Sled Drag','sled','carry',S,C,'quadriceps','calves','Hold the straps with straight arms and walk backward.|Stay low and push through the balls of your feet.','beginner');
X('Sled Sprint','sled','carry',S,C,'glutes','hamstrings,quadriceps,calves','Load no more than half your bodyweight.|Sprint 15 to 20 yards. If you slow to a grind, drop weight.');
// press
X('Hammer Strength Incline Press','machine',W,S,C,'chest','shoulders,triceps','Set the seat so the handles line up with your upper chest.|Pin the shoulder blades back.|Press hard and take three seconds on the way down.','beginner');
X('Hammer Strength Chest Press','machine',W,S,C,'chest','shoulders,triceps','Handles level with mid-chest.|Press without letting the shoulders roll forward.|Lower to a full stretch.','beginner');
X('Pause Bench Press','barbell',W,S,C,'chest','triceps,shoulders','Lower to the chest and hold it still for one full second.|Press without heaving the hips. Use a spotter or safeties.');
X('Larsen Press','barbell',W,S,C,'chest','triceps,shoulders','Bench with your legs straight and heels floating.|No leg drive means your chest and triceps do all of it.');
X('Single-Arm Dumbbell Bench Press','dumbbell',W,S,C,'chest','triceps,abdominals','Press one dumbbell while the empty side stays pinned to the bench.|Do not let the torso roll.');
X('JM Press','barbell',W,S,C,'triceps','chest','Halfway between a close-grip bench and a skullcrusher.|Lower toward your upper chest with elbows forward, then press.');
X('Pike Push-Up','bodyweight','bw',S,C,'shoulders','triceps','Hips high, hands under shoulders.|Lower the top of your head in front of your hands and press back.');
X('Machine Lateral Raise','machine',W,S,I,'shoulders','','Pads on the forearms near the elbows.|Raise to shoulder height, pause, lower slowly.','beginner');
X('Cable Lateral Raise','cable',W,S,I,'shoulders','','Cable at wrist height behind you.|Raise out to the side to shoulder height with no body swing.','beginner');
X('Reverse Pec Deck','machine',W,S,I,'shoulders','middle back,traps','Face the pad with handles at shoulder height.|Sweep the arms back without shrugging.','beginner');
// pull
X('Chest-Supported Row Machine','machine',W,S,C,'middle back','lats,biceps','Chest stays on the pad for the whole set.|Pull the elbows back, squeeze for a second, return to a full stretch.','beginner');
X('Seal Row','barbell',W,S,C,'middle back','lats,biceps','Lie face down on a high bench.|Row the bar to the underside of the bench without lifting your chest.');
X('Pendlay Row','barbell',W,S,C,'middle back','lats,biceps,lower back','Torso parallel to the floor, bar starts dead on the floor each rep.|Row explosively to the lower chest and return it to the floor.');
X('Iso-Lateral Lat Pulldown','machine',W,S,C,'lats','biceps,middle back','Knees locked under the pad.|Drive the elbows into your back pockets one side or both.','beginner');
X('Single-Arm Half-Kneeling Pulldown','cable',W,S,C,'lats','biceps','Kneel under a high cable.|Reach fully at the top, then pull the elbow to your hip.','beginner');
X('Towel Pull-Up','bodyweight','bw',S,C,'lats','forearms,biceps','Drape two towels over the bar and hang from them.|Pull up without kicking. Your grip will fail first, which is the point.','expert');
X('L-Sit','bodyweight','time',S,I,'abdominals','quadriceps','On parallel bars, press the shoulders down and hold the legs straight out.','expert');
// arm care, grip, trunk
X('Cable External Rotation At 90 Degrees','cable',W,S,I,'shoulders','middle back','Elbow at shoulder height and bent to 90 degrees, cable in front.|Rotate the hand up and back without the elbow dropping.|Stay light. This is arm care, so save the ego for the squat.');
X('Band Pull-Apart','band','bw',S,I,'shoulders','middle back,traps','Arms straight at chest height.|Pull the band to your chest and control it back.','beginner');
X('Prone Y-T-W Raise','bodyweight','bw',S,I,'shoulders','middle back,traps','Lie face down on an incline bench.|Raise the arms into a Y, then a T, then a W. That is one rep.|Two to five pound plates are plenty.','beginner');
X('Scap Push-Up','bodyweight','bw',S,I,'chest','shoulders','Push-up position with locked elbows.|Let the shoulder blades pinch, then push the floor away.','beginner');
X('Dead Hang','bodyweight','time',S,I,'forearms','lats','Hang from a bar with straight arms and breathe.','beginner');
X('Plate Pinch','other','time',S,I,'forearms','','Pinch two smooth plates together and hold.','beginner');
X('Rice Bucket','other','time',S,I,'forearms','','Dig your hand into a bucket of rice and open, close and twist for time.','beginner');
X('Dead Bug','bodyweight','bw',S,I,'abdominals','','Press your lower back into the floor.|Reach the opposite arm and leg out without losing that contact.','beginner');
X('Bird Dog','bodyweight','bw',S,I,'lower back','glutes,abdominals','On all fours, reach the opposite arm and leg out.|Hold for two seconds without the hips turning.','beginner');
X('Hollow Hold','bodyweight','time',S,I,'abdominals','','Lower back glued to the floor, arms and legs long and low. Hold.');
X('Side Plank','bodyweight','time',S,I,'abdominals','abductors','Elbow under the shoulder, body in a straight line. Hold.','beginner');
X('Toes-To-Bar','bodyweight','bw',S,C,'abdominals','forearms','Hang and lift your feet to the bar without swinging.','expert');
X('Suitcase Carry','dumbbell','carry',S,C,'abdominals','forearms,traps','Heavy weight in one hand only.|Walk without leaning either way.','beginner');
X('Low-To-High Cable Chop','cable',W,S,C,'abdominals','glutes,shoulders','Cable low on the side of your back hip.|Turn the hips and bring the handle up across your body, fast up and slow back.','beginner');
X('Cable Rotational Row To Press','cable',W,S,C,'abdominals','middle back,shoulders','Between two cables, row with one hand while you press with the other.|Drive it from the hips.');
// cardio
const cd=(n,ins,pm='quadriceps',lv='beginner')=>X(n,'cardio','cardio','cardio',C,pm,'calves,hamstrings',ins,lv);
cd('Incline Treadmill Walk','Set 8 to 12% incline and 3.0 to 3.5 mph.|Hands off the rails. Holding on is cheating yourself out of the work.','glutes');
cd('Bike Sprint Intervals','Three minutes easy.|15 seconds all out, 45 seconds easy, eight rounds.|Two minutes easy to finish.');
cd('Mid-Distance Jog','1.5 to 3 miles at a pace where you can speak in short sentences.');
cd('Tempo Run','Five minutes easy, 10 to 15 minutes at a hard pace you can hold, five minutes easy.');
cd('Stair Climber Intervals','Two minutes steady, one minute hard. Repeat four times.|Stand up straight and stay off the handles.','glutes');
cd('400m Repeats','Run 400m hard, walk for two minutes. Repeat four to six times.');
cd('Ski Erg','Hinge and drive the handles down with your lats and abs.','lats');
cd('Battle Ropes','Fast waves for 20 seconds, rest 40.','shoulders');
cd('Basketball','Pickup or shooting around. Log the minutes.');
cd('Baseball Practice','Log practice or games here so the app knows your legs and arm did work.');
const ids=new Set();for(const x of out){if(ids.has(x.id))throw Error('dup '+x.id);ids.add(x.id)}
out.sort((a,b)=>a.n.localeCompare(b.n));
fs.writeFileSync(new URL('../data/exercises.json',import.meta.url),'[\n'+out.map(x=>JSON.stringify(x)).join(',\n')+'\n]');
console.log(out.length,out.filter(x=>x.id.startsWith('x_')).map(x=>x.id).join(' '));
