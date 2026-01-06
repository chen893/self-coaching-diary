//! 智能规划服务

use crate::ai::openai_provider::OpenAIProvider;
use crate::ai::types::{AIConfig, GeneratedPlan, PlanRequest};
use crate::ai::provider::AIProvider;
use crate::entities::{distraction_item, entry, plan};
use crate::error::AppError;
use chrono::{Duration, NaiveDate, NaiveDateTime, NaiveTime, Timelike, Utc};
use sea_orm::*;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// 完整的规划数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanData {
    pub id: Option<String>,
    pub target_date: String,
    pub big_goal: String,
    pub micro_steps: Vec<String>,
    pub environment_advice: Vec<String>,
    pub completed: bool,
    pub created_at: Option<String>,
}

/// 生成 AI 规划
pub async fn generate_ai_plan(
    db: &DatabaseConnection,
    user_id: &str,
    goal: &str,
    config: &AIConfig,
    api_key: &str,
) -> Result<GeneratedPlan, AppError> {
    // 获取历史干扰源
    let distractions = get_recent_distractions(db, user_id).await?;

    // 获取最近的学习模式
    let recent_patterns = get_recent_study_patterns(db, user_id).await?;

    // 构建请求
    let request = PlanRequest {
        goal: goal.to_string(),
        distractions,
        recent_patterns: Some(recent_patterns),
    };

    // 调用 AI
    let provider = OpenAIProvider::from_config(config, api_key.to_string());
    provider.generate_plan(request).await
}

/// 获取最近的干扰源
async fn get_recent_distractions(
    db: &DatabaseConnection,
    user_id: &str,
) -> Result<Vec<String>, AppError> {
    // 从 distraction_item 表获取
    let items = distraction_item::Entity::find()
        .filter(distraction_item::Column::UserId.eq(user_id))
        .order_by_desc(distraction_item::Column::Frequency)
        .limit(5)
        .all(db)
        .await?;

    if !items.is_empty() {
        return Ok(items.into_iter().map(|i| i.name).collect());
    }

    // 如果没有记录的干扰项，从最近的分心记录中提取
    let week_ago = Utc::now().naive_utc() - Duration::days(7);
    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::Category.eq(crate::entities::entry::Category::Distraction))
        .filter(entry::Column::CreatedAt.gte(week_ago))
        .limit(10)
        .all(db)
        .await?;

    Ok(entries.into_iter().map(|e| e.content).collect())
}

/// 获取最近的学习模式
async fn get_recent_study_patterns(
    db: &DatabaseConnection,
    user_id: &str,
) -> Result<String, AppError> {
    let week_ago = Utc::now().naive_utc() - Duration::days(7);

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::Category.eq(crate::entities::entry::Category::Study))
        .filter(entry::Column::CreatedAt.gte(week_ago))
        .order_by_desc(entry::Column::StartTime)
        .limit(20)
        .all(db)
        .await?;

    if entries.is_empty() {
        return Ok("无历史学习记录".to_string());
    }

    // 分析学习时间分布和专注度
    let mut total_minutes = 0;
    let mut total_focus = 0.0;
    let mut focus_count = 0;
    let mut high_focus_times: Vec<String> = vec![];

    for entry in &entries {
        // 计算时长
        if let Some(end_time) = entry.end_time {
            let duration = end_time.signed_duration_since(entry.start_time);
            total_minutes += duration.num_minutes() as i32;
        }

        // 统计专注度
        if let Some(focus) = entry.focus_level {
            total_focus += focus as f32;
            focus_count += 1;

            if focus >= 7 {
                let hour = entry.start_time.time().hour();
                let period = if hour < 12 {
                    "上午"
                } else if hour < 18 {
                    "下午"
                } else {
                    "晚上"
                };
                if !high_focus_times.contains(&period.to_string()) {
                    high_focus_times.push(period.to_string());
                }
            }
        }
    }

    let avg_focus = if focus_count > 0 {
        total_focus / focus_count as f32
    } else {
        0.0
    };

    Ok(format!(
        "过去一周学习{}分钟，平均专注度{:.1}，高专注时段：{}",
        total_minutes,
        avg_focus,
        if high_focus_times.is_empty() {
            "无".to_string()
        } else {
            high_focus_times.join("、")
        }
    ))
}

/// 保存规划
pub async fn save_plan(
    db: &DatabaseConnection,
    user_id: &str,
    plan_data: &PlanData,
) -> Result<plan::Model, AppError> {
    let target_date = NaiveDate::parse_from_str(&plan_data.target_date, "%Y-%m-%d")
        .map_err(|e| AppError::Validation(format!("日期格式错误: {}", e)))?;

    let target_date_time = NaiveDateTime::new(target_date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let now = Utc::now().naive_utc();

    if let Some(id) = &plan_data.id {
        // 更新现有规划
        let existing = plan::Entity::find_by_id(id)
            .one(db)
            .await?
            .ok_or_else(|| AppError::NotFound("规划不存在".to_string()))?;

        let mut active: plan::ActiveModel = existing.into();
        active.big_goal = Set(plan_data.big_goal.clone());
        active.micro_steps = Set(serde_json::to_string(&plan_data.micro_steps).unwrap_or_default());
        active.environment_advice = Set(serde_json::to_string(&plan_data.environment_advice).unwrap_or_default());
        active.completed = Set(plan_data.completed);

        let updated = active.update(db).await?;
        Ok(updated)
    } else {
        // 创建新规划
        let new_plan = plan::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            user_id: Set(user_id.to_string()),
            target_date: Set(target_date_time),
            big_goal: Set(plan_data.big_goal.clone()),
            micro_steps: Set(serde_json::to_string(&plan_data.micro_steps).unwrap_or_default()),
            environment_advice: Set(serde_json::to_string(&plan_data.environment_advice).unwrap_or_default()),
            created_at: Set(now),
            completed: Set(false),
            completed_at: Set(None),
        };

        let inserted = new_plan.insert(db).await?;
        Ok(inserted)
    }
}

/// 获取某日的规划
pub async fn get_plan_by_date(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<Option<PlanData>, AppError> {
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let plan = plan::Entity::find()
        .filter(plan::Column::UserId.eq(user_id))
        .filter(plan::Column::TargetDate.gte(start_of_day))
        .filter(plan::Column::TargetDate.lte(end_of_day))
        .one(db)
        .await?;

    if let Some(p) = plan {
        let micro_steps: Vec<String> = serde_json::from_str(&p.micro_steps).unwrap_or_default();
        let environment_advice: Vec<String> = serde_json::from_str(&p.environment_advice).unwrap_or_default();

        Ok(Some(PlanData {
            id: Some(p.id),
            target_date: p.target_date.date().to_string(),
            big_goal: p.big_goal,
            micro_steps,
            environment_advice,
            completed: p.completed,
            created_at: Some(p.created_at.to_string()),
        }))
    } else {
        Ok(None)
    }
}

/// 标记规划完成
pub async fn complete_plan(
    db: &DatabaseConnection,
    plan_id: &str,
) -> Result<(), AppError> {
    let plan = plan::Entity::find_by_id(plan_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::NotFound("规划不存在".to_string()))?;

    let mut active: plan::ActiveModel = plan.into();
    active.completed = Set(true);
    active.completed_at = Set(Some(Utc::now().naive_utc()));
    active.update(db).await?;

    Ok(())
}
