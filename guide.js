// 格子用“行列”表示，例如 '37' 是第 3 行第 7 列。
// notes 是笔记，blue 是线索格，result 是看答案后黄格剩下的数字。
// hideTarget 表示看答案前不标出黄格。
const EXAMPLES = {
  pointing: {
    size: 9,
    given: { 25: 5, 31: 9, 32: 2, 33: 6 },
    notes: { 17: '59' },
    answerNotes: { 11: '5', 12: '5', 13: '5' },
    answerBlue: ['11', '12', '13'],
    result: { 17: '9' },
  },
  claiming: {
    size: 9,
    given: { 51: 1, 52: 7, 53: 3, 56: 9, 48: 4 },
    notes: { 66: '46' },
    answerNotes: { 54: '4', 55: '4' },
    answerBlue: ['54', '55'],
    result: { 66: '6' },
  },
  pair: {
    size: 9,
    given: {},
    notes: { 32: '27', 34: '237', 36: '27', 38: '257' },
    blue: ['32', '36'],
    result: { 34: '3', 38: '5' },
  },
  hidden: {
    size: 3,
    given: { 11: 3, 23: 7, 32: 9 },
    notes: { 12: '1468', 13: '248', 21: '458', 22: '25', 31: '1256', 33: '248' },
    result: { 12: '16', 31: '16' },
    hideTarget: true,
  },
  triple: {
    size: 3,
    given: { 12: 1, 21: 7, 32: 3 },
    notes: { 11: '25', 22: '58', 33: '28', 13: '249', 23: '4569', 31: '68' },
    blue: ['11', '22', '33'],
    result: { 13: '49', 23: '469', 31: '6' },
  },
  xwing: {
    size: 9,
    given: {},
    notes: { 23: '7', 28: '7', 73: '7', 78: '7', 48: '67', 53: '27' },
    blue: ['23', '28', '73', '78'],
    result: { 48: '6', 53: '2' },
  },
  xywing: {
    size: 9,
    given: {},
    notes: { 22: '12', 28: '13', 62: '23', 68: '35' },
    blue: ['22', '28', '62'],
    result: { 68: '5' },
  },
  unique: {
    size: 9,
    given: {},
    notes: { 12: '38', 15: '38', 22: '38', 25: '368' },
    blue: ['12', '15', '22'],
    result: { 25: '6' },
  },
};

function draw(name, showAnswer) {
  const example = EXAMPLES[name];
  const { size, given, result } = example;
  const notes = { ...example.notes, ...(showAnswer && example.answerNotes) };
  const blue = [...(example.blue || []), ...((showAnswer && example.answerBlue) || [])];
  const board = document.querySelector(`[data-example="${name}"]`);
  board.classList.toggle('box', size === 3);
  board.style.gridTemplate = `repeat(${size}, minmax(0, 1fr)) / repeat(${size}, minmax(0, 1fr))`;
  board.replaceChildren();

  for (let r = 1; r <= size; r++) {
    for (let c = 1; c <= size; c++) {
      const key = `${r}${c}`;
      const cell = document.createElement('span');
      if (c === size) cell.classList.add('last-col');
      else if (c % 3 === 0) cell.classList.add('right');
      if (r === size) cell.classList.add('last-row');
      else if (r % 3 === 0) cell.classList.add('bottom');

      if (result[key] && (showAnswer || !example.hideTarget)) cell.classList.add('target');
      else if (blue.includes(key)) cell.classList.add('blue');

      const text = (showAnswer && result[key]) || notes[key];
      if (text) {
        const filled = showAnswer && result[key]?.length === 1;
        cell.classList.add(filled ? 'filled' : 'notes');
        cell.textContent = text;
      } else {
        cell.textContent = given[key] || '';
      }
      board.append(cell);
    }
  }
}

Object.keys(EXAMPLES).forEach((name) => draw(name, false));

document.querySelectorAll('[data-answer]').forEach((button) => {
  button.addEventListener('click', () => {
    const answer = button.nextElementSibling;
    answer.hidden = !answer.hidden;
    button.textContent = answer.hidden ? '看答案' : '收起答案';
    draw(button.dataset.answer, !answer.hidden);
  });
});
