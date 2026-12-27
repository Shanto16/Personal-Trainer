const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const TABS = {
  home:['Home','M3 11l9-8 9 8M5 10v10h14V10'],
  train:['Program','M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12'],
  food:['Nutrition','M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z'],
  progress:['Body','M4 20V10M10 20V4M16 20v-7M22 20H2'],
  stats:['Stats','M5 20v-8M12 20V4M19 20v-5']
};
NAV.splice(0, NAV.length, ...Object.entries(TABS).map(([id, [t, d]]) => [id, icon(d) + t]));
const ring = (part, whole, label) => `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${label}"><circle cx="50" cy="50" r="42"/>${part ? `<circle class="val" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.min(100, part / whole * 100)} 100" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="58">${label}</text></svg>`;

const applyTheme = () => {
  let t = 'dark';
  try { t = localStorage.theme || 'dark'; } catch {}
  document.documentElement.dataset.theme = t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
};
applyTheme();
const lastDays = n => Array.from({length:n}, (_, i) => plus(today(), i - n + 1));
const doneSet = () => new Set([...(S.user.finished || []), ...(S.user.plan?.items.filter(s => s.done).map(s => s.date) || [])]);
function streak() {
  const done = doneSet(); let n = 0;
  for (let i = 0; i < 365; i++) {
    const d = plus(today(), -i);
    if (done.has(d)) n++; else if (i && S.user.profile.days.includes(dow(d))) break;
  }
  return n;
}
const tile = (mark, value, label) => `<div class="card">${mark}<span class="big">${value}</span><small>${label}</small></div>`;
const TIPS = ['If a push-up is hard, put your hands on a bench.','Leave 2 good reps in reserve on most sets.','Set your shoulders back before every row.','A short walk still counts on a rest day.','Add protein to each meal.','Sleep helps your muscles recover.','Lower the weight slowly and with control.'];
screens.home = async () => {
  await ensurePlan();
  const u = S.user, pr = u.profile, d = today(), items = u.plan.items, now = items.find(s => s.date === d);
  const missed = items.some(s => !s.done && s.date < d);
  const week = items.filter(s => s.date >= u.plan.week), done = week.filter(s => s.done).length;
  const [title, sub, button] = missed ? ['Did you train?', 'One session is not logged yet.', 'Update my week']
    : now && !now.done ? [tpl(now)[0], `⏱ ${pr.minutes} min   🏋️ ${now.ex.length} exercises`, 'Start workout']
    : [now ? 'Workout done' : 'Rest day', 'Recovery is part of the plan.', 'See my program'];
  view.innerHTML = `<div class="top"><div><h1>Hello, ${S.who}</h1><span class="soft">${nice(d)}</span></div><button id="set" aria-label="Settings">⚙</button></div>
  <div class="hero card"><span>Today</span><h2>${title}</h2><p>${sub}</p><button id="go">${button}</button></div>
  <div class="three">${tile('🔥', streak(), 'workout streak')}${tile('⚖️', esc(pr.weight), 'kg now')}${tile('🏋️', doneSet().size, 'workouts')}</div>
  <div class="card"><b>This week: ${done} of ${week.length} workouts</b><progress max="${week.length || 1}" value="${done}"></progress></div>
  <h2>Quick access</h2><div class="three">${[['train','🗓️','Program'],['food','🥗','Nutrition'],['library','💪','Exercises'],['progress','📸','Photos'],['measure','📏','Measure'],['stats','📊','Statistics']].map(([to, m, t]) => `<button class="card" data-to="${to}"><span class="big">${m}</span>${t}</button>`).join('')}</div>
  <div class="card"><b>💡 Tip of the day</b><p>${TIPS[dow(d)]}</p></div>
  <details class="card"><summary>Your goals</summary>${GOALS[S.who].map(g => `<p>${g}</p>`).join('')}<p class="soft">${HONEST[S.who]}</p></details>`;
  $('#set').onclick = () => go('settings');
  $('#go').onclick = () => { if (!missed && now && !now.done) { SEL = {s:now}; go('session'); } else go('train'); };
  view.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
};
const weekList = screens.train;
screens.train = async () => {
  await weekList();
  view.querySelectorAll('[data-k]').forEach(b => {
    const s = S.user.plan.items[b.dataset.k];
    b.innerHTML = `<i>${s.done ? '✓' : +s.date.slice(8)}</i><span>${tpl(s)[0]}<small>${nice(s.date)}, ${s.ex.length} exercises</small></span>`;
    b.className = `row${s.date === today() ? ' now' : ''}${s.done ? ' done' : ''}`;
  });
};
// name, kcal, protein g, allergen tags (approximate values)
const FOODS = {
  Breakfast:[['2 boiled eggs',155,13,'egg'],['Oats with milk',250,11,'dairy gluten'],['1 roti',110,3,'gluten'],['Banana',105,1,'']],
  Lunch:[['Rice, 1 cup',205,4,''],['Dal, 1 bowl',180,11,''],['Chicken, 150 g',248,46,'chicken'],['Fish, 150 g',200,34,'fish']],
  Dinner:[['Vegetables',80,3,''],['Chicken, 150 g',248,46,'chicken'],['Fish, 150 g',200,34,'fish'],['Tofu, 150 g',180,19,'soy']],
  Snacks:[['Apple',95,0,''],['Plain yogurt',100,12,'dairy'],['Nuts, 30 g',180,5,'nut'],['Chickpeas',120,6,'']]
};
function safe(name, tags, pr) {
  MEALS.check = [`${name} (${tags})`];
  const n = allowed('check', pr).length;
  delete MEALS.check;
  return n;
}
screens.food = async () => {
  const u = S.user, pr = u.profile, t = targets(pr, S.who), d = today();
  u.water ||= {}; u.food ||= {}; u.swap ||= {};
  const eaten = u.food[d] || [], ml = u.water[d] || 0;
  const kcal = eaten.reduce((a, x) => a + x[0], 0), protein = eaten.reduce((a, x) => a + x[1], 0);
  view.innerHTML = `<h1>Nutrition</h1>${t.kcal ? `<div class="card grid"><div>${ring(kcal, t.kcal, kcal)}<small>of about ${t.kcal} kcal</small></div><div><p>Protein<br><b>${protein} of ${t.protein} g</b></p><progress max="${t.protein}" value="${protein}"></progress>${eaten.length ? '<button class="alt" id="undo">Undo food</button>' : ''}</div></div>` : ''}
  <div class="card"><b>💧 Water: ${ml} of ${t.water} ml</b><progress max="${t.water}" value="${ml}"></progress><div class="seg"><button data-ml="250">+250 ml</button><button data-ml="500">+500 ml</button><button class="alt" data-ml="-250">Undo</button></div></div>
  ${pr.conditions ? '<p class="card">Check food and water targets with a doctor, because you noted a health condition.</p>' : ''}
  ${Object.keys(FOODS).map((slot, i) => { const list = allowed(slot, pr); return `<div class="card"><h2>${slot}</h2><p>Idea: ${list.length ? list[(dow(d) + i + (u.swap[slot] || 0)) % list.length] : 'none matches your list'}</p>${list.length > 1 ? `<button class="alt" data-slot="${slot}">Swap idea</button>` : ''}
  ${t.kcal ? `<div class="chips">${FOODS[slot].filter(f => safe(f[0], f[3], pr)).map(f => `<button data-add="${f[1]},${f[2]}">+ ${f[0]}, ${f[1]}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
  <p class="soft">Food values are approximate. Always check ingredients for allergies.</p>`;
  view.querySelectorAll('[data-ml],[data-slot],[data-add],#undo').forEach(b => b.onclick = async () => {
    const x = b.dataset;
    if (x.slot) u.swap[x.slot] = (u.swap[x.slot] || 0) + 1;
    else if (x.ml) u.water[d] = Math.max(0, ml + Number(x.ml));
    else u.food[d] = x.add ? [...eaten, x.add.split(',').map(Number)] : eaten.slice(0, -1);
    await save(); const y = scrollY; await go('food'); scrollTo(0, y);
  });
};
function bars(title, dates, value) {
  const v = dates.map(value), max = Math.max(1, ...v);
  return `<div class="card"><h2>${title}</h2><div class="bars">${dates.map((d, i) => `<div><span><i style="height:${v[i] / max * 100}%"></i></span>${'SMTWTFS'[dow(d)]}</div>`).join('')}</div></div>`;
}
screens.stats = () => {
  const u = S.user, done = doneSet(), week = lastDays(7);
  const sets = Object.values(u.logs || {}).flatMap(day => Object.values(day).flat()).filter(Boolean).length;
  const sum = (d, i) => (u.food?.[d] || []).reduce((a, x) => a + x[i], 0);
  view.innerHTML = `<h1>Statistics</h1><div class="three">${tile('🔥', streak(), 'streak')}${tile('🏋️', done.size, 'workouts')}${tile('💪', sets, 'sets logged')}</div>
  ${bars('Consistency, last 14 days', lastDays(14), d => done.has(d) ? 1 : 0)}${bars('Water, last 7 days', week, d => u.water?.[d] || 0)}
  ${bars('Calories logged', week, d => sum(d, 0))}${bars('Protein logged', week, d => sum(d, 1))}
  ${chart('Weight', 'kg', (u.weights || []).map(x => [x.date, x.kg]))}`;
};
const oldSettings = screens.settings;
screens.settings = () => {
  oldSettings();
  view.insertAdjacentHTML('beforeend', `<div class="card"><h2>Appearance</h2><div class="seg">${['system','light','dark'].map(t => `<button class="alt" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>`);
  view.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { try { localStorage.theme = b.dataset.t; } catch {} applyTheme(); });
};
