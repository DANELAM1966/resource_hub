/**
 * 数据同步脚本：保持 data.js 和 links.json 一致
 *
 * 用法：
 *   node scripts/sync.js              # 从 links.json 生成 data.js
 *   node scripts/sync.js --reverse    # 从 data.js 生成 links.json
 *   node scripts/sync.js --validate   # 仅校验数据格式
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA_JS = path.join(ROOT, "data", "data.js");
const LINKS_JSON = path.join(ROOT, "data", "links.json");

const REQUIRED_SITE_FIELDS = ["name", "description", "updated"];
const REQUIRED_CAT_FIELDS = ["id", "name", "icon", "links"];
const REQUIRED_LINK_FIELDS = ["name", "url", "domain", "description", "tags"];

function log(msg) {
  console.log("  " + msg);
}
function warn(msg) {
  console.warn("  ⚠  " + msg);
}
function err(msg) {
  console.error("  ✗  " + msg);
}
function success(msg) {
  console.log("  ✓  " + msg);
}

function validateData(data) {
  var issues = 0;

  if (!data || typeof data !== "object") {
    err("数据为空或格式错误");
    return 999;
  }

  if (!data.site) {
    err("缺少 site 字段");
    issues++;
  } else {
    for (var i = 0; i < REQUIRED_SITE_FIELDS.length; i++) {
      if (!(REQUIRED_SITE_FIELDS[i] in data.site)) {
        err("site 缺少字段: " + REQUIRED_SITE_FIELDS[i]);
        issues++;
      }
    }
  }

  if (!Array.isArray(data.categories)) {
    err("categories 不是数组");
    return issues + 1;
  }

  var totalLinks = 0;
  var names = [];

  for (var c = 0; c < data.categories.length; c++) {
    var cat = data.categories[c];
    for (var j = 0; j < REQUIRED_CAT_FIELDS.length; j++) {
      if (!(REQUIRED_CAT_FIELDS[j] in cat)) {
        err("分类 [" + (cat.name || cat.id || "未知") + "] 缺少字段: " + REQUIRED_CAT_FIELDS[j]);
        issues++;
      }
    }

    if (!Array.isArray(cat.links)) {
      err("分类 [" + (cat.name || cat.id) + "] links 不是数组");
      issues++;
      continue;
    }

    for (var l = 0; l < cat.links.length; l++) {
      var link = cat.links[l];
      for (var k = 0; k < REQUIRED_LINK_FIELDS.length; k++) {
        if (!(REQUIRED_LINK_FIELDS[k] in link)) {
          err("[" + cat.name + "] " + (link.name || "未知") + " 缺少字段: " + REQUIRED_LINK_FIELDS[k]);
          issues++;
        }
      }

      if (link.url && (!link.url.startsWith("http://") && !link.url.startsWith("https://"))) {
        warn("[" + cat.name + "] " + link.name + " URL 格式异常: " + link.url);
        issues++;
      }

      if (link.domain && (link.domain.includes("://") || link.domain.includes("/"))) {
        warn("[" + cat.name + "] " + link.name + " domain 含协议或路径，应只保留域名");
        issues++;
      }

      names.push(link.name);
      totalLinks++;
    }
  }

  success("共 " + data.categories.length + " 个分类 · " + totalLinks + " 个链接");

  return issues;
}

function jsonToJs(jsonPath, jsPath) {
  console.log("\n📄 从 links.json → data.js");

  var raw;
  try {
    raw = fs.readFileSync(jsonPath, "utf8");
  } catch (e) {
    err("无法读取 " + jsonPath);
    console.error(e.message);
    return false;
  }

  var data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    err("links.json JSON 格式错误");
    console.error(e.message);
    return false;
  }

  console.log("  校验数据...");
  var issues = validateData(data);
  if (issues > 0) {
    err("发现 " + issues + " 个问题，请修复后再同步");
    return false;
  }

  var js = "SITE_DATA = " + JSON.stringify(data, null, 2) + ";\n";
  try {
    fs.writeFileSync(jsPath, js, "utf8");
  } catch (e) {
    err("无法写入 " + jsPath);
    console.error(e.message);
    return false;
  }

  success("已生成 data/data.js");
  return true;
}

function jsToJson(jsPath, jsonPath) {
  console.log("\n📄 从 data.js → links.json");

  var raw;
  try {
    raw = fs.readFileSync(jsPath, "utf8");
  } catch (e) {
    err("无法读取 " + jsPath);
    console.error(e.message);
    return false;
  }

  var prefix = "SITE_DATA = ";
  var idx = raw.indexOf(prefix);
  if (idx === -1) {
    err("data.js 格式错误：未找到 SITE_DATA = ");
    return false;
  }

  var jsonStr = raw.substring(idx + prefix.length).trim();
  if (jsonStr.endsWith(";")) {
    jsonStr = jsonStr.substring(0, jsonStr.length - 1);
  }

  var data;
  try {
    data = JSON.parse(jsonStr);
  } catch (e) {
    err("data.js 数据部分 JSON 格式错误");
    console.error(e.message);
    return false;
  }

  console.log("  校验数据...");
  var issues = validateData(data);
  if (issues > 0) {
    err("发现 " + issues + " 个问题，请修复后再同步");
    return false;
  }

  var pretty = JSON.stringify(data, null, 2) + "\n";
  try {
    fs.writeFileSync(jsonPath, pretty, "utf8");
  } catch (e) {
    err("无法写入 " + jsonPath);
    console.error(e.message);
    return false;
  }

  success("已生成 data/links.json");
  return true;
}

var arg = process.argv[2] || "";

console.log("🔄 Resource Hub — 数据同步");
console.log("=" .repeat(40));

if (arg === "--reverse") {
  jsToJson(DATA_JS, LINKS_JSON);
} else if (arg === "--validate") {
  console.log("\n📄 校验 data/links.json ...");
  var raw;
  try {
    raw = fs.readFileSync(LINKS_JSON, "utf8");
  } catch (e) {
    err("无法读取 links.json");
    process.exit(1);
  }
  var data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    err("JSON 格式错误");
    process.exit(1);
  }
  var issues = validateData(data);
  if (issues === 0) {
    success("\n数据校验通过，格式无异常");
  } else {
    err("\n发现 " + issues + " 个问题");
    process.exit(1);
  }
} else {
  jsonToJs(LINKS_JSON, DATA_JS);
}

console.log("");