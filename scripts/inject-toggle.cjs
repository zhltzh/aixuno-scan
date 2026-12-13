/**
 * scan 站：向所有含 lang-switch 的页面注入 theme-toggle（幂等）。
 * Toggle 样式与图标切换逻辑由 vendor aixuno-ui.css 提供。
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const TOGGLE = `<button class="theme-toggle" type="button" aria-label="Toggle dark mode" onclick="(function(){var e=document.documentElement,d=matchMedia('(prefers-color-scheme: dark)').matches,c=e.getAttribute('data-theme')||(d?'dark':'light'),n='dark'===c?'light':'dark';e.setAttribute('data-theme',n);try{localStorage.setItem('aixuno-theme',n)}catch(x){}})()"><svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg></button>
        `;

function walk(dir, cb) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "dist" || e.name === ".git") continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, cb);
    else if (e.isFile() && e.name.endsWith(".html")) cb(full);
  }
}

let injected = 0, skipped = 0, nolang = 0;
walk(ROOT, (file) => {
  let c = fs.readFileSync(file, "utf8");
  if (c.includes('class="theme-toggle"')) { skipped++; return; }
  const anchor = '<div class="lang-switch"';
  if (!c.includes(anchor)) { nolang++; return; }
  c = c.split(anchor).join(TOGGLE + anchor);
  fs.writeFileSync(file, c);
  injected++;
});
console.log(`theme-toggle: ${injected} injected, ${skipped} already-had, ${nolang} no-lang-switch`);
