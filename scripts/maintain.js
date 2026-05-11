/**
 * Resource Hub — 一键维护脚本
 *
 * 自动完成：同步数据 → 死链检测
 *
 * 用法：
 *   node scripts/maintain.js              # 完整流程：同步 + 检测
 *   node scripts/maintain.js --check-only  # 仅死链检测
 *   node scripts/maintain.js --sync-only   # 仅数据同步
 */

const { execSync } = require("child_process");
const path = require("path");

var ROOT = path.join(__dirname, "..");
var SYNC_SCRIPT = path.join(__dirname, "sync.js");
var CHECK_SCRIPT = path.join(__dirname, "check_links.js");

var args = process.argv.slice(2);
var checkOnly = args.indexOf("--check-only") !== -1;
var syncOnly = args.indexOf("--sync-only") !== -1;

console.log("🛠  Resource Hub — 一键维护");
console.log("=" .repeat(50));
console.log("  时间: " + new Date().toISOString().replace("T", " ").substring(0, 19));
console.log("");

var hasError = false;

function run(cmd, label) {
  console.log("▶  " + label);
  console.log("=" .repeat(40));
  try {
    execSync(cmd, { cwd: ROOT, stdio: "inherit" });
    console.log("");
  } catch (e) {
    hasError = true;
    console.log("");
  }
}

if (!checkOnly && !syncOnly) {
  run("node " + SYNC_SCRIPT, "1/2  数据同步 (links.json → data.js)");
  run("node " + CHECK_SCRIPT, "2/2  死链检测");
} else if (checkOnly) {
  run("node " + CHECK_SCRIPT, "死链检测");
} else if (syncOnly) {
  run("node " + SYNC_SCRIPT, "数据同步 (links.json → data.js)");
}

if (hasError) {
  console.log("⚠  部分步骤存在问题，请查看上方输出");
  process.exit(1);
}

console.log("✅ 维护完成！");
console.log("");
console.log("下一步: git add -A && git commit -m \"更新: 网站数据维护\" && git push");