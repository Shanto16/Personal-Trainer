// Food, water, photos, weigh-ins and charts.
// name (allergen tags)
const MEALS = {
  Breakfast:['Vegetable omelette with roti (egg gluten)','Oats with milk and banana (dairy gluten)','Yogurt, fruit and almonds (dairy nut)','Dal with roti and cucumber (gluten)','Tofu scramble with rice (soy)','Boiled eggs, rice and greens (egg)','Sweet potato, chickpeas and fruit ()'],
  Lunch:['Chicken curry, rice and salad (chicken)','Grilled fish, rice and vegetables (fish)','Dal, rice and mixed vegetables ()','Chickpea salad bowl ()','Tofu and vegetable stir-fry with rice (soy)','Lean beef, potato and greens (beef)','Egg fried rice with extra vegetables (egg)'],
  Dinner:['Baked fish with vegetables (fish)','Chicken and vegetable soup (chicken)','Lentil soup with salad ()','Prawn stir-fry with rice (shellfish)','Bean and vegetable curry with rice ()','Tofu hot pot with mushrooms (soy)','Turkey or chicken lettuce wraps (chicken)'],
  Snacks:['Fruit ()','Plain yogurt (dairy)','Roasted chickpeas ()','A small handful of nuts (nut)','Boiled egg (egg)','Edamame (soy)','Carrot and cucumber sticks ()']
};
const WORDS = {dairy:'dairy|milk|lactose|yog|curd|cheese|vegan', egg:'egg|vegan', fish:'fish|seafood|vegetarian|vegan', shellfish:'shellfish|prawn|shrimp|crab|seafood|vegetarian|vegan', nut:'nut|almond|cashew|pistachio', gluten:'gluten|wheat|roti|bread|c(o)?eliac', soy:'soy|tofu|edamame', beef:'beef|red meat|meat|vegetarian|vegan', chicken:'chicken|turkey|poultry|meat\\b|vegetarian|vegan'};
function allowed(slot, pr) {
  const text = `${pr.allergies || ''},${pr.avoid || ''}`.toLowerCase();
  const terms = text.split(/[,;\n.]|\band\b/).map(t => t.trim().replace(/^no /, '').replace(/s$/, '')).filter(t => t.length > 2 && t !== 'none');
  const tags = Object.keys(WORDS).filter(k => new RegExp(WORDS[k]).test(text));
  return MEALS[slot].filter(m => {
    const [name, t] = m.toLowerCase().split(' (');
    return !tags.some(k => t.includes(k)) && !terms.some(x => name.includes(x));
  }).map(m => m.split(' (')[0]);
}
function targets(pr, who) {
  const w = pr.weight, m = pr.height / 100, male = pr.sex === 'Male';
  const water = Math.round(Math.min(3500, Math.max(2000, w * 33)) / 250) * 250;
  if (pr.age < 18) return {water};
  const bmr = 10 * w + 6.25 * pr.height - 5 * pr.age + (male ? 5 : -161);
  const burn = bmr * ({'Mostly sitting':1.2, Light:1.35, Moderate:1.5, 'Very active':1.65}[pr.activity] + pr.days.length * .025);
  const cut = w / (m * m) < 20 || pr.conditions ? 0 : who === 'Roza' ? 400 : 300;
  const kcal = Math.round(Math.max(burn - cut, bmr, male ? 1700 : 1400) / 50) * 50;
  return {water, kcal, protein:Math.round(Math.min(w, 25 * m * m) * 1.6 / 5) * 5};
}
screens.food = async () => {
  const u = S.user, pr = u.profile, t = targets(pr, S.who), d = today();
  u.water ||= {}; u.swap ||= {};
  const ml = u.water[d] || 0;
  view.innerHTML = `<h1>Food and water</h1><div class="card"><h2>Water: ${ml} of ${t.water} ml</h2><progress max="${t.water}" value="${ml}"></progress>
  <button data-ml="250">Add 250 ml</button><button data-ml="500">Add 500 ml</button><button class="alt" data-ml="-250">Undo 250 ml</button></div>
  <div class="card"><h2>Daily targets</h2>${t.kcal ? `<p>About ${t.kcal} kcal and ${t.protein} g protein.</p><small>These are estimates. If you feel tired, dizzy or unwell, eat more and speak to a doctor.</small>` : '<p>Under 18, so no calorie target. Eat regular, balanced meals.</p>'}
  ${pr.conditions || /pregnan|feeding/i.test(pr.injuries) ? '<p><b>Check food and water amounts with a doctor, because you noted a health condition.</b></p>' : ''}</div>
  <p class="soft">Plate guide: half vegetables, a quarter protein, a quarter rice, roti or potato.${pr.allergies || pr.avoid ? ' Meals are filtered by simple word matching, so always check ingredients yourself.' : ''}</p>
  ${Object.keys(MEALS).map((slot, i) => { const list = allowed(slot, pr); return `<div class="card"><h2>${slot}</h2><p>${list.length ? list[(dow(d) + i + (u.swap[slot] || 0)) % list.length] : 'No safe idea found for your list.'}</p>${list.length > 1 ? `<button class="alt" data-slot="${slot}">Swap</button>` : ''}</div>`; }).join('')}`;
  view.querySelectorAll('[data-ml],[data-slot]').forEach(b => b.onclick = async () => {
    if (b.dataset.slot) u.swap[b.dataset.slot] = (u.swap[b.dataset.slot] || 0) + 1;
    else u.water[d] = Math.max(0, ml + Number(b.dataset.ml));
    await save(); const y = scrollY; await go('food'); scrollTo(0, y);
  });
};
function chart(title, unit, data) {
  if (!data.length) return '';
  const v = data.map(x => x[1]), lo = Math.min(...v), span = Math.max(...v) - lo || 1;
  const pts = data.map((x, i) => [data.length > 1 ? 10 + i * 280 / (data.length - 1) : 150, 70 - (x[1] - lo) / span * 60]);
  return `<div class="card"><b>${title}: ${v.at(-1)} ${unit}</b><svg viewBox="0 0 300 80" width="100%"><polyline points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"/>`).join('')}</svg>
  <small>${nice(data[0][0])}: ${v[0]} ${unit}. ${data.length > 1 ? `Change: ${+(v.at(-1) - v[0]).toFixed(1)} ${unit}.` : 'Add another to see a trend.'}</small></div>`;
}
const shot = p => `<figure><img class="photo" src="${esc(p.data)}" alt="Photo from ${nice(p.date)}"><figcaption>${nice(p.date)}</figcaption></figure>`;
screens.progress = async () => {
  const u = S.user, d = today(), photos = await DB.photos(S.who);
  u.weights ||= [];
  if (u.weights.at(-1)?.kg !== u.profile.weight) {
    u.weights = [...u.weights.filter(x => x.date !== d), {date:d, kg:u.profile.weight}]; await save();
  }
  const done = new Set([...(u.finished || []), ...(u.plan?.items.filter(s => s.done).map(s => s.date) || [])]);
  const monday = plus(d, -((dow(d) + 6) % 7));
  const week = (start, title) => {
    const end = plus(start, 6), ph = photos.filter(p => p.date >= start && p.date <= end);
    const inW = u.weights.filter(x => x.date >= start && x.date <= end);
    const before = u.weights.filter(x => x.date < start).at(-1) || inW[0];
    const change = inW.length && (inW.length > 1 || before !== inW[0]) ? `${+(inW.at(-1).kg - before.kg).toFixed(1)} kg` : 'not enough weigh-ins yet';
    return `<div class="card"><h2>${title}</h2><p>Workouts done: ${[...done].filter(x => x >= start && x <= end).length}<br>Weight change: ${change}</p>${ph.length > 1 ? `<div class="pair">${shot(ph[0])}${shot(ph.at(-1))}</div>` : ''}</div>`;
  };
  const keys = PARTS.map(p => chart(p[1], 'cm', u.measurements.filter(m => m.values[p[0]]).map(m => [m.date, m.values[p[0]]]))).join('');
  view.innerHTML = `<h1>Progress</h1>${week(monday, 'This week')}${week(plus(monday, -7), 'Last week')}
  <label>Today’s weight (kg)<input id="kg" type="number" inputmode="decimal" min="30" max="300" step="0.1" value="${esc(u.profile.weight)}"></label><button id="weigh">Save weight</button>
  ${chart('Weight', 'kg', u.weights.map(x => [x.date, x.kg]))}
  <h2>Photos</h2><p class="soft">Tap a photo to see it beside your first one.</p><div id="cmp"></div>
  <div class="thumbs">${photos.map((p, i) => `<button data-i="${i}" aria-label="Photo from ${nice(p.date)}"><img src="${esc(p.data)}" alt=""></button>`).join('')}</div>
  <button class="alt" id="add">Add a photo</button><div id="camera"></div><h2>Measurements</h2>${keys || '<p class="soft">Add measurements to see charts.</p>'}`;
  $('#weigh').onclick = async () => {
    const kg = Number($('#kg').value);
    if (!(kg >= 30 && kg <= 300)) return;
    u.profile.weight = kg;
    u.weights = [...u.weights.filter(x => x.date !== d), {date:d, kg}]; await save(); go('progress');
  };
  $('#add').onclick = () => { $('#add').hidden = true; takePhoto($('#camera'), 'extra', () => go('progress')); };
  view.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const p = photos[b.dataset.i];
    $('#cmp').innerHTML = `<div class="pair">${shot(photos[0])}${shot(p)}</div><button class="alt" id="del">Delete the ${nice(p.date)} photo</button>`;
    $('#del').onclick = async () => { if (confirm('Delete this photo?')) { await DB.delPhoto(p.id); go('progress'); } };
    $('#cmp').scrollIntoView();
  });
};
NAV.splice(2, 0, ['food','Food'], ['progress','Progress']);
