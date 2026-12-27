/* =========================================================
   GameAI — Multi-mode tactical engine
   - Classic:   Exact Alpha-Beta Minimax (unbeatable)
   - Vanishing: Depth-limited Alpha-Beta Minimax with queue simulation
   - Ultimate:  Heuristic + 1-ply lookahead meta-board strategy
   - Power:     Tactical placement + Blast / Lock decision engine
   ========================================================= */

const GameAI = (() => {
  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  const CENTER = 4;
  const CORNERS = [0, 2, 6, 8];

  function findWinningLine(board) {
    for (let i = 0; i < WIN_LINES.length; i++) {
      const [a, b, c] = WIN_LINES[i];
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line: WIN_LINES[i] };
      }
    }
    return null;
  }

  function findImmediateWin(board, player, lockedIndex = -1) {
    for (let i = 0; i < 9; i++) {
      if (board[i] === '' && i !== lockedIndex) {
        board[i] = player;
        const win = findWinningLine(board);
        board[i] = '';
        if (win && win.winner === player) return i;
      }
    }
    return -1;
  }

  /* ---------- CLASSIC MINIMAX (Exact with Alpha-Beta) ---------- */
  function minimaxClassic(board, isMax, alpha, beta, depth, aiMark, huMark) {
    const res = findWinningLine(board);
    if (res) {
      return res.winner === aiMark ? 10 - depth : depth - 10;
    }
    let hasEmpty = false;
    for (let i = 0; i < 9; i++) {
      if (board[i] === '') { hasEmpty = true; break; }
    }
    if (!hasEmpty) return 0;

    if (isMax) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i] !== '') continue;
        board[i] = aiMark;
        const score = minimaxClassic(board, false, alpha, beta, depth + 1, aiMark, huMark);
        board[i] = '';
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i] !== '') continue;
        board[i] = huMark;
        const score = minimaxClassic(board, true, alpha, beta, depth + 1, aiMark, huMark);
        board[i] = '';
        if (score < best) best = score;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function evaluateClassicMoves(board, player) {
    const opp = player === 'X' ? 'O' : 'X';
    const copy = board.slice();
    const evals = [];
    for (let i = 0; i < 9; i++) {
      if (copy[i] !== '') continue;
      copy[i] = player;
      const score = minimaxClassic(copy, false, -Infinity, Infinity, 0, player, opp);
      copy[i] = '';
      evals.push({ index: i, score });
    }
    return evals;
  }

  /* ---------- VANISHING MODE MINIMAX ---------- */
  function heuristicLineScore(board, queueMe, queueOpp, me, opp) {
    let score = 0;
    // Account for oldest mark disappearing next turn when player holds 3
    const meOld = queueMe.length === 3 ? queueMe[0] : -1;
    const oppOld = queueOpp.length === 3 ? queueOpp[0] : -1;

    for (const [a, b, c] of WIN_LINES) {
      let myCount = 0;
      let opCount = 0;
      for (const idx of [a, b, c]) {
        const v = board[idx];
        if (v === me && idx !== meOld) myCount++;
        else if (v === me && idx === meOld) myCount += 0.35;
        if (v === opp && idx !== oppOld) opCount++;
        else if (v === opp && idx === oppOld) opCount += 0.35;
      }
      if (myCount > 0 && opCount === 0) {
        score += myCount >= 1.9 ? 14 : myCount * 3;
      } else if (opCount > 0 && myCount === 0) {
        score -= opCount >= 1.9 ? 15 : opCount * 3;
      }
    }
    if (board[CENTER] === me) score += 2.5;
    if (board[CENTER] === opp) score -= 2.5;
    return score;
  }

  function applyVanishMove(board, q, player, index) {
    let evicted = -1;
    const nextQ = q.slice();
    if (nextQ.length === 3) {
      evicted = nextQ.shift();
      board[evicted] = '';
    }
    board[index] = player;
    nextQ.push(index);
    return { nextQ, evicted };
  }

  function undoVanishMove(board, evicted, player, index) {
    board[index] = '';
    if (evicted !== -1) board[evicted] = player;
  }

  function minimaxVanishing(board, qMe, qOpp, isMax, alpha, beta, depth, maxDepth, me, opp) {
    const res = findWinningLine(board);
    if (res) {
      return res.winner === me ? 100 - depth : depth - 100;
    }
    if (depth >= maxDepth) {
      return heuristicLineScore(board, qMe, qOpp, me, opp);
    }

    if (isMax) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i] !== '') continue;
        const { nextQ, evicted } = applyVanishMove(board, qMe, me, i);
        const val = minimaxVanishing(board, nextQ, qOpp, false, alpha, beta, depth + 1, maxDepth, me, opp);
        undoVanishMove(board, evicted, me, i);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i] !== '') continue;
        const { nextQ, evicted } = applyVanishMove(board, qOpp, opp, i);
        const val = minimaxVanishing(board, qMe, nextQ, true, alpha, beta, depth + 1, maxDepth, me, opp);
        undoVanishMove(board, evicted, opp, i);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function evaluateVanishingMoves(board, queues, player, maxDepth = 6) {
    const opp = player === 'X' ? 'O' : 'X';
    const copy = board.slice();
    const qMe = queues[player].slice();
    const qOpp = queues[opp].slice();
    const evals = [];

    for (let i = 0; i < 9; i++) {
      if (copy[i] !== '') continue;
      const { nextQ, evicted } = applyVanishMove(copy, qMe, player, i);
      const score = minimaxVanishing(copy, nextQ, qOpp, false, -Infinity, Infinity, 0, maxDepth, player, opp);
      undoVanishMove(copy, evicted, player, i);
      evals.push({ index: i, score });
    }
    return evals;
  }

  /* ---------- POWER MODE AI ---------- */
  function choosePowerMove(board, locked, powers, player, difficulty) {
    const opp = player === 'X' ? 'O' : 'X';
    const myPowers = powers[player];
    const empty = [];
    const oppMarks = [];

    for (let i = 0; i < 9; i++) {
      if (board[i] === '' && i !== locked.index) empty.push(i);
      else if (board[i] === opp) oppMarks.push(i);
    }

    if (empty.length === 0) return null;

    // 1. Always take an immediate win if possible
    const winNow = findImmediateWin(board.slice(), player, locked.index);
    if (winNow !== -1 && difficulty !== 'easy') {
      return { type: 'place', index: winNow };
    }

    // 2. Hard/Medium tactical Blast: check if opponent has an unstoppable threat OR blocking via Blast opens a win
    if (difficulty !== 'easy' && myPowers.blast > 0 && oppMarks.length > 0) {
      // Check if blasting an opponent mark immediately creates a 2-way threat or stops a double threat
      const oppWinThreats = [];
      for (const e of empty) {
        const tmp = board.slice();
        tmp[e] = opp;
        const w = findWinningLine(tmp);
        if (w && w.winner === opp) oppWinThreats.push(e);
      }

      if (oppWinThreats.length >= 2) {
        // Opponent has a fork! Blast the piece participating in the most threats
        let bestTarget = oppMarks[0];
        let maxBlocks = -1;
        for (const m of oppMarks) {
          const tmp = board.slice();
          tmp[m] = '';
          let stillThreats = 0;
          for (const e of empty) {
            tmp[e] = opp;
            if (findWinningLine(tmp)?.winner === opp) stillThreats++;
            tmp[e] = '';
          }
          const reduced = oppWinThreats.length - stillThreats;
          if (reduced > maxBlocks) {
            maxBlocks = reduced;
            bestTarget = m;
          }
        }
        if (maxBlocks > 0) {
          return { type: 'blast', index: bestTarget };
        }
      }

      // Or if blasting an opponent piece on a line where AI has 2 marks unlocks a win next?
      if (difficulty === 'hard' && Math.random() < 0.72) {
        for (const [a, b, c] of WIN_LINES) {
          const line = [a, b, c];
          const myCount = line.filter(idx => board[idx] === player).length;
          const opCells = line.filter(idx => board[idx] === opp);
          if (myCount === 2 && opCells.length === 1) {
            // Check opponent cannot win immediately after blast
            const target = opCells[0];
            const after = board.slice();
            after[target] = '';
            if (findImmediateWin(after, opp, locked.index) === -1) {
              return { type: 'blast', index: target };
            }
          }
        }
      }
    }

    // 3. Normal placement via classic minimax (treating locked cell as blocked)
    const copy = board.slice();
    const blockMove = findImmediateWin(copy, opp, locked.index);
    if (blockMove !== -1) {
      // Optionally use Lock on hard? Locking delays 1 turn; placing actually blocks permanently!
      return { type: 'place', index: blockMove };
    }

    // 4. Occasional smart Lock on center/fork square in Power mode
    if (difficulty === 'hard' && myPowers.lock > 0 && empty.length >= 4) {
      if (board[CENTER] === '' && locked.index !== CENTER && Math.random() < 0.28) {
        return { type: 'lock', index: CENTER };
      }
    }

    if (difficulty === 'easy') {
      return { type: 'place', index: empty[Math.floor(Math.random() * empty.length)] };
    }

    // Evaluate remaining empty cells with classic minimax (pretending locked cell is temporarily unavailable)
    let bestScore = -Infinity;
    let bestMoves = [];
    for (const idx of empty) {
      copy[idx] = player;
      const score = minimaxClassic(copy, false, -Infinity, Infinity, 0, player, opp);
      copy[idx] = '';
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [idx];
      } else if (score === bestScore) {
        bestMoves.push(idx);
      }
    }
    if (difficulty === 'medium' && Math.random() < 0.25) {
      return { type: 'place', index: empty[Math.floor(Math.random() * empty.length)] };
    }
    return { type: 'place', index: bestMoves[Math.floor(Math.random() * bestMoves.length)] };
  }

  /* ---------- ULTIMATE 9x9 STRATEGIC AI ---------- */
  function scoreUltimateMove(subBoards, metaBoard, subIdx, cellIdx, player) {
    const opp = player === 'X' ? 'O' : 'X';
    let score = 0;

    const sb = subBoards[subIdx].slice();
    sb[cellIdx] = player;

    // 1. Does this win the mini-board?
    const subWin = findWinningLine(sb);
    const metaCopy = metaBoard.slice();
    if (subWin && subWin.winner === player) {
      score += 80;
      metaCopy[subIdx] = player;
      // Does it win the entire game?!
      const metaWin = findWinningLine(metaCopy);
      if (metaWin && metaWin.winner === player) return 10000;

      // Strategic value of the mini-board on the meta grid
      if (subIdx === CENTER) score += 26;
      else if (CORNERS.includes(subIdx)) score += 16;

      // Two-in-a-row on meta board
      for (const [a, b, c] of WIN_LINES) {
        const vals = [metaCopy[a], metaCopy[b], metaCopy[c]];
        if (vals.filter(v => v === player).length === 2 && vals.includes('')) score += 45;
      }
    }

    // 2. Does this block opponent from winning this mini-board?
    const sbBlock = subBoards[subIdx].slice();
    sbBlock[cellIdx] = opp;
    const oppSubWin = findWinningLine(sbBlock);
    if (oppSubWin && oppSubWin.winner === opp) {
      score += 42;
    }

    // 3. Two-in-a-row threat inside mini-board
    for (const [a, b, c] of WIN_LINES) {
      const vals = [sb[a], sb[b], sb[c]];
      if (vals.filter(v => v === player).length === 2 && vals.includes('')) score += 10;
    }

    // 4. Local cell preference
    if (cellIdx === CENTER) score += 8;
    else if (CORNERS.includes(cellIdx)) score += 4;

    // 5. Evaluate where we send the opponent!
    const targetSub = cellIdx;
    const targetClaimed = metaCopy[targetSub] !== '';
    if (targetClaimed) {
      // Sending opponent to a free-choice board is usually bad!
      score -= 34;
    } else {
      const dest = subBoards[targetSub];
      // If opponent can immediately win the destination mini-board, huge penalty
      if (findImmediateWin(dest.slice(), opp) !== -1) {
        score -= 55;
        // Even worse if that wins the entire match
        const tmpMeta = metaCopy.slice();
        tmpMeta[targetSub] = opp;
        if (findWinningLine(tmpMeta)?.winner === opp) {
          score -= 5000;
        }
      }
      // Slight penalty if destination is the center meta-board
      if (targetSub === CENTER && dest.every(c => c === '')) score -= 6;
    }

    return score;
  }

  function evaluateUltimateMoves(subBoards, metaBoard, activeSub, player) {
    const allowedSubs = [];
    if (activeSub !== null && metaBoard[activeSub] === '') {
      allowedSubs.push(activeSub);
    } else {
      for (let s = 0; s < 9; s++) {
        if (metaBoard[s] === '') allowedSubs.push(s);
      }
    }

    const evals = [];
    for (const s of allowedSubs) {
      for (let c = 0; c < 9; c++) {
        if (subBoards[s][c] === '') {
          const score = scoreUltimateMove(subBoards, metaBoard, s, c, player);
          evals.push({ subIdx: s, cellIdx: c, score });
        }
      }
    }
    evals.sort((a, b) => b.score - a.score);
    return evals;
  }

  /* ---------- Public API ---------- */
  function pickBestFromEvals(evals, difficulty) {
    if (!evals.length) return null;
    const sorted = evals.slice().sort((a, b) => b.score - a.score);
    if (difficulty === 'easy') {
      return sorted[Math.floor(Math.random() * sorted.length)];
    }
    if (difficulty === 'medium') {
      const pool = sorted.slice(0, Math.min(3, sorted.length));
      return Math.random() < 0.65 ? sorted[0] : pool[Math.floor(Math.random() * pool.length)];
    }
    const topScore = sorted[0].score;
    const tied = sorted.filter(e => Math.abs(e.score - topScore) < 0.001);
    return tied[Math.floor(Math.random() * tied.length)];
  }

  return {
    WIN_LINES,
    findWinningLine,
    evaluateClassicMoves,
    evaluateVanishingMoves,
    evaluateUltimateMoves,
    chooseClassicMove(board, player, difficulty) {
      const evals = evaluateClassicMoves(board, player);
      return pickBestFromEvals(evals, difficulty)?.index ?? -1;
    },
    chooseVanishingMove(board, queues, player, difficulty) {
      const depth = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 4 : 2;
      const evals = evaluateVanishingMoves(board, queues, player, depth);
      return pickBestFromEvals(evals, difficulty)?.index ?? -1;
    },
    chooseUltimateMove(subBoards, metaBoard, activeSub, player, difficulty) {
      const evals = evaluateUltimateMoves(subBoards, metaBoard, activeSub, player);
      return pickBestFromEvals(evals, difficulty);
    },
    choosePowerMove
  };
})();
