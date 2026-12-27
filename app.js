const S = {who:null, user:null};
const view = document.getElementById('view'), nav = document.getElementById('nav');
const $ = s => view.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const save = () => DB.set('user:' + S.who, S.user);

const GOALS = {
  Roza: ['Weight loss', 'A less visible double chin', 'Stronger, rounder glutes', 'Better posture for rounded shoulders'],
  Shanto: ['Core strength', 'Fat loss', 'Stamina', 'Muscle building']
};
const HONEST = {
  Roza: 'Exercise can’t remove fat from one chosen spot. For your chin, the plan combines overall fat loss with neck posture work such as chin tucks. For your shoulders, it uses rows, rear delt fly, face pulls and chest stretches.',
  Shanto: 'Exercise can’t remove fat from one chosen spot. Core work builds strength, while overall fat loss comes from food, activity and time.'
};
// key, name, how to measure, height on the figure, left x, right x
const PARTS = [
  ['neck','Neck','Around the middle of the neck.',48,44,56],
  ['shoulders','Shoulders','Around the widest point, arms relaxed.',65,24,76],
  ['chest','Chest','Across the fullest part, after breathing out.',80,33,67],
  ['arms','Upper arms','Midway between shoulder and elbow, relaxed.',88,21,33],
  ['forearms','Forearms','Widest part, just below the elbow.',118,15,27],
  ['waist','Waist','Narrowest part, above the navel.',106,36,64],
  ['belly','Belly','Level with the navel. Don’t pull in.',120,36,64],
  ['hips','Hips','Around the fullest part of the buttocks.',138,33,67],
  ['thighs','Thighs','Widest part, just below the buttock.',162,33,49],
  ['calves','Calves','Widest part of the lower leg.',213,34,47]
];
const figure = ([, , , y, a, b]) => `<svg viewBox="0 0 100 260" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="50" cy="24" r="16"/><path d="M45 40v12q-20 2-23 14L12 140h9l14-55 3 27-5 28 4 112h11l2-92 2 92h11l4-112-5-28 3-27 14 55h9L78 66q-3-12-23-14V40"/></g><path d="M${a} ${y}H${b}" stroke="var(--accent)" stroke-width="6" stroke-linecap="round"/></svg>`;

// Later parts add screens and nav items to these two.
const screens = {};
const NAV = [['home','Home'], ['measure','Measure'], ['settings','Settings']];

function go(name) {
  stopCam();
  const ready = S.user?.profile && S.user.measurements.length && S.user.photoAsked;
  nav.hidden = !ready || name === 'who';
  nav.innerHTML = NAV.map(([id, t]) => `<button data-go="${id}" ${id === name ? 'aria-current="page"' : ''}>${t}</button>`).join('');
  window.scrollTo(0, 0);
  return screens[name]();
}
nav.onclick = e => e.target.dataset.go && go(e.target.dataset.go);
// First unfinished setup step, so closing the app midway loses nothing.
const next = () => go(!S.user.profile ? 'profile' : !S.user.measurements.length ? 'measure' : !S.user.photoAsked ? 'photo' : 'home');

async function pick(who) {
  S.who = who;
  S.user = await DB.get('user:' + who) || {profile:null, measurements:[], photoAsked:false};
  document.documentElement.dataset.who = who;
  await DB.set('current', who);
  next();
}

screens.who = () => {
  view.innerHTML = `<h1>Who are you?</h1><button data-who="Roza">Roza</button><button data-who="Shanto">Shanto</button>`;
  view.querySelectorAll('[data-who]').forEach(b => b.onclick = () => pick(b.dataset.who));
};

screens.profile = () => {
  const p = S.user.profile || {sex:S.who === 'Roza' ? 'Female' : 'Male', activity:'Light', days:[1,3,5], minutes:60};
  const num = (k, t, min, max, step = 1) => `<label>${t}<input name="${k}" type="number" inputmode="decimal" required min="${min}" max="${max}" step="${step}" value="${esc(p[k])}"></label>`;
  const sel = (k, t, list) => `<label>${t}<select name="${k}">${list.map(o => `<option ${String(p[k]) === String(o) ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const area = (k, t) => `<label>${t}<textarea name="${k}" rows="2" placeholder="Leave empty if none">${esc(p[k])}</textarea></label>`;
  view.innerHTML = `<h1>About you, ${S.who}</h1><form>
  ${num('age','Age',13,100)}${sel('sex','Sex',['Female','Male'])}
  ${num('height','Height (cm)',100,250,.1)}${num('weight','Weight (kg)',30,300,.1)}
  ${sel('activity','Activity outside workouts',['Mostly sitting','Light','Moderate','Very active'])}
  <b>Training days</b><div class="days">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d, i) => `<label>${d}<input type="checkbox" name="day" value="${i}" ${p.days.includes(i) ? 'checked' : ''}></label>`).join('')}</div>
  <small>Choose 1 to 6, so there is at least one rest day.</small>
  ${sel('minutes','Minutes per session',[30,45,60,75,90])}
  ${area('injuries','Injuries')}${area('conditions','Health conditions')}${area('allergies','Food allergies')}${area('avoid','Foods to avoid')}
  <p class="soft">If you have an injury or health condition, check with a doctor before starting.</p>
  <p id="err" role="alert"></p><button>Save</button></form>`;
  $('form').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), v = Object.fromEntries(f);
    delete v.day;
    v.days = f.getAll('day').map(Number);
    if (v.days.length < 1 || v.days.length > 6) return $('#err').textContent = 'Choose between 1 and 6 training days.';
    ['age','height','weight','minutes'].forEach(k => v[k] = Number(v[k]));
    S.user.profile = v; await save(); next();
  };
};

screens.measure = () => {
  const last = S.user.measurements.at(-1);
  view.innerHTML = `<h1>Body measurements</h1><p class="soft">In cm. Keep the tape level and snug, not tight. Skip any you like.</p><form>
  ${PARTS.map(p => `<div class="measure">${figure(p)}<label>${p[1]}<small>${p[2]}</small><input name="${p[0]}" type="number" inputmode="decimal" min="10" max="250" step="0.1" placeholder="${last?.values[p[0]] ? 'Last: ' + esc(last.values[p[0]]) : 'cm'}"></label></div>`).join('')}
  <button>Save measurements</button><button type="button" class="alt" id="skip">Skip for now</button></form>`;
  const record = async values => {
    const list = S.user.measurements, date = today();
    const old = list.at(-1)?.date === date ? list.pop().values : {};
    list.push({date, values:{...old, ...values}}); await save(); next();
  };
  $('form').onsubmit = e => {
    e.preventDefault();
    record(Object.fromEntries([...new FormData(e.target)].filter(x => x[1]).map(([k, v]) => [k, Number(v)])));
  };
  $('#skip').onclick = () => record({});
};

screens.photo = () => {
  view.innerHTML = '<h1>Your starting photo</h1><div></div>';
  takePhoto($('div'), 'start', async () => { S.user.photoAsked = true; await save(); next(); });
};

screens.home = async () => {
  const who = S.who, first = (await DB.photos(who))[0];
  const due = (new Date(today()) - new Date(S.user.measurements.at(-1).date)) / 864e5 >= 14;
  view.innerHTML = `<h1>Hello, ${who}</h1>
  ${due ? '<div class="card"><b>Time for your 2-week measurements</b><button id="m">Add measurements</button></div>' : ''}
  <div class="card"><h2 style="margin-top:0">Your goals</h2>${GOALS[who].map(g => `<p>${g}</p>`).join('')}<p class="soft">${HONEST[who]}</p></div>
  ${first ? `<h2>Starting photo, ${esc(first.date)}</h2><img class="photo" src="${esc(first.data)}" alt="Your starting photo"><button class="alt" id="del">Delete this photo</button>` : '<button class="alt" id="add">Add a starting photo</button>'}`;
  if (due) $('#m').onclick = () => go('measure');
  if (first) $('#del').onclick = async () => { if (confirm('Delete this photo?')) { await DB.delPhoto(first.id); go('home'); } };
  else $('#add').onclick = () => go('photo');
};

screens.settings = () => {
  const other = S.who === 'Roza' ? 'Shanto' : 'Roza';
  view.innerHTML = `<h1>Settings</h1>
  <button id="switch">Switch to ${other}</button><button class="alt" id="edit">Edit my details</button>
  <h2>Backup</h2><p class="soft">Includes both people and all photos on this phone. Keep the file private.</p>
  <button id="exp">Export backup</button>
  <label class="btn alt">Import backup<input type="file" id="imp" accept=".json,application/json" hidden></label>
  <p id="msg" role="status"></p>`;
  $('#switch').onclick = () => pick(other);
  $('#edit').onclick = () => go('profile');
  // Prepared in advance: iPhone only allows sharing straight after a tap.
  let file;
  DB.backup().then(d => file = new File([JSON.stringify(d)], `fit-backup-${today()}.json`, {type:'application/json'}));
  $('#exp').onclick = async () => {
    if (!file) return $('#msg').textContent = 'Still preparing. Tap again in a moment.';
    if (navigator.canShare?.({files:[file]})) {
      try { return await navigator.share({files:[file]}); }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  $('#imp').onchange = async e => {
    const f = e.target.files[0];
    if (!f || !confirm('Replace everything on this phone with this backup?')) return;
    try { await DB.restore(JSON.parse(await f.text())); location.reload(); }
    catch (err) { $('#msg').textContent = 'Import failed, nothing was changed. ' + err.message; }
  };
};

addEventListener('DOMContentLoaded', async () => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.();
  try {
    const who = await DB.get('current');
    who ? await pick(who) : go('who');
  } catch {
    view.innerHTML = '<p>Storage is blocked. Turn off private browsing and reopen the app.</p>';
  }
});
