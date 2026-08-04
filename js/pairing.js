/**
 * Auth & Couple Space Pairing Controller (js/pairing.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const authSection = document.getElementById('auth-section');
  const pairingSection = document.getElementById('pairing-section');
  const authForm = document.getElementById('auth-form');
  const tabLoginBtn = document.getElementById('tab-login-btn');
  const tabRegisterBtn = document.getElementById('tab-register-btn');
  const nameGroup = document.getElementById('name-group');
  const authNameInput = document.getElementById('auth-name');
  const authEmailInput = document.getElementById('auth-email');
  const authPasswordInput = document.getElementById('auth-password');
  const authSubmitBtn = document.getElementById('auth-submit-btn');

  // Pairing Elements
  const tabCreateSpace = document.getElementById('tab-create-space');
  const tabJoinSpace = document.getElementById('tab-join-space');
  const createSpaceForm = document.getElementById('create-space-form');
  const joinSpaceForm = document.getElementById('join-space-form');
  const partnerInputName = document.getElementById('partner-input-name');
  const inviteCodeInput = document.getElementById('invite-code-input');
  
  const unpairedControls = document.getElementById('unpaired-controls');
  const pairedDisplay = document.getElementById('paired-display');
  const userDisplayName = document.getElementById('user-display-name');
  const partnerDisplayName = document.getElementById('partner-display-name');
  const codeText = document.getElementById('code-text');
  const pairingCodeDisplay = document.getElementById('pairing-code-display');
  const logoutBtn = document.getElementById('logout-btn');
  const toast = document.getElementById('toast');

  let isRegisterMode = false;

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

  // Check URL Code
  const urlParams = new URLSearchParams(window.location.search);
  const codeFromUrl = urlParams.get('code');
  if (codeFromUrl) {
    inviteCodeInput.value = codeFromUrl.toUpperCase();
    tabJoinSpace.click();
  }

  // Check Auth & Pairing State
  function renderState() {
    const user = mf.getCurrentUser();
    const pairing = mf.getPairingData();

    if (!user) {
      authSection.classList.remove('hidden');
      authSection.classList.add('active');
      pairingSection.classList.add('hidden');
      pairingSection.classList.remove('active');
      return;
    }

    authSection.classList.add('hidden');
    authSection.classList.remove('active');
    pairingSection.classList.remove('hidden');
    pairingSection.classList.add('active');

    if (pairing && pairing.pairingId) {
      unpairedControls.classList.add('hidden');
      pairedDisplay.classList.remove('hidden');

      userDisplayName.textContent = user.displayName || 'You';
      partnerDisplayName.textContent = pairing.partnerName || 'Darshana';
      codeText.textContent = pairing.inviteCode || 'MOON26';
    } else {
      unpairedControls.classList.remove('hidden');
      pairedDisplay.classList.add('hidden');
    }
  }

  // Auth Tabs
  tabLoginBtn.addEventListener('click', () => {
    isRegisterMode = false;
    tabLoginBtn.classList.add('active');
    tabRegisterBtn.classList.remove('active');
    nameGroup.style.display = 'none';
    authSubmitBtn.querySelector('span').textContent = 'Sign In to Couple Space';
  });

  tabRegisterBtn.addEventListener('click', () => {
    isRegisterMode = true;
    tabRegisterBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    nameGroup.style.display = 'block';
    authSubmitBtn.querySelector('span').textContent = 'Create Account';
  });

  // Auth Form Submit
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = authEmailInput.value;
    const password = authPasswordInput.value;
    const name = authNameInput.value || 'Partner';

    try {
      if (isRegisterMode) {
        await mf.registerAccount(email, password, name);
        showToast("Account created! ✨");
      } else {
        await mf.loginAccount(email, password);
        showToast("Welcome back! ❤️");
      }

      // Auto-create couple space if none exists
      if (!mf.getPairingData()) {
        await mf.createCoupleSpace('Darshana');
      }

      renderState();
    } catch (err) {
      showToast(err.message || "Auth error");
    }
  });

  // Pairing Tabs
  tabCreateSpace.addEventListener('click', () => {
    tabCreateSpace.classList.add('active');
    tabJoinSpace.classList.remove('active');
    createSpaceForm.classList.remove('hidden');
    joinSpaceForm.classList.add('hidden');
  });

  tabJoinSpace.addEventListener('click', () => {
    tabJoinSpace.classList.add('active');
    tabCreateSpace.classList.remove('active');
    joinSpaceForm.classList.remove('hidden');
    createSpaceForm.classList.add('hidden');
  });

  // Create Space Form Submit
  createSpaceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pName = partnerInputName.value || 'Darshana';
    try {
      const pairing = await mf.createCoupleSpace(pName);
      showToast(`Couple space created! Code: ${pairing.inviteCode}`);
      renderState();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Join Space Form Submit
  joinSpaceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = inviteCodeInput.value.trim();
    if (!code) return;
    try {
      const pairing = await mf.joinCoupleSpace(code);
      showToast("Successfully joined couple space! 💕");
      renderState();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Copy Share Link
  pairingCodeDisplay.addEventListener('click', () => {
    const code = codeText.textContent;
    const link = `${window.location.origin}${window.location.pathname}?code=${code}`;
    navigator.clipboard.writeText(link).then(() => {
      showToast("Invite link copied to clipboard! 📋");
    }).catch(() => {
      showToast(`Code: ${code}`);
    });
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    mf.setCurrentUser(null);
    mf.setPairingData(null);
    showToast("Signed out.");
    renderState();
  });

  renderState();
});
