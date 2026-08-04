/**
 * Daily Goals & Habit Tracker Controller (js/goals.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const percentText = document.getElementById('goals-percent-text');
  const progressBar = document.getElementById('goals-progress-bar');
  const summaryText = document.getElementById('goals-summary-text');

  const tabAll = document.getElementById('tab-all-goals');
  const tabCouple = document.getElementById('tab-couple-goals');
  const tabPersonal = document.getElementById('tab-personal-goals');

  const addForm = document.getElementById('add-goal-form');
  const inputTitle = document.getElementById('goal-input-title');
  const isSharedCheck = document.getElementById('goal-is-shared');
  const isRecurringCheck = document.getElementById('goal-is-recurring');

  const listContainer = document.getElementById('goals-list-container');
  const toast = document.getElementById('toast');

  let currentTab = 'all'; // all, couple, personal

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    toast.classList.add('visible');
    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.classList.add('hidden'), 300);
    }, 2500);
  }

  function getStorageKey() {
    const pairing = mf.getPairingData();
    const pid = pairing ? pairing.pairingId : 'default_couple';
    return `moon_goals_${pid}`;
  }

  function getAllGoals() {
    const raw = localStorage.getItem(getStorageKey());
    if (raw) {
      try {
        const goals = JSON.parse(raw);
        checkDailyResets(goals);
        return goals;
      } catch (e) {}
    }

    // Default pre-populated sample couple goals
    const user = mf.getCurrentUser() || { uid: 'user_me', displayName: 'You' };
    const sample = [
      {
        id: 'g_sample_1',
        title: 'Send a cozy good morning text ☀️',
        isShared: true,
        isRecurring: true,
        completed: true,
        streak: 5,
        lastCompletedDate: getTodayDateString(),
        createdBy: user.uid
      },
      {
        id: 'g_sample_2',
        title: 'Drink 2 Liters of Water 💧',
        isShared: true,
        isRecurring: true,
        completed: false,
        streak: 3,
        lastCompletedDate: null,
        createdBy: user.uid
      },
      {
        id: 'g_sample_3',
        title: 'Plan next month weekend movie night 🎬',
        isShared: true,
        isRecurring: false,
        completed: false,
        streak: 0,
        lastCompletedDate: null,
        createdBy: user.uid
      }
    ];
    localStorage.setItem(getStorageKey(), JSON.stringify(sample));
    return sample;
  }

  function saveGoalsList(list) {
    localStorage.setItem(getStorageKey(), JSON.stringify(list));
    renderGoals();
  }

  function getTodayDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Automatic midnight / daily reset check for recurring goals
  function checkDailyResets(goals) {
    const today = getTodayDateString();
    let modified = false;

    goals.forEach(g => {
      if (g.isRecurring && g.lastCompletedDate && g.lastCompletedDate !== today) {
        // If last completed date was yesterday, keep streak; if older, reset streak
        const last = new Date(g.lastCompletedDate);
        const now = new Date(today);
        const diffDays = Math.round((now - last) / (1000 * 60 * 60 * 24));

        if (diffDays > 1) {
          g.streak = 0;
        }

        g.completed = false;
        modified = true;
      }
    });

    if (modified) {
      localStorage.setItem(getStorageKey(), JSON.stringify(goals));
    }
  }

  // Render Goals & Update Progress
  function renderGoals() {
    const user = mf.getCurrentUser() || { uid: 'user_me', displayName: 'You' };
    let goals = getAllGoals();

    // Calculate overall daily stats
    const totalGoals = goals.length;
    const completedGoals = goals.filter(g => g.completed).length;
    const percent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    percentText.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
    summaryText.textContent = `${completedGoals} of ${totalGoals} tasks completed today`;

    // Filter by tab
    if (currentTab === 'couple') {
      goals = goals.filter(g => g.isShared);
    } else if (currentTab === 'personal') {
      goals = goals.filter(g => !g.isShared && g.createdBy === user.uid);
    }

    if (goals.length === 0) {
      listContainer.innerHTML = `
        <div style="text-align:center; padding: 30px; color: var(--text-muted); font-size: 0.9rem;">
          No goals found in this tab. Add one above! 🎯
        </div>
      `;
      return;
    }

    listContainer.innerHTML = goals.map(g => {
      const isOwner = g.createdBy === user.uid;
      const typeBadge = g.isShared ? '💕 Couple' : '👤 Personal';
      const streakBadge = (g.isRecurring && g.streak > 0) ? `🔥 ${g.streak} d` : null;

      return `
        <div class="goals-item-card ${g.completed ? 'completed' : ''}">
          <div class="goals-item-left">
            <button class="goals-check-box toggle-goal-btn" data-id="${g.id}">
              ${g.completed ? '✓' : ''}
            </button>
            <div>
              <div class="goals-item-text">${escapeHtml(g.title)}</div>
              <div style="display:flex; gap: 6px; margin-top: 4px;">
                <span class="goals-badge-type">${typeBadge}</span>
                ${streakBadge ? `<span class="goals-badge-streak">${streakBadge}</span>` : ''}
              </div>
            </div>
          </div>
          <button class="goals-delete-btn delete-goal-btn" data-id="${g.id}" title="Delete goal">🗑️</button>
        </div>
      `;
    }).join('');

    // Toggle Listeners
    listContainer.querySelectorAll('.toggle-goal-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const list = getAllGoals();
        const item = list.find(g => g.id === id);
        if (item) {
          item.completed = !item.completed;
          const today = getTodayDateString();

          if (item.completed) {
            item.lastCompletedDate = today;
            if (item.isRecurring) {
              item.streak = (item.streak || 0) + 1;
            }
            showToast("Goal completed! 🎉");
          } else {
            if (item.isRecurring && item.streak > 0) {
              item.streak -= 1;
            }
          }
          saveGoalsList(list);
        }
      });
    });

    // Delete Listeners
    listContainer.querySelectorAll('.delete-goal-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const list = getAllGoals().filter(g => g.id !== id);
        saveGoalsList(list);
        showToast("Goal removed");
      });
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Filter Tabs Listeners
  [tabAll, tabCouple, tabPersonal].forEach(btn => {
    btn.addEventListener('click', () => {
      tabAll.classList.remove('active');
      tabCouple.classList.remove('active');
      tabPersonal.classList.remove('active');

      btn.classList.add('active');

      if (btn === tabAll) currentTab = 'all';
      if (btn === tabCouple) currentTab = 'couple';
      if (btn === tabPersonal) currentTab = 'personal';

      renderGoals();
    });
  });

  // Add Goal Submit
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = inputTitle.value.trim();
    if (!title) return;

    const user = mf.getCurrentUser() || { uid: 'user_me' };
    const newGoal = {
      id: 'g_' + Date.now(),
      title,
      isShared: isSharedCheck.checked,
      isRecurring: isRecurringCheck.checked,
      completed: false,
      streak: 0,
      lastCompletedDate: null,
      createdBy: user.uid,
      createdAt: Date.now()
    };

    const list = getAllGoals();
    list.unshift(newGoal);
    saveGoalsList(list);

    inputTitle.value = '';
    showToast("New goal added! 🎯");
  });

  renderGoals();
});
