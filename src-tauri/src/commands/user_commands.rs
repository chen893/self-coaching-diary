//! 用户相关命令

use crate::db::AppState;
use crate::entities::user;
use crate::error::AppResult;
use chrono::Utc;
use sea_orm::{ActiveModelTrait, EntityTrait, Set};
use tauri::State;

/// 初始化本地用户（首次启动时调用）
#[tauri::command]
pub async fn init_user(state: State<'_, AppState>) -> AppResult<user::Model> {
    // 检查是否已存在用户
    let existing = user::Entity::find_by_id(&state.user_id)
        .one(&state.db)
        .await?;

    if let Some(user) = existing {
        return Ok(user);
    }

    // 创建新用户
    let new_user = user::ActiveModel {
        id: Set(state.user_id.clone()),
        name: Set(Some("本地用户".to_string())),
        created_at: Set(Utc::now().naive_utc()),
    };

    let user = new_user.insert(&state.db).await?;
    log::info!("创建新用户: {}", user.id);

    Ok(user)
}

/// 获取当前用户
#[tauri::command]
pub async fn get_current_user(state: State<'_, AppState>) -> AppResult<Option<user::Model>> {
    let user = user::Entity::find_by_id(&state.user_id)
        .one(&state.db)
        .await?;

    Ok(user)
}
