# cute-gomoku

React 19 + Vite + TypeScript + TailwindCSS 3 + Less 4 五子棋应用。

## 约定

- `src/core` 放纯规则与 AI（不依赖 React / 浏览器）；`src/workers` 跑 AI Worker；`src/components` 只做展示。
- 样式：Tailwind 写布局，Less（`src/styles/variables.less`、`app.less`）写按钮/卡片/动效；颜色使用变量。
- 本地存储键：`cute-gomoku:settings`、`cute-gomoku:profile`、`cute-gomoku:onboarded`。
- 测试：`npm run typecheck`、`npm run build`、`npm run test:gomoku`。无测试框架，关键规则用脚本回归。
- Commit message 英文 `<type>(<scope>): <desc>`。
