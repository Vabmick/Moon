/**
 * "How Well Do You Know Me?" - Couple's Quiz Game Engine
 * Fully guarded state machine, double-click protection, keyboard navigation,
 * and zero-leak state reset.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. Question Data Array (Easy to edit or extend)
  // ==========================================================================
  const GAME_QUESTIONS = [
    {
      id: 1,
      question: "What is Darshana's ideal weekend getaway?",
      optionA: { icon: "🎬", text: "Cozy Movie Night" },
      optionB: { icon: "🏖️", text: "Sunny Beach Day" }
    },
    {
      id: 2,
      question: "How does she like to start her morning?",
      optionA: { icon: "☕", text: "Quiet Coffee Date" },
      optionB: { icon: "🏃‍♀️", text: "Fresh Morning Walk" }
    },
    {
      id: 3,
      question: "What is her dream vacation style?",
      optionA: { icon: "🏔️", text: "Peaceful Mountain Cabin" },
      optionB: { icon: "🏙️", text: "Vibrant City Exploring" }
    },
    {
      id: 4,
      question: "What is her favorite dinner date vibe?",
      optionA: { icon: "🕯️", text: "Fancy Candlelight Dinner" },
      optionB: { icon: "🍕", text: "Cooking Pizza at Home" }
    },
    {
      id: 5,
      question: "Which superpower would she pick?",
      optionA: { icon: "✈️", text: "Instant Teleportation" },
      optionB: { icon: "🔮", text: "Reading Minds" }
    },
    {
      id: 6,
      question: "What is her late-night guilty pleasure?",
      optionA: { icon: "🚗", text: "Late Night Drive & Music" },
      optionB: { icon: "🍰", text: "Dessert & Deep Conversations" }
    },
    {
      id: 7,
      question: "How does she prefer to relax after a long day?",
      optionA: { icon: "🛁", text: "Warm Bubble Bath & Book" },
      optionB: { icon: "🎧", text: "Favorite Playlist & Chill" }
    }
  ];

  // ==========================================================================
  // 2. Guarded State Management
  // ==========================================================================
  const urlParams = new URLSearchParams(window.location.search);
  const recipientName = (urlParams.get('name') || 'Darshana').trim();
  const formattedName = recipientName.charAt(0).toUpperCase() + recipientName.slice(1);

  let currentIndex = 0;
  let userAnswers = []; // Stores selected option 'A' or 'B' for each question index
  let isTransitioning = false; // Double-click guard flag
  let audioEnabled = true;
  let audioCtx = null;

  // DOM Elements
  const recipientBadge = document.getElementById('recipient-badge');
  const questionScreen = document.getElementById('game-question-screen');
  const resultsScreen = document.getElementById('game-results-screen');
  const progressText = document.getElementById('game-progress-text');
  const progressBar = document.getElementById('game-progress-bar');
  const questionTitle = document.getElementById('game-question-title');
  const optionABtn = document.getElementById('game-option-a');
  const optionAIcon = document.getElementById('game-option-a-icon');
  const optionAText = document.getElementById('game-option-a-text');
  const optionBBtn = document.getElementById('game-option-b');
  const optionBIcon = document.getElementById('game-option-b-icon');
  const optionBText = document.getElementById('game-option-b-text');
  const backBtn = document.getElementById('game-back-btn');
  const resultsTitle = document.getElementById('game-results-title');
  const resultsSummary = document.getElementById('game-results-summary');
  const answersSummaryList = document.getElementById('game-answers-summary');
  const playAgainBtn = document.getElementById('game-play-again-btn');
  const soundBtn = document.getElementById('sound-btn');
  const soundOnIcon = document.getElementById('sound-on-icon');
  const soundOffIcon = document.getElementById('sound-off-icon');
  const themeBtn = document.getElementById('theme-btn');
  const sunIcon = document.getElementById('sun-icon');
  const moonIcon = document.getElementById('moon-icon');
  const trailContainer = document.getElementById('trail-container');
  const glassCard = document.getElementById('main-glass-card');

  // Update badge & document title
  recipientBadge.textContent = `For ${formattedName}`;
  document.title = `How Well Do You Know Me? — For ${formattedName} ❤️`;

  // ==========================================================================
  // 3. Audio & Trail Effects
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

  function playClickSound() {
    if (!audioEnabled) return;
    initAudio();

    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {}
  }

  function playResultsSound() {
    if (!audioEnabled) return;
    initAudio();

    try {
      const notes = [523.25, 659.25, 783.99, 1046.50];
      const now = audioCtx.currentTime;

      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0, now + i * 0.09);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.09 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.2);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 1.25);
      });
    } catch (e) {}
  }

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

  // 3D Glass card tilt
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
  // 4. Game Render & State Transitions
  // ==========================================================================
  function renderQuestion(direction = 'next') {
    // Guard index bounds
    if (currentIndex < 0 || currentIndex >= GAME_QUESTIONS.length) return;

    const q = GAME_QUESTIONS[currentIndex];

    // Update Progress
    const progressPercent = Math.round(((currentIndex + 1) / GAME_QUESTIONS.length) * 100);
    progressText.textContent = `Question ${currentIndex + 1} of ${GAME_QUESTIONS.length}`;
    progressBar.style.width = `${progressPercent}%`;

    // Update Question text
    questionTitle.textContent = q.question.replace('Darshana', formattedName);

    // Update Options
    optionAIcon.textContent = q.optionA.icon;
    optionAText.textContent = q.optionA.text;
    optionBIcon.textContent = q.optionB.icon;
    optionBText.textContent = q.optionB.text;

    // Highlight previous selection if returning via Back
    const previousChoice = userAnswers[currentIndex];
    optionABtn.classList.toggle('selected', previousChoice === 'A');
    optionBBtn.classList.toggle('selected', previousChoice === 'B');

    // Update Back button state
    backBtn.disabled = currentIndex === 0;

    // Animate question transition
    const animClass = direction === 'next' ? 'game-slide-in-right' : 'game-slide-in-left';
    questionScreen.classList.remove('game-slide-out-left', 'game-slide-out-right', 'game-slide-in-right', 'game-slide-in-left');
    questionScreen.classList.add(animClass);

    setTimeout(() => {
      questionScreen.classList.remove(animClass);
      isTransitioning = false; // Release click guard
    }, 230);
  }

  function handleOptionSelect(choice) {
    if (isTransitioning) return; // Ignore rapid double-clicks
    isTransitioning = true;

    playClickSound();

    // Store user choice for current index
    userAnswers[currentIndex] = choice;

    // Highlight selected card briefly
    optionABtn.classList.toggle('selected', choice === 'A');
    optionBBtn.classList.toggle('selected', choice === 'B');

    // Slide out current question
    questionScreen.classList.add('game-slide-out-left');

    setTimeout(() => {
      if (currentIndex < GAME_QUESTIONS.length - 1) {
        currentIndex++;
        renderQuestion('next');
      } else {
        renderResults();
      }
    }, 220);
  }

  function handleBack() {
    if (isTransitioning || currentIndex <= 0) return;
    isTransitioning = true;

    playClickSound();

    questionScreen.classList.add('game-slide-out-right');

    setTimeout(() => {
      currentIndex--;
      renderQuestion('prev');
    }, 220);
  }

  function renderResults() {
    playResultsSound();

    questionScreen.classList.remove('active');
    questionScreen.classList.add('hidden');

    resultsScreen.classList.remove('hidden');
    resultsScreen.classList.add('active');

    // Count choices
    const countA = userAnswers.filter((a) => a === 'A').length;
    const countB = userAnswers.filter((a) => a === 'B').length;

    // Lighthearted romantic summary logic
    let personalitySummary = '';
    if (countA > countB) {
      personalitySummary = `You picked cozy relaxation & thoughtful moments ${countA}/7 times! ${formattedName} is going to adore your peaceful plans together. ❤️`;
    } else {
      personalitySummary = `You picked fun adventure & lively moments ${countB}/7 times! ${formattedName} is going to love your exciting date ideas. ✨`;
    }

    resultsTitle.textContent = `Quiz Completed for ${formattedName}! ✨`;
    resultsSummary.textContent = personalitySummary;

    // Render list of chosen answers
    answersSummaryList.innerHTML = '';
    GAME_QUESTIONS.forEach((q, idx) => {
      const choice = userAnswers[idx];
      const selectedOption = choice === 'A' ? q.optionA : q.optionB;

      const item = document.createElement('div');
      item.className = 'game-answer-item';
      item.innerHTML = `
        <span class="game-answer-q">${idx + 1}. ${q.question.replace('Darshana', formattedName)}</span>
        <span class="game-answer-choice">${selectedOption.icon} ${selectedOption.text}</span>
      `;
      answersSummaryList.appendChild(item);
    });

    isTransitioning = false;
  }

  function resetGame() {
    if (isTransitioning) return;
    isTransitioning = true;

    playClickSound();

    // Reset all state to clean initial values
    currentIndex = 0;
    userAnswers = [];

    resultsScreen.classList.remove('active');
    resultsScreen.classList.add('hidden');

    questionScreen.classList.remove('hidden');
    questionScreen.classList.add('active');

    renderQuestion('next');
  }

  // ==========================================================================
  // 5. Event Listeners & Keyboard Accessibility
  // ==========================================================================
  optionABtn.addEventListener('click', () => handleOptionSelect('A'));
  optionBBtn.addEventListener('click', () => handleOptionSelect('B'));
  backBtn.addEventListener('click', handleBack);
  playAgainBtn.addEventListener('click', resetGame);

  // Keyboard Navigation: Arrow Left = Option A, Arrow Right = Option B
  window.addEventListener('keydown', (e) => {
    if (resultsScreen.classList.contains('active')) return;

    if (e.key === 'ArrowLeft') {
      handleOptionSelect('A');
    } else if (e.key === 'ArrowRight') {
      handleOptionSelect('B');
    }
  });

  // Sound toggle
  soundBtn.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    soundOnIcon.classList.toggle('hidden', !audioEnabled);
    soundOffIcon.classList.toggle('hidden', audioEnabled);
  });

  // Theme toggle
  themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const isDark = currentTheme === 'dark' || (!currentTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const nextTheme = isDark ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', nextTheme);
    moonIcon.classList.toggle('hidden', nextTheme === 'dark');
    sunIcon.classList.toggle('hidden', nextTheme === 'light');
  });

  // Ambient Canvas Animation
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

  // Initial Question Render
  renderQuestion('next');
});
