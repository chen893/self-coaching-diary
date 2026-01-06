//! Mirror - 自我教练日记
//!
//! 智能反馈闭环工具，帮助用户通过记录、检查、优化流程建立自我掌控感。

mod ai;
mod commands;
mod config;
mod db;
mod entities;
mod error;
mod security;
mod services;

use db::{AppState, migrations::Migrator};
use sea_orm_migration::MigratorTrait;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // 初始化日志
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // 初始化数据库
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                match AppState::new().await {
                    Ok(state) => {
                        // 运行数据库迁移
                        if let Err(e) = Migrator::up(&state.db, None).await {
                            log::error!("数据库迁移失败: {}", e);
                            return;
                        }
                        log::info!("数据库初始化成功");

                        // 存储状态
                        handle.manage(state);
                    }
                    Err(e) => {
                        log::error!("数据库连接失败: {}", e);
                    }
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // 用户命令
            commands::init_user,
            commands::get_current_user,
            // 条目命令
            commands::create_entry,
            commands::get_entries_by_date,
            commands::get_entry,
            commands::update_entry,
            commands::delete_entry,
            commands::get_recent_entries,
            // AI 命令
            commands::parse_entry_with_ai,
            commands::get_ai_config,
            commands::save_ai_config,
            commands::test_ai_connection,
            commands::test_ai_connection_with_config,
            commands::is_ai_configured,
            commands::delete_api_key,
            // 复盘命令
            commands::get_daily_statistics,
            commands::get_timeline,
            commands::get_daily_review,
            commands::generate_review_summary,
            commands::save_review,
            // 规划命令
            commands::get_plan,
            commands::generate_plan,
            commands::save_plan_data,
            commands::mark_plan_completed,
            // 教练命令
            commands::start_coaching,
            commands::respond_to_coaching,
            commands::get_distractions,
            commands::add_distraction,
            commands::toggle_distraction_block,
            // 导出命令
            commands::export_entries_json,
            commands::export_entries_markdown,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
