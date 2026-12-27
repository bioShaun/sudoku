(function (root) {
  const GIVENS = { easy: 42, medium: 34, hard: 28 };
  const ALL = 0x1ff;

  const rowOf = (i) => Math.floor(i / 9);
  const colOf = (i) => i % 9;
  const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

  const PEERS = Array.from({ length: 81 }, (_, i) =>
    Array.from({ length: 81 }, (_, j) => j).filter(
      (j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))
    )
  );

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Counts solutions up to `limit`; `board` is left holding the solution when limit is 1.
  function search(board, limit) {
    const rows = Array(9).fill(0);
    const cols = Array(9).fill(0);
    const boxes = Array(9).fill(0);
    for (let i = 0; i < 81; i++) {
      if (!board[i]) continue;
      const bit = 1 << (board[i] - 1);
      rows[rowOf(i)] |= bit;
      cols[colOf(i)] |= bit;
      boxes[boxOf(i)] |= bit;
    }

    let found = 0;
    function step() {
      let best = -1;
      let bestDigits = null;
      for (let i = 0; i < 81; i++) {
        if (board[i]) continue;
        const mask = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
        const digits = [];
        for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) digits.push(d);
        if (!bestDigits || digits.length < bestDigits.length) {
          best = i;
          bestDigits = digits;
          if (digits.length < 2) break;
        }
      }
      if (best === -1) return ++found >= limit;

      const r = rowOf(best);
      const c = colOf(best);
      const b = boxOf(best);
      for (const d of shuffle(bestDigits)) {
        const bit = 1 << (d - 1);
        board[best] = d;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[b] |= bit;
        if (step()) return true;
        board[best] = 0;
        rows[r] &= ~bit;
        cols[c] &= ~bit;
        boxes[b] &= ~bit;
      }
      return false;
    }
    step();
    return found;
  }

  const countSolutions = (board, limit = 2) => search(board.slice(), limit);

  function solve(puzzle) {
    const board = puzzle.slice();
    return search(board, 1) ? board : null;
  }

  const parse = (text) => Array.from(text, (ch) => (ch === '.' ? 0 : Number(ch)));

  function generate(level) {
    const target = GIVENS[level];
    let best = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const solution = Array(81).fill(0);
      search(solution, 1);
      const puzzle = solution.slice();
      let givens = 81;
      for (const i of shuffle(Array.from({ length: 81 }, (_, n) => n))) {
        if (givens === target) break;
        puzzle[i] = 0;
        if (countSolutions(puzzle) === 1) givens--;
        else puzzle[i] = solution[i];
      }
      if (!best || givens < best.givens) best = { puzzle, solution, givens };
      if (givens === target) break;
    }
    return best;
  }

  function conflicts(board) {
    const bad = new Set();
    for (let i = 0; i < 81; i++) {
      if (board[i] && PEERS[i].some((j) => board[j] === board[i])) bad.add(i);
    }
    return bad;
  }

  const api = { GIVENS, PEERS, generate, solve, parse, countSolutions, conflicts };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sudoku = api;
})(this);
