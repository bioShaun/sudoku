// 用法：
//   node add-puzzles.js generate easy 50        自动生成 50 题
//   node add-puzzles.js import medium 题目.txt   导入题目，每行 81 位，0 或 . 表示空格
// 编号只增不改：玩家的完成记录按编号保存，不要删除或重排 puzzles.js 里已有的题。
const fs = require('fs');
const path = require('path');
const Sudoku = require('./sudoku.js');

const FILE = path.join(__dirname, 'puzzles.js');
const SW_FILE = path.join(__dirname, 'sw.js');
const PREFIX = { easy: 'E', medium: 'M', hard: 'H' };

const [mode, level, arg] = process.argv.slice(2);
const count = Number(arg);
if (
  !Object.hasOwn(PREFIX, level) ||
  !arg ||
  !['generate', 'import'].includes(mode) ||
  (mode === 'generate' && !(Number.isInteger(count) && count > 0))
) {
  console.error('用法：node add-puzzles.js generate|import easy|medium|hard 数量|文件');
  process.exit(1);
}

const puzzles = fs.existsSync(FILE) ? require(FILE) : [];
const known = new Set(puzzles.map((p) => p.puzzle));
let last = Math.max(0, ...puzzles.filter((p) => p.id[0] === PREFIX[level]).map((p) => Number(p.id.slice(1))));
let added = 0;

function problem(text) {
  if (!/^[0-9]{81}$/.test(text)) return '不是 81 位数字';
  if (known.has(text)) return '题库里已有这题';
  const board = Sudoku.parse(text);
  if (board.every(Boolean)) return '没有空格';
  if (Sudoku.conflicts(board).size) return '题目里有重复数字';
  const solutions = Sudoku.countSolutions(board);
  if (solutions !== 1) return solutions ? '不止一个解' : '无解';
  return '';
}

function add(text) {
  known.add(text);
  puzzles.push({ id: PREFIX[level] + String(++last).padStart(3, '0'), puzzle: text });
  added++;
}

if (mode === 'generate') {
  while (added < count) {
    const text = Sudoku.generate(level).puzzle.join('');
    if (!problem(text)) add(text);
  }
} else {
  fs.readFileSync(arg, 'utf8').split(/\r?\n/).forEach((line, n) => {
    const text = line.replace(/\s/g, '').replace(/\./g, '0');
    if (!text) return;
    const reason = problem(text);
    if (reason) console.log(`第 ${n + 1} 行跳过：${reason}`);
    else add(text);
  });
}

if (added) {
  // 平板按 VERSION 判断是否有新版，加题后必须更新。
  const sw = fs.readFileSync(SW_FILE, 'utf8');
  const version = sw.match(/const VERSION = 'v(\d+)'/);
  if (!version) {
    console.error('sw.js 里找不到 VERSION，没有写入任何题目');
    process.exit(1);
  }
  const next = `v${Number(version[1]) + 1}`;
  fs.writeFileSync(SW_FILE, sw.replace(version[0], `const VERSION = '${next}'`));
  console.log(`离线缓存版本更新为 ${next}`);

  const lines = puzzles.map((p) => `  { id: '${p.id}', puzzle: '${p.puzzle}' },`);
  fs.writeFileSync(
    FILE,
    `const PUZZLES = [\n${lines.join('\n')}\n];\n\nif (typeof module !== 'undefined') module.exports = PUZZLES;\n`
  );
}
console.log(`新增 ${added} 题，题库共 ${puzzles.length} 题`);
