//! 实体模块 - 定义所有数据库模型

pub mod user;
pub mod entry;
pub mod coaching_session;
pub mod distraction_item;
pub mod daily_review;
pub mod plan;

pub mod prelude {
    pub use super::user::Entity as User;
    pub use super::entry::Entity as Entry;
    pub use super::coaching_session::Entity as CoachingSession;
    pub use super::distraction_item::Entity as DistractionItem;
    pub use super::daily_review::Entity as DailyReview;
    pub use super::plan::Entity as Plan;
}
