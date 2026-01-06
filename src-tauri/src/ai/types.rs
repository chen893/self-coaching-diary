//! AI 相关类型定义

use serde::{Deserialize, Serialize};

/// AI 解析结果
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedEntry {
    pub start_time: String,
    pub end_time: String,
    pub category: String,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
    pub content: String,
    pub confidence: f32,
}

/// AI 配置
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AIConfig {
    pub provider: String,
    pub base_url: String,
    pub model: String,
    pub timeout_seconds: Option<u64>,
    pub max_retries: Option<u32>,
}

impl Default for AIConfig {
    fn default() -> Self {
        Self {
            provider: "openai".to_string(),
            base_url: "https://api.openai.com/v1".to_string(),
            model: "gpt-4o-mini".to_string(),
            timeout_seconds: Some(30),
            max_retries: Some(3),
        }
    }
}

/// 每日总结请求
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailySummaryRequest {
    pub date: String,
    pub entries: Vec<EntrySummary>,
}

/// 条目摘要（用于 AI 总结）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EntrySummary {
    pub start_time: String,
    pub end_time: Option<String>,
    pub category: String,
    pub content: String,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
}

/// AI 生成的每日总结
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneratedReview {
    pub summary: String,
    pub highlights: Vec<String>,
    pub low_points: Vec<String>,
    pub overall_score: i32,
    pub suggestions: Vec<String>,
}

/// 计划生成请求
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanRequest {
    pub goal: String,
    pub distractions: Vec<String>,
    pub recent_patterns: Option<String>,
}

/// AI 生成的计划
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneratedPlan {
    pub micro_steps: Vec<String>,
    pub environment_advice: Vec<String>,
}
