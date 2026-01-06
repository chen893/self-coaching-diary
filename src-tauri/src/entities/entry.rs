//! 记录条目实体

use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

/// 活动类别
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Serialize, Deserialize)]
#[sea_orm(rs_type = "String", db_type = "String(StringLen::None)")]
pub enum Category {
    #[sea_orm(string_value = "STUDY")]
    Study,
    #[sea_orm(string_value = "REST")]
    Rest,
    #[sea_orm(string_value = "CHORE")]
    Chore,
    #[sea_orm(string_value = "FUN")]
    Fun,
    #[sea_orm(string_value = "DISTRACTION")]
    Distraction,
    #[sea_orm(string_value = "UNCATEGORIZED")]
    Uncategorized,
}

impl Default for Category {
    fn default() -> Self {
        Self::Uncategorized
    }
}

/// 情绪状态
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Serialize, Deserialize)]
#[sea_orm(rs_type = "String", db_type = "String(StringLen::None)")]
pub enum Mood {
    #[sea_orm(string_value = "ENERGETIC")]
    Energetic,
    #[sea_orm(string_value = "NEUTRAL")]
    Neutral,
    #[sea_orm(string_value = "TIRED")]
    Tired,
    #[sea_orm(string_value = "ANXIOUS")]
    Anxious,
    #[sea_orm(string_value = "FRUSTRATED")]
    Frustrated,
}

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "entries")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub user_id: String,
    pub content: String,
    pub created_at: DateTime,
    pub start_time: DateTime,
    pub end_time: Option<DateTime>,
    pub category: Category,
    pub focus_level: Option<i32>,
    pub mood: Option<Mood>,
    pub ai_confidence: Option<f32>,
    pub manually_edited: bool,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::user::Entity",
        from = "Column::UserId",
        to = "super::user::Column::Id",
        on_delete = "Cascade"
    )]
    User,
    #[sea_orm(has_many = "super::coaching_session::Entity")]
    CoachingSessions,
}

impl Related<super::user::Entity> for Entity {
    fn to() -> RelationDef {
        Relation::User.def()
    }
}

impl Related<super::coaching_session::Entity> for Entity {
    fn to() -> RelationDef {
        Relation::CoachingSessions.def()
    }
}

impl ActiveModelBehavior for ActiveModel {}
