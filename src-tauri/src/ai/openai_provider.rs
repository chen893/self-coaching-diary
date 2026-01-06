//! OpenAI Provider 实现

use async_trait::async_trait;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::time::Duration;

use crate::error::{AppError, AppResult};
use super::provider::AIProvider;
use super::prompts;
use super::types::*;

/// OpenAI API 消息
#[derive(Debug, Serialize)]
struct Message {
    role: String,
    content: String,
}

/// OpenAI API 请求
#[derive(Debug, Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<Message>,
    temperature: f32,
    max_tokens: Option<u32>,
}

/// OpenAI Provider
pub struct OpenAIProvider {
    client: Client,
    base_url: String,
    api_key: String,
    model: String,
}

impl OpenAIProvider {
    pub fn new(base_url: String, api_key: String, model: String, timeout_seconds: u64) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(timeout_seconds))
            .build()
            .expect("Failed to create HTTP client");

        Self {
            client,
            base_url,
            api_key,
            model,
        }
    }

    async fn chat(&self, system: &str, user: &str) -> AppResult<String> {
        let request = ChatRequest {
            model: self.model.clone(),
            messages: vec![
                Message {
                    role: "system".to_string(),
                    content: system.to_string(),
                },
                Message {
                    role: "user".to_string(),
                    content: user.to_string(),
                },
            ],
            temperature: 0.3,
            max_tokens: Some(2000),
        };

        let url = format!("{}/chat/completions", self.base_url);

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&request)
            .send()
            .await
            .map_err(|e| AppError::AiService(format!("请求失败: {}", e)))?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            return Err(AppError::AiService(format!(
                "API 错误 {}: {}",
                status, text
            )));
        }

        let text = response
            .text()
            .await
            .map_err(|e| AppError::AiService(format!("读取响应失败: {}", e)))?;

        let value: Value = serde_json::from_str(&text)
            .map_err(|e| {
                AppError::AiService(format!(
                    "解析响应失败: {} (原始响应: {})",
                    e,
                    Self::truncate_text(&text, 500)
                ))
            })?;

        if let Some(error) = value.get("error") {
            return Err(AppError::AiService(format!(
                "API 错误: {}",
                error
            )));
        }

        Self::extract_chat_content(&value).ok_or_else(|| {
            AppError::AiService(format!(
                "无法从响应中提取内容 (原始响应: {})",
                Self::truncate_text(&text, 500)
            ))
        })
    }

    fn extract_chat_content(value: &Value) -> Option<String> {
        if let Some(content) = value.pointer("/choices/0/message/content") {
            if let Some(text) = content.as_str() {
                return Some(text.to_string());
            }
            if let Some(parts) = content.as_array() {
                let merged: String = parts
                    .iter()
                    .filter_map(|part| {
                        if let Some(text) = part.as_str() {
                            return Some(text.to_string());
                        }
                        part.get("text")
                            .and_then(|v| v.as_str())
                            .or_else(|| part.get("content").and_then(|v| v.as_str()))
                            .map(|s| s.to_string())
                    })
                    .collect();
                if !merged.is_empty() {
                    return Some(merged);
                }
            }
        }

        if let Some(text) = value.pointer("/choices/0/text").and_then(|v| v.as_str()) {
            return Some(text.to_string());
        }

        if let Some(text) = value.pointer("/message/content").and_then(|v| v.as_str()) {
            return Some(text.to_string());
        }

        if let Some(text) = value.pointer("/response").and_then(|v| v.as_str()) {
            return Some(text.to_string());
        }

        None
    }

    fn truncate_text(text: &str, max_len: usize) -> String {
        if text.len() <= max_len {
            return text.to_string();
        }
        let mut trimmed = text[..max_len].to_string();
        trimmed.push_str("...");
        trimmed
    }

    fn extract_json<T: for<'de> Deserialize<'de>>(&self, text: &str) -> AppResult<T> {
        // 尝试直接解析
        if let Ok(result) = serde_json::from_str(text) {
            return Ok(result);
        }

        // 尝试提取 JSON 块
        let json_str = if let Some(start) = text.find('{') {
            if let Some(end) = text.rfind('}') {
                &text[start..=end]
            } else {
                text
            }
        } else {
            text
        };

        serde_json::from_str(json_str)
            .map_err(|e| AppError::AiService(format!("JSON 解析失败: {}", e)))
    }
}

#[async_trait]
impl AIProvider for OpenAIProvider {
    async fn parse_entry(&self, input: &str, current_time: &str) -> AppResult<ParsedEntry> {
        let system = prompts::build_entry_parser_system_prompt();
        let user = prompts::build_entry_parser_prompt(input, current_time);

        let response = self.chat(system, &user).await?;
        self.extract_json(&response)
    }

    async fn generate_review(&self, request: DailySummaryRequest) -> AppResult<GeneratedReview> {
        let system = prompts::build_review_system_prompt();
        let user = prompts::build_review_prompt(&request.date, &request.entries);

        let response = self.chat(system, &user).await?;
        self.extract_json(&response)
    }

    async fn generate_plan(&self, request: PlanRequest) -> AppResult<GeneratedPlan> {
        let system = prompts::build_plan_system_prompt();
        let user = prompts::build_plan_prompt(
            &request.goal,
            &request.distractions,
            request.recent_patterns.as_deref(),
        );

        let response = self.chat(system, &user).await?;
        self.extract_json(&response)
    }

    async fn generate_coaching_question(
        &self,
        entry_content: &str,
        trigger_reason: &str,
    ) -> AppResult<String> {
        let system = prompts::build_coaching_system_prompt();
        let user = prompts::build_coaching_prompt(entry_content, trigger_reason);

        self.chat(system, &user).await
    }

    fn name(&self) -> &'static str {
        "OpenAI"
    }
}

impl OpenAIProvider {
    /// 从 AIConfig 创建实例
    pub fn from_config(config: &AIConfig, api_key: String) -> Self {
        Self::new(
            config.base_url.clone(),
            api_key,
            config.model.clone(),
            config.timeout_seconds.unwrap_or(30),
        )
    }

    /// 生成每日复盘总结（简化接口）
    pub async fn generate_review_text(
        &self,
        entries_text: &str,
        stats_text: &str,
    ) -> AppResult<String> {
        let system = prompts::build_review_system_prompt();
        let user = format!(
            "## 今日记录\n{}\n\n## 统计数据\n{}\n\n请根据以上信息生成一份简洁的每日复盘总结，包括：\n1. 今日亮点\n2. 需要改进的地方\n3. 明日建议",
            entries_text, stats_text
        );

        self.chat(system, &user).await
    }
}
