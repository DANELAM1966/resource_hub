/**
 * 死链检测脚本：检查数据中所有链接的可访问性
 *
 * 用法：
 *   node scripts/check_links.js                 # 检测所有链接
 *   node scripts/check_links.js --timeout 5     # 自定义超时（秒）
 *   node scripts/check_links.js --concurrency 3 # 自定义并发数
 *   node scripts/check_links.js --json          # 输出 JSON 格式报告
 *
 * 依赖：Node.js 内置模块（无需 npm install）
 */

const https = require("https");
const http = require("http");
const fs = require("fs");
const path = require("path");
const urlModule = require("url");

const ROOT = path.join(__dirname, "..");
const LINKS_JSON = path.join(ROOT, "data", "links.json");

var TIMEOUT_MS = 10000;
var CONCURRENCY = 5;
var MAX_REDIRECTS = 5;
var OUTPUT_JSON = false;
var REPORT_FILE = path.join(ROOT, "link-report.txt");

function parseArgs() {
  var args = process.argv.slice(2);
  for (var i = 0; i < args.length; i++) {
    if (args[i] === "--timeout" && args[i + 1]) {
      TIMEOUT_MS = parseInt(args[i + 1]) * 1000;
      i++;
    } else if (args[i] === "--concurrency" && args[i + 1]) {
      CONCURRENCY = parseInt(args[i + 1]);
      i++;
    } else if (args[i] === "--json") {
      OUTPUT_JSON = true;
    }
  }
}

function checkUrl(link, categoryName, retries) {
  retries = retries || 0;

  return new Promise(function(resolve) {
    var startTime = Date.now();
    var parsed;

    try {
      parsed = new urlModule.URL(link.url);
    } catch (e) {
      resolve({
        name: link.name,
        url: link.url,
        category: categoryName,
        status: "INVALID_URL",
        message: e.message,
        time: 0
      });
      return;
    }

    var mod = parsed.protocol === "https:" ? https : http;
    var options = {
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.pathname + parsed.search,
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ResourceHub-LinkChecker/1.0)",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
      },
      timeout: TIMEOUT_MS,
      rejectUnauthorized: false
    };

    var req = mod.request(options, function(res) {
      var elapsed = Date.now() - startTime;

      if (res.statusCode >= 200 && res.statusCode < 300) {
        res.resume();
        resolve({
          name: link.name,
          url: link.url,
          category: categoryName,
          status: "OK",
          code: res.statusCode,
          time: elapsed
        });
        return;
      }

      if ([301, 302, 303, 307, 308].indexOf(res.statusCode) !== -1) {
        if (retries >= MAX_REDIRECTS) {
          res.resume();
          resolve({
            name: link.name,
            url: link.url,
            category: categoryName,
            status: "TOO_MANY_REDIRECTS",
            code: res.statusCode,
            time: elapsed
          });
          return;
        }

        var location = res.headers.location;
        res.resume();

        if (location) {
          if (location.startsWith("/")) {
            location = parsed.protocol + "//" + parsed.hostname + location;
          }
          checkUrl({ name: link.name, url: location, domain: link.domain }, categoryName, retries + 1).then(resolve);
        } else {
          resolve({
            name: link.name,
            url: link.url,
            category: categoryName,
            status: "REDIRECT_NO_LOCATION",
            code: res.statusCode,
            time: elapsed
          });
        }
        return;
      }

      if (res.statusCode === 403 || res.statusCode === 401) {
        res.resume();
        resolve({
          name: link.name,
          url: link.url,
          category: categoryName,
          status: "OK",
          code: res.statusCode,
          time: elapsed,
          note: "资源存在但需要授权（403/401），视为可访问"
        });
        return;
      }

      res.resume();
      resolve({
        name: link.name,
        url: link.url,
        category: categoryName,
        status: "DEAD",
        code: res.statusCode,
        time: elapsed
      });
    });

    req.on("timeout", function() {
      req.destroy();
      var elapsed = Date.now() - startTime;
      resolve({
        name: link.name,
        url: link.url,
        category: categoryName,
        status: "TIMEOUT",
        message: "请求超时 (>" + (TIMEOUT_MS / 1000) + "s)，可能被墙或服务器响应慢",
        time: elapsed
      });
    });

    req.on("error", function(e) {
      var elapsed = Date.now() - startTime;
      resolve({
        name: link.name,
        url: link.url,
        category: categoryName,
        status: "ERROR",
        message: e.message,
        time: elapsed
      });
    });

    req.end();
  });
}

function loadData() {
  var raw;
  try {
    raw = fs.readFileSync(LINKS_JSON, "utf8");
  } catch (e) {
    console.error("无法读取 " + LINKS_JSON);
    process.exit(1);
  }

  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("JSON 格式错误: " + e.message);
    process.exit(1);
  }
}

function flattenLinks(data) {
  var links = [];
  for (var c = 0; c < data.categories.length; c++) {
    var cat = data.categories[c];
    for (var l = 0; l < cat.links.length; l++) {
      links.push({
        link: cat.links[l],
        category: cat.name
      });
    }
  }
  return links;
}

async function runQueue(items, worker, concurrency) {
  var results = [];
  var running = 0;
  var idx = 0;

  return new Promise(function(resolve) {
    function next() {
      while (running < concurrency && idx < items.length) {
        var i = idx++;
        running++;
        worker(items[i]).then(function(result) {
          results[i] = result;
          running--;
          next();
        });
      }
      if (running === 0 && idx >= items.length) {
        resolve(results);
      }
    }
    next();
  });
}

async function main() {
  parseArgs();

  console.log("🔗 Resource Hub — 死链检测");
  console.log("=" .repeat(50));
  console.log("  超时: " + (TIMEOUT_MS / 1000) + "s | 并发: " + CONCURRENCY);
  console.log("");

  var data = loadData();
  var flat = flattenLinks(data);

  console.log("  共 " + flat.length + " 个链接，开始检测...\n");

  var results = await runQueue(flat, function(item) {
    return checkUrl(item.link, item.category);
  }, CONCURRENCY);

  var ok = [];
  var dead = [];
  var timeout = [];
  var errors = [];

  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    if (r.status === "OK") ok.push(r);
    else if (r.status === "DEAD") dead.push(r);
    else if (r.status === "TIMEOUT") timeout.push(r);
    else errors.push(r);
  }

  var total = results.length;
  var livePct = total > 0 ? Math.round((ok.length / total) * 100) : 0;

  console.log("=" .repeat(50));
  console.log("📊 检测结果");
  console.log("=" .repeat(50));
  console.log("  ✅ 正常:  " + ok.length + " / " + total + " (" + livePct + "%)");
  console.log("  ❌ 失效:  " + dead.length + " / " + total);
  console.log("  ⏱  超时:  " + timeout.length + " / " + total);
  console.log("  ⚡ 错误:  " + errors.length + " / " + total);

  if (dead.length > 0) {
    console.log("\n--- 失效链接 ---");
    for (var d = 0; d < dead.length; d++) {
      console.log("  ❌ [" + dead[d].category + "] " + dead[d].name);
      console.log("     " + dead[d].url + "  (HTTP " + dead[d].code + ")");
    }
  }

  if (timeout.length > 0) {
    console.log("\n--- 超时 / 疑似被墙 ---");
    for (var t = 0; t < timeout.length; t++) {
      console.log("  ⏱  [" + timeout[t].category + "] " + timeout[t].name);
      console.log("     " + timeout[t].url);
    }
  }

  if (errors.length > 0) {
    console.log("\n--- 连接错误 ---");
    for (var e = 0; e < errors.length; e++) {
      console.log("  ⚡ [" + errors[e].category + "] " + errors[e].name);
      console.log("     " + errors[e].url + "  (" + errors[e].status + ": " + (errors[e].message || "") + ")");
    }
  }

  var totalDead = dead.length + timeout.length + errors.length;

  var report = "Resource Hub 死链检测报告\n" +
    "日期: " + new Date().toISOString().split("T")[0] + "\n" +
    "=" .repeat(50) + "\n" +
    "正常: " + ok.length + " / " + total + " (" + livePct + "%)\n" +
    "失效: " + dead.length + "\n" +
    "超时: " + timeout.length + "\n" +
    "错误: " + errors.length + "\n" +
    "\n共需处理: " + totalDead + " 个链接\n";

  fs.writeFileSync(REPORT_FILE, report, "utf8");
  console.log("\n📝 报告已保存: " + REPORT_FILE);

  if (OUTPUT_JSON) {
    console.log("\n--- JSON ---");
    console.log(JSON.stringify(results, null, 2));
  }

  if (totalDead > 0) {
    console.log("\n⚠  建议: 在 data/links.json 中修复上述 " + totalDead + " 个链接后，运行 node scripts/sync.js 同步到 data.js");
    process.exit(1);
  }
}

main().catch(function(e) {
  console.error("运行错误:", e.message);
  console.error(e.stack);
  process.exit(1);
});