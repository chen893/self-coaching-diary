//! 每日复盘服务

use crate::ai::openai_provider::OpenAIProvider;
use crate::ai::types::AIConfig;
use crate::entities::{daily_review, entry};
use crate::error::AppError;
use crate::services::statistics_service::{
    calculate_daily_statistics, get_highlights, get_low_points, get_timeline_entries,
    DailyStatistics, TimelineEntry,
};
use chrono::{NaiveDate, NaiveDateTime, NaiveTime, Utc};
use sea_orm::*;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// 完整的每日复盘数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyReview {
    pub id: Option<String>,
    pub date: String,
    pub statistics: DailyStatistics,
    pub timeline: Vec<TimelineEntry>,
    pub highlights: Vec<String>,
    pub low_points: Vec<String>,
    pub ai_summary: Option<String>,
    pub overall_score: Option<i32>,
}

/// 生成每日复盘
pub async fn generate_daily_review(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<DailyReview, AppError> {
    // 获取统计数据
    let statistics = calculate_daily_statistics(db, user_id, date).await?;

    // 获取时间线
    let timeline = get_timeline_entries(db, user_id, date).await?;

    // 获取高光和低谷
    let highlights = get_highlights(db, user_id, date).await?;
    let low_points = get_low_points(db, user_id, date).await?;

    // 检查是否已有保存的复盘
    let existing_review = get_saved_review(db, user_id, date).await?;

    Ok(DailyReview {
        id: existing_review.as_ref().map(|r| r.id.clone()),
        date: date.to_string(),
        statistics,
        timeline,
        highlights,
        low_points,
        ai_summary: existing_review.as_ref().map(|r| r.ai_summary.clone()),
        overall_score: existing_review.and_then(|r| r.overall_score),
    })
}

/// 使用 AI 生成复盘总结
pub async fn generate_ai_summary(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
    config: &AIConfig,
    api_key: &str,
) -> Result<String, AppError> {
    // 获取当天的所有记录
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::StartTime.gte(start_of_day))
        .filter(entry::Column::StartTime.lte(end_of_day))
        .order_by_asc(entry::Column::StartTime)
        .all(db)
        .await?;

    if entries.is_empty() {
        return Ok("今天还没有记录，无法生成总结。".to_string());
    }

    // 构建记录摘要
    let entries_summary: Vec<String> = entries
        .iter()
        .map(|e| {
            let time = e.start_time.format("%H:%M").to_string();
            let category = format!("{:?}", e.category);
            let focus = e.focus_level.map(|f| format!("专注度:{}", f)).unwrap_or_default();
            let mood_str = e.mood.as_ref().map(|m| format!("{:?}", m)).unwrap_or_default();
            format!("[{}] {} ({}{}{})", time, e.content, category,
                if !focus.is_empty() { format!(", {}", focus) } else { String::new() },
                if !mood_str.is_empty() { format!(", {}", mood_str) } else { String::new() }
            )
        })
        .collect();

    let entries_text = entries_summary.join("\n");

    // 获取统计数据
    let stats = calculate_daily_statistics(db, user_id, date).await?;

    // 构建统计摘要
    let stats_text = format!(
        "学习: {}分钟, 休息: {}分钟, 分心: {}分钟, 总计: {}分钟, 平均专注度: {}",
        stats.time_stats.study_minutes,
        stats.time_stats.rest_minutes,
        stats.time_stats.distraction_minutes,
        stats.time_stats.total_minutes,
        stats.focus_stats.average_focus.map(|f| format!("{:.1}", f)).unwrap_or("无".to_string())
    );

    // 调用 AI 生成总结
    let provider = OpenAIProvider::from_config(config, api_key.to_string());
    let summary = provider.generate_review_text(&entries_text, &stats_text).await?;

    Ok(summary)
}

/// 保存每日复盘
pub async fn save_daily_review(
    db: &DatabaseConnection,
    user_id: &str,
    review: &DailyReview,
) -> Result<daily_review::Model, AppError> {
    let date = NaiveDate::parse_from_str(&review.date, "%Y-%m-%d")
        .map_err(|e| AppError::Internal(format!("日期解析失败: {}", e)))?;

    let date_time = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let now = Utc::now().naive_utc();

    // 检查是否已存在
    let existing = get_saved_review(db, user_id, date).await?;

    if let Some(existing) = existing {
        // 更新现有记录
        let mut active: daily_review::ActiveModel = existing.into();
        active.ai_summary = Set(review.ai_summary.clone().unwrap_or_default());
        active.highlights = Set(serde_json::to_string(&review.highlights).unwrap_or_default());
        active.low_points = Set(serde_json::to_string(&review.low_points).unwrap_or_default());
        active.total_study_time = Set(review.statistics.time_stats.study_minutes);
        active.total_rest_time = Set(review.statistics.time_stats.rest_minutes);
        active.total_distraction_time = Set(review.statistics.time_stats.distraction_minutes);
        active.average_focus_level = Set(review.statistics.focus_stats.average_focus);
        active.overall_score = Set(review.overall_score);

        let updated = active.update(db).await?;
        Ok(updated)
    } else {
        // 创建新记录
        let new_review = daily_review::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            user_id: Set(user_id.to_string()),
            date: Set(date_time),
            ai_summary: Set(review.ai_summary.clone().unwrap_or_default()),
            highlights: Set(serde_json::to_string(&review.highlights).unwrap_or_default()),
            low_points: Set(serde_json::to_string(&review.low_points).unwrap_or_default()),
            total_study_time: Set(review.statistics.time_stats.study_minutes),
            total_rest_time: Set(review.statistics.time_stats.rest_minutes),
            total_distraction_time: Set(review.statistics.time_stats.distraction_minutes),
            average_focus_level: Set(review.statistics.focus_stats.average_focus),
            overall_score: Set(review.overall_score),
            created_at: Set(now),
        };

        let inserted = new_review.insert(db).await?;
        Ok(inserted)
    }
}

/// 获取已保存的复盘
async fn get_saved_review(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<Option<daily_review::Model>, AppError> {
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let review = daily_review::Entity::find()
        .filter(daily_review::Column::UserId.eq(user_id))
        .filter(daily_review::Column::Date.gte(start_of_day))
        .filter(daily_review::Column::Date.lte(end_of_day))
        .one(db)
        .await?;

    Ok(review)
}
