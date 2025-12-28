# AI运势 (AI Fortune)

Next.js + TypeScript MVP that combines DeepSeek for八字排盘 and Gemini for解读。单页体验：填写生日 -> 生成排盘 -> 聊天问答。

## Features
- DeepSeek: 严格 JSON 排盘（四柱/大运/流年/强弱/十神/警告）。
- Gemini: 仅依据排盘 JSON 进行解读，遵守反宿命论语气与实用建议。
- Guardrails: Zod 校验、失败重试、time_unknown 处理、缓存（按出生信息与 session 绑定）。
- Prompts 版本化：`/prompts/*.txt`。

## Getting started
1. 安装依赖（需 Node 18+）
   ```bash
   npm install
   ```
2. 配置环境变量（`.env.local`）：
   ```bash
   DEEPSEEK_API_KEY=your_key
   GEMINI_API_KEY=your_key
   # 可选：覆盖模型
   # DEEPSEEK_MODEL=deepseek-chat
   # GEMINI_MODEL=gemini-1.5-flash
   ```
3. 开发模式
   ```bash
   npm run dev
   ```
4. 生产构建
   ```bash
   npm run build
   npm start
   ```

## API surface
- `POST /api/chart` → 传入 `birth`（历法/日期/时间/地点/时区/选项），返回 `chart`、`summary`、`sessionId`。
- `POST /api/chat` → 传入 `sessionId` + `message` (+ `history`)，Gemini 基于已缓存的 chart 回复。

## Folder map
- `app/page.tsx`: 表单 + 排盘展示 + 聊天 UI。
- `app/api/chart/route.ts`: 排盘生成、缓存、重试。
- `app/api/chat/route.ts`: 取 session 排盘并调 Gemini。
- `lib/bazi/schema.ts`: Zod 定义。
- `lib/bazi/cache.ts`: 内存缓存，可换 KV/Redis。
- `lib/bazi/orchestrator.ts`: 调度 DeepSeek/Gemini、校验、摘要。
- `lib/providers/*.ts`: API 适配器。
- `prompts/*.txt`: 系统/用户提示词。

## Guardrails & tone
- 排盘输出强制 JSON；校验失败重试一次，仍失败则返回可理解错误。
- time_unknown 会标注不确定性并在 warnings 中说明。
- Gemini 禁止重新计算八字；回答包含快速总结、依据引用、3 条行动建议、不确定性提醒、可选追问；避免宿命论，遇到医疗/法律/财务请求时引导专业人士。
