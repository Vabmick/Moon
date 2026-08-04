/**
 * Live Location Sharing Controller (js/location.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const statusBadge = document.getElementById('my-sharing-status-badge');
  const statusText = document.getElementById('my-sharing-status-text');
  const toggleBtn = document.getElementById('location-toggle-btn');
  const toggleText = document.getElementById('location-toggle-text');
  const errorBanner = document.getElementById('location-error-banner');
  const errorText = document.getElementById('location-error-text');

  const userNameDisplay = document.getElementById('user-name-display');
  const userTimeDisplay = document.getElementById('user-time-display');
  const partnerNameDisplay = document.getElementById('partner-name-display');
  const partnerTimeDisplay = document.getElementById('partner-time-display');
  const toast = document.getElementById('toast');

  // Partner & User setup
  const pairing = mf.getPairingData();
  const user = mf.getCurrentUser() || { uid: 'user_me', displayName: 'You' };
  const partnerName = pairing ? (pairing.partnerName || 'Darshana') : 'Darshana';

  userNameDisplay.textContent = user.displayName || 'You';
  partnerNameDisplay.textContent = partnerName;

  let isSharing = false;
  let updateIntervalId = null;
  let map = null;
  let userMarker = null;
  let partnerMarker = null;

  const STORAGE_KEY = `moon_location_${pairing ? pairing.pairingId : 'default'}`;
  const broadcast = new BroadcastChannel('moon_location_channel');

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

  function showError(msg) {
    errorText.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  function clearError() {
    errorBanner.classList.add('hidden');
  }

  // Initialize Leaflet Map
  function initMap() {
    if (map || !window.L) return;
    // Default center (San Francisco / London / City center default)
    map = L.map('map-element').setView([20.5937, 78.9629], 5);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19
    }).addTo(map);
  }

  // Timeago helper
  function getTimeAgo(timestamp) {
    if (!timestamp) return 'off';
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 15) return 'just now';
    if (seconds < 60) return `${seconds}s ago`;
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  }

  // Load Location Data from storage
  function getLocationData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch (e) {}
    }
    return {
      user: null,
      partner: {
        isSharing: false,
        lat: null,
        lng: null,
        updatedAt: null
      }
    };
  }

  function saveLocationData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    broadcast.postMessage(data);
    renderMapAndCards(data);
  }

  broadcast.onmessage = (e) => {
    if (e.data) renderMapAndCards(e.data);
  };

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try { renderMapAndCards(JSON.parse(e.newValue)); } catch (err) {}
    }
  });

  // Render Markers & Partner Info Cards
  function renderMapAndCards(data) {
    if (!map) initMap();

    // User Location
    if (data.user && data.user.isSharing && data.user.lat && data.user.lng) {
      const latlng = [data.user.lat, data.user.lng];
      if (!userMarker) {
        userMarker = L.marker(latlng, {
          title: 'You',
          icon: L.divIcon({
            className: 'custom-user-marker',
            html: `<div style="background:#E63956; color:#fff; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; font-size:1rem; border:2px solid #fff; box-shadow:0 4px 10px rgba(0,0,0,0.3);">👤</div>`
          })
        }).addTo(map);
      } else {
        userMarker.setLatLng(latlng);
      }
      userTimeDisplay.textContent = `Updated ${getTimeAgo(data.user.updatedAt)}`;
    } else {
      if (userMarker) {
        map.removeLayer(userMarker);
        userMarker = null;
      }
      userTimeDisplay.textContent = 'Not sharing location right now';
    }

    // Partner Location
    if (data.partner && data.partner.isSharing && data.partner.lat && data.partner.lng) {
      const latlng = [data.partner.lat, data.partner.lng];
      if (!partnerMarker) {
        partnerMarker = L.marker(latlng, {
          title: partnerName,
          icon: L.divIcon({
            className: 'custom-partner-marker',
            html: `<div style="background:#2563EB; color:#fff; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; font-size:1rem; border:2px solid #fff; box-shadow:0 4px 10px rgba(0,0,0,0.3);">👸</div>`
          })
        }).addTo(map);
      } else {
        partnerMarker.setLatLng(latlng);
      }
      partnerTimeDisplay.textContent = `Updated ${getTimeAgo(data.partner.updatedAt)}`;
    } else {
      if (partnerMarker) {
        map.removeLayer(partnerMarker);
        partnerMarker = null;
      }
      partnerTimeDisplay.textContent = `${partnerName} isn't sharing her location right now`;
    }

    // Center map view on active markers
    if (map) map.invalidateSize();

    if (userMarker && partnerMarker) {
      const group = L.featureGroup([userMarker, partnerMarker]);
      map.fitBounds(group.getBounds().pad(0.2));
    } else if (userMarker) {
      map.setView(userMarker.getLatLng(), 14);
    } else if (partnerMarker) {
      map.setView(partnerMarker.getLatLng(), 14);
    }
  }

  // Get Current Geolocation
  function pollLocation() {
    if (!navigator.geolocation) {
      showError("Geolocation is not supported by your browser.");
      stopSharing();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearError();
        const data = getLocationData();
        data.user = {
          isSharing: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          updatedAt: Date.now()
        };
        saveLocationData(data);
        showToast("Location updated");
      },
      (err) => {
        console.warn("Geolocation error:", err);
        showError(`Location access error: ${err.message || 'Permission denied'}`);
        stopSharing();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }

  function startSharing() {
    isSharing = true;
    statusBadge.classList.add('active');
    statusText.textContent = "Sharing Live";
    toggleText.textContent = "Stop Sharing";
    toggleBtn.classList.add('secondary-btn');
    toggleBtn.classList.remove('primary-btn');

    pollLocation();
    // Battery friendly 20 second interval update
    updateIntervalId = setInterval(pollLocation, 20000);
  }

  function stopSharing() {
    isSharing = false;
    if (updateIntervalId) clearInterval(updateIntervalId);
    statusBadge.classList.remove('active');
    statusText.textContent = "Sharing Off";
    toggleText.textContent = "Share My Location";
    toggleBtn.classList.add('primary-btn');
    toggleBtn.classList.remove('secondary-btn');

    const data = getLocationData();
    if (data.user) {
      data.user.isSharing = false;
      saveLocationData(data);
    }
  }

  toggleBtn.addEventListener('click', () => {
    if (isSharing) {
      stopSharing();
      showToast("Stopped sharing location");
    } else {
      startSharing();
    }
  });

  initMap();
  renderMapAndCards(getLocationData());
});
