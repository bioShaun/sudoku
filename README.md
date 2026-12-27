# 数独

给爸妈在平板上玩的数独小游戏。纯静态页面（HTML / CSS / JS），无后端、无外部依赖，支持添加到主屏幕并离线游玩。

在线地址：<https://bioShaun.github.io/sudoku/>

## 平板使用

1. 用平板自带浏览器打开上面的地址（iPad 用 Safari，安卓平板用 Chrome，不要在微信里打开）。
2. 点「分享 / 菜单」→「添加到主屏幕」。
3. 之后从桌面上的「数独」图标进入，全屏显示，断网也能玩。

> 成绩和进度保存在浏览器本地，按网址隔离。换网址或清除浏览器数据会丢失进度。

## 本地预览

```sh
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 部署

推送到 `main` 分支后，GitHub Pages 会自动发布（仓库 Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`）。

## 加题

```sh
node add-puzzles.js generate easy 50        # 自动生成 50 题（easy / medium / hard）
node add-puzzles.js import medium 题目.txt   # 导入，每行 81 位，0 或 . 表示空格
```

脚本会校验题目，并自动把 `sw.js` 里的 `VERSION` 加一。题目编号只增不改，不要删除或重排已有的题。

## 更新注意事项

`sw.js` 会把所有游戏文件缓存到本地，**手动修改 `*.html`、`*.css`、`*.js` 或图标后，都要把 `sw.js` 里的 `VERSION` 加一**再推送，否则已经装到平板上的旧版本不会更新（用 `add-puzzles.js` 加题时会自动处理）。平板联网后打开两次（第一次拉取新版，第二次生效）即可。

## 文件

- `index.html` / `style.css` / `app.js` — 界面与交互
- `guide.html` / `guide.css` / `guide.js` — 攻略页
- `sudoku.js` — 数独解题、出题、校验
- `puzzles.js` — 题库（由 `add-puzzles.js` 生成）
- `manifest.webmanifest` / `sw.js` / `icons/` — PWA：图标、全屏启动、离线缓存
