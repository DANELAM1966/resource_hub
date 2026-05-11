# Resource Hub — 维护操作指南

## 快速开始

已上线 GitHub Pages 后，日常维护只需两步：

```bash
# 1. 编辑数据 → 跑一键维护 → 推送
node scripts/maintain.js && git add -A && git commit -m "更新: 网站维护" && git push
```

## 三个维护脚本

### 1. 数据同步 `node scripts/sync.js`

保持 `data/links.json` 和 `data/data.js` 内容一致。

| 命令 | 作用 |
|------|------|
| `node scripts/sync.js` | 从 links.json 生成 data.js（常用） |
| `node scripts/sync.js --reverse` | 从 data.js 生成 links.json |
| `node scripts/sync.js --validate` | 仅校验数据格式，不做同步 |

**典型工作流**：直接编辑 `data/links.json` → 运行 `node scripts/sync.js` → 自动生成 `data/data.js`

### 2. 死链检测 `node scripts/check_links.js`

自动检测所有网站的链接是否存活。

| 命令 | 作用 |
|------|------|
| `node scripts/check_links.js` | 检测全部 62 个链接 |
| `node scripts/check_links.js --timeout 5` | 自定义超时 5 秒（默认 10 秒） |
| `node scripts/check_links.js --concurrency 3` | 降低并发（默认 5，防止被限流） |
| `node scripts/check_links.js --json` | 输出 JSON 格式（方便对接 CI） |

**检测结果说明**：

| 状态 | 含义 | 处理方式 |
|------|------|---------|
| ✅ OK | 链接正常 | 无需处理 |
| ❌ DEAD | 链接失效（4xx/5xx） | 更新或删除该链接 |
| ⏱ TIMEOUT | 超时（>10s 无响应） | 可能被墙或服务器慢，手动验证 |
| ⚡ ERROR | 连接错误（DNS/SSL 等） | 检查 URL 是否正确 |

> **注意**：TIMEOUT 不代表链接一定死了——可能只是你当前网络环境无法访问（如 Google、OpenAI 等在国内被墙）。建议手动打开确认后再决定是否移除。

### 3. 一键维护 `node scripts/maintain.js`

自动按顺序执行：**数据同步 → 死链检测**

| 命令 | 作用 |
|------|------|
| `node scripts/maintain.js` | 完整流程（最常用） |
| `node scripts/maintain.js --check-only` | 仅死链检测 |
| `node scripts/maintain.js --sync-only` | 仅数据同步 |

## 日常更新操作流程

### 新增一个网站

1. 打开 `data/links.json`
2. 在对应分类的 `links` 数组中添加：
```json
{
  "name": "新网站名",
  "url": "https://www.example.com",
  "domain": "www.example.com",
  "description": "简短描述，20-40字",
  "tags": ["标签1", "标签2"]
}
```

3. 运行 `node scripts/sync.js`
4. 双击 `index.html` 验证页面显示正常
5. `git add -A && git commit -m "新增: 添加XXX网站" && git push`

### 删除/修改一个网站

1. 打开 `data/links.json`，找到对应条目
2. 修改或删除
3. 运行 `node scripts/sync.js`
4. 验证 → 提交 → 推送

### 定期死链检查（建议每周一次）

```bash
node scripts/check_links.js
```

根据输出结果处理失效链接，然后同步 + 推送。

### 完整维护流程（推荐）

```bash
# 编辑 data/links.json 后执行：
node scripts/maintain.js

# 确认无误后推送：
git add -A
git commit -m "维护: 更新链接数据"
git push
```

## 数据结构规范

每条链接需包含以下字段：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | string | ✅ | 网站名称 |
| `url` | string | ✅ | 完整 URL（含 https://） |
| `domain` | string | ✅ | 纯域名（不含协议和路径） |
| `description` | string | ✅ | 简短描述（20-40字） |
| `tags` | string[] | ✅ | 标签数组 |
| `logo` | string | 可选 | 手动指定 logo URL，设为 `""` 则跳过自动获取只用字母头像 |

## 目录结构

```
resource_hub/
├── index.html              # 网站入口
├── css/style.css           # 样式
├── js/
│   ├── app.js              # 主逻辑（渲染卡片、加载图标）
│   ├── search.js           # 客户端搜索
│   └── theme.js            # 暗色模式
├── data/
│   ├── links.json          # 数据源（编辑这个）
│   └── data.js             # JS 数据（由 sync.js 自动生成）
├── scripts/
│   ├── maintain.js         # 一键维护
│   ├── sync.js             # 数据同步
│   └── check_links.js      # 死链检测
└── MAINTENANCE.md          # 本文档
```

## 常见问题

**Q: 为什么需要同时维护 links.json 和 data.js？**

A: `data.js` 通过 `<script src>` 直接加载到浏览器（避免 `file://` 协议 CORS 问题），`links.json` 是纯 JSON 方便脚本处理。`sync.js` 会自动保持两者一致，你只需编辑 `links.json`。

**Q: 死链检测脚本需要安装什么依赖？**

A: 无需安装任何依赖，三个脚本都只使用 Node.js 内置模块。确保已安装 Node.js（版本 12+）即可。

**Q: 如何添加新的分类？**

A: 在 `data/links.json` 的 `categories` 数组中添加：
```json
{
  "id": "new-category",
  "name": "新分类名",
  "icon": "🆕",
  "links": [...]
}
```
然后运行 `node scripts/sync.js` 同步。

**Q: 如何让某个网站不显示 logo 图？**

A: 在链接数据中添加 `"logo": ""`，该卡片将只显示首字母头像，不会尝试获取 favicon。