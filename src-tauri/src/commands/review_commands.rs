//! 复盘相关 Tauri Commands

use crate::db::AppState;
use crate::error::AppError;
use crate::services::review_service::{
    generate_ai_summary, generate_daily_review, save_daily_review, DailyReview,
};
use crate::services::statistics_service::{
    calculate_daily_statistics, get_timeline_entries, DailyStatistics, TimelineEntry,
};
use crate::config::AppConfig;
use crate::security::KeyringManager;
use chrono::NaiveDate;
use tauri::State;

/// 获取每日统计数据
#[tauri::command]
pub async fn get_daily_statistics(
    state: State<'_, AppState>,
    date: String,
) -> Result<DailyStatistics, AppError> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

    calculate_daily_statistics(&state.db, &state.user_id, date).await
}

/// 获取时间线数据
#[tauri::command]
pub async fn get_timeline(
    state: State<'_, AppState>,
    date: String,
) -> Result<Vec<TimelineEntry>, AppError> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

    get_timeline_entries(&state.db, &state.user_id, date).await
}

/// 生成每日复盘
#[tauri::command]
pub async fn get_daily_review(
    state: State<'_, AppState>,
    date: String,
) -> Result<DailyReview, AppError> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

    generate_daily_review(&state.db, &state.user_id, date).await
}

/// 使用 AI 生成复盘总结
#[tauri::command]
pub async fn generate_review_summary(
    state: State<'_, AppState>,
    date: String,
) -> Result<String, AppError> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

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

    generate_ai_summary(&state.db, &state.user_id, date, &ai_config, &api_key).await
}

/// 保存每日复盘
#[tauri::command]
pub async fn save_review(
    state: State<'_, AppState>,
    review: DailyReview,
) -> Result<(), AppError> {
    save_daily_review(&state.db, &state.user_id, &review).await?;
    Ok(())
}
