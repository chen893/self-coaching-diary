//! 数据库连接管理

use sea_orm::{Database, DatabaseConnection, DbErr};
use std::path::PathBuf;

/// 获取数据库文件路径
pub fn get_db_path() -> Result<PathBuf, std::io::Error> {
    let data_dir = dirs::data_local_dir()
        .ok_or_else(|| std::io::Error::new(
            std::io::ErrorKind::NotFound,
            "无法获取本地数据目录"
        ))?;

    let app_dir = data_dir.join("mirror-diary");

    // 确保目录存在
    if !app_dir.exists() {
        std::fs::create_dir_all(&app_dir)?;
    }

    Ok(app_dir.join("data.db"))
}

/// 建立数据库连接
pub async fn establish_connection() -> Result<DatabaseConnection, DbErr> {
    let db_path = get_db_path().map_err(|e| DbErr::Custom(e.to_string()))?;
    let db_url = format!("sqlite:{}?mode=rwc", db_path.display());

    log::info!("连接数据库: {}", db_path.display());

    let db = Database::connect(&db_url).await?;

    Ok(db)
}

/// 应用状态，包含数据库连接
pub struct AppState {
    pub db: DatabaseConnection,
    pub user_id: String, // MVP 阶段使用固定用户 ID
}

impl AppState {
    pub async fn new() -> Result<Self, DbErr> {
        let db = establish_connection().await?;

        Ok(Self {
            db,
            user_id: "local-user".to_string(),
        })
    }
}
