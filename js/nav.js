/**
 * Shared Global Navigation Component
 * Autoloads nav bar into any page and displays current pairing status & theme toggle.
 */

(function () {
  function initNav() {
    // Check if nav already exists
    if (document.getElementById('nav-component')) return;

    // Create nav container
    const navContainer = document.createElement('div');
    navContainer.id = 'nav-component';
    navContainer.className = 'nav-container';

    // Current route detection
    const path = window.location.pathname.split('/').pop() || 'index.html';

    const routes = [
      { id: 'index.html', label: 'Love Note', icon: '❤️' },
      { id: 'game.html', label: 'Quiz', icon: '🎮' },
      { id: 'journal.html', label: 'Journal', icon: '📖' },
      { id: 'goals.html', label: 'Goals', icon: '✅' },
      { id: 'ludo.html', label: 'Ludo', icon: '🎲' },
      { id: 'snl.html', label: 'Snakes', icon: '🐍' },
      { id: 'location.html', label: 'Location', icon: '📍' },
      { id: 'pairing.html', label: 'Space', icon: '👩‍❤️‍👨' }
    ];

    // Check saved pairing in local storage
    const savedPairing = localStorage.getItem('moon_pairing_data');
    let pairingData = null;
    if (savedPairing) {
      try { pairingData = JSON.parse(savedPairing); } catch (e) { }
    }

    const isPaired = pairingData && pairingData.pairingId;
    const partnerName = pairingData ? (pairingData.partnerName || 'Paired') : 'Pairing';

    const linksHtml = routes.map(r => {
      const isActive = path === r.id || (path === '' && r.id === 'index.html');
      return `
        <a href="${r.id}" class="nav-link-item ${isActive ? 'active' : ''}" title="${r.label}">
          <span class="nav-link-icon">${r.icon}</span>
          <span class="nav-link-label">${r.label}</span>
        </a>
      `;
    }).join('');

    navContainer.innerHTML = `
      <nav class="nav-bar">
        <a href="index.html" class="nav-brand">
          <span class="nav-brand-icon">💖</span>
          <span>Darshana & You</span>
        </a>

        <div class="nav-links-wrapper">
          ${linksHtml}
        </div>

        <div class="nav-controls">
          <a href="pairing.html" class="nav-pairing-badge ${isPaired ? '' : 'unpaired'}" id="nav-pairing-status">
            <span class="nav-pairing-dot"></span>
            <span id="nav-pairing-text">${isPaired ? partnerName : 'Setup Pair'}</span>
          </a>
        </div>
      </nav>
    `;

    // Prepend nav container right before main app-stage or body top
    const appHeader = document.querySelector('.app-header');
    if (appHeader) {
      appHeader.parentNode.insertBefore(navContainer, appHeader);
    } else {
      document.body.prepend(navContainer);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
