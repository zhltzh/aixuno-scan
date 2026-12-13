/**
 * scan 站 token 迁移：
 * 1) :root 覆盖值转接 vendor token（同名变量删除由 vendor 接管）
 * 2) 散点色映射（语境化：浅色语境转 token，深色 hero/camera 语境保留）
 * 3) radius 16→12、渐变清理
 * 4) 追加 auto-dark 引入（站点覆盖已删，半切换风险解除）
 */
const fs = require("fs");
const path = require("path");
const P = path.join(__dirname, "..", "src", "style.css");
let c = fs.readFileSync(P, "utf8");
let applied = 0;
const miss = [];
function rep(from, to) {
  if (c.includes(from)) { c = c.split(from).join(to); applied++; }
  else miss.push(from.slice(0, 60));
}

// ---- 1) :root 块重写 ----
const oldRoot = `:root {
  --bg: #ffffff;
  --bg-soft: #f6f8fb;
  --hero-bg: #070b16;
  --card: #ffffff;
  --ink: #101522;
  --ink-soft: #5b6472;
  --line: #e6eaf1;
  --accent: #2f6bff;
  --accent-2: #8b5cf6;
  --accent-ink: #ffffff;
  --accent-soft: #eef3ff;
  --danger: #b42318;
  --danger-soft: #fef3f2;
  --radius: 16px;
  --shadow-sm: 0 1px 2px rgba(16, 24, 40, 0.05);
  --shadow: 0 1px 2px rgba(16, 24, 40, 0.05), 0 8px 24px rgba(16, 24, 40, 0.08);
  --shadow-lg: 0 24px 64px rgba(10, 15, 30, 0.18);
  --grad: linear-gradient(135deg, #2f6bff 0%, #8b5cf6 100%);
}`;
const newRoot = `/* Site tokens now alias the shared AIXUNO design system (vendor css above).
   Same-named variables (--ink/--accent/--danger...) are NOT redefined here:
   the vendor definitions govern and switch with light/dark. */
:root {
  --bg: var(--paper);
  --bg-soft: var(--surface);
  --card: var(--surface-raised);
  --hero-bg: #070b16; /* dark hero scene works on both themes */
  --radius: 12px;
  --shadow-sm: var(--shadow-sm);
  --shadow: var(--shadow-hover);
  --shadow-lg: var(--shadow-overlay);
  --grad: linear-gradient(135deg, var(--accent) 0%, var(--accent-strong) 100%);
}`;
rep(oldRoot, newRoot);

// ---- 2) auto-dark 引入（:root 覆盖删除后安全）----
rep(
  '@import url("./vendor/aixuno-ui.css");',
  '@import url("./vendor/aixuno-ui.css");\n@import url("./vendor/aixuno-ui-auto-dark.css");'
);

// ---- 3) 散点映射（浅色语境）----
rep("background: #fff;\n}", "background: var(--paper);\n}"); // .site-network
rep(".site-network .is-current {\n  color: #fff;", ".site-network .is-current {\n  color: var(--paper);");
rep(".site-net__mark {\n  color: #fff;", ".site-net__mark {\n  color: var(--paper);");
rep(".lang-btn.active {\n  color: #fff;", ".lang-btn.active {\n  color: var(--accent-contrast);");
rep(".chip input:checked + span {\n  color: #fff;", ".chip input:checked + span {\n  color: var(--accent-contrast);");
rep("background: linear-gradient(180deg, #f7f9fd 0%, #ffffff 100%);", "background: var(--surface);");
rep("background: #fff;\n  border", "background: var(--surface-raised);\n  border"); // eco-card 类白卡
// 灰阶
rep("color: #374151;", "color: var(--ink-soft);");
rep("background: #f7f9fd;", "background: var(--surface);");
rep("background: #fbfcfe;", "background: var(--surface);");
rep("background: #f0f2f5;", "background: var(--surface);");
rep("color: #a9b4d0;", "color: var(--muted);");
// accent 硬编码
rep("color: #2f6bff;", "color: var(--accent);");
rep("background: #2f6bff;", "background: var(--accent);");
rep("border-color: #2f6bff;", "border-color: var(--accent);");
// accent alpha → color-mix
rep("rgba(47, 107, 255, 0.28)", "color-mix(in srgb, var(--accent) 28%, transparent)");
rep("rgba(47, 107, 255, 0.35)", "color-mix(in srgb, var(--accent) 35%, transparent)");
rep("rgba(47, 107, 255, 0.16)", "color-mix(in srgb, var(--accent) 16%, transparent)");
rep("rgba(47,107,255,0.28)", "color-mix(in srgb, var(--accent) 28%, transparent)");
rep("rgba(47,107,255,0.35)", "color-mix(in srgb, var(--accent) 35%, transparent)");
rep("rgba(47,107,255,0.16)", "color-mix(in srgb, var(--accent) 16%, transparent)");
// 蓝紫副色统一
rep("#8b5cf6", "var(--accent-strong)");
rep("#6366f1", "var(--accent-strong)");
rep("#c9a8ff", "var(--accent-strong)");
rep("#c4d2ff", "var(--border)");
rep("#cdd8f5", "var(--border)");
// 绿色成功语义
rep("#0f6847", "var(--success)");
rep("#abefc6", "var(--success-soft)");
rep("rgba(74, 222, 128, 0.18)", "var(--success-soft)");

fs.writeFileSync(P, c);
console.log(`scan: ${applied} replaces applied, ${miss.length} missed`);
miss.forEach((m) => console.log("  MISS: " + m));
