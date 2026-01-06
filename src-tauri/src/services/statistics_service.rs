//! 统计计算服务

use crate::entities::{entry, entry::{Category, Mood}};
use crate::error::AppError;
use chrono::{NaiveDate, NaiveDateTime, NaiveTime, Timelike};
use sea_orm::*;
use serde::{Deserialize, Serialize};

/// 时间段统计
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimeStats {
    pub study_minutes: i32,
    pub rest_minutes: i32,
    pub chore_minutes: i32,
    pub fun_minutes: i32,
    pub distraction_minutes: i32,
    pub uncategorized_minutes: i32,
    pub total_minutes: i32,
}

impl Default for TimeStats {
    fn default() -> Self {
        Self {
            study_minutes: 0,
            rest_minutes: 0,
            chore_minutes: 0,
            fun_minutes: 0,
            distraction_minutes: 0,
            uncategorized_minutes: 0,
            total_minutes: 0,
        }
    }
}

/// 专注度统计
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FocusStats {
    pub average_focus: Option<f32>,
    pub high_focus_entries: i32,  // focus >= 7
    pub low_focus_entries: i32,   // focus <= 3
    pub total_entries_with_focus: i32,
}

impl Default for FocusStats {
    fn default() -> Self {
        Self {
            average_focus: None,
            high_focus_entries: 0,
            low_focus_entries: 0,
            total_entries_with_focus: 0,
        }
    }
}

/// 情绪分布
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MoodDistribution {
    pub energetic: i32,
    pub neutral: i32,
    pub tired: i32,
    pub anxious: i32,
    pub frustrated: i32,
}

impl Default for MoodDistribution {
    fn default() -> Self {
        Self {
            energetic: 0,
            neutral: 0,
            tired: 0,
            anxious: 0,
            frustrated: 0,
        }
    }
}

/// 每日统计汇总
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyStatistics {
    pub date: String,
    pub entry_count: i32,
    pub time_stats: TimeStats,
    pub focus_stats: FocusStats,
    pub mood_distribution: MoodDistribution,
    pub productive_ratio: f32,  // (study + chore) / total
    pub distraction_ratio: f32, // distraction / total
}

/// 时间线条目（用于可视化）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineEntry {
    pub id: String,
    pub content: String,
    pub category: String,
    pub start_time: String,
    pub end_time: Option<String>,
    pub start_minutes: i32,  // 从当天0点开始的分钟数
    pub end_minutes: i32,    // 从当天0点开始的分钟数
    pub duration_minutes: i32,
    pub focus_level: Option<i32>,
    pub mood: Option<String>,
}

/// 计算某日的统计数据
pub async fn calculate_daily_statistics(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<DailyStatistics, AppError> {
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

    let entry_count = entries.len() as i32;
    let mut time_stats = TimeStats::default();
    let mut focus_stats = FocusStats::default();
    let mut mood_distribution = MoodDistribution::default();
    let mut total_focus: f32 = 0.0;

    for entry in &entries {
        // 计算时长
        let duration = calculate_entry_duration(entry);
        time_stats.total_minutes += duration;

        // 按类别统计时间
        match entry.category {
            Category::Study => time_stats.study_minutes += duration,
            Category::Rest => time_stats.rest_minutes += duration,
            Category::Chore => time_stats.chore_minutes += duration,
            Category::Fun => time_stats.fun_minutes += duration,
            Category::Distraction => time_stats.distraction_minutes += duration,
            Category::Uncategorized => time_stats.uncategorized_minutes += duration,
        }

        // 专注度统计
        if let Some(focus) = entry.focus_level {
            focus_stats.total_entries_with_focus += 1;
            total_focus += focus as f32;
            if focus >= 7 {
                focus_stats.high_focus_entries += 1;
            } else if focus <= 3 {
                focus_stats.low_focus_entries += 1;
            }
        }

        // 情绪分布
        if let Some(ref mood) = entry.mood {
            match mood {
                Mood::Energetic => mood_distribution.energetic += 1,
                Mood::Neutral => mood_distribution.neutral += 1,
                Mood::Tired => mood_distribution.tired += 1,
                Mood::Anxious => mood_distribution.anxious += 1,
                Mood::Frustrated => mood_distribution.frustrated += 1,
            }
        }
    }

    // 计算平均专注度
    if focus_stats.total_entries_with_focus > 0 {
        focus_stats.average_focus = Some(total_focus / focus_stats.total_entries_with_focus as f32);
    }

    // 计算生产力比例
    let productive_ratio = if time_stats.total_minutes > 0 {
        (time_stats.study_minutes + time_stats.chore_minutes) as f32 / time_stats.total_minutes as f32
    } else {
        0.0
    };

    let distraction_ratio = if time_stats.total_minutes > 0 {
        time_stats.distraction_minutes as f32 / time_stats.total_minutes as f32
    } else {
        0.0
    };

    Ok(DailyStatistics {
        date: date.to_string(),
        entry_count,
        time_stats,
        focus_stats,
        mood_distribution,
        productive_ratio,
        distraction_ratio,
    })
}

/// 获取时间线数据
pub async fn get_timeline_entries(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<Vec<TimelineEntry>, AppError> {
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::StartTime.gte(start_of_day))
        .filter(entry::Column::StartTime.lte(end_of_day))
        .order_by_asc(entry::Column::StartTime)
        .all(db)
        .await?;

    let timeline: Vec<TimelineEntry> = entries
        .into_iter()
        .map(|e| {
            let start_minutes = e.start_time.time().num_seconds_from_midnight() as i32 / 60;
            let end_minutes = e
                .end_time
                .map(|t| t.time().num_seconds_from_midnight() as i32 / 60)
                .unwrap_or_else(|| start_minutes + 30); // 默认30分钟

            let duration_minutes = end_minutes - start_minutes;

            TimelineEntry {
                id: e.id.clone(),
                content: e.content,
                category: format!("{:?}", e.category).to_uppercase(),
                start_time: e.start_time.format("%H:%M").to_string(),
                end_time: e.end_time.map(|t| t.format("%H:%M").to_string()),
                start_minutes,
                end_minutes,
                duration_minutes,
                focus_level: e.focus_level,
                mood: e.mood.map(|m| format!("{:?}", m).to_uppercase()),
            }
        })
        .collect();

    Ok(timeline)
}

/// 计算记录时长（分钟）
fn calculate_entry_duration(entry: &entry::Model) -> i32 {
    if let Some(end_time) = entry.end_time {
        let duration = end_time.signed_duration_since(entry.start_time);
        (duration.num_minutes() as i32).max(0)
    } else {
        30 // 默认30分钟
    }
}

/// 获取高光时刻（高专注度的学习时段）
pub async fn get_highlights(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<Vec<String>, AppError> {
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    let entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::StartTime.gte(start_of_day))
        .filter(entry::Column::StartTime.lte(end_of_day))
        .filter(entry::Column::Category.eq(Category::Study))
        .filter(entry::Column::FocusLevel.gte(Some(7)))
        .order_by_desc(entry::Column::FocusLevel)
        .limit(3)
        .all(db)
        .await?;

    Ok(entries.into_iter().map(|e| e.content).collect())
}

/// 获取低谷时刻（长时间分心或负面情绪）
pub async fn get_low_points(
    db: &DatabaseConnection,
    user_id: &str,
    date: NaiveDate,
) -> Result<Vec<String>, AppError> {
    let start_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(0, 0, 0).unwrap());
    let end_of_day = NaiveDateTime::new(date, NaiveTime::from_hms_opt(23, 59, 59).unwrap());

    // 获取分心记录
    let distraction_entries = entry::Entity::find()
        .filter(entry::Column::UserId.eq(user_id))
        .filter(entry::Column::StartTime.gte(start_of_day))
        .filter(entry::Column::StartTime.lte(end_of_day))
        .filter(entry::Column::Category.eq(Category::Distraction))
        .order_by_asc(entry::Column::StartTime)
        .limit(3)
        .all(db)
        .await?;

    Ok(distraction_entries.into_iter().map(|e| e.content).collect())
}
