//! 导出相关 Tauri Commands

use crate::db::AppState;
use crate::entities::entry;
use crate::error::AppError;
use chrono::{NaiveDate, NaiveDateTime, NaiveTime};
use sea_orm::*;
use serde::{Deserialize, Serialize};
use tauri::State;

/// 导出的记录
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportedEntry {
    pub content: String,
    pub start_time: String,
    pub end_time: Option<String>,
    pub category: String,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
}

/// 导出数据（JSON 格式）
#[tauri::command]
pub async fn export_entries_json(
    state: State<'_, AppState>,
    start_date: String,
    end_date: String,
) -> Result<String, AppError> {
    let start = NaiveDate::parse_from_str(&start_date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("开始日期格式错误: {}", e)))?;
    let end = NaiveDate::parse_from_str(&end_date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("结束日期格式错误: {}", e)))?;

    let start_time = NaiveDateTime::new(start, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_time = NaiveDateTime::new(end, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(&state.user_id))
        .filter(entry::Column::StartTime.gte(start_time))
        .filter(entry::Column::StartTime.lte(end_time))
        .order_by_asc(entry::Column::StartTime)
        .all(&state.db)
        .await?;

    let exported: Vec<ExportedEntry> = entries
        .into_iter()
        .map(|e| ExportedEntry {
            content: e.content,
            start_time: e.start_time.to_string(),
            end_time: e.end_time.map(|t| t.to_string()),
            category: format!("{:?}", e.category),
            focus_level: e.focus_level,
            mood: e.mood.map(|m| format!("{:?}", m)),
        })
        .collect();

    serde_json::to_string_pretty(&exported)
        .map_err(|e| AppError::Validation(format!("序列化失败: {}", e)))
}

/// 导出数据（Markdown 格式）
#[tauri::command]
pub async fn export_entries_markdown(
    state: State<'_, AppState>,
    start_date: String,
    end_date: String,
) -> Result<String, AppError> {
    let start = NaiveDate::parse_from_str(&start_date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("开始日期格式错误: {}", e)))?;
    let end = NaiveDate::parse_from_str(&end_date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("结束日期格式错误: {}", e)))?;

    let start_time = NaiveDateTime::new(start, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_time = NaiveDateTime::new(end, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(&state.user_id))
        .filter(entry::Column::StartTime.gte(start_time))
        .filter(entry::Column::StartTime.lte(end_time))
        .order_by_asc(entry::Column::StartTime)
        .all(&state.db)
        .await?;

    // 按日期分组
    let mut current_date = String::new();
    let mut markdown = String::from("# 时间记录导出\n\n");

    for e in entries {
        let date = e.start_time.date().to_string();
        if date != current_date {
            current_date = date.clone();
            markdown.push_str(&format!("\n## {}\n\n", current_date));
        }

        let time = e.start_time.format("%H:%M").to_string();
        let end_time_str = e
            .end_time
            .map(|t| format!(" - {}", t.format("%H:%M")))
            .unwrap_or_default();
        let category = format!("{:?}", e.category);
        let focus = e
            .focus_level
            .map(|f| format!(" | 专注度: {}/10", f))
            .unwrap_or_default();
        let mood = e.mood.map(|m| format!(" | 情绪: {:?}", m)).unwrap_or_default();

        markdown.push_str(&format!(
            "- **{}{}** [{}]{}{}\n  - {}\n",
            time, end_time_str, category, focus, mood, e.content
        ));
    }

    Ok(markdown)
}
