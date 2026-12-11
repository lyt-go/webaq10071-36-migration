# 加载时序图

登记页面加载时序剖面，记录首次加载至交互就绪的完整资源序列。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 加载序列 | `timeline` | 加载序列 | 页面路径、起始时刻、就绪时刻 |
| DNS解析 | `dns` | DNS解析 | 解析域名、解析耗时、返回地址 |
| TCP连接 | `tcp` | TCP连接 | 目标地址、握手耗时、复用标记 |
| TLS握手 | `ssl` | TLS握手 | 证书域名、协议版本、握手耗时 |
| 首字节时间 | `ttfb` | 首字节时间 | 请求URL、TTFB毫秒、服务响应 |
| 首次绘制 | `fcp` | 首次绘制 | 绘制元素、绘制时刻、屏幕占比 |
| 最大绘制 | `lcp` | 最大绘制 | 元素标签、呈现时刻、加载来源 |
| 首次输入 | `fid` | 首次输入 | 事件类型、输入延迟、处理耗时 |
| 交互就绪 | `tti` | 交互就绪 | 就绪时刻、长任务数、阻塞因素 |
| 慢资源 | `slow` | 慢资源 | 资源路径、加载耗时、阻塞影响 |
| 加载优先级 | `priority` | 加载优先级 | 资源路径、请求优先级、获取次序 |
| 阻塞清单 | `block` | 阻塞清单 | 阻塞资源、阻塞类型、阻塞时长 |
| 渲染阶段 | `render` | 渲染阶段 | 阶段名称、开始时刻、结束时刻 |
| 内存回收 | `gc` | 内存回收 | 回收类型、回收时刻、释放体积 |
| 事件处理 | `event` | 事件处理 | 事件类型、捕获时间、处理耗时 |
| 聚合分析 | `summary` | 聚合分析 | 页面路径、采样次数、中位耗时 |
| 阈值监控 | `threshold` | 阈值监控 | 指标名称、预设阈值、达标判定 |
| 导出报告 | `export` | 导出报告 | 报告格式、覆盖日期、生成时刻 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `load-timeline:entries` 这一项，或调用 `resetModule(模块)`。

## 版本目录：工作台与路线图册迁移（r1 / r2 / r3）

根地址下的生产入口已迁移到版本目录，相关状态独立持久化在浏览器
`localStorage` 的 `release-desk:v1` 键（与 `load-timeline:entries` 互不影响，
图册加载记录不会改写原有加载序列登记）。

| 地址 | 内容 |
| --- | --- |
| `/releases` | 版本目录工作台（Vue）：保留容量、发布人复查台、办理 r2 回退、r1 继续复核、访问与加载记录、版本资格凭据摘要 |
| `/releases/review/r1` | r1 旧发布的原剖面复核页：读取已留存的三段路线原记录 |
| `/releases/r1/`（`desk.html` 同页） | 原生产路线图册：r1 制品已因「最多两套完整制品」容量策略淘汰，点击「查看沿线剖面」没有路线；「继续复核原剖面」读取原记录 |
| `/releases/r2/` | 上一个版本图册，完整制品在位，剖面可正常读取，回退可在 `/releases` 办理 |
| `/releases/r3/` | 当前新版本图册，工作台与图册均可办理；打开登记为「新访问」，加载记录只归属 r3，跨版本加载记录恒为 0 |
| `/desk.html` | 旧根地址，自动跳转到 `/releases/r1/` |
| `/export` | 导出报告模块顶部新增「版本资格凭据 · r3 发布留存」面板：r1/r2/r3 凭据、两个结果（r1 等待访问不可办理 / r2 回退可办理并可实际办理）、旧打开与新访问分组、跨版本计数，可导出 JSON / Markdown 报告 |
| `/timeline?bookmark=TIME-0001&release=rN` | 图册「加载序列书签」入口，定位并高亮原有登记 TIME-0001；工作台侧边栏「加载序列」是另一处入口，两者核对同一份已保存数据 |

状态层有两份同契约实现：静态图册页使用 `frontend/public/releases/shared/release-store.js`
（并挂 `window.__RELEASE_DESK__`），Vue 工作台使用 `frontend/src/release/release-service.ts`；
两者读写同一个 `release-desk:v1`。`vite.config.ts` 中的 `releaseDirectoryUrls`
插件让不带尾斜杠的 `/releases/r1` 等干净地址在 dev 与 `vite preview` 下都能打开对应图册。

标准演练初始态：r3 已发布，保留 r2、r3 两套完整制品，r1 完整制品被淘汰；
r1 旧打开 `ACCESS-R1-OLD-001` 剖面等待中；r2 回退资格 `VQ-R2-PREVIOUS` 有效。
在 `/releases` 点「重置发布演练」可恢复该标准场景。
