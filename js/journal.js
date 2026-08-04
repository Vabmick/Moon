/**
 * Journal Feature Logic (js/journal.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const filterAll = document.getElementById('filter-all');
  const filterShared = document.getElementById('filter-shared');
  const filterPrivate = document.getElementById('filter-private');

  const visibilityCheckbox = document.getElementById('visibility-checkbox');
  const visibilityToggleBtn = document.getElementById('visibility-toggle-btn');
  const visibilityIcon = document.getElementById('visibility-icon');
  const visibilityLabel = document.getElementById('visibility-label');
  const draftStatusText = document.getElementById('draft-status-text');

  const titleInput = document.getElementById('journal-title-input');
  const bodyInput = document.getElementById('journal-body-input');
  const saveBtn = document.getElementById('journal-save-btn');
  const cancelEditBtn = document.getElementById('journal-cancel-edit-btn');
  const feedContainer = document.getElementById('journal-feed');
  const toast = document.getElementById('toast');

  let currentFilter = 'all'; // all, shared, private
  let editingId = null;

  const DRAFT_KEY = 'moon_journal_draft';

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

  // Load Draft
  function loadDraft() {
    const draft = localStorage.getItem(DRAFT_KEY);
    if (draft) {
      try {
        const data = JSON.parse(draft);
        titleInput.value = data.title || '';
        bodyInput.value = data.body || '';
        visibilityCheckbox.checked = !!data.isShared;
        updateVisibilityUI();
        draftStatusText.textContent = "Restored draft";
      } catch (e) {}
    }
  }

  // Save Draft
  function saveDraft() {
    const draft = {
      title: titleInput.value,
      body: bodyInput.value,
      isShared: visibilityCheckbox.checked,
      updatedAt: Date.now()
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    draftStatusText.textContent = "Draft autosaved";
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
    titleInput.value = '';
    bodyInput.value = '';
    editingId = null;
    saveBtn.querySelector('span').textContent = 'Publish Entry';
    if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
    draftStatusText.textContent = "Draft cleared";
  }

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      clearDraft();
      showToast("Editing cancelled");
    });
  }

  // Event Listeners for Draft Autosave
  titleInput.addEventListener('input', saveDraft);
  bodyInput.addEventListener('input', saveDraft);

  // Toggle Visibility State
  function updateVisibilityUI() {
    if (visibilityCheckbox.checked) {
      visibilityIcon.textContent = '💕';
      visibilityLabel.textContent = 'Shared with Partner';
      visibilityToggleBtn.style.background = 'var(--accent-soft)';
    } else {
      visibilityIcon.textContent = '🔒';
      visibilityLabel.textContent = 'Just Me (Private)';
      visibilityToggleBtn.style.background = 'rgba(0, 0, 0, 0.06)';
    }
  }

  visibilityToggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    visibilityCheckbox.checked = !visibilityCheckbox.checked;
    updateVisibilityUI();
    saveDraft();
  });

  // Storage Key for Entries
  function getEntriesStorageKey() {
    const pairing = mf.getPairingData();
    const pid = pairing ? pairing.pairingId : 'default_couple';
    return `moon_journals_${pid}`;
  }

  function getAllEntries() {
    const raw = localStorage.getItem(getEntriesStorageKey());
    if (raw) {
      try { return JSON.parse(raw); } catch (e) {}
    }
    // Pre-populate sample entries if empty
    const user = mf.getCurrentUser() || { displayName: 'You', uid: 'user_me' };
    const initial = [
      {
        id: 'j_sample_1',
        title: 'Our First Evening Under the Stars ✨',
        body: 'Looking back at our photos together makes me smile so hard. Excited for all our future adventures!',
        isShared: true,
        authorName: 'Darshana',
        authorUid: 'partner_darshana',
        createdAt: Date.now() - 3600000 * 24
      },
      {
        id: 'j_sample_2',
        title: 'Secret surprise idea for us 🎁',
        body: 'Planning a cozy weekend trip next month. Need to check dates soon!',
        isShared: false,
        authorName: user.displayName,
        authorUid: user.uid,
        createdAt: Date.now() - 3600000 * 5
      }
    ];
    localStorage.setItem(getEntriesStorageKey(), JSON.stringify(initial));
    return initial;
  }

  function saveEntriesList(list) {
    localStorage.setItem(getEntriesStorageKey(), JSON.stringify(list));
    renderFeed();
  }

  // Render Feed
  function renderFeed() {
    const user = mf.getCurrentUser() || { uid: 'user_me', displayName: 'You' };
    let entries = getAllEntries();

    // Sort newest first
    entries.sort((a, b) => b.createdAt - a.createdAt);

    // Apply Filter
    if (currentFilter === 'shared') {
      entries = entries.filter(e => e.isShared);
    } else if (currentFilter === 'private') {
      entries = entries.filter(e => !e.isShared && e.authorUid === user.uid);
    } else {
      // All: include all shared entries + own private entries
      entries = entries.filter(e => e.isShared || e.authorUid === user.uid);
    }

    if (entries.length === 0) {
      feedContainer.innerHTML = `
        <div class="journal-empty-state">
          No entries found in this view. Write a new note above! ✍️
        </div>
      `;
      return;
    }

    feedContainer.innerHTML = entries.map(entry => {
      const isOwner = entry.authorUid === user.uid;
      const dateStr = new Date(entry.createdAt).toLocaleDateString(undefined, {
        weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
      const badge = entry.isShared ? '💕 Shared' : '🔒 Private';

      return `
        <div class="journal-entry-card" id="entry-${entry.id}">
          <div class="journal-entry-meta">
            <span class="journal-entry-author">
              <span>${entry.authorName || 'Partner'}</span>
              <span style="opacity: 0.6; font-size: 0.75rem;">(${badge})</span>
            </span>
            <span class="journal-entry-date">${dateStr}</span>
          </div>

          <h3 class="journal-entry-heading">${escapeHtml(entry.title)}</h3>
          <p class="journal-entry-body">${escapeHtml(entry.body)}</p>

          ${isOwner ? `
            <div class="journal-entry-actions">
              <button class="journal-icon-btn edit-entry-btn" data-id="${entry.id}">✏️ Edit</button>
              <button class="journal-icon-btn delete-entry-btn" data-id="${entry.id}">🗑️ Delete</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    // Attach Event Listeners to Edit / Delete Buttons
    feedContainer.querySelectorAll('.edit-entry-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const entry = getAllEntries().find(e => e.id === id);
        if (entry) {
          titleInput.value = entry.title;
          bodyInput.value = entry.body;
          visibilityCheckbox.checked = !!entry.isShared;
          updateVisibilityUI();
          editingId = id;
          saveBtn.querySelector('span').textContent = 'Update Entry';
          if (cancelEditBtn) cancelEditBtn.classList.remove('hidden');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    feedContainer.querySelectorAll('.delete-entry-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (confirm("Delete this journal entry?")) {
          const list = getAllEntries().filter(e => e.id !== id);
          saveEntriesList(list);
          showToast("Entry deleted");
        }
      });
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Filter Pill Listeners
  [filterAll, filterShared, filterPrivate].forEach(btn => {
    btn.addEventListener('click', () => {
      filterAll.classList.remove('active');
      filterShared.classList.remove('active');
      filterPrivate.classList.remove('active');

      btn.classList.add('active');

      if (btn === filterAll) currentFilter = 'all';
      if (btn === filterShared) currentFilter = 'shared';
      if (btn === filterPrivate) currentFilter = 'private';

      renderFeed();
    });
  });

  // Save / Publish Entry
  saveBtn.addEventListener('click', () => {
    const title = titleInput.value.trim();
    const body = bodyInput.value.trim();

    if (!title && !body) {
      showToast("Please enter a title or message.");
      return;
    }

    const user = mf.getCurrentUser() || { uid: 'user_me', displayName: 'You' };
    const list = getAllEntries();

    if (editingId) {
      const idx = list.findIndex(e => e.id === editingId);
      if (idx !== -1) {
        list[idx].title = title || 'Untitled Entry';
        list[idx].body = body;
        list[idx].isShared = visibilityCheckbox.checked;
        list[idx].updatedAt = Date.now();
      }
      showToast("Entry updated! ✨");
    } else {
      const newEntry = {
        id: 'j_' + Date.now(),
        title: title || 'Untitled Entry',
        body,
        isShared: visibilityCheckbox.checked,
        authorName: user.displayName,
        authorUid: user.uid,
        createdAt: Date.now()
      };
      list.unshift(newEntry);
      showToast("Entry published! 💕");
    }

    saveEntriesList(list);
    clearDraft();
  });

  loadDraft();
  renderFeed();
});
