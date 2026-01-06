//! AI Provider trait 定义

use async_trait::async_trait;
use crate::error::AppResult;
use super::types::*;

/// AI 服务提供者接口
#[async_trait]
pub trait AIProvider: Send + Sync {
    /// 解析用户输入，提取结构化信息
    async fn parse_entry(&self, input: &str, current_time: &str) -> AppResult<ParsedEntry>;

    /// 生成每日复盘总结
    async fn generate_review(&self, request: DailySummaryRequest) -> AppResult<GeneratedReview>;

    /// 生成明日计划
    async fn generate_plan(&self, request: PlanRequest) -> AppResult<GeneratedPlan>;

    /// 生成教练追问
    async fn generate_coaching_question(
        &self,
        entry_content: &str,
        trigger_reason: &str,
    ) -> AppResult<String>;

    /// 获取 Provider 名称
    fn name(&self) -> &'static str;
}
