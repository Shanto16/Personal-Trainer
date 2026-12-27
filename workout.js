// name, region, importance (1 = highest), exercises in order of importance
const PLANS = {
  Roza:[['Glutes A','lower',1,'thrust lp45 abduct rdl kickback legcurl bridge deadbug'],
    ['Posture A','upper',2,'crow reardelt pulldown chest facepull chin crunch plank'],
    ['Glutes B','lower',1,'squat thrust lunge abduct lps legext adduct calf'],
    ['Posture B','upper',2,'mrow facepull pullup ohp reardelt chin pallof sideplank']],
  Shanto:[['Push and core','upper',2,'chest ohp plank dip pec lateral pushdown crunch'],
    ['Legs and core A','lower',1,'squat rdl deadbug lp45 legcurl calf sideplank crunch'],
    ['Pull and core','upper',2,'pulldown crow pallof pullup curl reardelt dbrow plank'],
    ['Legs and core B','lower',1,'lps thrust crunch lunge legext adduct calf pushup']]
};
const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const dow = d => new Date(d + 'T12:00Z').getUTCDay();
const nice = d => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'});
const tpl = s => PLANS[S.who][s.t];
const clash = (items, date, region) => items.some(s => Math.abs(Date.parse(s.date) - Date.parse(date)) === 864e5 && tpl(s)[1] === region);
let SEL = {};

async function ensurePlan() {
  const u = S.user, now = today(), week = plus(now, -((dow(now) + 6) % 7)), pr = u.profile;
  u.logs ||= {};
  const sig = pr.days.join('') + pr.minutes, old = u.plan;
  if (u.lastDone && Date.parse(now) - Date.parse(u.lastDone) >= 7 * 864e5 && !(u.lightUntil >= now)) {
    u.lightUntil = plus(now, 6); u.lastDone = now;
    u.why = 'You were away for 7 days or more, so this week restarts lighter.';
    if (old) old.items = old.items.filter(s => s.done || s.date >= now);
  }
  if (old?.week === week && old.sig === sig) return save();
  const items = (old?.items || []).filter(s => s.done ? s.date >= week : s.date < now);
  const size = {30:4, 45:5, 60:6, 75:7, 90:8}[pr.minutes];
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const date = plus(week, i);
    if (!pr.days.includes(dow(date)) || (!old && date < now) || (old && date < now && old.week === week) || items.some(s => s.date === date)) continue;
    let t = n++ % 4;
    if (clash(items, date, PLANS[S.who][t][1])) t = (t + 1) % 4;
    items.push({date, t, ex:PLANS[S.who][t][3].split(' ').slice(0, size)});
  }
  u.plan = {week, sig, items};
  await save();
}
// "No, I didn't train": move, merge or drop, never doubling a session.
function replan(s) {
  const u = S.user, items = u.plan.items, end = plus(u.plan.week, 6), name = tpl(s)[0];
  items.splice(items.indexOf(s), 1);
  if (s.date < u.plan.week) return u.why = `A new week has started, so last week’s ${name} is dropped.`;
  const inWeek = items.filter(x => x.date >= u.plan.week);
  for (let d = today(); d <= end; d = plus(d, 1)) {
    if (inWeek.length < 6 && !items.some(x => x.date === d) && !clash(items, d, tpl(s)[1])) {
      items.push({...s, date:d});
      return u.why = `${name} moved to ${nice(d)}, a free day with no hard same-muscle day beside it.`;
    }
  }
  const later = items.find(x => !x.done && x.date >= today() && tpl(x)[1] === tpl(s)[1]);
  const top = later && s.ex.filter(e => !later.ex.includes(e)).slice(0, 2);
  if (top?.length) {
    later.ex = [...top, ...later.ex.slice(0, later.ex.length - top.length)];
    return u.why = `The key exercises from ${name} moved to ${nice(later.date)}, keeping that session the same length.`;
  }
  u.why = `${name} is skipped this week to protect your rest and recovery.`;
}
screens.train = async () => {
  await ensurePlan();
  const u = S.user, now = today(), items = u.plan.items.sort((a, b) => a.date.localeCompare(b.date));
  const missed = items.filter(s => !s.done && s.date < now).sort((a, b) => tpl(a)[2] - tpl(b)[2])[0];
  const open = s => { SEL = {s}; go('session'); };
  if (missed) {
    view.innerHTML = `<h1>Did you train?</h1><p>${tpl(missed)[0]}, ${nice(missed.date)}</p><button id="y">Yes, log it now</button><button class="alt" id="n">No, re-plan</button>`;
    $('#y').onclick = () => open(missed);
    $('#n').onclick = async () => { replan(missed); await save(); go('train'); };
    return;
  }
  view.innerHTML = `<h1>This week</h1>${u.why ? `<p class="card">${u.why}</p>` : ''}${u.lightUntil >= now ? '<p class="card">Lighter week: 2 sets, easy weights.</p>' : ''}
  ${[0,1,2,3,4,5,6].map(i => { const d = plus(u.plan.week, i), k = items.findIndex(s => s.date === d), s = items[k];
    return s ? `<button class="${d === now ? '' : 'alt'}" data-k="${k}">${nice(d)}: ${tpl(s)[0]}${s.done ? ' ✓' : ''}</button>` : `<p class="soft">${nice(d)}: Rest</p>`; }).join('')}
  <button class="alt" id="lib">All exercises</button>`;
  view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => open(items[b.dataset.k]));
  $('#lib').onclick = () => go('library');
};
screens.library = () => {
  view.innerHTML = `<h1>Exercises</h1>${Object.values(EX).map(e => `<button class="alt" data-e="${e.id}">${e.name}</button>`).join('')}`;
  view.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { SEL = {e:b.dataset.e, back:'library'}; go('exercise'); });
};
screens.exercise = () => {
  const e = EX[SEL.e];
  view.innerHTML = `<button class="alt" id="back">Back</button><h1>${e.name}</h1><div class="card">${animation(e.pose)}</div>
  <p><b>Muscles:</b> ${e.muscles}</p><p><b>Setup:</b> ${e.setup}</p><ol>${e.steps.map(s => `<li>${s}</li>`).join('')}</ol>
  <p><b>Breathing:</b> ${P[e.pose][4] === 'hold' ? 'Breathe slowly and steadily while you hold.' : `Breathe out as you ${P[e.pose][4]}, in as you return.`}</p>
  <p><b>Common mistake:</b> ${e.mistake}</p><p><b>Easier:</b> ${e.easier}</p><p><b>Harder:</b> ${e.harder}</p>`;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('.anim').pauseAnimations();
  $('#back').onclick = () => go(SEL.back);
};
function suggest(e, last, light) {
  if (!last?.length) return 'Start light enough to have 2 or 3 reps to spare.';
  const [kg, reps] = last.at(-1);
  if (light) return `Try ${Math.round(kg * .8 * 2) / 2} kg for ${e.reps} reps.`;
  if (e.name.includes('seconds')) return `Try ${reps + 5} seconds.`;
  if (last.every(x => x[1] >= e.reps + 2)) {
    if (e.easier === 'More assistance') return `Try ${Math.max(0, kg - 5)} kg assistance for ${e.reps} reps.`;
    return kg ? `Try ${kg + 2.5} kg for ${e.reps} reps.` : `Try ${reps + 1} reps, or the harder version.`;
  }
  return `Stay at ${kg} kg and aim for ${reps + 1} reps.`;
}
let timer;
function rest(sec) {
  clearInterval(timer);
  const end = Date.now() + sec * 1000, el = $('#timer');
  el.hidden = false;
  const tick = () => {
    const left = Math.ceil((end - Date.now()) / 1000);
    if (!el.isConnected || left <= 0) { clearInterval(timer); el.textContent = 'Rest over'; navigator.vibrate?.(300); }
    else el.textContent = `Rest ${left} s`;
  };
  tick(); timer = setInterval(tick, 250);
}
screens.session = () => {
  const u = S.user, s = SEL.s, pr = u.profile, light = u.lightUntil >= today();
  const log = u.logs[s.date] ||= {};
  const cardio = {30:8, 45:10, 60:15, 75:20, 90:25}[pr.minutes];
  const lastOf = id => Object.keys(u.logs).filter(d => d < s.date && u.logs[d][id]?.some(Boolean)).sort().map(d => u.logs[d][id].filter(Boolean)).at(-1);
  view.innerHTML = `<button class="alt" id="back">Back</button><h1>${tpl(s)[0]}</h1><p class="soft">${nice(s.date)}</p>
  ${pr.injuries || pr.conditions ? '<p class="card">You noted an injury or health condition. This plan isn’t adjusted for it, so follow your doctor’s advice and skip anything that hurts.</p>' : ''}
  <div class="card"><b>Warm-up</b><p>5 min easy on the bike or elliptical, then arm circles, hip circles and 10 bodyweight squats.</p></div>
  ${s.ex.map(id => { const e = EX[id], sets = light ? 2 : e.sets, last = lastOf(id), pause = tpl(s)[1] === 'lower' ? 90 : 60;
    return `<div class="card"><h2>${e.name}</h2><p>${sets} × ${e.reps}, rest ${pause} s</p>
    <small>Last time: ${last ? last.map(x => `${x[0]} kg × ${x[1]}`).join(', ') : 'none yet'}. ${suggest(e, last, light)}</small>
    ${Array.from({length:sets}, (_, i) => `<div class="set" data-id="${id}" data-i="${i}"><input type="number" inputmode="decimal" min="0" step="0.5" placeholder="kg" aria-label="Weight, set ${i + 1}" value="${log[id]?.[i]?.[0] ?? ''}"><input type="number" inputmode="numeric" min="1" placeholder="reps" aria-label="Reps, set ${i + 1}" value="${log[id]?.[i]?.[1] ?? ''}"><button data-rest="${pause}">Done</button></div>`).join('')}
    <button class="alt" data-e="${id}">How to do it</button></div>`; }).join('')}
  <div class="card"><b>Cardio</b><p>${light ? Math.round(cardio * .7) : cardio} min on the treadmill, elliptical or bike, at a pace where you can still talk.</p></div>
  <div class="card"><b>Cool-down</b><p>Chest, thigh, hamstring and calf stretches, 30 s each.${S.who === 'Roza' ? ' Then 10 chin tucks.' : ''}</p></div>
  <button id="finish">Finish workout</button><div id="timer" role="status" hidden></div>`;
  view.querySelectorAll('.set').forEach(row => {
    const [kg, reps] = row.querySelectorAll('input');
    const store = () => { const a = log[row.dataset.id] ||= []; a[row.dataset.i] = reps.value ? [Number(kg.value), Number(reps.value)] : null; save(); };
    kg.onchange = reps.onchange = store;
    row.querySelector('button').onclick = e => { store(); rest(+e.target.dataset.rest); };
  });
  view.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { SEL = {s, e:b.dataset.e, back:'session'}; go('exercise'); });
  $('#back').onclick = () => go('train');
  $('#finish').onclick = async () => {
    s.done = true; u.finished = [...new Set([...(u.finished || []), s.date])]; if (!(u.lastDone > s.date)) u.lastDone = s.date;
    await save();
    view.innerHTML = '<h1>Well done. Add a photo?</h1><div></div>';
    takePhoto($('div'), 'after', () => go('train'));
  };
};
NAV.splice(1, 0, ['train','Train']);
