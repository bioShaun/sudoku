const LEVELS = { easy: '简单', medium: '中等', hard: '困难' };
const SAVE_KEY = 'sudoku-save';
const BEST_KEY = 'sudoku-best';
const PROGRESS_KEY = 'sudoku-progress';
const PREFIX = { easy: 'E', medium: 'M', hard: 'H' };
const $ = (id) => document.getElementById(id);

let game = null;
let selected = -1;
let noteMode = false;
let message = '';
let pickerLevel = 'easy';

const cells = Array.from({ length: 81 }, (_, i) => {
  const cell = document.createElement('button');
  const row = Math.floor(i / 9);
  const col = i % 9;
  cell.className = 'cell';
  if (col === 2 || col === 5) cell.classList.add('right');
  if (row === 2 || row === 5) cell.classList.add('bottom');
  if (col === 8) cell.classList.add('last-col');
  if (row === 8) cell.classList.add('last-row');
  cell.addEventListener('click', () => {
    selected = i;
    message = '';
    render();
  });
  $('board').append(cell);
  return cell;
});

const keys = Array.from({ length: 9 }, (_, n) => {
  const key = document.createElement('button');
  key.className = 'key';
  key.addEventListener('click', () => enter(n + 1));
  $('keys').append(key);
  return key;
});

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing can block storage; the game still works without saving.
  }
}

const save = () => store(SAVE_KEY, game);

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  return `${m}:${String(seconds % 60).padStart(2, '0')}`;
}

const bank = (level) => PUZZLES.filter((p) => p.id[0] === PREFIX[level]);
const numberOf = (id) => Number(id.slice(1));
const progress = () => load(PROGRESS_KEY) || {};
const inProgress = () => Boolean(game) && !game.done;

function title() {
  if (game.id) return `${LEVELS[game.level]} 第 ${numberOf(game.id)} 题`;
  return `${LEVELS[game.level]} 随机题`;
}

function nextInBank(level, afterId) {
  const list = bank(level);
  const solved = progress();
  const from = list.findIndex((p) => p.id === afterId) + 1;
  return [...list.slice(from), ...list.slice(0, from)].find((p) => !solved[p.id]);
}

function startBank(level, entry) {
  if (inProgress() && game.id === entry.id) {
    closeAll();
    render();
    return;
  }
  const puzzle = Sudoku.parse(entry.puzzle);
  start(level, entry.id, puzzle, Sudoku.solve(puzzle));
}

function startRandom(level) {
  const { puzzle, solution } = Sudoku.generate(level);
  start(level, null, puzzle, solution);
}

function closeAll() {
  $('dialog').hidden = true;
  $('picker').hidden = true;
}

function start(level, id, puzzle, solution) {
  game = {
    level,
    id,
    puzzle,
    solution,
    values: puzzle.slice(),
    notes: Array(81).fill(0),
    history: [],
    seconds: 0,
    hints: 0,
    done: false,
  };
  selected = -1;
  noteMode = false;
  message = '点一个空格，再点数字';
  closeAll();
  save();
  render();
}

function remember() {
  game.history.push({ values: game.values.slice(), notes: game.notes.slice() });
  if (game.history.length > 200) game.history.shift();
}

function editable() {
  if (game.done) return false;
  if (selected === -1) message = '请先点一个空格';
  else if (game.puzzle[selected]) message = '这是题目给的数字，不能改';
  else return true;
  render();
  return false;
}

function place(index, digit) {
  game.values[index] = digit;
  game.notes[index] = 0;
  for (const peer of Sudoku.PEERS[index]) game.notes[peer] &= ~(1 << digit);
}

function enter(digit) {
  if (!editable()) return;
  if (noteMode && game.values[selected]) {
    message = '这格已有数字，先擦除才能写笔记';
    render();
    return;
  }
  if (!noteMode && game.values[selected] === digit) return;
  message = '';
  remember();
  if (noteMode) game.notes[selected] ^= 1 << digit;
  else place(selected, digit);
  finishMove();
}

function erase() {
  if (!editable()) return;
  if (!game.values[selected] && !game.notes[selected]) return;
  message = '';
  remember();
  game.values[selected] = 0;
  game.notes[selected] = 0;
  finishMove();
}

function undo() {
  if (game.done) return;
  const last = game.history.pop();
  message = last ? '' : '没有可以撤销的了';
  if (last) Object.assign(game, last);
  finishMove();
}

function hint() {
  if (game.done) return;
  const wrong = (i) => game.values[i] !== game.solution[i];
  if (selected === -1 || !wrong(selected)) {
    const open = cells.map((_, i) => i).filter(wrong);
    selected = open[Math.floor(Math.random() * open.length)];
  }
  remember();
  place(selected, game.solution[selected]);
  game.hints++;
  message = `这一格是 ${game.solution[selected]}`;
  finishMove();
}

function finishMove() {
  if (game.values.every(Boolean)) {
    if (Sudoku.conflicts(game.values).size) message = '快完成了，红色的数字有重复';
    else win();
  }
  save();
  render();
}

function win() {
  game.done = true;
  message = '';
  const isBest = game.id ? recordBank() : recordRandom();
  let text = `${title()}，用时 ${formatTime(game.seconds)}`;
  if (game.hints) text += `，提示 ${game.hints} 次`;
  else if (isBest) text += '，最好成绩！';
  $('dialog-title').textContent = '恭喜，完成了！';
  $('dialog-text').textContent = text;
  $('next').textContent = game.id ? '下一题' : '再来一题';
  $('next').hidden = Boolean(game.id) && !nextInBank(game.level, game.id);
  $('dialog').hidden = false;
}

// Best times only count games finished without hints.
function recordBank() {
  const solved = progress();
  const previous = solved[game.id]?.best ?? null;
  const isBest = !game.hints && (previous === null || game.seconds < previous);
  solved[game.id] = { best: isBest ? game.seconds : previous };
  store(PROGRESS_KEY, solved);
  return isBest;
}

function recordRandom() {
  const best = load(BEST_KEY) || {};
  const previous = best[game.level] ?? null;
  const isBest = !game.hints && (previous === null || game.seconds < previous);
  if (isBest) store(BEST_KEY, { ...best, [game.level]: game.seconds });
  return isBest;
}

function openPicker(level) {
  $('dialog').hidden = true;
  $('picker').hidden = false;
  renderPicker(level);
  $('list').querySelector('.current')?.scrollIntoView({ block: 'center' });
}

function renderPicker(level) {
  pickerLevel = level;
  const list = bank(level);
  const solved = progress();
  const next = nextInBank(level);
  const solvedCount = list.filter((p) => solved[p.id]).length;

  document.querySelectorAll('[data-level]').forEach((tab) => {
    tab.setAttribute('aria-pressed', tab.dataset.level === level);
  });
  let text = `已完成 ${solvedCount} / ${list.length} 题`;
  if (inProgress()) text += `。${title()}还没做完，选别的题会替换它`;
  $('picker-text').textContent = text;
  $('continue').textContent = next ? `继续：第 ${numberOf(next.id)} 题` : '这个难度全部完成了';
  $('continue').disabled = !next;

  $('list').scrollTop = 0;
  $('list').replaceChildren(
    ...list.map((entry) => {
      const item = document.createElement('button');
      const note = document.createElement('small');
      const current = inProgress() && game.id === entry.id;
      const record = solved[entry.id];
      item.className = 'item';
      item.classList.toggle('solved', Boolean(record));
      item.classList.toggle('current', current);
      if (current) note.textContent = '进行中';
      else if (record) note.textContent = record.best === null ? '✓' : `✓ ${formatTime(record.best)}`;
      item.append(String(numberOf(entry.id)), note);
      item.addEventListener('click', () => startBank(level, entry));
      return item;
    })
  );
}

function render() {
  if (!game) return;
  const bad = Sudoku.conflicts(game.values);
  const digit = selected === -1 ? 0 : game.values[selected];
  const peers = new Set(selected === -1 ? [] : Sudoku.PEERS[selected]);

  cells.forEach((cell, i) => {
    const value = game.values[i];
    cell.classList.toggle('given', Boolean(game.puzzle[i]));
    cell.classList.toggle('peer', peers.has(i));
    cell.classList.toggle('same', Boolean(digit) && value === digit);
    cell.classList.toggle('selected', i === selected);
    cell.classList.toggle('bad', bad.has(i));
    cell.textContent = value || '';
    if (!value && game.notes[i]) {
      const marks = document.createElement('span');
      marks.className = 'marks';
      for (let d = 1; d <= 9; d++) {
        const mark = document.createElement('span');
        mark.textContent = game.notes[i] & (1 << d) ? d : '';
        marks.append(mark);
      }
      cell.append(marks);
    }
    cell.setAttribute('aria-label', `第${Math.floor(i / 9) + 1}行第${(i % 9) + 1}列，${value || '空'}`);
  });

  keys.forEach((key, n) => {
    const left = Math.max(0, 9 - game.values.filter((v) => v === n + 1).length);
    const count = document.createElement('small');
    count.textContent = left ? `剩${left}` : '完成';
    key.replaceChildren(String(n + 1), count);
    key.classList.toggle('done', !left);
  });

  $('notes').textContent = noteMode ? '笔记：开' : '笔记：关';
  $('notes').setAttribute('aria-pressed', noteMode);
  $('level').textContent = title();
  $('time').textContent = formatTime(game.seconds);
  $('message').textContent = message;
}

$('undo').addEventListener('click', undo);
$('erase').addEventListener('click', erase);
$('hint').addEventListener('click', hint);
$('notes').addEventListener('click', () => {
  noteMode = !noteMode;
  message = noteMode ? '现在写的是小数字笔记' : '';
  render();
});
$('new').addEventListener('click', () => openPicker(game.level));
$('guide').addEventListener('click', () => {
  save();
  location.href = 'guide.html';
});
$('choose').addEventListener('click', () => openPicker(game.level));
$('back').addEventListener('click', closeAll);
$('next').addEventListener('click', () => {
  if (game.id) startBank(game.level, nextInBank(game.level, game.id));
  else startRandom(game.level);
});
$('continue').addEventListener('click', () => startBank(pickerLevel, nextInBank(pickerLevel)));
$('random').addEventListener('click', () => startRandom(pickerLevel));
document.querySelectorAll('[data-level]').forEach((tab) => {
  tab.addEventListener('click', () => renderPicker(tab.dataset.level));
});

document.addEventListener('keydown', (event) => {
  if (!$('dialog').hidden || !$('picker').hidden) return;
  if (event.key >= '1' && event.key <= '9') enter(Number(event.key));
  else if (event.key === 'Backspace' || event.key === 'Delete') erase();
});

setInterval(() => {
  if (!game || game.done || document.hidden || !$('dialog').hidden || !$('picker').hidden) return;
  game.seconds++;
  $('time').textContent = formatTime(game.seconds);
  if (game.seconds % 5 === 0) save();
}, 1000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game) save();
});

game = load(SAVE_KEY);
if (game) render();
else startBank('easy', nextInBank('easy') || bank('easy')[0]);

// Offline support (PWA) and persistent storage so progress is not evicted.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
  navigator.storage?.persist?.().catch(() => {});
}
