/**
 * Realtime 2-Player Snake & Ladder Engine (js/snl.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const boardElem = document.getElementById('snl-board');
  const pillRed = document.getElementById('snl-pill-red');
  const pillGold = document.getElementById('snl-pill-gold');
  const posRedText = document.getElementById('snl-pos-red');
  const posGoldText = document.getElementById('snl-pos-gold');
  const turnIndicator = document.getElementById('snl-turn-indicator');
  const diceDisplay = document.getElementById('snl-dice-display');
  const diceStatus = document.getElementById('snl-dice-status');
  const helperMsg = document.getElementById('snl-helper-msg');
  const rollBtn = document.getElementById('snl-roll-btn');
  const resetBtn = document.getElementById('snl-reset-btn');
  const toast = document.getElementById('toast');

  // Player Role Setup
  const pairing = mf.getPairingData();
  const user = mf.getCurrentUser();

  let myColor = 'red';
  if (pairing && pairing.partner2 && pairing.partner2.uid === (user ? user.uid : null)) {
    myColor = 'gold';
  }

  // Snakes Definition (Head -> Tail)
  const SNAKES = {
    99: 54,
    70: 55,
    52: 29,
    38: 6,
    25: 2
  };

  // Ladders Definition (Foot -> Top)
  const LADDERS = {
    6: 27,
    14: 35,
    21: 60,
    36: 54,
    51: 67,
    71: 91
  };

  function getInitialState() {
    return {
      currentTurn: 'red',
      positions: {
        red: 1,
        gold: 1
      },
      diceValue: null,
      winner: null,
      lastUpdated: Date.now()
    };
  }

  let gameState = getInitialState();

  const STORAGE_KEY = `moon_snl_state_${pairing ? pairing.pairingId : 'default'}`;
  const broadcast = new BroadcastChannel('moon_snl_channel');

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

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { gameState = JSON.parse(raw); } catch (e) {}
    } else {
      saveState(gameState);
    }
  }

  function saveState(newState) {
    gameState = newState;
    gameState.lastUpdated = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    broadcast.postMessage(gameState);
    renderGame();
  }

  broadcast.onmessage = (event) => {
    if (event.data) {
      gameState = event.data;
      renderGame();
    }
  };

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        gameState = JSON.parse(e.newValue);
        renderGame();
      } catch (err) {}
    }
  });

  // Convert Cell Number (1-100) to Board Grid Row/Col
  // Bottom-Left is Cell 1 (Row 10, Col 1). Alternating row direction.
  function getCellCoordinates(cellNum) {
    const rowFromBottom = Math.floor((cellNum - 1) / 10); // 0 to 9
    const gridRow = 10 - rowFromBottom; // 10 down to 1

    let gridCol;
    const colIndex = (cellNum - 1) % 10;
    if (rowFromBottom % 2 === 0) {
      // Left to Right
      gridCol = colIndex + 1;
    } else {
      // Right to Left
      gridCol = 10 - colIndex;
    }

    return { r: gridRow, c: gridCol };
  }

  // Build 10x10 Board Grid
  function buildBoardGrid() {
    boardElem.innerHTML = '';
    for (let cellNum = 100; cellNum >= 1; cellNum--) {
      const coord = getCellCoordinates(cellNum);
      const cell = document.createElement('div');
      cell.className = 'snl-cell';
      cell.style.gridRow = coord.r;
      cell.style.gridColumn = coord.c;
      cell.dataset.cell = cellNum;

      cell.innerHTML = `<span>${cellNum}</span>`;

      if (SNAKES[cellNum]) {
        cell.classList.add('snl-snake-head');
        cell.innerHTML += `<span class="snl-cell-badge">🐍 ➔ ${SNAKES[cellNum]}</span>`;
      } else if (LADDERS[cellNum]) {
        cell.classList.add('snl-ladder-foot');
        cell.innerHTML += `<span class="snl-cell-badge">🪜 ➔ ${LADDERS[cellNum]}</span>`;
      }

      boardElem.appendChild(cell);
    }
  }

  // Render Game State
  function renderGame() {
    boardElem.querySelectorAll('.snl-pawn').forEach(p => p.remove());

    const isMyTurn = gameState.currentTurn === myColor;
    pillRed.classList.toggle('active-turn', gameState.currentTurn === 'red');
    pillGold.classList.toggle('active-turn', gameState.currentTurn === 'gold');

    posRedText.textContent = gameState.positions.red;
    posGoldText.textContent = gameState.positions.gold;

    turnIndicator.textContent = gameState.currentTurn === 'red' ? "🔴 Red's Turn" : "🟡 Gold's Turn";

    if (gameState.diceValue) {
      diceDisplay.textContent = gameState.diceValue;
    } else {
      diceDisplay.textContent = '🎲';
    }

    rollBtn.disabled = !isMyTurn || !!gameState.winner;

    if (gameState.winner) {
      diceStatus.textContent = `🎉 ${gameState.winner.toUpperCase()} WINS!`;
      helperMsg.textContent = "Click Play Again to reset!";
    } else if (isMyTurn) {
      diceStatus.textContent = "Your Turn to Roll!";
      helperMsg.textContent = "Roll the dice to move pawn";
    } else {
      diceStatus.textContent = "Partner's Turn";
      helperMsg.textContent = "Waiting for partner to move...";
    }

    // Render Pawns
    renderPawn('red', gameState.positions.red);
    renderPawn('gold', gameState.positions.gold);
  }

  function renderPawn(color, cellNum) {
    const coord = getCellCoordinates(cellNum);
    const cell = boardElem.querySelector(`[data-cell="${cellNum}"]`);
    if (!cell) return;

    const isBothOnSameCell = gameState.positions.red === gameState.positions.gold;

    const pawn = document.createElement('div');
    pawn.className = `snl-pawn ${color}`;
    pawn.textContent = color === 'red' ? '🔴' : '🟡';

    if (isBothOnSameCell) {
      if (color === 'red') {
        pawn.style.transform = 'translate(-75%, -50%)';
      } else {
        pawn.style.transform = 'translate(-25%, -50%)';
      }
    }

    cell.appendChild(pawn);
  }

  // Roll Dice Action
  rollBtn.addEventListener('click', () => {
    if (gameState.currentTurn !== myColor || gameState.winner) return;

    diceDisplay.classList.add('rolling');
    setTimeout(() => {
      diceDisplay.classList.remove('rolling');

      const dice = Math.floor(Math.random() * 6) + 1;
      gameState.diceValue = dice;

      let pos = gameState.positions[myColor] + dice;

      if (pos > 100) {
        showToast(`Rolled ${dice}. Need exact roll to reach 100.`);
        saveState(gameState);
        setTimeout(() => {
          gameState.currentTurn = myColor === 'red' ? 'gold' : 'red';
          saveState(gameState);
        }, 1200);
        return;
      }

      // Check Ladders & Snakes
      if (LADDERS[pos]) {
        showToast(`🪜 Climbed ladder to cell ${LADDERS[pos]}!`);
        pos = LADDERS[pos];
      } else if (SNAKES[pos]) {
        showToast(`🐍 Bitten by snake! Down to cell ${SNAKES[pos]}`);
        pos = SNAKES[pos];
      } else {
        showToast(`Moved to cell ${pos}`);
      }

      gameState.positions[myColor] = pos;

      // Check Win
      if (pos === 100) {
        gameState.winner = myColor;
        showToast(`🏆 ${myColor.toUpperCase()} reached cell 100!`);
      } else {
        gameState.currentTurn = myColor === 'red' ? 'gold' : 'red';
      }

      saveState(gameState);
    }, 450);
  });

  // Play Again Reset
  resetBtn.addEventListener('click', () => {
    if (confirm("Reset Snake & Ladder game state for both players?")) {
      saveState(getInitialState());
      showToast("Game reset!");
    }
  });

  buildBoardGrid();
  loadState();
  renderGame();
});
