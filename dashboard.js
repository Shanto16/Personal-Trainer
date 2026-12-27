const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const TABS = {
  home:['Home','M3 11l9-8 9 8M5 10v10h14V10'],
  train:['Train','M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12'],
  food:['Food','M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z'],
  progress:['Progress','M4 20V10M10 20V4M16 20v-7M22 20H2'],
  settings:['Me','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 16-5 16 0']
};
NAV.splice(0, NAV.length, ...Object.entries(TABS).map(([id, [t, d]]) => [id, icon(d) + t]));
const ring = (part, whole, label) => `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${label}"><circle cx="50" cy="50" r="42"/>${part ? `<circle class="val" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.min(100, part / whole * 100)} 100" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="58">${label}</text></svg>`;

screens.home = async () => {
  await ensurePlan();
  const u = S.user, pr = u.profile, d = today(), t = targets(pr, S.who), items = u.plan.items;
  u.water ||= {};
  const ml = u.water[d] || 0, now = items.find(s => s.date === d);
  const missed = items.some(s => !s.done && s.date < d);
  const nextUp = items.filter(s => !s.done && s.date > d).sort((a, b) => a.date.localeCompare(b.date))[0];
  const days = [0,1,2,3,4,5,6].map(i => plus(u.plan.week, i));
  const done = items.filter(s => s.done && s.date >= u.plan.week).length;
  const total = items.filter(s => s.date >= u.plan.week).length;
  const hour = new Date().getHours();
  const due = (Date.parse(d) - Date.parse(u.measurements.at(-1).date)) / 864e5 >= 14;
  const [title, sub, button] = missed ? ['Did you train?', 'One session is not logged yet.', 'Update my week']
    : now && !now.done ? [tpl(now)[0], `${now.ex.length} exercises, about ${pr.minutes} minutes`, 'Start workout']
    : [now ? 'Workout done' : 'Rest day', nextUp ? `Next: ${tpl(nextUp)[0]}, ${nice(nextUp.date)}` : 'Recovery is part of the plan.', 'See my week'];
  view.innerHTML = `<p class="soft">${nice(d)}</p><h1>Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, ${S.who}</h1>
  <div class="hero"><span>Today</span><h2>${title}</h2><p>${sub}</p><button id="go">${button}</button></div>
  <div class="card week">${days.map((x, i) => { const s = items.find(k => k.date === x); return `<div class="${s ? s.done ? 'done' : 'plan' : ''} ${x === d ? 'now' : ''}">${'MTWTFSS'[i]}<b>${s?.done ? '✓' : +x.slice(8)}</b></div>`; }).join('')}</div>
  <div class="grid">
    <div class="card">${ring(done, total || 1, `${done}/${total}`)}<p>Workouts this week</p></div>
    <div class="card">${ring(ml, t.water, `${Math.round(ml / t.water * 100)}%`)}<p>Water, ${ml} ml</p><button class="alt" id="water">Add 250 ml</button></div>
    <button class="card" data-to="progress">Weight<span class="big">${esc(pr.weight)} kg</span><small>Log and see trend</small></button>
    <button class="card" data-to="food">${t.kcal ? `Daily target<span class="big">${t.kcal} kcal</span><small>${t.protein} g protein</small>` : 'Meals<span class="big">Today</span><small>See ideas</small>'}</button>
    <button class="card" data-to="measure">Measurements<span class="big">${due ? 'Due now' : 'Up to date'}</span><small>Every 2 weeks</small></button>
    <button class="card" data-to="progress">Photos<span class="big">Compare</span><small>Kept on this phone</small></button>
  </div>
  <details class="card"><summary>Your goals</summary>${GOALS[S.who].map(g => `<p>${g}</p>`).join('')}<p class="soft">${HONEST[S.who]}</p></details>`;
  $('#go').onclick = () => {
    if (!missed && now && !now.done) { SEL = {s:now}; go('session'); } else go('train');
  };
  $('#water').onclick = async () => { u.water[d] = ml + 250; await save(); go('home'); };
  view.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
};
