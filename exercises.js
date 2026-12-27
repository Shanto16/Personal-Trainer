// Poses: head, shoulder, hip, elbow, hand, knee, foot (+ second elbow, hand, knee, foot for front views).
const seat = 'M62 135H112M70 135V75M90 135V185', floor = 'M15 188H185', bench = 'M35 150H150M55 150V185M135 150V185';
const stand = '100,35 100,60 100,115 102,88 104,115 102,150 102,185';
const sit = (e, w, k = '135,130', f = '138,180') => `82,50 82,75 85,128 ${e} ${w} ${k} ${f}`;
const front = (e, w, e2, w2, k = '82,150', f = '80,185', k2 = '118,150', f2 = '120,185') => `100,35 100,60 100,115 ${e} ${w} ${k} ${f} ${e2} ${w2} ${k2} ${f2}`;
const P = { // start pose, end pose, machine, part that holds the weight, breathing effort
  press:[sit('68,100','105,95'), sit('112,85','142,82'), seat, 4, 'push'],
  ohp:[sit('100,95','98,68'), sit('90,42','86,12'), seat, 4, 'push up'],
  fly:[front('55,62','22,60','145,62','178,60'), front('72,78','96,68','128,78','104,68'), 'M70 120H130M100 120V185', 4, 'bring your arms in'],
  rear:[front('72,78','96,68','128,78','104,68'), front('55,62','22,60','145,62','178,60'), 'M70 120H130M100 120V185', 4, 'open your arms'],
  lateral:[front('80,88','78,115','120,88','122,115'), front('65,62','35,62','135,62','165,62'), floor, 4, 'lift'],
  pulldown:[sit('94,45','104,18'), sit('70,108','98,78'), seat + 'M105 10V5H170V185', 4, 'pull'],
  row:[sit('112,88','145,85'), sit('60,100','95,100'), seat + 'M170 60V185', 4, 'pull'],
  pullup:['100,55 100,78 100,128 112,55 112,25 115,165 90,175', '100,20 100,43 100,93 122,55 112,25 115,130 90,140', 'M75 25H150V188', 0, 'pull up'],
  dip:['100,62 100,85 100,135 80,95 108,108 118,165 95,178', '100,35 100,58 100,108 104,83 108,108 118,140 95,155', 'M90 108H135V188', 0, 'push up'],
  curl:[sit('118,105','145,120'), sit('118,105','100,75'), seat + 'M95 85L130 115V185', 4, 'curl'],
  push_d:[sit('88,102','115,85'), sit('88,102','95,130'), 'M145 10V188', 4, 'push down'],
  crunch:[sit('100,85','92,58'), '115,75 105,92 85,128 122,112 112,88 135,130 138,180', seat, 4, 'curl forward'],
  plank:['45,118 65,130 120,145 65,165 90,165 145,155 172,170', '45,114 65,126 120,138 65,165 90,165 145,153 172,170', floor, -1, 'hold'],
  bug:['45,165 65,170 120,170 65,135 65,108 120,135 148,135', '45,165 65,170 120,170 45,145 22,148 148,158 178,165', floor, -1, 'reach out'],
  squat:[stand, '112,62 105,85 75,135 118,108 105,82 120,142 102,185', floor, 1, 'stand up'],
  legpress:['45,85 58,105 85,150 70,135 85,148 95,105 125,105', '45,85 58,105 85,150 70,135 85,148 122,118 158,85', 'M35 90L90 165H115', 6, 'push'],
  legext:[sit('78,105','90,130','132,130','135,180'), sit('78,105','90,130','132,130','182,128'), seat, 6, 'straighten'],
  legcurl:[sit('78,105','90,130','132,130','182,128'), sit('78,105','90,130','132,130','115,178'), seat, 6, 'bend'],
  abduct:[front('75,88','82,120','125,88','118,120','88,140','90,185','112,140','110,185'), front('75,88','82,120','125,88','118,120','55,140','50,180','145,140','150,180'), 'M70 118H130', 5, 'open your knees'],
  adduct:[front('75,88','82,120','125,88','118,120','55,140','50,180','145,140','150,180'), front('75,88','82,120','125,88','118,120','88,140','90,185','112,140','110,185'), 'M70 118H130', 5, 'close your knees'],
  thrust:['35,105 55,115 95,165 75,135 95,155 135,135 140,185', '35,110 55,115 105,118 80,120 105,110 140,125 140,185', 'M25 122H62V188', 4, 'drive your hips up'],
  hinge:[stand, '150,70 130,82 75,112 130,112 130,140 100,148 98,185', floor, 4, 'stand up'],
  lunge:[stand, '100,60 100,85 100,135 100,112 102,138 140,145 140,185 100,112 102,138 75,172 45,180', floor, 4, 'stand up'],
  kick:['135,55 118,72 90,110 135,90 160,95 95,148 98,185', '135,55 118,72 90,110 135,90 160,95 55,125 25,140', 'M170 40V188', 6, 'kick back'],
  calf:[stand, '100,22 100,47 100,102 102,75 104,102 102,137 102,172', floor, 4, 'rise'],
  pushup:['45,100 65,112 118,140 65,148 68,185 145,158 172,185', '45,150 65,160 118,170 90,160 68,185 145,176 172,185', floor, -1, 'push up'],
  tuck:['118,45 100,65 100,120 102,93 104,120 102,152 102,185', stand, floor, -1, 'draw your chin back'],
  stretch:['100,35 100,60 100,115 85,85 130,65 102,150 102,185', '118,38 116,62 106,115 90,78 130,65 108,150 102,185', 'M133 10V188', -1, 'lean in']
};
// id|name|pose|muscles|setup|steps (;)|mistake to avoid|easier|harder|sets|reps
const EX = Object.fromEntries(`
chest|Chest press|press|Chest, front shoulders, triceps|Set the seat so handles are level with mid-chest.|Keep back on the pad;Push handles forward;Return slowly|Elbows flared high|Lighter weight|Pause 2 s when extended|3|10
pec|Pec deck fly|fly|Chest|Handles at chest height, facing out.|Soft elbows;Bring arms together;Open slowly|Stretching too far back|Shorter range|Squeeze for 2 s|3|12
reardelt|Rear delt fly|rear|Rear shoulders, upper back|Face the pad, handles at shoulder height.|Chest on pad;Open arms wide;Return slowly|Shrugging|Very light weight|Pause when open|3|12
ohp|Shoulder press|ohp|Shoulders, triceps|Handles start at shoulder height.|Brace your middle;Press up;Lower to shoulders|Arching the lower back|Lighter weight|Lower over 3 s|3|10
lateral|Lateral raise|lateral|Side shoulders|Machine or light dumbbells.|Stand or sit tall;Raise to shoulder height;Lower slowly|Swinging|One arm at a time|Pause at the top|3|12
pulldown|Lat pulldown|pulldown|Back, biceps|Knee pad snug on thighs.|Chest up;Pull bar to upper chest;Let it rise slowly|Leaning far back|Lighter weight|Pause at the chest|3|10
crow|Seated cable row|row|Mid back, biceps|Feet braced, slight knee bend.|Sit tall;Pull to your ribs;Reach forward slowly|Rocking your body|Lighter weight|Squeeze for 2 s|3|10
mrow|Seated row machine|row|Mid back, rear shoulders|Chest pad so arms reach fully.|Chest on pad;Drive elbows back;Return slowly|Shoulders creeping up|Lighter weight|One arm at a time|3|10
facepull|Face pull|row|Rear shoulders, upper back|Rope on functional trainer at face height.|Step back;Pull rope to your forehead, elbows high;Return slowly|Using too much weight|Lighter weight|Hold 2 s|3|12
pullup|Assisted pull-up|pullup|Back, biceps|More assistance weight makes it easier.|Grip the bar;Pull chest upward;Lower fully and slowly|Dropping quickly|More assistance|Less assistance|3|8
dip|Assisted dip|dip|Triceps, chest|More assistance weight makes it easier.|Arms straight;Lower until elbows are near 90°;Press up|Going too deep|More assistance|Less assistance|3|8
dbrow|Dumbbell row|hinge|Back, biceps|One hand and knee on a flat bench.|Flat back;Pull dumbbell to hip;Lower slowly|Twisting the body|Lighter dumbbell|Pause at the top|3|10
pushup|Push-up|pushup|Chest, triceps, core|Floor, or hands on a bench to start.|Straight line head to heel;Lower chest;Push up|Hips sagging|Hands on a bench|Feet on a bench|3|10
curl|Preacher curl|curl|Biceps|Upper arms flat on the pad.|Start arms nearly straight;Curl up;Lower slowly|Lifting elbows off the pad|Lighter weight|Lower over 3 s|3|10
pushdown|Triceps pushdown|push_d|Triceps|Functional trainer, pulley high.|Elbows at sides;Push down;Return to chest height|Elbows drifting|Lighter weight|Hold 2 s down|3|12
crunch|Ab crunch machine|crunch|Abs|Pad on chest or handles by shoulders.|Sit firmly;Curl ribs toward hips;Return slowly|Pulling with the arms|Lighter weight|Pause when curled|3|12
plank|Plank (reps = seconds)|plank|Core|Forearms under shoulders.|Body in a straight line;Tighten stomach and glutes;Hold|Holding your breath|On knees|Lift one foot|3|30
deadbug|Dead bug|bug|Deep core|Lie on your back, knees up.|Press lower back down;Reach opposite arm and leg;Swap sides|Back lifting off floor|Legs only|Slow 4 s reach|3|10
sideplank|Side plank (reps = seconds)|plank|Side core|On one forearm, elbow under shoulder.|Lift hips;Hold straight;Swap sides|Hips dropping|On knees|Raise top leg|2|20
pallof|Pallof press|press|Core|Cable at chest height, stand side-on.|Hands at chest;Press straight out and hold 2 s;Swap sides|Letting the body turn|Lighter weight|Wider press hold|3|10
lp45|45-degree leg press|legpress|Glutes, thighs|Feet high on the plate for more glutes.|Back and hips on pad;Lower under control;Push without locking knees|Hips lifting off|Shorter range|Feet higher, pause low|3|10
lps|Seated leg press|legpress|Glutes, thighs|Knees about 90° at the start.|Feet hip width;Push through heels;Return slowly|Knees caving in|Lighter weight|One leg|3|12
legext|Leg extension|legext|Front thighs|Knee lines up with the pivot.|Pad on lower shin;Straighten legs;Lower slowly|Kicking fast|Lighter weight|Pause at the top|3|12
legcurl|Leg curl|legcurl|Hamstrings|Knee lines up with the pivot.|Set the pads;Bend knees fully;Return slowly|Hips moving|Lighter weight|Lower over 3 s|3|12
abduct|Hip abductor|abduct|Side glutes|Pads outside knees.|Sit tall;Press knees apart;Return slowly|Bouncing|Lighter weight|Lean forward slightly|3|15
adduct|Hip adductor|adduct|Inner thighs|Pads inside knees.|Sit tall;Bring knees together;Open slowly|Starting too wide|Narrower start|Pause closed|2|15
squat|Squat|squat|Glutes, thighs, core|Rack safeties just below your lowest point.|Bar on upper back;Sit hips down and back;Stand up|Heels lifting|Bodyweight to a bench|Pause at the bottom|3|8
thrust|Smith hip thrust|thrust|Glutes|Upper back on bench, padded bar over hips.|Feet flat;Lift hips until level;Squeeze, then lower|Arching the back|No added weight|Hold 3 s at top|3|10
rdl|Romanian deadlift|hinge|Glutes, hamstrings|Two dumbbells, soft knees.|Push hips back;Keep back flat;Stand tall|Rounding the back|Lighter dumbbells|Lower over 3 s|3|10
bridge|Glute bridge|thrust|Glutes|On the floor, knees bent.|Feet near hips;Lift hips;Squeeze and lower|Pushing with the back|Smaller lift|One leg|3|15
lunge|Dumbbell lunge|lunge|Glutes, thighs|Clear floor space.|Step back;Lower back knee;Push up through front heel|Front knee caving in|Hold a support, no weight|Heavier dumbbells|3|10
kickback|Cable kickback|kick|Glutes|Ankle strap, pulley low.|Hold the frame;Move leg back;Return slowly|Arching the back|No cable|Pause at the back|3|12
calf|Calf raise|calf|Calves|Dumbbells, or a step for more range.|Stand tall;Rise onto toes;Lower slowly|Bouncing|Hold a support|One leg|3|15
chin|Chin tuck|tuck|Deep neck muscles|Stand tall, or against a wall.|Look straight ahead;Glide head straight back;Hold 3 s, relax|Tipping the head down|Lying on your back|Hold 8 s|2|10
stretch|Doorway chest stretch (reps = seconds)|stretch|Chest, front shoulders|Forearm on a doorframe or rack.|Step through gently;Hold;Swap sides|Forcing into pain|Lower arm|Longer hold|2|30
`.trim().split('\n').map(line => {
  const [id,name,pose,muscles,setup,steps,mistake,easier,harder,sets,reps] = line.split('|');
  return [id, {id,name,pose,muscles,setup,steps:steps.split(';'),mistake,easier,harder,sets:+sets,reps:+reps}];
}));
function animation(key) {
  const [a, b, machine, load] = P[key], A = a.split(' '), B = b.split(' ');
  const anim = (attr, x, y) => `<animate attributeName="${attr}" values="${x};${y};${x}" dur="3s" repeatCount="indefinite"/>`;
  const limb = ids => { const x = ids.map(i => A[i]).join(' '), y = ids.map(i => B[i]).join(' '); return `<polyline points="${x}">${anim('points', x, y)}</polyline>`; };
  const dot = (i, r, fill) => ['cx','cy'].map((n, j) => anim(n, A[i].split(',')[j], B[i].split(',')[j])).join('') && `<circle cx="${A[i].split(',')[0]}" cy="${A[i].split(',')[1]}" r="${r}" fill="${fill}">${['cx','cy'].map((n, j) => anim(n, A[i].split(',')[j], B[i].split(',')[j])).join('')}</circle>`;
  return `<svg viewBox="0 0 200 195" class="anim" role="img" aria-label="Animation of the movement"><path d="${machine}" fill="none" stroke="var(--line)" stroke-width="6"/>
  <g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${[[0,1,2],[1,3,4],[2,5,6]].map(limb).join('')}${A[7] ? limb([1,7,8]) + limb([2,9,10]) : ''}</g>
  ${dot(0, 12, 'currentColor')}${load < 0 ? '' : dot(load, 8, 'var(--accent)')}</svg>`;
}
