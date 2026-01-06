//! AI 相关命令

use chrono::Local;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::ai::{OpenAIProvider, ParsedEntry, AIProvider};
use crate::config::AppConfig;
use crate::error::{AppError, AppResult};
use crate::security::KeyringManager;
use crate::db::AppState;

/// AI 解析请求
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParseEntryRequest {
    pub content: String,
    pub current_time: Option<String>,
}

/// AI 配置保存请求
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveAIConfigRequest {
    pub base_url: String,
    pub model: String,
    pub api_key: Option<String>,
}

/// AI 配置响应
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AIConfigResponse {
    pub base_url: String,
    pub model: String,
    pub has_api_key: bool,
    pub provider: String,
}

/// 使用 AI 解析用户输入
#[tauri::command]
pub async fn parse_entry_with_ai(
    _state: State<'_, AppState>,
    request: ParseEntryRequest,
) -> AppResult<ParsedEntry> {
    let config = AppConfig::load()?;
    let api_key = KeyringManager::get_api_key("openai")?;

    let provider = OpenAIProvider::new(
        config.ai.openai.base_url,
        api_key,
        config.ai.openai.model,
        config.ai.openai.timeout_seconds,
    );

    let current_time = request.current_time.unwrap_or_else(|| {
        Local::now().format("%Y-%m-%d %H:%M:%S").to_string()
    });

    provider.parse_entry(&request.content, &current_time).await
}

/// 获取 AI 配置
#[tauri::command]
pub async fn get_ai_config() -> AppResult<AIConfigResponse> {
    let config = AppConfig::load()?;
    let has_api_key = KeyringManager::has_api_key("openai");

    Ok(AIConfigResponse {
        base_url: config.ai.openai.base_url,
        model: config.ai.openai.model,
        has_api_key,
        provider: config.ai.active_provider,
    })
}

/// 保存 AI 配置
#[tauri::command]
pub async fn save_ai_config(request: SaveAIConfigRequest) -> AppResult<()> {
    let mut config = AppConfig::load()?;

    config.ai.openai.base_url = request.base_url;
    config.ai.openai.model = request.model;

    if let Some(api_key) = request.api_key {
        if !api_key.is_empty() {
            KeyringManager::save_api_key("openai", &api_key)?;
        }
    }

    config.save()?;
    log::info!("AI 配置已保存");
    Ok(())
}

/// 测试 AI 连接
#[tauri::command]
pub async fn test_ai_connection() -> AppResult<String> {
    let config = AppConfig::load()?;
    let api_key = KeyringManager::get_api_key("openai")
        .map_err(|_| AppError::ApiKey("未设置 API Key".to_string()))?;

    let provider = OpenAIProvider::new(
        config.ai.openai.base_url,
        api_key,
        config.ai.openai.model,
        config.ai.openai.timeout_seconds,
    );

    // 发送一个简单的测试请求
    let result = provider.parse_entry("测试连接", "2024-01-01 12:00:00").await;

    match result {
        Ok(_) => Ok("连接成功！".to_string()),
        Err(e) => Err(e),
    }
}

/// 使用指定配置测试 AI 连接（不保存配置）
#[tauri::command]
pub async fn test_ai_connection_with_config(request: SaveAIConfigRequest) -> AppResult<String> {
    let config = AppConfig::load()?;

    let SaveAIConfigRequest {
        base_url,
        model,
        api_key,
    } = request;

    let api_key = match api_key {
        Some(key) if !key.is_empty() => key,
        _ => KeyringManager::get_api_key("openai")
            .map_err(|_| AppError::ApiKey("未设置 API Key".to_string()))?,
    };

    let provider = OpenAIProvider::new(
        base_url,
        api_key,
        model,
        config.ai.openai.timeout_seconds,
    );

    let result = provider.parse_entry("测试连接", "2024-01-01 12:00:00").await;

    match result {
        Ok(_) => Ok("连接成功！".to_string()),
        Err(e) => Err(e),
    }
}

/// 检查 AI 是否已配置
#[tauri::command]
pub async fn is_ai_configured() -> AppResult<bool> {
    Ok(KeyringManager::has_api_key("openai"))
}

/// 删除 API Key
#[tauri::command]
pub async fn delete_api_key(provider: String) -> AppResult<()> {
    KeyringManager::delete_api_key(&provider)
}
