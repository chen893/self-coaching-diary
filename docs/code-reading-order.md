# 代码阅读顺序（新手向）

本仓库是一个桌面端应用：前端用 Vite + React（TypeScript），桌面壳与本地能力用 Tauri（Rust）。核心数据落地 SQLite（SeaORM），AI 调用走后端（Rust）并把 API Key 存在系统 Keyring。

## 0. 先忽略哪些目录

- `node_modules/`：依赖，不读
- `dist/`：前端构建产物，不读
- `src-tauri/target/`：Rust 构建产物，不读
- `src-tauri/gen/`：Tauri 生成文件，一般不读

## 1. 10 分钟鸟瞰（建议按顺序打开）

1. `PRD.md`：产品目标与功能拆分（先建立“要做什么”的心智模型）
2. `package.json`：项目脚本与依赖（确认是 Vite + React + Tauri）
3. 前端入口链路：`index.html` → `src/main.tsx` → `src/App.tsx`
4. 页面骨架：`src/components/layout/MainLayout.tsx` + `src/components/layout/Sidebar.tsx`
5. 页面集合：`src/pages/*`（Home/Review/Planning/Settings）
6. 前端状态层：`src/stores/*`（Zustand，负责调用 Tauri `invoke`）
7. 后端入口链路：`src-tauri/src/main.rs` → `src-tauri/src/lib.rs`（注册全部 `#[tauri::command]`）

## 2. 你在代码里会反复遇到的“主干数据流”

### 2.1 前端（React）主干

`Page/Component` → `Zustand Store` → `invoke("command_name", payload)` → Rust `#[tauri::command]` → 数据库/AI → 返回 JSON → Store 更新状态 → UI 渲染

关键入口：
- 路由：`src/App.tsx`
- Store：`src/stores/*.ts`
- 类型：`src/types/*.ts`（前后端交互形状基本以这里为准）

### 2.2 后端（Tauri / Rust）主干

`lib.rs invoke_handler` → `src-tauri/src/commands/*.rs` → `src-tauri/src/services/*.rs` → `src-tauri/src/entities/*.rs` + `src-tauri/src/db/*`

关键入口：
- 命令注册：`src-tauri/src/lib.rs`
- 命令实现：`src-tauri/src/commands/*_commands.rs`
- 数据库连接/迁移：`src-tauri/src/db/connection.rs` + `src-tauri/src/db/migrations/mod.rs`

## 3. 推荐的“按功能阅读”顺序（从最核心到扩展）

### 3.1 记录（最核心闭环）

先读前端再读后端：
- UI 入口：`src/pages/Home.tsx`
- 输入与 AI 解析入口：`src/components/entry/EntryInput.tsx`
- 列表/编辑：`src/components/entry/EntryList.tsx`、`src/components/entry/EntryEditor.tsx`
- 状态与调用：`src/stores/entryStore.ts`
- 类型：`src/types/entry.ts`

对应后端：
- 命令：`src-tauri/src/commands/entry_commands.rs`
- 表结构与枚举：`src-tauri/src/entities/entry.rs`
- 数据库路径/连接：`src-tauri/src/db/connection.rs`

你想快速定位一条“记录是怎么存进去的”：
- 从 `EntryInput.tsx` 找 `createEntry(...)` → 跳到 `entryStore.ts` 看 `invoke("create_entry", { request })` → 后端 `create_entry` → `entry::ActiveModel.insert()`。

### 3.2 AI 配置 + AI 解析

前端：
- 首次配置向导：`src/components/setup/SetupWizard.tsx`
- AI 解析结果确认：`src/components/ai/AIParseResult.tsx`
- AI 状态：`src/stores/aiStore.ts`
- 设置页入口：`src/pages/Settings.tsx`、`src/components/settings/AISettingsCard.tsx`

后端：
- 命令：`src-tauri/src/commands/ai_commands.rs`
- 配置落地（TOML）：`src-tauri/src/config/app_config.rs`
- Keyring 存储：`src-tauri/src/security/keyring_manager.rs`
- OpenAI 调用与 JSON 提取：`src-tauri/src/ai/openai_provider.rs`
- Prompt 组织：`src-tauri/src/ai/prompts/*`

### 3.3 每日复盘（统计 + 时间轴 + AI 总结）

前端：
- 页面：`src/pages/Review.tsx`
- 复盘组件：`src/components/review/*`
- 状态：`src/stores/reviewStore.ts`
- 类型：`src/types/review.ts`

后端：
- 命令：`src-tauri/src/commands/review_commands.rs`
- 统计/时间线算法：`src-tauri/src/services/statistics_service.rs`
- 复盘聚合与存储：`src-tauri/src/services/review_service.rs`

### 3.4 智能规划（明日目标 → 微步骤/环境建议）

前端：
- 页面：`src/pages/Planning.tsx`
- 规划组件：`src/components/planning/*`
- 状态：`src/stores/planningStore.ts`

后端：
- 命令：`src-tauri/src/commands/planning_commands.rs`
- 规划生成/保存：`src-tauri/src/services/planning_service.rs`

### 3.5 教练对话 + 干扰源（Distraction）

前端：
- 状态：`src/stores/coachingStore.ts`
- 组件：`src/components/coaching/*`
- 设置页里的干扰源管理：`src/components/settings/DistractionSettingsCard.tsx`

后端：
- 命令：`src-tauri/src/commands/coaching_commands.rs`
- 触发逻辑与 DB 写入：`src-tauri/src/services/coaching_service.rs`
- 干扰源实体：`src-tauri/src/entities/distraction_item.rs`

### 3.6 导出

前端：
- UI：`src/components/settings/ExportCard.tsx`

后端：
- 命令：`src-tauri/src/commands/export_commands.rs`

## 4. Tauri 命令地图（看“前端 invoke 对应哪里”）

阅读技巧：在前端直接搜索 `invoke("xxx")`，然后去后端 `src-tauri/src/lib.rs` 找 `commands::xxx` 再跳到对应 `*_commands.rs`。

- 用户：`init_user`、`get_current_user` → `src-tauri/src/commands/user_commands.rs`
- 记录：`create_entry`、`get_entries_by_date`、`get_entry`、`update_entry`、`delete_entry`、`get_recent_entries` → `src-tauri/src/commands/entry_commands.rs`
- AI：`parse_entry_with_ai`、`get_ai_config`、`save_ai_config`、`test_ai_connection`、`test_ai_connection_with_config`、`is_ai_configured`、`delete_api_key` → `src-tauri/src/commands/ai_commands.rs`
- 复盘：`get_daily_statistics`、`get_timeline`、`get_daily_review`、`generate_review_summary`、`save_review` → `src-tauri/src/commands/review_commands.rs`
- 规划：`get_plan`、`generate_plan`、`save_plan_data`、`mark_plan_completed` → `src-tauri/src/commands/planning_commands.rs`
- 教练/干扰源：`start_coaching`、`respond_to_coaching`、`get_distractions`、`add_distraction`、`toggle_distraction_block` → `src-tauri/src/commands/coaching_commands.rs`
- 导出：`export_entries_json`、`export_entries_markdown` → `src-tauri/src/commands/export_commands.rs`

## 5. 读懂数据库（可选，但很值）

- 迁移（相当于“建表 SQL”）：`src-tauri/src/db/migrations/mod.rs`
- 实体（ORM 模型）：`src-tauri/src/entities/*.rs`
- 数据库文件位置逻辑：`src-tauri/src/db/connection.rs`（本地数据目录 `mirror-diary/data.db`）

## 6. 你读到这里之后，怎么继续最有效

- 想改某个页面的行为：从 `src/pages/*` 进，顺藤摸瓜到对应 `src/stores/*`。
- 想改一条命令的返回结构：先改 Rust `*_commands.rs` 的 response struct，再同步 `src/types/*` 与调用处。
- 想新增一个后端命令：
  1) 在 `src-tauri/src/commands/*` 新增 `#[tauri::command]` 函数
  2) 在 `src-tauri/src/lib.rs` 的 `invoke_handler` 里注册
  3) 前端用 `invoke("your_command", payload)` 调用，最好封装进对应 store

---

如果你希望我把“每个功能对应的前端/后端文件再做成一张表”，或者按“第一次贡献一个小 PR”给你挑一个最容易上手的改动点，也可以继续说你的偏好。
