//! 记录条目相关命令

use crate::db::AppState;
use crate::entities::entry::{self, Category, Mood};
use crate::error::{AppError, AppResult};
use chrono::{NaiveDate, NaiveDateTime, Utc};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, EntityTrait, QueryFilter, QueryOrder, QuerySelect, Set,
};
use serde::{Deserialize, Serialize};
use tauri::State;
use uuid::Uuid;

/// 创建条目请求
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateEntryRequest {
    pub content: String,
    pub start_time: Option<String>,
    pub end_time: Option<String>,
    pub category: String,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
    pub ai_confidence: Option<f32>,
    pub manually_edited: Option<bool>,
}

/// 更新条目请求
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateEntryRequest {
    pub content: Option<String>,
    pub start_time: Option<String>,
    pub end_time: Option<String>,
    pub category: Option<String>,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
    pub manually_edited: Option<bool>,
}

/// 条目响应
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EntryResponse {
    pub id: String,
    pub user_id: String,
    pub content: String,
    pub created_at: String,
    pub start_time: String,
    pub end_time: Option<String>,
    pub category: String,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
    pub ai_confidence: Option<f32>,
    pub manually_edited: bool,
}

impl From<entry::Model> for EntryResponse {
    fn from(e: entry::Model) -> Self {
        Self {
            id: e.id,
            user_id: e.user_id,
            content: e.content,
            created_at: e.created_at.to_string(),
            start_time: e.start_time.to_string(),
            end_time: e.end_time.map(|t| t.to_string()),
            category: match e.category {
                Category::Study => "STUDY",
                Category::Rest => "REST",
                Category::Chore => "CHORE",
                Category::Fun => "FUN",
                Category::Distraction => "DISTRACTION",
                Category::Uncategorized => "UNCATEGORIZED",
            }
            .to_string(),
            focus_level: e.focus_level,
            mood: e.mood.map(|m| match m {
                Mood::Energetic => "ENERGETIC",
                Mood::Neutral => "NEUTRAL",
                Mood::Tired => "TIRED",
                Mood::Anxious => "ANXIOUS",
                Mood::Frustrated => "FRUSTRATED",
            }.to_string()),
            ai_confidence: e.ai_confidence,
            manually_edited: e.manually_edited,
        }
    }
}

fn parse_category(s: &str) -> Category {
    match s.to_uppercase().as_str() {
        "STUDY" => Category::Study,
        "REST" => Category::Rest,
        "CHORE" => Category::Chore,
        "FUN" => Category::Fun,
        "DISTRACTION" => Category::Distraction,
        _ => Category::Uncategorized,
    }
}

fn parse_mood(s: &str) -> Mood {
    match s.to_uppercase().as_str() {
        "ENERGETIC" => Mood::Energetic,
        "NEUTRAL" => Mood::Neutral,
        "TIRED" => Mood::Tired,
        "ANXIOUS" => Mood::Anxious,
        "FRUSTRATED" => Mood::Frustrated,
        _ => Mood::Neutral,
    }
}

fn parse_datetime(s: &str) -> Result<NaiveDateTime, AppError> {
    // 尝试多种格式
    if let Ok(dt) = NaiveDateTime::parse_from_str(s, "%Y-%m-%d %H:%M:%S") {
        return Ok(dt);
    }
    if let Ok(dt) = NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S") {
        return Ok(dt);
    }
    if let Ok(dt) = NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S%.f") {
        return Ok(dt);
    }
    if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(s) {
        return Ok(dt.naive_utc());
    }

    Err(AppError::Validation(format!("无效的日期时间格式: {}", s)))
}

/// 创建新条目
#[tauri::command]
pub async fn create_entry(
    state: State<'_, AppState>,
    request: CreateEntryRequest,
) -> AppResult<EntryResponse> {
    let now = Utc::now().naive_utc();

    let start_time = request
        .start_time
        .as_ref()
        .map(|s| parse_datetime(s))
        .transpose()?
        .unwrap_or(now);

    let end_time = request
        .end_time
        .as_ref()
        .map(|s| parse_datetime(s))
        .transpose()?;

    let new_entry = entry::ActiveModel {
        id: Set(Uuid::new_v4().to_string()),
        user_id: Set(state.user_id.clone()),
        content: Set(request.content),
        created_at: Set(now),
        start_time: Set(start_time),
        end_time: Set(end_time),
        category: Set(parse_category(&request.category)),
        focus_level: Set(request.focus_level),
        mood: Set(request.mood.as_ref().map(|m| parse_mood(m))),
        ai_confidence: Set(request.ai_confidence),
        manually_edited: Set(request.manually_edited.unwrap_or(false)),
    };

    let entry = new_entry.insert(&state.db).await?;
    log::info!("创建新条目: {}", entry.id);

    Ok(entry.into())
}

/// 获取指定日期的所有条目
#[tauri::command]
pub async fn get_entries_by_date(
    state: State<'_, AppState>,
    date: String,
) -> AppResult<Vec<EntryResponse>> {
    let date = NaiveDate::parse_from_str(&date, "%Y-%m-%d")
        .map_err(|_| AppError::Validation(format!("无效的日期格式: {}", date)))?;

    let start_of_day = date.and_hms_opt(0, 0, 0).unwrap();
    let end_of_day = date.and_hms_opt(23, 59, 59).unwrap();

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(&state.user_id))
        .filter(entry::Column::StartTime.gte(start_of_day))
        .filter(entry::Column::StartTime.lte(end_of_day))
        .order_by_desc(entry::Column::StartTime)
        .all(&state.db)
        .await?;

    Ok(entries.into_iter().map(Into::into).collect())
}

/// 获取单个条目
#[tauri::command]
pub async fn get_entry(
    state: State<'_, AppState>,
    id: String,
) -> AppResult<Option<EntryResponse>> {
    let entry = entry::Entity::find_by_id(&id)
        .filter(entry::Column::UserId.eq(&state.user_id))
        .one(&state.db)
        .await?;

    Ok(entry.map(Into::into))
}

/// 更新条目
#[tauri::command]
pub async fn update_entry(
    state: State<'_, AppState>,
    id: String,
    request: UpdateEntryRequest,
) -> AppResult<EntryResponse> {
    let existing = entry::Entity::find_by_id(&id)
        .filter(entry::Column::UserId.eq(&state.user_id))
        .one(&state.db)
        .await?
        .ok_or_else(|| AppError::NotFound(format!("条目不存在: {}", id)))?;

    let mut active: entry::ActiveModel = existing.into();

    if let Some(content) = request.content {
        active.content = Set(content);
    }
    if let Some(start_time) = request.start_time {
        active.start_time = Set(parse_datetime(&start_time)?);
    }
    if let Some(end_time) = request.end_time {
        active.end_time = Set(Some(parse_datetime(&end_time)?));
    }
    if let Some(category) = request.category {
        active.category = Set(parse_category(&category));
    }
    if let Some(focus_level) = request.focus_level {
        active.focus_level = Set(Some(focus_level));
    }
    if let Some(mood) = request.mood {
        active.mood = Set(Some(parse_mood(&mood)));
    }
    if let Some(manually_edited) = request.manually_edited {
        active.manually_edited = Set(manually_edited);
    }

    let updated = active.update(&state.db).await?;
    log::info!("更新条目: {}", id);

    Ok(updated.into())
}

/// 删除条目
#[tauri::command]
pub async fn delete_entry(
    state: State<'_, AppState>,
    id: String,
) -> AppResult<()> {
    let result = entry::Entity::delete_many()
        .filter(entry::Column::Id.eq(&id))
        .filter(entry::Column::UserId.eq(&state.user_id))
        .exec(&state.db)
        .await?;

    if result.rows_affected == 0 {
        return Err(AppError::NotFound(format!("条目不存在: {}", id)));
    }

    log::info!("删除条目: {}", id);
    Ok(())
}

/// 获取最近的条目
#[tauri::command]
pub async fn get_recent_entries(
    state: State<'_, AppState>,
    limit: Option<u64>,
) -> AppResult<Vec<EntryResponse>> {
    let limit = limit.unwrap_or(20);

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(&state.user_id))
        .order_by_desc(entry::Column::CreatedAt)
        .limit(limit)
        .all(&state.db)
        .await?;

    Ok(entries.into_iter().map(Into::into).collect())
}
