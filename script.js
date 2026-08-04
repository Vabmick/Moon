/**
 * "A Message for Darshana" - Enhanced Interactive Romantic Reveal Web App
 * Features: Symmetrical Playfair Display Typography, Animated Red Heart after Darshana,
 * Letter-by-Letter Motion Graphics, 3D Glass Card Tilt, Cursor Sparkle Trail, and Web Audio Synth.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. State & URL Parameters
  // ==========================================================================
  const urlParams = new URLSearchParams(window.location.search);
  const recipientName = (urlParams.get('name') || 'Darshana').trim();
  const customMessageText = (urlParams.get('msg') || 'I love you so much').trim();

  let audioEnabled = true;
  let audioCtx = null;
  let typingInProgress = false;
  let typingTimeoutId = null;

  // DOM Elements
  const landingScreen = document.getElementById('landing-screen');
  const revealScreen = document.getElementById('reveal-screen');
  const openBtn = document.getElementById('open-btn');
  const recipientBadge = document.getElementById('recipient-badge');
  const particleContainer = document.getElementById('particle-container');
  const trailContainer = document.getElementById('trail-container');
  const glassCard = document.getElementById('main-glass-card');
  const pulseRing1 = document.querySelector('.ring-1');
  const pulseRing2 = document.querySelector('.ring-2');
  const pulseRing3 = document.querySelector('.ring-3');
  const revealHeart = document.getElementById('reveal-heart');
  const typewriterText = document.getElementById('typewriter-text');
  const typewriterCursor = document.getElementById('typewriter-cursor');
  const actionBar = document.getElementById('action-bar');
  const replayBtn = document.getElementById('replay-btn');
  const shareBtn = document.getElementById('share-btn');
  const customBtn = document.getElementById('custom-btn');
  const soundBtn = document.getElementById('sound-btn');
  const soundOnIcon = document.getElementById('sound-on-icon');
  const soundOffIcon = document.getElementById('sound-off-icon');
  const themeBtn = document.getElementById('theme-btn');
  const sunIcon = document.getElementById('sun-icon');
  const moonIcon = document.getElementById('moon-icon');
  const toast = document.getElementById('toast');

  // Modal elements
  const customModal = document.getElementById('custom-modal');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const customForm = document.getElementById('custom-form');
  const inputName = document.getElementById('input-name');
  const inputMessage = document.getElementById('input-message');

  // Capitalize name properly for perfect title symmetry
  const formattedName = recipientName.charAt(0).toUpperCase() + recipientName.slice(1);

  // Update UI with recipient name
  recipientBadge.textContent = `For ${formattedName}`;
  document.title = `For ${formattedName} ❤️`;

  // ==========================================================================
  // 2. Web Audio API Chime & Typing Tick Synthesizers
  // ==========================================================================
  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playRomanticChime() {
    if (!audioEnabled) return;
    initAudio();

    try {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.50, 1318.51];
      const now = audioCtx.currentTime;

      notes.forEach((freq, index) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + index * 0.07);

        gain.gain.setValueAtTime(0, now + index * 0.07);
        gain.gain.linearRampToValueAtTime(0.1, now + index * 0.07 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.07 + 1.8);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now + index * 0.07);
        osc.stop(now + index * 0.07 + 1.85);
      });
    } catch (e) {
      console.warn('Audio playback error:', e);
    }
  }

  function playTypingTick(char) {
    if (!audioEnabled || char === ' ') return;
    initAudio();

    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      const freq = 1200 + Math.random() * 400;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.055);
    } catch (e) {}
  }

  // ==========================================================================
  // 3. Interactive Cursor Sparkle Motion Graphics
  // ==========================================================================
  let lastTrailTime = 0;
  function handleCursorTrail(e) {
    const now = Date.now();
    if (now - lastTrailTime < 45) return;
    lastTrailTime = now;

    const x = e.clientX || (e.touches && e.touches[0].clientX);
    const y = e.clientY || (e.touches && e.touches[0].clientY);
    if (!x || !y) return;

    const dot = document.createElement('div');
    dot.className = 'sparkle-trail-dot';
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;

    trailContainer.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  }

  window.addEventListener('mousemove', handleCursorTrail);
  window.addEventListener('touchmove', handleCursorTrail, { passive: true });

  // ==========================================================================
  // 4. Interactive 3D Glass Card Tilt Effect
  // ==========================================================================
  window.addEventListener('mousemove', (e) => {
    const rect = glassCard.getBoundingClientRect();
    const cardCenterX = rect.left + rect.width / 2;
    const cardCenterY = rect.top + rect.height / 2;

    const mouseX = e.clientX - cardCenterX;
    const mouseY = e.clientY - cardCenterY;

    const rotateX = (-mouseY / rect.height) * 8;
    const rotateY = (mouseX / rect.width) * 8;

    glassCard.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  });

  window.addEventListener('mouseleave', () => {
    glassCard.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
  });

  // ==========================================================================
  // 5. Dynamic Particle & Star Burst Physics
  // ==========================================================================
  function triggerHeartBurst() {
    particleContainer.innerHTML = '';
    const totalParticles = 16;

    for (let i = 0; i < totalParticles; i++) {
      const isStar = i % 4 === 0;
      const element = document.createElement('div');

      const leftPos = Math.random() * 90 + 5;
      const delay = Math.random() * 0.4;
      const duration = Math.random() * 1.2 + 2.3;

      if (isStar) {
        element.className = 'burst-star';
        element.textContent = Math.random() > 0.5 ? '✨' : '⭐';
        element.style.left = `${leftPos}%`;
        element.style.animationDelay = `${delay}s`;
        element.style.animationDuration = `${duration}s`;
      } else {
        element.className = 'burst-particle';
        const size = Math.floor(Math.random() * 18) + 14;
        const rotation = (Math.random() - 0.5) * 60;

        element.innerHTML = `
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        `;
        element.style.left = `${leftPos}%`;
        element.style.width = `${size}px`;
        element.style.height = `${size}px`;
        element.style.animationDelay = `${delay}s`;
        element.style.animationDuration = `${duration}s`;
        element.style.setProperty('--random-rotation', `${rotation}deg`);
      }

      particleContainer.appendChild(element);
    }

    setTimeout(() => {
      particleContainer.innerHTML = '';
    }, 4500);
  }

  // ==========================================================================
  // 6. Fail-Safe Typewriter Engine
  // ==========================================================================
  function startTypewriter(onComplete) {
    typewriterText.innerHTML = '';
    typewriterCursor.classList.remove('finished');
    typingInProgress = true;

    const line1Str = `${customMessageText},`;
    const line2Str = formattedName;

    // Line 1 container ("I love you so much,")
    const line1Container = document.createElement('span');
    line1Container.className = 'typewriter-line line-1';

    // Line 2 container ("Darshana")
    const line2Container = document.createElement('span');
    line2Container.className = 'typewriter-line line-2 name-symmetrical-line';

    typewriterText.appendChild(line1Container);

    let charIndex = 0;
    const totalChars = line1Str.length + line2Str.length;

    function typeNextChar() {
      if (charIndex < totalChars) {
        let currentChar = '';

        if (charIndex < line1Str.length) {
          // Line 1: "I love you so much,"
          currentChar = line1Str.charAt(charIndex);
          const span = createAnimatedCharSpan(currentChar, false);
          line1Container.appendChild(span);
        } else {
          // Line 2: "Darshana"
          if (charIndex === line1Str.length) {
            typewriterText.appendChild(document.createElement('br'));
            typewriterText.appendChild(line2Container);
          }
          const nameIndex = charIndex - line1Str.length;
          currentChar = line2Str.charAt(nameIndex);

          const span = createAnimatedCharSpan(currentChar, true);
          line2Container.appendChild(span);

          // Append red heart right after the last character of Darshana
          if (nameIndex === line2Str.length - 1) {
            const heartSpan = document.createElement('span');
            heartSpan.className = 'animated-char inline-red-heart';
            heartSpan.textContent = '❤️';
            line2Container.appendChild(heartSpan);
          }
        }

        playTypingTick(currentChar);
        charIndex++;

        const randomVariation = (Math.random() - 0.5) * 14;
        const delay = Math.max(20, 35 + randomVariation);

        typingTimeoutId = setTimeout(typeNextChar, delay);
      } else {
        // Typing finished
        typingInProgress = false;
        typewriterCursor.classList.add('finished');
        if (onComplete) onComplete();
      }
    }

    typingTimeoutId = setTimeout(typeNextChar, 450);
  }

  function createAnimatedCharSpan(char, isName = false) {
    const span = document.createElement('span');
    span.className = 'animated-char';
    if (isName) span.classList.add('name-char');

    if (char === ' ') {
      span.innerHTML = '&nbsp;';
    } else {
      span.textContent = char;
    }
    return span;
  }

  // ==========================================================================
  // 7. Reveal Interaction Flow
  // ==========================================================================
  function revealMessage() {
    playRomanticChime();

    landingScreen.classList.add('fading-out');

    setTimeout(() => {
      landingScreen.classList.remove('active', 'fading-out');
      landingScreen.classList.add('hidden');

      revealScreen.classList.remove('hidden');
      revealScreen.classList.add('active');

      triggerHeartBurst();

      pulseRing1.classList.add('animate-ring-1');
      pulseRing2.classList.add('animate-ring-2');
      pulseRing3.classList.add('animate-ring-3');

      revealHeart.classList.add('animate-pop-in');

      startTypewriter(() => {
        actionBar.classList.remove('hidden');
        setTimeout(() => actionBar.classList.add('visible'), 60);
      });
    }, 250);
  }

  function resetRevealScreen() {
    if (typingTimeoutId) clearTimeout(typingTimeoutId);
    typingInProgress = false;

    revealScreen.classList.remove('active');
    revealScreen.classList.add('hidden');
    actionBar.classList.remove('visible');
    actionBar.classList.add('hidden');

    pulseRing1.classList.remove('animate-ring-1');
    pulseRing2.classList.remove('animate-ring-2');
    pulseRing3.classList.remove('animate-ring-3');
    revealHeart.classList.remove('animate-pop-in');
    typewriterText.innerHTML = '';

    landingScreen.classList.remove('hidden', 'fading-out');
    landingScreen.classList.add('active');
  }

  // ==========================================================================
  // 8. Ambient Background Canvas
  // ==========================================================================
  const canvas = document.getElementById('ambient-canvas');
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  class AmbientItem {
    constructor() {
      this.reset(true);
    }

    reset(initial = false) {
      this.isStar = Math.random() < 0.3;
      this.x = Math.random() * width;
      this.y = initial ? Math.random() * height : height + 20;
      this.size = this.isStar ? Math.random() * 3 + 1.5 : Math.random() * 8 + 4;
      this.speed = Math.random() * 0.45 + 0.15;
      this.opacity = Math.random() * 0.25 + 0.05;
      this.sway = Math.random() * 0.02 - 0.01;
      this.angle = Math.random() * Math.PI * 2;
    }

    update() {
      this.y -= this.speed;
      this.angle += this.sway;
      this.x += Math.sin(this.angle) * 0.35;

      if (this.y < -30) {
        this.reset(false);
      }
    }

    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim() || '#E63956';
      const goldColor = getComputedStyle(document.documentElement).getPropertyValue('--accent-gold').trim() || '#D4AF37';

      ctx.globalAlpha = this.opacity;

      if (this.isStar) {
        ctx.fillStyle = goldColor;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        const topCurveHeight = this.size * 0.3;
        ctx.moveTo(0, topCurveHeight);
        ctx.bezierCurveTo(0, 0, -this.size / 2, 0, -this.size / 2, topCurveHeight);
        ctx.bezierCurveTo(-this.size / 2, (this.size + topCurveHeight) / 2, 0, this.size, 0, this.size);
        ctx.bezierCurveTo(0, this.size, this.size / 2, (this.size + topCurveHeight) / 2, this.size / 2, topCurveHeight);
        ctx.bezierCurveTo(this.size / 2, 0, 0, 0, 0, topCurveHeight);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  const ambientItems = Array.from({ length: 24 }, () => new AmbientItem());

  function renderAmbient() {
    ctx.clearRect(0, 0, width, height);
    ambientItems.forEach((item) => {
      item.update();
      item.draw();
    });
    requestAnimationFrame(renderAmbient);
  }

  renderAmbient();

  // ==========================================================================
  // 9. Controls & Event Handlers
  // ==========================================================================
  openBtn.addEventListener('click', revealMessage);

  replayBtn.addEventListener('click', () => {
    resetRevealScreen();
    setTimeout(revealMessage, 150);
  });

  soundBtn.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    soundOnIcon.classList.toggle('hidden', !audioEnabled);
    soundOffIcon.classList.toggle('hidden', audioEnabled);
    showToast(audioEnabled ? 'Sound Enabled 🔔' : 'Sound Muted 🔇');
  });

  themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const isDark = currentTheme === 'dark' || (!currentTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const nextTheme = isDark ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', nextTheme);
    moonIcon.classList.toggle('hidden', nextTheme === 'dark');
    sunIcon.classList.toggle('hidden', nextTheme === 'light');
  });

  shareBtn.addEventListener('click', () => {
    const currentUrl = window.location.href;
    navigator.clipboard.writeText(currentUrl).then(() => {
      showToast('Link copied to clipboard! 💌');
    }).catch(() => {
      showToast('Failed to copy link');
    });
  });

  customBtn.addEventListener('click', () => {
    inputName.value = formattedName;
    inputMessage.value = customMessageText;
    customModal.classList.remove('hidden');
  });

  closeModalBtn.addEventListener('click', () => {
    customModal.classList.add('hidden');
  });

  customModal.addEventListener('click', (e) => {
    if (e.target === customModal) {
      customModal.classList.add('hidden');
    }
  });

  customForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newName = inputName.value.trim() || 'Darshana';
    const newMsg = inputMessage.value.trim() || 'I love you so much';

    const baseUrl = window.location.origin + window.location.pathname;
    const newUrl = `${baseUrl}?name=${encodeURIComponent(newName)}&msg=${encodeURIComponent(newMsg)}`;

    navigator.clipboard.writeText(newUrl).then(() => {
      showToast('Custom secret link copied! 💌');
      customModal.classList.add('hidden');
    });
  });

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 2800);
  }
});
