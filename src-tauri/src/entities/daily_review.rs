//! 每日复盘实体

use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "daily_reviews")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub user_id: String,
    #[sea_orm(indexed)]
    pub date: DateTime,
    pub ai_summary: String,
    pub highlights: String,     // JSON 序列化的 Vec<String>
    pub low_points: String,     // JSON 序列化的 Vec<String>
    pub total_study_time: i32,  // 分钟
    pub total_rest_time: i32,
    pub total_distraction_time: i32,
    pub average_focus_level: Option<f32>,
    pub overall_score: Option<i32>, // 1-10
    pub created_at: DateTime,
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
}

impl Related<super::user::Entity> for Entity {
    fn to() -> RelationDef {
        Relation::User.def()
    }
}

impl ActiveModelBehavior for ActiveModel {}
