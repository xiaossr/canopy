# 房间整理实验

这个目录保存二维中文交互实验的源代码和轻量模型代理。

- `src/`：Lit 页面、Motion 动画、SVG 房间与 Zod 校验。
- `worker/`：Groq 代理、有限动作验证和原子配额。
- `scripts/copy-to-website.mjs`：构建并将页面放入主站静态资源目录。
- `wrangler.jsonc`：独立 `room-agent` Worker 配置。

完整接入和 Cloudflare 自动部署步骤见 [部署说明](../../docs/room-experiment.md)。
