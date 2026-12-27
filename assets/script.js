/* =========================================================
   Tic-Tac-Toe — Tactical Edition Controller
   Modes: Classic | Vanishing | Ultimate (9x9) | Power
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'tictactoe_tactical_v1';
  const MODE_ORDER = ['classic', 'vanishing', 'ultimate', 'power'];
  const MODE_TAGLINES = {
    classic: 'Three in a row wins. Outsmart the opponent or test yourself against Master AI.',
    vanishing: 'Max 3 marks per player — placing a 4th vanishes your oldest mark. Zero draws.',
    ultimate: 'Your move sends the opponent to that mini-board. Win 3 mini-boards in a row.',
    power: 'Each player gets 1 Blast (erase a rival mark) and 1 Lock (seal a tile for 1 turn).'
  };
  const BLITZ_SECONDS = 5;

  // SVG templates
  const svgX = (instant = false) => `
    <svg class="mark-svg mark-x-svg ${instant ? 'instant' : ''}" viewBox="0 0 100 100" aria-hidden="true">
      <line x1="22" y1="22" x2="78" y2="78" />
      <line x1="78" y1="22" x2="22" y2="78" />
    </svg>`;

  const svgO = (instant = false) => `
    <svg class="mark-svg mark-o-svg ${instant ? 'instant' : ''}" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="29" />
    </svg>`;

  const ghostMarks = () => `
    <svg class="ghost-mark for-x" viewBox="0 0 100 100" aria-hidden="true">
      <line x1="22" y1="22" x2="78" y2="78" stroke="var(--x-color)" stroke-width="11" stroke-linecap="round"/>
      <line x1="78" y1="22" x2="22" y2="78" stroke="var(--x-color)" stroke-width="11" stroke-linecap="round"/>
    </svg>
    <svg class="ghost-mark for-o" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="29" fill="none" stroke="var(--o-color)" stroke-width="11"/>
    </svg>`;

  const lockIconSVG = () => `
    <div class="lock-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
      <span>Sealed</span>
    </div>`;

  // DOM References
  const el = {
    metaTheme: document.getElementById('meta-theme-color'),
    modePill: document.getElementById('mode-pill'),
    modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
    modeTagline: document.getElementById('mode-tagline'),
    oppBtns: Array.from(document.querySelectorAll('#opponent-toggle .seg-btn')),
    diffGroup: document.getElementById('difficulty-toggle'),
    diffBtns: Array.from(document.querySelectorAll('#difficulty-toggle .seg-btn')),
    btnBlitz: document.getElementById('btn-blitz'),
    blitzLabel: document.getElementById('blitz-label'),
    btnHint: document.getElementById('btn-hint'),
    btnStats: document.getElementById('btn-stats'),
    btnRules: document.getElementById('btn-rules'),
    btnSound: document.getElementById('btn-sound'),
    btnTheme: document.getElementById('btn-theme'),
    cardX: document.getElementById('card-x'),
    cardO: document.getElementById('card-o'),
    nameX: document.getElementById('name-x'),
    nameO: document.getElementById('name-o'),
    scoreX: document.getElementById('score-x'),
    scoreO: document.getElementById('score-o'),
    timerX: document.getElementById('timer-x'),
    timerO: document.getElementById('timer-o'),
    status: document.getElementById('status'),
    drawCount: document.getElementById('draw-count'),
    powerDock: document.getElementById('power-dock'),
    btnPowerBlast: document.getElementById('btn-power-blast'),
    btnPowerLock: document.getElementById('btn-power-lock'),
    blastCount: document.getElementById('power-blast-count'),
    lockCount: document.getElementById('power-lock-count'),
    powerPrompt: document.getElementById('power-prompt'),
    boardFrame: document.getElementById('board-frame'),
    board: document.getElementById('board'),
    winLineSvg: document.getElementById('win-line-svg'),
    btnUndo: document.getElementById('btn-undo'),
    btnRestart: document.getElementById('btn-restart'),
    btnReplay: document.getElementById('btn-replay'),
    replayBar: document.getElementById('replay-bar'),
    replayPrev: document.getElementById('replay-prev'),
    replayPlay: document.getElementById('replay-play'),
    replayNext: document.getElementById('replay-next'),
    replayStep: document.getElementById('replay-step'),
    replayExit: document.getElementById('replay-exit'),
    actionBar: document.getElementById('action-bar'),
    modalStats: document.getElementById('modal-stats'),
    modalRules: document.getElementById('modal-rules'),
    statsTabs: Array.from(document.querySelectorAll('#stats-mode-tabs .seg-btn')),
    statWins: document.getElementById('stat-wins'),
    statLosses: document.getElementById('stat-losses'),
    statDraws: document.getElementById('stat-draws'),
    statStreak: document.getElementById('stat-streak'),
    statWinrate: document.getElementById('stat-winrate'),
    barX: document.getElementById('bar-x'),
    barD: document.getElementById('bar-d'),
    barO: document.getElementById('bar-o'),
    historyList: document.getElementById('history-list'),
    btnResetStats: document.getElementById('btn-reset-stats'),
    confettiCanvas: document.getElementById('confetti-canvas')
  };

  // Persistent Data
  function defaultStats() {
    const empty = () => ({ x: 0, o: 0, draws: 0, streak: 0, bestStreak: 0 });
    return {
      classic: empty(),
      vanishing: empty(),
      ultimate: empty(),
      power: empty()
    };
  }

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) throw new Error('empty');
      const data = JSON.parse(raw);
      return {
        theme: data.theme === 'dark' ? 'dark' : 'light',
        sound: data.sound !== false,
        stats: { ...defaultStats(), ...(data.stats || {}) },
        history: Array.isArray(data.history) ? data.history.slice(0, 20) : []
      };
    } catch {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return {
        theme: prefersDark ? 'dark' : 'light',
        sound: true,
        stats: defaultStats(),
        history: []
      };
    }
  }

  function savePersisted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: settings.theme,
        sound: settings.sound,
        stats: stats,
        history: matchHistory.slice(0, 20)
      }));
    } catch {
      // Storage unavailable (private mode, quota) — ignore gracefully
    }
  }

  const persisted = loadPersisted();
  const settings = {
    mode: 'classic',
    opponent: 'ai',     // 'ai' | 'pvp'
    difficulty: 'hard', // 'easy' | 'medium' | 'hard'
    blitz: false,
    hints: false,
    theme: persisted.theme,
    sound: persisted.sound
  };
  let stats = persisted.stats;
  let matchHistory = persisted.history;
  let statsModalMode = 'classic';

  // Live session score (current run, resets only if desired — we show current mode's total wins/draws/losses from stats!)
  // Actually showing stats[mode] keeps scores meaningful across reloads!

  // Current Match State
  let state = null;
  let aiTimer = null;
  let blitzInterval = null;
  let blitzRemaining = BLITZ_SECONDS;
  let lastTickSecond = BLITZ_SECONDS;

  // Replay State
  let replay = {
    active: false,
    mode: 'classic',
    snapshots: [],
    step: 0,
    playing: false,
    timer: null,
    returnSnapshot: null
  };

  function createInitialState(mode) {
    if (mode === 'ultimate') {
      return {
        mode,
        subBoards: Array.from({ length: 9 }, () => Array(9).fill('')),
        metaBoard: Array(9).fill(''), // '' | 'X' | 'O' | 'D'
        activeSub: null,              // 0..8 or null (free choice)
        currentPlayer: 'X',
        gameActive: true,
        winner: null,
        winLine: null,
        lastMove: null,               // { subIdx, cellIdx }
        history: [],                  // array of snapshots for Undo & Replay
        moveLog: []
      };
    }

    return {
      mode,
      cells: Array(9).fill(''),
      currentPlayer: 'X',
      gameActive: true,
      winner: null,
      winLine: null,
      lastMove: null,                 // index
      queues: { X: [], O: [] },       // used in vanishing mode
      locked: { index: -1, by: null, turnsLeft: 0 }, // used in power mode
      powers: {
        X: { blast: 1, lock: 1 },
        O: { blast: 1, lock: 1 }
      },
      selectedPower: null,            // null | 'blast' | 'lock'
      evictedCell: -1,                // animation hint
      blastedCell: -1,                // animation hint
      history: [],                    // snapshots for Undo & Replay
      moveLog: []
    };
  }

  function cloneSnapshot(s) {
    if (s.mode === 'ultimate') {
      return {
        mode: s.mode,
        subBoards: s.subBoards.map(b => b.slice()),
        metaBoard: s.metaBoard.slice(),
        activeSub: s.activeSub,
        currentPlayer: s.currentPlayer,
        gameActive: s.gameActive,
        winner: s.winner,
        winLine: s.winLine ? s.winLine.slice() : null,
        lastMove: s.lastMove ? { ...s.lastMove } : null
      };
    }
    return {
      mode: s.mode,
      cells: s.cells.slice(),
      currentPlayer: s.currentPlayer,
      gameActive: s.gameActive,
      winner: s.winner,
      winLine: s.winLine ? s.winLine.slice() : null,
      lastMove: s.lastMove,
      queues: { X: s.queues.X.slice(), O: s.queues.O.slice() },
      locked: { ...s.locked },
      powers: {
        X: { ...s.powers.X },
        O: { ...s.powers.O }
      }
    };
  }

  /* ---------- Theme & Audio ---------- */
  function applyTheme(theme) {
    settings.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    el.metaTheme.setAttribute('content', theme === 'dark' ? '#141517' : '#F3EFE7');
    savePersisted();
  }

  function applySound(on) {
    settings.sound = on;
    SoundFX.setEnabled(on);
    el.btnSound.setAttribute('aria-pressed', String(on));
    savePersisted();
  }

  /* ---------- UI Sync Helpers ---------- */
  function updateModeSlider() {
    const idx = MODE_ORDER.indexOf(settings.mode);
    el.modePill.style.transform = `translateX(${idx * 100}%)`;
    el.modeTabs.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === settings.mode));
    el.modeTagline.textContent = MODE_TAGLINES[settings.mode];
  }

  function updatePlayerLabels() {
    if (settings.opponent === 'ai') {
      const diffNames = { easy: 'Easy AI', medium: 'Sharp AI', hard: 'Master AI' };
      el.nameX.textContent = 'You';
      el.nameO.textContent = diffNames[settings.difficulty];
      el.diffGroup.style.display = 'inline-flex';
    } else {
      el.nameX.textContent = 'Player X';
      el.nameO.textContent = 'Player O';
      el.diffGroup.style.display = 'none';
    }
  }

  function updateScoreboard() {
    const s = stats[settings.mode];
    el.scoreX.textContent = s.x;
    el.scoreO.textContent = s.o;
    el.drawCount.textContent = settings.mode === 'vanishing' ? 'No draws mode' : `Draws · ${s.draws}`;

    const active = state.gameActive;
    el.cardX.classList.toggle('active', active && state.currentPlayer === 'X');
    el.cardO.classList.toggle('active', active && state.currentPlayer === 'O');
  }

  function updateStatusText() {
    el.status.className = 'status-text';
    if (replay.active) {
      el.status.textContent = `Replay · ${replay.step}/${replay.snapshots.length - 1}`;
      return;
    }
    if (!state.gameActive) {
      if (state.winner === 'X') {
        el.status.textContent = settings.opponent === 'ai' ? 'You Win' : 'X Wins';
        el.status.classList.add('win-x');
      } else if (state.winner === 'O') {
        el.status.textContent = settings.opponent === 'ai' ? 'AI Wins' : 'O Wins';
        el.status.classList.add('win-o');
      } else {
        el.status.textContent = 'Draw';
        el.status.classList.add('win-draw');
      }
      return;
    }
    if (settings.opponent === 'ai' && state.currentPlayer === 'O') {
      el.status.textContent = 'AI thinking…';
      return;
    }
    if (state.mode === 'ultimate' && state.activeSub === null && state.moveLog.length > 0) {
      el.status.textContent = `${state.currentPlayer} · Free Play`;
      return;
    }
    el.status.textContent = settings.opponent === 'ai' ? 'Your Turn' : `${state.currentPlayer}'s Turn`;
  }

  function updatePowerDock() {
    const show = state.mode === 'power' && !replay.active;
    el.powerDock.hidden = !show;
    if (!show) return;

    const p = state.currentPlayer;
    const isAiTurn = settings.opponent === 'ai' && p === 'O';
    const inv = state.powers[p];
    const hasOppMark = state.cells.some(c => c === (p === 'X' ? 'O' : 'X'));
    const emptyCount = state.cells.filter((c, i) => c === '' && i !== state.locked.index).length;

    el.blastCount.textContent = inv.blast;
    el.lockCount.textContent = inv.lock;

    el.btnPowerBlast.disabled = !state.gameActive || isAiTurn || inv.blast <= 0 || !hasOppMark;
    el.btnPowerLock.disabled = !state.gameActive || isAiTurn || inv.lock <= 0 || emptyCount < 2;

    el.btnPowerBlast.classList.toggle('selected', state.selectedPower === 'blast');
    el.btnPowerLock.classList.toggle('selected', state.selectedPower === 'lock');

    if (state.selectedPower === 'blast') {
      el.powerPrompt.textContent = 'Click a rival mark to blast (or click again to cancel)';
    } else if (state.selectedPower === 'lock') {
      el.powerPrompt.textContent = 'Click an empty tile to seal for 1 turn';
    } else if (!state.gameActive) {
      el.powerPrompt.textContent = 'Round complete';
    } else {
      el.powerPrompt.textContent = 'Use a power or place a mark';
    }
  }

  function updateActionButtons() {
    el.btnUndo.disabled = replay.active || state.history.length <= 1;
    el.btnReplay.disabled = replay.active || state.history.length <= 1;
  }

  /* ---------- Blitz Timer ---------- */
  function stopBlitz() {
    if (blitzInterval) {
      clearInterval(blitzInterval);
      blitzInterval = null;
    }
    el.timerX.style.width = '0%';
    el.timerO.style.width = '0%';
  }

  function startBlitzTurn() {
    stopBlitz();
    if (!settings.blitz || !state.gameActive || replay.active) return;
    if (settings.opponent === 'ai' && state.currentPlayer === 'O') return;

    blitzRemaining = BLITZ_SECONDS;
    lastTickSecond = BLITZ_SECONDS;
    const fill = state.currentPlayer === 'X' ? el.timerX : el.timerO;
    fill.style.width = '100%';

    const startedAt = performance.now();
    blitzInterval = setInterval(() => {
      if (!state.gameActive || replay.active || !settings.blitz) {
        stopBlitz();
        return;
      }
      const elapsed = (performance.now() - startedAt) / 1000;
      blitzRemaining = Math.max(0, BLITZ_SECONDS - elapsed);
      const pct = (blitzRemaining / BLITZ_SECONDS) * 100;
      fill.style.width = `${pct}%`;

      const secLeft = Math.ceil(blitzRemaining);
      if (secLeft < lastTickSecond && secLeft > 0 && secLeft <= 2) {
        SoundFX.tick();
        lastTickSecond = secLeft;
      }

      if (blitzRemaining <= 0) {
        stopBlitz();
        SoundFX.timeout();
        autoMoveOnTimeout();
      }
    }, 60);
  }

  function autoMoveOnTimeout() {
    if (!state.gameActive) return;
    if (state.mode === 'ultimate') {
      const choice = GameAI.chooseUltimateMove(state.subBoards, state.metaBoard, state.activeSub, state.currentPlayer, 'easy');
      if (choice) playUltimateMove(choice.subIdx, choice.cellIdx);
    } else {
      const legal = [];
      for (let i = 0; i < 9; i++) {
        if (state.cells[i] === '' && !(state.mode === 'power' && state.locked.index === i)) {
          legal.push(i);
        }
      }
      if (legal.length) {
        const idx = legal[Math.floor(Math.random() * legal.length)];
        placeStandardMark(idx);
      }
    }
  }

  /* ---------- Rendering ---------- */
  function clearWinLine() {
    el.winLineSvg.innerHTML = '';
  }

  function computeHintMap(viewState) {
    if (!settings.hints || replay.active || !viewState.gameActive) return null;
    if (settings.opponent === 'ai' && viewState.currentPlayer === 'O') return null;

    if (viewState.mode === 'ultimate') {
      const evals = GameAI.evaluateUltimateMoves(
        viewState.subBoards,
        viewState.metaBoard,
        viewState.activeSub,
        viewState.currentPlayer
      );
      if (!evals.length) return null;
      const top = evals[0].score;
      const map = new Map();
      evals.slice(0, 6).forEach(e => {
        map.set(`${e.subIdx}-${e.cellIdx}`, {
          label: e.score >= 5000 ? 'WIN' : e.score >= 60 ? '++' : e.score >= 20 ? '+' : '•',
          isBest: e.score === top,
          isWin: e.score >= 5000
        });
      });
      return map;
    }

    if (viewState.mode === 'classic' || viewState.mode === 'power') {
      const copy = viewState.cells.slice();
      if (viewState.mode === 'power' && viewState.locked.index !== -1) {
        copy[viewState.locked.index] = '#';
      }
      const emptyCount = copy.filter(v => v === '').length;
      if (emptyCount === 0) return null;
      const evals = [];
      const opp = viewState.currentPlayer === 'X' ? 'O' : 'X';
      for (let i = 0; i < 9; i++) {
        if (copy[i] !== '') continue;
        copy[i] = viewState.currentPlayer;
        const winNow = GameAI.findWinningLine(copy);
        if (winNow && winNow.winner === viewState.currentPlayer) {
          evals.push({ index: i, score: 10 });
        } else {
          const clean = copy.map(c => c === '#' ? '' : c);
          const sc = GameAI.evaluateClassicMoves(clean, opp);
          const worstForMe = sc.length ? -Math.max(...sc.map(x => x.score)) : 0;
          evals.push({ index: i, score: worstForMe });
        }
        copy[i] = '';
      }
      if (!evals.length) return null;
      const top = Math.max(...evals.map(e => e.score));
      const map = new Map();
      evals.forEach(e => {
        map.set(e.index, {
          label: e.score > 0 ? `+${e.score}` : `${e.score}`,
          isBest: e.score === top,
          isWin: e.score >= 8
        });
      });
      return map;
    }

    if (viewState.mode === 'vanishing') {
      const evals = GameAI.evaluateVanishingMoves(viewState.cells, viewState.queues, viewState.currentPlayer, 5);
      if (!evals.length) return null;
      const top = Math.max(...evals.map(e => e.score));
      const map = new Map();
      evals.forEach(e => {
        map.set(e.index, {
          label: e.score >= 90 ? 'WIN' : e.score <= -90 ? 'LOSE' : e.score >= 0 ? `+${Math.round(e.score)}` : `${Math.round(e.score)}`,
          isBest: e.score === top,
          isWin: e.score >= 90
        });
      });
      return map;
    }

    return null;
  }

  function renderBoard(overrideState = null, instantMarks = false) {
    const s = overrideState || state;
    const isUltimate = s.mode === 'ultimate';

    el.boardFrame.classList.toggle('is-ultimate', isUltimate);
    el.board.classList.toggle('ultimate', isUltimate);
    el.board.setAttribute('data-turn', s.currentPlayer);
    el.board.innerHTML = '';
    clearWinLine();

    const hints = overrideState ? null : computeHintMap(s);
    const isAiTurn = !overrideState && settings.opponent === 'ai' && s.currentPlayer === 'O';

    if (isUltimate) {
      renderUltimateBoard(s, hints, instantMarks, isAiTurn);
    } else {
      renderStandardBoard(s, hints, instantMarks, isAiTurn);
    }

    if (s.winLine && s.winner && s.winner !== 'D') {
      requestAnimationFrame(() => drawWinStrikeLine(s, isUltimate));
    }
  }

  function renderStandardBoard(s, hints, instantMarks, isAiTurn) {
    const opp = s.currentPlayer === 'X' ? 'O' : 'X';
    const xOldest = s.mode === 'vanishing' && s.queues.X.length === 3 ? s.queues.X[0] : -1;
    const oOldest = s.mode === 'vanishing' && s.queues.O.length === 3 ? s.queues.O[0] : -1;
    const willVanishIdx = s.gameActive && s.mode === 'vanishing'
      ? (s.currentPlayer === 'X' ? xOldest : oOldest)
      : -1;

    for (let i = 0; i < 9; i++) {
      const val = s.cells[i];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.setAttribute('role', 'gridcell');
      cell.dataset.index = i;
      cell.setAttribute('aria-label', `Cell ${i + 1}${val ? `, occupied by ${val}` : ''}`);

      const isLocked = s.mode === 'power' && s.locked.index === i;
      const isWinner = s.winLine?.includes(i);
      const isLast = s.lastMove === i;
      const isDimmed = !s.gameActive && s.winner && s.winner !== 'D' && !isWinner;

      if (val) cell.classList.add('occupied', `mark-${val.toLowerCase()}`);
      if (isLocked) cell.classList.add('locked');
      if (isWinner) cell.classList.add('winner');
      if (isLast && s.gameActive) cell.classList.add('last-move');
      if (isDimmed) cell.classList.add('dimmed');
      if (i === willVanishIdx) cell.classList.add('will-vanish');
      if (!s.gameActive || replay.active || isAiTurn) cell.classList.add('disabled');

      // Animation flashes
      if (!replay.active && s.evictedCell === i) cell.classList.add('just-vanished');
      if (!replay.active && s.blastedCell === i) cell.classList.add('just-blasted');

      // Power-Up targeting highlight
      if (!replay.active && s.gameActive && s.selectedPower === 'blast' && val === opp) {
        cell.classList.add('target-blast');
      }
      if (!replay.active && s.gameActive && s.selectedPower === 'lock' && val === '' && !isLocked) {
        cell.classList.add('target-lock');
      }

      if (val === 'X') {
        const shouldAnimate = !instantMarks && s.lastMove === i;
        cell.innerHTML = svgX(!shouldAnimate);
      } else if (val === 'O') {
        const shouldAnimate = !instantMarks && s.lastMove === i;
        cell.innerHTML = svgO(!shouldAnimate);
      } else if (isLocked) {
        cell.innerHTML = lockIconSVG();
      } else if (!isAiTurn && s.gameActive && !replay.active) {
        cell.innerHTML = ghostMarks();
      }

      // Vanishing queue age indicator
      if (s.mode === 'vanishing' && val) {
        const q = s.queues[val];
        const pos = q.indexOf(i); // 0 = oldest, length-1 = newest
        if (i === willVanishIdx) {
          const tag = document.createElement('span');
          tag.className = 'vanish-tag';
          tag.textContent = 'Next';
          cell.appendChild(tag);
        } else if (pos !== -1) {
          const dots = document.createElement('span');
          dots.className = 'age-dot';
          dots.setAttribute('aria-hidden', 'true');
          // 3 dots showing remaining turns before this mark vanishes
          const remaining = 3 - (q.length - 1 - pos);
          for (let d = 0; d < 3; d++) {
            const dot = document.createElement('i');
            if (d < remaining) dot.classList.add('filled', val.toLowerCase());
            dots.appendChild(dot);
          }
          cell.appendChild(dots);
        }
      }

      // Hint overlay
      if (hints && hints.has(i) && !s.selectedPower) {
        const h = hints.get(i);
        const badge = document.createElement('span');
        badge.className = 'hint-badge';
        if (h.isBest) {
          badge.classList.add('best');
          cell.classList.add('hint-best');
        }
        if (h.isWin) badge.classList.add('win');
        badge.textContent = h.label;
        cell.appendChild(badge);
      }

      cell.addEventListener('click', () => handleStandardCellClick(i));
      el.board.appendChild(cell);
    }

    // Clear one-shot flash flags after render
    if (!replay.active) {
      state.evictedCell = -1;
      state.blastedCell = -1;
    }
  }

  function renderUltimateBoard(s, hints, instantMarks, isAiTurn) {
    for (let sb = 0; sb < 9; sb++) {
      const subEl = document.createElement('div');
      subEl.className = 'sub-board';
      subEl.dataset.sub = sb;

      const metaVal = s.metaBoard[sb];
      const isTarget = s.gameActive && metaVal === '' && (s.activeSub === null || s.activeSub === sb);

      if (isTarget) subEl.classList.add('active-target');
      if (metaVal !== '') subEl.classList.add('claimed');
      if (s.winLine?.includes(sb) && s.winner) subEl.classList.add('winner');

      for (let c = 0; c < 9; c++) {
        const val = s.subBoards[sb][c];
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.sub = sb;
        cell.dataset.cell = c;
        cell.setAttribute('aria-label', `Board ${sb + 1}, cell ${c + 1}${val ? `, ${val}` : ''}`);

        const isLast = s.lastMove && s.lastMove.subIdx === sb && s.lastMove.cellIdx === c;
        const canClick = isTarget && val === '' && !isAiTurn && !replay.active;

        if (val) cell.classList.add('occupied', `mark-${val.toLowerCase()}`);
        if (isLast && s.gameActive) cell.classList.add('last-move');
        if (!canClick) cell.classList.add('disabled');

        if (val === 'X') {
          cell.innerHTML = svgX(!(isLast && !instantMarks));
        } else if (val === 'O') {
          cell.innerHTML = svgO(!(isLast && !instantMarks));
        } else if (canClick) {
          cell.innerHTML = ghostMarks();
        }

        const hintKey = `${sb}-${c}`;
        if (hints && hints.has(hintKey)) {
          const h = hints.get(hintKey);
          const badge = document.createElement('span');
          badge.className = 'hint-badge';
          if (h.isBest) {
            badge.classList.add('best');
            cell.classList.add('hint-best');
          }
          if (h.isWin) badge.classList.add('win');
          badge.textContent = h.label;
          cell.appendChild(badge);
        }

        cell.addEventListener('click', () => handleUltimateCellClick(sb, c));
        subEl.appendChild(cell);
      }

      if (metaVal === 'X' || metaVal === 'O') {
        const ov = document.createElement('div');
        ov.className = `sub-overlay win-${metaVal.toLowerCase()}`;
        ov.innerHTML = metaVal === 'X' ? svgX(true) : svgO(true);
        subEl.appendChild(ov);
      } else if (metaVal === 'D') {
        const ov = document.createElement('div');
        ov.className = 'sub-overlay draw';
        ov.textContent = 'Tie';
        subEl.appendChild(ov);
      }

      el.board.appendChild(subEl);
    }
  }

  function drawWinStrikeLine(s, isUltimate) {
    if (!s.winLine || s.winLine.length < 3) return;
    const selector = isUltimate
      ? `.sub-board[data-sub="${s.winLine[0]}"]`
      : `.cell[data-index="${s.winLine[0]}"]`;
    const endSelector = isUltimate
      ? `.sub-board[data-sub="${s.winLine[2]}"]`
      : `.cell[data-index="${s.winLine[2]}"]`;

    const startEl = el.board.querySelector(selector);
    const endEl = el.board.querySelector(endSelector);
    if (!startEl || !endEl) return;

    const svgRect = el.winLineSvg.getBoundingClientRect();
    const r1 = startEl.getBoundingClientRect();
    const r2 = endEl.getBoundingClientRect();

    const toSvg = (rect) => ({
      x: ((rect.left + rect.width / 2 - svgRect.left) / svgRect.width) * 300,
      y: ((rect.top + rect.height / 2 - svgRect.top) / svgRect.height) * 300
    });

    const p1 = toSvg(r1);
    const p2 = toSvg(r2);
    // Extend slightly beyond center for crisp visual framing
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const pad = isUltimate ? 20 : 24;
    const x1 = p1.x - (dx / len) * pad;
    const y1 = p1.y - (dy / len) * pad;
    const x2 = p2.x + (dx / len) * pad;
    const y2 = p2.y + (dy / len) * pad;

    const color = s.winner === 'X' ? 'var(--x-color)' : 'var(--o-color)';
    el.winLineSvg.innerHTML = `<line class="win-strike-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" />`;
  }

  /* ---------- Game Logic: Standard (Classic, Vanishing, Power) ---------- */
  function handleStandardCellClick(index) {
    if (replay.active || !state.gameActive) return;
    if (settings.opponent === 'ai' && state.currentPlayer === 'O') return;

    if (state.mode === 'power' && state.selectedPower) {
      const opp = state.currentPlayer === 'X' ? 'O' : 'X';
      if (state.selectedPower === 'blast') {
        if (state.cells[index] !== opp) return;
        executeBlast(index);
        return;
      }
      if (state.selectedPower === 'lock') {
        if (state.cells[index] !== '' || state.locked.index === index) return;
        executeLock(index);
        return;
      }
    }

    if (state.cells[index] !== '') return;
    if (state.mode === 'power' && state.locked.index === index) return;

    placeStandardMark(index);
  }

  function decrementLockAfterTurn() {
    if (state.mode !== 'power') return;
    if (state.locked.index !== -1) {
      state.locked.turnsLeft -= 1;
      if (state.locked.turnsLeft <= 0) {
        state.locked = { index: -1, by: null, turnsLeft: 0 };
      }
    }
  }

  function executeBlast(index) {
    const p = state.currentPlayer;
    state.cells[index] = '';
    state.powers[p].blast -= 1;
    state.selectedPower = null;
    state.blastedCell = index;
    state.lastMove = null;
    decrementLockAfterTurn();

    SoundFX.blast();
    triggerBoardShake();
    advanceTurn();
  }

  function executeLock(index) {
    const p = state.currentPlayer;
    state.powers[p].lock -= 1;
    state.selectedPower = null;
    state.locked = { index, by: p, turnsLeft: 1 }; // blocks opponent's very next turn
    state.lastMove = null;

    SoundFX.lock();
    advanceTurn();
  }

  function placeStandardMark(index) {
    const p = state.currentPlayer;
    state.selectedPower = null;

    if (state.mode === 'vanishing') {
      const q = state.queues[p];
      if (q.length === 3) {
        const oldIdx = q.shift();
        state.cells[oldIdx] = '';
        state.evictedCell = oldIdx;
        SoundFX.vanish();
      }
      q.push(index);
    }

    state.cells[index] = p;
    state.lastMove = index;
    decrementLockAfterTurn();

    if (p === 'X') SoundFX.placeX();
    else SoundFX.placeO();

    const win = GameAI.findWinningLine(state.cells);
    if (win) {
      finishMatch(win.winner, win.line);
      return;
    }

    if (state.mode !== 'vanishing' && state.cells.every(c => c !== '')) {
      finishMatch('D', null);
      return;
    }

    advanceTurn();
  }

  /* ---------- Game Logic: Ultimate (9x9) ---------- */
  function handleUltimateCellClick(subIdx, cellIdx) {
    if (replay.active || !state.gameActive) return;
    if (settings.opponent === 'ai' && state.currentPlayer === 'O') return;
    if (state.metaBoard[subIdx] !== '') return;
    if (state.activeSub !== null && state.activeSub !== subIdx) return;
    if (state.subBoards[subIdx][cellIdx] !== '') return;

    playUltimateMove(subIdx, cellIdx);
  }

  function playUltimateMove(subIdx, cellIdx) {
    const p = state.currentPlayer;
    state.subBoards[subIdx][cellIdx] = p;
    state.lastMove = { subIdx, cellIdx };

    let claimedNow = false;
    const subWin = GameAI.findWinningLine(state.subBoards[subIdx]);
    if (subWin) {
      state.metaBoard[subIdx] = subWin.winner;
      claimedNow = true;
    } else if (state.subBoards[subIdx].every(c => c !== '')) {
      state.metaBoard[subIdx] = 'D';
    }

    // Determine next target mini-board
    state.activeSub = state.metaBoard[cellIdx] === '' ? cellIdx : null;

    if (claimedNow) SoundFX.claimSub();
    else if (p === 'X') SoundFX.placeX();
    else SoundFX.placeO();

    const metaWin = GameAI.findWinningLine(state.metaBoard.map(v => v === 'D' ? '' : v));
    if (metaWin) {
      finishMatch(metaWin.winner, metaWin.line);
      return;
    }
    if (state.metaBoard.every(v => v !== '')) {
      finishMatch('D', null);
      return;
    }

    advanceTurn();
  }

  /* ---------- Shared Turn Flow ---------- */
  function advanceTurn() {
    state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
    state.moveLog.push(state.currentPlayer);
    state.history.push(cloneSnapshot(state));

    renderBoard();
    updateStatusText();
    updateScoreboard();
    updatePowerDock();
    updateActionButtons();

    if (settings.opponent === 'ai' && state.currentPlayer === 'O' && state.gameActive) {
      stopBlitz();
      scheduleAIMove();
    } else {
      startBlitzTurn();
    }
  }

  function finishMatch(winner, winLine) {
    stopBlitz();
    state.gameActive = false;
    state.winner = winner;
    state.winLine = winLine;
    state.selectedPower = null;
    state.history.push(cloneSnapshot(state));

    // Update persistent stats
    const s = stats[state.mode];
    if (winner === 'X') {
      s.x += 1;
      s.streak += 1;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;
    } else if (winner === 'O') {
      s.o += 1;
      s.streak = 0;
    } else {
      s.draws += 1;
      s.streak = 0;
    }

    // Save to Match History (with snapshots for instant Replay later!)
    matchHistory.unshift({
      id: Date.now(),
      mode: state.mode,
      opponent: settings.opponent,
      difficulty: settings.difficulty,
      winner,
      moves: state.history.length - 1,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      snapshots: state.history
    });
    if (matchHistory.length > 20) matchHistory = matchHistory.slice(0, 20);
    savePersisted();

    renderBoard();
    updateStatusText();
    updateScoreboard();
    updatePowerDock();
    updateActionButtons();

    if (winner === 'X' || winner === 'O') {
      SoundFX.win();
      launchConfetti(winner);
    } else {
      SoundFX.draw();
    }
  }

  function scheduleAIMove() {
    clearTimeout(aiTimer);
    const delay = state.mode === 'ultimate' ? 420 : 340;
    aiTimer = setTimeout(() => {
      if (!state.gameActive || replay.active || state.currentPlayer !== 'O') return;

      if (state.mode === 'classic') {
        const idx = GameAI.chooseClassicMove(state.cells, 'O', settings.difficulty);
        if (idx !== -1) placeStandardMark(idx);
      } else if (state.mode === 'vanishing') {
        const idx = GameAI.chooseVanishingMove(state.cells, state.queues, 'O', settings.difficulty);
        if (idx !== -1) placeStandardMark(idx);
      } else if (state.mode === 'ultimate') {
        const move = GameAI.chooseUltimateMove(state.subBoards, state.metaBoard, state.activeSub, 'O', settings.difficulty);
        if (move) playUltimateMove(move.subIdx, move.cellIdx);
      } else if (state.mode === 'power') {
        const move = GameAI.choosePowerMove(state.cells, state.locked, state.powers, 'O', settings.difficulty);
        if (!move) return;
        if (move.type === 'blast') executeBlast(move.index);
        else if (move.type === 'lock') executeLock(move.index);
        else placeStandardMark(move.index);
      }
    }, delay);
  }

  /* ---------- Undo & Restart ---------- */
  function undoMove() {
    if (replay.active || state.history.length <= 1) return;
    clearTimeout(aiTimer);
    stopBlitz();
    SoundFX.click();

    // In vs AI mode, rewind past AI move back to player's turn when possible
    let stepsBack = 1;
    if (settings.opponent === 'ai' && state.history.length >= 3 && (state.currentPlayer === 'X' || !state.gameActive)) {
      const prevSnap = state.history[state.history.length - 2];
      if (prevSnap && prevSnap.currentPlayer === 'O') {
        stepsBack = 2;
      }
    }

    for (let i = 0; i < stepsBack && state.history.length > 1; i++) {
      state.history.pop();
    }

    const restored = cloneSnapshot(state.history[state.history.length - 1]);
    state = {
      ...restored,
      selectedPower: null,
      evictedCell: -1,
      blastedCell: -1,
      history: state.history,
      moveLog: state.moveLog.slice(0, Math.max(0, state.history.length - 1))
    };

    renderBoard(null, true);
    updateStatusText();
    updateScoreboard();
    updatePowerDock();
    updateActionButtons();
    startBlitzTurn();
  }

  function startNewRound(mode = settings.mode) {
    exitReplay(false);
    clearTimeout(aiTimer);
    stopBlitz();
    settings.mode = mode;

    state = createInitialState(mode);
    state.history.push(cloneSnapshot(state));

    updateModeSlider();
    updatePlayerLabels();
    renderBoard(null, true);
    updateStatusText();
    updateScoreboard();
    updatePowerDock();
    updateActionButtons();
    startBlitzTurn();
  }

  /* ---------- Replay Engine ---------- */
  function enterReplay(snapshots, mode = state.mode) {
    if (!snapshots || snapshots.length <= 1) return;
    clearTimeout(aiTimer);
    stopBlitz();
    closeModals();

    replay = {
      active: true,
      mode,
      snapshots,
      step: 0,
      playing: false,
      timer: null,
      returnSnapshot: state
    };

    el.replayBar.hidden = false;
    el.actionBar.hidden = true;
    el.powerDock.hidden = true;
    renderReplayStep();
    toggleReplayPlay(true);
  }

  function renderReplayStep() {
    const snap = replay.snapshots[replay.step];
    renderBoard(snap, false);
    el.replayStep.textContent = `Move ${replay.step} / ${replay.snapshots.length - 1}`;
    el.replayPrev.disabled = replay.step <= 0;
    el.replayNext.disabled = replay.step >= replay.snapshots.length - 1;
    el.replayPlay.classList.toggle('playing', replay.playing);
    updateStatusText();
  }

  function toggleReplayPlay(forcePlay = null) {
    const nextPlay = forcePlay !== null ? forcePlay : !replay.playing;
    if (replay.timer) {
      clearInterval(replay.timer);
      replay.timer = null;
    }
    replay.playing = nextPlay;

    if (replay.playing) {
      if (replay.step >= replay.snapshots.length - 1) replay.step = 0;
      renderReplayStep();
      replay.timer = setInterval(() => {
        if (replay.step < replay.snapshots.length - 1) {
          replay.step += 1;
          SoundFX.click();
          renderReplayStep();
        } else {
          toggleReplayPlay(false);
        }
      }, replay.mode === 'ultimate' ? 680 : 620);
    } else {
      el.replayPlay.classList.remove('playing');
    }
  }

  function exitReplay(restoreUI = true) {
    if (!replay.active) return;
    if (replay.timer) clearInterval(replay.timer);
    replay.active = false;
    replay.playing = false;
    el.replayBar.hidden = true;
    el.actionBar.hidden = false;

    if (restoreUI && replay.returnSnapshot) {
      state = replay.returnSnapshot;
      replay.returnSnapshot = null;
      renderBoard(null, true);
      updateStatusText();
      updateScoreboard();
      updatePowerDock();
      updateActionButtons();
      startBlitzTurn();
    }
  }

  /* ---------- Stats & History Modal ---------- */
  function renderStatsModal() {
    el.statsTabs.forEach(t => t.classList.toggle('active', t.dataset.statsMode === statsModalMode));
    const s = stats[statsModalMode];
    const total = s.x + s.o + s.draws;
    const winRate = total > 0 ? Math.round((s.x / total) * 100) : 0;

    el.statWins.textContent = s.x;
    el.statLosses.textContent = s.o;
    el.statDraws.textContent = s.draws;
    el.statStreak.textContent = s.bestStreak;
    el.statWinrate.textContent = `${winRate}%`;

    el.barX.style.width = total ? `${(s.x / total) * 100}%` : '0%';
    el.barD.style.width = total ? `${(s.draws / total) * 100}%` : '0%';
    el.barO.style.width = total ? `${(s.o / total) * 100}%` : '0%';

    if (!matchHistory.length) {
      el.historyList.innerHTML = `<p class="empty-note">Finish a round to see it saved here with full replay.</p>`;
      return;
    }

    el.historyList.innerHTML = '';
    matchHistory.forEach(item => {
      const row = document.createElement('div');
      row.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';

      const res = document.createElement('span');
      const cls = item.winner === 'X' ? 'x' : item.winner === 'O' ? 'o' : 'draw';
      res.className = `history-result ${cls}`;
      const label = item.winner === 'D' ? 'Draw' : `${item.winner} Won`;
      const modeName = item.mode.charAt(0).toUpperCase() + item.mode.slice(1);
      res.textContent = `${label} · ${modeName}`;

      const sub = document.createElement('span');
      sub.className = 'history-sub';
      const oppLabel = item.opponent === 'ai' ? `vs ${item.difficulty} AI` : '2 Players';
      sub.textContent = `${oppLabel} · ${item.moves} moves · ${item.timestamp}`;

      meta.appendChild(res);
      meta.appendChild(sub);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-replay-btn';
      btn.textContent = 'Replay';
      btn.addEventListener('click', () => enterReplay(item.snapshots, item.mode));

      row.appendChild(meta);
      row.appendChild(btn);
      el.historyList.appendChild(row);
    });
  }

  function openModal(modalEl) {
    modalEl.hidden = false;
    SoundFX.click();
  }

  function closeModals() {
    el.modalStats.hidden = true;
    el.modalRules.hidden = true;
  }

  /* ---------- Visual Effects: Shake & Confetti ---------- */
  function triggerBoardShake() {
    el.boardFrame.classList.remove('shake');
    void el.boardFrame.offsetWidth;
    el.boardFrame.classList.add('shake');
  }

  function launchConfetti(winner) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const style = getComputedStyle(document.documentElement);
    const primary = winner === 'X'
      ? style.getPropertyValue('--x-color').trim()
      : style.getPropertyValue('--o-color').trim();
    const gold = style.getPropertyValue('--gold').trim();
    const ink = style.getPropertyValue('--text').trim();
    const palette = [primary, gold, ink, primary];

    const pieces = Array.from({ length: 68 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * 140,
      y: h * 0.42,
      vx: (Math.random() - 0.5) * 10,
      vy: -Math.random() * 9 - 4,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      color: palette[Math.floor(Math.random() * palette.length)],
      shape: Math.random() > 0.45 ? 'rect' : 'circle',
      life: 1
    }));

    let rafId = null;
    function tick() {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.life -= 0.011;
        if (p.life <= 0 || p.y > h + 20) continue;
        alive = true;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        if (rafId) cancelAnimationFrame(rafId);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* ---------- Event Listeners ---------- */
  el.modeTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === settings.mode && !replay.active) return;
      SoundFX.click();
      startNewRound(btn.dataset.mode);
    });
  });

  el.oppBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.opponent === settings.opponent) return;
      SoundFX.click();
      settings.opponent = btn.dataset.opponent;
      el.oppBtns.forEach(b => b.classList.toggle('active', b === btn));
      startNewRound(settings.mode);
    });
  });

  el.diffBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.diff === settings.difficulty) return;
      SoundFX.click();
      settings.difficulty = btn.dataset.diff;
      el.diffBtns.forEach(b => b.classList.toggle('active', b === btn));
      updatePlayerLabels();
      startNewRound(settings.mode);
    });
  });

  el.btnBlitz.addEventListener('click', () => {
    settings.blitz = !settings.blitz;
    el.btnBlitz.setAttribute('aria-pressed', String(settings.blitz));
    el.blitzLabel.textContent = settings.blitz ? `Blitz: ${BLITZ_SECONDS}s` : 'Blitz: Off';
    SoundFX.click();
    if (settings.blitz) startBlitzTurn();
    else stopBlitz();
  });

  el.btnHint.addEventListener('click', () => {
    settings.hints = !settings.hints;
    el.btnHint.setAttribute('aria-pressed', String(settings.hints));
    SoundFX.click();
    renderBoard(null, true);
  });

  el.btnSound.addEventListener('click', () => {
    applySound(!settings.sound);
    if (settings.sound) SoundFX.click();
  });

  el.btnTheme.addEventListener('click', () => {
    applyTheme(settings.theme === 'dark' ? 'light' : 'dark');
    SoundFX.click();
  });

  el.btnStats.addEventListener('click', () => {
    statsModalMode = settings.mode;
    renderStatsModal();
    openModal(el.modalStats);
  });

  el.btnRules.addEventListener('click', () => openModal(el.modalRules));

  el.statsTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      statsModalMode = tab.dataset.statsMode;
      SoundFX.click();
      renderStatsModal();
    });
  });

  el.btnResetStats.addEventListener('click', () => {
    stats = defaultStats();
    matchHistory = [];
    savePersisted();
    updateScoreboard();
    renderStatsModal();
    SoundFX.click();
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', closeModals);
  });
  [el.modalStats, el.modalRules].forEach(backdrop => {
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closeModals();
    });
  });

  // Power-Up toggles
  [el.btnPowerBlast, el.btnPowerLock].forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled || replay.active || !state.gameActive) return;
      const pType = btn.dataset.power;
      state.selectedPower = state.selectedPower === pType ? null : pType;
      SoundFX.click();
      updatePowerDock();
      renderBoard(null, true);
    });
  });

  el.btnUndo.addEventListener('click', undoMove);
  el.btnRestart.addEventListener('click', () => {
    SoundFX.click();
    startNewRound(settings.mode);
  });
  el.btnReplay.addEventListener('click', () => enterReplay(state.history, state.mode));

  // Replay controls
  el.replayPrev.addEventListener('click', () => {
    toggleReplayPlay(false);
    if (replay.step > 0) {
      replay.step -= 1;
      SoundFX.click();
      renderReplayStep();
    }
  });
  el.replayNext.addEventListener('click', () => {
    toggleReplayPlay(false);
    if (replay.step < replay.snapshots.length - 1) {
      replay.step += 1;
      SoundFX.click();
      renderReplayStep();
    }
  });
  el.replayPlay.addEventListener('click', () => toggleReplayPlay());
  el.replayExit.addEventListener('click', () => exitReplay(true));

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!el.modalStats.hidden || !el.modalRules.hidden) closeModals();
      else if (replay.active) exitReplay(true);
      else if (state.selectedPower) {
        state.selectedPower = null;
        updatePowerDock();
        renderBoard(null, true);
      }
      return;
    }

    if (!el.modalStats.hidden || !el.modalRules.hidden) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    if (k === 'r') {
      startNewRound(settings.mode);
    } else if (k === 'u') {
      undoMove();
    } else if (k === 'h') {
      el.btnHint.click();
    } else if (k === 'm') {
      el.btnSound.click();
    } else if (k === 't') {
      el.btnTheme.click();
    } else if (e.key >= '1' && e.key <= '9' && state.mode !== 'ultimate' && !replay.active) {
      handleStandardCellClick(Number(e.key) - 1);
    }
  });

  // Redraw winning strike line cleanly on resize
  window.addEventListener('resize', () => {
    const s = replay.active ? replay.snapshots[replay.step] : state;
    if (s.winLine && s.winner && s.winner !== 'D') {
      clearWinLine();
      drawWinStrikeLine(s, s.mode === 'ultimate');
    }
  });

  /* ---------- Initialize ---------- */
  applyTheme(settings.theme);
  applySound(settings.sound);
  startNewRound('classic');
})();
