// Personal Expense Manager — UI-improved with clickable bar chart
// Uses localStorage and Chart.js

/* ========= Elements ========= */
const form = document.getElementById('expense-form');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');

const expensesList = document.getElementById('expenses-list');
const totalExp = document.getElementById('total-exp');
const countExp = document.getElementById('count-exp');

const totalTodayEl = document.getElementById('total-today');
const totalMonthEl = document.getElementById('total-month');
const totalYearEl = document.getElementById('total-year');

const filterCategory = document.getElementById('filter-category');
const filterFrom = document.getElementById('filter-from');
const filterTo = document.getElementById('filter-to');

const applyFilterBtn = document.getElementById('apply-filter');
const resetFilterBtn = document.getElementById('reset-filter');
const exportCsvBtn = document.getElementById('export-csv');
const exportCsvTopBtn = document.getElementById('export-csv-top');
const clearAllBtn = document.getElementById('clear-all');
const clearAllTopBtn = document.getElementById('clear-all-top');

let expenses = [];
let editingId = null;
const STORAGE_KEY = 'pem_expenses_v1';

let categoryChart = null;
let barChart = null;
let lastBarDates = []; // stores YYYY-MM-DD array used by last bar render

/* ========= Storage ========= */
function loadExpenses(){
  const raw = localStorage.getItem(STORAGE_KEY);
  expenses = raw ? JSON.parse(raw) : [];
}
function saveExpenses(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

/* ========= Utilities ========= */
function uid(){ return 'id_' + Math.random().toString(36).slice(2,9); }
function formatCurrency(num){ return '₹' + Number(num).toFixed(2); }
function escapeHtml(text){ return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;'); }

/* ========= Aggregates ========= */
function updateAggregates(allExpenses){
  const todayISO = new Date().toISOString().slice(0,10);
  const now = new Date();
  const thisYear = String(now.getFullYear());
  const thisMonth = `${thisYear}-${String(now.getMonth()+1).padStart(2,'0')}`;

  let totToday = 0, totMonth = 0, totYear = 0;
  allExpenses.forEach(e => {
    if(!e.date) return;
    const d = e.date;
    if(d === todayISO) totToday += Number(e.amount) || 0;
    if(d.startsWith(thisMonth)) totMonth += Number(e.amount) || 0;
    if(d.startsWith(thisYear)) totYear += Number(e.amount) || 0;
  });

  totalTodayEl.textContent = formatCurrency(totToday);
  totalMonthEl.textContent = formatCurrency(totMonth);
  totalYearEl.textContent = formatCurrency(totYear);
}

/* ========= Render list ========= */
function renderExpenses(list){
  expensesList.innerHTML = '';
  if(!Array.isArray(list) || list.length === 0){
    expensesList.innerHTML = `<div style="color:var(--muted);padding:12px">No expenses match the selected filters.</div>`;
    totalExp.textContent = formatCurrency(0);
    countExp && (countExp.textContent = 0);
    renderCategoryChart([]);
    renderBarChart([]);
    updateAggregates(expenses);
    return;
  }

  let total = 0;
  list.forEach(item => {
    total += Number(item.amount) || 0;
    const wrapper = document.createElement('div');
    wrapper.className = 'expense-item';
    wrapper.innerHTML = `
      <div class="expense-info">
        <div>
          <div class="expense-title">${escapeHtml(item.title)}</div>
          <div class="expense-meta">${escapeHtml(item.category)} • ${escapeHtml(item.date)}</div>
        </div>
      </div>
      <div class="expense-right">
        <div class="expense-amount">${formatCurrency(item.amount)}</div>
        <div class="item-actions">
          <button class="small-icon edit-btn" data-id="${item.id}" title="Edit">✎</button>
          <button class="small-icon delete-btn" data-id="${item.id}" title="Delete">🗑</button>
        </div>
      </div>
    `;
    expensesList.appendChild(wrapper);
  });

  totalExp.textContent = formatCurrency(total);
  countExp && (countExp.textContent = list.length);
  renderCategoryChart(list);
  renderBarChart(list);
  updateAggregates(expenses);
}

/* ========= Form: Add / Update ========= */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;

  if(!title){ alert('Enter a title'); return; }
  if(!date){ alert('Enter a date'); return; }
  if(isNaN(amount) || amount <= 0){ alert('Enter a valid amount > 0'); return; }

  if(editingId){
    const idx = expenses.findIndex(x => x.id === editingId);
    if(idx !== -1){
      expenses[idx].title = title;
      expenses[idx].amount = amount;
      expenses[idx].category = category;
      expenses[idx].date = date;
      saveExpenses();
      resetForm();
      renderExpenses(filterExpenses());
      return;
    }
  }

  const expense = { id: uid(), title, amount, category, date };
  expenses.unshift(expense);
  saveExpenses();
  resetForm();
  renderExpenses(filterExpenses());
});

/* ========= Edit / Delete handlers ========= */
expensesList.addEventListener('click', (e) => {
  const editBtn = e.target.closest('.edit-btn');
  const delBtn = e.target.closest('.delete-btn');

  if(editBtn){
    const id = editBtn.dataset.id;
    const item = expenses.find(x => x.id === id);
    if(item){
      titleInput.value = item.title;
      amountInput.value = item.amount;
      categoryInput.value = item.category;
      dateInput.value = item.date;
      editingId = id;
      document.getElementById('save-btn').textContent = 'Update';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if(delBtn){
    const id = delBtn.dataset.id;
    if(confirm('Delete this expense?')){
      expenses = expenses.filter(x => x.id !== id);
      saveExpenses();
      renderExpenses(filterExpenses());
    }
  }
});

/* ========= Filters ========= */
function filterExpenses(){
  const cat = filterCategory.value;
  const from = filterFrom.value;
  const to = filterTo.value;

  return expenses.filter(item => {
    if(cat !== 'all' && item.category !== cat) return false;
    if(from && item.date < from) return false;
    if(to && item.date > to) return false;
    return true;
  });
}

applyFilterBtn.addEventListener('click', () => renderExpenses(filterExpenses()));
resetFilterBtn.addEventListener('click', () => {
  filterCategory.value = 'all'; filterFrom.value=''; filterTo.value=''; renderExpenses(expenses);
});

/* ========= CSV Export ========= */
function exportCSV(list){
  if(!list) list = filterExpenses();
  const rows = [['Title','Amount','Category','Date']];
  list.forEach(r => rows.push([r.title, r.amount, r.category, r.date]));
  const csv = rows.map(r => r.map(cell => '"' + String(cell).replaceAll('"','""') + '"').join(',')).join('\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'expenses.csv'; a.click();
  URL.revokeObjectURL(url);
}
exportCsvBtn.addEventListener('click', ()=> exportCSV(filterExpenses()));
exportCsvTopBtn && exportCsvTopBtn.addEventListener('click', ()=> exportCSV(filterExpenses()));

/* ========= Clear All ========= */
clearAllBtn.addEventListener('click', () => {
  if(confirm('Clear ALL expenses? This cannot be undone.')){
    expenses = []; saveExpenses(); renderExpenses(expenses);
  }
});
clearAllTopBtn && clearAllTopBtn.addEventListener('click', () => {
  if(confirm('Clear ALL expenses? This cannot be undone.')){
    expenses = []; saveExpenses(); renderExpenses(expenses);
  }
});

/* ========= Charts ========= */
function renderCategoryChart(list){
  // group by category for items within last 30 days (supplied list)
  const today = new Date(); const past = new Date(); past.setDate(today.getDate() - 30);
  const recent = list.filter(it => new Date(it.date) >= past);

  const map = {};
  recent.forEach(it => { map[it.category] = (map[it.category] || 0) + Number(it.amount); });

  const labels = Object.keys(map);
  const data = labels.map(l => map[l]);

  const ctx = document.getElementById('catChart').getContext('2d');
  if(categoryChart) categoryChart.destroy();
  categoryChart = new Chart(ctx, {
    type: 'pie',
    data: { labels, datasets: [{ data }] },
    options: { plugins: { legend: { position: 'bottom' } }, responsive:true, maintainAspectRatio:false }
  });
}

function renderBarChart(list){
  const today = new Date();
  const dates = [];
  for(let i = 29; i >= 0; i--){
    const d = new Date(); d.setDate(today.getDate() - i);
    dates.push(d.toISOString().slice(0,10));
  }
  lastBarDates = dates.slice(); // store for click handler

  const sums = {};
  list.forEach(it => {
    if(!it.date) return;
    sums[it.date] = (sums[it.date] || 0) + Number(it.amount || 0);
  });

  const labels = dates.map(d => {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString(undefined, { day: '2-digit', month:'short' });
  });
  const data = dates.map(d => sums[d] || 0);

  const ctx = document.getElementById('dateBarChart').getContext('2d');
  if(barChart) barChart.destroy();
  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Daily total (₹)',
        data,
        maxBarThickness: 28,
        barPercentage: 0.85,
        categoryPercentage: 0.9,
        backgroundColor: data.map(v => v > 0 ? 'rgba(59,130,246,0.9)' : 'rgba(203,213,225,0.6)')
      }]
    },
    options: {
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => '₹' + Number(ctx.raw).toFixed(2) } } },
      scales: {
        y: { beginAtZero:true, ticks:{ callback: v => '₹' + v } },
        x: { ticks:{ autoSkip:true, maxTicksLimit:10, maxRotation:45, minRotation:0 }, grid:{display:false} }
      },
      responsive:true, maintainAspectRatio:false,
      onClick: (evt, elements) => {
        if(!elements.length) return;
        const idx = elements[0].index;
        const date = lastBarDates[idx]; // YYYY-MM-DD
        // set filters to that date
        filterFrom.value = date;
        filterTo.value = date;
        renderExpenses(filterExpenses());
        // flash selected bar visually (temporary)
        highlightBar(idx);
      }
    }
  });
}

/* small flash effect to highlight clicked bar */
function highlightBar(index){
  if(!barChart) return;
  const meta = barChart.getDatasetMeta(0);
  const prev = meta.data[index];
  const orig = prev.options.backgroundColor;
  prev.options.backgroundColor = 'rgba(16,185,129,0.95)';
  barChart.update();
  setTimeout(()=>{ prev.options.backgroundColor = orig; barChart.update(); }, 700);
}

/* ========= Helpers and init ========= */
function resetForm(){
  form.reset();
  dateInput.value = new Date().toISOString().slice(0,10);
  editingId = null;
  document.getElementById('save-btn').textContent = 'Add Expense';
}

(function init(){
  dateInput.value = new Date().toISOString().slice(0,10);
  loadExpenses();
  renderExpenses(expenses);
})();
