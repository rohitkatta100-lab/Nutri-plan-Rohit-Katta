/* ═══════════════════════════════════════════════════
   NutriPlan — app.js
═══════════════════════════════════════════════════ */

const MEALS = [
  { id: "breakfast",      label: "🌅 Breakfast" },
  { id: "morning_snack",  label: "🍎 Morning Snack" },
  { id: "lunch",          label: "☀️ Lunch" },
  { id: "evening_snack",  label: "🥜 Evening Snack" },
  { id: "dinner",         label: "🌙 Dinner" },
];

let foods = [];      // [{id,name,calories,protein,carbs,fat}]
let dayLog  = {};    // current day's log in memory: {meal_id: [{foodId,qty}]}
let selectedDate = null;
let openMeals = new Set(MEALS.map(m=>m.id));  // all expanded by default
window._prevPage = 'page-landing';

/* ──────────────────────────────────────────────────
   PAGE NAVIGATION
────────────────────────────────────────────────── */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (id === 'page-planner') initPlanner();
  if (id === 'page-foods')   renderFoodsTable();
  if (id === 'page-tracker') initTracker();
  window._prevPage = id;
}

/* ──────────────────────────────────────────────────
   API HELPERS
────────────────────────────────────────────────── */
async function apiFetch(url, opts={}) {
  const res = await fetch(url, { headers: {'Content-Type':'application/json'}, ...opts });
  return res.json();
}

async function loadFoods() {
  foods = await apiFetch('/api/foods');
}

async function loadDayLog(dateStr) {
  const data = await apiFetch(`/api/logs/${dateStr}`);
  return data;   // {meal_id: [{foodId, qty}]}
}

async function saveDayLog(dateStr, log) {
  await apiFetch(`/api/logs/${dateStr}`, { method:'POST', body: JSON.stringify(log) });
}

/* ──────────────────────────────────────────────────
   PLANNER INIT
────────────────────────────────────────────────── */
async function initPlanner() {
  await loadFoods();
  buildCalStrip();
}

function buildCalStrip() {
  const strip = document.getElementById('cal-strip');
  strip.innerHTML = '';
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const ds = fmtDate(d);
    const div = document.createElement('div');
    div.className = 'cal-day' + (i === 0 ? ' today' : '');
    div.dataset.date = ds;
    div.innerHTML = `
      <div class="cal-day-name">${d.toLocaleDateString('en-US',{weekday:'short'})}</div>
      <div class="cal-date">${d.getDate()} <span style="font-size:.7rem;color:var(--muted)">${d.toLocaleDateString('en-US',{month:'short'})}</span></div>
    `;
    div.onclick = () => selectDay(ds, div);
    strip.appendChild(div);
  }
}

async function selectDay(dateStr, el) {
  document.querySelectorAll('.cal-day').forEach(d => d.classList.remove('selected'));
  el.classList.add('selected');
  selectedDate = dateStr;
  const log = await loadDayLog(dateStr);
  // normalise
  dayLog = {};
  MEALS.forEach(m => {
    dayLog[m.id] = (log[m.id] || []).map(entry => ({
      foodId: entry.foodId || entry.food_id || '',
      qty: entry.qty || 100
    }));
  });
  renderDayPanel(dateStr);
}

/* ──────────────────────────────────────────────────
   DAY PANEL RENDER
────────────────────────────────────────────────── */
function renderDayPanel(dateStr) {
  const panel = document.getElementById('day-panel');
  const d = new Date(dateStr + 'T00:00:00');
  const dayTotals = calcDayTotals();
  const dayLabel = d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});

  panel.innerHTML = `
    <div class="day-header-row">
      <div class="day-label">${dayLabel}</div>
      <button class="save-day-btn-top" onclick="saveDay()">💾 Save Day</button>
    </div>
    <div class="day-totals-bar" id="day-totals-bar">
      <div class="dtb-title">📊 Daily Total</div>
      <div class="dtb-chips">
        <div class="dt-chip cal"><div class="dv" id="dtv-cal">${Math.round(dayTotals.cal)}</div><div class="dl">kcal</div></div>
        <div class="dt-chip pro"><div class="dv" id="dtv-pro">${dayTotals.protein.toFixed(1)}g</div><div class="dl">Protein</div></div>
        <div class="dt-chip carb"><div class="dv" id="dtv-carb">${dayTotals.carbs.toFixed(1)}g</div><div class="dl">Carbs</div></div>
        <div class="dt-chip fat"><div class="dv" id="dtv-fat">${dayTotals.fat.toFixed(1)}g</div><div class="dl">Fat</div></div>
      </div>
    </div>
    <div class="meals-grid" id="meals-grid"></div>
    <button class="save-day-btn" onclick="saveDay()">💾 Save Day</button>
  `;

  const grid = document.getElementById('meals-grid');
  MEALS.forEach(meal => {
    grid.appendChild(buildMealCard(meal));
  });
}

function buildMealCard(meal) {
  const entries = dayLog[meal.id] || [];
  const totals  = calcMealTotals(meal.id);
  const isOpen  = openMeals.has(meal.id);

  const card = document.createElement('div');
  card.className = 'meal-card';
  card.id = `mc-${meal.id}`;

  card.innerHTML = `
    <div class="meal-card-header" onclick="toggleMeal('${meal.id}')">
      <h3>${meal.label}</h3>
      <div class="meal-summary">
        <b>${Math.round(totals.cal)}</b> kcal &nbsp;|&nbsp;
        P: ${totals.protein.toFixed(1)}g &nbsp;C: ${totals.carbs.toFixed(1)}g &nbsp;F: ${totals.fat.toFixed(1)}g
      </div>
    </div>
    <div class="meal-body" id="mb-${meal.id}" style="${isOpen?'':'display:none'}">
      <div id="food-rows-${meal.id}"></div>
      <button class="add-food-btn" onclick="addFoodRow('${meal.id}')">+ Add Food</button>
      <div class="meal-totals" id="mt-${meal.id}">
        ${renderTotalChips(totals)}
      </div>
    </div>
  `;

  // render existing rows after insertion
  setTimeout(() => {
    const rowsDiv = document.getElementById(`food-rows-${meal.id}`);
    if (rowsDiv) {
      entries.forEach((_, i) => appendFoodRow(meal.id, i));
    }
  }, 0);

  return card;
}

function toggleMeal(mealId) {
  const body = document.getElementById(`mb-${mealId}`);
  if (body.style.display === 'none') {
    body.style.display = '';
    openMeals.add(mealId);
  } else {
    body.style.display = 'none';
    openMeals.delete(mealId);
  }
}

function renderTotalChips(t) {
  return `
    <div class="total-chip cal"><span class="tc-val">${Math.round(t.cal)}</span><span class="tc-lbl">kcal</span></div>
    <div class="total-chip pro"><span class="tc-val">${t.protein.toFixed(1)}g</span><span class="tc-lbl">Protein</span></div>
    <div class="total-chip carb"><span class="tc-val">${t.carbs.toFixed(1)}g</span><span class="tc-lbl">Carbs</span></div>
    <div class="total-chip fat"><span class="tc-val">${t.fat.toFixed(1)}g</span><span class="tc-lbl">Fat</span></div>
  `;
}

/* ──────────────────────────────────────────────────
   FOOD ROWS
────────────────────────────────────────────────── */
function addFoodRow(mealId) {
  if (!dayLog[mealId]) dayLog[mealId] = [];
  dayLog[mealId].push({ foodId: '', qty: 100 });
  const idx = dayLog[mealId].length - 1;
  appendFoodRow(mealId, idx);
  refreshMealTotals(mealId);
}

function appendFoodRow(mealId, idx) {
  const container = document.getElementById(`food-rows-${mealId}`);
  if (!container) return;
  const entry = dayLog[mealId][idx];
  const food  = foods.find(f => f.id === entry.foodId);

  const rowId = `row-${mealId}-${idx}`;
  const wrap  = document.createElement('div');
  wrap.id = rowId;
  wrap.innerHTML = buildFoodRowHTML(mealId, idx, entry, food);
  container.appendChild(wrap);
}

function buildFoodRowHTML(mealId, idx, entry, food) {
  const macrosHTML = food ? buildMacroChips(food, entry.qty) : '';
  return `
    <div class="food-row">
      <div class="food-select-wrap" id="fsw-${mealId}-${idx}">
        <input type="text" class="food-search-input" 
          placeholder="Search food…"
          value="${food ? food.name : ''}"
          onfocus="showDropdown('${mealId}',${idx})"
          oninput="filterDropdown('${mealId}',${idx},this.value)"
          onblur="hideDropdown('${mealId}',${idx})"
        />
        <div class="food-dropdown" id="fd-${mealId}-${idx}" style="display:none"></div>
      </div>
      <div style="position:relative">
        <input type="number" class="qty-input" value="${entry.qty}" min="1" step="1"
          placeholder="g"
          onchange="updateQty('${mealId}',${idx},this.value)"
          title="Enter quantity in grams"
        />
        <span style="position:absolute;right:8px;top:50%;transform:translateY(-50%);font-size:.7rem;color:var(--muted);pointer-events:none">g</span>
      </div>
      <button class="remove-food-btn" onclick="removeFoodRow('${mealId}',${idx})" title="Remove">✕</button>
    </div>
    <div class="food-macros-row" id="fmr-${mealId}-${idx}">${macrosHTML}</div>
  `;
}

function showDropdown(mealId, idx) {
  const dd = document.getElementById(`fd-${mealId}-${idx}`);
  if (!dd) return;
  populateDropdown(mealId, idx, '');
  dd.style.display = 'block';
}

function hideDropdown(mealId, idx) {
  setTimeout(() => {
    const dd = document.getElementById(`fd-${mealId}-${idx}`);
    if (dd) dd.style.display = 'none';
  }, 200);
}

function filterDropdown(mealId, idx, q) {
  const dd = document.getElementById(`fd-${mealId}-${idx}`);
  if (dd) { dd.style.display = 'block'; populateDropdown(mealId, idx, q); }
}

function populateDropdown(mealId, idx, q) {
  const dd = document.getElementById(`fd-${mealId}-${idx}`);
  if (!dd) return;
  const filtered = foods.filter(f => f.name.toLowerCase().includes(q.toLowerCase()));
  dd.innerHTML = filtered.slice(0,30).map(f => `
    <div class="food-dropdown-item" onmousedown="selectFood('${mealId}',${idx},'${f.id}')">
      ${f.name}
      <span class="fd-cal">${f.calories} kcal/100g</span>
    </div>
  `).join('') || '<div class="food-dropdown-item" style="color:var(--muted)">No foods found</div>';
}

function selectFood(mealId, idx, foodId) {
  dayLog[mealId][idx].foodId = foodId;
  const food = foods.find(f => f.id === foodId);
  const input = document.querySelector(`#fsw-${mealId}-${idx} .food-search-input`);
  if (input && food) input.value = food.name;
  updateMacroChips(mealId, idx);
  refreshMealTotals(mealId);
  refreshDayTotals();
}

function updateQty(mealId, idx, val) {
  dayLog[mealId][idx].qty = parseFloat(val) || 0;
  updateMacroChips(mealId, idx);
  refreshMealTotals(mealId);
  refreshDayTotals();
}

function updateMacroChips(mealId, idx) {
  const el = document.getElementById(`fmr-${mealId}-${idx}`);
  if (!el) return;
  const entry = dayLog[mealId][idx];
  const food  = foods.find(f => f.id === entry.foodId);
  el.innerHTML = food ? buildMacroChips(food, entry.qty) : '';
}

function buildMacroChips(food, qty) {
  const r = qty / 100;
  return `
    <div class="macro-chip cal">🔥 ${Math.round(food.calories*r)} kcal</div>
    <div class="macro-chip pro">💪 P: ${(food.protein*r).toFixed(1)}g</div>
    <div class="macro-chip carb">⚡ C: ${(food.carbs*r).toFixed(1)}g</div>
    <div class="macro-chip fat">🥑 F: ${(food.fat*r).toFixed(1)}g</div>
  `;
}

function removeFoodRow(mealId, idx) {
  dayLog[mealId].splice(idx, 1);
  // full re-render of this meal's rows
  const container = document.getElementById(`food-rows-${mealId}`);
  if (container) {
    container.innerHTML = '';
    dayLog[mealId].forEach((_, i) => appendFoodRow(mealId, i));
  }
  refreshMealTotals(mealId);
  refreshDayTotals();
}

/* ──────────────────────────────────────────────────
   TOTALS
────────────────────────────────────────────────── */
function calcMealTotals(mealId) {
  return (dayLog[mealId] || []).reduce((acc, e) => {
    const f = foods.find(x => x.id === e.foodId);
    if (!f) return acc;
    const r = (e.qty || 0) / 100;
    acc.cal     += f.calories * r;
    acc.protein += f.protein  * r;
    acc.carbs   += f.carbs    * r;
    acc.fat     += f.fat      * r;
    return acc;
  }, { cal:0, protein:0, carbs:0, fat:0 });
}

function calcDayTotals() {
  return MEALS.reduce((acc, m) => {
    const t = calcMealTotals(m.id);
    acc.cal     += t.cal;
    acc.protein += t.protein;
    acc.carbs   += t.carbs;
    acc.fat     += t.fat;
    return acc;
  }, { cal:0, protein:0, carbs:0, fat:0 });
}

function refreshMealTotals(mealId) {
  const t = calcMealTotals(mealId);
  const mt = document.getElementById(`mt-${mealId}`);
  if (mt) mt.innerHTML = renderTotalChips(t);
  // update header summary
  const header = document.querySelector(`#mc-${mealId} .meal-summary`);
  if (header) {
    header.innerHTML = `<b>${Math.round(t.cal)}</b> kcal &nbsp;|&nbsp; P: ${t.protein.toFixed(1)}g &nbsp;C: ${t.carbs.toFixed(1)}g &nbsp;F: ${t.fat.toFixed(1)}g`;
  }
}

function refreshDayTotals() {
  const t = calcDayTotals();
  const cal  = document.getElementById('dtv-cal');
  const pro  = document.getElementById('dtv-pro');
  const carb = document.getElementById('dtv-carb');
  const fat  = document.getElementById('dtv-fat');
  if (cal)  cal.textContent  = Math.round(t.cal);
  if (pro)  pro.textContent  = t.protein.toFixed(1) + 'g';
  if (carb) carb.textContent = t.carbs.toFixed(1) + 'g';
  if (fat)  fat.textContent  = t.fat.toFixed(1) + 'g';
}

async function saveDay() {
  if (!selectedDate) return;
  await saveDayLog(selectedDate, dayLog);
  // mark dot on calendar
  const calDay = document.querySelector(`.cal-day[data-date="${selectedDate}"]`);
  if (calDay && !calDay.querySelector('.cal-dot')) {
    calDay.insertAdjacentHTML('beforeend','<div class="cal-dot"></div>');
  }
  toast('Day saved!', 'success');
}

/* ──────────────────────────────────────────────────
   TRACKER
────────────────────────────────────────────────── */
function initTracker() {
  const today = new Date();
  const to    = document.getElementById('tr-to');
  const from  = document.getElementById('tr-from');
  to.max = fmtDate(today);
  to.value   = fmtDate(today);
  const past7 = new Date(today); past7.setDate(today.getDate() - 6);
  from.value = fmtDate(past7);
  from.max   = fmtDate(today);
}

async function loadTracker() {
  const from = document.getElementById('tr-from').value;
  const to   = document.getElementById('tr-to').value;
  if (!from || !to) return;
  if (from > to) { toast('From date must be before To date','error'); return; }

  await loadFoods();
  const data = await apiFetch(`/api/logs/range/${from}/${to}`);
  renderTracker(data, from, to);
}

function renderTracker(data, from, to) {
  const res = document.getElementById('tracker-results');
  const days = Object.keys(data).sort();

  if (days.length === 0) {
    res.innerHTML = `<div class="empty-tracker">
      <div style="font-size:3rem;margin-bottom:12px">📭</div>
      <p>No data logged for this date range.</p>
      <p style="color:var(--muted);margin-top:8px;font-size:.85rem">Use the Meal Logger to plan & save future meals.</p>
    </div>`;
    return;
  }

  // aggregate totals
  let totalCal=0, totalPro=0, totalCarb=0, totalFat=0;
  days.forEach(ds => {
    MEALS.forEach(m => {
      (data[ds][m.id]||[]).forEach(e => {
        const f = foods.find(x=>x.id===e.foodId);
        if (!f) return;
        const r = (e.qty||0)/100;
        totalCal  += f.calories*r;
        totalPro  += f.protein*r;
        totalCarb += f.carbs*r;
        totalFat  += f.fat*r;
      });
    });
  });
  const n = days.length;

  let html = `
    <div class="tracker-summary-card">
      <h3>Summary — ${from} to ${to} (${n} day${n>1?'s':''})</h3>
      <div class="summary-stats">
        <div class="ss-card cal">
          <div class="ss-val">${Math.round(totalCal)}</div>
          <div class="ss-lbl">Total kcal</div>
          <div class="ss-avg">~${Math.round(totalCal/n)}/day avg</div>
        </div>
        <div class="ss-card pro">
          <div class="ss-val">${totalPro.toFixed(0)}g</div>
          <div class="ss-lbl">Total Protein</div>
          <div class="ss-avg">~${(totalPro/n).toFixed(1)}g/day avg</div>
        </div>
        <div class="ss-card carb">
          <div class="ss-val">${totalCarb.toFixed(0)}g</div>
          <div class="ss-lbl">Total Carbs</div>
          <div class="ss-avg">~${(totalCarb/n).toFixed(1)}g/day avg</div>
        </div>
        <div class="ss-card fat">
          <div class="ss-val">${totalFat.toFixed(0)}g</div>
          <div class="ss-lbl">Total Fat</div>
          <div class="ss-avg">~${(totalFat/n).toFixed(1)}g/day avg</div>
        </div>
      </div>
    </div>
  `;

  days.forEach(ds => {
    const dayData = data[ds];
    let dayCal=0, dayPro=0, dayCarb=0, dayFat=0;
    let mealsHtml = '';

    MEALS.forEach(m => {
      const entries = dayData[m.id] || [];
      if (entries.length === 0) return;
      let mCal=0, mPro=0, mCarb=0, mFat=0;
      const foodChips = entries.map(e => {
        const f = foods.find(x=>x.id===e.foodId);
        if (!f) return '';
        const r = (e.qty||0)/100;
        mCal+=f.calories*r; mPro+=f.protein*r; mCarb+=f.carbs*r; mFat+=f.fat*r;
        return `<div class="tdc-food-chip">${f.name} <span>${Math.round(f.calories*r)} kcal (${e.qty}g)</span></div>`;
      }).join('');
      dayCal+=mCal; dayPro+=mPro; dayCarb+=mCarb; dayFat+=mFat;
      mealsHtml += `
        <div class="tdc-meal">
          <h4>${m.label} — ${Math.round(mCal)} kcal | P: ${mPro.toFixed(1)}g C: ${mCarb.toFixed(1)}g F: ${mFat.toFixed(1)}g</h4>
          <div class="tdc-food-list">${foodChips}</div>
        </div>`;
    });

    const dd = new Date(ds+'T00:00:00');
    html += `
      <div class="tracker-day-card">
        <div class="tdc-header">
          <h3>${dd.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</h3>
          <div class="tdc-totals">
            <span style="color:var(--accent)">🔥 ${Math.round(dayCal)} kcal</span>
            <span style="color:var(--green)">P: ${dayPro.toFixed(1)}g</span>
            <span style="color:var(--blue)">C: ${dayCarb.toFixed(1)}g</span>
            <span style="color:var(--red)">F: ${dayFat.toFixed(1)}g</span>
          </div>
        </div>
        <div class="tdc-body">${mealsHtml || '<p style="color:var(--muted);font-size:.85rem">No meals logged.</p>'}</div>
      </div>`;
  });

  res.innerHTML = html;
}

/* ──────────────────────────────────────────────────
   FOOD DATABASE
────────────────────────────────────────────────── */
async function renderFoodsTable() {
  await loadFoods();
  const q = (document.getElementById('foods-search')?.value || '').toLowerCase();
  const tbody = document.getElementById('foods-tbody');
  if (!tbody) return;
  const filtered = foods.filter(f => f.name.toLowerCase().includes(q));
  tbody.innerHTML = filtered.map(f => `
    <tr>
      <td>${f.name}</td>
      <td>${f.calories}</td>
      <td>${f.protein}g</td>
      <td>${f.carbs}g</td>
      <td>${f.fat}g</td>
      <td>
        <button class="btn-ghost btn-sm" onclick="openFoodModal('${f.id}')">Edit</button>
        <button class="btn-danger btn-sm" onclick="deleteFood('${f.id}')">Delete</button>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:24px">No foods found</td></tr>`;
}

function openFoodModal(foodId = null) {
  const modal = document.getElementById('food-modal');
  document.getElementById('modal-food-id').value = foodId || '';
  document.getElementById('modal-title').textContent = foodId ? 'Edit Food' : 'Add Food';
  if (foodId) {
    const f = foods.find(x => x.id === foodId);
    if (f) {
      document.getElementById('mf-name').value = f.name;
      document.getElementById('mf-cal').value  = f.calories;
      document.getElementById('mf-pro').value  = f.protein;
      document.getElementById('mf-carb').value = f.carbs;
      document.getElementById('mf-fat').value  = f.fat;
    }
  } else {
    ['mf-name','mf-cal','mf-pro','mf-carb','mf-fat'].forEach(id => document.getElementById(id).value = '');
  }
  modal.classList.add('open');
}

function closeFoodModal() {
  document.getElementById('food-modal').classList.remove('open');
}

async function saveFood() {
  const id   = document.getElementById('modal-food-id').value;
  const name = document.getElementById('mf-name').value.trim();
  const cal  = parseFloat(document.getElementById('mf-cal').value);
  const pro  = parseFloat(document.getElementById('mf-pro').value);
  const carb = parseFloat(document.getElementById('mf-carb').value);
  const fat  = parseFloat(document.getElementById('mf-fat').value);
  if (!name || isNaN(cal)) { toast('Please fill name and calories','error'); return; }
  const body = { name, calories:cal, protein:pro||0, carbs:carb||0, fat:fat||0 };
  if (id) {
    await apiFetch(`/api/foods/${id}`, { method:'PUT', body: JSON.stringify(body) });
    toast('Food updated!','success');
  } else {
    await apiFetch('/api/foods', { method:'POST', body: JSON.stringify(body) });
    toast('Food added!','success');
  }
  closeFoodModal();
  renderFoodsTable();
}

async function deleteFood(foodId) {
  if (!confirm('Delete this food?')) return;
  await apiFetch(`/api/foods/${foodId}`, { method:'DELETE' });
  toast('Food deleted','success');
  renderFoodsTable();
}

/* ──────────────────────────────────────────────────
   UTILS
────────────────────────────────────────────────── */
function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const dd = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${dd}`;
}

function toast(msg, type='success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}
