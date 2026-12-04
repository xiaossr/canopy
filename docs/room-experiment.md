# 房间整理实验：接入与发布

## 页面位置

- 项目列表：`/projects`
- 项目介绍：`/projects/room-experiment`
- 完整实验：`/experiments/room/`（链接中的 `index.html` 会由 Pages 自动规范化）
- 实时状态：`/api/room/status`
- 提交指令：`/api/room/attempt`

实验保持独立的中文页面与二维 SVG 房间，不继承主站的背景动画或 CSS。介绍页沿用主站样式，提供“开始实验”；实验页提供“返回项目列表”。

## GitHub 与 Cloudflare Pages

网站仍然使用原有 GitHub 仓库 `xiaossr/canopy` 与 Pages 自动部署。

Pages 配置保持：

| 设置 | 值 |
| --- | --- |
| 根目录 | 仓库根目录 |
| 构建命令 | `npm run build` |
| 输出目录 | `out` |
| Node.js | 22.12 以上的受支持版本，建议 24 |

`npm ci` 通过标准的 `postinstall` 钩子，用锁定文件安装实验依赖。`npm run build` 只负责构建实验和 Next.js，不会在每次构建时重复安装。实验资源自动复制到 `public/experiments/room/`，随后进入 `out`；这些生成文件无需提交。

`public/_routes.json` 只让 `/api/room/*` 经过 Pages Functions，其余页面继续静态提供。仓库根目录的 `functions/api/room/[[path]].ts` 是很薄的内部转发层；不是 Next.js 的 API route，不改变静态导出模式。

尚未配置 Worker 时，网站也能部署：状态返回 `live: false`，自由输入不会得到伪造的回答，离线示例可正常播放。

## 一次性的实时服务配置

### 1. 部署免费的 Worker

在 Cloudflare 选择 Workers Free 计划，创建技术标识为 `room-agent` 的 Worker，连接**同一个 GitHub 仓库**。

| 设置 | 值 |
| --- | --- |
| 仓库 | `xiaossr/canopy` |
| 生产分支 | 与网站的生产分支一致，通常是 `main` |
| 根目录 | `experiments/room` |
| 构建命令 | `npm ci && npm run check && npm run build:worker` |
| 部署命令 | `npx wrangler deploy` |

配置文件是 `experiments/room/wrangler.jsonc`。它定义 SQLite-backed Durable Object 配额存储；Pages 本身不能创建这个对象，因此把模型代理与配额放在同一个 Worker 中。

`workers_dev: false` 使它不通过公共 workers.dev 地址提供服务。浏览器不直接请求这个 Worker，而是经主站同域接口与 Cloudflare 的内部服务绑定调用。

也可以先在本地 `experiments/room` 目录运行 `npm ci`、`npm run check`、`npm run build:worker`，再由自己登录 Cloudflare 后运行 `npx wrangler deploy`；后续再连接 Git 自动部署。

### 2. 添加两个运行时 secret

在 `room-agent` 的 **Settings → Variables and Secrets** 添加：

| 名称 | 内容 |
| --- | --- |
| `GROQ_API_KEY` | 你自己的 Groq 免费账户密钥 |
| `RATE_SECRET` | 至少三十二位的随机字符串 |

这是 **Worker 运行时 secret**，不是构建变量。不要放在 Pages 前端变量、`NEXT_PUBLIC_*`、`VITE_*`、GitHub 文件或聊天中。

使用 Groq Free 账户，不开启付费升级或自动付费回退。在 Groq 数据控制中开启零数据保留。上线前核实配置模型仍属于免费账户可用模型，且支持严格 JSON Schema。

### 3. 连接 Pages 与 Worker

在**现有网站的 Pages 项目**中：

1. 打开 Settings → Bindings。
2. 添加 **Service binding**。
3. Variable name 填 `ROOM_AGENT`。
4. Service 选择 `room-agent`。
5. 先为 Production 配置，再重新部署 Pages。

Preview 环境可以暂时不绑定，避免开发预览消耗正式额度。需要测试实时功能时再单独配置。项目保持同源，不需要配置通配跨域，也不需要访客账号。

完成一次配置后，后续推送同一仓库时：Pages 自动更新网站，Workers Builds 自动更新代理。首次部署时应先部署 Worker、配置绑定，再部署 Pages。

## 上线检查

1. 打开 `/projects`，能看到中文项目条目。
2. 进入介绍页，再点击“开始实验”；确认加载的是完整中文页面。
3. 打开 `/api/room/status`，应返回 `{"live":true}`。这只代表密钥及配额绑定存在，真实推理仍需下一步验证。
4. 输入“把纸团、空包装和果皮扔进垃圾桶，其余东西放到桌面或书架。”，确认正常完成，房间结果显示“已收拾妥当”。
5. 等待十五秒再测试有合理歧义的指令；确认显示“实时生成”，不显示“离线示例”。
6. 检查短期限流、请求失败、额度不足均显示中文提示，且不会偷偷重试或转用付费服务。
7. 确认页面刷新后历史清除。

## 免费额度与验证边界

每位访客有独立的十五秒冷却，不设置全站共享冷却或十分钟次数限制。限流响应会返回实际剩余秒数。不设置站内每日次数或令牌预留上限；实际可用量由 Groq 与 Cloudflare 的免费额度决定。供应商返回限流或额度不足时，显示中文提示，不重试或切换付费服务。

模型请求在十五秒内未完成就中止；浏览器等待最多十八秒，不自动重试。密钥、绑定或免费额度不足时降级到明确标注的离线演示。没有付费模型回退。平台本身达到免费计划上限时也会停止相应服务；不要为此开启付费升级。

Zod 和确定性逻辑验证有限物品、位置、容量与动作序列；自然语言原意由模型解释，程序不声称已经形式证明解释正确。模型被明确要求尊重所有显式约束，没有合理漏洞时正常完成。遇到含糊措辞时自行选择解释并执行，不请求澄清；只有真正矛盾或能力不支持时说明无法执行。房间结果按预设的整理预期单独计算，不能把模型自报的目标满足当作整理成功。该实验不进行强化学习训练。

指令和结果只在当前页面内存存在，不写入数据库、分析平台或正文日志。短期限流使用签名的匿名会话 Cookie，每日轮换标识，不读取或保存原始 IP；同一网络的不同浏览器互不占用冷却。关闭浏览器会话或清除 Cookie 会获得新身份；这不是防滥用的强身份验证，仍受供应商的免费额度限制。Groq 仍应单独开启零数据保留。字体目前从 Google Fonts 加载，失败时使用中文系统宋体。

## 本地检查

```sh
npm run build
npm run test --prefix experiments/room
```

构建完成后，可用 `experiments/room/node_modules/.bin/wrangler pages dev out` 模拟 Pages。没有 `ROOM_AGENT` 绑定时可验证离线降级和全部静态页面。

代理测试拦截模型请求，不消耗真实额度。当前尚未使用真实 Groq 密钥进行推理验收。

## 官方资料

- [Pages 服务绑定](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings)
- [Pages 与 Durable Objects](https://developers.cloudflare.com/pages/functions/bindings/#durable-objects)
- [Workers Git 自动构建](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Groq 免费额度](https://console.groq.com/docs/rate-limits)
- [Groq 数据控制](https://console.groq.com/docs/your-data)
