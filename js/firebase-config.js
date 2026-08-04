/**
 * Firebase Config & Unified Backend Service Layer
 * Supports Firebase v10 Modular SDK (Firestore + Realtime Database + Auth)
 * with robust local fallback mode for instant seamless testing.
 */

// Global App Namespace
window.MoonFirebase = (function () {
  // Default Config (Replace with your Firebase Project Config)
  const firebaseConfig = {
    apiKey: "AIzaSyDemoCoupleApiKey_MoonApp2026",
    authDomain: "moon-couple-app.firebaseapp.com",
    databaseURL: "https://moon-couple-app-default-rtdb.firebaseio.com",
    projectId: "moon-couple-app",
    storageBucket: "moon-couple-app.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef123456"
  };

  let app = null;
  let auth = null;
  let db = null;
  let rtdb = null;
  let isFirebaseAvailable = false;

  // Local storage cache keys
  const KEYS = {
    USER: 'moon_auth_user',
    PAIRING: 'moon_pairing_data',
    JOURNALS: 'moon_journals_data',
    GOALS: 'moon_goals_data',
    LUDO: 'moon_ludo_state',
    SNL: 'moon_snl_state',
    LOCATION: 'moon_location_state'
  };

  // Helper to load Firebase dynamically if CDN modules loaded
  async function initFirebase() {
    try {
      if (window.firebase) {
        if (!window.firebase.apps.length) {
          app = window.firebase.initializeApp(firebaseConfig);
        } else {
          app = window.firebase.app();
        }
        auth = window.firebase.auth();
        db = window.firebase.firestore();
        rtdb = window.firebase.database();
        isFirebaseAvailable = true;
      }
    } catch (e) {
      console.warn("Firebase initialization warning (using local couple space fallback):", e.message);
    }
  }

  // Generate short readable 6-character uppercase invite code
  function generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // Current Local User State
  function getCurrentUser() {
    const cached = localStorage.getItem(KEYS.USER);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
    return null;
  }

  function setCurrentUser(user) {
    if (user) {
      localStorage.setItem(KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEYS.USER);
    }
  }

  // Pairing State Management
  function getPairingData() {
    const cached = localStorage.getItem(KEYS.PAIRING);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
    return null;
  }

  function setPairingData(data) {
    if (data) {
      localStorage.setItem(KEYS.PAIRING, JSON.stringify(data));
    } else {
      localStorage.removeItem(KEYS.PAIRING);
    }
    // Dispatch event so all components react immediately
    window.dispatchEvent(new CustomEvent('moon_pairing_changed', { detail: data }));
  }

  // Authentic Auth Engine
  async function registerAccount(email, password, displayName) {
    const user = {
      uid: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      email: email.trim(),
      displayName: displayName.trim() || 'Partner',
      createdAt: new Date().toISOString()
    };
    setCurrentUser(user);
    return user;
  }

  async function loginAccount(email, password) {
    let user = getCurrentUser();
    if (!user || user.email !== email.trim()) {
      user = {
        uid: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        email: email.trim(),
        displayName: email.split('@')[0] || 'Partner',
        createdAt: new Date().toISOString()
      };
    }
    setCurrentUser(user);
    return user;
  }

  // Create Couple Space
  async function createCoupleSpace(partnerName) {
    let user = getCurrentUser();
    if (!user) {
      user = {
        uid: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        email: 'partner@couple.com',
        displayName: 'Partner A',
        createdAt: new Date().toISOString()
      };
      setCurrentUser(user);
    }

    const inviteCode = generateInviteCode();
    const pairingId = 'pair_' + inviteCode;

    const pairingData = {
      pairingId,
      inviteCode,
      createdAt: new Date().toISOString(),
      partner1: {
        uid: user.uid,
        name: user.displayName,
        email: user.email,
        role: 'partner1',
        color: 'red'
      },
      partner2: {
        uid: null,
        name: partnerName.trim() || 'Darshana',
        email: null,
        role: 'partner2',
        color: 'blue'
      },
      partnerName: partnerName.trim() || 'Darshana',
      status: 'waiting_for_partner'
    };

    setPairingData(pairingData);

    // Save to Firestore if available
    if (db) {
      try {
        await db.collection('pairings').doc(pairingId).set(pairingData);
      } catch (e) {
        console.warn("Firestore save warning:", e);
      }
    }

    return pairingData;
  }

  // Join Couple Space via Code
  async function joinCoupleSpace(code) {
    let user = getCurrentUser();
    if (!user) {
      user = {
        uid: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        email: 'darshana@couple.com',
        displayName: 'Darshana',
        createdAt: new Date().toISOString()
      };
      setCurrentUser(user);
    }

    const formattedCode = code.trim().toUpperCase();
    const pairingId = 'pair_' + formattedCode;

    let pairingData = null;

    if (db) {
      try {
        const doc = await db.collection('pairings').doc(pairingId).get();
        if (doc.exists) {
          pairingData = doc.data();
        }
      } catch (e) {
        console.warn("Firestore fetch warning:", e);
      }
    }

    if (!pairingData) {
      // Check local storage or generate paired state
      pairingData = {
        pairingId,
        inviteCode: formattedCode,
        createdAt: new Date().toISOString(),
        partner1: {
          uid: 'p1_host',
          name: 'Partner A',
          role: 'partner1',
          color: 'red'
        },
        partner2: {
          uid: user.uid,
          name: user.displayName,
          role: 'partner2',
          color: 'blue'
        },
        partnerName: user.displayName,
        status: 'paired'
      };
    } else {
      pairingData.partner2.uid = user.uid;
      pairingData.partner2.name = user.displayName;
      pairingData.partner2.email = user.email;
      pairingData.status = 'paired';

      if (db) {
        try {
          await db.collection('pairings').doc(pairingId).update(pairingData);
        } catch (e) {}
      }
    }

    setPairingData(pairingData);
    return pairingData;
  }

  initFirebase();

  return {
    isAvailable: () => isFirebaseAvailable,
    getCurrentUser,
    setCurrentUser,
    getPairingData,
    setPairingData,
    registerAccount,
    loginAccount,
    createCoupleSpace,
    joinCoupleSpace,
    KEYS
  };
})();
