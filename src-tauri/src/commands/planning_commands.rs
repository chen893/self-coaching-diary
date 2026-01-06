//! 规划相关 Tauri Commands

use crate::ai::types::GeneratedPlan;
use crate::config::AppConfig;
use crate::db::AppState;
use crate::error::AppError;
use crate::security::KeyringManager;
use crate::services::planning_service::{
    complete_plan, generate_ai_plan, get_plan_by_date, save_plan, PlanData,
};
use chrono::NaiveDate;
use tauri::State;

/// 获取某日的规划
#[tauri::command]
pub async fn get_plan(state: State<'_, AppState>, date: String) -> Result<Option<PlanData>, AppError> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

    get_plan_by_date(&state.db, &state.user_id, date).await
}

/// 使用 AI 生成规划
#[tauri::command]
pub async fn generate_plan(state: State<'_, AppState>, goal: String) -> Result<GeneratedPlan, AppError> {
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

    generate_ai_plan(&state.db, &state.user_id, &goal, &ai_config, &api_key).await
}

/// 保存规划
#[tauri::command]
pub async fn save_plan_data(
    state: State<'_, AppState>,
    plan: PlanData,
) -> Result<(), AppError> {
    save_plan(&state.db, &state.user_id, &plan).await?;
    Ok(())
}

/// 标记规划完成
#[tauri::command]
pub async fn mark_plan_completed(
    state: State<'_, AppState>,
    plan_id: String,
) -> Result<(), AppError> {
    complete_plan(&state.db, &plan_id).await
}
