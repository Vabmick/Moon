/**
 * Realtime 2-Player Ludo Game Engine (js/ludo.js)
 */

document.addEventListener('DOMContentLoaded', () => {
  const mf = window.MoonFirebase;

  // DOM Elements
  const boardElem = document.getElementById('ludo-board');
  const pillRed = document.getElementById('pill-red');
  const pillBlue = document.getElementById('pill-blue');
  const turnIndicator = document.getElementById('ludo-turn-indicator');
  const diceDisplay = document.getElementById('ludo-dice-display');
  const diceStatus = document.getElementById('ludo-dice-status');
  const helperMsg = document.getElementById('ludo-helper-msg');
  const rollBtn = document.getElementById('ludo-roll-btn');
  const resetBtn = document.getElementById('ludo-reset-btn');
  const waitingOverlay = document.getElementById('ludo-waiting-overlay');
  const waitingTitle = document.getElementById('waiting-title');
  const waitingMsg = document.getElementById('waiting-msg');
  const toast = document.getElementById('toast');

  // Player role detection
  const pairing = mf.getPairingData();
  const user = mf.getCurrentUser();

  // If user is partner2 in pairing, assign Blue; otherwise Red
  let myColor = 'red';
  if (pairing && pairing.partner2 && pairing.partner2.uid === (user ? user.uid : null)) {
    myColor = 'blue';
  }

  // Common Ludo 52-cell track path coordinates (row 1-15, col 1-15)
  // Index 0 = Red Start (row 7, col 2)
  const MAIN_PATH = [
    {r: 7, c: 2}, {r: 7, c: 3}, {r: 7, c: 4}, {r: 7, c: 5}, {r: 7, c: 6}, // Red Start & path
    {r: 6, c: 7}, {r: 5, c: 7}, {r: 4, c: 7}, {r: 3, c: 7}, {r: 2, c: 7}, {r: 1, c: 7}, // Up
    {r: 1, c: 8}, {r: 1, c: 9}, // Top turn
    {r: 2, c: 9}, {r: 3, c: 9}, {r: 4, c: 9}, {r: 5, c: 9}, {r: 6, c: 9}, // Down
    {r: 7, c: 10}, {r: 7, c: 11}, {r: 7, c: 12}, {r: 7, c: 13}, {r: 7, c: 14}, {r: 7, c: 15}, // Right
    {r: 8, c: 15}, {r: 9, c: 15}, // Right turn
    {r: 9, c: 14}, {r: 9, c: 13}, {r: 9, c: 12}, {r: 9, c: 11}, {r: 9, c: 10}, // Left (Blue Start)
    {r: 10, c: 9}, {r: 11, c: 9}, {r: 12, c: 9}, {r: 13, c: 9}, {r: 14, c: 9}, {r: 15, c: 9}, // Down
    {r: 15, c: 8}, {r: 15, c: 7}, // Bottom turn
    {r: 14, c: 7}, {r: 13, c: 7}, {r: 12, c: 7}, {r: 11, c: 7}, {r: 10, c: 7}, // Up
    {r: 9, c: 6}, {r: 9, c: 5}, {r: 9, c: 4}, {r: 9, c: 3}, {r: 9, c: 2}, {r: 9, c: 1}, // Left
    {r: 8, c: 1}, {r: 7, c: 1} // Left turn back to red entrance
  ];

  // Red Home Stretch (enters from MAIN_PATH[50])
  const RED_HOME_STRETCH = [
    {r: 8, c: 2}, {r: 8, c: 3}, {r: 8, c: 4}, {r: 8, c: 5}, {r: 8, c: 6}, {r: 8, c: 7} // Home
  ];

  // Blue Home Stretch (enters from MAIN_PATH[24])
  const BLUE_HOME_STRETCH = [
    {r: 8, c: 14}, {r: 8, c: 13}, {r: 8, c: 12}, {r: 8, c: 11}, {r: 8, c: 10}, {r: 8, c: 9} // Home
  ];

  // Yard Spot Coordinates
  const YARD_SPOTS = {
    red: [{r: 3, c: 3}, {r: 3, c: 4}, {r: 4, c: 3}, {r: 4, c: 4}],
    blue: [{r: 12, c: 12}, {r: 12, c: 13}, {r: 13, c: 12}, {r: 13, c: 13}]
  };

  // Initial Game State
  function getInitialState() {
    return {
      currentTurn: 'red',
      diceValue: null,
      phase: 'ROLL', // ROLL or MOVE
      pieces: {
        red: [-1, -1, -1, -1], // -1 = Yard, 0..50 = Main Path, 51..56 = Home Stretch (56 = Home)
        blue: [-1, -1, -1, -1]
      },
      winner: null,
      lastUpdated: Date.now()
    };
  }

  let gameState = getInitialState();

  // Storage & Broadcast Channel for instant multi-tab sync
  const STORAGE_KEY = `moon_ludo_state_${pairing ? pairing.pairingId : 'default'}`;
  const broadcast = new BroadcastChannel('moon_ludo_channel');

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

  // Build Board DOM Grid
  function buildBoardGrid() {
    boardElem.innerHTML = '';
    // Render 15x15 cells
    for (let r = 1; r <= 15; r++) {
      for (let c = 1; c <= 15; c++) {
        const cell = document.createElement('div');
        cell.className = 'ludo-cell';
        cell.dataset.r = r;
        cell.dataset.c = c;

        // Color coding yards & homes
        if (r <= 6 && c <= 6) {
          if (r === 1 && c === 1) cell.className += ' ludo-yard-red';
        } else if (r <= 6 && c >= 10) {
          if (r === 1 && c === 10) cell.className += ' ludo-yard-green';
        } else if (r >= 10 && c <= 6) {
          if (r === 10 && c === 1) cell.className += ' ludo-yard-yellow';
        } else if (r >= 10 && c >= 10) {
          if (r === 10 && c === 10) cell.className += ' ludo-yard-blue';
        } else if (r >= 7 && r <= 9 && c >= 7 && c <= 9) {
          if (r === 7 && c === 7) {
            cell.className += ' ludo-center-home';
            cell.textContent = '🏆';
          }
        } else if (r === 8 && c >= 2 && c <= 6) {
          cell.className += ' ludo-path-red';
        } else if (r === 8 && c >= 10 && c <= 14) {
          cell.className += ' ludo-path-blue';
        } else if (r === 7 && c === 2) {
          cell.className += ' ludo-path-red';
          cell.innerHTML = '⭐';
        } else if (r === 9 && c === 14) {
          cell.className += ' ludo-path-blue';
          cell.innerHTML = '⭐';
        }

        boardElem.appendChild(cell);
      }
    }
  }

  // Map piece index to cell coordinate
  function getPieceCoordinate(color, posIndex, pieceSubIdx) {
    if (posIndex === -1) {
      return YARD_SPOTS[color][pieceSubIdx];
    }
    if (color === 'red') {
      if (posIndex <= 50) return MAIN_PATH[posIndex];
      const homeIdx = posIndex - 51;
      return RED_HOME_STRETCH[Math.min(homeIdx, 5)];
    } else {
      // Blue starts at MAIN_PATH[26]
      if (posIndex <= 50) {
        const actualIdx = (26 + posIndex) % 52;
        return MAIN_PATH[actualIdx];
      }
      const homeIdx = posIndex - 51;
      return BLUE_HOME_STRETCH[Math.min(homeIdx, 5)];
    }
  }

  // Render Pieces & UI Controls
  function renderGame() {
    // Clear previous tokens
    boardElem.querySelectorAll('.ludo-token').forEach(t => t.remove());

    const isMyTurn = gameState.currentTurn === myColor;
    pillRed.classList.toggle('active-turn', gameState.currentTurn === 'red');
    pillBlue.classList.toggle('active-turn', gameState.currentTurn === 'blue');

    turnIndicator.textContent = gameState.currentTurn === 'red' ? "🔴 Red's Turn" : "🔵 Blue's Turn";

    if (gameState.diceValue) {
      diceDisplay.textContent = gameState.diceValue;
    } else {
      diceDisplay.textContent = '🎲';
    }

    rollBtn.disabled = !isMyTurn || gameState.phase !== 'ROLL' || !!gameState.winner;

    if (gameState.winner) {
      diceStatus.textContent = `🎉 ${gameState.winner.toUpperCase()} WINS!`;
      helperMsg.textContent = "Click Reset to play again!";
    } else if (isMyTurn) {
      diceStatus.textContent = gameState.phase === 'ROLL' ? "Your Turn: Roll Dice!" : "Select a piece to move";
      helperMsg.textContent = gameState.phase === 'ROLL' ? "Roll a 6 to bring piece out of yard" : `Moving ${gameState.diceValue} steps`;
    } else {
      diceStatus.textContent = "Partner's Turn";
      helperMsg.textContent = "Waiting for partner to move...";
    }

    // Render Red Pieces
    gameState.pieces.red.forEach((pos, idx) => {
      renderToken('red', pos, idx, isMyTurn && gameState.currentTurn === 'red');
    });

    // Render Blue Pieces
    gameState.pieces.blue.forEach((pos, idx) => {
      renderToken('blue', pos, idx, isMyTurn && gameState.currentTurn === 'blue');
    });
  }

  function renderToken(color, pos, idx, isTurnOwner) {
    const coord = getPieceCoordinate(color, pos, idx);
    const cell = boardElem.querySelector(`[data-r="${coord.r}"][data-c="${coord.c}"]`);
    if (!cell) return;

    const token = document.createElement('div');
    token.className = `ludo-token ${color}`;
    token.dataset.color = color;
    token.dataset.index = idx;

    // Highlight if piece is selectable
    const canMove = isTurnOwner && gameState.phase === 'MOVE' && isPieceSelectable(color, idx);
    if (canMove) {
      token.classList.add('selectable');
      token.addEventListener('click', () => movePiece(color, idx));
    }

    cell.appendChild(token);
  }

  function isPieceSelectable(color, pieceIdx) {
    const pos = gameState.pieces[color][pieceIdx];
    const dice = gameState.diceValue;

    if (pos === -1) {
      return dice === 6; // Needs 6 to exit yard
    }
    if (pos + dice > 56) {
      return false; // Cannot overshoot Home (pos 56)
    }
    return true;
  }

  // Roll Dice Action
  rollBtn.addEventListener('click', () => {
    if (gameState.phase !== 'ROLL' || gameState.currentTurn !== myColor) return;

    diceDisplay.classList.add('rolling');
    setTimeout(() => {
      diceDisplay.classList.remove('rolling');

      const dice = Math.floor(Math.random() * 6) + 1;
      gameState.diceValue = dice;

      // Check if any piece can move
      const movable = gameState.pieces[myColor].some((_, idx) => isPieceSelectable(myColor, idx));

      if (movable) {
        gameState.phase = 'MOVE';
        saveState(gameState);
      } else {
        showToast(`Rolled ${dice}! No valid moves available.`);
        saveState(gameState);
        setTimeout(() => {
          gameState.currentTurn = gameState.currentTurn === 'red' ? 'blue' : 'red';
          gameState.phase = 'ROLL';
          gameState.diceValue = null;
          saveState(gameState);
        }, 1200);
      }
    }, 450);
  });

  // Move Piece Action
  function movePiece(color, pieceIdx) {
    let pos = gameState.pieces[color][pieceIdx];
    const dice = gameState.diceValue;

    if (pos === -1) {
      pos = 0; // Exit yard onto start cell
    } else {
      pos += dice;
    }

    gameState.pieces[color][pieceIdx] = pos;

    // Check Capture (If landed on opponent piece on main track, send opponent back to yard)
    const opponentColor = color === 'red' ? 'blue' : 'red';
    if (pos >= 0 && pos <= 50) {
      const myCoord = getPieceCoordinate(color, pos, pieceIdx);
      gameState.pieces[opponentColor].forEach((oppPos, oppIdx) => {
        if (oppPos >= 0 && oppPos <= 50) {
          const oppCoord = getPieceCoordinate(opponentColor, oppPos, oppIdx);
          if (oppCoord.r === myCoord.r && oppCoord.c === myCoord.c) {
            // Captured! Send back to yard
            gameState.pieces[opponentColor][oppIdx] = -1;
            showToast(`💥 Captured ${opponentColor.toUpperCase()} piece!`);
          }
        }
      });
    }

    // Check Win (All 4 pieces reach 56)
    if (gameState.pieces[color].every(p => p === 56)) {
      gameState.winner = color;
      showToast(`🏆 ${color.toUpperCase()} wins the game!`);
    } else {
      // Bonus roll on 6 or capture, otherwise pass turn
      if (dice === 6) {
        showToast("Rolled a 6! Roll again 🎉");
        gameState.phase = 'ROLL';
        gameState.diceValue = null;
      } else {
        gameState.currentTurn = color === 'red' ? 'blue' : 'red';
        gameState.phase = 'ROLL';
        gameState.diceValue = null;
      }
    }

    saveState(gameState);
  }

  // Reset Game
  resetBtn.addEventListener('click', () => {
    if (confirm("Reset the Ludo board state for both players?")) {
      saveState(getInitialState());
      showToast("Board reset!");
    }
  });

  buildBoardGrid();
  loadState();
  renderGame();
});
