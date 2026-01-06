//! 交互式教练服务

use crate::ai::openai_provider::OpenAIProvider;
use crate::ai::provider::AIProvider;
use crate::ai::types::AIConfig;
use crate::entities::{coaching_session, distraction_item, entry, entry::Mood};
use crate::error::AppError;
use chrono::{Duration, Utc};
use sea_orm::*;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// 教练触发原因
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CoachingTrigger {
    LowFocus,           // 低专注度
    NegativeMood,       // 负面情绪
    LongDistraction,    // 长时间分心
    RepeatedDistraction, // 重复分心
    UserRequest,        // 用户主动请求
}

impl CoachingTrigger {
    pub fn to_string(&self) -> String {
        match self {
            CoachingTrigger::LowFocus => "低专注度".to_string(),
            CoachingTrigger::NegativeMood => "负面情绪".to_string(),
            CoachingTrigger::LongDistraction => "长时间分心".to_string(),
            CoachingTrigger::RepeatedDistraction => "重复分心".to_string(),
            CoachingTrigger::UserRequest => "用户请求".to_string(),
        }
    }
}

/// 教练会话数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CoachingSessionData {
    pub id: String,
    pub trigger: String,
    pub entry_id: Option<String>,
    pub ai_question: String,
    pub user_response: Option<String>,
    pub ai_followup: Option<String>,
    pub distraction_captured: Option<String>,
    pub created_at: String,
}

/// 检查是否需要触发教练
pub async fn check_coaching_trigger(
    db: &DatabaseConnection,
    user_id: &str,
    entry: &entry::Model,
) -> Option<CoachingTrigger> {
    // 检查低专注度
    if let Some(focus) = entry.focus_level {
        if focus <= 3 {
            return Some(CoachingTrigger::LowFocus);
        }
    }

    // 检查负面情绪
    if let Some(ref mood) = entry.mood {
        if matches!(mood, Mood::Anxious | Mood::Frustrated) {
            return Some(CoachingTrigger::NegativeMood);
        }
    }

    // 检查长时间分心
    if entry.category == crate::entities::entry::Category::Distraction {
        if let Some(end_time) = entry.end_time {
            let duration = end_time.signed_duration_since(entry.start_time);
            if duration.num_minutes() >= 30 {
                return Some(CoachingTrigger::LongDistraction);
            }
        }

        // 检查重复分心（1小时内多次分心）
        let hour_ago = Utc::now().naive_utc() - Duration::hours(1);
        let distraction_count = entry::Entity::find()
            .filter(entry::Column::UserId.eq(user_id))
            .filter(entry::Column::Category.eq(crate::entities::entry::Category::Distraction))
            .filter(entry::Column::CreatedAt.gte(hour_ago))
            .count(db)
            .await
            .unwrap_or(0);

        if distraction_count >= 3 {
            return Some(CoachingTrigger::RepeatedDistraction);
        }
    }

    None
}

/// 生成教练问题
pub async fn generate_coaching_question(
    entry_content: &str,
    trigger: &CoachingTrigger,
    config: &AIConfig,
    api_key: &str,
) -> Result<String, AppError> {
    let provider = OpenAIProvider::from_config(config, api_key.to_string());
    let trigger_reason = trigger.to_string();
    provider
        .generate_coaching_question(entry_content, &trigger_reason)
        .await
}

/// 创建教练会话
pub async fn create_coaching_session(
    db: &DatabaseConnection,
    user_id: &str,
    entry_id: Option<&str>,
    trigger: &CoachingTrigger,
    ai_question: &str,
) -> Result<coaching_session::Model, AppError> {
    let now = Utc::now().naive_utc();

    let session = coaching_session::ActiveModel {
        id: Set(Uuid::new_v4().to_string()),
        user_id: Set(user_id.to_string()),
        entry_id: Set(entry_id.map(|s| s.to_string())),
        trigger: Set(trigger.to_string()),
        ai_question: Set(ai_question.to_string()),
        user_response: Set(None),
        ai_followup: Set(None),
        distraction_captured: Set(None),
        created_at: Set(now),
    };

    let inserted = session.insert(db).await?;
    Ok(inserted)
}

/// 更新教练会话（用户回复）
pub async fn update_coaching_session(
    db: &DatabaseConnection,
    session_id: &str,
    user_response: &str,
    distraction_captured: Option<&str>,
) -> Result<coaching_session::Model, AppError> {
    let session = coaching_session::Entity::find_by_id(session_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::NotFound("会话不存在".to_string()))?;

    let mut active: coaching_session::ActiveModel = session.into();
    active.user_response = Set(Some(user_response.to_string()));
    if let Some(distraction) = distraction_captured {
        active.distraction_captured = Set(Some(distraction.to_string()));
    }

    let updated = active.update(db).await?;
    Ok(updated)
}

/// 添加干扰源
pub async fn add_distraction_item(
    db: &DatabaseConnection,
    user_id: &str,
    name: &str,
    source: Option<&str>,
) -> Result<distraction_item::Model, AppError> {
    let now = Utc::now().naive_utc();

    // 检查是否已存在
    let existing = distraction_item::Entity::find()
        .filter(distraction_item::Column::UserId.eq(user_id))
        .filter(distraction_item::Column::Name.eq(name))
        .one(db)
        .await?;

    if let Some(item) = existing {
        // 增加频率
        let mut active: distraction_item::ActiveModel = item.into();
        let current_freq = active.frequency.clone().unwrap();
        active.frequency = Set(current_freq + 1);
        active.last_occurred = Set(now);
        let updated = active.update(db).await?;
        Ok(updated)
    } else {
        // 创建新记录
        let item = distraction_item::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            user_id: Set(user_id.to_string()),
            name: Set(name.to_string()),
            source: Set(source.map(|s| s.to_string())),
            frequency: Set(1),
            is_blocked: Set(false),
            created_at: Set(now),
            last_occurred: Set(now),
        };
        let inserted = item.insert(db).await?;
        Ok(inserted)
    }
}

/// 获取干扰源列表
pub async fn get_distraction_items(
    db: &DatabaseConnection,
    user_id: &str,
) -> Result<Vec<distraction_item::Model>, AppError> {
    let items = distraction_item::Entity::find()
        .filter(distraction_item::Column::UserId.eq(user_id))
        .order_by_desc(distraction_item::Column::Frequency)
        .all(db)
        .await?;

    Ok(items)
}

/// 切换干扰源黑名单状态
pub async fn toggle_distraction_blocked(
    db: &DatabaseConnection,
    item_id: &str,
) -> Result<distraction_item::Model, AppError> {
    let item = distraction_item::Entity::find_by_id(item_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::NotFound("干扰源不存在".to_string()))?;

    let current_blocked = item.is_blocked;
    let mut active: distraction_item::ActiveModel = item.into();
    active.is_blocked = Set(!current_blocked);

    let updated = active.update(db).await?;
    Ok(updated)
}
