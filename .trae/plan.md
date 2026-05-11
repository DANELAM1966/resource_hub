# Resource Hub - 资源整合导航网站 项目计划

## 一、需求分析与关键问题解答

### Q1: 纯静态网页能否实现资源导航网站？

**完全可以。** hao123 本质上就是一个超链接聚合页，纯 HTML + CSS + JS 就能实现。

| 对比维度 | 纯静态方案 | 动态方案（后端） |
|---------|-----------|----------------|
| 核心功能（链接导航） | ✅ 完美支持 | ✅ 支持 |
| 分类展示 | ✅ CSS/JS 实现 | ✅ 后端渲染 |
| 搜索功能 | ✅ 客户端 JS 搜索 | ✅ 后端搜索 |
| 响应式布局 | ✅ CSS 实现 | ✅ 需额外开发 |
| 部署成本 | ✅ GitHub Pages 免费 | ❌ 需服务器 |
| 维护成本 | ✅ 极低 | ❌ 需运维 |
| 访问速度 | ✅ CDN 极快 | ❌ 依赖服务器性能 |
| SEO | ✅ 预渲染 HTML | ✅ SSR 支持 |

**结论：纯静态方案对于资源导航网站完全够用，且是性价比最高的方案。**

### Q2: 静态网站能否点击跳转？

**当然可以。** 这是 HTML 最基础的能力：

```html
<a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer">
  ChatGPT
</a>
```

- `target="_blank"` 在新标签页打开
- `rel="noopener noreferrer"` 防止安全漏洞
- 可以添加 `data-*` 属性追踪点击次数（通过第三方统计如 Google Analytics）

### Q3: 如何靠广告赚钱？

变现路径分三阶段：

| 阶段 | 策略 | 条件 | 预期收益 |
|------|------|------|---------|
| **起步期** | 专注内容质量，积累用户 | 日活 < 100 | 0 |
| **成长期** | Google AdSense 接入 | 日活 > 100，内容合规 | 少量 |
| **成熟期** | AdSense + 联盟推广 + 直客广告 | 日活 > 1000 | 稳定收入 |

**具体变现方式：**

1. **Google AdSense**（最主流）
   - 在页面中嵌入广告单元（顶部横幅、侧边栏、列表间隙）
   - 按 CPC（点击付费）或 CPM（千次展示付费）结算
   - 申请条件：网站内容原创、有一定访问量、符合政策

2. **联盟营销（Affiliate）**
   - 推广 AI 工具、VPN、云服务等有联盟计划的平台
   - 通过专属链接赚取佣金

3. **直客广告位**
   - 流量起来后，网站顶部/侧边栏可出售广告位
   - "广告合作请联系 xxx@gmail.com"

4. **捐赠/赞助**
   - 在页脚放 "Buy Me a Coffee" 链接

**关键前置条件：流量。** 所以初期重心是 SEO + 内容质量，不是广告。

### Q4: 静态网页如何更新内容？（✅ 已实现）

更新流程设计：

```
编辑 data/links.json → node scripts/sync.js 同步 → node scripts/check_links.js 检测死链 → 本地验证 → Git Push → Pages 自动部署
```

**三种更新方式：**

1. **手动编辑 JSON + 一键脚本**
   - 编辑 `data/links.json`，运行 `node scripts/sync.js` 自动生成 `data/data.js`
   - 运行 `node scripts/check_links.js` 自动检测所有链接是否存活
   - 或运行 `node scripts/maintain.js` 一键完成同步+检测
   - 详见 [`MAINTENANCE.md`](../MAINTENANCE.md)

2. **本地脚本辅助**
   - `node scripts/sync.js` — JSON ↔ JS 数据同步，含格式校验
   - `node scripts/check_links.js` — 死链检测（超时/DNS/HTTP状态全覆盖）
   - `node scripts/maintain.js` — 一键维护（同步+检测）

3. **GitHub Issues 接收反馈**
   - 用户可提 Issue 反馈失效链接或推荐新站点

**发布流程：**
```
node scripts/maintain.js
git add data/links.json data/data.js
git commit -m "维护: 更新链接数据"
git push origin main
# GitHub Pages 自动部署，1-3分钟生效
```

### Q5: 项目落地实施方案

**核心理念：数据驱动 + 组件化 + 零依赖**

- 所有链接数据存放在 `data/data.js` 中作为全局 JS 变量导出（`<script src>` 方式引入），无需 `fetch` 请求
- HTML 页面作为模板，JS 动态渲染分类和链接
- 不依赖任何框架/构建工具，减少维护负担
- 纯原生 HTML/CSS/JS，兼容性好，加载极快
- `data/links.json` 保留作为纯 JSON 副本，方便脚本处理或数据校验

---

## 二、技术架构

```
project/
├── index.html            # 唯一入口页面，SAP 结构
├── css/
│   └── style.css         # 全局样式（响应式 + 暗色模式）
├── js/
│   ├── app.js            # 主逻辑：读取 SITE_DATA、渲染页面
│   ├── search.js         # 客户端模糊搜索
│   └── theme.js          # 暗色/亮色模式切换
├── data/
│   ├── data.js           # 核心数据源（JS 全局变量，<script> 直接引入）
│   └── links.json        # JSON 副本（供脚本处理 / 校验）
├── scripts/
│   ├── maintain.js       # 一键维护（同步 + 死链检测）
│   ├── sync.js           # 数据同步（JSON ↔ JS）
│   └── check_links.js    # 死链检测
├── assets/               # 资源文件
├── MAINTENANCE.md        # 维护操作指南
└── README.md             # 项目说明 + 贡献指南
```

---

## 三、新需求补充

### 需求 A：卡片式导航 + 网站 Logo 配图

每个链接以卡片形式展示，卡片包含：

| 元素 | 来源 |
|------|------|
| **Logo 图标** | 通过 Google Favicon API 自动获取：`https://www.google.com/s2/favicons?domain=xxx.com&sz=64`，无需手动存储图片 |
| **网站名称** | JSON 数据中的 `name` 字段 |
| **简短描述** | JSON 数据中的 `description` 字段（20-40字） |
| **标签徽章** | JSON 数据中的 `tags` 数组 |
| **点击跳转** | `<a>` 标签包裹整张卡片 |

**Logo 获取策略（3 源并行竞速，首达即用）**：
- 无需手动存储任何图片，多个 URL 同时发起请求，谁先返回用谁
  1. `https://favicon.im/域名.png` — Favicon.im（Cloudflare 全球 CDN，国内可用）
  2. `https://域名/favicon.ico` — 目标站直连（国内站点最快）
  3. Google Favicon CDN（VPN 用户可用）
- 可选 `logo` 字段：在 JSON 数据中为任一站点点手动指定 logo 地址，跳过自动猜测直接使用
- 全部失败时兜底：首字母圆形头像（CSS 实现）

### 需求 B：简约但不简陋不廉价

这不需要额外 skill，通过以下设计原则实现：

- **字体层级**：大标题用字重 700+，正文用 400，颜色深浅区分层级
- **留白呼吸**：卡片间距 16-20px，分类区块间距 40-48px
- **微妙阴影**：卡片 hover 时阴影加深 + 上浮 2px，过渡动画 0.3s ease
- **色彩克制**：主色一个（蓝色系），辅色灰色系，强调色仅用于标签
- **圆角一致**：卡片 12px，按钮 8px，标签 20px
- **精致细节**：Logo 图片带圆角边框、hover 时轻微缩放、标签使用低饱和度背景色

---

## 四、数据结构设计（links.json）—— 更新版

```json
{
  "site": {
    "name": "Resource Hub",
    "description": "一站式优质资源导航 — 精选收录",
    "updated": "2026-05-10"
  },
  "categories": [
    {
      "id": "ai-tools",
      "name": "AI 工具",
      "icon": "🤖",
      "links": [
        {
          "name": "ChatGPT",
          "url": "https://chat.openai.com",
          "domain": "chat.openai.com",
          "description": "OpenAI 出品的旗舰级对话 AI，支持文本、图像与代码交互",
          "tags": ["对话AI", "免费+付费", "热门"]
        },
        {
          "name": "Claude",
          "url": "https://claude.ai",
          "domain": "claude.ai",
          "description": "Anthropic 推出的长文本对话模型，适合深度阅读与分析",
          "tags": ["对话AI", "长文本", "热门"]
        }
      ]
    },
    {
      "id": "bt-search",
      "name": "磁力搜索",
      "icon": "🧲",
      "links": [...]
    },
    {
      "id": "movies",
      "name": "影视资源",
      "icon": "🎬",
      "links": [...]
    },
    {
      "id": "anime",
      "name": "动漫资源",
      "icon": "🎌",
      "links": [...]
    },
    {
      "id": "books",
      "name": "书籍资源",
      "icon": "📚",
      "links": [...]
    },
    {
      "id": "tools",
      "name": "在线工具",
      "icon": "🔧",
      "links": [...]
    },
    {
      "id": "tests",
      "name": "各类测试",
      "icon": "🧪",
      "links": [...]
    }
  ]
}
```

**字段说明**：新增 `domain` 字段用于动态生成 favicon 图片 URL。

---

## 五、功能规划

### MVP（第一版，本次交付）

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 分类导航 | 顶部固定分类栏（sticky），点击平滑滚动到对应区块 | P0 |
| 卡片式链接 | 每张卡片含网站 Logo（自动获取）、名称、描述、标签，整卡可点击 | P0 |
| 搜索功能 | 全局模糊搜索（名称+描述+标签），实时过滤 | P0 |
| 响应式布局 | 手机/平板/桌面三端适配，卡片网格自适应列数 | P0 |
| 暗色模式 | 跟随系统偏好 + 手动切换按钮 | P0 |
| 网站 Logo | Google Favicon CDN 自动获取，失败时 fallback 首字母头像 | P0 |
| GitHub Pages | 开箱即用的部署配置 | P1 |
| Google Analytics | 预留统计代码位置 | P1 |

### 后续迭代

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 热门推荐 | 首页顶部展示热门链接 | P2 |
| 最近更新 | 展示新增/更新的链接 | P2 |
| AdSense 广告 | 接入广告单元 | P2 |
| 多语言 | 中/英文切换 | P3 |
| 用户提交 | GitHub Issue 模板提交新链接 | P3 |
| 死链检测 | 脚本自动检查链接有效性 | ✅ 已实现 |

---

## 六、UI/UX 设计 —— 简约高级感

### 整体风格定位

**关键词**：干净、克制、呼吸感、现代、可靠

参考风格：Notion 文档页 / Linear 官网 / Vercel 模板 — 都是简约但不廉价的路子。

### 色彩系统

| 用途 | 亮色模式 | 暗色模式 |
|------|---------|---------|
| 页面背景 | `#f8fafc` | `#0f172a` |
| 卡片背景 | `#ffffff` | `#1e293b` |
| 主文字 | `#1e293b` | `#f1f5f9` |
| 次要文字 | `#64748b` | `#94a3b8` |
| 主题色（按钮/链接） | `#3b82f6` | `#60a5fa` |
| 卡片边框 | `#e2e8f0` | `#334155` |
| 标签背景 | `#eff6ff` 蓝底浅字 | `#1e3a5f` |

### 字体

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```
通过 Google Fonts CDN 加载 Inter（仅 400 + 600 + 700 三个字重）。

### 布局方案

- **桌面端**：header 居中 1200px 最大宽 → 下分 grid 4列卡片
- **平板端**：grid 3列
- **移动端**：grid 2列 → 极窄屏 1列
- 分类标题左对齐，卡片网格在其下

### 卡片设计规范

```
┌──────────────────────────────┐
│  ┌────┐                      │
│  │Logo│  网站名称             │
│  └────┘  简短描述文字...      │
│           ┌──────┐ ┌────┐   │
│           │ 标签1 │ │标签2│   │
│           └──────┘ └────┘   │
└──────────────────────────────┘
```

- Logo：40x40px 圆角方块，带 1px 灰色边框
- 名称：14px 600 字重，主色文字
- 描述：12px 400 字重，次要色文字，最多两行截断
- 标签：10px 小胶囊徽章，主题色浅底
- 整卡 hover：上浮 4px + 阴影加深 + border 变主题色
- 卡片过渡：`all 0.25s cubic-bezier(0.4, 0, 0.2, 1)`

---

## 七、SEO 优化策略

| 策略 | 实现方式 |
|------|---------|
| 语义化 HTML | 使用 `<nav>`, `<main>`, `<article>`, `<header>` |
| Meta 标签 | title、description、keywords、og 标签 |
| 结构化数据 | JSON-LD 格式的 Schema.org 标记 |
| Sitemap | 生成 sitemap.xml（含所有分类页锚点） |
| 性能 | Pagespeed 评分目标 95+ |
| 外链建设 | 在 V2EX、知乎、GitHub 等平台分享 |

---

## 八、实施步骤

### Step 1: 项目初始化
- 创建项目目录结构
- 初始化 Git 仓库
- 创建 `index.html` 基础骨架

### Step 2: 数据层
- 设计并创建 `data/links.json`
- 填充初始数据（每类至少 5-8 个链接）

### Step 3: 样式层
- 编写 `css/style.css` 全局样式
- 实现响应式断点（Mobile: < 768px, Tablet: 768-1024px, Desktop: > 1024px）
- 实现暗色模式变量

### Step 4: 逻辑层
- `js/app.js`: 读取 JSON、渲染分类和卡片
- `js/search.js`: 实现客户端模糊搜索
- `js/theme.js`: 暗色/亮色模式切换

### Step 5: SEO & 统计
- 完善 Meta 标签、结构化数据
- 接入 Google Analytics

### Step 6: 部署
- 推送至 GitHub
- 配置 GitHub Pages
- 绑定自定义域名（可选）

---

## 九、后续更新机制

更新一个链接：
1. 编辑 `data/links.json`
2. 运行 `node scripts/sync.js`（自动同步到 `data/data.js`）
3. 双击 `index.html` 本地验证
4. `git commit -m "更新: xxx"` 并 `git push`

定期死链检测：
```bash
node scripts/check_links.js          # 检测所有链接
node scripts/maintain.js             # 一键同步+检测
```

维护者操作成本极低。未来可扩展为通过 GitHub Issue 接收用户提交的链接，半自动化合并。

---

## 十、风险与注意事项

| 风险 | 应对 |
|------|------|
| 部分链接涉及版权灰色地带 | 网站本身仅提供链接索引，不存储内容；在页脚添加免责声明 |
| GitHub Pages 对商业用途限制 | 个人导航站属于合理使用范围；若流量极大可迁移至 Cloudflare Pages / Vercel |
| 链接失效 | 定期运行 `node scripts/check_links.js` 检测死链；接收用户反馈 |
| 竞争激烈（已有很多导航站） | 差异化：专注于高质量筛选 + 简洁体验 + 长期维护 |

---

## 十一、开发规范

### 关键原则：每次修改后必须本地测试验证

<font color="red">**每次对项目做出任何修改（HTML / CSS / JS / 数据），必须在本地浏览器中打开 `index.html` 测试通过后，才能视为完成。**</font>

**测试清单：**

| 检查项 | 验证方法 |
|--------|---------|
| 页面正常渲染 | 打开 `index.html`，卡片全部显示，无报错 |
| 分类导航 | 点击分类标签，平滑滚动到对应区块 |
| 卡片链接 | 点击卡片在新标签页打开目标网站 |
| Logo 加载 | 每张卡片左侧显示网站 logo，损坏时显示首字母 |
| 搜索功能 | 输入关键词过滤卡片，清空恢复全部 |
| 暗色模式 | 点击月亮/太阳图标切换，刷新后保持 |
| 响应式布局 | 缩放浏览器窗口，卡片列数自适应变化 |
| 控制台无报错 | F12 → Console 无红色的错误信息 |

### 数据更新流程（内建自检）

```bash
# 1. 编辑数据（同时修改 data/data.js 和 data/links.json 保持同步）
# 2. 本地打开 index.html 验证无误
# 3. git commit & push
```

---

## 十二、总结

这是一个 **低成本、高可行性** 的项目：
- **零服务器成本**：GitHub Pages 免费托管
- **低维护成本**：编辑 JSON 即可更新
- **可扩展**：从纯导航 → 加广告 → 加社区 → 加工具
- **长尾价值**：SEO 积累后可持续带来流量

**下一步：确认计划后，我将开始实施 Step 1-6，交付一个完整可用的静态导航网站。**