//! 教练相关 Tauri Commands

use crate::config::AppConfig;
use crate::db::AppState;
use crate::entities::distraction_item;
use crate::error::AppError;
use crate::security::KeyringManager;
use crate::services::coaching_service::{
    add_distraction_item, create_coaching_session, generate_coaching_question,
    get_distraction_items, toggle_distraction_blocked, update_coaching_session,
    CoachingTrigger,
};
use serde::{Deserialize, Serialize};
use tauri::State;

/// 教练会话数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CoachingSessionResponse {
    pub id: String,
    pub trigger: String,
    pub entry_id: Option<String>,
    pub ai_question: String,
    pub user_response: Option<String>,
    pub ai_followup: Option<String>,
    pub distraction_captured: Option<String>,
    pub created_at: String,
}

/// 干扰源数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DistractionItemData {
    pub id: String,
    pub name: String,
    pub source: Option<String>,
    pub frequency: i32,
    pub is_blocked: bool,
    pub last_occurred: String,
}

impl From<distraction_item::Model> for DistractionItemData {
    fn from(item: distraction_item::Model) -> Self {
        Self {
            id: item.id,
            name: item.name,
            source: item.source,
            frequency: item.frequency,
            is_blocked: item.is_blocked,
            last_occurred: item.last_occurred.to_string(),
        }
    }
}

/// 触发教练对话
#[tauri::command]
pub async fn start_coaching(
    state: State<'_, AppState>,
    entry_id: Option<String>,
    entry_content: String,
    trigger: String,
) -> Result<CoachingSessionResponse, AppError> {
    // 解析触发原因
    let trigger_enum = match trigger.as_str() {
        "LowFocus" => CoachingTrigger::LowFocus,
        "NegativeMood" => CoachingTrigger::NegativeMood,
        "LongDistraction" => CoachingTrigger::LongDistraction,
        "RepeatedDistraction" => CoachingTrigger::RepeatedDistraction,
        _ => CoachingTrigger::UserRequest,
    };

    // 加载配置
    let config = AppConfig::load()?;

    // 获取 API Key
    let api_key = KeyringManager::get_api_key("openai")?;

    // 构建 AI 配置
    let ai_config = crate::ai::types::AIConfig {
        provider: config.ai.active_provider.clone(),
        base_url: config.ai.openai.base_url.clone(),
        model: config.ai.openai.model.clone(),
        timeout_seconds: Some(config.ai.openai.timeout_seconds),
        max_retries: Some(config.ai.openai.max_retries),
    };

    // 生成教练问题
    let question = generate_coaching_question(&entry_content, &trigger_enum, &ai_config, &api_key)
        .await?;

    // 创建会话
    let session = create_coaching_session(
        &state.db,
        &state.user_id,
        entry_id.as_deref(),
        &trigger_enum,
        &question,
    )
    .await?;

    Ok(CoachingSessionResponse {
        id: session.id,
        trigger: session.trigger,
        entry_id: session.entry_id,
        ai_question: session.ai_question,
        user_response: session.user_response,
        ai_followup: session.ai_followup,
        distraction_captured: session.distraction_captured,
        created_at: session.created_at.to_string(),
    })
}

/// 回复教练问题
#[tauri::command]
pub async fn respond_to_coaching(
    state: State<'_, AppState>,
    session_id: String,
    response: String,
    distraction: Option<String>,
) -> Result<(), AppError> {
    // 更新会话
    update_coaching_session(&state.db, &session_id, &response, distraction.as_deref()).await?;

    // 如果有干扰源，添加到列表
    if let Some(distraction_name) = distraction {
        add_distraction_item(&state.db, &state.user_id, &distraction_name, None).await?;
    }

    Ok(())
}

/// 获取干扰源列表
#[tauri::command]
pub async fn get_distractions(
    state: State<'_, AppState>,
) -> Result<Vec<DistractionItemData>, AppError> {
    let items = get_distraction_items(&state.db, &state.user_id).await?;
    Ok(items.into_iter().map(DistractionItemData::from).collect())
}

/// 添加干扰源
#[tauri::command]
pub async fn add_distraction(
    state: State<'_, AppState>,
    name: String,
    source: Option<String>,
) -> Result<DistractionItemData, AppError> {
    let item = add_distraction_item(&state.db, &state.user_id, &name, source.as_deref()).await?;
    Ok(DistractionItemData::from(item))
}

/// 切换干扰源黑名单状态
#[tauri::command]
pub async fn toggle_distraction_block(
    state: State<'_, AppState>,
    item_id: String,
) -> Result<DistractionItemData, AppError> {
    let item = toggle_distraction_blocked(&state.db, &item_id).await?;
    Ok(DistractionItemData::from(item))
}
