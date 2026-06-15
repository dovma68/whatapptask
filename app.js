// ---------- Accessibility toolbar ----------
const A11Y_KEY = 'whatsappTasksA11y';
const FONT_SIZES = ['fs-default', 'fs-large', 'fs-xlarge'];

let a11yPrefs = (() => {
  try {
    return JSON.parse(localStorage.getItem(A11Y_KEY)) || {};
  } catch (e) {
    return {};
  }
})();

a11yPrefs.fontSize = a11yPrefs.fontSize || 'fs-default';
a11yPrefs.contrast = !!a11yPrefs.contrast;
a11yPrefs.theme = a11yPrefs.theme || 'system'; // 'system' | 'dark' | 'light'

function saveA11yPrefs() {
  localStorage.setItem(A11Y_KEY, JSON.stringify(a11yPrefs));
}

function applyA11yPrefs() {
  const html = document.documentElement;

  html.classList.remove('fs-large', 'fs-xlarge');
  if (a11yPrefs.fontSize !== 'fs-default') html.classList.add(a11yPrefs.fontSize);

  html.classList.toggle('high-contrast', a11yPrefs.contrast);
  document.getElementById('contrastBtn').setAttribute('aria-pressed', String(a11yPrefs.contrast));

  html.classList.remove('theme-dark', 'theme-light');
  if (a11yPrefs.theme === 'dark') html.classList.add('theme-dark');
  if (a11yPrefs.theme === 'light') html.classList.add('theme-light');
  document.getElementById('themeBtn').setAttribute('aria-pressed', String(a11yPrefs.theme === 'dark'));
}

document.getElementById('fontIncreaseBtn').addEventListener('click', () => {
  const idx = FONT_SIZES.indexOf(a11yPrefs.fontSize);
  a11yPrefs.fontSize = FONT_SIZES[Math.min(idx + 1, FONT_SIZES.length - 1)];
  saveA11yPrefs();
  applyA11yPrefs();
});

document.getElementById('fontDecreaseBtn').addEventListener('click', () => {
  const idx = FONT_SIZES.indexOf(a11yPrefs.fontSize);
  a11yPrefs.fontSize = FONT_SIZES[Math.max(idx - 1, 0)];
  saveA11yPrefs();
  applyA11yPrefs();
});

document.getElementById('fontResetBtn').addEventListener('click', () => {
  a11yPrefs.fontSize = 'fs-default';
  saveA11yPrefs();
  applyA11yPrefs();
});

document.getElementById('contrastBtn').addEventListener('click', () => {
  a11yPrefs.contrast = !a11yPrefs.contrast;
  saveA11yPrefs();
  applyA11yPrefs();
});

document.getElementById('themeBtn').addEventListener('click', () => {
  a11yPrefs.theme = a11yPrefs.theme === 'dark' ? 'light' : 'dark';
  saveA11yPrefs();
  applyA11yPrefs();
});

applyA11yPrefs();

// ---------- State ----------
const STORAGE_KEY = 'whatsappTasksState';

let state = loadState() || { tasks: [] };

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return 't_' + Math.random().toString(36).slice(2, 10);
}

// ---------- Reps / categories ----------
const REP_BY_CATEGORY = {
  'תביעות': 'יולנד',
  'ביטוח עסקי': 'יולנד',
  'ביטוח רכב': 'עיתי',
  'ביטוח דירה': 'עיתי',
  'ביטוח חיים': 'תהילה',
  'אחר': 'יולנד'
};

const REPS = [
  { name: 'יולנד', domain: 'תביעות וביטוח עסקי' },
  { name: 'עיתי', domain: 'ביטוח רכב ודירה' },
  { name: 'תהילה', domain: 'ביטוח חיים' }
];

const STATUS_LABELS = {
  not_started: 'לא טופל',
  in_progress: 'בטיפול',
  done: 'הושלם'
};

// ---------- DOM refs ----------
const $ = (id) => document.getElementById(id);

const taskDesc = $('taskDesc');
const taskSource = $('taskSource');
const taskCategory = $('taskCategory');
const taskRep = $('taskRep');
const taskDate = $('taskDate');
const addTaskBtn = $('addTaskBtn');
const repHint = $('repHint');

const statTotal = $('statTotal');
const statDone = $('statDone');
const statOverdue = $('statOverdue');
const statAvgDays = $('statAvgDays');
const repSummary = $('repSummary');

const filterRep = $('filterRep');
const filterSource = $('filterSource');
const filterStatus = $('filterStatus');
const filterSort = $('filterSort');

const taskList = $('taskList');
const emptyState = $('emptyState');

// ---------- Date helpers ----------
function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysElapsed(dateStr) {
  if (!dateStr) return 0;
  const received = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((today - received) / 86400000);
  return Math.max(0, diff);
}

function urgencyClass(days) {
  if (days >= 3) return 'urgency-late';
  if (days === 2) return 'urgency-warn';
  return 'urgency-ok';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

// ---------- Init form defaults ----------
taskDate.value = todayStr();

function syncRepSuggestion() {
  const suggested = REP_BY_CATEGORY[taskCategory.value];
  if (suggested) taskRep.value = suggested;
}

taskCategory.addEventListener('change', syncRepSuggestion);
syncRepSuggestion();

// ---------- Add task ----------
addTaskBtn.addEventListener('click', () => {
  const desc = taskDesc.value.trim();
  if (!desc) {
    alert('יש להזין תיאור למשימה');
    taskDesc.focus();
    return;
  }

  state.tasks.unshift({
    id: uid(),
    desc,
    source: taskSource.value,
    category: taskCategory.value,
    rep: taskRep.value,
    receivedDate: taskDate.value || todayStr(),
    status: 'not_started',
    note: ''
  });

  taskDesc.value = '';
  taskDate.value = todayStr();
  taskDesc.focus();

  saveState();
  renderAll();
});

taskDesc.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addTaskBtn.click();
});

// ---------- Filters ----------
[filterRep, filterSource, filterStatus, filterSort].forEach(el => {
  el.addEventListener('change', renderTasks);
});

// ---------- Task management ----------
function removeTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
  renderAll();
}

function updateTask(id, patch) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  Object.assign(task, patch);
  saveState();
  renderAll();
}

// ---------- Rendering ----------
function getVisibleTasks() {
  let tasks = state.tasks.slice();

  if (filterRep.value) tasks = tasks.filter(t => t.rep === filterRep.value);
  if (filterSource.value) tasks = tasks.filter(t => t.source === filterSource.value);
  if (filterStatus.value) tasks = tasks.filter(t => t.status === filterStatus.value);

  switch (filterSort.value) {
    case 'days_desc':
      tasks.sort((a, b) => daysElapsed(b.receivedDate) - daysElapsed(a.receivedDate));
      break;
    case 'days_asc':
      tasks.sort((a, b) => daysElapsed(a.receivedDate) - daysElapsed(b.receivedDate));
      break;
    case 'date_desc':
      tasks.sort((a, b) => b.receivedDate.localeCompare(a.receivedDate));
      break;
    case 'date_asc':
      tasks.sort((a, b) => a.receivedDate.localeCompare(b.receivedDate));
      break;
  }

  return tasks;
}

function renderTasks() {
  const tasks = getVisibleTasks();
  taskList.innerHTML = '';
  emptyState.style.display = state.tasks.length === 0 ? 'block' : 'none';

  if (state.tasks.length > 0 && tasks.length === 0) {
    const noMatch = document.createElement('div');
    noMatch.className = 'empty-state';
    noMatch.textContent = 'אין משימות שתואמות לסינון הנבחר.';
    taskList.appendChild(noMatch);
    return;
  }

  tasks.forEach(task => {
    const days = daysElapsed(task.receivedDate);
    const urgency = urgencyClass(days);
    const isDone = task.status === 'done';

    const card = document.createElement('div');
    card.className = `task-card ${urgency}${isDone ? ' is-done' : ''}`;
    card.setAttribute('role', 'listitem');

    // Top row
    const top = document.createElement('div');
    top.className = 'task-top';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = isDone;
    checkbox.setAttribute('aria-label', `סמן את המשימה "${task.desc}" כהושלמה`);
    checkbox.addEventListener('change', () => {
      updateTask(task.id, { status: checkbox.checked ? 'done' : 'in_progress' });
    });

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'task-title' + (isDone ? ' done' : '');
    titleInput.value = task.desc;
    titleInput.setAttribute('aria-label', 'תיאור המשימה');
    titleInput.addEventListener('change', () => updateTask(task.id, { desc: titleInput.value }));

    const removeBtn = document.createElement('button');
    removeBtn.className = 'task-remove';
    removeBtn.textContent = '🗑️';
    removeBtn.title = 'הסרת משימה';
    removeBtn.setAttribute('aria-label', `הסרת המשימה "${task.desc}"`);
    removeBtn.addEventListener('click', () => removeTask(task.id));

    top.appendChild(checkbox);
    top.appendChild(titleInput);
    top.appendChild(removeBtn);

    // Badges
    const badges = document.createElement('div');
    badges.className = 'task-badges';

    const sourceBadge = document.createElement('span');
    sourceBadge.className = `badge badge-source-${task.source}`;
    sourceBadge.textContent = `📱 נייד ${task.source}`;

    const categoryBadge = document.createElement('span');
    categoryBadge.className = 'badge badge-category';
    categoryBadge.textContent = task.category;

    const dateBadge = document.createElement('span');
    dateBadge.className = 'badge badge-category';
    dateBadge.textContent = `התקבל: ${formatDate(task.receivedDate)}`;

    const daysBadge = document.createElement('span');
    daysBadge.className = `badge badge-days ${urgency}`;
    daysBadge.textContent = days === 0 ? 'התקבל היום' : `${days} ${days === 1 ? 'יום' : 'ימים'} שעברו`;

    badges.appendChild(sourceBadge);
    badges.appendChild(categoryBadge);
    badges.appendChild(dateBadge);
    badges.appendChild(daysBadge);

    // Controls
    const controls = document.createElement('div');
    controls.className = 'task-controls';

    // Rep select
    const repWrap = document.createElement('div');
    repWrap.innerHTML = `<label for="rep-${task.id}">נציג מטפל</label>`;
    const repSelect = document.createElement('select');
    repSelect.id = `rep-${task.id}`;
    REPS.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.name;
      opt.textContent = `${r.name} (${r.domain})`;
      if (r.name === task.rep) opt.selected = true;
      repSelect.appendChild(opt);
    });
    repSelect.addEventListener('change', () => updateTask(task.id, { rep: repSelect.value }));
    repWrap.appendChild(repSelect);

    // Status select
    const statusWrap = document.createElement('div');
    statusWrap.innerHTML = `<label for="status-${task.id}">סטטוס <span class="status-badge status-${task.status}">${STATUS_LABELS[task.status]}</span></label>`;
    const statusSelect = document.createElement('select');
    statusSelect.id = `status-${task.id}`;
    Object.entries(STATUS_LABELS).forEach(([val, label]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (val === task.status) opt.selected = true;
      statusSelect.appendChild(opt);
    });
    statusSelect.addEventListener('change', () => updateTask(task.id, { status: statusSelect.value }));
    statusWrap.appendChild(statusSelect);

    // Date received (editable)
    const dateWrap = document.createElement('div');
    dateWrap.innerHTML = `<label for="date-${task.id}">תאריך קבלה</label>`;
    const dateInput = document.createElement('input');
    dateInput.type = 'date';
    dateInput.id = `date-${task.id}`;
    dateInput.value = task.receivedDate;
    dateInput.addEventListener('change', () => updateTask(task.id, { receivedDate: dateInput.value }));
    dateWrap.appendChild(dateInput);

    controls.appendChild(repWrap);
    controls.appendChild(statusWrap);
    controls.appendChild(dateWrap);

    // Note
    const note = document.createElement('textarea');
    note.className = 'task-note';
    note.rows = 2;
    note.setAttribute('aria-label', 'הערה למשימה');
    note.placeholder = 'הערה / פירוט / היזון חוזר על המשימה...';
    note.value = task.note || '';
    note.addEventListener('change', () => updateTask(task.id, { note: note.value }));

    card.appendChild(top);
    card.appendChild(badges);
    card.appendChild(controls);
    card.appendChild(note);

    taskList.appendChild(card);
  });
}

// ---------- Dashboard ----------
function renderDashboard() {
  const open = state.tasks.filter(t => t.status !== 'done');
  const done = state.tasks.filter(t => t.status === 'done');
  const overdue = open.filter(t => daysElapsed(t.receivedDate) >= 3);

  statTotal.textContent = open.length;
  statDone.textContent = done.length;
  statOverdue.textContent = overdue.length;

  const avgDays = open.length === 0
    ? 0
    : Math.round((open.reduce((sum, t) => sum + daysElapsed(t.receivedDate), 0) / open.length) * 10) / 10;
  statAvgDays.textContent = avgDays;

  // Rep summary
  repSummary.innerHTML = '';
  REPS.forEach(rep => {
    const repOpen = open.filter(t => t.rep === rep.name);
    const repOverdue = repOpen.filter(t => daysElapsed(t.receivedDate) >= 3);

    const card = document.createElement('div');
    card.className = 'rep-card';
    card.innerHTML = `
      <div class="rep-card-name"><span class="rep-dot rep-${rep.name}" aria-hidden="true"></span> ${rep.name}</div>
      <div class="rep-card-domain">${rep.domain}</div>
      <div class="rep-card-stats">
        <div>פתוחות<b>${repOpen.length}</b></div>
        <div>דורשות תשומת לב<b>${repOverdue.length}</b></div>
      </div>
    `;
    repSummary.appendChild(card);
  });
}

// ---------- Helpers ----------
function renderAll() {
  renderTasks();
  renderDashboard();
}

renderAll();

// Refresh "days elapsed" display automatically across midnight while the page stays open
setInterval(renderAll, 60 * 1000);
