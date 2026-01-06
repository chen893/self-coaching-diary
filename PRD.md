# 产品需求文档 (PRD): Self-Coaching Diary (暂定名: Mirror / 镜子)

## 1. 项目背景与目标 (Context & Goals)

### 1.1 背景
自学者（特别是居家自学）常面临“效率黑洞”问题：一天过去感觉没干什么，缺乏外部监督和反馈。传统的 To-Do List 只管“做什么”，不管“做得怎么样”和“为什么没做”。

### 1.2 目标
打造一个**智能反馈闭环工具**，通过 **记录 (Record) -> 检查 (Review) -> 优化 (Optimize)** 的流程，帮助用户建立自我掌控感。
核心理念：
*   **低摩擦记录**：随手写，不填表。
*   **高价值反馈**：AI 提炼数据，提供教练式追问。
*   **微习惯改变**：通过环境设计和微小动作拆解来优化第二天行为。

---

## 2. 用户角色 (User Persona)

*   **目标用户**：居家自练者、学生、自由职业者。
*   **痛点**：容易分心、一天结束有空虚感、知道大目标但难以落实到具体行动、缺乏对干扰源的自觉。
*   **典型场景**：
    *   学完一个番茄钟，随手记两句。
    *   一天结束时，看一眼今天干了啥，听听 AI 的建议。
    *   睡前规划明天，AI 提醒“明天早上先把手机放客厅”。

---

## 3. 核心功能需求 (Functional Requirements)

### 3.1 极简记录与 AI 结构化 (Smart Entry)
*   **输入方式**：一个简单的文本输入框（类似 Twitter/微博发送框）。
*   **功能逻辑**：用户输入自然语言（例如："看了半小时 Next.js 文档，也就是那样，有点困了"）。
*   **AI 处理**：
    *   后台自动提取关键字段存入数据库：
        *   `StartTime` / `EndTime` (智能推断或默认当前时间回溯)
        *   `Category` (学习/休息/摸鱼/家务)
        *   `Mood/Focus` (困倦/高效/焦虑)
        *   `Content` (Next.js 文档)
*   **交互**：支持手动修正 AI 提取错误的字段。

#### 3.1.1 AI Prompt 设计草稿
```
System: 你是一个日志解析助手。从用户的自然语言输入中提取结构化信息。

Input: "看了半小时 Next.js 文档，也就是那样，有点困了"
Current Time: 2026-01-05 02:00:00

Output Format (JSON):
{
  "startTime": "2026-01-05 01:30:00",  // 推断：半小时前
  "endTime": "2026-01-05 02:00:00",    // 当前时间
  "category": "STUDY",                  // 枚举值
  "focusLevel": 4,                      // 1-10，"也就是那样"表示中等偏低
  "mood": "TIRED",                      // 枚举值："困了"
  "content": "Next.js 文档",
  "confidence": 0.75                    // AI 对解析结果的置信度 (0-1)
}

Extraction Rules:
1. 时间推断优先级：明确时间词 > 时长词（"半小时"回溯）> 默认当前时间
2. Category 枚举：STUDY, REST, CHORE, FUN, DISTRACTION
3. Mood 枚举：ENERGETIC, NEUTRAL, TIRED, ANXIOUS, FRUSTRATED
4. focusLevel: 根据描述词推断（"高效"=8-10，"也就那样"=4-6，"摸鱼"=1-3）
5. 如果无法推断，对应字段置 null，confidence 降低
```

#### 3.1.2 Fallback 机制
| 字段                | AI 无法推断时        | 用户操作                 |
| ------------------- | -------------------- | ------------------------ |
| `startTime/endTime` | 默认当前时间         | 可点击字段手动选择时间   |
| `category`          | 默认 `UNCATEGORIZED` | 必须手动选择（下拉菜单） |
| `focusLevel`        | 默认 `null`          | 可选填（滑块 1-10）      |
| `mood`              | 默认 `null`          | 可选填（表情图标选择）   |

**Confidence 阈值处理**：
*   `confidence >= 0.7`：直接保存，UI 显示绿色勾
*   `0.4 <= confidence < 0.7`：保存但高亮显示，提示"建议确认"
*   `confidence < 0.4`：强制进入手动修正模式

#### 3.1.3 手动修正流程
1.  **AI 解析完成后**：显示卡片预览（包含所有提取字段）
2.  **交互方式**：
    *   点击任意字段即可编辑（Inline Edit）
    *   低 confidence 字段显示黄色边框
    *   右上角"全部重新解析"按钮（如果用户补充了更多信息）
3.  **快捷模板**：提供常用场景快捷按钮
    *   "学习 30 分钟"（自动填充 category=STUDY, duration=30min）
    *   "休息了一会"（category=REST, focusLevel=null）

### 3.2 交互式教练 (Interactive Coaching)
*   **触发机制**：当 AI 检测到负面状态（如低效、长时间摸鱼、情绪低落）时。
*   **功能**：AI 主动发起追问，挖掘深层原因。
    *   *Example*: “不管是发呆还是玩手机，当时现在的环境里是不是有什么东西（比如 Switch）在诱惑你？”
*   **干扰源捕捉**：根据用户的回答，识别并记录新的“干扰源”（Distraction），加入用户的“黑名单”。

### 3.3 每日复盘 (Daily Review)
*   **展示形式 (Timeline + Summary)**：
    *   **左侧/主视图**：清晰的时间轴，用色块区分高效/低效时段。
    *   **右侧/浮层**：AI 生成的自然语言总结。
        *   *内容*：肯定今日亮点（Highs），指出时间黑洞（Lows），并给出整体评分或鼓励。

### 3.4 智能规划 (Actionable Planning)
*   **微习惯拆解**：用户输入明天的大目标（如“做完 PRD”），AI 辅助拆解为**微小起步动作**（如“打开电脑，先把标题写好”）。
*   **行为策略植入**：
    *   AI 读取历史数据中的“干扰源”和“低效原因”。
    *   在计划旁生成**环境设计建议**（Advice）。
    *   *Example*: “鉴于你今天下午玩了很久手机，建议明天午休时把手机设定为飞行模式并放在另一个房间。”

### 3.5 设置与数据管理
*   **提醒配置**：设置“主动记录”提醒（如每 2 小时弹窗），或完全静默。
*   **干扰源黑名单**：查看和管理 AI 识别出的干扰源。
*   **数据导出**：支持导出为 JSON/Markdown。

---

## 4. 非功能性需求 (Non-functional Requirements)

### 4.1 界面美学 (Aesthetics)
*   **风格**：**极致极简 (Minimalist)**。
*   **配色**：大面积留白，黑/深灰文字，重点信息使用单色高亮（如强调色用克莱因蓝或砖红），无多余装饰。
*   **字体**：使用系统自带的高级衬线体或无衬线体（Inter / Merriweather），营造“思考”的氛围。

### 4.2 平台与性能
*   **平台**：Tauri 桌面应用 (Windows / macOS / Linux)
*   **响应速度**：
    *   UI 交互响应 < 100ms
    *   AI 解析过程需有优雅的 Loading 状态（骨架屏或打字机效果）
    *   AI 响应超时设置为 10s，超时后降级为手动模式
*   **离线支持**：
    *   核心记录功能完全离线可用（无 AI 辅助）
    *   AI 功能需要网络（或本地 Ollama）
*   **多设备同步**：
    *   Phase 1 不支持（单机使用）
    *   Phase 2+ 可选择性实现云同步（用户自行配置 WebDAV / Dropbox）
*   **错误处理**：
    *   AI 服务不可用时：自动切换到手动模式，UI 显示"AI 服务离线"提示
    *   数据库错误：自动备份机制，每次启动时检查数据完整性
    *   网络超时：重试 3 次后提示用户，允许稍后重新解析

---

## 5. 数据模型设计 (SeaORM Entity)

```rust
// src-tauri/src/entities/mod.rs
use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

// ===== 枚举定义 =====
#[derive(Debug, Clone, PartialEq, EnumIter, DeriveActiveEnum, Serialize, Deserialize)]
#[sea_orm(rs_type = "String", db_type = "String(None)")]
pub enum Category {
    #[sea_orm(string_value = "STUDY")]
    Study,
    #[sea_orm(string_value = "REST")]
    Rest,
    #[sea_orm(string_value = "CHORE")]
    Chore,
    #[sea_orm(string_value = "FUN")]
    Fun,
    #[sea_orm(string_value = "DISTRACTION")]
    Distraction,
    #[sea_orm(string_value = "UNCATEGORIZED")]
    Uncategorized,
}

#[derive(Debug, Clone, PartialEq, EnumIter, DeriveActiveEnum, Serialize, Deserialize)]
#[sea_orm(rs_type = "String", db_type = "String(None)")]
pub enum Mood {
    #[sea_orm(string_value = "ENERGETIC")]
    Energetic,
    #[sea_orm(string_value = "NEUTRAL")]
    Neutral,
    #[sea_orm(string_value = "TIRED")]
    Tired,
    #[sea_orm(string_value = "ANXIOUS")]
    Anxious,
    #[sea_orm(string_value = "FRUSTRATED")]
    Frustrated,
}

// ===== 用户模型 =====
// MVP 阶段：单机单用户，无需登录系统
// Phase 2+：可扩展为多用户（云同步场景）
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "users")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,  // UUID，MVP 阶段自动生成固定值 "local-user"
    pub name: Option<String>,  // 可选的用户昵称
    pub created_at: DateTime,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(has_many = "super::entry::Entity")]
    Entries,
    #[sea_orm(has_many = "super::daily_review::Entity")]
    DailyReviews,
    #[sea_orm(has_many = "super::plan::Entity")]
    Plans,
    #[sea_orm(has_many = "super::distraction_item::Entity")]
    DistractionItems,
    #[sea_orm(has_many = "super::coaching_session::Entity")]
    CoachingSessions,
}

impl ActiveModelBehavior for ActiveModel {}

// ===== 核心记录模型 =====
pub mod entry {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
    #[sea_orm(table_name = "entries")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub user_id: String,
        pub content: String,  // 原始文本
        pub created_at: DateTime,
        
        // AI 提取字段
        pub start_time: DateTime,
        pub end_time: Option<DateTime>,
        pub category: Category,
        pub focus_level: Option<i32>,  // 1-10
        pub mood: Option<Mood>,
        
        // AI 元数据
        pub ai_confidence: Option<f32>,  // 0-1
        pub manually_edited: bool,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {
        #[sea_orm(
            belongs_to = "super::user::Entity",
            from = "Column::UserId",
            to = "super::user::Column::Id",
            on_delete = "Cascade"
        )]
        User,
        #[sea_orm(has_many = "super::coaching_session::Entity")]
        CoachingSessions,
    }

    impl Related<super::user::Entity> for Entity {
        fn to() -> RelationDef {
            Relation::User.def()
        }
    }

    impl ActiveModelBehavior for ActiveModel {}
}

// ===== 教练对话模型 =====
pub mod coaching_session {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
    #[sea_orm(table_name = "coaching_sessions")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub entry_id: String,
        pub user_id: String,
        pub question: String,       // AI 追问内容
        pub answer: Option<String>, // 用户回答
        pub triggered_by: String,   // "low_focus", "long_distraction", "negative_mood"
        pub created_at: DateTime,
        pub answered_at: Option<DateTime>,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {
        #[sea_orm(
            belongs_to = "super::entry::Entity",
            from = "Column::EntryId",
            to = "super::entry::Column::Id",
            on_delete = "Cascade"
        )]
        Entry,
        #[sea_orm(
            belongs_to = "super::user::Entity",
            from = "Column::UserId",
            to = "super::user::Column::Id",
            on_delete = "Cascade"
        )]
        User,
    }

    impl ActiveModelBehavior for ActiveModel {}
}

// ===== 干扰源模型 =====
pub mod distraction_item {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
    #[sea_orm(table_name = "distraction_items")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub user_id: String,
        #[sea_orm(indexed)]  // 与 user_id 组成唯一索引
        pub name: String,    // e.g. "Switch", "手机在床边"
        pub frequency: i32,  // 出现次数
        pub last_seen: DateTime,
        pub severity: i32,   // 1-10
        pub is_active: bool,
        pub user_notes: Option<String>,
        pub created_at: DateTime,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {
        #[sea_orm(
            belongs_to = "super::user::Entity",
            from = "Column::UserId",
            to = "super::user::Column::Id",
            on_delete = "Cascade"
        )]
        User,
    }

    impl ActiveModelBehavior for ActiveModel {}
}

// ===== 每日复盘模型 =====
pub mod daily_review {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
    #[sea_orm(table_name = "daily_reviews")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub user_id: String,
        #[sea_orm(indexed)]
        pub date: DateTime,  // 当天 00:00:00
        pub ai_summary: String,
        pub highlights: String,  // JSON 序列化的 Vec<String>
        pub low_points: String,  // JSON 序列化的 Vec<String>
        pub total_study_time: i32,     // 分钟
        pub total_rest_time: i32,
        pub total_distraction_time: i32,
        pub average_focus_level: Option<f32>,
        pub overall_score: Option<i32>,  // 1-10
        pub created_at: DateTime,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {
        #[sea_orm(
            belongs_to = "super::user::Entity",
            from = "Column::UserId",
            to = "super::user::Column::Id",
            on_delete = "Cascade"
        )]
        User,
    }

    impl ActiveModelBehavior for ActiveModel {}
}

// ===== 明日计划模型 =====
pub mod plan {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
    #[sea_orm(table_name = "plans")]
    pub struct Model {
        #[sea_orm(primary_key, auto_increment = false)]
        pub id: String,
        pub user_id: String,
        #[sea_orm(indexed)]
        pub target_date: DateTime,
        pub big_goal: String,
        pub micro_steps: String,         // JSON 序列化的 Vec<String>
        pub environment_advice: String,  // JSON 序列化的 Vec<String>
        pub created_at: DateTime,
        pub completed: bool,
        pub completed_at: Option<DateTime>,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {
        #[sea_orm(
            belongs_to = "super::user::Entity",
            from = "Column::UserId",
            to = "super::user::Column::Id",
            on_delete = "Cascade"
        )]
        User,
    }

    impl ActiveModelBehavior for ActiveModel {}
}
```

### 5.1 数据模型设计说明

#### 索引策略
*   **查询优化**：所有涉及用户 + 时间范围的查询都建立复合索引
*   **防止重复**：`DailyReview` 使用 `@@unique([userId, date])` 确保每天只生成一次
*   **级联删除**：用户删除时自动清理所有关联数据（`onDelete: Cascade`）

#### 枚举设计
*   **Category**：限定 6 种核心类别，避免无限扩展
*   **Mood**：5 种基础情绪，覆盖常见心理状态

#### AI 元数据
*   **`aiConfidence`**：跟踪 AI 解析质量，用于改进 Prompt
*   **`manuallyEdited`**：区分用户修正过的数据，用于训练数据标注

---

## 6. 技术架构 (Tech Stack)

*   **Frontend**: React + TypeScript + TailwindCSS
*   **Desktop Framework**: Tauri 2.x (Rust 后端)
*   **Database**: SQLite (本地存储，通过 Tauri SQL 插件访问)
*   **ORM**: SeaORM (Rust 原生 ORM，适配 SQLite)
*   **AI Service**: 
    *   接入层：统一的 AI Provider 接口
    *   支持切换：OpenAI / Anthropic / Ollama (本地模型)
*   **状态管理**: Zustand / Jotai (轻量级)
*   **系统托盘**: Tauri System Tray (后台常驻，快捷记录)

### 6.1 Tauri 架构优势

| 需求         | Tauri 解决方案                       |
| ------------ | ------------------------------------ |
| **定时提醒** | 系统托盘 + 原生通知 API              |
| **快捷输入** | 全局快捷键唤醒输入窗口               |
| **离线使用** | SQLite 本地数据库，无需网络          |
| **性能**     | Rust 后端 + WebView 前端，资源占用低 |
| **跨平台**   | 一套代码支持 Windows / macOS / Linux |

### 6.2 目录结构设计

```
self-coaching-diary/
├── src-tauri/           # Rust 后端
│   ├── src/
│   │   ├── main.rs      # Tauri 入口
│   │   ├── commands.rs  # Tauri Commands (前后端桥接)
│   │   ├── db.rs        # SQLite 操作
│   │   └── ai/          # AI 调用封装
│   └── Cargo.toml
├── src/                 # React 前端
│   ├── components/
│   ├── pages/
│   ├── lib/
│   │   └── ai-provider.ts  # AI 接口抽象
│   └── App.tsx
└── package.json
```


## 8. AI 服务配置 (AI Service Configuration)

### 8.1 Provider 架构

```
┌─────────────────────────────────────────────────────────────────────┐
│                      AI Provider Interface                          │
│  trait AIProvider {                                                 │
│      fn parse_entry(&self, input: &str) -> Result<ParsedEntry>;    │
│      fn generate_review(&self, entries: Vec<Entry>) -> Result<Review>; │
│  }                                                                  │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ├── OpenAIProvider (默认)
                              ├── AnthropicProvider
                              └── OllamaProvider (本地)
```

### 8.2 支持的 Provider

| Provider      | 模型                           | 适用场景           | MVP 支持 |
| ------------- | ------------------------------ | ------------------ | -------- |
| **OpenAI**    | gpt-4o-mini (默认) / gpt-4o    | 性价比高，响应快   | ✅        |
| **Anthropic** | claude-3-haiku / claude-sonnet | 更好的中文理解     | Phase 2  |
| **Ollama**    | llama3.2 / qwen2.5             | 完全离线，隐私优先 | Phase 2  |

### 8.3 API Key 安全存储

**存储方案**：使用操作系统原生密钥管理

| 平台    | 存储位置                       | Rust 实现       |
| ------- | ------------------------------ | --------------- |
| Windows | Windows Credential Manager     | `keyring` crate |
| macOS   | Keychain                       | `keyring` crate |
| Linux   | Secret Service (GNOME Keyring) | `keyring` crate |

**实现示例**：
```rust
use keyring::Entry;

const SERVICE_NAME: &str = "self-coaching-diary";

pub fn save_api_key(provider: &str, key: &str) -> Result<()> {
    let entry = Entry::new(SERVICE_NAME, provider)?;
    entry.set_password(key)?;
    Ok(())
}

pub fn get_api_key(provider: &str) -> Result<String> {
    let entry = Entry::new(SERVICE_NAME, provider)?;
    entry.get_password()
}

pub fn delete_api_key(provider: &str) -> Result<()> {
    let entry = Entry::new(SERVICE_NAME, provider)?;
    entry.delete_credential()?;
    Ok(())
}
```

### 8.4 配置文件结构

**位置**：`~/.config/self-coaching-diary/config.toml` (Linux/macOS) 或 `%APPDATA%\self-coaching-diary\config.toml` (Windows)

```toml
[ai]
# 当前激活的 Provider
active_provider = "openai"  # "openai" | "anthropic" | "ollama"

[ai.openai]
model = "gpt-4o-mini"
# API Key 存储在系统密钥管理器中，不写入配置文件
timeout_seconds = 10
max_retries = 3

[ai.anthropic]
model = "claude-3-haiku-20240307"
timeout_seconds = 10

[ai.ollama]
model = "qwen2.5:7b"
base_url = "http://localhost:11434"  # 默认 Ollama 地址
```

### 8.5 首次启动流程

```
┌─────────────────────────────────────────┐
│           首次启动检测                   │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│  检测到无 API Key，显示配置向导          │
│  ┌─────────────────────────────────┐    │
│  │ 欢迎使用 Mirror!                │    │
│  │                                 │    │
│  │ 请选择 AI 服务:                 │    │
│  │ ○ OpenAI (推荐，需要 API Key)   │    │
│  │ ○ 本地 Ollama (完全离线)        │    │
│  │ ○ 暂时跳过 (手动模式)           │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
   [输入 Key]  [检测 Ollama]  [手动模式]
        │           │           │
        ▼           ▼           ▼
   保存到系统    连接测试      禁用 AI
   密钥管理器                  功能
```

### 8.6 错误处理与降级

| 错误类型      | 处理方式        | 用户提示                              |
| ------------- | --------------- | ------------------------------------- |
| API Key 无效  | 跳转设置页面    | "API Key 无效，请检查后重新输入"      |
| 网络超时      | 重试 3 次后降级 | "AI 服务响应超时，已切换到手动模式"   |
| Ollama 未运行 | 提示启动        | "未检测到 Ollama 服务，请先启动"      |
| 余额不足      | 提示充值        | "API 余额不足，请充值或切换到 Ollama" |

---

